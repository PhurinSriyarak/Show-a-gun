// Firing and changing the magazine, for the figure holding the gun.
//
// Like the stance in hold.js nothing here is recorded. The hands go to where the parts of
// this build are, springs give the kick, and the arms follow the gun wherever it moves.
// An Actor belongs to one build in one stance; a changed build gets a new one.
// Gun space: mm, muzzle at -X, up +Y, shooter's left +Z.
import * as THREE from 'three';
import { findPart } from '../data/catalog';
import { MM } from './assemble';
import { HINGE } from './uppers';
import { FINGERS, SIZE, Surface, X, Y, Z, about, align, v } from './skeleton';

const { Quaternion: Q4, Vector3: V3 } = THREE;
const { clamp, lerp } = THREE.MathUtils;

/* ---------- small helpers ---------- */

/** A place and a turn, `p` and `q`. */
const mul = (a, b) => ({ p: b.p.clone().applyQuaternion(a.q).add(a.p), q: a.q.clone().multiply(b.q) });
const inverse = (a) => {
  const q = a.q.clone().invert();
  return { p: a.p.clone().negate().applyQuaternion(q), q };
};
const shifted = (a, by) => ({ ...a, p: a.p.clone().add(by) });

const smooth = (u) => u * u * (3 - 2 * u);
const speedUp = (u) => u * u;
const slowDown = (u) => u * (2 - u);
const carryOn = (u) => u * (0.9 + u * (1.2 - 1.1 * u)); // already moving at the start, still at the end
/** 0 before `a`, 1 after `b`, eased in between. */
const ramp = (t, [a, b], ease = smooth) => ease(clamp((t - a) / (b - a), 0, 1));

/** A value on a spring: rests at 0 and swings when knocked. */
class Spring {
  constructor(hz, damping) {
    this.w = hz * 2 * Math.PI;
    this.d = damping;
    this.x = this.v = 0;
  }
  /** Knock it hard enough to swing out by about `peak`. */
  kick(peak) {
    const s = Math.sqrt(1 - this.d ** 2);
    this.v += peak * this.w * Math.exp((this.d / s) * Math.atan2(s, this.d));
  }
  step(dt, to = 0) {
    this.v += (this.w ** 2 * (to - this.x) - 2 * this.d * this.w * this.v) * dt;
    this.x += this.v * dt;
  }
  get still() {
    return Math.abs(this.x) < 0.05 && Math.abs(this.v) < 0.5;
  }
}

/* ---------- where the hands go ---------- */

