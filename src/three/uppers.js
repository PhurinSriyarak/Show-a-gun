// Upper receivers: forged flat-top, slick side and billet. Display shapes only:
// the body is solid. Behind the dust cover is a shallow pocket with a plain steel
// cylinder in it, so there is something to see when the cover drops open.
// Three pieces can move: 'cover', 'bolt' and 'handle' (see action.js).
// x runs to the rear from the front face, y up from the bore, z to the shooter's
// left; the ejection port is on the right (-z).
import * as THREE from 'three';
import { SMOOTH, area, common, inset, plate, stroke } from './relief.js';

const { PI } = Math;

const DECK = -14.5; // underside, where it sits on the lower
const WALL = 12.7; // half width of the side walls, flush with the lower
const SHOULDER = 20.8; // where the walls start to turn in
const BASE = 27.6; // top of the body, under the rail teeth
const TOP = 9.8; // half width there
const FRONT = 3.4;
const REAR = 199.6;

const rect = (x0, x1, y0, y1, r = 0) => [[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]];
const smooth = (...points) => points.map(([x, y]) => [x, y, SMOOTH]);

/** A half width from a plain function of (x, y); its slopes are worked out numerically. */
const shaped = (f) => (x, y, g) => {
  g[0] = (f(x + 0.05, y) - f(x - 0.05, y)) * 10;
  g[1] = (f(x, y + 0.05) - f(x, y - 0.05)) * 10;
  return f(x, y);
};

/** Walls straight up, then rolled in to the rail: round on a forging, a flat bevel on a billet. */
const section = (bevel) => (x, y) => {
  if (y <= SHOULDER) return WALL;
  const t = Math.min(1, (y - SHOULDER) / (BASE - SHOULDER));
  return bevel ? WALL - (WALL - TOP) * t ** 1.15 : TOP + (WALL - TOP) * Math.sqrt(Math.max(0, 1 - t * t));
};
const shoulderLines = [[(x, y) => y, SHOULDER + 0.2, SHOULDER + 0.8, SHOULDER + 1.7, SHOULDER + 2.8, SHOULDER + 4, SHOULDER + 5.1, SHOULDER + 6]];

// the rear corner follows the front of the lower's buffer tower
const tower = smooth([173.6, DECK], [178.5, -12.1], [182.8, -8.9], [186.5, -4.8], [189, -0.5], [190.5, 4.3], [191.1, 9]);
const outline = [
  [FRONT, DECK, 0.8], [FRONT, BASE, 1.2], [REAR, BASE, 1.2], [REAR, 18.9, 1.4], [191.1, 18.9, 1.2], ...[...tower].reverse(), [173.4, DECK, 1],
];

/* ---------- right side: port and dust cover ---------- */

const COVER = { x0: 18.2, x1: 103.6, y0: -2.6, y1: 16 };
const PORT = { x0: 25, x1: 97, y0: -0.6, y1: 14 };
/** Middle of the cover's hinge rod: [y, z]. */
export const HINGE = [-5.4, -(WALL + 1.5)];

/** Smooth cylinder seen through the port. Its rear end stays out of sight inside the body. */
function bolt(k) {
  k.turn([[25.6, 0], [25.6, 7.4], [26.4, 8.6], [33, 8.6], [33.4, 7], [36.6, 7], [37, 11], [37.8, 11.6], [134, 11.6], [134, 0]], { slot: 'bolt', seg: 56 });
  // shallow notches down the side and one long groove ahead of them
  for (let i = 0; i < 9; i++) k.box(68 + i * 3.4, 69.4 + i * 3.4, 1, 8, -11.75, -8.6, 'dark', 0.2);
  k.box(41, 63, 3.4, 4.2, -11.6, -7.6, 'dark', 0.1);
}

