// Stands the figure behind the build in an aiming stance.
//
// Nothing here is a fixed animation: the stock's end sets where the shoulder goes, the
// sight sets where the eye goes, then both arms reach for the gun and the fingers close
// until they touch it. So the pose follows whatever parts are on the build.
// Gun space: mm, muzzle at -X, up +Y, shooter's left +Z.
import * as THREE from 'three';
import { gunOf } from '../data/catalog';
import { assemble, modelStore, MM } from './assemble';
import { FINGERS, SIDE, SIZE, Skeleton, Surface, X, Y, Z, about, align, bend, swing, v } from './skeleton';

const { clamp } = THREE.MathUtils;
const RAD = Math.PI / 180;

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

/**
 * How each gun is held.
 *   palm    where the right palm goes, and the parts its fingers close on
 *   tilt    how far the right hand points down, `point` how far the trigger finger lifts from the others
 *   elbow   which way the right elbow points
 *   rest    parts the left hand may lie under, from `back` (x) forward
 */
const HOLD = {
  m4: { palm: [174.4, -72.6, -19], around: ['grip', 'lower'], tilt: 8, point: 45, elbow: [0.25, -0.75, -0.75], rest: ['handguard', 'foregrip', 'handstop', 'bipod', 'cover'], back: -30 },
  // (wrist and elbow low, so the sleeve passes under the bolt handle)
  bullpup: { palm: [174.4, -86, -22.4], around: ['chassis'], tilt: -8, point: 22, elbow: [0.1, -1, -0.1], rest: ['handguard', 'chassis'], back: 20 },
};

/* ---------- the pose ---------- */

