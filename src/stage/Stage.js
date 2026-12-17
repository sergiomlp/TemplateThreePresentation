import * as THREE from 'three';
import gsap from 'gsap';
import { createCamera, setView, flyTo, stopFlight, limitOrbit } from './camera.js';
import { applyLights } from './lights.js';
import { setGradient, setEnvironment } from './background.js';
import { addModel, getNode, removeModel } from './model.js';
import { assignMaterials, disposeMaterials, getMaterials } from '../materials/factory.js';

/** Un solo canvas y una sola escena: cada slide entra y sale de ella */
export function createStage({ renderer, assets, materials, stages, deck }) {
  const scene = new THREE.Scene();
  const rig = createCamera(renderer.domElement);
  const lights = new THREE.Group();
  const content = new THREE.Group();
  scene.add(lights, content);
  let models = [];
  let finish = deck.finish ?? 'realistic';

  const applyMaterials = (model, name = finish) =>
    assignMaterials(model.root, { definitions: materials, assets, finish: model.options.finish ?? name, override: model.options.material });

  async function enterStage(slide) {
    const config = stages[slide.stage ?? 'default'];
    if (!config) throw new Error(`Stage sin definir en stages.json: "${slide.stage}"`);
    finish = slide.finish ?? deck.finish ?? 'realistic';
    // El slide puede fijar su propia cámara (Studio)
    setView(rig, { ...config.camera, ...slide.camera });
    limitOrbit(rig, config.orbit);
    await applyLook(config);
  }

  async function applyLook(config) {
    applyLights(lights, config.lights);
    setGradient(...(config.background ?? []));
    await setEnvironment(renderer, scene, config.environment);
  }

  async function add(options) {
    const model = await addModel(assets, content, options);
    applyMaterials(model);
    models.push(model);
    return model;
  }

  function exitStage() {
    stopFlight(rig);
    models.forEach((model) => {
      model.root.traverse((node) => {
        gsap.killTweensOf([node.scale, node.position, node.rotation]);
        getMaterials(node).forEach((m) => gsap.killTweensOf([m, ...Object.values(m.userData.uniforms ?? {})]));
      });
      disposeMaterials(model.root);
      removeModel(model);
    });
    models = [];
  }

  return {
    scene,
    camera: rig.camera,
    rig,
    applyLook,
    getModels: () => models,
    getFinish: () => finish,
    enterStage,
    exitStage,
    addModel: add,
    getNode: (name) => getNode(models, name),
    getModel: (name) => models.find((m) => m.name === name),
    flyTo: (view, duration) => flyTo(rig, view, duration),
    canOrbit: () => rig.controls.enabled,
    setFinish(name) {
      finish = name;
      models.forEach((model) => { disposeMaterials(model.root); applyMaterials(model, name); });
    },
    update(delta) {
      rig.controls.update();
      models.forEach((m) => m.animator.update(delta));
    },
    render: () => renderer.render(scene, rig.camera),
  };
}
