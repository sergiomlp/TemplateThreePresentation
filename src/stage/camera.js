import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createCamera(canvas) {
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enableZoom = false; // la rueda navega
  controls.enablePan = false;
  return { camera, controls };
}

export function limitOrbit({ camera, controls }, limits = {}) {
  const { enabled = false, azimuth = 180, polar = [0, 180] } = limits;
  const rad = THREE.MathUtils.degToRad;
  controls.enabled = enabled;
  // Límites relativos a la vista actual
  const current = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  controls.minAzimuthAngle = azimuth >= 180 ? -Infinity : current.theta - rad(azimuth);
  controls.maxAzimuthAngle = azimuth >= 180 ? Infinity : current.theta + rad(azimuth);
  controls.minPolarAngle = rad(polar[0]);
  controls.maxPolarAngle = rad(polar[1]);
}

export function setView({ camera, controls }, view) {
  if (view.position) camera.position.fromArray(view.position);
  if (view.target) controls.target.fromArray(view.target);
  if (view.fov) camera.fov = view.fov;
  camera.updateProjectionMatrix();
  controls.update();
}

export function flyTo(rig, view, duration = 1.2) {
  const { camera, controls } = rig;
  stopFlight(rig);
  if (!duration) return setView(rig, view);
  const tweens = { duration, ease: 'power2.inOut' };
  if (view.target) {
    const [x, y, z] = view.target;
    gsap.to(controls.target, { x, y, z, ...tweens });
  }
  if (view.position) {
    const [x, y, z] = view.position;
    gsap.to(camera.position, { x, y, z, ...tweens });
  }
}

export function stopFlight({ camera, controls }) {
  gsap.killTweensOf([camera.position, controls.target]);
}
