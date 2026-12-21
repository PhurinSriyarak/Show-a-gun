// Stocks and the rail adapter that goes in place of the buffer tube. Display
// shapes only: solid bodies with the outside drawn after product photos.
// x runs to the rear from the front of the upper, y up from the bore, z to the
// shooter's left. The buffer tube screws into the lower at x = 204.
import * as THREE from 'three';
import { SMOOTH, area, plate } from './relief.js';
import { rotZ } from './kit.js';
import { loop } from './shapes.js';

const { PI } = Math;

/* ---------- small helpers ---------- */

const rect = (x0, x1, y0, y1, r = 0) => [[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]];
/** Points joined by one flowing line. */
const smooth = (...points) => points.map(([x, y]) => [x, y, SMOOTH]);
/** Slot with round ends from a to b, as an outline. */
function slot([ax, ay], [bx, by], w) {
  const n = 10;
  const a = Math.atan2(by - ay, bx - ax);
  const r = w / 2;
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push([bx + r * Math.cos(a - PI / 2 + (i / n) * PI), by + r * Math.sin(a - PI / 2 + (i / n) * PI)]);
  for (let i = 0; i <= n; i++) pts.push([ax + r * Math.cos(a + PI / 2 + (i / n) * PI), ay + r * Math.sin(a + PI / 2 + (i / n) * PI)]);
  return pts;
}
const circle = (cx, cy, r, n = 20) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * PI), cy + r * Math.sin((i / n) * 2 * PI)]);

/**
 * Half width of a body whose top rounds over with radius r.
 * `top` is a height, or a function of x for a top that slopes.
 */
const crown = (top, half, r) => (x, y, g) => {
  const t = typeof top === 'function' ? top(x) : top;
  const c = t - r;
  if (y <= c) return half;
  const dy = Math.min(y - c, r * 0.995);
  const s = Math.sqrt(r * r - dy * dy);
  g[1] = -dy / s;
  if (typeof top === 'function') g[0] = (dy / s) * (top(x + 0.5) - top(x - 0.5));
  return half - r + s;
};
/** A half width from a plain function of (x, y); its slopes are worked out numerically. */
const shaped = (f) => (x, y, g) => {
  g[0] = (f(x + 0.05, y) - f(x - 0.05, y)) * 10;
  g[1] = (f(x, y + 0.05) - f(x, y - 0.05)) * 10;
  return f(x, y);
};
/** Rounded-over top as a plain function: half width at height y under a top at `top`. */
const domed = (y, top, half, r) => (y <= top - r ? half : half - r + Math.sqrt(Math.max(0, r * r - (y - top + r) ** 2)));

/** Cuts that let a crown curve smoothly. */
const crownLines = (top, levels = [0.15, 0.6, 1.4, 2.6, 4.2, 6.2, 8.6, 11.5]) => [[typeof top === 'function' ? (x, y) => top(x) - y : (x, y) => top - y, ...levels]];

/** Thin dark floor laid in a pocket, so it reads as deep. */
function pocketFloor(k, points, z0, z1) {
  for (const s of [1, -1]) k.side(points, z1 - z0, { slot: 'dark', bevel: 0, z: (s * (z0 + z1)) / 2 });
}

/** Raised ring with a dark hole: quick-detach sling socket on both flanks. */
function qdCup(k, x, y, half, { r = 6.2, rise = 1.6, both = true } = {}) {
  for (const s of both ? [1, -1] : [1]) {
    k.pin(x, y, r, s * (half - 1), s * (half + rise), 'steel');
    k.pin(x, y, r * 0.62, s * (half + rise - 0.3), s * (half + rise + 0.05), 'dark');
  }
}

/** x of a top-to-bottom line of points at height y. */
function along(line, y) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
  }
  return y > line[0][1] ? line[0][0] : line[line.length - 1][0];
}

/** The same steps on both flanks. */
const both = (opts) => plate({ ...opts, right: opts.left });

/* ---------- buffer tube ---------- */

export function bufferTube(k, end = 372) {
  k.tube(200, end, 14.6, { slot: 'steel' });
  // end plate and castle nut
  k.side([[203, -22, 3], [203, 17, 6], [206, 17, 2], [206, -22, 3]], 30, { slot: 'steel', bevel: 1 });
  k.tube(206, 215, 18.2, { slot: 'steel' });
  for (let i = 0; i < 8; i++) k.box(209, 215.6, 16.4, 19.4, -2.4, 2.4, 'dark', 0.6).rotateX((i / 8) * 2 * PI);
  k.box(212, end - 4, -20.5, -10, -4.5, 4.5, 'steel');
  for (let x = 226; x < end - 14; x += 19) k.post(x, 0, 2.6, -21, -19, 'dark');
}

/* ---------- stocks ---------- */

/** Moulded carbine stock: open triangle below a round-topped sleeve, rubber pad with a ladder of pockets. */
function carbine(k) {
  bufferTube(k, 392);
  const top = (x) => 20.4 + (x - 238) * 0.008;
  // line where the body meets the pad, top to toe
  const seam = [[411, 21.7, 1], ...smooth([413.6, 4], [412, -14], [408.4, -34], [404.6, -56], [402.6, -74], [399.6, -92]), [396.6, -100.6, 1]];
  const edge = [
    [238, 19.4, 2], [300, 20.9], ...seam,
    [390.4, -104, 4], [379.6, -102.8, 4], [375.4, -95.4, 3], [267, -31.4, 7], [257, -21.2, 4], [238, -21.2, 2],
  ];
  const windowHole = [[313.8, -24.6, 5], [367, -24.6, 5], [380.4, -35, 5], [378.4, -70.6, 5], [372, -74, 4], [315.4, -36.4, 6]];
  k.add(both({
    edge, round: 1.6, lines: crownLines(top),
    holes: [
      windowHole,
      slot([269.6, -5.3], [292, -5.3], 3), slot([359.6, -4.4], [375.4, -4.4], 3),
      circle(378.8, -26.1, 3.4),
      slot([389.2, -35], [387.8, -61.4], 3),
      slot([339.4, -59.6], [361.6, -74.4], 3),
    ],
    left: [
      { to: 12.4 },
      // round-topped sleeve over the tube, faired into the thinner frame
      { on: area([[220, -20.6], [418, -20.6], [418, 60], [220, 60]]), to: crown(top, 20.3, 9.5), wall: 3.6 },
    ],
  }));
  // friction lock lever under the front of the sleeve
  k.side([[252, -20.4, 2], [252, -27, 3], [262, -29.4, 4], [300, -27.6, 4], [309, -23, 3], [309, -20.4, 1]], 13, { slot: 'body', bevel: 2 });
  for (let i = 0; i < 5; i++) k.box(286 + i * 4, 288 + i * 4, -28.8, -26, -6.6, 6.6, 'body', 0.5);
  // rubber pad: pockets in a ladder down the back
  const back = smooth([424, 4], [422.2, -14], [418, -34], [414.6, -56], [412.6, -74], [409.8, -91]);
  const front = seam.map(([x, y]) => [x - 1, y, SMOOTH]);
  const pad = [...front, [405, -103.6, 3], ...[...back].reverse(), [423.2, 15, 6], [417.4, 23.4, 3], [409.6, 23.2, 1.5]];
  const pockets = [];
  for (let i = 0; i < 13; i++) {
    const y = 15.6 - i * 8.7;
    const x = (along(front, y) + along(back, y)) / 2;
    pockets.push({ on: area(rect(x - 2.4, x + 2.4, y - 2.4, y + 2.4, 0.8)), by: -2.2, wall: 0.7, climb: 'round' });
  }
  k.add(both({ edge: pad, round: 2.4, left: [{ to: 19.4 }, ...pockets] }), 'rubber');
}

