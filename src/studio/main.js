import { el } from '../ui/dom.js';
import { PRESETS } from '../ui/theme.js';
import { TRANSITIONS } from '../fx/transitions.js';
import { validate, saveContent, downloadJSON } from './exporter.js';
import { section, field, wide, button, input, area, select, fileButton, importAsset, listNodes, editMaterial, editStage } from './inspector.js';
import { cameraPanel } from './camera-panel.js';
import { TEMPLATES, slideFields, stepsEditor } from './slide-form.js';
import deck from '../../content/deck.json';
import theme from '../../content/theme.json';
import assets from '../../content/assets.json';
import materials from '../../content/materials.json';
import stages from '../../content/stages.json';

const FINISHES = ['realistic', 'toon', 'handpainted'];
const HAS_MODELS = ['model', 'inspect', 'cards'];

const content = structuredClone({ deck, theme, assets, materials, stages });
const files = new Map(); // archivos pendientes de escribir en public/
const slides = content.deck.slides;
const state = { slide: 0, step: 0, model: 0, node: null, target: 'nodo', gizmo: null, dirty: false };

const $ = (id) => document.querySelector(id);
const editor = () => $('#preview').contentWindow.editor;
const current = () => slides[state.slide];
const stageName = () => current().stage ?? 'default';
const status = (message) => { $('#status').textContent = message; };
let camera;

/* ── Sincronización con la vista previa ── */

let pending;
/** Cambio de contenido: reconstruye el slide en la vista previa */
function commit() {
  state.dirty = true;
  clearTimeout(pending);
  pending = setTimeout(async () => {
    status('');
    await editor().apply(JSON.stringify(content), state.slide, state.step);
    renderScene();
  }, 120);
}

async function goTo(slide, step = 0) {
  state.slide = Math.max(0, Math.min(slide, slides.length - 1));
  Object.assign(state, { step, model: 0, node: null, gizmo: null });
  renderSlide();
  renderTimeline();
  await editor().apply(JSON.stringify(content), state.slide, step);
  renderScene();
}

function setCamera(view) {
  current().camera = structuredClone(view);
  state.dirty = true;
  editor().setCamera(view);
}

/* ── Operaciones sobre slides ── */

function insert(slide) {
  slides.splice(state.slide + 1, 0, slide);
  state.dirty = true;
  goTo(state.slide + 1);
}

function newSlide(type) {
  const slide = { type, section: current().section, ...structuredClone(TEMPLATES[type]) };
  const id = Object.keys(content.assets.models)[0];
  slide.models?.forEach((m) => { m.id ||= id; });
  slide.items?.forEach((item) => { if (item.model === '') item.model = id; });
  insert(slide);
}

function remove() {
  if (slides.length === 1 || !confirm(`¿Eliminar el slide ${state.slide + 1}?`)) return;
  slides.splice(state.slide, 1);
  state.dirty = true;
  goTo(state.slide);
}

function move(delta) {
  const to = state.slide + delta;
  if (to < 0 || to >= slides.length) return;
  [slides[state.slide], slides[to]] = [slides[to], slides[state.slide]];
  state.dirty = true;
  goTo(to);
}

/* ── Paneles ── */

function renderTimeline() {
  const slide = current();
  const steps = state.steps;
  $('#timeline').replaceChildren(
    el('div', { class: 'row' },
      button('◀', () => goTo(state.slide - 1), { class: 'icon', 'aria-label': 'Slide anterior' }),
      input('range', state.slide + 1, () => {}, { id: 'slide-slider', min: 1, max: slides.length, step: 1, 'aria-label': 'Slide' }),
      button('▶', () => goTo(state.slide + 1), { class: 'icon', 'aria-label': 'Slide siguiente' }),
      el('strong', {}, `${state.slide + 1} / ${slides.length} · ${slide.title ?? slide.question ?? slide.type}`),
    ),
    steps ? el('div', { class: 'row' },
      el('span', {}, `Paso ${state.step} de ${steps}`),
      input('range', state.step, () => {}, { id: 'step-slider', min: 0, max: steps, step: 1, 'aria-label': 'Paso' }),
    ) : '',
  );
  // Se navega al soltar: reconstruir en cada movimiento sería lento
  $('#slide-slider').oninput = null;
  $('#slide-slider').onchange = (e) => goTo(e.target.value - 1);
  const stepSlider = $('#step-slider');
  if (stepSlider) {
    stepSlider.oninput = null;
    stepSlider.onchange = (e) => {
      state.step = Number(e.target.value);
      editor().apply(JSON.stringify(content), state.slide, state.step).then(renderScene);
    };
  }
}

