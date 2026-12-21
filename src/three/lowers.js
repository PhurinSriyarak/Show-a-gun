// Lower receivers and triggers. Display shapes only: the bodies are solid, with
// the outside drawn after product photos and nothing modelled inside.
import * as THREE from 'three';
import { SMOOTH, area, blend, common, disc, flatten, inset, pillow, plate, stroke } from './relief.js';

const { PI } = Math;

/* ---------- side outlines, x to the rear, y up from the bore ---------- */

/** Points joined by one smooth line. */
const curve = (...points) => points.map(([x, y]) => [x, y, SMOOTH]);

const DECK = -14.5;
const TAIL = 204.2; // rear face of the buffer tower
const FLAT = 11.3; // half width of the receiver behind the magazine well
const RING = 18.8; // radius of the buffer tower

const towerFront = curve([174, DECK], [178.9, -12.1], [183.2, -8.9], [186.9, -4.8], [189.4, -0.5], [190.9, 4.3], [191.5, 9]);
const towerTop = [[191.5, 18.6, 1.2], [TAIL, 18.6, 1.2]];
const belly = curve([197.5, -33.2], [190.7, -36], [185.8, -40.8], [183.2, -45.6]);
/** Deck, tower and underside: the same on every body. */
const back = [...towerFront, ...towerTop, [TAIL, -32.9, 1.5], ...belly, [182.4, -47.4, 0.6]];
const frontLug = [[9.8, -25.8, 5.4], [9.8, -14.9, 5.4], [17, -14.9, 2]];

/* ---------- shared steps ---------- */

