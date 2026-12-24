// The bullpup sniper in the figure's hands: single shots, working the bolt after each one,
// and changing the magazine. What it shares with the other guns is in actor.js.
import { Actor, Grips, between, facing, fingersAt, holding, mix, put, ramp, speedUp, turned } from './actor';
import { BOLT } from './bullpup';
import { FINGERS, Surface, X, Y, Z, about, v } from './skeleton';

const CLEAR = 140; // how far down the magazine goes before the hand turns away: out of the well and past the right arm
const LIFT = 60; // how far the handle turns up before the bolt can slide, degrees
const DRAW = 74; // how far back the bolt slides
const TRIGGER = v(106, -40, 0); // the pin it turns on
const AFTER = 0.42; // seconds from a shot until the hand sets off for the bolt

// Working the bolt, in seconds from when the right hand sets off: to the ball, handle up,
// bolt back, bolt forward, handle down, and back to the grip.
const WORK = {
  toBall: [0, 0.34],
  lift: [0.38, 0.56],
  draw: [0.54, 0.74],
  push: [0.84, 1.03],
  shut: [1.03, 1.2],
  back: [1.26, 1.66],
  aim: [1.22, 1.7],
  end: 1.8,
};
// Changing the magazine, in seconds: the left hand takes it out, puts it away at the hip,
// brings a fresh one and goes back to the handguard. Then the right hand sets off for the bolt.
const SWAP = {
  raise: [0, 0.45],
  toMag: [0.08, 0.56],
  pull: [0.64, 0.92],
  stow: [0.92, 1.3],
  fetch: [1.42, 1.9],
  push: [1.94, 2.18],
  back: [2.32, 2.82],
  level: [2.32, 2.86],
  bolt: 2.74,
};
const WORK_KNOCKS = [
  [WORK.lift[0] + 0.05, (a) => a.roll.kick(-2.2)],
  [WORK.draw[1], (a) => { a.kick.kick(6); a.climb.kick(1.2); a.lean.kick(0.5); }],
  [WORK.push[1], (a) => { a.kick.kick(-5); a.climb.kick(-0.8); }],
  [WORK.shut[1], (a) => { a.roll.kick(2); a.climb.kick(-0.6); }],
];
const SWAP_KNOCKS = [
  [SWAP.pull[0] + 0.05, (a) => a.climb.kick(-0.8)],
  [SWAP.push[1], (a) => { a.climb.kick(2.4); a.kick.kick(-3); a.lean.kick(0.6); }],
];

/** Turns of the gun while it is worked on, in degrees, and how far it moves, in mm. */
const RAISED = { up: 16, cant: 24, out: -4, x: -60, y: -50 }; // held out, so the left arm has room behind the grip
const LOW = { up: 3, cant: -5, out: 0, x: -10, y: -36 }; // off the cheek, so the right hand can pass the face
/** Which way the right elbow points while the gun is raised: clear of the magazine. */
const ELBOW = [0.1, -0.9, -0.45];

// Middle of the ball seen from the right wrist: toward the fingertips, out of the palm,
// toward the thumb. (The first two run backwards along that hand's own axes.)
const IN_HAND = v(-94, -38, 11);

/** Every place the hands need besides the stance itself. */
function findGrips(sk, root) {
  const grips = new Grips(sk);

  /* left hand under the magazine, fingers up its right side */
  const magazine = new Surface(root, ['magazine']);
  const box = magazine.box();
  const f = v(-0.35, 0.1, -0.93).normalize();
  sk.reach('L', v((box.min.x + box.max.x) / 2, box.min.y, 6), facing('L', f, Y.clone().addScaledVector(f, -f.y)), [0.2, -0.04, 0.02], [0.3, -0.5, 0.9], [0.28, 0.66]);
  sk.close('L', Object.fromEntries(FINGERS.map((n) => [n, { from: [20, 20, 10] }])), magazine);
  sk.thumb('L', [[0.5, 0.2, 0.85], [0.6, 0.5, 0.6], [0.6, 0.7, 0.3]]);
  grips.magazine = grips.take('L');

  /* right hand on the ball: palm up while the handle is down, palm down once it is up and back */
  const holdBall = (dir, palm, pole) => {
    const q = facing('R', v(...dir).normalize(), v(...palm));
    return { p: v(...BOLT.ball).sub(IN_HAND.clone().applyQuaternion(q)), q, pole, share: [0.1, 0.6] };
  };
  const shut = holdBall([-0.85, 0.35, 0.39], [0.5, 0.74, 0.44], [0.1, -0.8, -0.6]);
  const drawn = holdBall([-0.62, 0.5, 0.6], [-0.04, -0.78, 0.62], [0.3, -0.7, -0.6]);
  sk.reach('R', shut.p, shut.q, [0, 0, 0], shut.pole, shut.share);
  // two fingers hook around it, one on either side of the handle; the other two just close
  const hook = { from: [20, 20, 10], alone: true };
  sk.close('R', { index: { ...hook, spread: 6 }, middle: { ...hook, spread: -4 } }, new Surface(root, ['bolt']));
  grips.curl('R', { ring: [56, 62, 36], pinky: [60, 66, 36] });
  sk.thumb('R', [[0.85, 0.5, 0.15], [0.88, 0.46, -0.05], [0.8, 0.5, -0.35]]);
  grips.ball = { shut, drawn, fingers: grips.take('R').fingers };

  grips.findTrigger(root, -57, 4);
  return grips;
}