/** Six-position M4 stock: tall collar, a grid of pockets down the sleeve, long lever and a sling loop. */
function le(k) {
  bufferTube(k, 392);
  // collar round the tube stands a little proud of the sleeve
  const top = (x) => {
    const t = Math.min(1, Math.max(0, (x - 250) / 6));
    return 25.2 - 4.4 * t * t * (3 - 2 * t);
  };
  const edge = [
    [238.4, 15, 6], [240.8, 24.6, 4], [251.4, 25.4, 2], [255.6, 20.8, 2], [396, 20.8, 2], [401.4, 22.6, 3], [407.6, 21.2, 5],
    ...smooth([412.6, 14], [415.4, 2], [416.2, -18], [416, -38], [414.6, -58], [411.6, -79]), [407, -100, 3], [404.4, -106.8, 3],
    [392, -108.6, 4], [377.4, -104.6, 4], [371.4, -98.4, 4], [322.4, -30.4, 9], [299, -24.6, 4], [266, -26.4, 6], [244.2, -26.2, 4], [239.4, -16, 5],
  ];
  const cols = [[276.4, 301.6], [305, 329], [332.2, 355.2], [358, 380.4], [383.4, 403]];
  const rows = [[-4.6, 1], [-13.2, -7.2]];
  const pockets = cols.flatMap(([a, b]) => rows.map(([y0, y1]) => rect(a, b, y0, y1, 1.4)));
  const label = rect(362.6, 384, -32.4, -26.4, 2.6);
  k.add(both({
    edge, round: 1.8, holes: [label], lines: crownLines(top, [0.2, 0.8, 1.8, 3.2, 5, 7.2]),
    left: [
      { to: crown(top, 18.8, 8) },
      ...pockets.map((r) => ({ on: area(r), by: -3.4, wall: 0.7, climb: 'round' })),
      // low panel round the sling slot, framed by the leg and the back
      { on: area([[318, -22, 6], [400, -22, 6], [404, -76, 8], [389, -97, 6], [376, -97, 6]]), by: -1.1, wall: 1.6 },
    ],
  }));
  for (const r of pockets) pocketFloor(k, r.map(([x, y]) => [x, y, 1]), 14.9, 15.3);
  // grooves across the back
  for (let y = 15; y > -98; y -= 4.2) k.box(along([[412.6, 14], [415.4, 2], [416.2, -18], [416, -38], [414.6, -58], [411.6, -79], [407, -100]], y) - 1.6, along([[412.6, 14], [415.4, 2], [416.2, -18], [416, -38], [414.6, -58], [411.6, -79], [407, -100]], y) + 0.5, y - 1.2, y + 1.2, -15.6, 15.6, 'dark', 0.4);
  // adjustment lever along the leg, its tail ridged for a thumb
  k.side([[279.6, -25, 2], [318, -27, 4], [361.4, -73.4, 3], [361.8, -84, 2], [353.6, -84.6, 3], [313.4, -44, 5], [281, -44.6, 3]], 12.4, { slot: 'body', bevel: 2.2 });
  for (let i = 0; i < 8; i++) k.box(-1.3, 1.3, -1.4, 1.4, -6.4, 6.4, 'body', 0.4).applyMatrix4(new THREE.Matrix4().makeTranslation(331 + i * 3.7, -53.6 - i * 3.8, 0).multiply(new THREE.Matrix4().makeRotationZ(0.8)));
  k.post(306.4, 0, 2.6, -58, -40, 'steel');
  k.post(306.4, 0, 3.6, -59.6, -56.4, 'steel');
  // sling loop hanging from the toe
  k.box(384, 398, -110.4, -106, -5.4, 5.4, 'steel', 1.2);
  loop(k, 390, -117, 11.6, 6.4, 0, 1.8);
}

/** Minimal stock: box sleeve, one swept leg with two windows, toothed pad. */
function frame(k) {
  bufferTube(k, 392);
  const top = 20.6;
  const edge = [
    [238, 18, 3], [240, top, 2], [402, top, 2], [402.4, 6, 2], [401.6, -60], [398.8, -96, 4], [391.4, -104.2, 3], [368.6, -102, 4], [365.4, -97.4, 3],
    [373.2, -66, 6], [376.2, -42, 8], [366, -31.6, 9], [336, -28.4, 9], [327, -17.4, 4], [306.6, -16.2, 4], [301.4, -33.6, 4], [244, -35.4, 5], [238, -29, 3],
  ];
  const windows = [
    slot([335.4, -22.6], [368.4, -24.6], 4.8),
    [[384.6, -38, 3], [393.4, -38, 3], [392.4, -71.4, 3], [382, -71.4, 3]],
    [[375.4, -76.4, 3], [387.6, -76.4, 3], [386.2, -97, 3], [371.6, -97, 3]],
    [[246.4, -21.6, 2], [256.6, -21.6, 2], [252.8, -30.6, 2], [246.4, -30.6, 2]],
  ];
  k.add(both({
    edge, round: 1.4, holes: windows, lines: crownLines(top, [0.2, 0.8, 1.8, 3]),
    left: [
      { to: 12 },
      // sleeve, and the deeper block under its front that holds the lock
      { on: area([[200, -15.6], [330, -15.6, 6], [344, -10], [420, -10], [420, 60], [200, 60]]), to: crown(top, 19.6, 4.4), wall: 2.6 },
      { on: area([[200, -40], [305, -40], [305, 0], [200, 0]]), to: 18.6, wall: 1.6, climb: 'round' },
      // raised band along the top of the sleeve
      { on: area([[200, 60], [200, 7.6], [329, 7.6, 3], [342.4, -1.2, 3], [420, -1.2], [420, 60]]), by: 0.9, wall: 0.8, climb: 'round' },
    ],
  }));
  // lock button and its pin
  for (const s of [1, -1]) k.pin(280, -29.6, 3.4, s * 17.4, s * 19.4, 'steel');
  k.post(292.6, 0, 2.2, -27.6, -12, 'steel');
  // pad with stepped teeth down the back
  const pad = [[401, 21, 1.5], [406.6, 21.2, 2]];
  for (let i = 0; i < 12; i++) {
    const y = 16 - i * 9.6;
    const x = 410.2 - Math.max(0, -y - 30) * 0.08;
    pad.push([x, y, 1], [x, y - 6.4, 1], [x - 1.4, y - 7.6, 0.5]);
  }
  pad.push([403.4, -104.6, 3], [394.4, -104.8, 3], [398.2, -96, 2], [401, -60, 2], [401.4, 6, 1]);
  k.add(both({ edge: pad, round: 1.6, left: [{ to: 18.6 }] }), 'rubber');
}