const rect = (x0, x1, y0, y1, r = 0) => area([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);

/** Rounds off one stretch of the outline more than the rest. */
const soften = (path, r, by = r) => ({ on: stroke(path, r * 2), by: -by, wall: r, climb: 'edge' });

/** Half width of the rear end: round where it holds the tube, flat below. */
const roundTower = (x, y, g) => {
  const up = Math.sqrt(Math.max(2, RING * RING - y * y));
  const k = Math.min(1, Math.max(0, 0.5 + (0.5 * (up - FLAT)) / 1.4));
  g[1] = (-y / up) * k;
  return FLAT + (up - FLAT) * k + 1.4 * k * (1 - k);
};
/** The same with its sides milled flat. */
const flatTower = (x, y, g) => {
  const h = roundTower(x, y, g);
  if (h < 17.2) return h;
  g[1] = 0;
  return 17.2;
};
const towerLines = [[(x, y) => y, -17.6, -16.6, -15.6, -14.3, -13, -11.5, -9.8, -8, -3, 3, 8, 12, 15, 17, 18]];

/** Tower, seat of the rear pin, and an underside rounded off by r. */
const rearEnd = (r, by, to = roundTower) => [
  { on: rect(168, 240, -60, 60), to, wall: 11 },
  { on: disc(175.9, -20.5, 5.7), by: -0.6, wall: 0.5, climb: 'flat' },
  soften([[202, -33.4], ...belly], r, by),
];

// left side: the slot for the release bar and the gap for the bolt catch
const barSlot = rect(59.6, 99.8, -38.9, -29.8, 4.4);
const catchGap = rect(91, 100.2, -27.6, 10, 1.4);

/**
 * Dark patches where the real part is open: well, pocket and tube are only
 * painted on. `mouth` runs along the lower edge of the well.
 */
function openings(k, mouth) {
  for (const [x0, x1, z] of [[25, 84, 9.6], [104, 170, 8]]) k.box(x0, x1, DECK - 1, DECK + 0.06, -z, z, 'dark', 0.1);
  k.tube(TAIL - 1, TAIL + 0.06, 14.6, { slot: 'dark' });
  const line = flatten(mouth).filter(([x]) => x > 23 && x < 87);
  k.side([...line.map(([x, y]) => [x, y - 0.1]), ...line.reverse().map(([x, y]) => [x, y + 1])], 22.6, { slot: 'dark', bevel: 0 });
}

/** Evenly spaced points on a straight line. */
const between = (a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);

/** Stub the grip slides over; hidden once a grip is on. */
const gripStub = (k) => k.side([[144, -46], [177.4, -46], [177.4, -55.4, 1], [150.4, -70.6, 1.4], [144, -70.6]], 11.6, { bevel: 0.6 });

/* ---------- controls ---------- */

/** Plain little block, for serrations too small to need round edges. */
const rib = (k, x0, x1, y0, y1, z0, z1, slot = 'steel') => {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  k.add(g, slot);
};

/** Turned piece lying across the gun: pairs of [distance from the middle, radius]. */
const across = (k, x, y, side, pairs, opts) =>
  k.moved(new THREE.Matrix4().makeRotationY((-side * PI) / 2).setPosition(x, y, 0), (q) => q.turn(pairs, { seg: 28, ...opts }));

const domed = (z, r, rise = 1.4) => [
  [z - 4, 0], [z - 4, r], [z, r], [z + rise * 0.55, r * 0.9], [z + rise * 0.85, r * 0.66], [z + rise, r * 0.34], [z + rise * 1.04, 0],
];

/** Front and rear push pins: domed heads on the right, grooved ends on the left. */
function pushPins(k, front, rear) {
  for (const [x, z] of [[15.4, front], [175.9, rear]]) {
    across(k, x, -20.5, -1, domed(z, 4.9), { slot: 'steel' });
    across(k, x, -20.5, 1, domed(z, 3.3, 0.8), { slot: 'steel' });
    rib(k, x - 2.2, x + 2.2, -20.9, -20.1, z + 0.5, z + 0.95, 'dark');
  }
}

/** Two cross pins over the trigger; `screws` gives them a round head with a socket. */
function crossPins(k, z, screws) {
  for (const [x, y] of [[106.4, -30], [127.4, -37.8]]) for (const side of [1, -1]) {
    if (!screws) across(k, x, y, side, domed(z, 1.9, 0.5), { slot: 'steel', seg: 16 });
    else {
      across(k, x, y, side, domed(z, 3, 0.9), { slot: 'steel', seg: 24 });
      k.pin(x, y, 1.3, side * (z + 0.6), side * (z + 1.05), 'dark');
    }
  }
}

/** Selector: lever on the left pointing at "safe", slotted end (or a second lever) on the right. */
function selector(k, z, both) {
  const [x, y] = [155.8, -32.2];
  for (const side of [1, -1]) {
    if (side < 0 && !both) {
      across(k, x, y, -1, [[z - 2, 0], [z - 2, 4.6], [z + 0.4, 4.6], [z + 0.7, 4.2], [z + 0.7, 0]], { slot: 'steel' });
      rib(k, x - 4.4, x - 0.4, y - 0.4, y + 0.4, -z - 0.75, -z - 0.5, 'dark');
      continue;
    }
    across(k, x, y, side, [[z - 2, 0], [z - 2, 5], [z + 3.4, 5], [z + 4, 4.4], [z + 4, 0]], { slot: 'steel' });
    k.side([[x + 4.8, y - 4, 3], [x + 4.8, y + 4, 3], [x - 2, y + 5, 4], [x - 17, y + 3.4, 2.4], [x - 18.6, y - 1, 2.4], [x - 16, y - 2.8, 2], [x - 2, y - 5, 4]], 3.6, { z: side * (z + 2.6), slot: 'steel', bevel: 0.9 });
    for (let i = 0; i < 5; i++) rib(k, x - 16.4 + i * 2, x - 15.5 + i * 2, y - 2.2, y + 2.8, side * (z + 4.3) - 0.4, side * (z + 4.3) + 0.4);
  }
}

/** Magazine release: ribbed oval button on the right. */
function releaseButton(k, z, { x = 93.6, y = -34.7 } = {}) {
  for (let i = 0; i < 5; i++) {
    const [w, h] = [3.9 - i * 0.62, 6.5 - i * 0.86];
    k.side([[x - w, y - h, w], [x - w, y + h, w], [x + w, y + h, w], [x + w, y - h, w]], 3, { z: -(z + i * 0.32 - 1), slot: 'steel', bevel: 0.22 });
  }
  k.pin(x, y, 1.5, -(z + 2), -(z + 2.4), 'bolt');
}

/** Left side of the release: the bar that lies in its slot. */
function releaseBar(k, z, { x0 = 62.5, x1 = 97.6, y = -34.3 } = {}) {
  k.side([[x0, y - 3, 2.6], [x0, y + 3, 2.6], [x1, y + 3.2, 3], [x1, y - 3.2, 3]], 3, { z: z - 1.5, slot: 'steel', bevel: 0.5 });
  k.pin(93.6, y, 2.2, z - 1, z + 0.25, 'dark');
  k.pin(93.6, y, 1.8, z - 1, z + 0.3, 'bolt');
}

/** Bolt catch: ribbed paddle beside the upper, with a short tail below its pin. */
function boltCatch(k, z) {
  k.side([[92.4, -16, 1], [92.4, -1.6, 4], [100.6, -1.6, 4], [100.6, -16, 1]], 3.2, { z: z + 2.2, slot: 'steel', bevel: 0.9 });
  for (let i = 0; i < 6; i++) rib(k, 93.4, 99.6, -13.6 + i * 1.9, -12.7 + i * 1.9, z + 3.4, z + 4.3);
  k.side([[93.6, -13, 1], [93.2, -27.6, 2.6], [99.8, -27.6, 2.6], [99.4, -13, 1]], 2.6, { z: z + 0.6, slot: 'steel', bevel: 0.8 });
  for (let i = 0; i < 3; i++) rib(k, 94.2, 98.8, -26.4 + i * 1.8, -25.5 + i * 1.8, z + 1.6, z + 2.3);
}

/** Thin strip closing the trigger guard, pinned between two ears. */
function guardStrip(k) {
  k.side([[95.4, -75.4, 0.8], [95.4, -77.4, 0.8], [134.6, -77.4, 0.8], [134.6, -75.4, 0.8]], 10.6, { bevel: 0.5 });
  for (const x of [92, 138.2]) for (const side of [1, -1]) k.pin(x, -75.4, 1.6, side * 5, side * 6.7, 'bolt');
}

/* ---------- markings ---------- */

const LETTERS = {
  A: [[[0, 0], [0.3, 1], [0.6, 0]], [[0.11, 0.36], [0.49, 0.36]]],
  E: [[[0.56, 0], [0, 0], [0, 1], [0.56, 1]], [[0, 0.52], [0.46, 0.52]]],
  F: [[[0, 0], [0, 1], [0.56, 1]], [[0, 0.5], [0.46, 0.5]]],
  I: [[[0.1, 0], [0.1, 1]]],
  R: [[[0, 0], [0, 1], [0.42, 1], [0.56, 0.86], [0.56, 0.64], [0.42, 0.5], [0, 0.5]], [[0.3, 0.5], [0.58, 0]]],
  S: [[[0, 0.12], [0.14, 0], [0.44, 0], [0.57, 0.14], [0.57, 0.36], [0.44, 0.5], [0.14, 0.5], [0, 0.64], [0, 0.86], [0.14, 1], [0.44, 1], [0.57, 0.88]]],
};
const BULLET = [[[0, 0], [0.9, 0], [1.9, 0.5], [0.9, 1], [0, 1], [0, 0]]];

/** Engraved lines, drawn as dark strips lying on the surface and starting from (x, y). */
function engrave(k, strokes, x, y, size, z, side, width = 0.5) {
  // seen from the right the gun is mirrored, so writing runs the other way
  const pos = [];
  for (const line of strokes) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]].map(([u, v]) => [x + side * u * size, y + v * size]);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [dx, dy] = [((b[0] - a[0]) / l) * (width / 2), ((b[1] - a[1]) / l) * (width / 2)];
      const c = [[a[0] - dx - dy, a[1] - dy + dx], [a[0] - dx + dy, a[1] - dy - dx], [b[0] + dx + dy, b[1] + dy - dx], [b[0] + dx - dy, b[1] + dy + dx]];
      for (const j of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) pos.push(...c[j], side * (z + 0.1));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  k.add(g, 'dark');
}

