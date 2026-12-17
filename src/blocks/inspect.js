import * as THREE from 'three';
import { defineBlock } from '../core/Registry.js';
import { showPanel } from '../ui/panel.js';

const LABELS = { final: 'Final', wireframe: 'Wireframe', normals: 'Normales', uv: 'UV', map: 'Albedo', normalMap: 'Mapa de normales', roughnessMap: 'Roughness', metalnessMap: 'Metalness', aoMap: 'AO', emissiveMap: 'Emisivo' };

const uvMaterial = () => new THREE.ShaderMaterial({
  vertexShader: `
    #include <common>
    #include <skinning_pars_vertex>
    varying vec2 vUv;
    void main() {
      vUv = uv;
      #include <skinbase_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
    }`,
  fragmentShader: `
    varying vec2 vUv;
    void main() {
      float checker = mod(floor(vUv.x * 10.0) + floor(vUv.y * 10.0), 2.0);
      gl_FragColor = vec4(vec3(fract(vUv), 0.2) * (0.6 + 0.4 * checker), 1.0);
    }`,
});

const VIEWS = {
  wireframe: () => new THREE.MeshBasicMaterial({ color: '#5cf2a0', wireframe: true }),
  normals: () => new THREE.MeshNormalMaterial(),
  uv: uvMaterial,
};

/** Vista de depuración; los canales salen del material original del GLB */
function viewMaterial(node, mode) {
  if (VIEWS[mode]) return VIEWS[mode]();
  const map = node.userData.source?.[mode];
  return new THREE.MeshBasicMaterial({ map, color: map ? '#ffffff' : '#333340', toneMapped: false });
}

let meshes = [];
let temporary = [];
let label;

function apply(mode) {
  temporary.splice(0).forEach((m) => m.dispose());
  for (const { node, material } of meshes) {
    node.material = mode === 'final' ? material : viewMaterial(node, mode);
    if (mode !== 'final') temporary.push(node.material);
  }
  label.textContent = `Vista: ${LABELS[mode] ?? mode}`;
}

const modesOf = (slide) => slide.modes ?? ['wireframe', 'normals', 'uv', 'map', 'final'];

// { type: 'inspect', title, models: [...], modes: ['wireframe', 'uv', ...] }
defineBlock({
  type: 'inspect',
  schema: ['title', 'models'],
  steps: (slide) => modesOf(slide).length,
  async build({ root, stage }, slide) {
    const { panel } = showPanel(root, { ...slide, items: undefined });
    label = panel.appendChild(document.createElement('p'));
    for (const options of slide.models) await stage.addModel(options);
    meshes = [];
    stage.getModels().forEach(({ root: model }) => model.traverse((node) => {
      if (node.isMesh) meshes.push({ node, material: node.material });
    }));
    apply('final');
  },
  step(_, slide, i) { apply(modesOf(slide)[i]); },
  // Devolver los materiales antes de que el stage los libere
  exit() { if (label) apply('final'); meshes = []; },
});
