// The figure on live bones with the gun in its hands: what the moves of every gun share.
// The moves themselves are in action-m4.js and action-bullpup.js.
//
// Like the stance in hold.js nothing here is recorded. The hands go to where the parts of
// this build are, springs give the kick, and the arms follow the gun wherever it moves.
// Gun space: mm, muzzle at -X, up +Y, shooter's left +Z.
import * as THREE from 'three';
import { MM } from './assemble';
import { FINGERS, SIZE, Surface, X, Y, Z, about, align, v } from './skeleton';

const { Quaternion: Q4 } = THREE;
const { clamp, lerp } = THREE.MathUtils;

/* ---------- small helpers ---------- */

/** A place and a turn, `p` and `q`. */
const mul = (a, b) => ({ p: b.p.clone().applyQuaternion(a.q).add(a.p), q: a.q.clone().multiply(b.q) });
const inverse = (a) => {
  const q = a.q.clone().invert();
  return { p: a.p.clone().negate().applyQuaternion(q), q };
};
/** Turned by `q` about a spot instead of about the origin. */
export const turned = (q, spot) => ({ p: spot.clone().sub(spot.clone().applyQuaternion(q)), q });

const smooth = (u) => u * u * (3 - 2 * u);
export const speedUp = (u) => u * u;
export const slowDown = (u) => u * (2 - u);
const carryOn = (u) => u * (0.9 + u * (1.2 - 1.1 * u)); // already moving at the start, still at the end
/** 0 before `a`, 1 after `b`, eased in between. */
export const ramp = (t, [a, b], ease = smooth) => ease(clamp((t - a) / (b - a), 0, 1));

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

const jointsOf = (t) => [...FINGERS, 'thumb'].flatMap((n) => [1, 2, 3].map((i) => `${n}${i}${t}`));

/** Turn of hand `t` with its fingers along `f` and its palm toward `palm`. */
export const facing = (t, f, palm) => align(t === 'L' ? X : X.clone().negate(), v(0, -1, 0), f, palm);

/** Places for the hands on the gun: the wrist, how the hand is turned, and every finger joint's turn from it. */
export class Grips {
  /** Starts with both hands as they are in the stance. `sk` is moved about to find more, so give it a copy. */
  constructor(sk) {
    this.sk = sk;
    this.support = this.take('L');
    this.right = this.take('R');
    this.open = { L: this.loose('L', this.support), R: this.loose('R', this.right) };
  }

  /** The grip that hand has now. */
  take(t) {
    const { sk } = this;
    const { wrist, hand, pole, share } = sk.arms[t];
    const back = hand.clone().invert();
    return { p: wrist.clone(), q: hand.clone(), pole, share, fingers: jointsOf(t).map((n) => back.clone().multiply(sk.turn(n))) };
  }

  /** Fingers of an open hand, for the way between two grips; the thumb stays as in `grip`. */
  loose(t, grip) {
    return [...FINGERS.flatMap((n, i) => this.sk.curl(t, n, [10 + i * 3, 16 + i * 2, 10], [6, 1, -4, -9][i])), ...grip.fingers.slice(12)];
  }

  /** Bend fingers by hand: the angles of the three joints of each. */
  curl(t, angles) {
    const hand = this.sk.turn(`hand${t}`);
    for (const [n, list] of Object.entries(angles)) {
      this.sk.curl(t, n, list).forEach((q, i) => this.sk.set(`${n}${i + 1}${t}`, hand.clone().multiply(q)));
    }
  }

  /** Trigger finger at rest, on the trigger, and pressing it `far` mm back. It touches at height `y`. */
  findTrigger(root, y, far) {
    const { sk, right } = this;
    /* try the bends that bring its pad onto the spot */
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
    const face = new Surface(root, ['trigger']).section(y).min.x;
    this.index = { rest: right.fingers.slice(0, 3), ready: onTrigger(v(face - 0.5, y, -1)), pressed: onTrigger(v(face - 0.5 + far, y, -1)) };
  }
}