function write(k, text, x, y, size, z, side, width) {
  let at = x;
  for (const letter of text) {
    engrave(k, LETTERS[letter], at, y, size, z, side, width);
    at += side * size * (letter === 'I' ? 0.46 : 0.84);
  }
}

/** "Fire" above the selector and "safe" ahead of it, as words or as little pictures. */
function selectorMarks(k, { z, words, both }) {
  for (const side of [1, -1]) {
    // below the lever where there is one
    const low = side > 0 || both;
    const start = (x, w) => x - (side * w) / 2;
    if (words) {
      write(k, 'FIRE', start(156.2, 9.2), -24.8, 3, z, side);
      write(k, 'SAFE', start(144.6, 9.6), low ? -43.4 : -36.4, 3, z, side);
      continue;
    }
    for (const [x, y, off] of [[156.2, -23.4, false], [142.6, low ? -42.8 : -37.4, true]]) {
      engrave(k, [[[0, 0], [2.5, 0], [2.5, 1.25], [0, 1.25], [0, 0]]], start(x, 9.6), y - 0.45, 3.84, z, side, 0.4);
      engrave(k, BULLET, start(x, 6.6), y + 0.2, 3.5, z, side, 0.4);
      if (off) engrave(k, [[[0.1, -0.1], [1.2, 1.1]], [[0.1, 1.1], [1.2, -0.1]]], start(x, 6.6), y + 0.2, 3.5, z, side, 0.4);
    }
  }
}

