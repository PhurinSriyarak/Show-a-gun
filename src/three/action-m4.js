// The M4-style carbine in the figure's hands: firing, and changing the magazine.
// What it shares with the other guns is in actor.js.
import * as THREE from 'three';
import { partOf } from '../data/catalog';
import { Actor, Grips, between, facing, fingersAt, holding, put, ramp, slowDown, speedUp, turned } from './actor';
import { FINGERS, Surface, X, Y, Z, about, v } from './skeleton';
import { HINGE } from './uppers';

const { clamp } = THREE.MathUtils;

const CLEAR = 112; // how far down the magazine goes before it is out of the well
const LIFT = 5; // it rides up a little to clear the top of the stock
const RACK = 58; // travel of the charging handle, less where a cheek rest is in the way
const EVERY = 0.092; // seconds between shots while the trigger is held
const BOLT = 60; // how far back the bolt goes
const TRIGGER = v(127.4, -37.8, 0); // the pin it turns on

// Seconds. The gun comes up, the left hand takes the magazine out, puts it away at the
// hip and brings a fresh one, then pulls the charging handle and goes back to its place.
const T = {
  raise: [0, 0.45],
  toMag: [0.08, 0.56],
  pull: [0.64, 0.86],
  stow: [0.86, 1.24],
  fetch: [1.38, 1.9],
  push: [1.98, 2.12],
  toHandle: [2.26, 2.72],
  level: [2.24, 2.7],
  rack: [2.8, 2.98],
  letGo: 3.02,
  back: [3.06, 3.56],
  aim: [3.02, 3.56],
  end: 3.7,
};
const KNOCKS = [
  [T.pull[0] + 0.05, (a) => a.climb.kick(-0.8)],
  [T.push[1], (a) => { a.climb.kick(2.6); a.kick.kick(-3); a.lean.kick(0.6); }],
  [T.rack[0] + 0.03, (a) => a.dropCover()],
  [T.rack[1], (a) => a.kick.kick(3)],
  [T.letGo + 0.05, (a) => { a.kick.kick(-4); a.climb.kick(-1); }],
];

/** Turns of the gun while it is worked on, in degrees, and how far it drops, in mm. */
const RAISED = { up: 17, cant: 20, out: -5, y: -26, x: -6 };
const LEVEL = { up: 5, cant: -7, out: -3, y: -32, x: -28 };

/** Every place the hands need besides the stance itself. */
function findGrips(sk, root) {
  const grips = new Grips(sk);
  const wrap = Object.fromEntries(FINGERS.map((n) => [n, { from: [20, 20, 10] }]));

  /* left hand on the magazine: from the side on a stick, from below on a drum */
  const surface = new Surface(root, ['magazine']);
  const box = surface.box();
  if (box.max.z > 30) {
    const f = v(-0.35, 0.1, -0.93).normalize();
    sk.reach('L', v((box.min.x + box.max.x) / 2, box.min.y, 6), facing('L', f, Y.clone().addScaledVector(f, -f.y)), [0.2, -0.04, 0.02], [0.1, -0.75, 0.8], [0.28, 0.66]);
    sk.close('L', wrap, surface);
    sk.thumb('L', [[0.5, 0.2, 0.85], [0.6, 0.5, 0.6], [0.6, 0.7, 0.3]]);
  } else {
    // hold it by the middle of what sticks out of the well
    const y = Math.min(-108, (box.min.y - 82) / 2);
    const slice = surface.section(y);
    const f = v(-1, 0, 0).applyQuaternion(about(Y, -16).multiply(about(Z, -10)));
    sk.reach('L', v((slice.min.x + slice.max.x) / 2 + 6, y, slice.max.z + 2), facing('L', f, f.clone().cross(Y)), [0.2, -0.04, 0.035], [0.35, -0.9, 0.45], [0.2, 0.6]);
    sk.close('L', wrap, surface);
    sk.thumb('L', [[0.45, 0.75, 0.4], [0.8, 0.6, -0.1], [0.95, 0.25, -0.15]]);
  }
  grips.magazine = grips.take('L');

  /* left hand on the charging handle: fingers hooked over its left end, thumb up */
  const f = v(-0.12, -0.12, -1).normalize();
  sk.reach('L', v(200, 16, 55), facing('L', f, X.clone().addScaledVector(f, -f.x)), [0.2, -0.04, 0.02], [-0.1, -0.7, 0.7], [0.2, 0.6]);
  grips.curl('L', { index: [38, 62, 40], middle: [46, 66, 42], ring: [58, 74, 46], pinky: [64, 78, 48] });
  sk.thumb('L', [[0.75, 0.5, 0.4], [0.85, 0.5, 0.05], [0.8, 0.6, -0.1]]);
  grips.handle = grips.take('L');

  grips.findTrigger(root, -60, 4);
  return grips;
}