/** Fixed rifle stock: tapered body, butt plate with a door, swivel underneath. */
function fixed(k) {
  k.tube(200, 206, 18.4, { slot: 'steel' });
  const body = (x, y) => {
    const t = Math.min(1, Math.max(0, (x - 206) / 236));
    const half = 18.4 + 3.4 * t;
    const top = 19.8 + 2.4 * t;
    const low = -30 - 80 * t;
    // round over the top, ease in toward the bottom
    const r = 13 - 6 * t;
    let h = domed(y, top, half, r);
    const b = 9 - 3 * t;
    if (y < low + b) h = Math.min(h, half - b + Math.sqrt(Math.max(0, b * b - (low + b - y) ** 2)));
    return h;
  };
  const edge = [[205.6, 12, 6], [208.4, 19.8, 3], [446, 22.2, 1], [446, -110, 1], [438, -110.6, 3], ...smooth([330, -71.4], [250, -43.2]), [214, -30.2, 6], [205.6, -24, 4]];
  k.add(both({
    edge, round: 1.6,
    lines: [[(x, y) => 19.8 + 2.4 * Math.min(1, (x - 206) / 236) - y, 0.3, 1.2, 2.6, 4.6, 7, 10], [(x, y) => y + 30 + 80 * Math.min(1, Math.max(0, (x - 206) / 236)), 0.3, 1.2, 2.6, 4.6, 7]],
    left: [{ to: shaped(body) }],
  }));
  // butt plate with its storage door, standing a little proud of the body
  const plateEdge = [[445.2, 23.2, 1], [455.4, 23.4, 3], [458.8, 18, 3], [458.8, -105.4, 3], [455, -111.4, 4], [445.2, -111.6, 1]];
  k.add(both({ edge: plateEdge, round: 1.8, left: [{ to: 22.6 }, { on: area(rect(447.6, 456, -106, 18.6, 2)), by: -0.4, wall: 0.4, climb: 'flat' }] }));
  k.side([[445.6, 22.6], [446.2, 22.6], [446.2, -111], [445.6, -111]], 45, { slot: 'dark', bevel: 0 });
  // chequered back, with the door outlined
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) k.box(458.4, 459.6, 10 - i * 13, 14 - i * 13, -17 + j * 9.4, -13.4 + j * 9.4, 'body', 0.3);
  k.box(458.6, 459.8, -98, -96.6, -18.6, 18.6, 'dark', 0.2);
  k.box(458.6, 459.8, 16.6, 18, -18.6, 18.6, 'dark', 0.2);
  k.pin(452.6, 18.2, 1.4, -23, 23, 'steel');
  // swivel under the toe
  k.box(422, 434, -111.4, -107.4, -6, 6, 'steel', 1.4);
  k.post(428, 0, 2.6, -115, -109, 'steel');
  loop(k, 428, -121.6, 12.4, 5.6, 0, 1.7);
}

/** Compact stock on two rods: short housing at the receiver, pad drawn out on the rods. */
function pdw(k) {
  // housing in place of the buffer tube: round on top, a seam where the nose screws on
  k.tube(203, 205, 15.4, { slot: 'steel' });
  const house = [[204.6, 10, 6], [209, 18.8, 5], [249.4, 18.8, 4], [254, 12, 2], [254, -17, 3], [249, -23.6, 4], [210, -23.6, 6], [204.6, -16, 5]];
  k.add(both({
    edge: house, round: 2.4, lines: crownLines(18.8, [0.2, 0.8, 1.8, 3.2, 5, 7.2, 9.6]),
    left: [{ to: crown(18.8, 18.6, 11) }, { on: area(rect(225.6, 227.4, -40, 40)), by: -1.2, wall: 0.5, climb: 'round' }],
  }));
  // lock paddle under the front
  k.side([[234, -22, 2], [252, -22, 2], [253.6, -29.4, 3], [236.4, -31.6, 3]], 11, { slot: 'body', bevel: 1.6 });
  for (let i = 0; i < 4; i++) k.box(240 + i * 3.4, 241.4 + i * 3.4, -31.6, -29.4, -4.6, 4.6, 'body', 0.4);
  for (const s of [1, -1]) {
    k.tube(218, 336, 3.4, { y: -5.4, z: s * 11.2, slot: 'steel', seg: 20 });
    k.tube(252, 256, 3.9, { y: -5.4, z: s * 11.2, slot: 'dark', seg: 20 });
  }
  // stock body: long sunken slot, triangle window, angled strut to the toe
  const top = (x) => 18.4 - (x - 322) * 0.02;
  const edge = [[322, 12, 6], [326, 18.6, 4], [399, 16.8, 3], [401.4, 10, 2], [401.6, -60], [399.4, -88, 4], [394, -95.2, 3], [388, -94.6, 3], [344.4, -30.6, 6], [330, -22.8, 4], [322, -22, 3]];
  const tri = [[354.4, -31.6, 3], [387.2, -33.6, 3], [389.2, -78, 3]];
  k.add(both({
    edge, holes: [tri], round: 1.8, lines: crownLines(top, [0.2, 0.8, 1.8, 3.2, 5]),
    left: [
      { to: 11.6 },
      { on: area([[300, -22.6], [420, -22.6], [420, 60], [300, 60]]), to: crown(top, 18, 6.6), wall: 3 },
      { on: area(slot([336.6, -4.6], [386, -9.4], 7.4)), by: -2.6, wall: 0.8, climb: 'round' },
      { on: area([[340, -24], [400, -24], [400, -60], [394, -88]]), by: 0.8, wall: 1, climb: 'round' },
    ],
  }));
  pocketFloor(k, slot([336.6, -4.6], [386, -9.4], 6), 15.2, 15.6);
  // pad with a pattern of dimples
  const pad = [[400.6, 17.4, 2], [407.6, 17.6, 3], [410.6, 12, 3], [410.6, -86, 4], [405, -96.4, 4], [397.4, -96.6, 2], [400.6, -60, 1]];
  k.add(both({ edge: pad, round: 2.6, left: [{ to: 17.6 }] }), 'rubber');
  for (let i = 0; i < 13; i++) for (let j = 0; j < 5; j++) {
    const y = 10 - i * 7.8 + (j % 2) * 3.9;
    if (y < -90) continue;
    k.box(410.2, 411.6, y - 2.2, y + 2.2, -14.4 + j * 7.2 - 2.2, -14.4 + j * 7.2 + 2.2, 'rubber', 0.6);
  }
}

/** Precision stock: separate cheek rest on a sliding post, ladder of holes underfoot, slotted pad. */
function sniper(k) {
  bufferTube(k, 392);
  // nose and lower body
  const body = [
    [238, 14, 7], [241.4, 20.4, 4], [266, 20.4, 2], [266, 14, 1], [399, 14, 2], [399.6, -88, 2], [398, -96.4, 2], [290, -96.4, 6], [271, -93, 4],
    [266.6, -84, 4], ...smooth([273.6, -62], [284.4, -46], [282, -38.4]), [262, -35.8, 6], [240, -34, 6], [238, -26, 4],
  ];
  const tri = [[272.8, -88.4, 2], [279.6, -68.6, 2], [292, -88.6, 2]];
  const holes = Array.from({ length: 11 }, (_, i) => ({ on: area(circle(298.4 + i * 9, -84.6, 2.6, 14)), by: -2.4, wall: 0.6, climb: 'round' }));
  const dimples = [0, 1].flatMap((r) => Array.from({ length: 6 }, (_, i) => ({ on: area(circle(345.8 + i * 9.2, -27 - r * 44.6, 3.3, 14)), by: -1.2, wall: 0.5, climb: 'round' })));
  k.add(both({
    edge: body, holes: [tri], round: 1.6, lines: crownLines(20.4, [0.2, 0.8, 1.8, 3.2]),
    left: [
      { to: 14.6 },
      // nose holds the tube: rounder and wider
      { on: area([[200, -40], [268, -40], [268, 60], [200, 60]]), to: crown(20.4, 19.4, 7), wall: 2.4 },
      // strip with the row of holes along the bottom
      { on: area([[290, -78.4], [399, -78.4], [399, -120], [290, -120]]), by: 1.2, wall: 1, climb: 'round' },
      ...holes,
      // slide plate in the back half
      { on: area([[340, -16, 3], [396, -16, 3], [396, -77, 3], [340, -77, 3]]), by: -1.8, wall: 0.8, climb: 'round' },
      ...dimples,
      { on: area([[343, -38.6, 2], [394, -38.6, 2], [394, -60.4, 2], [343, -60.4, 2]]), by: 1.6, wall: 0.7, climb: 'round' },
    ],
  }));
  for (const [x, y] of [[332.6, -49.4], [378, -49.4]]) for (const s of [1, -1]) {
    k.pin(x, y, 5.4, s * 15.6, s * 17.4, 'steel');
    k.pin(x, y, 2.4, s * 17.2, s * 17.8, 'dark');
  }
  // length-of-pull button on the nose
  for (const s of [1, -1]) {
    k.pin(259.6, -24, 6, s * 18.6, s * 21.6, 'steel');
    k.pin(259.6, -24, 3.6, s * 21.4, s * 22.4, 'bolt');
  }
  // cheek rest on a V-shaped post
  const cheek = [[266, 22, 3], [268.6, 29.2, 4], [384.6, 29.2, 4], [387.6, 22, 3], [381, 13.4, 3], [337.6, -38.8, 3], [313.6, -38.8, 3], [272.6, 13.4, 3]];
  k.add(both({
    edge: cheek, holes: [[[284.6, 10.4, 2], [367.8, 10.4, 2], [331.6, -31, 2], [319.4, -31, 2]]], round: 1.6, lines: crownLines(29.2, [0.2, 0.8, 1.8, 3.2]),
    left: [{ to: crown(29.2, 17.4, 6) }, { on: area([[200, 13], [420, 13], [420, -60], [200, -60]]), to: 16, wall: 1.4 }],
  }));
  k.box(316, 336, -54, -40, -15.6, 15.6, 'steel', 1.4);
  for (const s of [1, -1]) k.moved(new THREE.Matrix4().makeRotationX((s * PI) / 2).setPosition(326, -47, s * 15.6), (q) => q.along(circle(0, 0, 5, 6).map(([a, b]) => [a, b]), -1.4, 1.4, { slot: 'steel', bevel: 0.4 }));
  // monopod rail under the back
  k.rail(352, 394, 96.4 + 8, { slot: 'steel', turnX: PI });
  k.box(350, 396, -100.6, -95.8, -9, 9, 'steel', 0.8);
  // pad carrier with four windows, rubber pad behind
  const carrier = [[398, 20.8, 2], [412.6, 20.8, 2], [412.6, -94, 2], [398, -94, 2]];
  const slots = [[12, -3], [-10, -30], [-36, -56], [-62, -82]].map(([a, b]) => [[402.6, a, 1.6], [409, a, 1.6], [409, b, 1.6], [402.6, b, 1.6]]);
  k.add(both({ edge: carrier, holes: slots, round: 1.4, left: [{ to: 18.4 }] }));
  const back = [[412, 21, 2], [424.8, 21.4, 4], [428, 13, 3], [428, -86, 3], [424, -94.6, 3], [412, -94.6, 2]];
  k.add(both({ edge: back, round: 2.4, left: [{ to: 18.8 }] }), 'rubber');
  for (let y = 12; y > -88; y -= 5.2) k.box(426.4, 428.6, y - 1.4, y + 1.4, -17.2, 17.2, 'rubber', 0.6);
}