/** Everything fixed to a body. `mouth` is the lower edge of its well. */
function fittings(k, { mouth, screws, words, both, bar, flat = FLAT }) {
  openings(k, mouth);
  gripStub(k);
  pushPins(k, 11.6, FLAT - 0.4);
  crossPins(k, FLAT, screws);
  selector(k, FLAT, both);
  selectorMarks(k, { z: flat, words, both });
  releaseButton(k, 13.2);
  if (bar) releaseBar(k, 13, bar);
  boltCatch(k, 13);
}

/* ---------- bodies ---------- */

/** Forged body: rounded ridges, a pocket round the release and a flared mouth. */
function forged(k) {
  const edge = [
    [22, DECK, 1], ...back,
    // rear ear of the guard, trigger opening, front ear
    [146.1, -47.4, 6], [146.1, -79.5, 0.8], [132.6, -79.5, 3.6], [132.8, -74.6, 3],
    ...curve([138.2, -70], [141.4, -62.8], [140.2, -56.4], [135.9, -50.8], [128, -47.4], [102.4, -47.4], [95.9, -50.8], [91.6, -56.4], [90.4, -62.8], [91.8, -68.6]),
    [96.6, -74.4, 3], [96.6, -79.6, 3.4], [88.4, -79.4, 2],
    // mouth of the well and its front strap
    [20, -67.2, 2], [20, -62.2, 2.5], [21.8, -60.2, 3], ...curve([21.8, -38], [21.6, -33.4], [20, -29.6], [16, -26.4]), ...frontLug,
  ];
  const bolster = area([[100.8, -15.8, 4], [100.8, -25.6, 4], [0, -25.6], [0, -15.8]]);
  const RIDGE = { to: 15.4, wall: 3.4 };
  const finish = [
    { on: rect(0, 18.8, -40, 0), to: 11.6, wall: 0.5, climb: 'flat' },
    // flared mouth, rounded front strap and lower edge
    { on: area([[110, -73.1], [110, -110], [-10, -110], [-10, -52.3]]), to: 16.4, wall: 5.4 },
    soften([[21, -27], [21, -61]], 5.4, 3.4),
    soften([[110, -83.6], [10, -65.4]], 3.4, 2),
    // steps down to the receiver and to the ears of the guard
    { on: rect(101.6, 300, -60, 60), to: FLAT, wall: 0.7, climb: 'round' },
    { on: rect(88.3, 104, -99, -49.9, 1), to: 6.4, wall: 1, climb: 'round' },
    { on: rect(110, 160, -99, -48.9), to: 6.4, wall: 1.3 },
    ...rearEnd(3, 1.6),
    // raised line along the front of the tower, step round its back
    { on: common([inset(area(edge), 1.4, 4.8), area([[181, -17], [198, -17], [198, 15], [181, 15]])]), by: 0.5, wall: 0.9 },
    { on: rect(201.6, 300, -24, 60), by: -0.4, wall: 0.4, climb: 'flat' },
  ];
  k.add(plate({
    edge, round: 1.1, lines: towerLines,
    right: [
      { to: 12.8 },
      // bolster, upright ridge running out into a point, and the bar under the button
      { on: blend([bolster, pillow([[84.4, -18], [75, -18], [75, -47], [78, -60], [80, -60], [84.4, -50]], 2.4), rect(78, 120, -49.9, -43.3)], 3), ...RIDGE },
      { on: rect(85.2, 100.4, -43.7, -25.9, 2.4), to: 12.2, wall: 0.9, climb: 'round' },
      ...finish,
    ],
    left: [
      { to: 12.8 },
      { on: blend([bolster, area([[120, -10], [79.6, -10], [79.6, -44.6, 3], [120, -44.6]]), pillow([[92, -38], [80.4, -38], [80.4, -47], [83.8, -61], [85.8, -61], [92, -49]], 2.4)], 2.4), ...RIDGE },
      { on: barSlot, to: 11.6, wall: 0.9, climb: 'round' },
      { on: catchGap, to: 12.2, wall: 0.9, climb: 'round' },
      ...finish,
    ],
  }));
  fittings(k, { mouth: between([20, -67.2], [88.4, -79.4]), bar: {} });
  k.pin(41.7, -20.5, 0.9, -15.5, -15, 'dark');
  guardStrip(k);
}