/** Dust cover, drawn shut: two pressed panels and the latch in the middle. */
function dustCover(k) {
  const { x0, x1, y0, y1 } = COVER;
  const z = -(WALL + 0.75);
  const panel = (a, b) => ({ on: area(rect(a, b, 0, 13, 1.6)), by: -0.32, wall: 0.4, climb: 'round' });
  const g = plate({
    edge: rect(x0, x1, y0, y1, 1.6), round: 0.45,
    left: [{ to: 0.62 }],
    right: [{ to: 0.62 }, panel(19.8, 50.4), panel(69.8, 100.4)],
  });
  g.translate(0, 0, z);
  k.add(g, 'steel');
  // latch: raised pad with a lip, a dark slot under the lip
  k.box(51.2, 68.2, 3.6, 13.2, z - 1.4, z, 'steel', 0.6);
  k.box(53.4, 66, 6.2, 12, z - 2.4, z - 1, 'steel', 0.5);
  k.box(53.8, 65.6, 4.4, 6, z - 1.62, z - 1.5, 'dark', 0.1);
}

/** Hinge rod of the cover, its spring and the lugs it runs through. */
function hinge(k) {
  k.tube(11.6, 108.4, 1.1, { y: HINGE[0], z: HINGE[1], slot: 'steel', seg: 12 });
  for (let x = 50; x < 70; x += 1.6) k.tube(x, x + 0.9, 1.65, { y: HINGE[0], z: HINGE[1], slot: 'steel', seg: 10 });
  for (const [a, b] of [[11.2, 18], [103.8, 108.8]]) k.box(a, b, -8.6, -2.2, -(WALL + 2.6), -WALL + 1, 'body', 1.2);
}

/** Port edge showing round the cover, the pocket behind it, and the lip below. */
const portSteps = [
  { on: area(rect(COVER.x0 - 1.6, COVER.x1 + 1.6, COVER.y0 - 1.4, COVER.y1 + 1.4, 2.4)), by: -0.5, wall: 0.5, climb: 'round' },
  { on: area(rect(PORT.x0, PORT.x1, PORT.y0, PORT.y1, 2)), to: 2.6, wall: 0.6, climb: 'flat' },
  { on: area(rect(-10, 172, -60, -8.4, 0)), by: 0.45, wall: 0.7, climb: 'round' },
];

/** Brass deflector: a wedge behind the port, square to it, sloping back into the wall. */
function deflector(angular) {
  const front = 104.2;
  const rear = (y) => 112 + Math.max(0, y) * 0.62; // the slope's foot, further back toward the top
  const rise = 6.6;
  const f = (x, y) => {
    const span = rear(y) - front;
    const t = Math.min(1, Math.max(0, (rear(y) - x) / span));
    return WALL + rise * (angular ? t : Math.sin((t * PI) / 2));
  };
  return {
    on: area([[front, -0.6, 1], [front, 23.6, 1.6], [rear(23.6), 23.6, 2], [rear(-0.6), -0.6, 1.4]]),
    to: shaped(f), wall: 0.5, climb: 'round',
  };
}

/** Forward assist: round housing growing out of the wall, knurled plunger at its end. */
function forwardAssist(k, { y = 5.4 } = {}) {
  // angled out toward the back, so the plunger clears the lower's buffer tower
  const swing = (20 * PI) / 180;
  const end = new THREE.Vector3(REAR + 0.4, y, -WALL - 11.6);
  k.moved(new THREE.Matrix4().makeRotationY(swing).setPosition(end), (q) => {
    // round-nosed cylinder; its front runs into the wall
    const r = 9.4;
    const nose = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8) * (PI / 2);
      return [-49 - r * Math.cos(a), r * Math.sin(a)];
    });
    const body = [...nose, [-0.8, r], [0, r - 0.6], [0, 0]];
    q.turn(body, { slot: 'body', seg: 40 });
    q.turn([[0.2, 0], [0.2, 7.2], [0.8, 7.7], [15.2, 7.7], [16, 7.1], [16, 0]], { slot: 'steel' });
    q.knurl(2.4, 14.4, 7.6, 26, { slot: 'steel', size: 1.1 });
    q.tube(-0.4, 1, 7.9, { slot: 'dark', seg: 24 });
  });
}

/* ---------- shared pieces ---------- */

function threadedNose(k) {
  const pairs = [[-9.6, 0], [-9.6, 14]];
  for (let x = -9; x < FRONT - 1; x += 1.41) pairs.push([x, 15.6], [x + 0.7, 14.8]);
  pairs.push([FRONT, 14.8], [FRONT, 0]);
  k.turn(pairs, { slot: 'body', seg: 48 });
}

