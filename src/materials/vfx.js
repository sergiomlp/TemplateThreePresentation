import { time } from './uniforms.js';

const chunks = import.meta.glob('../../content/shaders/vfx/*', { eager: true, query: '?raw', import: 'default' });
const chunk = (name, stage) => chunks[`../../content/shaders/vfx/${name}.${stage}`];
const uniformName = (name) => 'u' + name[0].toUpperCase() + name.slice(1); // vfx1 -> uVfx1

/** Inyecta los VFX en cualquier material (estándar o custom) */
export function composeVfx(material, list = []) {
  if (!list.length) return material;
  const uniforms = (material.userData.uniforms ??= {});
  list.forEach((name) => {
    if (!chunk(name, 'frag')) throw new Error(`VFX sin archivos: ${name}`);
    uniforms[uniformName(name)] = { value: 0 };
  });

  const header = (stage) => [
    'uniform float uTime;',
    ...list.map((n) => `uniform float ${uniformName(n)};`),
    ...list.map((n) => chunk(n, stage)),
  ].join('\n') + '\n';
  const calls = (suffix, arg) => list.map((n) => `${n}${suffix}(${arg});`).join('\n');

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uTime: time });
    const isCustom = material.isShaderMaterial;
    const vertexHook = isCustom ? '// @vfx-vertex' : '#include <begin_vertex>';
    const fragmentHook = isCustom ? '// @vfx-fragment' : '#include <opaque_fragment>';
    // Los shaders custom ya pueden declarar uTime
    const clean = (code) => code.replace(/uniform float uTime;/g, '');
    shader.vertexShader = header('vert') + clean(shader.vertexShader)
      .replace(vertexHook, `${vertexHook}\n${calls('Vertex', 'transformed')}`);
    shader.fragmentShader = header('frag') + clean(shader.fragmentShader)
      .replace(fragmentHook, `${fragmentHook}\n${calls('Fragment', 'gl_FragColor')}`);
  };
  material.customProgramCacheKey = () => list.join();
  return material;
}
