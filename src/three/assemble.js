// Turns a build into THREE groups, one per category.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from './kit';
import { reachAt } from './handguards';
import { COLORS, GUNS, gunOf, partOf } from '../data/catalog';
import { baseX } from '../lib/build';

export const MM = 0.01;

// grain = [bump size in mm, bump height]
const FINISH = {
  alu: { metalness: 0.45, roughness: 0.47, grain: [0.5, 0.035] },
  poly: { metalness: 0, roughness: 0.64, grain: [0.7, 0.035] },
  steel: { metalness: 0.65, roughness: 0.38 },
  stipple: { metalness: 0, roughness: 0.82, grain: [1.15, 0.5] },
  dimple: { metalness: 0, roughness: 0.7, dimples: [2.55, 0.42] },
};

/** Moulded or blasted surface: bumps follow the model in mm and fade out when too small to see. */
function addGrain(material, [size, height]) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMm = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vMm;
        float gHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float gNoise(vec3 p) {
          vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(gHash(i), gHash(i + vec3(1,0,0)), f.x), mix(gHash(i + vec3(0,1,0)), gHash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(gHash(i + vec3(0,0,1)), gHash(i + vec3(1,0,1)), f.x), mix(gHash(i + vec3(0,1,1)), gHash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec3 q = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6) * vMm / ${size.toFixed(3)};
          float seen = 1.0 - smoothstep(0.35, 1.3, length(fwidth(q)));
          if (seen > 0.0) {
            const float e = 0.25;
            float n0 = gNoise(q);
            vec3 slope = vec3(gNoise(q + vec3(e,0,0)), gNoise(q + vec3(0,e,0)), gNoise(q + vec3(0,0,e))) - n0;
            // object-space slope taken to view space through the position derivatives
            vec3 dx = dFdx(q), dy = dFdy(q);
            vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
            float hx = dot(slope, dx) / e, hy = dot(slope, dy) / e;
            vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
            float det = dot(sx, r1);
            vec3 grad = sign(det) * (hx * r1 + hy * r2);
            normal = normalize(abs(det) * normal - ${(height * MM).toFixed(6)} * seen * grad);
          }
        }`,
      );
  };
  material.customProgramCacheKey = () => `grain ${size} ${height}`;
  return material;
}

/**
 * Round dimples of mixed sizes packed side by side, [spacing, depth] in mm: laid on from the
 * side and from the front, blending over the corners. They thin out on faces that look to the rear.
 */
function addDimples(material, [size, depth]) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMm;\nvarying vec3 vOut;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMm = position;\nvOut = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vMm;
        varying vec3 vOut;
        vec3 dHash(vec2 p) {
          vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
          q += dot(q, q.yxz + 33.33);
          return fract((q.xxy + q.yxx) * q.zyx);
        }
        // slope in xy, depth in z
        vec3 dimple(vec2 p) {
          const mat2 turn = mat2(0.79, 0.61, -0.61, 0.79);
          vec2 q = turn * p;
          vec2 cell = floor(q), a = vec2(9.0), b = vec2(9.0);
          float r = 0.0;
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
            vec2 c = cell + vec2(i, j);
            vec3 h = dHash(c + 57.0);
            vec2 d = q - c - vec2(0.5 * mod(c.y, 2.0), 0.0) - 0.17 - 0.5 * h.xy;
            if (dot(d, d) < dot(a, a)) { b = a; a = d; r = 0.36 + 0.26 * h.z; } else if (dot(d, d) < dot(b, b)) b = d;
          }
          // distance in from its own rim, or from the wall shared with the next one
          float rim = r - length(a);
          float wall = (dot(b, b) - dot(a, a)) / (2.0 * length(b - a)) - 0.05;
          vec2 way = rim < wall ? -a / (length(a) + 1e-4) : normalize(b - a);
          float t = clamp(min(rim, wall) / 0.26, 0.0, 1.0);
          return vec3(-(way * turn) * 6.0 * t * (1.0 - t) / 0.26, t * t * (3.0 - 2.0 * t));
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          // turned, so the rows of cells do not show as rows
          vec3 q = vMm / ${size.toFixed(3)};
          vec3 facing = normalize(vOut);
          float seen = (1.0 - smoothstep(0.5, 1.4, length(fwidth(q)))) * (1.0 - smoothstep(0.6, 0.97, facing.x));
          if (seen > 0.0) {
            float ahead = smoothstep(0.66, 0.76, abs(facing.x));
            vec3 slope = vec3(0.0);
            float cup = 0.0;
            if (ahead < 1.0) { vec3 d = dimple(q.xy) * (1.0 - ahead); slope.xy += d.xy; cup += d.z; }
            if (ahead > 0.0) { vec3 d = dimple(q.zy + 31.0) * ahead; slope.zy += d.xy; cup += d.z; }
            vec3 dx = dFdx(q), dy = dFdy(q);
            vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
            vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
            float det = dot(sx, r1);
            vec3 grad = sign(det) * (dot(slope, dx) * r1 + dot(slope, dy) * r2);
            normal = normalize(abs(det) * normal - ${(depth * MM).toFixed(6)} * seen * grad);
            diffuseColor.rgb *= 1.0 - 0.34 * cup * seen;
          }
        }`,
      );
  };
  material.customProgramCacheKey = () => `dimples ${size} ${depth}`;
  return material;
}

