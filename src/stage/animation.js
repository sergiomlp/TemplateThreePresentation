import * as THREE from 'three';

export function createAnimator(root, clips) {
  const mixer = new THREE.AnimationMixer(root);
  let current = null;

  const action = (name) => {
    const clip = THREE.AnimationClip.findByName(clips, name);
    if (!clip) throw new Error(`Clip "${name}" no existe. Disponibles: ${clips.map((c) => c.name).join(', ')}`);
    return mixer.clipAction(clip);
  };

  return {
    names: clips.map((c) => c.name),
    playClip(name) {
      current?.stop();
      current = action(name).reset().play();
    },
    stopClip() {
      current?.stop();
      current = null;
    },
    crossfade(from, to, duration = 0.4) {
      const next = action(to).reset().play();
      action(from).crossFadeTo(next, duration, false);
      current = next;
    },
    onClipLoop(fn) {
      mixer.addEventListener('loop', fn);
      return () => mixer.removeEventListener('loop', fn);
    },
    update: (delta) => mixer.update(delta),
    dispose: () => mixer.stopAllAction(),
  };
}