/** Machined body: bevelled frame round a sunken panel, swept mouth and an angular guard. */
function billet(k) {
  const sweep = curve([80, -67.6], [63.6, -61.3], [48, -56.2], [35.9, -52.7], [24, -50.4]);
  const edge = [
    [20, DECK, 1], ...back,
    [147.3, -47.4, 5], [147.3, -77.2, 1.5], [116, -84.9, 4], [112.4, -84.6, 4], [92.4, -73.7, 3],
    ...sweep, [13.2, -48.6, 2.5], [13.2, -27.6, 2], ...frontLug,
  ];
  const opening = [[142.2, -47.4, 6], [143.8, -70.4, 10], [137.4, -75.6, 5], [118, -79.5, 4], [112.8, -78.8, 4], [96.6, -69.6, 5], [93, -64, 6], [93.6, -47.4, 8.5]];
  const finish = [
    // bevel along the top, scooped front corner, softer lower edge
    { on: rect(-20, 130, -17.6, 20), by: -2.4, wall: 3.2, climb: 'flat' },
    { on: area([[21.2, -30.8, 3], [21.2, -41.8, 3], [18.4, -46], [0, -46], [0, -27.2], [18.4, -27.2]]), to: 8.4, wall: 2.4 },
    { on: rect(0, 18.8, -27, 0, 1), to: 11.6, wall: 0.5, climb: 'flat' },
    soften([[96, -75.6], ...sweep, [10, -48]], 2.4, 1.3),
    // steps down to the receiver and to the guard
    { on: area([[109, 60], [109, -15], [103.8, -21, 5], [102, -27, 5], [102, -42, 4], [99.4, -47, 4], [94, -50], [94, -60], [300, -60], [300, 60]]), to: FLAT, wall: 1.8 },
    { on: area([[300, -48.9], [97, -48.9, 3], [92.4, -62, 4], [92.4, -99], [300, -99]]), to: 6.4, wall: 1.2, climb: 'round' },
    ...rearEnd(4, 2.2),
    { on: area([[199.2, 0.4, 1.8], [194.6, 0.8, 1.8], [190.6, -8], [185.8, -18.2, 1.8], [187.2, -20.6, 1.8], [199.2, -20.6, 1.8]]), by: -1.3, wall: 1.3 },
  ];
  const PANEL = { to: 12.2, wall: 2.8 };
  k.add(plate({
    edge, holes: [opening], round: 1.2, lines: towerLines,
    right: [
      { to: 14.8 },
      { on: area([[82.4, -24.4, 4], [23.6, -24.4, 4], [23.6, -46.4, 3], ...curve([35.9, -49.4], [47, -53], [63.6, -59.6], [80.3, -66.8]), [91, -70.6, 2], [93.2, -60, 4], [93.2, -50.4, 3], [84, -45.6, 4]]), ...PANEL },
      { on: area([[108, -24.6], [88.4, -24.6, 4], [86.8, -40.4, 5], [94.4, -48.2, 4], [108, -40]]), to: 12.2, wall: 2.2 },
      ...finish,
    ],
    left: [
      { to: 14.8 },
      { on: area([[56, -24.4, 4], [23.6, -24.4, 4], [23.6, -46.4, 3], ...curve([35.9, -49.4], [47, -53], [63.6, -59.6], [80.3, -66.8]), [91, -70.6, 2], [93.2, -60, 4], [93.2, -50.4, 3], [86, -44.4, 4], [60, -44.4, 5], [56, -38, 4]]), ...PANEL },
      { on: barSlot, to: 11.8, wall: 1.2, climb: 'round' },
      { on: catchGap, to: 12.2, wall: 1.2, climb: 'round' },
      ...finish,
    ],
  }));
  fittings(k, { mouth: [[92.4, -73.7], ...sweep, [13.2, -48.6]], screws: true, words: true, bar: {} });
  k.pin(43.3, -20.4, 1, -15, -14.7, 'dark');
}

