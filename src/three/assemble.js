// Turns a build into THREE groups, one per category.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from './kit';
import { CATEGORIES, COLORS, findPart } from '../data/catalog';
import { baseX } from '../lib/build';

export const MM = 0.01;

const FINISH = {
  alu: { metalness: 0.45, roughness: 0.46 },
  poly: { metalness: 0, roughness: 0.66 },
  steel: { metalness: 0.65, roughness: 0.38 },
};

const std = (color, more) => new THREE.MeshStandardMaterial({ color, ...more });
const FIXED = {
  steel: std('#2a2d30', { metalness: 0.75, roughness: 0.4 }),
  bolt: std('#8d9297', { metalness: 0.9, roughness: 0.32 }),
  rubber: std('#17191a', { roughness: 0.9 }),
  dark: std('#050505', { roughness: 1 }),
  orange: std('#ff5a12', { roughness: 0.5 }),
  red: std('#ff2a1e', { emissive: '#ff1a10', emissiveIntensity: 1.6 }),
  lamp: std('#f6f3e4', { metalness: 0.3, roughness: 0.15, emissive: '#fff3c8', emissiveIntensity: 0.25 }),
  lens: new THREE.MeshPhysicalMaterial({ color: '#31527e', metalness: 0.6, roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1, side: THREE.DoubleSide }),
};

const tinted = new Map();
function bodyMaterial(colorId, finish) {
  const key = `${colorId}/${finish}`;
  if (!tinted.has(key)) {
    const hex = COLORS.find((c) => c.id === colorId).hex;
    tinted.set(key, std(hex, { ...FINISH[finish], side: THREE.DoubleSide }));
  }
  return tinted.get(key);
}

/* ---------- .glb parts ---------- */

const models = new Map();
const listeners = new Set();
let version = 0;
const changed = () => {
  version++;
  listeners.forEach((fn) => fn());
};
export const modelStore = {
  subscribe: (fn) => (listeners.add(fn), () => listeners.delete(fn)),
  version: () => version,
};

function loadModel(url) {
  if (models.has(url)) return models.get(url);
  const entry = { status: 'loading', scene: null };
  entry.ready = new GLTFLoader()
    .loadAsync(import.meta.env.BASE_URL + url)
    .then((gltf) => {
      // converted files often carry wrong normals and bounds, so work them out again
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        const g = o.geometry.clone();
        for (const name of Object.keys(g.attributes)) if (name !== 'position') g.deleteAttribute(name);
        o.geometry = toCreasedNormals(g, 0.6);
        o.geometry.computeBoundingBox();
        o.geometry.computeBoundingSphere();
      });
      Object.assign(entry, { status: 'ready', scene: gltf.scene });
    })
    .catch((error) => {
      console.warn(`Could not load ${url}`, error);
      entry.status = 'error';
    })
    .finally(changed);
  models.set(url, entry);
  return entry;
}

/** Resolves once every .glb used by the build has settled. */
export const whenReady = (build) =>
  Promise.all(CATEGORIES.map((c) => findPart(c.id, build[c.id].id)).filter((x) => x.model).map((x) => loadModel(x.model).ready));

/** Nudge a .glb into place while developing (see FitPanel). */
export function updateFit(part, fit) {
  part.fit = { ...part.fit, ...fit };
  changed();
}

/* ---------- parts ---------- */

const geometries = new Map();
function partGeometry(cat, part, ctx) {
  const key = cat === 'sights' ? `${cat}/${part.id}/${ctx.front}` : `${cat}/${part.id}`;
  if (!geometries.has(key)) {
    const kit = new Kit();
    part.build(kit, ctx);
    geometries.set(key, kit.build());
  }
  return geometries.get(key);
}

export function makePart(def, part, color, ctx = { front: -235, rear: 186 }) {
  const group = new THREE.Group();
  const body = bodyMaterial(color, part.finish || def.finish);
  if (part.model) {
    const entry = loadModel(part.model);
    if (entry.scene) {
      const model = entry.scene.clone();
      model.traverse((o) => {
        if (o.isMesh) o.material = body;
      });
      const { position, rotation, scale } = part.fit;
      model.position.set(...position);
      model.rotation.set(...rotation.map(THREE.MathUtils.degToRad));
      model.scale.setScalar(scale);
      group.add(model);
    }
  } else {
    for (const { slot, geometry } of partGeometry(def.id, part, ctx)) {
      group.add(new THREE.Mesh(geometry, slot === 'body' ? body : FIXED[slot]));
    }
  }
  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.material !== FIXED.lens;
      o.receiveShadow = true;
    }
  });
  return group;
}

const TURN = { left: 0, top: -Math.PI / 2, right: Math.PI };

export function assemble(build) {
  const root = new THREE.Group();
  root.scale.setScalar(MM);
  const hg = findPart('handguard', build.handguard.id);
  const muzzleX = -findPart('barrel', build.barrel.id).len;
  const ctx = { front: -hg.len + 18, rear: 184 };
  for (const def of CATEGORIES) {
    const pick = build[def.id];
    if (pick.id === 'none') continue;
    const part = makePart(def, findPart(def.id, pick.id), pick.color, ctx);
    const holder = new THREE.Group();
    holder.name = def.id;
    holder.add(part);
    if (def.id === 'muzzle') holder.position.x = muzzleX;
    if (def.mount === 'pair') holder.position.y = 33;
    else if (def.mount) {
      const side = def.mount === 'side' ? pick.side || def.sides[0] : def.mount;
      holder.position.x = baseX(build, def.id) + (pick.dx || 0);
      if (def.mount === 'side') {
        part.rotation.x = TURN[side];
        if (side === 'top') holder.position.y = 33;
        else holder.position.z = side === 'left' ? hg.side : -hg.side;
      } else holder.position.y = side === 'top' ? 33 : hg.bottom;
    }
    holder.userData.home = holder.position.clone();
    root.add(holder);
  }
  return root;
}