function renderSlide() {
  const slide = current();
  const set = (key, value) => {
    if (value) slide[key] = value;
    else delete slide[key];
    commit();
  };
  const addType = select(Object.keys(TEMPLATES), 'bullets', () => {});

  $('#slide-panel').replaceChildren(
    section('Slides',
      el('div', { class: 'row' }, button('← Mover', () => move(-1)), button('Mover →', () => move(1))),
      el('div', { class: 'row' }, button('Duplicar', () => insert(structuredClone(slide))), button('Eliminar', remove)),
      el('div', { class: 'row' }, addType, button('+ Nuevo', () => newSlide(addType.value))),
    ),
    section(`Contenido · ${slide.type}`, slideFields(slide, {
      commit: () => { commit(); renderTimeline(); },
      importMedia: (file) => {
        const path = importAsset(content.assets, files, file, 'media');
        status('El archivo se verá tras guardar');
        setTimeout(renderSlide);
        return path;
      },
    })),
    section('Presentación del slide',
      field('Sección', input('text', slide.section, (v) => set('section', v))),
      field('Transición', select(['', ...TRANSITIONS], slide.transition, (v) => set('transition', v))),
      slide.transition === 'motion' || (!slide.transition && content.deck.transition === 'motion')
        ? field('Desfase (s)', input('number', slide.transitionSpread ?? 1.4, (v) => set('transitionSpread', Math.min(2, Number(v))), { min: 0, max: 2, step: 0.1 }))
        : '',
      button('▶ Probar transición', () => editor().testTransition().then(renderScene)),
      field('Acabado', select(['', ...FINISHES], slide.finish, (v) => set('finish', v))),
      field('Bloom', input('number', slide.bloom?.strength ?? 0, (v) => set('bloom', Number(v) ? { ...slide.bloom, strength: Number(v) } : null), { min: 0, max: 2, step: 0.1 })),
      wide('Notas del presentador', area(slide.notes, (v) => set('notes', v), 3)),
    ),
    section('Pasos', stepsEditor(slide, { commit, rerender: () => { renderSlide(); } })),
  );
}

function modelSection() {
  const slide = current();
  if (!HAS_MODELS.includes(slide.type)) return null;
  const list = (slide.models ??= []);
  const ids = Object.keys(content.assets.models);
  const entry = list[state.model];
  const set = (key, value) => {
    if (value) entry[key] = value;
    else delete entry[key];
    commit();
  };
  const gizmo = (mode) => {
    state.gizmo = state.gizmo === mode ? null : mode;
    editor().setGizmo(state.model, state.gizmo);
    renderScene();
  };

  return section('Modelos',
    list.length > 1 && el('div', { class: 'row' }, list.map((m, i) => button(m.name ?? m.id, () => {
      Object.assign(state, { model: i, node: null });
      renderScene();
    }, { 'aria-pressed': i === state.model }))),
    entry && [
      field('Modelo', select(ids, entry.id, (v) => { state.node = null; set('id', v); })),
      field('Nombre', input('text', entry.name, (v) => set('name', v))),
      field('Material', select(['', ...Object.keys(content.materials)], entry.material, (v) => set('material', v))),
      el('div', { class: 'row' }, [['translate', 'Mover'], ['rotate', 'Rotar'], ['scale', 'Escalar']].map(([mode, label]) =>
        button(label, () => gizmo(mode), { 'aria-pressed': state.gizmo === mode }))),
      button('Restablecer posición', () => {
        delete entry.position;
        delete entry.rotation;
        delete entry.scale;
        commit();
      }),
    ],
    fileButton('Importar GLB', '.glb', (file) => {
      const id = importAsset(content.assets, files, file, 'models');
      if (entry) entry.id = id;
      else list.push({ id, name: 'hero' });
      state.node = null;
      commit();
    }),
    el('div', { class: 'row' },
      button('+ Modelo', () => { list.push({ id: ids[0], name: `modelo${list.length + 1}` }); state.model = list.length - 1; commit(); }),
      button('Quitar', () => { list.splice(state.model, 1); state.model = 0; state.node = null; commit(); }),
    ),
  );
}

