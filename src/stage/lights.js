import * as THREE from 'three';

const PRESETS = {
  studio: [
    () => new THREE.HemisphereLight('#ffffff', '#223', 0.6),
    () => directional('#ffffff', 2, [3, 4, 5]),
    () => directional('#8f7cff', 1.5, [-4, 2, -3]),
  ],
  flat: [() => new THREE.AmbientLight('#ffffff', 2)],
  dramatic: [() => directional('#ffd9b0', 3, [4, 2, 1]), () => directional('#4060ff', 1, [-4, 1, -2])],
};

function directional(color, intensity, position) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.fromArray(position);
  return light;
}

export function applyLights(group, preset = 'studio') {
  group.clear();
  (PRESETS[preset] ?? PRESETS.studio).forEach((create) => group.add(create()));
}
