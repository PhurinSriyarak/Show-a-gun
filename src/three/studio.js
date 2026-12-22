// Lighting shared by the live view, thumbnails and photos, plus the
// off-screen renderer that makes the last two.
import * as THREE from 'three';
import { GUNS, partOf } from '../data/catalog';
import { assemble, isReady, makePart, whenReady, MM } from './assemble';
import { holdBuild } from './hold';

function softboxRoom() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#8b9095');
  const panel = (power, w, h, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(7, 12, 4, [0, 9, 3]);
  panel(4.5, 10, 2, [-3, 4, 10]);
  panel(4.5, 10, 2, [3, 4, -10]);
  panel(3, 2, 7, [-11, 2, 2]);
  panel(3, 2, 7, [11, 2, 2]);
  panel(0.15, 20, 20, [0, -9, 0]);
  return scene;
}

export function makeEnvironment(gl) {
  const pmrem = new THREE.PMREMGenerator(gl);
  const texture = pmrem.fromScene(softboxRoom(), 0.03).texture;
  pmrem.dispose();
  return texture;
}

export function tuneRenderer(gl) {
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.35;
}

export function softenShadow(light) {
  light.shadow.radius = 7;
  light.shadow.blurSamples = 16;
  light.shadow.bias = -0.0008;
  light.shadow.normalBias = 0.03;
}

/** Point the main light at a subject, with a shadow area just big enough for it. */
export function aimSun(light, { center, reach = 7, behind = false }) {
  const k = reach / 7;
  light.position.copy(center).add(new THREE.Vector3(-2, 9, behind ? -5 : 5).multiplyScalar(k));
  light.target.position.copy(center);
  light.target.updateMatrixWorld();
  Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 24 * k });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.03 * Math.max(1, k) ** 2; // a wider map needs more room against speckles
}

let shop;
function studio() {
  if (shop) return shop;
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  tuneRenderer(gl);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(gl);
  const key = new THREE.DirectionalLight('#fff', 1.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  softenShadow(key);
  const fill = new THREE.DirectionalLight('#fff', 1.1);
  fill.position.set(2, 5, -8);
  scene.add(key, key.target, fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.receiveShadow = true;
  scene.add(floor);
  shop = { gl, scene, key, floor, camera: new THREE.PerspectiveCamera(20, 1, 0.1, 200) };
  return shop;
}

function shoot(object, dir, w, h, { background = null, shadow = false, margin = 1.08, type = 'image/png', held = null } = {}) {
  const { gl, scene, key, floor, camera } = studio();
  gl.setPixelRatio(1);
  gl.setSize(w, h, false);
  scene.background = background && new THREE.Color(background);
  scene.add(object);
  object.updateMatrixWorld(true);
  const box = held ? held.view : new THREE.Box3().setFromObject(object, true);
  const center = box.getCenter(new THREE.Vector3());
  camera.aspect = w / h;
  camera.position.copy(center).add(new THREE.Vector3(...dir).normalize().multiplyScalar(fitDistance(box, dir, camera, margin)));
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  aimSun(key, { center: held ? held.box.getCenter(new THREE.Vector3()) : center, reach: held ? 11 : 6, behind: dir[2] < 0 });
  key.castShadow = shadow;
  floor.visible = shadow;
  floor.position.y = held ? held.floor : box.min.y - 0.25;
  gl.render(scene, camera);
  scene.remove(object);
  return gl.domElement.toDataURL(type, 0.92);
}

/** Distance at which every corner of the box is inside the frame. */
export function fitDistance(box, dir, camera, margin = 1.1) {
  const f = new THREE.Vector3(...dir).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(f).normalize();
  const up = f.clone().cross(right);
  const tan = Math.tan((camera.fov * Math.PI) / 360);
  const c = box.getCenter(new THREE.Vector3());
  let far = 0;
  for (let i = 0; i < 8; i++) {
    const v = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(c);
    const need = Math.max(Math.abs(v.dot(right)) / (tan * camera.aspect), Math.abs(v.dot(up)) / tan) * margin;
    far = Math.max(far, need + v.dot(f));
  }
  return far;
}

const thumbs = new Map();
/** Picture of one part, or of a whole gun as it starts out; null while a model is still loading. */
export function thumbnail(def, part, color) {
  const of = part || def;
  if (!thumbs.has(of)) thumbs.set(of, new Map());
  const made = thumbs.get(of);
  if (made.has(color)) return made.get(color);
  const object = part ? makePart(def, part, color, { front: -46, rear: 46, hg: partOf(GUNS[0].start, 'handguard') }) : isReady(def.start) && assemble(def.start);
  if (!object?.children?.length) return null;
  if (part) object.scale.setScalar(MM);
  // most show their left side; `thumbFrom: 'right'` turns the camera round
  const url = shoot(object, [-0.35, 0.22, def.thumbFrom === 'right' ? -1 : 1], 400, 275);
  made.set(color, url);
  return url;
}

export const ANGLES = [
  { id: 'left', dir: [0, 0.05, 1] },
  { id: 'right', dir: [0, 0.05, -1] },
  { id: 'frontLeft', dir: [-1, 0.35, 1] },
  { id: 'frontRight', dir: [-1, 0.35, -1] },
  { id: 'rearLeft', dir: [1, 0.35, 1] },
  { id: 'rearRight', dir: [1, 0.35, -1] },
];

export async function photo(build, angle, width, background, figure) {
  await whenReady(build);
  const h = Math.round((width * 9) / 16);
  const held = figure && holdBuild(figure, build);
  const object = new THREE.Group().add(assemble(build));
  if (held) object.add(held.mesh.clone());
  return shoot(object, angle.dir, width, h, { background, shadow: true, margin: held ? 1.04 : 1.14, held });
}
