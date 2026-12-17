import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createComposer(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass());
  return composer;
}

/** Inserta antes del OutputPass */
export const addPass = (composer, pass) => composer.insertPass(pass, composer.passes.length - 1);

/** El bloom no respeta el canvas transparente: el degradé pasa a la escena */
function gradient() {
  const styles = getComputedStyle(document.documentElement);
  const [a, b] = ['--bg-a', '--bg-b'].map((name) => styles.getPropertyValue(name).trim());
  const canvas = Object.assign(document.createElement('canvas'), { width: 2, height: 256 });
  const context = canvas.getContext('2d');
  const fill = context.createLinearGradient(0, 0, 0, 256);
  fill.addColorStop(0, a);
  fill.addColorStop(1, b);
  context.fillStyle = fill;
  context.fillRect(0, 0, 2, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** slide.bloom: { strength, radius, threshold }. Sin bloom se renderiza directo. */
export function createPost(renderer, scene, camera) {
  let composer = null;

  function clear() {
    composer?.passes.forEach((pass) => pass.dispose?.());
    composer?.dispose();
    composer = null;
    scene.background?.dispose();
    scene.background = null;
  }

  return {
    set(bloom) {
      clear();
      if (!bloom) return;
      const { strength = 0.6, radius = 0.4, threshold = 0.85 } = bloom;
      scene.background = gradient();
      composer = createComposer(renderer, scene, camera);
      composer.setPixelRatio(renderer.getPixelRatio());
      addPass(composer, new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), strength, radius, threshold));
      this.resize();
    },
    resize: () => composer?.setSize(innerWidth, innerHeight),
    render: () => (composer ? composer.render() : renderer.render(scene, camera)),
    clear,
  };
}