/** Every grip the hands need besides the stance itself, as wrist places on the gun plus finger turns. */
function findGrips(sk, root) {
  const joints = (t, names = [...FINGERS, 'thumb']) => names.flatMap((n) => [1, 2, 3].map((i) => `${n}${i}${t}`));
  const take = (t) => {
    const { wrist, hand, pole, share } = sk.arms[t];
    const back = hand.clone().invert();
    return { p: wrist.clone(), q: hand.clone(), pole, share, fingers: joints(t).map((n) => back.clone().multiply(sk.turn(n))) };
  };
  const wrap = Object.fromEntries(FINGERS.map((n) => [n, { from: [20, 20, 10] }]));
  const support = take('L');
  const right = take('R');

  /* left hand on the magazine: from the side on a stick, from below on a drum */
  const surface = new Surface(root, ['magazine']);
  const box = surface.box();
  if (box.max.z > 30) {
    const f = v(-0.35, 0.1, -0.93).normalize();
    sk.reach('L', v((box.min.x + box.max.x) / 2, box.min.y, 6), align(X, v(0, -1, 0), f, Y.clone().addScaledVector(f, -f.y)), [0.2, -0.04, 0.02], [0.1, -0.75, 0.8], [0.28, 0.66]);
    sk.close('L', wrap, surface);
    sk.thumb('L', [[0.5, 0.2, 0.85], [0.6, 0.5, 0.6], [0.6, 0.7, 0.3]]);
  } else {
    // hold it by the middle of what sticks out of the well
    const y = Math.min(-108, (box.min.y - 82) / 2);
    const slice = surface.section(y);
    const f = v(-1, 0, 0).applyQuaternion(about(Y, -16).multiply(about(Z, -10)));
    sk.reach('L', v((slice.min.x + slice.max.x) / 2 + 6, y, slice.max.z + 2), align(X, v(0, -1, 0), f, f.clone().cross(Y)), [0.2, -0.04, 0.035], [0.35, -0.9, 0.45], [0.2, 0.6]);
    sk.close('L', wrap, surface);
    sk.thumb('L', [[0.45, 0.75, 0.4], [0.8, 0.6, -0.1], [0.95, 0.25, -0.15]]);
  }
  const magazine = take('L');

  /* left hand on the charging handle: fingers hooked over its left end, thumb up */
  {
    const f = v(-0.12, -0.12, -1).normalize();
    const palm = v(1, 0, 0).addScaledVector(f, -f.x);
    sk.reach('L', v(200, 16, 55), align(X, v(0, -1, 0), f, palm), [0.2, -0.04, 0.02], [-0.1, -0.7, 0.7], [0.2, 0.6]);
    const fist = { index: [38, 62, 40], middle: [46, 66, 42], ring: [58, 74, 46], pinky: [64, 78, 48] };
    const hand = sk.turn('handL');
    for (const n of FINGERS) sk.curl('L', n, fist[n]).forEach((q, i) => sk.set(`${n}${i + 1}L`, hand.clone().multiply(q)));
    sk.thumb('L', [[0.75, 0.5, 0.4], [0.85, 0.5, 0.05], [0.8, 0.6, -0.1]]);
  }
  const handle = take('L');

  /* open hand, for the way between them */
  const open = [
    ...FINGERS.flatMap((n, i) => sk.curl('L', n, [10 + i * 3, 16 + i * 2, 10], [6, 1, -4, -9][i])),
    ...support.fingers.slice(12),
  ];

  /* trigger finger: try the bends that bring its pad onto the trigger */
  const onTrigger = (spot) => {
    const back = right.q.clone().invert();
    const base = sk.rest('index1R').clone().sub(sk.rest('handR')).multiplyScalar(SIZE);
    const to = spot.clone().sub(right.p).applyQuaternion(back).sub(base);
    const press = v(1, 0, 0).applyQuaternion(back);
    const bones = [0, 1, 2].map((i) => sk.joint('R', 'index', i));
    let best = null;
    const attempt = (s, a, b) => {
      const c = b * 0.6;
      const q = sk.curl('R', 'index', [a, b, c], s);
      const pad = v(0, 0, 0);
      bones.forEach(({ d, len }, i) => pad.addScaledVector(d.clone().applyQuaternion(q[i]), len * (i < 2 ? 1 : 0.6)));
      const facing = v(0, -1, 0).applyQuaternion(q[2]);
      pad.addScaledVector(facing, 5.4);
      const cost = pad.distanceToSquared(to) + 60 * (1 - facing.dot(press)) + (b < a * 0.4 ? 20 : 0);
      if (!best || cost < best.cost) best = { cost, s, a, b, q };
    };
    for (let s = -24; s <= 50; s += 6) for (let a = -20; a <= 80; a += 8) for (let b = 0; b <= 96; b += 8) attempt(s, a, b);
    for (const step of [4, 2, 1]) {
      const { s, a, b } = best;
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const k of [-1, 0, 1]) attempt(s + i * step, a + j * step, b + k * step);
    }
    return best.q;
  };
  const face = new Surface(root, ['trigger']).section(-60).min.x;
  const ready = onTrigger(v(face - 0.5, -60, -1));
  const pressed = onTrigger(v(face + 3.5, -60, -1));

  return { support, magazine, handle, open, right, index: { rest: right.fingers.slice(0, 3), ready, pressed } };
}

const blendFingers = (a, b, u) => a.map((q, i) => q.clone().slerp(b[i], u));
/** Between two hand places; `arc` bows the way out sideways. */
const between = (a, b, u, arc) => ({
  p: a.p.clone().lerp(b.p, u).addScaledVector(arc, 4 * u * (1 - u)),
  q: a.q.clone().slerp(b.q, u),
  pole: a.pole.map((x, i) => lerp(x, b.pole[i], u)),
  share: a.share.map((x, i) => lerp(x, b.share[i], u)),
});

/* ---------- changing the magazine ---------- */

const CLEAR = 112; // how far down the magazine goes before it is out of the well
const LIFT = 5; // it rides up a little to clear the top of the stock
const RACK = 58; // travel of the charging handle, less where a cheek rest is in the way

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

/** Turns of the gun while it is worked on, in degrees, and how far it drops, in mm. */
const RAISED = { up: 17, cant: 20, out: -5, y: -26, x: -6 };
const LEVEL = { up: 5, cant: -7, out: -3, y: -32, x: -28 };

