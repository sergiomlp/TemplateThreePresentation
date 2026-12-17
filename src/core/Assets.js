import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const PRIMITIVES = {
  torusKnot: () => new THREE.TorusKnotGeometry(0.8, 0.28, 160, 32),
  sphere: () => new THREE.SphereGeometry(0.9, 48, 32),
  box: () => new THREE.BoxGeometry(1.4, 1.4, 1.4),
};

// blob: y data: (previsualización en Studio) se usan tal cual
const url = (path) => (/^(blob|data):/.test(path) ? path : import.meta.env.BASE_URL + path.replace(/^\//, ''));

export function createAssets(manifest) {
  const manager = new THREE.LoadingManager();
  const draco = new DRACOLoader(manager).setDecoderPath(url('draco/'));
  const gltf = new GLTFLoader(manager).setDRACOLoader(draco);
  const textureLoader = new THREE.TextureLoader(manager);
  const models = new Map();
  const textures = new Map();

  function loadModel(id) {
    if (!models.has(id)) {
      const entry = manifest.models[id];
      if (!entry) throw new Error(`Modelo sin registrar en assets.json: "${id}"`);
      if (entry.primitive) {
        const mesh = new THREE.Mesh(PRIMITIVES[entry.primitive]());
        mesh.name = id;
        models.set(id, Promise.resolve({ scene: new THREE.Group().add(mesh), animations: [] }));
      } else {
        models.set(id, gltf.loadAsync(url(entry.preview ?? entry.url)));
      }
    }
    return models.get(id);
  }

  function loadTexture(id) {
    if (!textures.has(id)) {
      const entry = manifest.textures[id];
      if (!entry) throw new Error(`Textura sin registrar en assets.json: "${id}"`);
      const texture = textureLoader.load(url(entry.preview ?? entry.url));
      texture.flipY = false; // convención glTF
      if (entry.data !== true) texture.colorSpace = THREE.SRGBColorSpace;
      textures.set(id, texture);
    }
    return textures.get(id);
  }

  async function cloneModel(id) {
    const source = await loadModel(id);
    return { scene: clone(source.scene), animations: source.animations };
  }

  async function dispose(id) {
    textures.get(id)?.dispose();
    textures.delete(id);
    const promise = models.get(id);
    if (!promise) return;
    models.delete(id);
    (await promise).scene.traverse((node) => {
      node.geometry?.dispose();
      [node.material].flat().forEach((m) => m?.dispose());
    });
  }

  return {
    manifest,
    loadModel,
    loadTexture,
    cloneModel,
    dispose,
    preload: (ids) => Promise.all(ids.map(loadModel)),
    onProgress: (fn) => { manager.onProgress = (_, loaded, total) => fn(loaded / total); },
  };
}