export class Sniper extends Actor {
  constructor(figure, held, root) {
    super(figure, held, root, { grips: findGrips(held.skeleton.clone(), held.root), out: v(0, -CLEAR, 0), heft: 1.6 });
    this.bolt = this.part('bolt');
    this.pose();
  }

  /** One shot, and then the bolt by itself. A press near the end of a move is kept until that is over. */
  fire(on) {
    if (on && (!this.busy || this.clip > this.end - 0.4)) this.queued = this.active = true;
  }

  cycle() {
    this.start(0);
  }

  reload() {
    this.start(SWAP.bolt, true);
  }

  /** Every move ends with working the bolt, `from` seconds after it began; `swaps` if it changes the magazine first. */
  start(from, swaps = false) {
    if (this.busy) return;
    const knocks = [...(swaps ? SWAP_KNOCKS : []), ...WORK_KNOCKS.map(([at, knock]) => [from + at, knock])];
    Object.assign(this, { from, swaps, knocks, end: from + WORK.end, clip: 0, queued: false, active: true });
  }

  get pressing() {
    return this.since < 0.26 || (this.queued && !this.busy);
  }

  shoot() {
    this.kick.kick(26);
    this.climb.kick(6);
    this.wag.kick((Math.random() - 0.5) * 1.6);
    this.lean.kick(2.4);
    this.launch();
    this.start(AFTER);
  }

  /** Seconds into the magazine change and into working the bolt; below 0 before it starts. */
  get clocks() {
    return [this.busy && this.swaps ? this.clip : -1, this.busy ? this.clip - this.from : -1];
  }

  /** How far the gun is raised for the magazine, 0 to 1. */
  get raised() {
    const [m] = this.clocks;
    return ramp(m, SWAP.raise) - ramp(m, SWAP.level);
  }

  stance() {
    const [m, b] = this.clocks;
    const up = this.raised;
    const low = (this.swaps ? ramp(m, SWAP.level) : ramp(b, WORK.toBall)) - ramp(b, WORK.aim); // gun lowered at the bolt
    return {
      turn: 10 * up,
      back: 2 * up + 3 * low,
      nod: 12 * up + 14 * low,
      tilt: 11 * up + 14 * low,
      behind: ramp(m, SWAP.toMag) - ramp(m, SWAP.back),
      gun: holding([RAISED, up], [LOW, low]),
    };
  }

  /** How far the handle is up and the bolt is back, both 0 to 1. */
  opened(b) {
    return [ramp(b, WORK.lift) - ramp(b, WORK.shut), ramp(b, WORK.draw, speedUp) - ramp(b, WORK.push, speedUp)];
  }

  /** Where the bolt is on the gun. */
  boltAt(b) {
    const [lift, draw] = this.opened(b);
    const { p, q } = turned(about(X, LIFT * lift), v(0, BOLT.axis, 0));
    return { p: p.setX(DRAW * draw), q };
  }

  hands() {
    const [m, b] = this.clocks;
    return { left: this.leftHand(m), right: this.rightHand(b) };
  }

  leftHand(m) {
    const { support, magazine, open } = this.grips;
    if (m < 0) return this.on(support);
    const place = m < SWAP.back[0] ? this.swapping(m, SWAP) : between(this.on(magazine), this.on(support), ramp(m, SWAP.back), this.across(-20, 60));
    const fingers = fingersAt(m, [
      [SWAP.toMag[0], support.fingers], [SWAP.toMag[0] + 0.16, open.L], [SWAP.toMag[1] - 0.08, open.L], [SWAP.pull[0] - 0.02, magazine.fingers],
      [SWAP.push[1] + 0.06, magazine.fingers], [SWAP.back[0] + 0.12, open.L], [SWAP.back[1] - 0.1, open.L], [SWAP.back[1] + 0.08, support.fingers],
    ]);
    return { ...place, fingers };
  }

  rightHand(b) {
    const { right, ball, open } = this.grips;
    const grip = this.onGrip();
    grip.pole = mix(grip.pole, ELBOW, this.raised);
    if (b < 0) return grip;
    // the ball turns in the hand, so the wrist need not follow the handle all the way
    const [lift, draw] = this.opened(b);
    const hand = between(ball.shut, ball.drawn, 0.6 * lift + 0.4 * draw);
    const { p, q } = this.boltAt(b);
    const middle = v(...BOLT.ball).applyQuaternion(q).add(p);
    const onBall = this.on({ ...hand, p: middle.sub(IN_HAND.clone().applyQuaternion(hand.q)) });
    const away = this.across(-10, -40);
    const place = b < WORK.lift[0] ? between(grip, onBall, ramp(b, WORK.toBall), away)
      : b < WORK.back[0] ? onBall
      : between(onBall, grip, ramp(b, WORK.back), away);
    const fingers = fingersAt(b, [
      [0, grip.fingers], [0.12, open.R], [WORK.toBall[1] - 0.12, open.R], [WORK.lift[0] - 0.01, ball.fingers],
      [WORK.shut[1] + 0.02, ball.fingers], [WORK.back[0] + 0.12, open.R], [WORK.back[1] - 0.12, open.R], [WORK.back[1] + 0.06, right.fingers],
    ]);
    return { ...place, fingers };
  }

  pieces({ left }) {
    const [m, b] = this.clocks;
    put(this.bolt, this.boltAt(b));
    put(this.trigger, turned(about(Z, 9 * this.squeeze), TRIGGER));
    this.moveMagazine(m, SWAP, left);
  }
}
