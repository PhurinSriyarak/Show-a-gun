// Stands the figure behind the build in an aiming stance.
//
// Nothing here is a fixed animation: the stock's end sets where the shoulder goes, the
// sight sets where the eye goes, then both arms reach for the gun and the fingers close
// until they touch it. So the pose follows whatever parts are on the build.
// Gun space: mm, muzzle at -X, up +Y, shooter's left +Z.
import * as THREE from 'three';
import { CATEGORIES } from '../data/catalog';
import { assemble, modelStore, MM } from './assemble';

const { Vector3: V3, Quaternion: Q4, Matrix4 } = THREE;
const { clamp } = THREE.MathUtils;
const RAD = Math.PI / 180;
const v = (x, y, z) => new V3(x, y, z);
const [X, Y, Z] = [v(1, 0, 0), v(0, 1, 0), v(0, 0, 1)];
const about = (axis, deg) => new Q4().setFromAxisAngle(axis, deg * RAD);

/** mm per model unit: makes the figure about 1.6 m tall. */
const SIZE = 320;
const SIDE = { L: 1, R: -1 };

// Angles in degrees. yaw turns the body away from the target, lean tips it forward,
// roll tips it toward the gun.
const AIM = {
  hips: { yaw: 44, lean: 2 },
  spine: { yaw: 41, lean: 5 },
  chest: { yaw: 38, lean: 9 },
  neck: { yaw: 14, lean: 34, roll: 20 }, // only a start: it bends until the eye meets the sight
  head: { yaw: 3, lean: 7, roll: 11 },
  collar: { R: { up: 8, fwd: 8 }, L: { up: 2, fwd: 17 } },
  pocket: [-0.2, 3.955, 0.105], // hollow of the right shoulder, model units
  shoulderTop: 4.1,
  stockAbove: 36, // how far the pad stands above the shoulder
  eye: [-0.087, 4.541, 0.2],
  sight: 70, // height of the sight line above the bore
  feet: { L: { at: [-150, 95], yaw: 18 }, R: { at: [165, -95], yaw: 62 } },
  hair: { L: [10, 14, 10, 6, 2, 0], R: [16, 26, 22, 14, 6, 0] },
};

/* ---------- small maths ---------- */

/** Rotation that takes one pair of directions onto another; the second one only sets the roll. */
function align(a0, b0, a1, b1) {
  const frame = (a, b) => {
    const x = a.clone().normalize();
    const z = x.clone().cross(b).normalize();
    return new Matrix4().makeBasis(x, z.clone().cross(x), z);
  };
  return new Q4().setFromRotationMatrix(frame(a1, b1).multiply(frame(a0, b0).transpose()));
}

/** Smallest turn on top of `q` that sends rest direction `d` along `to`. */
const swing = (q, d, to) => new Q4().setFromUnitVectors(d.clone().applyQuaternion(q).normalize(), to.clone().normalize()).multiply(q);

/** Middle joint of a two-part limb from A toward T, bending toward `pole`. */
function bend(A, T, l1, l2, pole, most) {
  const to = T.clone().sub(A);
  const reach = Math.min(to.length(), (l1 + l2) * most);
  to.normalize();
  const cos = clamp((l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach), -1, 1);
  const side = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
  const mid = A.clone().addScaledVector(to, l1 * cos).addScaledVector(side, l1 * Math.sqrt(1 - cos * cos));
  return { mid, end: A.clone().addScaledVector(to, reach) };
}

/* ---------- the gun's surface ---------- */

