import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

/** Órbita libre: en Studio no aplican los límites de la presentación */
export function orbit({ rig }) {
  const { controls } = rig;
  controls.enabled = controls.enableZoom = controls.enablePan = true;
  controls.minAzimuthAngle = -Infinity;
  controls.maxAzimuthAngle = Infinity;
  controls.minPolarAngle = 0;
  controls.maxPolarAngle = Math.PI;
}

/** Clic sin arrastre sobre una malla */
export function pickNode(stage, canvas, onPick) {
  const raycaster = new THREE.Raycaster();
  let start = null;
  canvas.addEventListener('pointerdown', (e) => { start = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 4) return;
    const pointer = new THREE.Vector2((e.clientX / canvas.clientWidth) * 2 - 1, 1 - (e.clientY / canvas.clientHeight) * 2);
    raycaster.setFromCamera(pointer, stage.camera);
    const hit = raycaster.intersectObjects(stage.getModels().map((m) => m.root), true)[0];
    if (hit) onPick(hit.object);
  });
}

export function transformGizmo(stage, canvas, onChange) {
  const gizmo = new TransformControls(stage.camera, canvas);
  stage.scene.add(gizmo.getHelper());
  gizmo.addEventListener('dragging-changed', (e) => { stage.rig.controls.enabled = !e.value; });
  gizmo.addEventListener('objectChange', () => onChange(gizmo.object));
  return gizmo;
}