/** Lightened body: windows through the well, shallow pockets and finger notches up front. */
function skeleton(k) {
  const edge = [
    [20, DECK, 1], ...back,
    [147, -47.4, 1], [147, -79.2, 1.2], [140.6, -79.2, 3], [126.4, -84.6, 4], [120.8, -85, 4], [90.8, -79],
    [16.4, -66, 1.5], [16.4, -60.6, 2], ...curve([20.6, -54.4], [21.4, -49], [19.4, -43], [21.4, -37], [20.6, -30.6], [16.6, -26.6]), ...frontLug,
  ];
  const opening = [[92.8, -47.4, 5], [93.2, -76.2, 4.5], [121, -81.4, 4], [126, -81, 4], [142.2, -75, 4], [142.2, -47.4, 5]];
  const windows = [
    [[28.4, -26.2, 2], [56.4, -26.2, 2], [58.4, -29.4, 2.4], [56.4, -32.4, 2], [32.4, -47, 2], [28.2, -46.2, 2]],
    [[55, -37.6, 3], [57.6, -39.4, 2.4], [57.4, -61.6, 3], [53.4, -63.4, 3], [27.8, -58.6, 2], [27, -55, 2], [30, -51.6, 2]],
    [[61.6, -38, 2.6], [74, -38, 2.6], [74, -65.8, 3], [61.6, -63.8, 3]],
  ];
  const POCKET = { by: -0.5, wall: 0.5, climb: 'flat' };
  const receiver = area([[101.4, 60], [101.4, -36, 5], [98.6, -41.6, 4], [91.6, -46.4, 4], [90.6, -52, 4], [90.6, -99], [300, -99], [300, 60]]);
  const finish = [
    // flat band round the mouth
    { on: area([[0, -57], [91.6, -71, 3], [91.6, -99], [0, -99]]), to: 15.2, wall: 1, climb: 'round' },
    // finger notches
    { on: area([[0, -31.2], [23.8, -31.2, 2.4], [25.8, -34, 2], [25.2, -39.6, 2], [22.2, -42, 2], [0, -42]]), ...POCKET },
    { on: area([[0, -46.2], [23.6, -46.2, 2.4], [25.4, -49.4, 2], [24.8, -54.8, 2], [22, -57.4, 2], [0, -57.4]]), ...POCKET },
    { on: rect(0, 18.8, -27, 0, 1), to: 11.6, wall: 0.5, climb: 'flat' },
    { on: receiver, to: FLAT, wall: 0.8, climb: 'round' },
    { on: area([[300, -48.4], [91, -48.4], [91, -99], [300, -99]]), to: 6.4, wall: 1, climb: 'round' },
    ...rearEnd(7, 4, flatTower),
    // long shallow pockets round the pins and the selector
    { on: area([
      [107.2, -17.2, 4], [165, -16.8, 4], [168.6, -20, 3], [166.4, -25, 3], [156, -25.6, 4], [149.4, -31, 5], [151, -37.6, 5], [159, -38.6, 5], [162.6, -33, 5], [165.4, -30.2, 3],
      [172.6, -30.4, 3], [174.6, -33.4, 3], [172, -43.6, 3], [131.6, -44.4, 3], [129.6, -40.6, 3], [131.2, -36.8, 3], [128, -33.8, 3], [124.6, -34.2, 3], [110.4, -28.8, 3], [107.6, -26, 3], [103.8, -25, 3], [103.8, -19, 3],
    ]), ...POCKET },
    { on: area([[104, -33.4, 3], [110.6, -32.4, 3], [123.8, -37.4, 3], [126, -41.4, 3], [123, -44.4, 3], [104, -44.4, 3]]), ...POCKET },
  ];
  const RAISED = { on: area([[60.4, 60], [60.4, -54, 6], [55, -66], [130, -80], [130, 60]]), by: 0.5, wall: 0.5, climb: 'flat' };
  k.add(plate({
    edge, holes: [opening, ...windows], round: 0.9, lines: [[(x, y) => y, -17.6, -16.2, -14.3, -11.5, -8.6, -6, 6, 8.6, 12, 15, 17, 18]],
    right: [
      { to: 13.2 },
      RAISED,
      { on: rect(22.4, 58.4, -23.6, -16.2, 3.6), ...POCKET },
      // guard round the release button
      { on: area([[110, -23.4], [86, -23.4, 4], [82.6, -27, 4], [82.6, -42, 5], [89, -48, 4], [110, -48]]), to: 15.2, wall: 1.2, climb: 'round' },
      { on: area([[110, -26.4], [88.6, -26.4, 3], [86.6, -29, 3], [86.6, -40.4, 4], [90.6, -44, 3], [110, -44]]), to: 12.2, wall: 1, climb: 'round' },
      { on: rect(78.6, 88.4, -67.6, -50, 3), ...POCKET },
      ...finish,
    ],
    left: [
      { to: 13.2 },
      RAISED,
      { on: rect(22.4, 58.4, -23.6, -16.2, 3.6), ...POCKET },
      { on: rect(62.4, 75.6, -27.4, -16.4, 2), ...POCKET },
      // contoured panel that carries the release bar
      { on: area([[79.2, -24, 3], [81.4, -21.6, 2], [84.2, -21.6, 2], [86.8, -23.8, 2], [99, -23.8, 3], [99, -39, 4], [89.4, -45, 4], [88, -49, 4], [88, -68, 3], [79, -66.8, 3]]), ...POCKET },
      { on: rect(60.6, 99.6, -38.4, -29.9, 4), to: 11.6, wall: 0.7, climb: 'round' },
      { on: catchGap, to: 12.2, wall: 0.8, climb: 'round' },
      ...finish,
    ],
  }));
  fittings(k, { mouth: between([16.4, -66], [90.8, -79]), bar: { x0: 63.4 }, flat: FLAT - 0.5 });
}

