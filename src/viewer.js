/* Almaty Lines - looks at the baked map without the game: map.html, used by tools/mapshots.py.
   view(x, z, eye, yaw, pitch) loads what is around a point and draws one frame. */
import * as THREE from 'three';
import { makeMaterials } from './city.js';
import { City } from './chunks.js';
import { streetMaterials } from './streetscape.js';
import { addFacades } from './facades.js';
import { facades } from './landmarks/index.js';
import { H, loadMap, map, streetName } from './map.js';

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true }),
  scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(64, 1, 0.3, 6000),
  sun = new THREE.DirectionalLight(0xfff0dc, 3);
cam.rotation.order = 'YXZ';
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
scene.background = new THREE.Color('#a9c6dc');
scene.fog = new THREE.Fog('#c3d3dc', 300, 3200);
scene.add(sun, sun.target, new THREE.HemisphereLight(0xdcebff, 0x8d8272, 1.6));
sun.castShadow = true;
sun.shadow.mapSize.setScalar(2048);
Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 10, far: 700 });
sun.shadow.normalBias = 0.1;

const mats = addFacades(makeMaterials(facades));
streetMaterials(mats);
mats.far = new THREE.MeshLambertMaterial({ vertexColors: true });
let city;
window.view = async (x, z, eye = 1.7, yaw = 0, pitch = 0, near = 300, far = 1400) => {
  Object.assign(city, { near, far });
  const t = performance.now();
  do {
    city.update(x, z, 8);
    await new Promise((r) => setTimeout(r, 5));
  } while (city.pending || city.jobs);
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  const h = H(x, z);
  cam.position.set(x, h + eye, z);
  cam.rotation.set(pitch, yaw + Math.PI, 0);
  sun.target.position.set(x, h, z);
  sun.position.set(x - 160, h + 260, z + 140);
  renderer.render(scene, cam);
  return { ...renderer.info.render, ms: Math.round(performance.now() - t), street: streetName(x, z)?.en };
};
loadMap().then(() => {
  city = new City({ mats, parent: scene, near: 300, far: 1400, replaced: new Set() });
  Object.assign(window, { city, map, H, ready: true });
});
