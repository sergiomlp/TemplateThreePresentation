import * as THREE from 'three';

const PIXEL_RATIO = { low: 1, medium: 1.5, high: 2 };

export function createRenderer(canvas, quality = 'medium') {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', alpha: true });
  // Los ShaderMaterial custom no incluyen tonemapping: solo afecta a los materiales estándar
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  setQuality(renderer, quality);
  return renderer;
}

export function setQuality(renderer, level) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, PIXEL_RATIO[level] ?? 1.5));
  resize(renderer);
}

export function resize(renderer, camera) {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  if (camera) {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
}