/* ---------- pellets and gas ---------- */

let puffPicture;
function puffTexture() {
  if (puffPicture) return puffPicture;
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
  const g = c.getContext('2d');
  const fade = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  fade.addColorStop(0, 'rgba(255,255,255,0.9)');
  fade.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  puffPicture = new THREE.CanvasTexture(c);
  puffPicture.colorSpace = THREE.SRGBColorSpace;
  return puffPicture;
}

const PELLET = new THREE.SphereGeometry(3, 12, 8);
const WHITE = new THREE.MeshStandardMaterial({ color: '#f7f7f2', roughness: 0.35 });
const GLOW = new THREE.MeshBasicMaterial({ color: '#8dff6e', toneMapped: false });

/* ---------- the actor ---------- */

const EVERY = 0.092; // seconds between shots while the trigger is held
const BOLT = 60; // how far back the bolt goes

export class Actor {
  /** `held` comes from holdBuild; `root` is the build on screen that it should move. */
  constructor(figure, held, root) {
    this.root = root;
    this.rest = held.skeleton;
    this.sk = held.skeleton.clone();
    this.grips = findGrips(held.skeleton.clone(), held.root);
    this.figure = figure.rig(held.mesh, held.skeleton.pose());
    this.group = new THREE.Group().add(this.figure);
    this.group.scale.setScalar(MM);

    const holder = (name) => root.children.find((c) => c.name === name);
    this.magazine = holder('magazine');
    this.trigger = holder('trigger');
    [this.cover, this.bolt, this.handle] = ['cover', 'bolt', 'handle'].map((n) => root.getObjectByName(n));
    this.muzzle = new Surface(held.root, ['muzzle', 'barrel']).box().min.x;
    this.glows = held.build.muzzle.id === 'tracer';
    // 9mm magazines slide out along their lean, the others straight down
    this.out = v(findPart('magazine', held.build.magazine.id).cal === 9 ? 0.096 : 0, -1, 0).normalize().multiplyScalar(CLEAR);

    const stock = new Surface(held.root, ['stock']).t;
    let wall = Infinity;
    for (let i = 0; i < stock.length; i += 3) if (stock[i + 1] > 26 && Math.abs(stock[i + 2]) < 30 && stock[i] > 214) wall = Math.min(wall, stock[i]);
    this.travel = clamp(wall - 214, 30, RACK);

    // the shoulder pad, as the chest carries it
    const chest = this.rest.turn('chest').clone().invert();
    this.pad = this.rest.pad.clone().sub(this.rest.at('chest')).applyQuaternion(chest);
    // magazine seen from the hand that holds it
    this.inHand = inverse(this.grips.magazine);

    this.kick = new Spring(7, 0.75); // gun straight back, mm
    this.climb = new Spring(6, 0.6); // muzzle up, degrees
    this.wag = new Spring(6, 0.5); // muzzle sideways, degrees
    this.lean = new Spring(2.4, 0.55); // chest pushed back, degrees
    this.swing = Array.from({ length: 6 }, (_, i) => new Spring(1.5 - i * 0.12, 0.36)); // hair, root to tip
    this.springs = [this.kick, this.climb, this.wag, this.lean, ...this.swing];

    this.clip = null; // seconds into the magazine change
    this.firing = false;
    this.finger = 0; // 0 along the receiver, 1 on the trigger
    this.wait = 0; // until the next shot
    this.since = 9; // since the last shot
    this.queued = false;
    this.open = 0; // dust cover, 0 to 1
    this.pellets = [];
    this.puffs = [];
    this.last = null;
    this.active = false; // whether step() still has something to do
    this.pose();
  }

  get reloading() {
    return this.clip !== null;
  }

  /** Hold the trigger down, or let go. A quick tap still gives one shot. */
  fire(on) {
    this.firing = on && !this.reloading;
    if (this.firing) this.queued = this.active = true;
  }

  reload() {
    if (this.reloading) return;
    this.firing = this.queued = false;
    this.clip = 0;
    this.active = true;
  }