function materialSection() {
  const { stage } = editor();
  const model = stage.getModels()[state.model];
  if (!model) return null;
  let node = null;
  model.root.traverse((child) => {
    if (child.isMesh && (!node || child.name === state.node)) node = child;
  });
  if (!node) return null;
  return section('Material y animación',
    listNodes(model, node, (picked) => { state.node = picked.name; renderScene(); }),
    editMaterial({
      node, override: model.options.material, target: state.target, materials: content.materials, assets: content.assets, files,
      finish: model.options.finish ?? stage.getFinish(),
      onTarget: (v) => { state.target = v; renderScene(); },
      onChange: commit,
    }),
    model.animator.names.length > 0 && field('Animación', select(['', ...model.animator.names], current().models?.[state.model]?.clip, (v) => {
      const entry = current().models?.[state.model];
      if (!entry) return;
      if (v) entry.clip = v;
      else delete entry.clip;
      commit();
    })),
  );
}

function cameraSection() {
  camera = cameraPanel(editor().getCamera(), setCamera);
  return section('Cámara del slide',
    el('p', {}, 'Arrastra en la vista para girar, rueda para acercar, clic derecho para desplazar.'),
    camera.nodes,
    button('Volver a la cámara general', () => { delete current().camera; commit(); }),
    button('Usar como cámara general', () => {
      content.stages[stageName()].camera = editor().getCamera();
      delete current().camera;
      commit();
    }),
  );
}

function renderScene() {
  const slide = current();
  const global = content.deck;
  const scroll = $('#scene-panel').scrollTop;
  $('#scene-panel').replaceChildren(...[
    cameraSection(),
    modelSection(),
    materialSection(),
    section('Escena',
      field('Stage', select(Object.keys(content.stages), stageName(), (v) => { slide.stage = v; delete slide.camera; commit(); })),
      button('Nuevo stage', () => {
        const name = prompt('Nombre del stage')?.trim();
        if (!name || content.stages[name]) return;
        content.stages[name] = structuredClone(content.stages[stageName()]);
        slide.stage = name;
        commit();
      }),
      editStage({ config: content.stages[stageName()], onChange: commit }),
    ),
    section('Toda la presentación',
      field('Preset', select(PRESETS, content.theme.preset ?? 'neon', (v) => {
        content.theme.preset = v;
        delete content.theme.colors; // los colores propios taparían el preset
        delete content.theme.font;
        commit();
      })),
      field('Marca', input('text', content.theme.brand, (v) => { content.theme.brand = v; commit(); })),
      field('Transición', select(TRANSITIONS, global.transition ?? 'none', (v) => { global.transition = v; commit(); renderSlide(); })),
      field('Acabado', select(FINISHES, global.finish ?? 'realistic', (v) => { global.finish = v; commit(); })),
    ),
    button(import.meta.env.DEV ? 'Guardar en el proyecto' : 'Descargar JSON', save, { class: 'primary' }),
  ].filter(Boolean));
  $('#scene-panel').scrollTop = scroll;
  if (state.gizmo) editor().setGizmo(state.model, state.gizmo);
}

async function save() {
  const errors = validate(content);
  if (errors.length) return status(errors.join('\n'));
  try {
    if (import.meta.env.DEV) await saveContent(content, files);
    else downloadJSON(content);
    state.dirty = false;
    status('Guardado');
  } catch (error) {
    status(error.message);
  }
}

new ResizeObserver(([entry]) => {
  $('#preview').style.transform = `scale(${entry.contentRect.width / 1280})`;
}).observe($('.stage-box'));

window.addEventListener('beforeunload', (e) => { if (state.dirty) e.preventDefault(); });

window.onPreviewReady = () => {
  Object.assign(editor().on, {
    state({ slide, step, steps }) {
      const changed = slide !== state.slide;
      Object.assign(state, { slide, step, steps });
      if (changed) renderSlide();
      renderTimeline();
    },
    camera(view) {
      // Con un paso activo la vista puede venir de una acción: no se guarda
      if (state.step) return status('Vuelve al paso 0 para guardar la cámara');
      current().camera = view;
      state.dirty = true;
      camera.set(view);
    },
    pick(node) { state.node = node.name; renderScene(); },
    transform(index, transform) {
      Object.assign(current().models[index], transform);
      state.dirty = true;
    },
    error(error) { status(error.message); },
  });
  goTo(Number(sessionStorage.getItem('studio-slide')) || 0);
};
window.addEventListener('pagehide', () => sessionStorage.setItem('studio-slide', state.slide));
// Si la vista previa cargó antes que este módulo
if (editor()) window.onPreviewReady();
