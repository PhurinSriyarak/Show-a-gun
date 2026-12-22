// Bones of the figure in gun space, and the maths to pose them: arms that reach for a
// spot, fingers that close until they touch the gun. Used by hold.js and action.js.
// Gun space: mm, muzzle at -X, up +Y, shooter's left +Z.
import * as THREE from 'three';

const { Vector3: V3, Quaternion: Q4, Matrix4 } = THREE;
const { clamp } = THREE.MathUtils;
const RAD = Math.PI / 180;
export const v = (x, y, z) => new V3(x, y, z);
export const [X, Y, Z] = [v(1, 0, 0), v(0, 1, 0), v(0, 0, 1)];
export const about = (axis, deg) => new Q4().setFromAxisAngle(axis, deg * RAD);

/** mm per model unit: makes the figure about 1.6 m tall. */
export const SIZE = 320;
export const SIDE = { L: 1, R: -1 };
export const FINGERS = ['index', 'middle', 'ring', 'pinky'];

/* ---------- small maths ---------- */

/** Rotation that takes one pair of directions onto another; the second one only sets the roll. */
export function align(a0, b0, a1, b1) {
  const frame = (a, b) => {
    const x = a.clone().normalize();
    const z = x.clone().cross(b).normalize();
    return new Matrix4().makeBasis(x, z.clone().cross(x), z);
  };
  return new Q4().setFromRotationMatrix(frame(a1, b1).multiply(frame(a0, b0).transpose()));
}

/** Smallest turn on top of `q` that sends rest direction `d` along `to`. */
export const swing = (q, d, to) => new Q4().setFromUnitVectors(d.clone().applyQuaternion(q).normalize(), to.clone().normalize()).multiply(q);

/** Middle joint of a two-part limb from A toward T, bending toward `pole`. */
export function bend(A, T, l1, l2, pole, most) {
  const to = T.clone().sub(A);
  const reach = Math.min(to.length(), (l1 + l2) * most);
  to.normalize();
  const cos = clamp((l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach), -1, 1);
  const side = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
  const mid = A.clone().addScaledVector(to, l1 * cos).addScaledVector(side, l1 * Math.sqrt(1 - cos * cos));
  return { mid, end: A.clone().addScaledVector(to, reach) };
}

/* ---------- the gun's surface ---------- */