const std = (color, more) => new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, ...more });
const FIXED = {
  steel: std('#2a2d30', { metalness: 0.75, roughness: 0.4 }),
  bolt: std('#8d9297', { metalness: 0.9, roughness: 0.32 }),
  rubber: std('#17191a', { roughness: 0.9 }),
  gloss: std('#0d0e10', { roughness: 0.24 }),
  dark: std('#050505', { roughness: 1 }),
  orange: std('#ff5a12', { roughness: 0.5 }),
  red: std('#ff2a1e', { emissive: '#ff1a10', emissiveIntensity: 1.6 }),
  lamp: std('#f6f3e4', { metalness: 0.3, roughness: 0.15, emissive: '#fff3c8', emissiveIntensity: 0.25 }),
  amber: new THREE.MeshPhysicalMaterial({ color: '#a8401f', metalness: 0.7, roughness: 0.06, transparent: true, opacity: 0.6, clearcoat: 1, side: THREE.DoubleSide }),
  label: std('#e8b51f', { roughness: 0.6 }),
  white: std('#e9e9e4', { roughness: 0.55 }),
  smoke: new THREE.MeshPhysicalMaterial({ color: '#30353a', roughness: 0.3, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
  brass: std('#a9844c', { metalness: 0.8, roughness: 0.38 }),
  lens: new THREE.MeshPhysicalMaterial({ color: '#31527e', metalness: 0.6, roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1, side: THREE.DoubleSide }),
};

const tinted = new Map();
function bodyMaterial(colorId, finish) {
  const key = `${colorId}/${finish}`;
  if (!tinted.has(key)) {
    const hex = COLORS.find((c) => c.id === colorId).hex;
    const { grain, dimples, ...look } = FINISH[finish];
    const material = std(hex, { ...look, side: THREE.DoubleSide });
    tinted.set(key, dimples ? addDimples(material, dimples) : grain ? addGrain(material, grain) : material);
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

const modelsOf = (build) => gunOf(build).categories.map((c) => partOf(build, c.id)).filter((x) => x.model).map((x) => loadModel(x.model));
/** Whether every .glb used by the build has settled, and a promise for it. */
export const isReady = (build) => modelsOf(build).every((x) => x.status !== 'loading');
export const whenReady = (build) => Promise.all(modelsOf(build).map((x) => x.ready));

/** Nudge a .glb into place while developing (see FitPanel). */
export function updateFit(part, fit) {
  part.fit = { ...part.fit, ...fit };
  changed();
}

/* ---------- parts ---------- */

const geometries = new Map(); // part -> its shape, or one for each thing it adapts to
function partGeometry(part, ctx) {
  if (!geometries.has(part)) geometries.set(part, new Map());
  const made = geometries.get(part);
  const key = part.fits?.(ctx);
  if (!made.has(key)) {
    const kit = new Kit();
    part.build(kit, ctx);
    made.set(key, kit.build());
  }
  return made.get(key);
}

export function makePart(def, part, color, ctx = { front: -235, rear: 186, hg: partOf(GUNS[0].start, 'handguard') }) {
  const group = new THREE.Group();
  const body = bodyMaterial(color, part.finish || def.finish);
  const piece = (name) => {
    let node = group.children.find((o) => o.name === name);
    if (!node) {
      node = new THREE.Group();
      node.name = name;
      group.add(node);
    }
    return node;
  };
  const drawn = () => {
    for (const { slot, geometry, node } of partGeometry(part, ctx)) {
      // pieces that move on their own (bolt, dust cover, ...) get a group each
      (node ? piece(node) : group).add(new THREE.Mesh(geometry, slot === 'body' ? body : FIXED[slot] || bodyMaterial(color, slot)));
    }
  };
  if (part.model) {
    const entry = loadModel(part.model);
    if (entry.scene) {
      // `node` takes one object from a file that holds several versions
      const source = part.node ? entry.scene.getObjectByName(part.node) : entry.scene;
      source.updateWorldMatrix(true, false);
      const inner = source.clone();
      inner.matrix.copy(source.matrixWorld).decompose(inner.position, inner.quaternion, inner.scale);
      // the file's own material names say which pieces stay metal (`slots`); the rest takes the colour
      inner.traverse((o) => {
        if (o.isMesh) o.material = FIXED[part.slots?.[o.material.name]] || body;
      });
      const model = new THREE.Group().add(inner);
      const { position, rotation, scale } = part.fit;
      model.position.set(...position);
      model.rotation.set(...rotation.map(THREE.MathUtils.degToRad));
      model.scale.setScalar(scale);
      group.add(model);
      // anything drawn in code that goes with it, such as a rail to clamp onto
      if (part.build) drawn();
    }
  } else drawn();
  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = !o.material.transparent;
      o.receiveShadow = true;
    }
  });
  return group;
}

const TURN = { left: 0, top: -Math.PI / 2, right: Math.PI };

export function assemble(build) {
  const root = new THREE.Group();
  root.scale.setScalar(MM);
  const { categories, rail } = gunOf(build);
  const hg = partOf(build, 'handguard');
  const muzzleX = -partOf(build, 'barrel').len;
  const ctx = { front: -hg.len + 18, rear: rail - 2, hg, mount: build.adapter?.id };
  for (const def of categories) {
    const pick = build[def.id];
    if (pick.id === 'none') continue;
    const part = makePart(def, partOf(build, def.id), pick.color, ctx);
    const holder = new THREE.Group();
    holder.name = def.id;
    holder.add(part);
    if (def.id === 'muzzle') holder.position.x = muzzleX;
    if (def.mount === 'pair') holder.position.y = 33;
    else if (def.mount) {
      const side = def.mount === 'side' ? pick.side || def.sides[0] : def.mount;
      holder.position.x = baseX(build, def.id) + (pick.dx || 0);
      // a shroud is wider at the front: sit on the widest part under this one
      const reach = () => reachAt(hg, holder.position.x + new THREE.Box3().setFromObject(part).min.x);
      if (def.mount === 'side') {
        part.rotation.x = TURN[side];
        if (side === 'top') holder.position.y = 33;
        else holder.position.z = (side === 'left' ? 1 : -1) * reach().side;
      } else holder.position.y = side === 'top' ? 33 : reach().bottom;
    }
    holder.userData = { home: holder.position.clone(), explode: def.explode };
    root.add(holder);
  }
  return root;
}