/** Body for 9mm stick magazines: short well with finger notches and a wide funnel. */
function pistol(k) {
  const notches = [0, 1, 2, 3].flatMap((i) => {
    const [x, y] = [20 + i * 0.75, -39.4 - i * 5.8];
    return [[25, y + 0.5, 0.6], [x, y, 1.4], [x, y - 4.4, 1.4], [25, y - 4.9, 0.6]];
  });
  const edge = [
    [20, DECK, 1], ...back,
    // round guard growing out of the well
    [147.2, -47.4, 2], ...curve([147.2, -62], [144.4, -73.6], [136, -81.8], [122, -85.6], [104, -85.8]), [88, -83.4, 2],
    [15.6, -78.6, 3], [16.2, -67.4, 3], [25, -62.4, 3], ...notches.reverse(), [24.4, -37.4, 5], [14.6, -31.2, 5], ...frontLug,
  ];
  const opening = [[90.6, -47.4, 7], ...curve([89.8, -62], [91.6, -71.2], [97.4, -78], [106, -80.4], [121, -80.4], [132.2, -77.2], [139.4, -69.8], [142, -60]), [141.8, -47.4, 6]];
  const finish = [
    { on: rect(0, 18.8, -60, 0, 1), to: 11.6, wall: 0.5, climb: 'flat' },
    // funnel
    { on: area([[-10, -66.4], [24, -62.8], [88.6, -65.8, 2], [88.6, -110], [-10, -110]]), to: 18, wall: 3.4, climb: 'round' },
    { on: rect(101.6, 300, -60, 60), to: FLAT, wall: 0.9, climb: 'round' },
    { on: area([[300, -48.9], [91, -48.9, 4], [88.2, -66], [88.2, -110], [300, -110]]), to: 6.6, wall: 1.4, climb: 'round' },
    ...rearEnd(4, 2.2),
  ];
  const frame = { on: area([[21, -16.6, 2], [81, -16.6, 2], [81, -30, 3], [78.6, -34, 3], [80, -64], [140, -67], [140, -130], [-40, -130], [-40, -66], [27, -62.6], [28, -40, 5]]), to: 16.4, wall: 1.2, climb: 'round' };
  const panel = { on: area([[34, -24, 3], [57, -22, 4], [63, -27.6, 4], [68, -55, 5], [62.4, -60.6, 4], [37, -59.6, 3]]), to: 13.6, wall: 1.2, climb: 'round' };
  k.add(plate({
    edge, holes: [opening], round: 1.2, lines: towerLines,
    right: [
      { to: 14 }, frame, panel,
      { on: area([[104, -23.4], [86.4, -23.4, 3], [83.6, -27, 3], [83.6, -42, 4], [88.4, -47.6, 4], [104, -47.6]]), to: 15.4, wall: 1.2, climb: 'round' },
      { on: rect(86.8, 100.4, -43.8, -25.8, 3), to: 12.2, wall: 1, climb: 'round' },
      ...finish,
    ],
    left: [
      { to: 14 }, frame, panel,
      { on: catchGap, to: 12.2, wall: 0.9, climb: 'round' },
      ...finish,
    ],
  }));
  // one selector lever on each side
  fittings(k, { mouth: between([15.6, -78.6], [88, -83.4]), both: true });
  for (let i = 0; i < 8; i++) rib(k, 99 + i * 3.6, 100.8 + i * 3.6, -86.6, -84, -5, 5, 'body');
}

