/** Corre dentro del iframe de vista previa. Studio lo usa como window.editor */
import { orbit, pickNode, transformGizmo } from './viewport.js';

const round = (n) => Math.round(n * 1000) / 1000;

const replace = (target, source) => {
  Object.keys(target).forEach((key) => delete target[key]);
  Object.assign(target, source);
};

export function createBridge(app) {
  const { deck, stage, assets, config } = app;
  const canvas = document.querySelector('#stage');
  const signatures = new Map();
  const events = {};
  const emit = (name, ...args) => events[name]?.(...args);
  let gizmo;
  let gizmoIndex = 0;

  const getCamera = () => ({
    position: stage.camera.position.toArray().map(round),
    target: stage.rig.controls.target.toArray().map(round),
    fov: round(stage.camera.fov),
  });

  function freeCamera() {
    orbit(stage);
  }

  async function ready() {
    await app.start();
    gizmo = transformGizmo(stage, canvas, () => {});
    gizmo.addEventListener('mouseUp', () => {
      const { object } = gizmo;
      emit('transform', gizmoIndex, {
        position: object.position.toArray().map(round),
        rotation: [object.rotation.x, object.rotation.y, object.rotation.z].map((r) => round((r * 180) / Math.PI)),
        scale: round(object.scale.x), // escala uniforme
      });
    });
    // Solo cuenta como cambio de cámara si el arrastre no fue del gizmo
    stage.rig.controls.addEventListener('end', () => emit('camera', getCamera()));
    pickNode(stage, canvas, (node) => emit('pick', node));
    deck.onChange((state) => {
      freeCamera();
      emit('state', state);
    });
    deck.onError((error) => emit('error', error));

    window.editor = {
      on: events,
      stage,
      getCamera,

      /** Sustituye el contenido y reconstruye el slide */
      async apply(json, slide, step) {
        const next = JSON.parse(json);
        // Libera de la caché los archivos que cambiaron
        for (const [id, entry] of [...Object.entries(next.assets.models), ...Object.entries(next.assets.textures)]) {
          const signature = entry.preview ?? entry.url ?? entry.primitive;
          if (signatures.has(id) && signatures.get(id) !== signature) await assets.dispose(id);
          signatures.set(id, signature);
        }
        gizmo.detach();
        Object.keys(config).forEach((key) => replace(config[key], next[key]));
        app.refresh();
        await deck.reload(slide, step);
        // En el paso 0 se ve todo, para poder ubicar lo que luego aparece animado
        if (!step) stage.getModels().forEach((m) => { m.root.visible = true; });
      },

      setCamera(view) {
        stage.flyTo(view, 0);
        freeCamera();
      },

      /** Muestra el gizmo sobre el modelo `index`; mode = null lo oculta */
      setGizmo(index, mode) {
        const model = stage.getModels()[index];
        if (!model || !mode) return gizmo.detach();
        gizmoIndex = index;
        gizmo.setMode(mode);
        gizmo.attach(model.root);
      },

      testTransition() {
        gizmo.detach();
        return deck.preview();
      },
    };
    window.parent.onPreviewReady?.();
  }

  ready();
}
