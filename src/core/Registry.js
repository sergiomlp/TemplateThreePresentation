const registry = { block: new Map(), action: new Map(), material: new Map(), finish: new Map() };

function define(type, name, value) {
  registry[type].set(name, value);
  return value;
}

const noop = () => {};

export const defineBlock = (block) =>
  define('block', block.type, { schema: [], build: noop, enter: noop, step: noop, exit: noop, dispose: noop, ...block });
export const defineAction = (name, run) => define('action', name, run);
export const defineMaterial = (name, create) => define('material', name, create);
export const defineFinish = (name, finish) => define('finish', name, finish);

export function get(type, name) {
  const value = registry[type].get(name);
  if (!value) {
    const options = [...registry[type].keys()].join(', ');
    throw new Error(`No existe ${type} "${name}". Disponibles: ${options}`);
  }
  return value;
}