class Surface {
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

/* ---------- the pose ---------- */

const FINGERS = ['index', 'middle', 'ring', 'pinky'];

/** Rotation and place of every bone, for a build assembled at full size (1 unit = 1 mm). */
export function poseFor(figure, root) {
  root.updateMatrixWorld(true);
  const { bones, index } = figure;
  const q = bones.map(() => null);
  let p = [];
  const rest = (n) => bones[index[n]].rest;
  const dir = (a, b) => rest(b).clone().sub(rest(a));
  const turn = (n) => q[index[n]];
  const set = (n, value) => { q[index[n]] = value; };
  const at = (n) => p[index[n]];
  const body = ({ yaw = 0, lean = 0, roll = 0 }) => about(Z, lean).multiply(about(X, -roll)).multiply(about(Y, -(90 + yaw)));
  const place = (origin) => {
    p = [];
    bones.forEach((b, i) => {
      q[i] ??= q[b.parent].clone();
      p[i] = b.parent < 0 ? origin.clone() : b.rest.clone().sub(bones[b.parent].rest).multiplyScalar(SIZE).applyQuaternion(q[b.parent]).add(p[b.parent]);
    });
  };
  const inWorld = (bone, r) => v(...r).sub(rest(bone)).multiplyScalar(SIZE).applyQuaternion(turn(bone)).add(at(bone));

  /* where the stock ends, and how high its pad reaches */
  const stock = new Surface(root, ['stock']).t;
  let end = -Infinity;
  let top = -Infinity;
  for (let i = 0; i < stock.length; i += 3) end = Math.max(end, stock[i]);
  for (let i = 0; i < stock.length; i += 3) if (stock[i] > end - 9) top = Math.max(top, stock[i + 1]);
  // a longer stock pushes the body back, so it turns further to keep the front hand in reach
  const more = clamp((end - 400) / 5.5, -5, 15);

  /* body, with the stock's pad in the hollow of the shoulder */
  for (const n of ['hips', 'spine', 'chest']) set(n, body({ ...AIM[n], yaw: AIM[n].yaw + more }));
  for (const n of ['neck', 'head']) set(n, body(AIM[n]));
  for (const t of ['L', 'R']) {
    const { up, fwd } = AIM.collar[t];
    set(`clavicle${t}`, turn('chest').clone().multiply(about(Z, SIDE[t] * up)).multiply(about(Y, -SIDE[t] * fwd)));
  }
  place(v(0, 0, 0));
  const pad = v(end, top - AIM.stockAbove - (AIM.shoulderTop - AIM.pocket[1]) * SIZE, 0);
  const origin = pad.sub(inWorld('chest', AIM.pocket));
  place(origin);

  /* eye behind the sight: bend the neck until it lines up */
  const tip = { ...AIM.neck };
  const miss = (lean, roll) => {
    set('neck', body({ ...tip, lean, roll }));
    place(origin);
    const e = inWorld('head', AIM.eye);
    return [e.y - AIM.sight, e.z];
  };
  for (let k = 0; k < 6; k++) {
    const e = miss(tip.lean, tip.roll);
    const a = miss(tip.lean + 1, tip.roll);
    const b = miss(tip.lean, tip.roll + 1);
    const [m00, m01, m10, m11] = [a[0] - e[0], b[0] - e[0], a[1] - e[1], b[1] - e[1]];
    const det = m00 * m11 - m01 * m10;
    if (Math.abs(det) < 1e-4) break;
    tip.lean = clamp(tip.lean - clamp((e[0] * m11 - e[1] * m01) / det, -12, 12), 0, 60);
    tip.roll = clamp(tip.roll - clamp((m00 * e[1] - m10 * e[0]) / det, -12, 12), -10, 40);
  }
  miss(tip.lean, tip.roll);

  /* arms and hands */
  const lengthOf = (t) => [dir(`upperArm${t}`, `foreArm${t}`).length() * SIZE, dir(`foreArm${t}`, `hand${t}`).length() * SIZE];
  /** Put the palm's centre at `touch`, hand turned by `hand`. Says whether the arm was long enough. */
  const reach = (t, touch, hand, palm, pole, share) => {
    const [a, b, c] = [`upperArm${t}`, `foreArm${t}`, `hand${t}`];
    const wrist = touch.clone().sub(v(SIDE[t] * palm[0], palm[1], palm[2]).multiplyScalar(SIZE).applyQuaternion(hand));
    const { mid, end: tipOf } = bend(at(a), wrist, ...lengthOf(t), v(...pole), 0.995);
    const [d1, d2] = [mid.clone().sub(at(a)).normalize(), tipOf.clone().sub(mid).normalize()];
    const upper = swing(turn(`clavicle${t}`), dir(a, b), d1);
    const fore = swing(upper, dir(b, c), d2);
    // the hand's roll is shared out along the arm, the way a real arm turns
    const spin = hand.clone().multiply(fore.clone().invert());
    let roll = (2 * Math.atan2(d2.dot(v(spin.x, spin.y, spin.z)), spin.w)) / RAD;
    // arms only turn palm-up outwards, never the long way round
    if (roll * SIDE[t] > 60) roll -= 360 * SIDE[t];
    if (roll * SIDE[t] < -300) roll += 360 * SIDE[t];
    set(a, about(d1, roll * share[0]).multiply(upper));
    set(b, about(d2, roll * share[1]).multiply(fore));
    set(c, hand);
    place(origin);
    return wrist.distanceTo(tipOf) < 2;
  };

  /** Curl each joint in turn until that part of the finger meets the gun. */
  const close = (t, list, surface) => {
    const near = surface.around(at(`middle1${t}`), 110);
    const names = Object.keys(list);
    const angles = Object.fromEntries(names.map((n) => [n, []]));
    const parents = Object.fromEntries(names.map((n) => [n, turn(`hand${t}`).clone().multiply(about(Y, -SIDE[t] * (list[n].spread || 0)))]));
    for (let i = 0; i < 3; i++) {
      const joint = (n) => {
        const d = i < 2 ? dir(`${n}${i + 1}${t}`, `${n}${i + 2}${t}`) : dir(`${n}2${t}`, `${n}3${t}`).multiplyScalar(1.15);
        const len = d.length() * SIZE;
        d.normalize();
        return { d, len, hinge: d.clone().cross(v(0, -1, 0)).normalize() };
      };
      for (const n of names) {
        const { from = [0, 0, 0], to = [85, 100, 70] } = list[n];
        const { d, len, hinge } = joint(n);
        const r = [7.6, 6.4, 5.4][i] * (n === 'pinky' ? 0.85 : 1);
        const base = at(`${n}${i + 1}${t}`);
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
        parents[n] = parents[n].clone().multiply(about(joint(n).hinge, angles[n][i]));
        set(`${n}${i + 1}${t}`, parents[n]);
      }
      place(origin);
    }
  };
  /** Thumb joints by direction: [toward the fingertips, toward the palm side, toward the index side]. */
  const thumb = (t, dirs) => {
    const hand = turn(`hand${t}`);
    let parent = hand;
    dirs.forEach((d, i) => {
      const r = i < 2 ? dir(`thumb${i + 1}${t}`, `thumb${i + 2}${t}`) : dir(`thumb2${t}`, `thumb3${t}`);
      parent = swing(parent, r.normalize(), v(SIDE[t] * d[0], -d[1], d[2]).applyQuaternion(hand));
      set(`thumb${i + 1}${t}`, parent);
    });
  };

  /** Left hand: around an upright foregrip if there is one in reach, otherwise cradling the handguard. */
  const support = () => {
    const shoulder = at('upperArmL');
    const arm = lengthOf('L').reduce((a, b) => a + b);
    const boxOf = (name) => (root.children.some((c) => c.name === name) ? new Surface(root, [name]).box() : null);
    const guard = new Surface(root, ['handguard', 'foregrip', 'handstop', 'bipod', 'cover']);
    const rail = boxOf('handguard');
    const grip = boxOf('foregrip');
    const upright = grip && grip.max.x - grip.min.x < 90;
    const wide = (boxOf('magazine')?.max.z ?? 0) > 30;
    const pole = wide ? [0.1, -0.75, 0.8] : [0.1, -1, 0.25];

    if (upright) {
      const f = v(-1, 0, 0).applyQuaternion(about(Y, -14).multiply(about(Z, 4)));
      const hand = align(v(1, 0, 0), v(0, -1, 0), f, f.clone().cross(v(0, 1, 0)));
      const touch = v((grip.min.x + grip.max.x) / 2 + 8, grip.max.y - 38, (grip.max.z - grip.min.z) / 2 + 3);
      if (touch.distanceTo(shoulder) < arm * 1.1) {
        if (reach('L', touch, hand, [0.2, -0.04, 0.035], pole, [0.2, 0.6])) {
          close('L', Object.fromEntries(FINGERS.map((n) => [n, { from: [20, 20, 10] }])), guard);
          thumb('L', [[0.45, 0.75, 0.4], [0.8, 0.6, -0.1], [0.95, 0.25, -0.15]]);
          return;
        }
      }
    }

    // things the hand should not land on
    const blocks = ['light', 'laser', 'bipod', 'handstop', ...(upright ? ['foregrip'] : [])]
      .map(boxOf)
      .filter((b) => b && b.min.y < 12);
    // an angled foregrip is held just ahead of its middle
    const ramp = grip && !upright ? (grip.min.x + grip.max.x) / 2 - 20 : null;
    const under = guard.underside(Math.floor(rail.min.x / 5) * 5, 5);
    let best = null;
    for (let x = -30; x > rail.min.x + 34; x -= 5) {
      const low = [-30, -15, 0, 15, 30].map((d) => [d, under(x + d)]);
      const mean = low.reduce((s, l) => s + l[1], 0) / 5;
      const slope = clamp(low.reduce((s, l) => s + l[0] * (l[1] - mean), 0) / 2250, -0.5, 0.5);
      const rough = Math.max(...low.map((l) => Math.abs(l[1] - mean - slope * l[0])));
      const far = v(x + 30, mean - 25, 20).distanceTo(shoulder) / arm;
      const clash = blocks.reduce((s, b) => s + Math.max(0, Math.min(x + 42, b.max.x) - Math.max(x - 42, b.min.x)), 0);
      const cost =
        Math.max(0, Math.abs(far - 0.9) - 0.04) * 400 + // a nearly straight arm
        Math.max(0, far - 0.975) * 4000 +
        rough * 1.5 + // a flat place for the palm
        clash * 3 +
        (ramp === null ? 0 : Math.abs(x - ramp) * 0.8) -
        x * 0.02;
      if (!best || cost < best.cost) best = { cost, x, mean, slope };
    }
    const tilt = about(Z, (Math.atan(best.slope) / RAD) * (ramp === null ? 1 : 0.4));
    const f = (ramp === null ? v(-0.6, 0.1, -0.8) : v(-0.35, 0.1, -0.93)).normalize().applyQuaternion(tilt);
    const up = v(0, 1, 0).applyQuaternion(tilt);
    const hand = align(v(1, 0, 0), v(0, -1, 0), f, up.addScaledVector(f, -up.dot(f)));
    reach('L', v(best.x, best.mean, 4 - (rail.max.z - 22) * 0.5), hand, [0.2, -0.04, 0.02], pole, [0.28, 0.66]);
    close('L', Object.fromEntries(FINGERS.map((n) => [n, { from: [0, 10, 6] }])), guard);
    thumb('L', [[0.5, 0.2, 0.85], [0.6, 0.5, 0.6], [0.6, 0.7, 0.3]]);
  };

  // right hand on the pistol grip, trigger finger straight along the receiver
  {
    const f = v(-1, 0, 0).applyQuaternion(about(Y, 12).multiply(about(Z, 8)));
    const hand = align(v(-1, 0, 0), v(0, -1, 0), f, v(0, 1, 0).cross(f));
    reach('R', v(174.4, -72.6, -19), hand, [0.2, -0.04, 0.035], [0.25, -0.75, -0.75], [0.1, 0.6]);
    const wrap = { from: [20, 20, 10] };
    close('R', { index: { spread: 45, from: [-14, 0, 0], to: [-12, 3, 3], alone: true }, middle: wrap, ring: wrap, pinky: wrap }, new Surface(root, ['grip', 'lower']));
    thumb('R', [[0.45, 0.75, 0.4], [0.8, 0.6, -0.15], [0.95, 0.25, -0.2]]);
  }
  support();

  /* both feet flat, left one forward */
  const hip = at('hips').clone();
  const floor = hip.y - (rest('hips').y - 0.06) * SIZE;
  for (const t of ['L', 'R']) {
    const [a, b, c] = [`thigh${t}`, `shin${t}`, `foot${t}`];
    const { at: spot, yaw } = AIM.feet[t];
    const facing = about(Y, -(90 + yaw));
    const ankle = v(hip.x + spot[0], floor + rest(c).y * SIZE, hip.z + spot[1]);
    const { mid, end: stop } = bend(at(a), ankle, dir(a, b).length() * SIZE, dir(b, c).length() * SIZE, Z.clone().applyQuaternion(facing), 0.998);
    set(a, swing(turn('hips').clone().slerp(facing, 0.5), dir(a, b), mid.clone().sub(at(a))));
    set(b, swing(facing, dir(b, c), stop.sub(mid)));
    set(c, about(Y, -(90 + yaw) - SIDE[t] * 16));
    set(`toe${t}`, turn(c).clone());
  }

  /* hair hangs down from the head, swept back out of the way */
  for (const t of ['L', 'R']) AIM.hair[t].forEach((deg, i) => set(`hair${i + 1}${t}`, about(Z, deg).multiply(about(Y, -(90 + AIM.head.yaw)))));
  place(origin);
  return q.map((x, i) => ({ q: x, p: p[i] }));
}

let last = {};
/**
 * The figure holding this build, ready to add to a scene next to it.
 * `view` is what a camera should frame: the gun and the figure down to the thighs.
 */
export function holdBuild(figure, build) {
  const key = [modelStore.version(), ...CATEGORIES.map(({ id }) => `${build[id].id} ${build[id].dx || 0} ${build[id].side || ''}`)].join();
  if (last.figure === figure && last.key === key) return last.held;
  const root = assemble(build);
  root.scale.setScalar(1);
  const mesh = figure.bake(poseFor(figure, root), SIZE);
  mesh.scale.setScalar(MM);
  mesh.raycast = () => {}; // clicks go through to the gun
  const view = new THREE.Box3().setFromObject(root);
  const at = mesh.geometry.attributes.position;
  const p = new V3();
  for (let i = 0; i < at.count; i++) if (p.fromBufferAttribute(at, i).y > -520) view.expandByPoint(p);
  view.min.multiplyScalar(MM);
  view.max.multiplyScalar(MM);
  mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox.clone();
  box.min.multiplyScalar(MM);
  box.max.multiplyScalar(MM);
  last.held?.mesh.geometry.dispose();
  last = { figure, key, held: { mesh, view, box: box.union(view), floor: box.min.y } };
  return last.held;
}
