import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

// El canvas es transparente: el degradé lo pinta CSS
// Sin colores propios manda el preset gráfico
export function setGradient(colorA, colorB) {
  const { style } = document.documentElement;
  colorA ? style.setProperty('--bg-a', colorA) : style.removeProperty('--bg-a');
  colorB ? style.setProperty('--bg-b', colorB) : style.removeProperty('--bg-b');
}

let room = null;

/** Entorno para el acabado realista: HDR propio o estudio generado */
export async function setEnvironment(renderer, scene, hdr) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  if (hdr) {
    const texture = await new HDRLoader().loadAsync(import.meta.env.BASE_URL + hdr);
    scene.environment?.userData.hdr && scene.environment.dispose();
    scene.environment = pmrem.fromEquirectangular(texture).texture;
    scene.environment.userData.hdr = true;
    texture.dispose();
  } else {
    room ??= pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = room;
  }
  scene.environmentIntensity = 0.5;
  pmrem.dispose();
}