/** The figure's bones in the aiming stance, for a build assembled at full size (1 unit = 1 mm). */
export function stand(figure, root, gun = 'm4') {
  const hold = HOLD[gun];
  root.updateMatrixWorld(true);
  const sk = new Skeleton(figure);
  const body = ({ yaw = 0, lean = 0, roll = 0 }) => about(Z, lean).multiply(about(X, -roll)).multiply(about(Y, -(90 + yaw)));

  /* where the stock ends, and how high its pad reaches */
  const stock = new Surface(root, ['stock']).t;
  let end = -Infinity;
  let top = -Infinity;
  for (let i = 0; i < stock.length; i += 3) end = Math.max(end, stock[i]);
  for (let i = 0; i < stock.length; i += 3) if (stock[i] > end - 9) top = Math.max(top, stock[i + 1]);
  // a longer stock pushes the body back, so it turns further to keep the front hand in reach
  const more = clamp((end - 400) / 5.5, -5, 15);

  /* body, with the stock's pad in the hollow of the shoulder */
  for (const n of ['hips', 'spine', 'chest']) sk.set(n, body({ ...AIM[n], yaw: AIM[n].yaw + more }));
  for (const n of ['neck', 'head']) sk.set(n, body(AIM[n]));
  for (const t of ['L', 'R']) {
    const { up, fwd } = AIM.collar[t];
    sk.set(`clavicle${t}`, sk.turn('chest').clone().multiply(about(Z, SIDE[t] * up)).multiply(about(Y, -SIDE[t] * fwd)));
  }
  sk.place(v(0, 0, 0));
  sk.pad = v(end, top - AIM.stockAbove - (AIM.shoulderTop - AIM.pocket[1]) * SIZE, 0);
  const origin = sk.pad.clone().sub(sk.carried('chest', AIM.pocket));
  sk.place(origin);

  /* eye behind the sight: bend the neck until it lines up */
  const tip = { ...AIM.neck };
  const miss = (lean, roll) => {
    sk.set('neck', body({ ...tip, lean, roll }));
    sk.place();
    const e = sk.carried('head', AIM.eye);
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

  /** Left hand: around an upright foregrip if there is one in reach, otherwise cradling the handguard. */
  const support = () => {
    const shoulder = sk.at('upperArmL');
    const arm = sk.lengthOf('L').reduce((a, b) => a + b);
    const boxOf = (name) => (root.children.some((c) => c.name === name) ? new Surface(root, [name]).box() : null);
    const guard = new Surface(root, hold.rest);
    const rail = boxOf('handguard');
    const grip = boxOf('foregrip');
    const upright = grip && grip.max.x - grip.min.x < 90;
    const wide = (boxOf('magazine')?.max.z ?? 0) > 30;
    const pole = wide ? [0.1, -0.75, 0.8] : [0.1, -1, 0.25];

    if (upright) {
      const f = v(-1, 0, 0).applyQuaternion(about(Y, -14).multiply(about(Z, 4)));
      const hand = align(X, v(0, -1, 0), f, f.clone().cross(Y));
      const touch = v((grip.min.x + grip.max.x) / 2 + 8, grip.max.y - 38, (grip.max.z - grip.min.z) / 2 + 3);
      if (touch.distanceTo(shoulder) < arm * 1.1) {
        if (sk.reach('L', touch, hand, [0.2, -0.04, 0.035], pole, [0.2, 0.6])) {
          sk.close('L', Object.fromEntries(FINGERS.map((n) => [n, { from: [20, 20, 10] }])), guard);
          sk.thumb('L', [[0.45, 0.75, 0.4], [0.8, 0.6, -0.1], [0.95, 0.25, -0.15]]);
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
    for (let x = hold.back; x > rail.min.x + 34; x -= 5) {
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
    const hand = align(X, v(0, -1, 0), f, up.addScaledVector(f, -up.dot(f)));
    sk.reach('L', v(best.x, best.mean, 4 - (rail.max.z - 22) * 0.5), hand, [0.2, -0.04, 0.02], pole, [0.28, 0.66]);
    sk.close('L', Object.fromEntries(FINGERS.map((n) => [n, { from: [0, 10, 6] }])), guard);
    sk.thumb('L', [[0.5, 0.2, 0.85], [0.6, 0.5, 0.6], [0.6, 0.7, 0.3]]);
  };

  // right hand on the pistol grip, trigger finger straight along the receiver
  {
    const f = v(-1, 0, 0).applyQuaternion(about(Y, 12).multiply(about(Z, hold.tilt)));
    const hand = align(v(-1, 0, 0), v(0, -1, 0), f, v(0, 1, 0).cross(f));
    sk.reach('R', v(...hold.palm), hand, [0.2, -0.04, 0.035], hold.elbow, [0.1, 0.6]);
    const wrap = { from: [20, 20, 10] };
    sk.close('R', { index: { spread: hold.point, from: [-14, 0, 0], to: [-12, 3, 3], alone: true }, middle: wrap, ring: wrap, pinky: wrap }, new Surface(root, hold.around));
    sk.thumb('R', [[0.45, 0.75, 0.4], [0.8, 0.6, -0.15], [0.95, 0.25, -0.2]]);
  }
  support();

  /* both feet flat, left one forward */
  const hip = sk.at('hips').clone();
  const floor = hip.y - (sk.rest('hips').y - 0.06) * SIZE;
  for (const t of ['L', 'R']) {
    const [a, b, c] = [`thigh${t}`, `shin${t}`, `foot${t}`];
    const { at: spot, yaw } = AIM.feet[t];
    const facing = about(Y, -(90 + yaw));
    const ankle = v(hip.x + spot[0], floor + sk.rest(c).y * SIZE, hip.z + spot[1]);
    const { mid, end: stop } = bend(sk.at(a), ankle, sk.dir(a, b).length() * SIZE, sk.dir(b, c).length() * SIZE, Z.clone().applyQuaternion(facing), 0.998);
    sk.set(a, swing(sk.turn('hips').clone().slerp(facing, 0.5), sk.dir(a, b), mid.clone().sub(sk.at(a))));
    sk.set(b, swing(facing, sk.dir(b, c), stop.sub(mid)));
    sk.set(c, about(Y, -(90 + yaw) - SIDE[t] * 16));
    sk.set(`toe${t}`, sk.turn(c).clone());
  }

  /* hair hangs down from the head, swept back out of the way */
  for (const t of ['L', 'R']) AIM.hair[t].forEach((deg, i) => sk.set(`hair${i + 1}${t}`, about(Z, deg).multiply(about(Y, -(90 + AIM.head.yaw)))));
  sk.place();
  return sk;
}

/** Everything on the build that the stance depends on; colours do not matter. */
export const stanceKey = (build) =>
  [modelStore.version(), build.gun, ...gunOf(build).categories.map(({ id }) => `${build[id].id} ${build[id].dx || 0} ${build[id].side || ''}`)].join();

let last = {};
/**
 * The figure holding this build, ready to add to a scene next to it.
 * `view` is what a camera should frame: the gun and the figure down to the thighs.
 */
export function holdBuild(figure, build) {
  const key = stanceKey(build);
  if (last.figure === figure && last.held.key === key) return last.held;
  const root = assemble(build);
  root.scale.setScalar(1);
  const skeleton = stand(figure, root, build.gun);
  const mesh = figure.bake(skeleton.pose(), SIZE);
  mesh.scale.setScalar(MM);
  mesh.raycast = () => {}; // clicks go through to the gun
  const view = new THREE.Box3().setFromObject(root);
  const at = mesh.geometry.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) if (p.fromBufferAttribute(at, i).y > -520) view.expandByPoint(p);
  view.min.multiplyScalar(MM);
  view.max.multiplyScalar(MM);
  mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox.clone();
  box.min.multiplyScalar(MM);
  box.max.multiplyScalar(MM);
  last.held?.mesh.geometry.dispose();
  last = { figure, held: { key, build, root, skeleton, mesh, view, box: box.union(view), floor: box.min.y } };
  return last.held;
}
