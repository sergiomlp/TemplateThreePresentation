import * as THREE from 'three';

const ticks = new Set();
const timer = new THREE.Timer();

export const onTick = (fn) => ticks.add(fn);
export const offTick = (fn) => ticks.delete(fn);

export function startLoop(renderer, render) {
  renderer.setAnimationLoop((time) => {
    timer.update(time);
    const delta = Math.min(timer.getDelta(), 0.1);
    ticks.forEach((fn) => fn(delta, timer.getElapsed()));
    render();
  });
}

export const stopLoop = (renderer) => renderer.setAnimationLoop(null);