/** Front pivot and rear takedown lugs, lined up with the lower's pins. */
function lugs(k) {
  for (const x of [15.4, 175.9]) {
    k.side([[x - 6.4, DECK + 0.6, 1], [x + 6.4, DECK + 0.6, 1], [x + 6.4, -27, 6.2], [x - 6.4, -27, 6.2]], 12.4, {
      bevel: 1, holes: [Array.from({ length: 16 }, (_, i) => [x + 2.5 * Math.cos((i / 16) * 2 * PI), -20.5 + 2.5 * Math.sin((i / 16) * 2 * PI)])],
    });
  }
}

/** T-handle at the back with its latch on the left, on a bar that lies hidden in the body. */
function chargingHandle(k) {
  k.box(118, 190, 17.4, 23, -6.4, 6.4, 'steel', 0.8);
  k.box(186, 208, 16.5, 23, -8, 8, 'steel');
  k.loft([[204, 20, 90, 3.5, 3.5, 25, 5], [209, 20, 90, 3.5, 3.5, 24, 5]], { slot: 'steel', steps: 2 });
  k.side([[186, 16, 2], [186, 23.5, 2], [209, 24, 3], [212, 16, 3]], 8, { z: 24, slot: 'steel', bevel: 1.6 });
  for (let i = 0; i < 5; i++) k.box(191 + i * 3.2, 192.6 + i * 3.2, 17, 23, 27.4, 28.8, 'steel', 0.4);
}

function body(k, { right, left, bevel = false }) {
  const base = { to: shaped(section(bevel)) };
  k.add(plate({ edge: outline, round: bevel ? 0.7 : 1.4, lines: shoulderLines, right: [base, ...right], left: [base, ...left] }));
  k.rail(FRONT - 1.4, REAR + 0.4, 33);
  threadedNose(k);
  lugs(k);
  k.box(PORT.x0 + 0.2, PORT.x1 - 0.2, PORT.y0 + 0.2, PORT.y1 - 0.2, -3.2, -2, 'dark', 0.1);
  hinge(k);
  k.node('handle', chargingHandle);
  k.node('bolt', bolt);
  k.node('cover', dustCover);
}

/* ---------- the three uppers ---------- */

/** Low swell on the wall under the forward assist housing, easing it into the side. */
const assistFillet = {
  on: area(Array.from({ length: 24 }, (_, i) => [168 + 28 * Math.cos((i / 24) * 2 * PI), 5.4 + 11.6 * Math.sin((i / 24) * 2 * PI), SMOOTH])),
  by: 1.3, wall: 7, climb: 'soft',
};

/** Forged flat-top: forward assist and a brass deflector. */
function flat(k) {
  body(k, { right: [...portSteps, deflector(false), assistFillet], left: [] });
  forwardAssist(k);
}

/** Slick side: no forward assist and no deflector, just the port. */
function slick(k) {
  body(k, { right: portSteps, left: [] });
}

/** Machined upper: flat bevels, a squared-off deflector and a ribbed pocket down the left side. */
function ribbed(k) {
  const pocket = area(rect(30, 166, -9.4, 16.4, 3.4));
  const floor = inset(pocket, 1.4, 60);
  const ribs = [];
  for (let i = 0; i < 9; i++) {
    const x = 44 + i * 14;
    ribs.push({ on: common([stroke([[x - 4.6, -12], [x + 4.6, 19]], 4.2), floor]), by: 1.3, wall: 0.5, climb: 'round' });
  }
  body(k, {
    bevel: true,
    right: [
      ...portSteps, deflector(true),
      { on: area(rect(5.6, 15.6, -10.4, 15, 2.4)), by: -1, wall: 0.6, climb: 'round' },
      { on: area(rect(110, 168, -12.2, -9.6, 1.2)), by: -0.9, wall: 0.5, climb: 'round' },
    ],
    left: [{ on: pocket, by: -1.3, wall: 0.7, climb: 'round' }, ...ribs],
  });
  forwardAssist(k);
}

export const uppers = { flat, slick, ribbed };
