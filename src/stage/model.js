import { createAnimator } from './animation.js';

/**
 * Instancia un modelo de assets.json dentro del stage.
 * options: { id, name, position, rotation (grados), scale, material, finish, clip }
 */
export async function addModel(assets, parent, options) {
  // assets.json define la transformación base (Studio); el slide puede sobrescribirla
  const { id, name = id, position, rotation, scale, clip } = { ...assets.manifest.models[options.id]?.transform, ...options };
  const { scene, animations } = await assets.cloneModel(id);
  if (position) scene.position.fromArray(position);
  if (rotation) scene.rotation.set(...rotation.map((deg) => (deg * Math.PI) / 180));
  if (scale) scene.scale.setScalar(scale);
  parent.add(scene);

  const animator = createAnimator(scene, animations);
  if (clip) animator.playClip(clip);
  return { name, root: scene, animator, options };
}

/** Busca por nombre de instancia o por nombre de nodo del GLB */
export function getNode(models, name) {
  const instance = models.find((m) => m.name === name);
  if (instance) return instance.root;
  for (const { root } of models) {
    const node = root.getObjectByName(name);
    if (node) return node;
  }
  throw new Error(`No existe el nodo "${name}" en este slide`);
}

export function removeModel(model) {
  model.animator.dispose();
  model.root.removeFromParent();
}