  /** Move on to `now` (ms). `active` turns off once everything has come to rest. */
  step(now) {
    const dt = this.last === null ? 0 : Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    const n = Math.max(1, Math.ceil(dt / 0.004));
    for (let i = 0; i < n; i++) this.advance(dt / n);
    this.pose();
    this.active =
      this.reloading || this.firing || this.queued || this.finger > 0 || this.since < 0.5 || (this.open > 0 && this.open < 1) ||
      this.pellets.length > 0 || this.puffs.length > 0 || this.springs.some((s) => !s.still);
    if (!this.active) this.last = null;
  }

  advance(dt) {
    // trigger finger: on the trigger while shooting, and for a moment after
    const onTrigger = this.firing || this.queued || this.since < 0.4;
    this.finger = clamp(this.finger + (dt / 0.08) * (onTrigger && !this.reloading ? 1 : -1), 0, 1);
    this.since += dt;
    this.wait -= dt;
    if (this.queued && this.finger === 1 && this.wait <= 0) this.shoot();

    if (this.reloading) {
      const before = this.clip;
      this.clip += dt;
      const passed = (t) => before < t && this.clip >= t;
      if (passed(T.pull[0] + 0.05)) this.climb.kick(-0.8);
      if (passed(T.push[1])) {
        this.climb.kick(2.6);
        this.kick.kick(-3);
        this.lean.kick(0.6);
      }
      if (passed(T.rack[0] + 0.03)) this.dropCover();
      if (passed(T.rack[1])) this.kick.kick(3);
      if (passed(T.letGo + 0.05)) {
        this.kick.kick(-4);
        this.climb.kick(-1);
      }
      if (this.clip >= T.end) this.clip = null;
    }
    if (this.open > 0) this.open = Math.min(1, this.open + dt / 0.16);

    this.lean.step(dt);
    for (const s of [this.kick, this.climb, this.wag]) s.step(dt);
    // hair follows the head, each length a little later than the one above it
    let ahead = -1.6 * this.lean.x - 0.12 * this.look;
    for (const s of this.swing) {
      s.step(dt, ahead);
      ahead = s.x * 1.12;
    }

    for (const b of this.pellets) {
      b.life -= dt;
      b.mesh.position.addScaledVector(b.v, dt);
    }
    for (const s of this.puffs) {
      s.age += dt;
      const u = s.age / s.life;
      s.sprite.position.addScaledVector(s.v, dt * (1 - u));
      s.sprite.scale.setScalar(lerp(s.size[0], s.size[1], slowDown(Math.min(1, u))));
      s.sprite.material.opacity = 0.7 * Math.max(0, 1 - u) ** 1.5;
    }
    this.sweep((b) => b.life <= 0, (s) => s.age >= s.life);
  }

  /** Take away the pellets and puffs that are done. */
  sweep(spent, faded) {
    this.pellets = this.pellets.filter((b) => {
      if (spent(b)) this.group.remove(b.mesh);
      return !spent(b);
    });
    this.puffs = this.puffs.filter((s) => {
      if (!faded(s)) return true;
      this.group.remove(s.sprite);
      s.sprite.material.dispose();
      return false;
    });
  }

  dropCover() {
    if (!this.open) this.open = 0.001;
  }

