import * as THREE from 'three';
import { time } from './uniforms.js';
import baseVertex from './base.vert?raw';

const files = import.meta.glob('../../content/shaders/{realistic,toon,handpainted}/*', { eager: true, query: '?raw', import: 'default' });

const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
white.needsUpdate = true;

/** Material con los GLSL de content/shaders/<finish>/<slot>. El .vert es opcional. */
export function createCustom(finish, slot, { color, map, uniforms = {} }) {
  const path = `../../content/shaders/${finish}/${slot}`;
  const fragmentShader = files[`${path}.frag`];
  if (!fragmentShader) throw new Error(`Falta content/shaders/${finish}/${slot}.frag`);
  return new THREE.ShaderMaterial({
    vertexShader: files[`${path}.vert`] ?? baseVertex,
    fragmentShader,
    uniforms: {
      uTime: time,
      uColor: { value: new THREE.Color(color ?? '#ffffff') },
      uMap: { value: map ?? white },
      // Uniforms extra definidos en materials.json: { "uParam": 0 }
      ...Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])),
    },
  });
}