/* ---------- earlier stocks, unchanged ---------- */

/** Sleeve that rides on the buffer tube, rounded over the cheek. */
const sleeve = (x0, x1, y0 = 0, half = 21) => [
  [x0, y0 - 1, 90, 18, 17, 17.5, 3], [x0 + 5, y0 - 1, 90, 20, 19, 19, 3.2],
  [x0 + 18, y0 - 1, 90, 21, 20, half - 1, 3], [(x0 + x1) / 2, y0, 90, 21, 20.5, half, 2.8],
  [x1 - 4, y0 + 1, 90, 20, 21, half - 1, 2.8], [x1, y0 + 1, 90, 18, 19, half - 3, 2.8],
];

/** Rubber pad with a slight curve and horizontal grooves. */
function buttPad(k, x, top, bottom, half = 18) {
  const mid = (top + bottom) / 2;
  const h = (top - bottom) / 2;
  k.loft([[x, mid, 90, h, h, half, 5], [x + 6, mid, 90, h + 1, h + 1, half + 0.6, 5], [x + 12, mid, 90, h - 1.5, h - 1.5, half - 1.5, 4.5]], { slot: 'rubber', steps: 4 });
  const n = Math.floor((h * 2 - 14) / 6);
  for (let i = 0; i <= n; i++) k.box(x + 10.5, x + 13, bottom + 7 + i * 6, bottom + 10 + i * 6, -half + 3.5, half - 3.5, 'rubber', 0.9);
}

/** Squeeze lever under an adjustable stock. */
const lever = (k, x, y) => {
  k.side([[x, y, 3], [x + 4, y - 11, 4], [x + 34, y - 14, 5], [x + 46, y - 4, 4], [x + 40, y, 3]], 12, { slot: 'steel', bevel: 2 });
  k.pin(x + 38, y - 5, 2.4, -8, 8, 'bolt');
};

/** Finger wheel with scalloped edge, standing across the stock or lying flat. */
function dial(k, x, y, r, thick, flat) {
  const teeth = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * 2 * PI;
    const reach = i % 2 ? r : r - 2;
    return [Math.cos(a) * reach, Math.sin(a) * reach, 1.2];
  });
  const turn = new THREE.Matrix4().makeTranslation(x, y, 0);
  if (flat) turn.multiply(new THREE.Matrix4().makeRotationZ(PI / 2));
  k.moved(turn, (q) => q.along(teeth, -thick / 2, thick / 2, { slot: 'steel', bevel: 1.2 }));
}

/** Rows of grip ridges down the back of a butt pad; `at` gives the rear edge for a height. */
function ridges(k, at, bottom, top, half, pitch = 5) {
  for (let y = bottom; y <= top; y += pitch) k.box(at(y) - 2, at(y) + 1.1, y, y + pitch * 0.56, -half, half, 'rubber', 0.9);
}

function riser(k) {
  bufferTube(k);
  k.loft(sleeve(246, 380, -1, 20));
  // separate cheek rest standing off the sleeve
  k.loft([[256, 29, 90, 5, 6, 14, 4], [264, 29, 90, 6, 8, 18.5, 3.2], [358, 29, 90, 6, 8, 18.5, 3.2], [368, 28, 90, 5, 6, 15, 4]]);
  for (const x of [276, 312, 348]) k.box(x - 7, x + 7, 16, 26, -11, 11, 'body', 2);
  k.side(
    [[252, -14, 4], [252, -25, 5], [292, -27, 6], [334, -72, 6], [336, -92, 5], [348, -102, 5], [374, -100, 6], [382, 4, 4]],
    23, { bevel: 3, holes: [
      [[306, -25, 4], [352, -25, 4], [352, -36, 4], [332, -52, 4]],
      [[346, -54, 4], [362, -44, 4], [364, -84, 5], [350, -84, 5]],
    ] },
  );
  for (let i = 0; i < 8; i++) k.box(-3, 3, -2, 2, -12.6, 12.6, 'body', 0.8).applyMatrix4(new THREE.Matrix4().makeTranslation(294 + i * 5.4, -31 - i * 5.8, 0).multiply(new THREE.Matrix4().makeRotationZ(-0.82)));
  for (const s of [1, -1]) {
    k.side([[262, -8, 3], [270, 6, 3], [350, 8, 3], [366, -6, 3]], 2.4, { z: s * 19.8, bevel: 0.9 });
    k.pin(360, -14, 5.6, s * 10, s * 14, 'steel');
  }
  lever(k, 262, -22);
  buttPad(k, 380, 18, -100, 18);
}