  shoot() {
    this.since = 0;
    this.wait = EVERY;
    this.queued = this.firing;
    this.dropCover();
    this.kick.kick(9);
    this.climb.kick(1.3);
    this.wag.kick((Math.random() - 0.5) * 0.8);
    this.lean.kick(0.7);
    const tip = mul(this.gun, { p: v(this.muzzle - 2, 0, 0), q: new Q4() });
    const ahead = v(-1, 0, 0).applyQuaternion(this.gun.q);
    const mesh = new THREE.Mesh(PELLET, this.glows ? GLOW : WHITE);
    mesh.position.copy(tip.p);
    mesh.quaternion.copy(this.gun.q);
    mesh.scale.set(this.glows ? 14 : 9, 1, 1); // stretched along its way, like a pellet caught by a camera
    this.pellets.push({ mesh, v: ahead.clone().multiplyScalar(6500), life: 0.3 });
    this.group.add(mesh);
    for (let i = 0; i < 2; i++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTexture(), transparent: true, depthWrite: false, opacity: 0.7 }));
      sprite.position.copy(tip.p).addScaledVector(ahead, 6 + i * 14);
      sprite.scale.setScalar(10);
      const drift = ahead.clone().multiplyScalar(220 + i * 160).add(v(0, 30 + Math.random() * 40, (Math.random() - 0.5) * 60));
      this.puffs.push({ sprite, v: drift, age: 0, life: 0.26 + i * 0.08, size: [12, 46 + i * 22] });
      this.group.add(sprite);
    }
  }

  /** Put body, gun and hands where they belong right now. */
  pose() {
    const { sk, rest, grips } = this;
    const t = this.clip ?? -1;
    const up = ramp(t, T.raise) - ramp(t, T.level); // gun held up at the magazine
    const level = ramp(t, T.level) - ramp(t, T.aim); // gun levelled at the charging handle
    const busy = up + level;
    this.look = 12 * busy;

    /* body: leans with the kick, head comes off the stock while the hands work */
    const lean = -this.lean.x;
    const twist = about(Y, 5 * up - 3 * level);
    const chest = twist.clone().multiply(about(Z, lean - 2 * busy));
    const head = twist.clone().multiply(about(Z, lean * 0.6 - 13 * busy)).multiply(about(X, 11 * busy));
    const hang = (i) => about(Z, this.swing[i].x);
    // the left shoulder goes back with the arm
    const behind = ramp(t, T.stow) - ramp(t, T.fetch);
    const shoulder = about(Y, 24 * behind).multiply(chest);
    rest.bones.forEach(({ name }, i) => {
      const by = name === 'clavicleL' ? shoulder
        : /^(chest|clavicle|tie)/.test(name) ? chest
        : name === 'spine' ? new Q4().slerp(chest, 0.45)
        : name === 'neck' ? new Q4().slerp(head, 0.7).multiply(new Q4().slerp(chest, 0.3))
        : name === 'head' ? head
        : name.startsWith('hair') ? hang(name[4] - 1)
        : null;
      sk.q[i] = by ? by.clone().multiply(rest.q[i]) : rest.q[i].clone();
    });
    sk.place(rest.origin);

    /* gun: turns about the pad in the shoulder, which moves with the chest */
    const from = rest.pad;
    const to = this.pad.clone().applyQuaternion(sk.turn('chest')).add(sk.at('chest'));
    const mix = (key) => RAISED[key] * up + LEVEL[key] * level;
    const q = about(Y, mix('out') + this.wag.x).multiply(about(Z, -mix('up') - this.climb.x)).multiply(about(X, -mix('cant')));
    const slide = v(this.kick.x + mix('x'), mix('y'), 0);
    this.gun = { p: to.add(slide).sub(from.clone().applyQuaternion(q)), q };
    this.root.position.copy(this.gun.p).multiplyScalar(MM);
    this.root.quaternion.copy(q);

    /* hands */
    const right = mul(this.gun, grips.right);
    const left = this.leftHand(t);
    sk.reach('R', right.p, right.q, [0, 0, 0], grips.right.pole, grips.right.share, this.roll?.R ?? rest.arms.R.roll);
    sk.reach('L', left.p, left.q, [0, 0, 0], left.pole, left.share, this.roll?.L ?? rest.arms.L.roll);
    this.roll = { L: sk.arms.L.roll, R: sk.arms.R.roll };
    const squeeze = this.firing && this.since < 0.2 ? 1 : 1 - ramp(this.since, [0.05, 0.14]);
    const index = blendFingers(blendFingers(grips.index.rest, grips.index.ready, smooth(this.finger)), grips.index.pressed, squeeze * this.finger);
    const put = (side, fingers) => {
      const names = [...FINGERS, 'thumb'].flatMap((n) => [1, 2, 3].map((i) => `${n}${i}${side}`));
      const hand = sk.turn(`hand${side}`);
      names.forEach((n, i) => sk.set(n, hand.clone().multiply(fingers[i])));
    };
    put('R', [...index, ...grips.right.fingers.slice(3)]);
    put('L', left.fingers);
    sk.place();

    /* pieces of the gun */
    const pulled = this.travel * (ramp(t, T.rack) - ramp(t, [T.letGo, T.letGo + 0.05], speedUp));
    const cycled = BOLT * (ramp(this.since, [0, 0.024], slowDown) - ramp(this.since, [0.024, 0.07], speedUp));
    this.handle.position.set(pulled, LIFT * ramp(pulled, [6, 26]), 0);
    this.bolt.position.x = Math.max(pulled, cycled);
    this.trigger.quaternion.copy(about(Z, 9 * squeeze * this.finger));
    this.trigger.position.copy(v(127.4, -37.8, 0).sub(v(127.4, -37.8, 0).applyQuaternion(this.trigger.quaternion)));
    const drop = about(X, -165 * slowDown(this.open));
    const rod = v(0, ...HINGE);
    this.cover.quaternion.copy(drop);
    this.cover.position.copy(rod).sub(rod.clone().applyQuaternion(drop));
    const loose = t >= T.pull[0] && t < T.push[1];
    const mag = loose ? mul(inverse(this.gun), mul(left, this.inHand)) : { p: v(0, 0, 0), q: new Q4() };
    this.magazine.position.copy(mag.p);
    this.magazine.quaternion.copy(mag.q);

    this.figure.skeleton.bones.forEach((b, i) => {
      b.position.copy(sk.p[i]);
      b.quaternion.copy(sk.q[i]);
    });
  }

  /** The left hand at `t` seconds into the magazine change. */
  leftHand(t) {
    const { support, magazine, handle, open } = this.grips;
    const on = (grip, by = v(0, 0, 0)) => ({ ...grip, ...mul(this.gun, shifted(grip, by)) });
    const side = (y, z) => v(0, y, z).applyQuaternion(this.gun.q);
    const down = (u) => this.out.clone().multiplyScalar(u);
    const pull = (u) => v(this.travel * u, LIFT * ramp(this.travel * u, [6, 26]), 0);
    const fingers = (list) => {
      // list of [time, fingers]; each set is reached at its time
      let i = list.findIndex(([at]) => at > t);
      if (i < 0) return list[list.length - 1][1];
      if (i === 0) return list[0][1];
      return blendFingers(list[i - 1][1], list[i][1], ramp(t, [list[i - 1][0], list[i][0]]));
    };
    const place = () => {
      if (t < T.toMag[0]) return on(support);
      if (t < T.pull[0]) return between(on(support), on(magazine), ramp(t, T.toMag), side(-20, 60));
      if (t < T.stow[0]) return on(magazine, down(ramp(t, T.pull, speedUp)));
      const pocket = this.pocket();
      const round = v(110, 0, 10).applyQuaternion(this.sk.turn('hips')); // past the side of the body
      if (t < T.fetch[0]) return between(on(magazine, down(1)), pocket, ramp(t, T.stow, carryOn), round);
      if (t < T.push[0]) return between(pocket, on(magazine, down(1)), ramp(t, T.fetch), round);
      if (t < T.toHandle[0]) return on(magazine, down(1 - ramp(t, T.push, speedUp)));
      if (t < T.rack[0]) return between(on(magazine), on(handle), ramp(t, T.toHandle), side(10, 70));
      if (t < T.back[0]) return on(handle, pull(ramp(t, T.rack)));
      return between(on(handle, pull(1)), on(support), ramp(t, T.back), side(-30, 70));
    };
    return {
      ...place(),
      fingers: fingers([
        [T.toMag[0], support.fingers], [T.toMag[0] + 0.16, open], [T.toMag[1] - 0.08, open], [T.pull[0] - 0.02, magazine.fingers],
        [T.push[1] + 0.06, magazine.fingers], [T.toHandle[0] + 0.12, open], [T.toHandle[1] - 0.08, open], [T.rack[0] - 0.02, handle.fingers],
        [T.letGo - 0.02, handle.fingers], [T.letGo + 0.12, open], [T.back[1] - 0.1, open], [T.back[1] + 0.08, support.fingers],
      ]),
    };
  }

  /** Left hand behind the hip, where the magazines are kept: fingers down, palm to the rear. */
  pocket() {
    const { sk } = this;
    const hips = sk.turn('hips');
    const f = v(-0.45, -0.9, 0).normalize().applyQuaternion(hips);
    const palm = v(0, 0, -1).applyQuaternion(hips);
    return { p: sk.carried('hips', [0.36, 3.1, -0.4]), q: align(X, v(0, -1, 0), f, palm), pole: [0.1, -0.2, 1], share: [0.2, 0.6] };
  }

  /** Everything back in place, as if nothing had happened. */
  stop() {
    this.clip = null;
    this.firing = this.queued = this.active = false;
    this.finger = 0;
    this.since = 9;
    this.open = 0;
    this.last = null;
    this.look = 0;
    for (const s of this.springs) s.x = s.v = 0;
    this.sweep(() => true, () => true);
    this.roll = null;
    this.pose();
  }

  dispose() {
    this.stop();
    this.figure.geometry.dispose();
    this.figure.skeleton.dispose();
  }
}