export class Surface {
  /** Triangles of the named parts, in gun space. */
  constructor(root, names) {
    const toGun = root.matrixWorld.clone().invert();
    const chunks = [];
    for (const part of root.children) {
      if (!names.includes(part.name)) continue;
      part.traverse((o) => {
        if (!o.isMesh) return;
        const { index, attributes } = o.geometry;
        const e = toGun.clone().multiply(o.matrixWorld).elements;
        const src = attributes.position;
        const n = index ? index.count : src.count;
        const out = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          const j = index ? index.getX(i) : i;
          const [x, y, z] = [src.getX(j), src.getY(j), src.getZ(j)];
          out[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
          out[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
          out[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        }
        chunks.push(out);
      });
    }
    this.t = new Float32Array(chunks.reduce((s, c) => s + c.length, 0));
    let at = 0;
    for (const c of chunks) {
      this.t.set(c, at);
      at += c.length;
    }
  }

  box() {
    const b = new THREE.Box3();
    const p = new V3();
    for (let i = 0; i < this.t.length; i += 3) b.expandByPoint(p.fromArray(this.t, i));
    return b;
  }

  /** Box around the cut at height `y`. */
  section(y) {
    const { t } = this;
    const b = new THREE.Box3();
    const p = new V3();
    for (let i = 0; i < t.length; i += 9) {
      for (let k = 0; k < 9; k += 3) {
        const [j, l] = [i + k, i + ((k + 3) % 9)];
        const [y0, y1] = [t[j + 1], t[l + 1]];
        if ((y0 - y) * (y1 - y) > 0 || y0 === y1) continue;
        const u = (y - y0) / (y1 - y0);
        b.expandByPoint(p.set(t[j] + (t[l] - t[j]) * u, y, t[j + 2] + (t[l + 2] - t[j + 2]) * u));
      }
    }
    return b;
  }

  /** Only the triangles around a point, so the fingers have little to search. */
  around(c, r) {
    const { t } = this;
    const list = [];
    for (let i = 0; i < t.length; i += 9) {
      const [x, y, z] = [0, 1, 2].map((k) => (t[i + k] + t[i + 3 + k] + t[i + 6 + k]) / 3);
      const size = Math.sqrt(Math.max(...[0, 3, 6].map((k) => (t[i + k] - x) ** 2 + (t[i + k + 1] - y) ** 2 + (t[i + k + 2] - z) ** 2)));
      if (Math.hypot(x - c.x, y - c.y, z - c.z) > r + size) continue;
      list.push({ tri: new THREE.Triangle(new V3().fromArray(t, i), new V3().fromArray(t, i + 3), new V3().fromArray(t, i + 6)), mid: v(x, y, z), size });
    }
    const q = new V3();
    return (p, radius) => list.some(({ tri, mid, size }) => p.distanceTo(mid) < size + radius && tri.closestPointToPoint(p, q).distanceTo(p) < radius);
  }

  /** Height of the underside along the middle of the gun, sampled every 5 mm. */
  underside(x0, x1) {
    const { t } = this;
    const low = new Map();
    for (let i = 0; i < t.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = [t[i], t[i + 1], t[i + 2], t[i + 3], t[i + 4], t[i + 5], t[i + 6], t[i + 7], t[i + 8]];
      const d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (Math.abs(d) < 1e-6 || Math.min(ay, by, cy) > 0 || Math.min(az, bz, cz) > 7 || Math.max(az, bz, cz) < -7) continue;
      const from = Math.max(x0, Math.ceil(Math.min(ax, bx, cx) / 5) * 5);
      const to = Math.min(x1, Math.max(ax, bx, cx));
      for (let x = from; x <= to; x += 5) {
        for (const z of [-7, 0, 7]) {
          const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / d;
          const w = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / d;
          if (u < 0 || w < 0 || u + w > 1) continue;
          const y = ay + u * (by - ay) + w * (cy - ay);
          if (y < (low.get(x) ?? 0)) low.set(x, y);
        }
      }
    }
    return (x) => low.get(x) ?? 0;
  }
}

/* ---------- the bones ---------- */

export class Skeleton {
  constructor({ bones, index }) {
    this.bones = bones;
    this.index = index;
    this.q = bones.map(() => null); // how far each bone has turned from the rest pose
    this.p = []; // where its head is
    this.origin = v(0, 0, 0);
    this.arms = {}; // what each arm was last asked to do
  }

  rest(n) { return this.bones[this.index[n]].rest; }
  /** From one bone's head to the next one's, in the rest pose. */
  dir(a, b) { return this.rest(b).clone().sub(this.rest(a)); }
  turn(n) { return this.q[this.index[n]]; }
  set(n, q) { this.q[this.index[n]] = q; }
  at(n) { return this.p[this.index[n]]; }

  /** Work out where every bone is, with the hips at `origin`. Bones not turned yet follow their parent. */
  place(origin = this.origin) {
    this.origin = origin;
    const { bones, q } = this;
    const p = [];
    bones.forEach((b, i) => {
      q[i] ??= q[b.parent].clone();
      p[i] = b.parent < 0 ? origin.clone() : b.rest.clone().sub(bones[b.parent].rest).multiplyScalar(SIZE).applyQuaternion(q[b.parent]).add(p[b.parent]);
    });
    this.p = p;
  }

  /** Gun-space spot of a point given in the rest pose, carried by `bone`. */
  carried(bone, r) {
    return v(...r).sub(this.rest(bone)).multiplyScalar(SIZE).applyQuaternion(this.turn(bone)).add(this.at(bone));
  }

  /** Copy that can be moved without touching this one. */
  clone() {
    const c = new Skeleton(this);
    c.q = this.q.map((q) => q.clone());
    c.p = this.p.map((p) => p.clone());
    c.origin = this.origin.clone();
    c.arms = { ...this.arms };
    return c;
  }

  pose() {
    return this.q.map((q, i) => ({ q, p: this.p[i] }));
  }

  lengthOf(t) {
    return [this.dir(`upperArm${t}`, `foreArm${t}`).length() * SIZE, this.dir(`foreArm${t}`, `hand${t}`).length() * SIZE];
  }

  /**
   * Put the palm's centre at `touch`, hand turned by `hand`. Says whether the arm was long enough.
   * `near` is the arm's roll a moment ago: moving arms keep turning the same way round.
   */
  reach(t, touch, hand, palm, pole, share, near) {
    const [a, b, c] = [`upperArm${t}`, `foreArm${t}`, `hand${t}`];
    const wrist = touch.clone().sub(v(SIDE[t] * palm[0], palm[1], palm[2]).multiplyScalar(SIZE).applyQuaternion(hand));
    const { mid, end: tipOf } = bend(this.at(a), wrist, ...this.lengthOf(t), v(...pole), 0.995);
    const [d1, d2] = [mid.clone().sub(this.at(a)).normalize(), tipOf.clone().sub(mid).normalize()];
    const upper = swing(this.turn(`clavicle${t}`), this.dir(a, b), d1);
    const fore = swing(upper, this.dir(b, c), d2);
    // the hand's roll is shared out along the arm, the way a real arm turns
    const spin = hand.clone().multiply(fore.clone().invert());
    let roll = (2 * Math.atan2(d2.dot(v(spin.x, spin.y, spin.z)), spin.w)) / RAD;
    if (near !== undefined) roll += 360 * Math.round((near - roll) / 360);
    else {
      // arms only turn palm-up outwards, never the long way round
      if (roll * SIDE[t] > 60) roll -= 360 * SIDE[t];
      if (roll * SIDE[t] < -300) roll += 360 * SIDE[t];
    }
    this.set(a, about(d1, roll * share[0]).multiply(upper));
    this.set(b, about(d2, roll * share[1]).multiply(fore));
    this.set(c, hand);
    this.place();
    this.arms[t] = { wrist, hand, pole, share, roll };
    return wrist.distanceTo(tipOf) < 2;
  }

  /** Length, direction and hinge of joint `i` (0 to 2) of a finger, in the rest pose. */
  joint(t, n, i) {
    const d = i < 2 ? this.dir(`${n}${i + 1}${t}`, `${n}${i + 2}${t}`) : this.dir(`${n}2${t}`, `${n}3${t}`).multiplyScalar(1.15);
    const len = d.length() * SIZE;
    d.normalize();
    return { d, len, hinge: d.clone().cross(v(0, -1, 0)).normalize() };
  }

  /** Turns of a finger's three joints, relative to the hand, for angles given in degrees. */
  curl(t, n, angles, spread = 0) {
    let q = about(Y, -SIDE[t] * spread);
    return angles.map((a, i) => (q = q.clone().multiply(about(this.joint(t, n, i).hinge, a))));
  }

  /** Curl each joint in turn until that part of the finger meets the gun. */
  close(t, list, surface) {
    const near = surface.around(this.at(`middle1${t}`), 110);
    const names = Object.keys(list);
    const angles = Object.fromEntries(names.map((n) => [n, []]));
    const parents = Object.fromEntries(names.map((n) => [n, this.turn(`hand${t}`).clone().multiply(about(Y, -SIDE[t] * (list[n].spread || 0)))]));
    for (let i = 0; i < 3; i++) {
      for (const n of names) {
        const { from = [0, 0, 0], to = [85, 100, 70] } = list[n];
        const { d, len, hinge } = this.joint(t, n, i);
        const r = [7.6, 6.4, 5.4][i] * (n === 'pinky' ? 0.85 : 1);
        const base = this.at(`${n}${i + 1}${t}`);
        const hits = (a) => {
          const along = d.clone().applyQuaternion(parents[n].clone().multiply(about(hinge, a)));
          return (i ? [0.45, 0.75, 1] : [0.6, 0.8, 1]).some((k) => near(base.clone().addScaledVector(along, len * k), r));
        };
        let deg = from[i];
        while (deg < to[i] && !hits(deg + 3)) deg += 3;
        angles[n][i] = deg;
      }
      // a finger that found nothing to touch follows its neighbours
      const together = names.filter((n) => !list[n].alone);
      const mid = together.map((n) => angles[n][i]).sort((a, b) => a - b)[Math.floor((together.length - 1) / 2)];
      for (const n of names) {
        if (!list[n].alone) angles[n][i] = clamp(angles[n][i], mid - 10, mid + 8);
        parents[n] = parents[n].clone().multiply(about(this.joint(t, n, i).hinge, angles[n][i]));
        this.set(`${n}${i + 1}${t}`, parents[n]);
      }
      this.place();
    }
  }

  /** Thumb joints by direction: [toward the fingertips, toward the palm side, toward the index side]. */
  thumb(t, dirs) {
    const hand = this.turn(`hand${t}`);
    let parent = hand;
    dirs.forEach((d, i) => {
      const r = i < 2 ? this.dir(`thumb${i + 1}${t}`, `thumb${i + 2}${t}`) : this.dir(`thumb2${t}`, `thumb3${t}`);
      parent = swing(parent, r.normalize(), v(SIDE[t] * d[0], -d[1], d[2]).applyQuaternion(hand));
      this.set(`thumb${i + 1}${t}`, parent);
    });
  }
}