const blend = (a, b, u) => a.map((q, i) => q.clone().slerp(b[i], u));
/** Between two lists of numbers. */
export const mix = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
/** Fingers at `t` from a list of [time, fingers]; each set is reached at its time. */
export function fingersAt(t, list) {
  const i = list.findIndex(([at]) => at > t);
  if (i < 0) return list[list.length - 1][1];
  if (i === 0) return list[0][1];
  return blend(list[i - 1][1], list[i][1], ramp(t, [list[i - 1][0], list[i][0]]));
}
/** Between two hand places; `arc` bows the way out sideways. */
export const between = (a, b, u, arc = v(0, 0, 0)) => ({
  p: a.p.clone().lerp(b.p, u).addScaledVector(arc, 4 * u * (1 - u)),
  q: a.q.clone().slerp(b.q, u),
  pole: mix(a.pole, b.pole, u),
  share: mix(a.share, b.share, u),
});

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

/**
 * One figure with one build in one stance; a changed build gets a new Actor.
 * A gun's own class says what its moves look like, and calls pose() once it is set up:
 *   pressing, shoot()   when the trigger finger works, and what a shot does
 *   knocks, end         jolts at set times of a move, and when it is over
 *   stance()            how body and gun are held right now
 *   hands()             where both hands are
 *   pieces(hands)       puts the moving pieces of the gun in place
 */
export class Actor {
  /**
   * `held` comes from holdBuild; `root` is the build on screen that it should move.
   * `grips` has the places for the hands, `out` is the way the magazine slides to come clear of the
   * gun, and a gun with more `heft` swings more slowly when it is jolted.
   */
  constructor(figure, held, root, { grips, out, heft = 1 }) {
    this.root = root;
    this.grips = grips;
    this.out = out;
    this.magazine = this.part('magazine');
    this.trigger = this.part('trigger');
    this.inHand = inverse(grips.magazine); // magazine seen from the hand that holds it
    this.rest = held.skeleton;
    this.sk = held.skeleton.clone();
    this.figure = figure.rig(held.mesh, held.skeleton.pose());
    this.group = new THREE.Group().add(this.figure);
    this.group.scale.setScalar(MM);
    this.muzzle = new Surface(held.root, ['muzzle', 'barrel']).box().min.x;

    // the shoulder pad, as the chest carries it
    const chest = this.rest.turn('chest').clone().invert();
    this.pad = this.rest.pad.clone().sub(this.rest.at('chest')).applyQuaternion(chest);

    this.kick = new Spring(7 / heft, 0.75); // gun straight back, mm
    this.climb = new Spring(6 / heft, 0.6); // muzzle up, degrees
    this.wag = new Spring(6 / heft, 0.5); // muzzle sideways, degrees
    this.roll = new Spring(6 / heft, 0.5); // gun turned about the barrel, top to the right, degrees
    this.lean = new Spring(2.4, 0.55); // chest pushed back, degrees
    this.swing = Array.from({ length: 6 }, (_, i) => new Spring(1.5 - i * 0.12, 0.36)); // hair, root to tip
    this.springs = [this.kick, this.climb, this.wag, this.roll, this.lean, ...this.swing];

    this.clip = null; // seconds into a move that runs its course
    this.firing = false; // trigger held down
    this.queued = false; // a shot still to come
    this.finger = 0; // 0 along the receiver, 1 on the trigger
    this.wait = 0; // until the next shot
    this.since = 9; // since the last shot
    this.nod = 0;
    this.pellets = [];
    this.puffs = [];
    this.last = null;
    this.active = false; // whether step() still has something to do
  }

  /** The part on screen from a category. */
  part(cat) {
    return this.root.children.find((c) => c.name === cat);
  }

  /** In the middle of a move that has to run its course. */
  get busy() {
    return this.clip !== null;
  }

  get restless() {
    return this.busy || this.firing || this.queued || this.finger > 0 || this.since < 0.5 ||
      this.pellets.length > 0 || this.puffs.length > 0 || this.springs.some((s) => !s.still);
  }

  /** Move on to `now` (ms). `active` turns off once everything has come to rest. */
  step(now) {
    const dt = this.last === null ? 0 : Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    const n = Math.max(1, Math.ceil(dt / 0.004));
    for (let i = 0; i < n; i++) this.advance(dt / n);
    this.pose();
    this.active = this.restless;
    if (!this.active) this.last = null;
  }