export const lowers = { forged, billet, skeleton, pistol };

/* ---------- triggers ---------- */

export const triggers = {
  curved(k) {
    k.side([
      [120.2, -45], [120.8, -48.4, 9], [124.8, -53.4, 9], [126.4, -60.4, 9], [125.4, -67.4, 9], [122.4, -72.2, 1], [123.4, -74, 1.4],
      [127.6, -69.2, 9], [130.4, -61.8, 9], [131.2, -53.6, 9], [129.8, -45],
    ], 7.4, { bevel: 1.7 });
    for (const s of [1, -1]) k.pin(127.4, -50.6, 1.3, s * 3, s * 3.9, 'dark');
  },
  straight(k) {
    k.side([[120.6, -45], [118.4, -71, 0.8], [119.2, -73.4, 1.2], [122.4, -73.4, 1.4], [127.6, -60, 8], [130.6, -45]], 7.4, { bevel: 1.5 });
    for (let i = 0; i < 4; i++) k.box(118.6 + i * 0.28, 120 + i * 0.28, -70 + i * 3.2, -68.6 + i * 3.2, -2.6, 2.6, 'body', 0.4);
  },
  // raked shoe with a hooked toe and a long window
  skeleton(k) {
    k.side([[120.4, -44], [119.7, -68.4, 1], [115.6, -70.4, 0.6], [115.6, -72.2, 0.8], [121.8, -72.2, 0.8], [123.2, -67.4, 1], [130.2, -44]], 7, {
      bevel: 0.8, holes: [[[123.2, -45.6, 0.6], [128, -45.6, 0.6], [125.2, -57.2, 0.8], [123.4, -57.2, 0.8]]],
    });
  },
};
