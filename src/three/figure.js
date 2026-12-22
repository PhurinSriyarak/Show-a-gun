// The figure that holds the build. A rigged .glb is posed on the CPU and baked to a
// plain mesh, so bends stay smooth and the rest of the app sees ordinary geometry.
// Every bone in the file has an identity rest rotation, which keeps the maths short:
// a bone's rotation here is simply "how far it turned from the rest pose".
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const key3 = (a, i, k) => `${Math.round(a[i] * k)},${Math.round(a[i + 1] * k)},${Math.round(a[i + 2] * k)}`;

/** Three flat tones picked by how bright the surface is, like the ramp the author painted with. */
function toon(name, ramp) {
  const size = 64;
  const data = new Uint8Array(size * 4);
  const c = new THREE.Color();
  for (let i = 0; i < size; i++) {
    const x = (i + 0.5) / size;
    let k = ramp.findIndex((s) => s[0] > x);
    if (k < 0) k = ramp.length;
    const [a, b] = [ramp[Math.max(0, k - 1)], ramp[Math.min(ramp.length - 1, k)]];
    // soft steps: hold each tone, then change over quickly
    const t = THREE.MathUtils.smoothstep(b[0] > a[0] ? (x - a[0]) / (b[0] - a[0]) : 0, 0.3, 0.7);
    c.setRGB(a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t, THREE.LinearSRGBColorSpace).convertLinearToSRGB();
    data.set([c.r * 255, c.g * 255, c.b * 255, 255].map(Math.round), i * 4);
  }
  const map = new THREE.DataTexture(data, size, 1);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const material = new THREE.MeshLambertMaterial({ name, side: THREE.DoubleSide, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRamp = { value: map };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uRamp;')
      .replace(
        '#include <opaque_fragment>',
        `float lit = clamp(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.3333)) * 1.05 + 0.12, 0.01, 0.99);
        outgoingLight = texture2D(uRamp, vec2(lit, 0.5)).rgb;
        #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => 'toon-ramp';
  return material;
}

export class Figure {
  constructor(gltf) {
    const meshes = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => o.isSkinnedMesh && meshes.push(o));
    const { bones, boneInverses } = meshes[0].skeleton;
    this.bones = bones.map((b, i) => ({
      name: b.name,
      parent: bones.indexOf(b.parent),
      rest: new THREE.Vector3().setFromMatrixPosition(boneInverses[i]).negate(),
    }));
    this.index = Object.fromEntries(this.bones.map((b, i) => [b.name, i]));
    this.#merge(meshes);
    this.#relax();
  }

  /** One vertex list for the whole figure, plus a welded copy that the bending works on. */
  #merge(meshes) {
    const pos = [];
    const nor = [];
    const index = [];
    const weld = new Map();
    const shade = new Map();
    this.weldOf = [];
    this.shadeOf = [];
    this.groups = [];
    this.materials = [];
    const [wPos, wJoint, wWeight] = [[], [], []];
    for (const m of meshes) {
      const { position, normal, skinIndex, skinWeight } = m.geometry.attributes;
      const base = pos.length / 3;
      for (let i = 0; i < position.count; i++) {
        pos.push(position.getX(i), position.getY(i), position.getZ(i));
        nor.push(normal.getX(i), normal.getY(i), normal.getZ(i));
        const at = (base + i) * 3;
        const k = key3(pos, at, 5000);
        if (!weld.has(k)) {
          weld.set(k, weld.size);
          wPos.push(pos[at], pos[at + 1], pos[at + 2]);
          for (let j = 0; j < 4; j++) {
            wJoint.push(skinIndex.getComponent(i, j));
            wWeight.push(skinWeight.getComponent(i, j));
          }
        }
        this.weldOf.push(weld.get(k));
        // vertices that share a place and a normal shade as one, also across materials
        const s = `${weld.get(k)}/${key3(nor, at, 12)}`;
        if (!shade.has(s)) shade.set(s, shade.size);
        this.shadeOf.push(shade.get(s));
      }
      this.groups.push([index.length, m.geometry.index.count, this.materials.length]);
      for (const i of m.geometry.index.array) index.push(base + i);
      this.materials.push(toon(m.material.name, m.material.userData.ramp));
    }
    this.index32 = new Uint32Array(index);
    this.shades = shade.size;
    this.count = weld.size;
    this.welded = { pos: new Float32Array(wPos), joint: new Uint16Array(wJoint), weight: new Float32Array(wWeight) };
    const near = Array.from({ length: this.count }, () => new Set());
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => this.weldOf[index[i + j]]);
      near[a].add(b).add(c);
      near[b].add(a).add(c);
      near[c].add(a).add(b);
    }
    this.near = near.map((s) => Uint32Array.from(s));
  }

  #soften(p, rounds = 8) {
    let from = p;
    for (let r = 0; r < rounds; r++) {
      const to = new Float32Array(from.length);
      for (let i = 0; i < this.count; i++) {
        const n = this.near[i];
        let [x, y, z] = [0, 0, 0];
        for (const j of n) {
          x += from[j * 3];
          y += from[j * 3 + 1];
          z += from[j * 3 + 2];
        }
        const k = n.length ? 0.5 / n.length : 0;
        const keep = n.length ? 0.5 : 1;
        to[i * 3] = from[i * 3] * keep + x * k;
        to[i * 3 + 1] = from[i * 3 + 1] * keep + y * k;
        to[i * 3 + 2] = from[i * 3 + 2] * keep + z * k;
      }
      from = to;
    }
    return from;
  }

  /** Local axes on the softened surface, used to carry detail through a bend ("delta mush"). */
  #frames(p) {
    const n = new Float32Array(p.length);
    const [a, b, c, u, v] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
    for (let i = 0; i < this.index32.length; i += 3) {
      const t = [0, 1, 2].map((j) => this.weldOf[this.index32[i + j]] * 3);
      a.fromArray(p, t[0]);
      u.fromArray(p, t[1]).sub(a);
      v.fromArray(p, t[2]).sub(a);
      c.crossVectors(u, v);
      for (const j of t) {
        n[j] += c.x;
        n[j + 1] += c.y;
        n[j + 2] += c.z;
      }
    }
    return (i, out) => {
      a.fromArray(n, i * 3).normalize();
      b.fromArray(p, (this.near[i][0] ?? i) * 3).sub(u.fromArray(p, i * 3));
      b.addScaledVector(a, -b.dot(a)).normalize();
      c.crossVectors(a, b);
      out.makeBasis(a, b, c);
      return out;
    };
  }

  #relax() {
    const p = this.welded.pos;
    const soft = this.#soften(p);
    const frame = this.#frames(soft);
    const m = new THREE.Matrix4();
    const d = new THREE.Vector3();
    this.detail = new Float32Array(p.length);
    for (let i = 0; i < this.count; i++) {
      d.set(p[i * 3] - soft[i * 3], p[i * 3 + 1] - soft[i * 3 + 1], p[i * 3 + 2] - soft[i * 3 + 2]);
      d.applyMatrix4(frame(i, m).transpose()).toArray(this.detail, i * 3);
    }
  }

  /** Posed mesh. `pose` gives each bone its rotation `q` and the place `p` of its head. */
  bake(pose, size) {
    const { pos, joint, weight } = this.welded;
    const at = new Float32Array(pos.length);
    const mats = this.bones.map((b, i) =>
      new THREE.Matrix4().compose(pose[i].p, pose[i].q, new THREE.Vector3(size, size, size)).multiply(new THREE.Matrix4().makeTranslation(-b.rest.x, -b.rest.y, -b.rest.z)),
    );
    const [v, w, sum] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < this.count; i++) {
      v.fromArray(pos, i * 3);
      sum.set(0, 0, 0);
      for (let j = 0; j < 4; j++) {
        const k = weight[i * 4 + j];
        if (k) sum.addScaledVector(w.copy(v).applyMatrix4(mats[joint[i * 4 + j]]), k);
      }
      sum.toArray(at, i * 3);
    }
    const soft = this.#soften(at);
    const frame = this.#frames(soft);
    const m = new THREE.Matrix4();
    for (let i = 0; i < this.count; i++) {
      v.fromArray(this.detail, i * 3).multiplyScalar(size).applyMatrix4(frame(i, m));
      at[i * 3] = soft[i * 3] + v.x;
      at[i * 3 + 1] = soft[i * 3 + 1] + v.y;
      at[i * 3 + 2] = soft[i * 3 + 2] + v.z;
    }
    return this.#mesh(at);
  }

  /**
   * The baked `mesh` on live bones, for moving pictures: exactly the same while the bones stay
   * in `pose`, and bent by the graphics card once they move.
   */
  rig(mesh, pose) {
    const n = this.weldOf.length;
    const index = new Uint16Array(n * 4);
    const weight = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const w = this.weldOf[i] * 4;
      index.set(this.welded.joint.subarray(w, w + 4), i * 4);
      weight.set(this.welded.weight.subarray(w, w + 4), i * 4);
    }
    const g = mesh.geometry.clone();
    g.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
    const live = new THREE.SkinnedMesh(g, this.materials);
    const bones = pose.map(({ q, p }) => {
      const b = new THREE.Bone();
      b.position.copy(p);
      b.quaternion.copy(q);
      b.updateMatrix();
      return b;
    });
    live.add(...bones);
    live.bind(new THREE.Skeleton(bones, bones.map((b) => b.matrix.clone().invert())), new THREE.Matrix4());
    live.frustumCulled = false;
    live.castShadow = live.receiveShadow = true;
    live.raycast = () => {};
    return live;
  }

  #mesh(at) {
    const n = this.weldOf.length;
    const position = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) position.set(at.subarray(this.weldOf[i] * 3, this.weldOf[i] * 3 + 3), i * 3);
    const total = new Float32Array(this.shades * 3);
    const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < this.index32.length; i += 3) {
      const t = [this.index32[i], this.index32[i + 1], this.index32[i + 2]];
      a.fromArray(position, t[0] * 3);
      b.fromArray(position, t[1] * 3).sub(a);
      c.fromArray(position, t[2] * 3).sub(a);
      b.cross(c);
      for (const j of t) {
        const s = this.shadeOf[j] * 3;
        total[s] += b.x;
        total[s + 1] += b.y;
        total[s + 2] += b.z;
      }
    }
    const normal = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.fromArray(total, this.shadeOf[i] * 3).normalize().toArray(normal, i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    g.setIndex(new THREE.BufferAttribute(this.index32, 1));
    this.groups.forEach((x) => g.addGroup(...x));
    const mesh = new THREE.Mesh(g, this.materials);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

/** Path of the figure's file, or false when it was not there at build time (see vite.config.js). */
export const FIGURE = import.meta.env.VITE_FIGURE;

export const loadFigure = () => new GLTFLoader().loadAsync(import.meta.env.BASE_URL + FIGURE).then((gltf) => new Figure(gltf));
