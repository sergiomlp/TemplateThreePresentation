import * as THREE from 'three';
import { defineFinish } from '../../core/Registry.js';
import { createCustom } from '../custom.js';

const PHYSICAL = ['clearcoat', 'transmission', 'sheen', 'iridescence'];
const custom = (slot) => (options) => createCustom('realistic', slot, options);

defineFinish('realistic', {
  unlit: ({ color, map }) => new THREE.MeshBasicMaterial({ color, map }),
  lit: ({ color, map, params = {} }) => {
    const Material = PHYSICAL.some((key) => key in params) ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    return new Material({ color, map, ...params });
  },
  matcap: ({ color, map, matcap }) => new THREE.MeshMatcapMaterial({ color, map, matcap }),
  c1: custom('c1'),
  c2: custom('c2'),
  c3: custom('c3'),
});