function comb(k) {
  // open frame with a long cheek piece, clamped to the tube by its front collar
  bufferTube(k, 400);
  k.loft([[240, -2, 90, 25, 23, 19.4, 2.8], [330, -2, 90, 25, 23, 19.4, 2.8], [442, -2, 90, 25, 23, 19.4, 2.8]], { steps: 3 });
  k.loft([[224, -2, 90, 24, 22.6, 19, 2.8], [226, -2, 90, 26, 24.6, 20.8, 2.8], [252, -2, 90, 26.4, 24.6, 20.8, 2.8], [254, -2, 90, 25, 23, 19.4, 2.8]], { steps: 2 });
  k.side([[218, -8, 1.5], [227, -3, 3], [254, -3, 2], [259, -14, 3], [254, -29.5, 3], [219, -29.5, 3]], 34, { bevel: 4 });
  k.box(217.6, 240, -29.2, -12, -2.2, 2.2, 'dark', 0.4);
  k.tube(223.4, 224.6, 16.4, { slot: 'dark' });
  k.side(
    [[457, 18, 4], [438, 18, 3], [436, -8, 2], [294, -9, 3], [296, -30.7, 4], [312, -37, 12], [324.6, -54, 14], [334, -73.5, 10], [337, -95, 8], [341, -101.5, 5], [452, -102.5, 4], [457, -99, 3]],
    31, { bevel: 3, holes: [
      [[430, -43.2, 7], [353, -43.2, 9], [344.9, -54, 7], [358.2, -82.4, 9], [430, -84.7, 8]],
      [[446, -47, 2.4], [441, -47, 2.4], [441, -80, 2.4], [446, -80, 2.4]],
    ] },
  );
  k.side([[450.5, -86, 4], [450.5, 17, 8], [456, 23.5, 4], [461, 23.5, 2], [461, -104, 2], [455, -104, 4]], 37, { bevel: 3 });
  k.drape([[319.5, 14], [336, -27.4], [418.4, -26.4], [433, -10], [435.5, -9]], { half: 23, top: 26, spring: 3, thick: 2.8 });
  k.side([[460, 24, 2], [470, 24, 6], [476.6, 17, 6], [477, -90, 5], [470.5, -105.5, 4], [460, -105.5, 2]], 39, { slot: 'rubber', bevel: 4 });
  ridges(k, () => 476.8, -90, 12, 15);
  for (const s of [1, -1]) {
    for (const [x, y] of [[394.3, -33], [332.8, -32.4], [348, -84], [451, -92.6]]) k.bolt(x, y, s * 15.6, 3);
    k.pin(363.9, -33, 2.8, s * 14, s * 15.8, 'dark');
    k.pin(259.3, -15.5, 6, s * 12, s * 20.6, 'steel');
    k.bolt(259.3, -15.5, s * 20.6, 4.2);
    // sling swivel socket
    k.pin(446, -15, 6, s * 12, s * 19, 'steel');
    k.pin(446, -15, 4, s * 14, s * 19.4, 'dark');
    k.side([[372, -21.5, 1], [372, -24.5, 1], [412, -24.5, 1], [412, -21.5, 1]], 0.8, { z: s * 23, slot: 'dark', bevel: 0.2 });
  }
}

function bagrest(k) {
  // light adjustable stock: big window, flat foot to rest on a bag, lever tucked inside
  bufferTube(k);
  k.loft([[221, 0, 90, 17, 19, 18.6, 2.5], [223, 0, 90, 18, 20.5, 20, 2.5], [300, 0, 90, 18, 21, 20.4, 2.5], [394, 0, 90, 18, 21.5, 20.4, 2.6]], { steps: 4 });
  k.loft([[221, -14, 90, 18, 10, 12.4, 3], [223, -14, 90, 19.4, 10, 14, 3], [276, -14, 90, 18.4, 10, 14, 3], [288, -14, 90, 10, 10, 12, 3]], { steps: 4 });
  k.tube(220.4, 221.4, 16.2, { slot: 'dark' });
  k.box(220.5, 222, -28, -8, -5.4, 5.4, 'dark', 0.4);
  k.side(
    [[258, -10], [258, -31.6, 2], [271, -34, 10], [276.5, -60, 14], [281, -78, 8], [275.5, -90, 5], [275.5, -103.5, 3], [352, -105, 2], [358, -110, 5], [379, -111.5, 3], [393, -86, 6], [393, -2]],
    27, { bevel: 4.5, holes: [
      [[291, -22, 5], [354, -22, 6], [355, -80, 8], [303, -79, 8], [297, -50, 5]],
      [[366, -37.5, 2.8], [373.5, -37.5, 2.8], [373.5, -70, 2.8], [366, -70, 2.8]],
    ] },
  );
  // flared rear edge that meets the pad
  k.side([[386, 8, 4], [386, -82, 10], [372, -106, 6], [380, -111, 3], [395, -86, 6], [395, 8, 2]], 35, { bevel: 2.4 });
  k.side([[393, 22, 2], [400, 21.5, 6], [407, 13, 6], [407, -85, 9], [392.5, -111.5, 6], [385.5, -115, 3], [380, -111, 2], [393, -86, 6]], 37, { slot: 'rubber', bevel: 3 });
  ridges(k, () => 406.8, -78, 8, 14);
  for (const s of [1, -1]) {
    // long cheek-riser channel in three panels
    k.box(255.2, 376.8, -8.2, -1.6, s > 0 ? 18 : -20.5, s > 0 ? 20.5 : -18, 'dark', 0.4);
    for (const [a, b] of [[256, 285], [287, 348], [350, 376]]) k.box(a, b, -7.5, -2.3, s > 0 ? 18.4 : -20.95, s > 0 ? 20.95 : -18.4, 'body', 0.8);
    k.pin(285.5, -50, 1.8, s * 12, s * 13.7, 'dark');
    k.box(283.4, 287.6, -42, -33, s > 0 ? 12 : -13.7, s > 0 ? 13.7 : -12, 'dark', 0.4);
  }
  // shroud and the two-sided lever below it
  k.side([[281, -17], [281, -33, 3], [297, -33, 3], [310, -25.5, 4], [346, -23, 1], [346, -17]], 25, { bevel: 2 });
  k.side([[285, -25, 3], [285, -34, 4], [300, -36.5, 5], [330, -39, 4], [345, -37, 3], [346, -31, 2.5], [320, -26, 5]], 18, { bevel: 2.6 });
  for (let i = 0; i < 6; i++) k.box(328 + i * 2.8, 329.5 + i * 2.8, -39.4, -34, -9.4, 9.4, 'dark', 0.4);
  k.pin(287.5, -29.4, 3.4, -14.2, 14.2, 'bolt');
}