export class Carbine extends Actor {
  constructor(figure, held, root) {
    // 9mm magazines slide out along their lean, the others straight down
    const lean = partOf(held.build, 'magazine').cal === 9 ? 0.096 : 0;
    super(figure, held, root, { grips: findGrips(held.skeleton.clone(), held.root), out: v(lean, -1, 0).normalize().multiplyScalar(CLEAR) });
    for (const name of ['cover', 'bolt', 'handle']) this[name] = this.part('upper').getObjectByName(name);
    this.glows = held.build.muzzle.id === 'tracer';

    const stock = new Surface(held.root, ['stock']).t;
    let wall = Infinity;
    for (let i = 0; i < stock.length; i += 3) if (stock[i + 1] > 26 && Math.abs(stock[i + 2]) < 30 && stock[i] > 214) wall = Math.min(wall, stock[i]);
    this.travel = clamp(wall - 214, 30, RACK);

    this.open = 0; // dust cover, 0 to 1
    this.knocks = KNOCKS;
    this.end = T.end;
    this.pose();
  }

  /** Hold the trigger down, or let go. A quick tap still gives one shot. */
  fire(on) {
    this.firing = on && !this.busy;
    if (this.firing) this.queued = this.active = true;
  }

  reload() {
    if (this.busy) return;
    this.firing = this.queued = false;
    this.clip = 0;
    this.active = true;
  }

  /** The finger is on the trigger while shooting, and for a moment after. */
  get pressing() {
    return !this.busy && (this.firing || this.queued || this.since < 0.4);
  }

  shoot() {
    this.wait = EVERY;
    this.queued = this.firing;
    this.dropCover();
    this.kick.kick(9);
    this.climb.kick(1.3);
    this.wag.kick((Math.random() - 0.5) * 0.8);
    this.lean.kick(0.7);
    this.launch(this.glows);
  }

  dropCover() {
    if (!this.open) this.open = 0.001;
  }

  advance(dt) {
    super.advance(dt);
    if (this.open > 0) this.open = Math.min(1, this.open + dt / 0.16);
  }

  get restless() {
    return super.restless || (this.open > 0 && this.open < 1);
  }

  stance() {
    const t = this.clip ?? -1;
    const up = ramp(t, T.raise) - ramp(t, T.level); // gun held up at the magazine
    const level = ramp(t, T.level) - ramp(t, T.aim); // gun levelled at the charging handle
    const work = up + level;
    return {
      turn: 5 * up - 3 * level,
      back: 2 * work,
      nod: 13 * work,
      tilt: 11 * work,
      behind: ramp(t, T.stow) - ramp(t, T.fetch),
      gun: holding([RAISED, up], [LEVEL, level]),
    };
  }

  /** The charging handle `u` of its way back. */
  pulled(u) {
    const x = this.travel * u;
    return { p: v(x, LIFT * ramp(x, [6, 26]), 0), q: new THREE.Quaternion() };
  }

  hands() {
    const t = this.clip ?? -1;
    const { support, magazine, handle, open } = this.grips;
    const place = () => {
      if (t < T.toHandle[0]) return this.swapping(t, T);
      if (t < T.rack[0]) return between(this.on(magazine), this.on(handle), ramp(t, T.toHandle), this.across(10, 70));
      if (t < T.back[0]) return this.on(handle, this.pulled(ramp(t, T.rack)));
      return between(this.on(handle, this.pulled(1)), this.on(support), ramp(t, T.back), this.across(-30, 70));
    };
    const fingers = fingersAt(t, [
      [T.toMag[0], support.fingers], [T.toMag[0] + 0.16, open.L], [T.toMag[1] - 0.08, open.L], [T.pull[0] - 0.02, magazine.fingers],
      [T.push[1] + 0.06, magazine.fingers], [T.toHandle[0] + 0.12, open.L], [T.toHandle[1] - 0.08, open.L], [T.rack[0] - 0.02, handle.fingers],
      [T.letGo - 0.02, handle.fingers], [T.letGo + 0.12, open.L], [T.back[1] - 0.1, open.L], [T.back[1] + 0.08, support.fingers],
    ]);
    return { right: this.onGrip(), left: { ...place(), fingers } };
  }

  pieces({ left }) {
    const t = this.clip ?? -1;
    const pulled = this.pulled(ramp(t, T.rack) - ramp(t, [T.letGo, T.letGo + 0.05], speedUp));
    const cycled = BOLT * (ramp(this.since, [0, 0.024], slowDown) - ramp(this.since, [0.024, 0.07], speedUp));
    put(this.handle, pulled);
    this.bolt.position.x = Math.max(pulled.p.x, cycled);
    put(this.trigger, turned(about(Z, 9 * this.squeeze), TRIGGER));
    put(this.cover, turned(about(X, -165 * slowDown(this.open)), v(0, ...HINGE)));
    this.moveMagazine(t, T, left);
  }

  stop() {
    this.open = 0;
    super.stop();
  }
}