  advance(dt) {
    this.finger = clamp(this.finger + (dt / 0.08) * (this.pressing ? 1 : -1), 0, 1);
    this.since += dt;
    this.wait -= dt;
    if (this.queued && !this.busy && this.finger === 1 && this.wait <= 0) this.shoot();

    if (this.busy) {
      const before = this.clip;
      this.clip += dt;
      for (const [at, knock] of this.knocks) if (before < at && this.clip >= at) knock(this);
      if (this.clip >= this.end) this.clip = null;
    }

    for (const s of [this.lean, this.kick, this.climb, this.wag, this.roll]) s.step(dt);
    // hair follows the head, each length a little later than the one above it
    let ahead = -1.6 * this.lean.x - 0.11 * this.nod;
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

  /** A pellet leaves the muzzle, with two puffs of gas behind it. */
  launch(glows) {
    this.since = 0;
    const tip = mul(this.gun, { p: v(this.muzzle - 2, 0, 0), q: new Q4() });
    const ahead = v(-1, 0, 0).applyQuaternion(this.gun.q);
    const mesh = new THREE.Mesh(PELLET, glows ? GLOW : WHITE);
    mesh.position.copy(tip.p);
    mesh.quaternion.copy(this.gun.q);
    mesh.scale.set(glows ? 14 : 9, 1, 1); // stretched along its way, like a pellet caught by a camera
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

  /**
   * Put body, gun and hands where they belong right now. From stance(), all in degrees and mm:
   *   turn, back    chest turned to the left, and leaning back
   *   nod, tilt     head leaning back, and to the left
   *   behind        0 to 1, left shoulder drawn back with the arm
   *   gun           { up, cant, out, x, y }: muzzle up, top to the right, muzzle to the right; then moved
   */
  pose() {
    const { sk, rest } = this;
    const { turn, back, nod, tilt, behind, gun } = this.stance();
    this.nod = nod;

    /* body: leans with the kick, head comes off the stock while the hands work */
    const lean = -this.lean.x;
    const twist = about(Y, turn);
    const chest = twist.clone().multiply(about(Z, lean - back));
    const head = twist.clone().multiply(about(Z, lean * 0.6 - nod)).multiply(about(X, tilt));
    const shoulder = about(Y, 24 * behind).multiply(chest);
    rest.bones.forEach(({ name }, i) => {
      const by = name === 'clavicleL' ? shoulder
        : /^(chest|clavicle|tie)/.test(name) ? chest
        : name === 'spine' ? new Q4().slerp(chest, 0.45)
        : name === 'neck' ? new Q4().slerp(head, 0.7).multiply(new Q4().slerp(chest, 0.3))
        : name === 'head' ? head
        : name.startsWith('hair') ? about(Z, this.swing[name[4] - 1].x)
        : null;
      sk.q[i] = by ? by.clone().multiply(rest.q[i]) : rest.q[i].clone();
    });
    sk.place(rest.origin);

    /* gun: turns about the pad in the shoulder, which moves with the chest */
    const pad = this.pad.clone().applyQuaternion(sk.turn('chest')).add(sk.at('chest'));
    const q = about(Y, gun.out + this.wag.x).multiply(about(Z, -gun.up - this.climb.x)).multiply(about(X, -gun.cant - this.roll.x));
    this.gun = { p: pad.add(v(this.kick.x + gun.x, gun.y, 0)).sub(rest.pad.clone().applyQuaternion(q)), q };
    this.root.position.copy(this.gun.p).multiplyScalar(MM);
    this.root.quaternion.copy(q);

    /* hands */
    const hands = this.hands();
    for (const [t, at] of [['R', hands.right], ['L', hands.left]]) {
      sk.reach(t, at.p, at.q, [0, 0, 0], at.pole, at.share, this.rolls?.[t] ?? rest.arms[t].roll);
    }
    this.rolls = { L: sk.arms.L.roll, R: sk.arms.R.roll };
    for (const [t, at] of [['R', hands.right], ['L', hands.left]]) {
      const hand = sk.turn(`hand${t}`);
      jointsOf(t).forEach((n, i) => sk.set(n, hand.clone().multiply(at.fingers[i])));
    }
    sk.place();
    this.pieces(hands);

    this.figure.skeleton.bones.forEach((b, i) => {
      b.position.copy(sk.p[i]);
      b.quaternion.copy(sk.q[i]);
    });
  }

  /* ---------- for hands() and pieces() ---------- */

  /** A grip on the gun, where the gun is now; `by` is something on the gun that carries it along. */
  on(grip, by) {
    return { ...grip, ...mul(this.gun, by ? mul(by, grip) : grip) };
  }

  /** A way across the gun, for `between`. */
  across(y, z) {
    return v(0, y, z).applyQuaternion(this.gun.q);
  }

  /** 1 while the trigger is pressed. */
  get squeeze() {
    return (this.firing && this.since < 0.2 ? 1 : 1 - ramp(this.since, [0.05, 0.14])) * this.finger;
  }

  /** Right hand on the grip, with the finger where the trigger needs it. */
  onGrip() {
    const { right, index } = this.grips;
    const finger = blend(blend(index.rest, index.ready, smooth(this.finger)), index.pressed, this.squeeze);
    return { ...this.on(right), fingers: [...finger, ...right.fingers.slice(3)] };
  }

  /** The magazine's way out, `u` from 0 (in the gun) to 1 (clear of it). */
  slid(u) {
    return { p: this.out.clone().multiplyScalar(u), q: new Q4() };
  }

  /**
   * Left hand while it changes the magazine, by the times in `T`: to the magazine, out, away
   * behind the hip, back with a fresh one, in. It stays there after that.
   */
  swapping(t, T) {
    const { support, magazine } = this.grips;
    if (t < T.toMag[0]) return this.on(support);
    if (t < T.pull[0]) return between(this.on(support), this.on(magazine), ramp(t, T.toMag), this.across(-20, 60));
    if (t < T.stow[0]) return this.on(magazine, this.slid(ramp(t, T.pull, speedUp)));
    if (t >= T.push[0]) return this.on(magazine, this.slid(1 - ramp(t, T.push, speedUp)));
    const [pocket, out] = [this.pocket(), this.on(magazine, this.slid(1))];
    const round = v(110, 0, 10).applyQuaternion(this.sk.turn('hips')); // past the side of the body
    return t < T.fetch[0] ? between(out, pocket, ramp(t, T.stow, carryOn), round) : between(pocket, out, ramp(t, T.fetch), round);
  }

  /** Left hand behind the hip, where the magazines are kept: fingers down, palm to the rear. */
  pocket() {
    const { sk } = this;
    const hips = sk.turn('hips');
    const f = v(-0.45, -0.9, 0).normalize().applyQuaternion(hips);
    const palm = v(0, 0, -1).applyQuaternion(hips);
    return { p: sk.carried('hips', [0.36, 3.1, -0.4]), q: facing('L', f, palm), pole: [0.1, -0.2, 1], share: [0.2, 0.6] };
  }

  /** The magazine goes with the left hand while that has it. */
  moveMagazine(t, T, left) {
    const loose = t >= T.pull[0] && t < T.push[1];
    put(this.magazine, loose ? mul(inverse(this.gun), mul(left, this.inHand)) : { p: v(0, 0, 0), q: new Q4() });
  }

  /** Everything back in place, as if nothing had happened. */
  stop() {
    this.clip = null;
    this.firing = this.queued = this.active = false;
    this.finger = 0;
    this.since = 9;
    this.last = null;
    this.nod = 0;
    for (const s of this.springs) s.x = s.v = 0;
    this.sweep(() => true, () => true);
    this.rolls = null;
    this.pose();
  }

  dispose() {
    this.stop();
    this.figure.geometry.dispose();
    this.figure.skeleton.dispose();
  }
}

/** Move a piece of the gun to a place and a turn. */
export function put(piece, { p, q }) {
  piece.position.copy(p);
  piece.quaternion.copy(q);
}

/** Ways to hold the gun, each with how much of it: `[RAISED, 0.4], [LEVEL, 0.6]`. */
export const holding = (...ways) =>
  Object.fromEntries(['up', 'cant', 'out', 'x', 'y'].map((key) => [key, ways.reduce((sum, [way, u]) => sum + way[key] * u, 0)]));