function marksman(k) {
  // solid body set by two finger wheels: one for length, one for the cheek piece
  k.tube(200, 440, 14.6, { slot: 'steel' });
  k.side([[203, -22, 3], [203, 17, 6], [206, 17, 2], [206, -22, 3]], 30, { slot: 'steel', bevel: 1 });
  k.loft([[207, -2, 90, 21, 18, 18.4, 2.6], [212.5, -2, 90, 22, 18.6, 19.4, 2.6], [214, -2, 90, 23, 23, 20.8, 2.6], [297, -2, 90, 23, 23.6, 20.8, 2.6], [299, -2, 90, 21, 22, 19, 2.6]], { steps: 3 });
  k.loft([[419, 0, 90, 18, 18, 18, 3], [421, 0, 90, 20, 19.6, 19.6, 3], [446, 0, 90, 20, 19.6, 19.6, 3], [449, 0, 90, 17, 18, 18, 3]], { steps: 3 });
  const body = [
    [449, -3, 2], [449, -12.8, 5], [436.5, -37, 4], [437.5, -101.5, 4], [333, -101.5, 6], [325, -92, 8], [327.7, -80, 4], [322.6, -63.5, 8],
    [317.6, -53.3, 8], [297.3, -32, 16], [284, -26, 14], [228, -25.4, 3], [224, -12, 3], [224, -3, 2], [312, 5, 4], [318, -1.7, 2], [413.8, -1.7, 2], [420, 8, 2],
  ];
  k.side(body, 29, { bevel: 3 });
  k.side(
    [...body.slice(0, 10), [290, -18, 6], [306, -2.4, 4], [413.8, -2.4, 2]],
    36, { bevel: 2.4, holes: [
      [[425, -9, 2], [411, -9, 2], [411, -36, 1], [333, -36, 9.4], [333, -55.4, 9.4], [429, -55.4, 9.4], [429, -36, 4], [425, -36, 1]],
      [[408, -62, 2], [356, -62, 2], [356, -72.6, 2], [408, -72.6, 2]],
    ] },
  );
  // wider foot to rest on a bag
  k.side([[437.6, -91, 3], [421, -91, 3], [412.5, -78, 5], [334, -78, 5], [324.6, -92, 8], [333, -102, 6], [437.6, -102, 4]], 39, { bevel: 2.6 });
  for (let i = 0; i < 6; i++) k.box(320.6 + i * 1.1, 326 + i * 1.1, -62.4 - i * 2.9, -60.8 - i * 2.9, -12, 12, 'body', 0.7);
  dial(k, 418, -29, 21.4, 9.6);
  dial(k, 368, -45.7, 21.4, 12.6, true);
  k.drape([[298, 28], [341, -15.8], [395, -15.8], [421.5, 26]], { half: 22.4, top: 38, spring: 17, thick: 3, soft: 3 });
  for (const x of [322, 396]) k.post(x, 0, 4.4, 8, 36, 'steel');
  k.loft([[467, -41, 90, 60, 59, 16, 5], [468, -41, 90, 60, 59, 16, 5]], { slot: 'dark', steps: 1 });
  for (const s of [1, -1]) {
    const at = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    k.box(412, 424, -49, -9.6, ...at(13, 14.9), 'dark', 0.4);
    k.box(349, 387, -53, -38.4, ...at(13, 14.9), 'dark', 0.4);
    k.box(346, 390, -21, -16.5, ...at(16, 18.3), 'dark', 0.4);
    for (const [x, y] of [[429, -15.6], [431, -72]]) k.bolt(x, y, s * 18, 3.4);
    // two sling plates
    k.side([[335, -62.4, 5], [350, -62.4, 5], [350, -73, 5], [335, -73, 5]], 1.8, { z: s * 18.3, slot: 'steel', bevel: 0.5 });
    k.bolt(345, -67.7, s * 18.8, 3);
    k.side([[227, -2.6, 3], [238, -2.6, 2], [244, -4.6, 2], [282, -4.6, 2], [288, -2.6, 2], [299, -2.6, 4], [299, -11, 4], [288, -11, 2], [282, -9, 2], [244, -9, 2], [238, -11, 2], [227, -11, 3]], 3, { z: s * 20.9, slot: 'steel', bevel: 0.7 });
    for (const x of [232, 293]) k.bolt(x, -6.8, s * 22, 2.4);
    for (const y of [-28.4, -63]) k.pin(457, y, 1.7, s * 16, s * 18.2, 'dark');
  }
  // butt plate on two rods, rubber pad with a shallow curve
  for (const y of [-30, -65.5]) k.tube(430, 452, 4.2, { y, slot: 'steel' });
  k.side(
    [[471, 19.6, 4], [460, 19.6, 6], [454, 12, 5], [453.6, -14.8, 4], [442.5, -23, 4], [446, -36, 3], [446.2, -101.5, 4], [470, -101.5, 3], [467.5, -70, 20], [466.5, -36, 20], [469, -2, 20]],
    36, { slot: 'steel', bevel: 1.4, holes: [[[463.6, 12, 2.4], [458.6, 9, 2.4], [458.6, -11, 2.4], [463.6, -14, 2.4]]] },
  );
  const rear = (y) => 474.4 + ((y + 41) / 60) ** 2 * 3;
  k.side([[469.6, 20.2, 2], [474, 20.2, 5], [477.4, 12, 4], [475.6, -14, 12], [474.4, -41, 20], [475.6, -68, 12], [477.4, -93, 5], [474, -102.2, 5], [468.6, -102.2, 2], [466.2, -70, 20], [465.2, -36, 20], [467.6, -2, 20]], 38, { slot: 'rubber', bevel: 2.6 });
  ridges(k, rear, -95, 12, 15, 4.6);
}

/* ---------- rail adapter and the stocks that clamp to it ---------- */

/** Rear face of the adapter: a 1913 rail stands upright on it. */
export const RAIL = 226;

/** Screwed in where the buffer tube would go: round collar, tapered body, rail at the back, sling socket low on the left. */
function railAdapter(k) {
  k.tube(204.4, 211, 17.8, { slot: 'body' });
  k.tube(203, 204.6, 16.4, { slot: 'steel' });
  // body: round over the top, drawn in toward a rounded foot
  const section = [];
  for (let i = 0; i <= 18; i++) {
    const a = PI * (i / 18);
    section.push([Math.cos(a) * 17.2, Math.sin(a) * 17.2 + 0.4]);
  }
  section.push([-15.2, -12], [-12.8, -30], [-9.6, -38.6, 4], [9.6, -38.6, 4], [12.8, -30], [15.2, -12]);
  k.along(section.map(([z, y, r]) => [z, y, r]), 210, RAIL, { slot: 'body', bevel: 1.2 });
  // shallow window down each flank
  for (const s of [1, -1]) {
    k.side([[214, 6, 2.4], [221, 6, 2.4], [221, -24, 2.4], [214, -24, 2.4]], 1.4, { slot: 'dark', bevel: 0.3, z: s * 14.6 });
  }
  // rail standing on the back, split down the middle
  k.moved(new THREE.Matrix4().makeRotationZ(-PI / 2), (q) => q.rail(-15.4, 31.2, RAIL + 4.4, { slot: 'body' }));
  k.box(RAIL, RAIL + 4.6, -30.8, 15.4, -1.3, 1.3, 'dark', 0.2);
  // sling socket and a cross screw
  k.pin(214.4, -33.4, 6.6, -10, 19.6, 'body');
  k.pin(214.4, -33.4, 4.3, 19.4, 19.8, 'dark');
  k.pin(208.4, -27.6, 2.6, 13.4, 14.4, 'steel');
  k.pin(208.4, -27.6, 1.3, 14.3, 14.6, 'dark');
}

/**
 * Clamp that closes on the upright rail, and the knuckle of the folding hinge
 * behind it. Returns nothing; draws in steel and body colour.
 */
function railClamp(k, { top = 15, bottom = -24, depth = 12, half = 14, knuckle, slot = 'body' }) {
  k.box(RAIL - 0.4, RAIL + depth, bottom, top, -half, half, slot, 1.6);
  // split line and the two cross screws
  k.box(RAIL + 3.6, RAIL + 4.4, bottom + 0.6, top - 0.6, -half - 0.1, half + 0.1, 'dark', 0.1);
  for (const y of [top - 8, bottom + 8]) k.bolt(RAIL + 7.6, y, half + 0.9, 2.8);
  if (knuckle) {
    const { x, r, y0, y1, z = 0 } = knuckle;
    k.post(x, z, r, y0, y1, slot);
    for (const y of [y0, y1]) k.post(x, z, r * 0.5, y - 0.6, y + 0.6, 'steel');
    k.post(x, z, r * 0.36, y1 + 0.5, y1 + 2.6, 'steel');
  }
}

