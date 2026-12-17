import { get } from '../core/Registry.js';
import { composeVfx } from './vfx.js';

export const getMaterials = (node) => (node.isMesh ? [node.material].flat() : []);

/** definition: { slot, color, maps: {finish: textureId}, matcap, params, uniforms, vfx } */
export function createMaterial(definition, { finish, assets, sourceMap = null }) {
  const { slot = 'lit', maps = {}, matcap, color, params, uniforms, vfx } = definition;
  const create = get('finish', finish)[slot];
  if (!create) throw new Error(`Slot desconocido: "${slot}"`);
  const material = create({
    color: color ?? '#ffffff',
    map: maps[finish] ? assets.loadTexture(maps[finish]) : sourceMap,
    matcap: matcap ? assets.loadTexture(matcap) : null,
    params,
    uniforms,
  });
  return composeVfx(material, vfx);
}

/**
 * Prioridad: material del slide > nombre del nodo > nombre del material en el GLB.
 * Sin entrada propia, el GLB conserva su material en realista y su textura en los demás acabados.
 */
export function assignMaterial(node, context) {
  const { definitions, override, finish } = context;
  // Se guarda el original para poder cambiar de acabado
  const source = (node.userData.source ??= [node.material].flat()[0]);
  const id = [override, node.name, source.name].find((key) => key && definitions[key]);
  const definition = definitions[id ?? 'default'];
  const fromGlb = source.name || source.map;

  if (!id && fromGlb && finish === 'realistic') {
    node.material = composeVfx(source.clone(), definition.vfx);
  } else {
    // Sin entrada propia, el color default no debe teñir la textura del GLB
    const base = !id && source.map ? { ...definition, color: '#ffffff' } : definition;
    node.material = createMaterial(base, { ...context, sourceMap: source.map });
  }
  node.material.name = id ?? source.name ?? 'default';
}

export function assignMaterials(root, context) {
  root.traverse((node) => node.isMesh && assignMaterial(node, context));
}

export function disposeMaterials(root) {
  root.traverse((node) => getMaterials(node).forEach((m) => m.dispose()));
}

/** Copia independiente para animar un nodo sin afectar a los demás */
export function cloneForNode(node) {
  const source = node.material;
  const copy = source.clone();
  copy.userData.uniforms = source.userData.uniforms;
  copy.onBeforeCompile = source.onBeforeCompile;
  copy.customProgramCacheKey = source.customProgramCacheKey;
  node.material = copy;
  return copy;
}
