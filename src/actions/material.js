import { defineAction } from '../core/Registry.js';
import { getMaterials } from '../materials/factory.js';
import { tweenUniform } from '../materials/uniforms.js';

function forEachMaterial(node, fn) {
  node.traverse((child) => getMaterials(child).forEach(fn));
}

// { do: 'tweenParam', target, param: 'uParam' | 'roughness', to, duration }
defineAction('tweenParam', ({ stage }, { target, param, to, duration = 1 }, instant) => {
  forEachMaterial(stage.getNode(target), (m) => tweenUniform(m, param, to, instant ? 0 : duration));
});

// { do: 'vfx', target, name: 'vfx1', to, duration } — el VFX debe estar en materials.json
defineAction('vfx', ({ stage }, { target, name, to = 1, duration = 1 }, instant) => {
  const uniform = 'u' + name[0].toUpperCase() + name.slice(1);
  forEachMaterial(stage.getNode(target), (m) => tweenUniform(m, uniform, to, instant ? 0 : duration));
});

// { do: 'finish', to: 'toon' }
defineAction('finish', ({ stage }, { to }) => stage.setFinish(to));