/** Small pyramids standing on flat faces: [x, y, z, axis ('x' or 'z'), outward sign]. */
function pyramids(k, list, size, height, slot = 'body') {
  const pos = [];
  const h = size / 2;
  for (const [x, y, z, axis, s] of list) {
    const c = axis === 'x'
      ? [[x, y - h, z - h], [x, y - h, z + h], [x, y + h, z + h], [x, y + h, z - h]]
      : [[x - h, y - h, z], [x + h, y - h, z], [x + h, y + h, z], [x - h, y + h, z]];
    const apex = axis === 'x' ? [x + s * height, y, z] : [x, y, z + s * height];
    const out = axis === 'x' ? [s, 0, 0] : [0, 0, s];
    for (let i = 0; i < 4; i++) {
      let [p, q] = [c[i], c[(i + 1) % 4]];
      const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
      const v = [apex[0] - p[0], apex[1] - p[1], apex[2] - p[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) [p, q] = [q, p];
      pos.push(...p, ...q, ...apex);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  k.add(g, slot).userData.open = true; // standing on a face, so no underside
}

/** Stock on two flat rods: housing at the receiver, chequered butt drawn out behind it. */
function flatrod(k) {
  k.tube(203, 205, 15.4, { slot: 'steel' });
  const house = [[204.6, 17, 2], [292, 17.2, 9], [305.8, 7, 5], [305.6, -9, 4], [298, -15.6, 3], [268, -15.6, 4], [262, -24.4, 3], [236, -24.6, 3], [229, -19.2, 3], [204.6, -19.2, 2]];
  k.add(both({
    edge: house, round: 1.8, lines: crownLines(17.2, [0.2, 0.8, 1.8, 3.2, 5.2]),
    left: [
      { to: crown(17.2, 18.2, 7.4) },
      // the front half stands a little proud, cut off on a slant
      { on: area([[190, 60], [282, 60], [262, -12], [244, -40], [190, -40]]), by: 0.8, wall: 1, climb: 'round' },
    ],
  }));
  // open back end, with the stop at the end of the rods inside
  k.side([[305.4, 9], [306.2, 9], [306.2, -9], [305.4, -9]], 26, { slot: 'dark', bevel: 0 });
  k.tube(300, 306.8, 8.4, { y: 0.4, slot: 'brass' });
  // release button sitting in a dark gap
  const button = [[244, -12.6, 1], [262, -12.6, 2], [266, -18, 2], [262, -23.4, 2], [244, -23.4, 1]];
  for (const s of [1, -1]) {
    k.side(button.map(([x, y, r]) => [x + (x < 255 ? -0.7 : 0.7), y + (y > -18 ? 0.7 : -0.7), r]), 1, { slot: 'dark', bevel: 0, z: s * 19 });
    k.side(button, 2.8, { slot: 'body', bevel: 0.9, z: s * 19.6 });
  }
  // two flat rods with a groove down each
  for (const s of [1, -1]) {
    k.box(292, 364, -19.2, -6.6, s * 9.2 - 2, s * 9.2 + 2, 'brass', 0.6);
    k.box(306, 356, -13.4, -12.2, s * 11.3 - 0.2, s * 11.3 + 0.2, 'dark', 0.1);
  }
  // butt: smooth in front, chequered at the back and round the rear edge
  const butt = [[353.2, 5, 6], [358, 12.8, 4], [392, 14.4, 4], [397.6, 9, 3], [397.6, -92, 3], [393, -97.8, 4], [370, -97.6, 4], [365.6, -92, 3], [354.6, -24, 4]];
  k.add(both({ edge: butt, round: 2.2, left: [{ to: 18.6 }, { on: area([[371.6, 40], [420, 40], [420, -120], [371.6, -120]]), by: -0.8, wall: 0.6, climb: 'flat' }] }));
  const studs = [];
  for (let i = 0; i < 27; i++) for (let j = 0; j < 7; j++) {
    const [x, y] = [374.6 + j * 3.6, 9.6 - i * 3.8];
    if (y < -94 || x > 396.6) continue;
    for (const s of [1, -1]) studs.push([x, y, s * 17.8, 'z', s]);
  }
  for (let i = 0; i < 27; i++) for (let j = 0; j < 9; j++) {
    const [y, z] = [9.6 - i * 3.8, -14.4 + j * 3.6];
    if (y < -94) continue;
    studs.push([397.4, y, z, 'x', 1]);
  }
  pyramids(k, studs, 3, 1.3);
  k.pin(378, -4, 0.9, 18.4, 18.9, 'dark');
}

/** Rounded triangle standing on its base, centred on (x, y). */
const triangle = (x, y, r, round = 3) => [90, 210, 330].map((a) => [x + r * Math.cos((a * PI) / 180), y + r * Math.sin((a * PI) / 180), round]);

/** Ribs across a straight edge from a to b, `n` of them, standing out by `rise`. */
function edgeRibs(k, [ax, ay], [bx, by], n, half, slot = 'body', rise = 1.2) {
  const a = Math.atan2(by - ay, bx - ax);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const m = new THREE.Matrix4().makeTranslation(ax + (bx - ax) * t, ay + (by - ay) * t, 0).multiply(new THREE.Matrix4().makeRotationZ(a));
    k.box(-0.9, 0.9, -rise, rise, -half, half, slot, 0.4).applyMatrix4(m);
  }
}

/** Two-way folding stock: skeleton arm on a hinge, slanted cheek bar, brace-like butt. */
function dualfold(k) {
  railClamp(k, { top: 16, bottom: -22, depth: 12, half: 14, knuckle: { x: 244.4, r: 6.6, y0: -18, y1: 14.6 } });
  k.box(249.6, 265, -16.6, 8, -8.8, 8.8, 'body', 2.2);
  // arm: flat bar standing on edge, three windows
  const hex = (a, b) => [[a, -4.4, 0.8], [a + 3.8, 1, 0.8], [b - 3.8, 1, 0.8], [b, -4.4, 0.8], [b - 3.8, -9.8, 0.8], [a + 3.8, -9.8, 0.8]];
  k.add(both({ edge: [[262, 6.2, 1.2], [402, 6.2, 1], [402, -14.2, 1], [262, -14.2, 1.2]], holes: [hex(279.6, 295.4), hex(309.4, 363.2), hex(379.6, 394)], round: 1, left: [{ to: 4.4 }] }));
  // triangle knobs carry the cheek bar
  for (const [x, y] of [[304.4, -1.8], [370.2, -2.8]]) {
    for (const s of [1, -1]) {
      k.side(triangle(x, y, 8.4), 3.4, { z: s * 6.2, bevel: 1.1 });
      k.pin(x, y, 2.1, s * 7.6, s * 8.2, 'steel');
    }
  }
  k.box(299, 309, 4, 15.6, -3.4, 3.4, 'body', 1);
  const cheek = [[268.4, 25.6, 2.2], [390.4, 7.4, 1.6], [388.6, 4.2, 1], [268, 19.4, 2]];
  k.add(both({ edge: cheek, round: 1.4, left: [{ to: 12.4 }] }));
  for (let i = 0; i < 9; i++) {
    const x = 274 + i * 3.4;
    const y = 25.6 - (x - 268.4) * (18.2 / 122);
    k.box(x - 0.8, x + 0.8, y - 1, y + 0.9, -11, 11, 'body', 0.4).applyMatrix4(rotZ(-8.5, x, y));
  }
  // butt
  const butt = [
    [397.4, 8.4, 2], [405.6, 10.6, 2], [408.6, 18.4, 2], [433.8, 18.2, 4], [441.6, 9.4, 4], [446.8, 3, 3], [451.8, -2, 3], [452, -8, 3],
    [444.6, -50.8], [442, -59], [431.2, -87.6, 4], [424.4, -88.8, 3], [412.6, -88.4, 3], [408.8, -85, 2], [408.8, -72.8, 2], [413, -67.6, 3], [415, -32, 4], [406.2, -21.8, 5], [397.4, -15.6, 2],
  ];
  k.add(both({
    edge: butt, round: 1.8, holes: [slot([421.4, -38], [418.6, -64], 5)],
    left: [{ to: 16.4 }, { on: area([[384, 13.6], [440, 13.6], [440, 40], [384, 40]]), by: -1, wall: 0.8, climb: 'round' }],
  }));
  for (let i = 0; i < 8; i++) k.box(-0.9, 0.9, -1, 1, -13, 13, 'body', 0.4).applyMatrix4(rotZ(35, 413 + i * 2.7, 18.2).multiply(new THREE.Matrix4().makeTranslation(413 + i * 2.7, 18.2, 0)));
  edgeRibs(k, [451, -14], [433, -84], 16, 14.4);
  qdCup(k, 433.4, -18.6, 16.4, { r: 6.6 });
  for (const s of [1, -1]) k.pin(446, -2.6, 3.4, s * 15.8, s * 17, 'dark');
}

/** Skeleton folding stock: windowed bar that cranks up into a block, thin upright butt with a heel. */
function skelfold(k) {
  railClamp(k, { top: 16, bottom: -32, depth: 12, half: 14, knuckle: { x: 244.4, r: 7.2, y0: -30, y1: 20 } });
  const par = (a, b) => [[a + 3.4, 16.2, 1.4], [b + 3.4, 16.2, 1.4], [b, 6.6, 1.4], [a, 6.6, 1.4]];
  const arm = [[249, 19.6, 2], [378.6, 19.6, 6], [398.4, 37, 3], [410, 40.6, 1], [410, 24, 1], [402.4, 21.4, 4], [388.4, 3.2, 6], [249, 3.2, 2]];
  k.add(both({
    edge: arm, round: 1.2,
    holes: [par(272.8, 290), par(299, 319.6), par(331.4, 352.2), [[383.4, 9.8, 1.4], [389.8, 9.8, 1.4], [401.4, 24.2, 1.4], [397.4, 30, 1.4]]],
    left: [{ to: 5.6 }],
  }));
  // cap on top of the butt, the upright butt and its heel
  k.box(405.6, 437.4, 23, 44.6, -13.8, 13.8, 'body', 4.2);
  for (const s of [1, -1]) k.pin(431, 34, 2.4, s * 13.4, s * 14, 'dark');
  const butt = [[407.6, 24, 1], [424, 24, 1], [423.6, -44, 8], [429.6, -60, 4], [429.8, -67.6, 2], [421, -68, 3], [413.4, -56, 8], [407.6, -44, 4]];
  k.add(both({
    edge: butt, round: 1.4,
    holes: [slot([415.8, 2], [415.6, -14.6], 5.2), slot([415.4, -22.4], [415.2, -40.4], 5.2), circle(415.8, 13.6, 2.2), circle(425.2, -63.6, 1.6, 12)],
    left: [{ to: 11.4 }],
  }));
}

/** Folding stock with a telescoping tube: polymer body with a hooked toe, rubber pad. */
function telefold(k) {
  // the hinge is black metal whatever colour the body is
  railClamp(k, { top: 12.4, bottom: -28, depth: 9.4, half: 13.4, slot: 'steel' });
  // hinge: link up to the tube, long barrel hanging below
  k.box(234.6, 262, -6, 12.4, -9.4, 9.4, 'steel', 2);
  k.post(244.2, -5, 7.4, -58, -4, 'steel');
  for (const y of [-58, -40, -22]) k.post(244.2, -5, 7.9, y, y + 2.4, 'dark');
  k.post(244.2, -5, 3, -60.6, -57, 'steel');
  const tube = [[-8.6, 10, 3], [8.6, 10, 3], [8.6, -7.4, 3], [-8.6, -7.4, 3]];
  k.along(tube, 258, 300, { slot: 'steel', bevel: 0.6 });
  // body
  const top = (x) => 17.6 + Math.max(0, x - 290) * 0.096;
  const rear = [[429.4, -3.3], [426.3, -18.9], [423.4, -33.8], [420.2, -53.7], [417.3, -64.8], [414.7, -79.1], [412.4, -90]];
  const edge = [
    [283.8, 14.6, 3], [290, 17.6, 4], [398, 28.8], [418.8, 29.2, 6], [427.4, 22.4, 6], [430.9, 12, 4], ...smooth(...rear),
    [409, -94.6, 4], [396.6, -98.3, 6], [379.2, -100.9, 6], [368.2, -93.4, 5], [364.6, -85, 4], [375, -68, 5], [351.3, -41, 6], [342.6, -37.6, 4], [327, -36.7, 4], [311.9, -20.9, 4], [291, -22.2, 4], [283.8, -19.5, 3],
  ];
  k.add(both({
    edge, round: 1.8, holes: [slot([367.4, -40], [380.6, -55.4], 6)], lines: crownLines(top, [0.2, 0.8, 1.8, 3.2, 5, 7]),
    left: [
      { to: crown(top, 17.8, 7.6) },
      // stepped panel along the flank, rising to the rear
      { on: area([[270, -17.4], [300, -15.8], [440, 3.4], [440, 60], [270, 60]]), by: 0.9, wall: 0.8, climb: 'round' },
      { on: area([[318, -29, 4], [362, -19.6, 4], [396, -26, 6], [394, -46, 4], [372, -66, 4], [357, -46, 4]]), by: 0.9, wall: 0.8, climb: 'round' },
      { on: area(slot([351.6, -2.2], [372, -4.6], 5.2)), by: -2.4, wall: 0.7, climb: 'round' },
      { on: area(slot([397.4, 8.6], [411.4, 10.2], 4.6)), by: -2.4, wall: 0.7, climb: 'round' },
    ],
  }));
  qdCup(k, 403, -16, 17.4, { r: 6.4 });
  // rubber pad down the back
  const pad = [...rear.map(([x, y]) => [x - 8.6, y, SMOOTH]).reverse(), [421.6, 26.6, 4], [427.2, 22.6, 5], [430.9, 12, 4], ...smooth(...rear), [412.8, -94.6, 4], [403, -94.6, 2]];
  k.add(both({ edge: pad.map(([x, y, r]) => [x + 0.6, y, r]), round: 1.8, left: [{ to: 17.4 }] }), 'rubber');
  edgeRibs(k, [431.4, 8], [413.4, -88], 22, 15.6, 'rubber', 0.9);
}

/** Low folding stock for masks: the arm drops away from the face to a triangulated butt. */
function visor(k) {
  railClamp(k, { top: 12.4, bottom: -28, depth: 12, half: 13.6, knuckle: { x: 243.4, r: 6.8, y0: -26, y1: 11 } });
  const edge = [
    [251, 8, 3], [263.9, 11.8, 3], [272.2, 5.2, 4], [309.9, -66.8, 9], [322, -77.4, 6], [370.1, -74.2, 6], [380.5, -68.5, 5], ...smooth([393.1, -38.9], [398.1, -25.8]),
    [402.8, -17.2, 3], [420, -15.4, 2], [420, -127.6, 2], [416.4, -126.2, 3], [316.3, -95.8, 10], [299, -83.7, 8], [294, -76.8, 6], [258.2, -8.5, 4], [251, -6, 3],
  ];
  const holes = [
    [[402.4, -44, 2], [409.4, -34.6, 2], [409.4, -51.2, 2]],
    [[374.4, -97.6, 3], [394.6, -78.4, 3], [397.4, -102.8, 3]],
    slot([404.2, -80.6], [404.2, -105], 3.4),
    [[331.4, -88.6, 2], [366.6, -83.6, 3], [362.6, -96.4, 3]],
  ];
  k.add(both({
    edge, holes, round: 1.4,
    left: [
      { to: 8.4 },
      { on: area(slot([262, -4], [300.6, -68.4], 5.4)), by: -2.4, wall: 0.7, climb: 'round' },
      // the butt end is wider
      { on: area([[392, 40], [440, 40], [440, -140], [392, -140]]), to: 15.6, wall: 3 },
    ],
  }));
  edgeRibs(k, [393.6, -37], [403.4, -17.6], 7, 7.4, 'body', 1);
  qdCup(k, 413, -63, 15.6, { r: 5.4 });
  // thick rubber pad with two cut-outs
  const pad = [[419.4, -14, 2], [436, -13.4, 3], [443.6, -17, 3], ...smooth([441.9, -27.5], [439.5, -37], [437.2, -56.6], [436.6, -90], [435.6, -112]), [434.6, -122, 4], [429.6, -128.6, 4], [419.4, -128, 2]];
  k.add(both({
    edge: pad, round: 2.4,
    holes: [[[430.4, -22, 2], [435.4, -22, 2], [434.4, -32, 2], [430.4, -32, 2]], [[429.4, -110, 2], [434, -110, 2], [433.2, -121, 2], [429.4, -121, 2]]],
    left: [{ to: 17.6 }],
  }));
  edgeRibs(k, [441, -36], [435.8, -108], 18, 15.8, 'rubber', 0.9);
}

export const stocks = { carbine, frame, fixed, pdw, le, sniper, riser, comb, bagrest, marksman, flatrod, dualfold, skelfold, telefold, visor };
export const adapters = { rail: railAdapter };
