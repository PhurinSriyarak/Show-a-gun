// Original display models, drawn by code. They are visual stand-ins for an
// airsoft configurator: outer shapes only, no internals and no real tolerances.
import * as THREE from 'three';
import { fromEdges, rotZ, sectionAt } from './kit.js';
import { reachAt } from './handguards.js';

const { PI } = Math;

/* ---------- barrels ---------- */

function barrel(k, len, { fluted } = {}) {
  const gas = len > 380 ? -265 : -175;
  k.turn([[4, 0], [4, 12.5], [-40, 12.5], [-52, 10.5], [gas + 10, 10], [gas - 14, 9.4], [-len + 18, 9.4], [-len + 16, 7], [-len, 7], [-len, 0]]);
  k.tube(gas - 12, gas + 12, 13);
  k.box(gas - 11, gas + 11, 4, 20, -6, 6);
  k.tube(gas, 2, 2.4, { y: 16.4, seg: 14, slot: 'bolt' });
  if (fluted) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2;
      const g = k.box(-len + 30, gas - 22, -1.6, 1.6, 9, 11.2, 'body', 1);
      g.rotateX(a);
    }
  }
}

export const barrels = {
  b10: (k) => barrel(k, 267),
  b12: (k) => barrel(k, 318),
  b14: (k) => barrel(k, 368),
  b16: (k) => barrel(k, 406, { fluted: true }),
  b18: (k) => barrel(k, 457, { fluted: true }),
};

// x = 0 is the end of the barrel
export const muzzles = {
  birdcage(k) {
    k.tube(-2, 14, 10.8);
    for (const a of [0, PI]) {
      const g = k.box(2, 11, 9.4, 11.2, -5, 5, 'body', 0.4);
      g.rotateX(a + PI / 2);
    }
    k.pipe(-36, -30, 11, 6.2);
    k.tube(-31, 0, 5.4, { slot: 'dark' });
    // closed floor, five open slots above
    for (let i = 0; i < 9; i++) {
      const top = i < 6;
      const a = top ? -PI * 0.62 + (i / 5) * PI * 1.24 : PI * 0.82 + ((i - 6) / 2) * PI * 0.36;
      const g = k.box(-32, 0, 6.6, 10.9, top ? -2 : -4, top ? 2 : 4, 'body', 1);
      g.rotateX(a);
    }
    k.pipe(13, 16.5, 11.6, 8, { slot: 'steel' });
  },
  brake(k) {
    k.tube(-2, 15, 11);
    const face = [[-12.5, -11, 5], [12.5, -11, 5], [12.5, 11, 5], [-12.5, 11, 5]];
    [[-13, 7], [-27, 7], [-42, 8]].forEach(([x, w]) => k.along(face, x, x + w, { bevel: 1.2 }));
    k.tube(-42, 0, 6.5);
    for (const s of [1, -1]) k.box(-42, 0, s > 0 ? 7 : -11, s > 0 ? 11 : -7, -8, 8, 'body', 1.6);
    for (let i = 0; i < 3; i++) k.post(-31 + i * 14, 0, 1.7, 10.6, 11.2, 'dark');
    k.tube(-42.4, -40.8, 4.2, { slot: 'dark' });
    k.pipe(14, 17.5, 11.6, 8, { slot: 'steel' });
  },
  can(k) {
    // smooth body between two machined ends
    k.turn([[-138, 18], [-136, 19.2], [-10, 19.2], [-8, 18]], { seg: 64 });
    k.turn([[-8, 17], [-7, 18.6], [14, 18.6], [16, 15], [16, 9]], { seg: 64 });
    for (let i = 0; i < 12; i++) {
      const g = k.box(-5, 12, 17.6, 19.5, -2.6, 2.6, 'body', 0.8);
      g.rotateX((i / 12) * 2 * PI);
    }
    k.turn([[-158, 7], [-158, 15], [-155, 17.6], [-140, 17.6], [-138, 16.4]], { seg: 64 });
    for (let i = 0; i < 8; i++) {
      const g = k.box(-158.6, -150, 13.6, 18.2, -1.5, 1.5, 'dark', 0.3);
      g.rotateX((i / 8) * 2 * PI);
    }
    k.tube(-158.3, -150, 5.6, { slot: 'dark' });
    k.box(-96, -58, 2.6, 3.6, 18.6, 19.1, 'steel', 0.2);
    k.box(-96, -72, -0.4, 0.4, 18.8, 19.35, 'steel', 0.2);
  },
  short(k) {
    k.along(
      [[-9, -19, 2], [9, -19, 2], [19, -9, 2], [19, 9, 2], [9, 19, 2], [-9, 19, 2], [-19, 9, 2], [-19, -9, 2]],
      -92, 12, { bevel: 2.4 },
    );
    k.pipe(-95, -90, 12, 5.5, { slot: 'steel' });
    k.tube(-94, -89, 5.6, { slot: 'dark' });
    for (let a = 0; a < 4; a++) {
      for (let i = 0; i < 4; i++) {
        const g = k.side([[-82 + i * 19, -5, 2], [-74 + i * 19, 5, 2], [-65 + i * 19, 5, 2], [-73 + i * 19, -5, 2]], 1.6, { z: 18.6, slot: 'dark', bevel: 0.3 });
        g.rotateX((a * PI) / 2);
      }
    }
  },
  tip(k) {
    k.turn([[12, 8], [12, 10.5], [-4, 11.5], [-30, 11.5], [-33, 9.5], [-33, 6], [-30, 5]], { slot: 'orange' });
    k.tube(-31, -28, 5.4, { slot: 'dark' });
  },
  linear(k) {
    // stacked blast rings with a ported front section
    k.turn([[16, 8], [16, 11], [13, 12.5], [4, 12.5], [0, 17]]);
    for (let i = 0; i < 4; i++) {
      const x = -1 - i * 13;
      k.turn([[x, 12], [x, 16.6], [x - 1, 17.6], [x - 9.6, 17.6], [x - 10.6, 16.6], [x - 10.6, 12]], { seg: 56 });
      k.tube(x - 13.2, x, 14.6);
      for (const s of [1, -1]) k.pin(x - 5.4, 0, 2, s * 16, s * 17.9, 'dark');
    }
    k.turn([[-52, 12], [-52, 17], [-54, 18], [-84, 18], [-87, 16], [-87, 12.5], [-80, 12.5]], { seg: 56 });
    for (let a = 0; a < 6; a++) for (let i = 0; i < 4; i++) for (const d of [-0.13, 0.13]) {
      const g = k.pin(-60 - i * 6, 0, 1.7, 16.5, 18.3, 'dark');
      g.rotateX((a * PI) / 3 + d);
    }
    k.tube(-84, -78, 12.4, { slot: 'dark' });
  },
  dimple(k) {
    // dimpled tube with a notched quick-detach collar
    k.turn([[-140, 8], [-140, 16], [-137, 18.4], [-10, 18.4], [-8, 17]], { seg: 64 });
    for (let i = 0; i < 18; i++) for (let a = 0; a < 14; a++) {
      const g = k.pin(-131 + i * 6.6, 0, 2.35, 17.2, 18.55, 'dark');
      g.rotateX(((a + (i % 2) / 2) / 14) * 2 * PI);
    }
    k.turn([[-9, 16], [-8, 20], [-4, 21], [12, 21], [15, 18.5], [15, 10]], { seg: 64 });
    for (let a = 0; a < 10; a++) {
      const g = k.box(-6, 13, 19.4, 22, -3.6, 3.6, 'body', 1);
      g.rotateX((a / 10) * 2 * PI);
    }
    k.tube(-140.4, -134, 6, { slot: 'dark' });
  },
  prong(k) {
    k.tube(-4, 15, 11);
    k.knurl(0, 4, 10.6, 18, { size: 1.6 });
    for (let i = 0; i < 3; i++) {
      k.moved(new THREE.Matrix4().makeRotationX((i / 3) * 2 * PI + PI / 3), (q) => {
        q.side([[-50, 6, 1], [-46, 11, 3], [-2, 11, 2], [-2, 4], [-8, 4, 3]], 11, { bevel: 1.6 });
      });
    }
    k.tube(-6, -3, 6, { slot: 'dark' });
    k.pipe(14, 17.5, 11.6, 8, { slot: 'steel' });
  },
  tracer(k) {
    k.turn([[14, 9], [14, 14], [12, 16], [-66, 16], [-70, 14], [-70, 8]], { seg: 56 });
    k.knurl(-34, 2, 15.8, 40, { size: 1.5 });
    for (const x of [6, -38, -62]) k.turn([[x - 1, 15], [x, 16.8], [x + 3, 16.8], [x + 4, 15]], { seg: 56 });
    k.pipe(-72, -64, 12.6, 8, { slot: 'orange' });
    k.tube(-69, -66, 8.2, { slot: 'lamp' });
    k.pin(-50, 0, 4, 14, 17, 'rubber');
    k.box(-56, -44, -0.8, 0.8, 15.9, 16.4, 'white', 0.2);
  },
};

// Grips are drawn standing upright, the way shops photograph them: (0, 0) is the
// top front corner, x runs to the rear. `seat` leans them back and puts that
// corner behind the trigger guard, so the top edge ends up level with the
// underside of the receiver.
function seat(k, rake, draw) {
  const m = new THREE.Matrix4().makeTranslation(146.5, -47.6, 0).multiply(new THREE.Matrix4().makeRotationZ((rake * PI) / 180));
  k.moved(m, draw);
}

/** Dark hollow that takes the receiver: open on top and down the front. */
function hollow(k, path) {
  const edge = (i, side) => {
    const [x, y, tilt, front, rear] = path[i];
    const r = (tilt * PI) / 180;
    const u = side < 0 ? -front : rear;
    return [x + Math.cos(r) * u, y + Math.sin(r) * u];
  };
  const [a, b, c, d] = [edge(0, 1), edge(0, -1), edge(1, -1), edge(2, -1)];
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const strip = (p, q, width) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len]; // points out of the grip
    const off = (pt, h) => [pt[0] + n[0] * h, pt[1] + n[1] * h];
    k.side([off(p, 0.25), off(q, 0.25), off(q, -2), off(p, -2)], width, { slot: 'dark', bevel: 0 });
  };
  strip(mix(a, b, 0.94), mix(a, b, 0.14), 18);
  strip(c, mix(c, b, 0.84), 11.6);
  strip(mix(c, d, 0.5), c, 11.6);
}

/** Parting line and battery-door style plate at the foot of a grip. */
function footPlate(k, sections, half = 15) {
  const [x, y, tilt, front, rear] = sections[sections.length - 1];
  const r = (tilt * PI) / 180;
  const ring = (d, g, h) => [x + Math.sin(r) * d, y - Math.cos(r) * d, tilt, front + g, rear + g, h, 3.4];
  k.loft([ring(-0.6, -1, half - 1), ring(0.7, -1, half - 1)], { slot: 'dark', steps: 1 });
  k.loft([ring(0.6, -0.2, half), ring(3.2, -0.2, half), ring(4.4, -2, half - 2)], { steps: 2 });
}

/** Collar open at the front: a wall round the back and both sides, its front edges spreading into two beaks. */
function collarRings(levels, hem) {
  const rows = (levels.length - 1) * 5;
  return Array.from({ length: rows + 1 }, (_, i) => {
    const [fx, fy, rx, ry, half, gap, share] = sectionAt(levels, i / rows);
    const floor = 4.4 + (i / rows) * 1.6;
    const waist = fx + (rx - fx) * 0.5;
    const line = []; // left half, rear to front
    for (let j = 0; j <= 14; j++) {
      const a = (j / 14) * (PI / 2);
      line.push([waist + (rx - waist) * Math.cos(a) ** 0.56, half * Math.sin(a) ** 0.56]);
    }
    for (let j = 1; j < 8; j++) line.push([waist + (fx + 1.8 - waist) * (j / 7), half]);
    line.push([fx + 0.6, half - 0.5], [fx, half - 1.6], [fx, gap + 0.8], [fx + 0.8, gap]);
    for (let j = 1; j <= 4; j++) line.push([fx + 0.8 + (floor - fx - 0.8) * (j / 4), gap]);
    const all = [...line, ...line.slice(1).reverse().map(([x, z]) => [x, -z])];
    return all.map(([x, z]) => {
      const u = (x - fx) / (rx - fx);
      return [x, fy + (ry - fy) * u + share * sectionAt(hem, u)[0], z];
    });
  });
}

/** Rubber ring around the foot of a grip for the edge of the hand to rest on. */
function palmRing(k) {
  const oval = (a, b, n = 48) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * PI;
    const e = 2 / 2.5;
    return [Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** e * a, Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** e * b];
  });
  // drawn flat, then laid across the grip: tipped up at the back, its walls leaning like the grip
  const lie = (6 * PI) / 180;
  const along = new THREE.Vector3(Math.cos(lie), Math.sin(lie), 0);
  const down = new THREE.Vector3(0.34, -0.94, 0);
  const m = new THREE.Matrix4().makeBasis(along, new THREE.Vector3(0, 0, 1), down).setPosition(58, -100.5, 0);
  k.moved(m, (q) => {
    q.side(oval(44, 27.5), 18, { slot: 'rubber', bevel: 3.4, rings: 6, holes: [oval(33.5, 16.6)] });
  });
  // pad at the back that meets the grip
  k.side([[75, -89, 3], [77.6, -85.4, 3], [84, -84.8, 5], [94, -88.4, 5], [92, -95], [77, -97]], 14, { slot: 'rubber', bevel: 3, rings: 4 });
  // clamp screw on the left, its nut on the right
  k.moved(at(51, -101), (q) => {
    q.pin(0, 0, 4.6, 26.4, 27.6, 'dark');
    q.bolt(0, 0, 26.6, 3.2);
    q.side(Array.from({ length: 6 }, (_, i) => [4.4 * Math.sin((i * PI) / 3), 4.4 * Math.cos((i * PI) / 3)]), 1.2, { slot: 'dark', bevel: 0, z: -27 });
  });
}

/** Ribs wrapped across part of a loft. */
function ribs(k, p, { t0, t1, count, arc, grow = 0.9, slot = 'body', fill = 0.5, cols = 12 }) {
  const step = (t1 - t0) / count;
  for (let i = 0; i < count; i++) k.patch(p, { t0: t0 + i * step, t1: t0 + (i + fill) * step, arcs: Array.isArray(arc[0]) ? arc : [arc], slot, rows: 3, cols, grow });
}

const ergoPath = fromEdges([
  [[0, 0], [34.2, -11.1], 13.6, 4.6], [[-5, -14], [33, -18.5], 14, 4], [[-10.5, -26], [32.4, -28], 14.3, 3.6], [[-8, -34], [33, -37.5], 14, 3.2],
  [[-6.8, -45], [35.4, -48], 14.6, 3], [[-6.8, -60], [38.6, -62], 15.6, 2.9], [[-7.2, -78], [40.6, -77.5], 16, 2.9], [[-8.4, -90], [41.2, -89], 16, 3],
  [[-12.2, -96.5], [41, -94], 16, 3.2], [[-14.4, -101], [40.2, -97.5], 15.4, 3.4],
]);
// measured off the straight-grip photo: 44 mm deep for 111 mm of height
const straightPath = fromEdges([
  [[0, 0], [33, -16], 13.6, 5], [[-8, -12.5], [32.6, -25], 14, 4.4], [[-16.2, -25], [32.1, -33.5], 14.4, 4], [[-13, -33], [32.1, -41], 14.6, 3.8],
  [[-11.8, -42], [32.3, -48.5], 14.8, 3.8], [[-11.7, -60], [32.6, -62], 15, 3.8], [[-11.9, -80], [32.9, -80], 15, 3.8], [[-12.2, -97], [33, -97], 15, 3.8],
  [[-15.4, -102.5], [33.2, -102.5], 15, 3.8], [[-17.6, -107], [33.2, -107], 14.8, 3.8], [[-15.6, -110.5], [32, -110.5], 13.6, 4],
]);
const tailPath = fromEdges([
  [[0, 0], [35, -9.4], 13.8, 4.6], [[-5, -13], [35, -17], 14.2, 4], [[-10.4, -25], [35, -27], 14.8, 3.4], [[-8.6, -34], [36, -37], 15.4, 3],
  [[-8, -48], [38.4, -50], 16.2, 2.8], [[-8.6, -66], [40.6, -67], 16.8, 2.8], [[-9.6, -82], [41.6, -82], 16.6, 2.9], [[-11, -94], [41.4, -93.5], 16, 3.1], [[-11.4, -99], [40.4, -98], 15.2, 3.4],
]);
const a2Path = fromEdges([
  [[0, 0], [31, -16.5], 12.8, 4.6], [[-6.8, -13], [31, -24], 13, 4], [[-12.6, -24.6], [30.8, -33], 13.2, 3.4], [[-7.4, -33], [31.2, -40.5], 13.2, 2.9],
  [[-5.6, -42], [32, -48], 13.4, 2.7], [[-8, -49.5], [32.8, -54.5], 13.6, 2.6], [[-12.2, -55.5], [33.4, -59.5], 13.6, 2.6], [[-8.2, -62], [34, -65], 13.6, 2.6],
  [[-6.8, -71], [34.8, -73], 13.8, 2.7], [[-7.2, -86], [36.4, -86.5], 14, 2.8], [[-8, -97], [37.4, -96], 14, 3], [[-7.6, -102], [36.8, -101], 13.4, 3.2],
]);

// Sniper grip, traced as it sits on the gun: smooth collar with a beak, then the
// textured body with a palm swell and two finger ledges, down through the ring.
// collar levels: front x, y, rear x, y, half width, half width of the channel in front, share of the hem's curve
const matchCollar = [
  [0, 0, 36.6, 0, 14, 9.4, 0], [-0.4, -10, 36, -10.1, 14, 9.6, 0], [-0.7, -18.5, 37.8, -16.6, 15, 10.2, 0.2], [-1, -23, 39.6, -19.6, 16.2, 11, 0.45],
  [-3.6, -26.8, 41, -21.8, 17.2, 12, 0.7], [-6.4, -30, 42.2, -23.4, 18, 13, 0.9], [-6.2, -32.4, 42.8, -24.3, 18.3, 13.2, 1],
];
// how far the hem dips below (or rises above) a straight line, front to rear
const matchHem = [0, -0.7, -2.3, -3.9, -2.4, -0.3, 1.2, 1.9, 1.7, 0.9, 0].map((v) => [v]);
const matchPath = fromEdges([
  [[5, -26], [33, -19], 12.5, 2.9],
  [[5.4, -34.2], [42.4, -23.7], 17.2, 2.7],
  [[9.3, -40], [49.7, -32.4], 18.6, 2.6],
  [[10.2, -45.9], [55.9, -41.5], 20.6, 2.5],
  [[10.4, -49.1], [58, -49.2], 21.6, 2.5],
  [[13.3, -52.7], [59.4, -54.3], 21.8, 2.5],
  [[15.9, -59.2], [62.2, -61.6], 21, 2.5],
  [[16.4, -65.8], [66.3, -69.4], 19.2, 2.6],
  [[16.6, -68.7], [68.2, -72.9], 18.4, 2.6],
  [[19.5, -71.8], [69.6, -76.2], 17.9, 2.7],
  [[22.6, -78.1], [71.8, -81.3], 17.4, 2.7],
  [[25.6, -88.3], [74.3, -88.4], 17, 2.7],
  [[28.1, -99.4], [76.9, -97], 16.8, 2.7],
  [[30.6, -111.6], [80.2, -107.6], 16.6, 2.7],
]);

export const grips = {
  ergo(k) {
    seat(k, 18, (q) => {
      const p = ergoPath;
      q.loft(p);
      hollow(q, p);
      // raised side panel with rows of studs, pebbled front strap
      q.patch(p, { slot: 'body', t0: 0.36, t1: 0.95, arcs: [[22, 128], [232, 338]], grow: 0.5 });
      q.studs(p, { t0: 0.4, t1: 0.92, span: [-0.5, 0.86], rows: 21, cols: 12, grow: 0.7 });
      q.patch(p, { t0: 0.33, t1: 0.9, arcs: [[141, 219]], grow: 0.6 });
      footPlate(q, p, 15.2);
    });
  },
  standard(k) {
    seat(k, 28, (q) => {
      const p = a2Path;
      q.loft(p, { steps: 6 });
      hollow(q, p);
      q.patch(p, { t0: 0.4, t1: 0.95, arcs: [[44, 124], [236, 316]], grow: 0.5 });
      ribs(q, p, { t0: 0.36, t1: 0.95, count: 15, arc: [-28, 28], grow: 0.6, cols: 8 });
      q.loft([[14.6, -101.6, 1, 21.4, 21.2, 13.2, 3.2], [14.6, -103, 1, 20.4, 20.2, 12.2, 3.2]], { slot: 'dark', steps: 1 });
    });
  },
  skeleton(k) {
    seat(k, 22, (q) => {
      q.side(
        [[0, 0, 1], [33, -13.3, 2], [32.6, -28, 10], [34, -50, 14], [39, -96, 5], [37, -102, 4], [-11, -102, 5], [-13, -96, 4], [-7, -87, 8], [-6, -42, 10], [-10.6, -27, 2], [-6, -14]],
        24, { bevel: 2.6, holes: [
          [[1.5, -31, 4], [25, -29, 4], [26, -47, 4], [1, -50, 4]],
          [[1, -57, 4], [26.5, -54, 4], [29, -71, 4], [0.5, -74, 4]],
          [[0, -81, 4], [30, -78, 4], [32, -94, 4], [-3, -95, 4]],
        ] },
      );
      q.side([[29, -22, 2], [33.4, -24, 4], [35, -50, 12], [41, -95, 4], [36, -97, 3], [31, -50, 12]], 27.4, { slot: 'rubber', bevel: 2.6 });
      for (let i = 0; i < 12; i++) {
        const y = -30 - i * 5.4;
        const x = 33.6 + Math.max(0, i - 3) * 0.7;
        q.box(x - 3, x + 1.5, y - 1.5, y + 1.5, -10.6, 10.6, 'rubber', 1.2);
      }
      for (const s of [1, -1]) q.bolt(5, -9, s * 12, 2.4);
    });
  },
  slotted(k) {
    seat(k, 18, (q) => {
      const p = ergoPath.map(([x, y, a, f, r, h]) => [x, y, a, f, r - 0.6, h - 0.8, 4.4]);
      q.loft(p);
      hollow(q, p);
      // cooling cuts follow the body from the side round to the back
      for (let i = 0; i < 9; i++) {
        const t = 0.4 + i * 0.057;
        q.patch(p, { slot: 'dark', t0: t, t1: t + 0.026, arcs: [[6, 116], [244, 354]], grow: 0.12, rows: 2, cols: 20 });
      }
      ribs(q, p, { t0: 0.36, t1: 0.88, count: 10, arc: [158, 202], grow: 0.7, cols: 6 });
      footPlate(q, p, 14.6);
    });
  },
  stippled(k) {
    seat(k, 18, (q) => {
      const p = ergoPath.map(([x, y, a, f, r, h, sq]) => [x, y, a, f, r, h + 0.5, Math.min(sq, 3.2)]);
      q.loft(p);
      hollow(q, p);
      q.patch(p, { t0: 0.33, t1: 0.95, arcs: [[-20, 170], [190, 340]], cols: 40, rows: 34, grow: 0.6 });
      footPlate(q, p, 15.4);
    });
  },
  straight(k) {
    seat(k, 25.7, (q) => {
      q.loft(straightPath);
      hollow(q, straightPath);
      // moulded-in storage door at the foot
      q.box(-1, 14, -111.2, -106.4, -13.6, 13.6, 'dark', 0.4);
      for (let i = 0; i < 3; i++) q.box(-0.4, 13.4, -110.9 + i * 1.6, -109.9 + i * 1.6, -14.6, 14.6, 'body', 0.3);
      q.box(-0.4, 13.4, -111.8, -110.6, -13, 13, 'body', 0.4);
    });
  },
  match(k) {
    seat(k, 0, (q) => {
      q.skin(collarRings(matchCollar, matchHem));
      q.box(4.4, 33, -1, 0.25, -9, 9, 'dark', 0.1);
      q.box(4, 6, -17, 0, -9, 9, 'dark', 0.1);
      q.loft(matchPath, { slot: 'dimple', steps: 6 });
      const [x, y, tilt, front, rear, half, square] = matchPath[matchPath.length - 1];
      q.loft([[x, y + 0.2, tilt, front, rear, half, square], [x + 0.5, y - 1.2, tilt, front - 0.4, rear - 0.4, half - 0.4, square], [x + 0.7, y - 1.9, tilt, front - 1.6, rear - 1.6, half - 1.6, square]], { steps: 2 });
      palmRing(q);
    });
  },
  tail(k) {
    seat(k, 15, (q) => {
      const p = tailPath;
      q.loft(p);
      hollow(q, p);
      ribs(q, p, { t0: 0.36, t1: 0.9, count: 15, arc: [112, 248], grow: 0.7, cols: 20 });
      q.patch(p, { slot: 'body', t0: 0.34, t1: 0.93, arcs: [[26, 98], [262, 334]], grow: 0.45 });
      ribs(q, p, { t0: 0.42, t1: 0.9, count: 12, arc: [-20, 20], grow: 0.5, cols: 8 });
      footPlate(q, p, 15);
    });
    // high tail hugging the back of the receiver
    k.side([
      [168, -47.6], [182.2, -47.6], [183.4, -45.4, 4], [186, -40.6, 5], [190.8, -35.9, 5], [197.6, -33, 5], [203.4, -32.7, 1.4], [204.6, -39, 4],
      [195, -46.6, 10], [188.8, -57, 12], [188, -76, 6], [172, -68],
    ], 26, { bevel: 3.6 });
  },
};

/* ---------- accessories: y = 0 is the rail face ---------- */

const at = (x, y = 0, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z);

/** Rail clamp: body, jaws under the rail lips and one cross bolt or lever. */
function clamp(k, x0, x1, { slot = 'steel', lever: quick } = {}) {
  k.along([[-13, -6.6, 1], [-10.9, -6.6], [-10.9, 0], [10.9, 0], [10.9, -6.6], [13, -6.6, 1], [13, 4, 2], [-13, 4, 2]], x0, x1, { slot });
  const mid = (x0 + x1) / 2;
  if (quick) {
    k.pin(mid + 8, -1.5, 4.6, 12, 18, slot);
    k.side([[mid - 20, -4.6, 2], [mid - 18, 1, 2], [mid + 11, 2.6, 3], [mid + 12, -5.2, 3]], 3.4, { z: 17, slot, bevel: 1 });
  } else {
    k.pin(mid, -2, 5, 12, 16.5, slot);
    k.box(mid - 3.6, mid + 3.6, -2.7, -1.3, 16, 16.9, 'dark', 0.2);
  }
  k.pin(mid, -2, 3.4, -16, -12, slot);
}

const lensPair = (k, x0, x1, r, y, z = 0, front = 'amber') => {
  k.tube(x0, x0 + 1.2, r, { y, z, slot: front });
  k.tube(x1 - 1.2, x1, r, { y, z, slot: 'lens' });
};

/** Coin-edged knob facing sideways. */
function sideKnob(k, x, y, r, z0, z1, slot = 'body') {
  k.pin(x, y, r, z0, z1, slot);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * PI * 2;
    k.pin(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.9, z0 + Math.sign(z1) * 1.4, z1, slot);
  }
  k.box(x - r * 0.62, x + r * 0.62, y - 0.8, y + 0.8, Math.min(z1, z1 + Math.sign(z1) * 0.5), Math.max(z1, z1 + Math.sign(z1) * 0.5), 'dark', 0.2);
}

/** Small caution plate: yellow with a black mark. Sits on the left side. */
function caution(k, x, y, z, w = 13, h = 8) {
  k.box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z, z + 0.5, 'label', 0.2);
  k.side([[x - w * 0.34, y - h * 0.28], [x - w * 0.08, y - h * 0.28], [x - w * 0.21, y + h * 0.3]], 0.5, { z: z + 0.6, slot: 'dark', bevel: 0 });
  for (let i = 0; i < 3; i++) k.box(x + w * 0.04, x + w * 0.42, y - h * 0.26 + i * h * 0.22, y - h * 0.18 + i * h * 0.22, z + 0.4, z + 0.75, 'dark', 0.05);
}

/** Etched-looking lines of text, too small to read on purpose. */
const etched = (k, x, y, z, w, rows = 2) => {
  for (let i = 0; i < rows; i++) k.box(x, x + w * (i % 2 ? 0.66 : 1), y - i * 2.4, y - i * 2.4 + 0.9, z, z + 0.25, 'white', 0.05);
};

function holo(k) {
  clamp(k, -34, 36, { lever: true });
  // base: nose block, long deck, button shelf at the back
  k.side([[-47, 4, 3], [-49, 15, 5], [-42, 25, 5], [-20, 28, 4], [44, 28, 4], [50, 22, 4], [49, 4, 3]], 34, { bevel: 3 });
  k.side([[-44, 3, 2], [-44, 13, 3], [46, 13, 3], [46, 3, 2]], 43, { bevel: 2.4 });
  // battery tube across the nose
  k.pin(-38, 15, 9.4, -21, 21, 'body');
  sideKnob(k, -38, 15, 8.4, 20, 24.5, 'body');
  // hood: open frame around the glass, with bolted cheeks
  const outer = [[-23.5, 24, 2], [23.5, 24, 2], [23.5, 59, 6], [17, 65, 4], [-17, 65, 4], [-23.5, 59, 6]];
  k.along(outer, -16, 36, { bevel: 1.6, holes: [[[-18, 30, 2], [18, 30, 2], [18, 56, 5], [13.5, 60, 4], [-13.5, 60, 4], [-18, 56, 5]]] });
  for (const s of [1, -1]) {
    k.side([[-18, 24, 2], [-28, 27, 3], [-16, 48, 4], [-12, 48, 2], [-12, 24, 2]], 5, { z: s * 20.5, bevel: 1.4 });
    k.side([[-9, 30, 3], [-9, 55, 4], [28, 55, 4], [28, 30, 3]], 1.4, { z: s * 23.6, bevel: 0.6, holes: [[[-4, 35, 3], [-4, 50, 3], [23, 50, 3], [23, 35, 3]]] });
    k.bolt(31, 33, s * 23, 2);
    k.bolt(31, 54, s * 23, 2);
  }
  k.box(-9, -7.8, 29, 60, -18, 18, 'amber', 0.3);
  k.box(28, 29.2, 29, 60, -18, 18, 'lens', 0.3);
  k.box(9.4, 10, 43.6, 44.4, -0.4, 0.4, 'red', 0.1);
  for (const x of [26, 38]) k.side([[x - 4.4, 16, 2], [x - 4.4, 24, 2], [x + 4.4, 24, 2], [x + 4.4, 16, 2]], 3, { z: 18.2, slot: 'rubber', bevel: 1 });
  caution(k, 4, 19.4, 17, 14, 8);
  etched(k, -20, 9.6, 21.4, 22);
  k.pin(10, 8, 2.6, -22.6, -20, 'steel');
  k.pin(22, 8, 2.6, -22.6, -20, 'steel');
}

function magnifier(k, flip = true) {
  clamp(k, -15, 15, { lever: true });
  if (flip) {
    k.side([[-13, 3, 2], [-13, 12, 3], [13, 12, 3], [13, 3, 2]], 26, { slot: 'steel', bevel: 1.6 });
    k.tube(-15, 15, 4.4, { y: 12, z: -12, slot: 'steel' });
    k.side([[-9, 10, 2], [-9, 28], [9, 28], [9, 10, 2]], 12, { slot: 'steel', bevel: 2 });
  }
  k.turn([[-38, 15], [-38, 19], [-35, 20], [-20, 20], [-15, 17.6], [14, 17.6], [18, 20], [40, 20], [42, 18], [42, 14]], { y: 44, seg: 56 });
  k.knurl(20, 36, 19.8, 30, { y: 44, slot: 'rubber', size: 1.8 });
  for (const x of [-10, 10]) k.turn([[x - 4, 17], [x - 4, 19], [x + 4, 19], [x + 4, 17]], { y: 44, slot: 'steel', seg: 48 });
  lensPair(k, -36.6, 40, 15.2, 44);
  k.post(0, 0, 6, 60, 66, 'steel');
  sideKnob(k, 0, 44, 6, 17, 21, 'steel');
}

function turret(k, x, y, r = 11, h = 15) {
  k.post(x, 0, r + 1.6, y - 2, y + 2);
  k.post(x, 0, r, y + 2, y + h, 'body', r - 0.5);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2;
    k.box(x + Math.cos(a) * r - 0.7, x + Math.cos(a) * r + 0.7, y + 5, y + h - 1, Math.sin(a) * r - 0.7, Math.sin(a) * r + 0.7, 'body', 0.3);
  }
  for (let i = 0; i < 7; i++) {
    const a = PI / 2 - 0.9 + i * 0.3;
    k.box(x + Math.cos(a) * (r + 1.7) - 0.25, x + Math.cos(a) * (r + 1.7) + 0.25, y - 1, y + 1, Math.sin(a) * (r + 1.7) - 0.25, Math.sin(a) * (r + 1.7) + 0.25, 'white', 0.05);
  }
}

/* Dials are drawn lying along x, pointing outwards, then stood up on a scope. */

const SEGMENTS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
/** White digit wrapped on a cylinder around x: its foot at x, centred at angle `a`, `h` high. */
function digit(k, n, x, a, r, h) {
  const w = h * 0.52;
  const line = h * 0.15;
  const bars = { a: [h, 0, 1], g: [h / 2, 0, 1], d: [0, 0, 1], b: [h * 0.75, 1, 0], c: [h * 0.25, 1, 0], f: [h * 0.75, -1, 0], e: [h * 0.25, -1, 0] };
  for (const s of SEGMENTS[n]) {
    const [up, side, flat] = bars[s];
    const g = new THREE.BoxGeometry(flat ? line : h / 2 + line, 0.3, flat ? w + line : line);
    g.translate(x + up, r, (side * w) / 2);
    g.rotateX(a);
    k.add(g, 'white');
  }
}
/** Ring of tick marks around x, every fifth one longer. */
function ticks(k, count, x, r, long = 2.6, from = 0, to = 2 * PI) {
  for (let i = 0; i < count; i++) {
    const h = i % 5 ? long * 0.6 : long;
    const g = new THREE.BoxGeometry(h, 0.3, 0.3);
    g.translate(x + h / 2, r, 0);
    g.rotateX(from + (i / count) * (to - from));
    k.add(g, 'white');
  }
}

/** Low capped turret: scale with numbers, coin-edged knob, coin slot on top. */
function dial(k, r = 17) {
  k.turn([[-5, 0], [-5, r + 0.6], [0, r + 0.6], [0.6, r], [7.8, r], [8.2, r - 0.6], [8.6, r - 0.6], [9, r + 1.2], [17, r + 1.2], [18.6, r - 0.4], [18.6, 0]], { seg: 72 });
  k.knurl(9.4, 16.8, r + 1.1, 38, { size: 1.8 });
  ticks(k, 60, 0.9, r);
  for (let i = 0; i < 12; i++) digit(k, i % 10, 4.4, (i / 12) * 2 * PI, r, 2.4);
  k.turn([[18.5, r - 5.2], [18.75, r - 5.2], [18.75, r - 4.8], [18.5, r - 4.8]], { slot: 'white', seg: 48 });
  k.box(18, 18.8, -r * 0.62, r * 0.62, -0.7, 0.7, 'dark', 0.1);
}

/** Dimmer knob: numbers, two coin-edged bands with a dark groove between, a plain ringed face. */
function dimmer(k, r = 17) {
  k.turn([[-5, 0], [-5, r + 0.6], [0, r + 0.6], [0.6, r], [5.4, r], [5.8, r + 1], [12, r + 1], [12.4, r - 0.6], [13.4, r - 0.6], [13.8, r + 1.6], [19, r + 1.6], [20.6, r], [20.6, 0]], { seg: 72 });
  k.knurl(6.2, 11.8, r + 0.9, 38, { size: 1.8 });
  k.knurl(14.2, 18.8, r + 1.5, 46, { size: 1.4 });
  k.turn([[12.3, r - 0.4], [12.3, r + 0.3], [13.5, r + 0.3], [13.5, r - 0.4]], { slot: 'dark', seg: 48 });
  for (let i = 0; i < 11; i++) digit(k, i % 2 ? 0 : 1 + i / 2, 1.6, (i / 11) * 2 * PI, r, i % 2 ? 1.2 : 2.8);
  k.turn([[20.5, 8.2], [20.8, 8.2], [20.8, 9], [20.5, 9]], { slot: 'white', seg: 48 });
}

/** Flip-up lens cover on the rear end of a tube at x = 0, swung open and leaning `lean` degrees above the tube. */
function flipCover(k, r, len, lean) {
  const slot = 'rubber';
  k.pipe(-len, 0, r, r - 2.4, { slot, seg: 64 });
  k.pipe(-1.4, 2.2, r - 1.5, r - 3.6, { slot, seg: 64 });
  const [px, py] = [-5, r + 4.4];
  for (const s of [1, -1]) k.side([[-14, r - 2, 2], [-9, r + 5, 3], [-2.4, r + 7.4, 3], [-1, r - 2, 1]], 2.6, { z: s * 6, slot, bevel: 0.7 });
  k.pin(px, py, 1.5, -7.8, 7.8, 'bolt');
  const swing = at(px, py).multiply(rotZ(270 - lean, 0, 0)).multiply(at(-px, -py));
  k.moved(swing, (q) => {
    q.turn([[2.8, 0], [2.8, r - 3], [0.2, r - 2.4], [0.2, r], [4.6, r], [5.8, r - 1.2], [5.8, 0]], { slot, seg: 64 });
    q.tube(1.4, 3, r * 0.7, { slot, seg: 56 });
    q.side([[-7, r + 2.4, 2], [-6.4, r + 6.4, 2], [3, r + 6, 3], [5.8, r - 3, 1], [1, r - 3, 1], [0.6, r + 1.6, 1]], 8.8, { slot, bevel: 1 });
    for (const a of [-PI / 2, 0, PI / 2]) {
      const m = new THREE.Matrix4().makeRotationX(a);
      if (a !== 0) q.moved(m, (t) => t.box(1, 4.6, -r - 3.6, -r + 1.6, -2, 2, slot, 1));
      else q.box(1, 4.6, -r - 4.4, -r + 1.6, -2.4, 2.4, slot, 1);
    }
  });
}

/** Two-piece scope ring on its own clamp, eight-sided on top. */
function scopeRing(k, x, y, r, half = 9.5) {
  clamp(k, x - half, x + half);
  const o = r + 5;
  const hole = Array.from({ length: 48 }, (_, i) => [r * Math.cos((i / 48) * 2 * PI), y + r * Math.sin((i / 48) * 2 * PI)]);
  k.along(
    [[-11, 2, 1], [11, 2, 1], [12, y - o - 1, 4], [o, y - 9, 2], [o, y + 9, 1], [9.4, y + o, 1], [-9.4, y + o, 1], [-o, y + 9, 1], [-o, y - 9, 2], [-12, y - o - 1, 4]],
    x - half, x + half, { slot: 'steel', bevel: 0.9, holes: [hole] },
  );
  for (const s of [1, -1]) {
    k.box(x - half - 0.1, x + half + 0.1, y - 0.35, y + 0.35, s > 0 ? r : -o - 0.1, s > 0 ? o + 0.1 : -r, 'dark', 0.05);
    // cap screws, square to the sloping faces
    k.moved(at(0, y).multiply(new THREE.Matrix4().makeRotationX(s * 0.79)), (q) => {
      for (const dx of [-5.4, 5.4]) {
        q.post(x + dx, 0, 2.4, r + 3, r + 5.3, 'steel');
        q.post(x + dx, 0, 1.3, r + 5.2, r + 5.4, 'dark');
      }
    });
  }
}

/** Tall skeleton riser for small sights. */
function riser(k, top, half = 15) {
  clamp(k, -20, 20, { lever: true });
  k.side([[-20, 3, 2], [-15, top, 3], [15, top, 3], [20, 3, 2]], half * 2, {
    bevel: 2, slot: 'steel', holes: [[[-12, 7, 2], [-8.5, top - 5, 2], [8.5, top - 5, 2], [12, 7, 2]]],
  });
}

export const optics = {
  dot(k) {
    clamp(k, -22, 20);
    k.side([[-20, 3, 2], [-13, 23, 4], [13, 23, 4], [18, 3, 2]], 20, { slot: 'steel', bevel: 2.4 });
    for (const x of [-12, 12]) {
      k.turn([[x - 5, 16], [x - 5, 20.4], [x + 5, 20.4], [x + 5, 16]], { y: 39, slot: 'steel', seg: 48 });
      for (const s of [1, -1]) k.bolt(x, 39, s * 20.2, 2);
    }
    k.turn([[-40, 14.6], [-40, 19], [-38, 20], [-27, 20], [-24, 17.6], [24, 17.6], [27, 20], [38, 20], [40, 19], [40, 14.6], [-39.9, 14.6]], { y: 39, seg: 56 });
    for (const x of [-33, 31]) k.knurl(x - 2, x + 4, 19.8, 30, { y: 39, size: 1.1 });
    lensPair(k, -36, 36, 14.8, 39);
    // battery box and brightness knob on the right, caps above
    k.side([[-9, 42, 3], [-9, 58, 5], [9, 58, 5], [9, 42, 3]], 18, { z: -12, bevel: 3 });
    k.moved(at(0, 50, 0), (q) => sideKnob(q, 0, 0, 8.6, -20, -27, 'body'));
    k.post(2, 3, 6.4, 55, 62);
    k.post(2, 3, 4.6, 61, 63.4, 'steel');
  },
  reflex(k) {
    clamp(k, -20, 22);
    k.side([[-27, 3, 2], [-28, 13, 4], [-20, 16, 3], [24, 15, 4], [28, 10, 3], [26, 3, 2]], 29, { bevel: 2.6 });
    const win = (o, y0, y1) => [[-o, y0, 3], [o, y0, 3], [o + 1, y1 - 8, 5], [o - 5, y1, 6], [5 - o, y1, 6], [-o - 1, y1 - 8, 5]];
    k.along(win(16.4, 12, 44.6), -22, -14, { bevel: 0.9, holes: [win(12.4, 16.4, 40.2)] });
    for (const s of [1, -1]) {
      k.side([[-18, 13, 2], [-16, 34, 4], [-11, 31, 4], [2, 16, 8], [16, 13, 2]], 3.4, { z: s * 14.6, bevel: 1.2 });
      k.bolt(-18, 9, s * 14.4, 2);
      k.side([[6, 6, 2], [6, 12, 2], [16, 12, 2], [16, 6, 2]], 2.6, { z: s * 14.6, slot: 'rubber', bevel: 0.9 });
    }
    k.box(-18.6, -17.4, 15, 41, -13, 13, 'amber', 0.3);
    k.post(2, 0, 6, 14, 16.4, 'steel');
    k.box(-2, 6, 16.2, 16.8, -0.7, 0.7, 'dark', 0.1);
    k.box(18, 22, 14, 17, -3, 3, 'lamp', 0.6);
  },
  holo: (k) => k.moved(at(0), holo),
  holomag(k) {
    k.moved(at(-30), holo);
    k.moved(at(66), (q) => magnifier(q));
  },
  prism(k) {
    // tapered housing with a light pipe along the top
    clamp(k, -28, 30);
    k.side([[-30, 3, 2], [-26, 16, 4], [26, 16, 4], [30, 3, 2]], 18, { slot: 'steel', bevel: 2.4 });
    k.loft([
      [-62, 37, 90, 20, 20, 19, 3], [-54, 37, 90, 22, 22, 21, 3], [-30, 37, 90, 22, 23, 20.5, 3.2], [-8, 38, 90, 21, 21, 18.5, 3.4],
      [18, 38, 90, 20, 18, 17, 3.6], [36, 38, 90, 17, 16.5, 15.5, 3.2], [50, 38, 90, 15.5, 15.5, 15, 2.4],
    ], { steps: 8 });
    k.pipe(-68, -58, 21.5, 17, { y: 37 });
    k.pipe(48, 66, 16.6, 11.4, { y: 38, slot: 'rubber' });
    k.knurl(52, 62, 16.4, 24, { y: 38, slot: 'rubber' });
    k.tube(-65, -63, 17.2, { y: 37, slot: 'amber' });
    k.tube(62, 64, 11.6, { y: 38, slot: 'lens' });
    k.side([[-46, 56, 3], [-44, 63, 3], [14, 60, 3], [20, 54, 3]], 11, { bevel: 2 });
    k.tube(-40, 12, 1.5, { y: 62.4, slot: 'red', seg: 16 }).applyMatrix4(rotZ(-3, -14, 62.6));
    k.post(30, 0, 7, 52, 60);
    k.moved(at(30, 38, 0), (q) => sideKnob(q, 0, 0, 7, 14, 21, 'body'));
    etched(k, -40, 33, 20.2, 20, 3);
    for (const x of [-18, 18]) k.bolt(x, 10, 9, 2.4);
  },
  scope(k) {
    // one-piece cantilever mount
    clamp(k, -58, 46, { lever: true });
    k.side([[-66, 4, 2], [-74, 15, 4], [-70, 22, 4], [42, 22, 4], [50, 12, 4], [50, 4, 2]], 20, {
      slot: 'steel', bevel: 2.4, holes: [[[-50, 9, 3], [-50, 17, 3], [-20, 17, 3], [-20, 9, 3]], [[-10, 9, 3], [-10, 17, 3], [20, 17, 3], [20, 9, 3]]],
    });
    for (const x of [-58, 32]) {
      k.side([[x - 11, 18], [x - 11, 42], [x + 11, 42], [x + 11, 18]], 26, { slot: 'steel', bevel: 2 });
      k.turn([[x - 10, 15], [x - 10, 20], [x + 10, 20], [x + 10, 15]], { y: 42, slot: 'steel', seg: 56 });
      for (const s of [1, -1]) {
        k.box(x - 10.5, x + 10.5, 36.5, 47.5, s > 0 ? 16 : -25, s > 0 ? 25 : -16, 'steel', 1.4);
        k.box(x - 10.6, x + 10.6, 41.7, 42.3, s > 0 ? 24 : -25.2, s > 0 ? 25.2 : -24, 'dark', 0.1);
        for (const dx of [-5.5, 5.5]) k.post(x + dx, s * 21.5, 2.3, 47, 49, 'bolt');
      }
    }
    k.turn([[-136, 15], [-136, 20], [-134, 21], [-108, 21], [-92, 15.4], [58, 15.4], [66, 19], [88, 19], [92, 21.5], [122, 21.5], [128, 20], [128, 14]], { y: 42, seg: 64 });
    k.turn([[-120, 20], [-119, 21.8], [-116, 21.8], [-115, 20]], { y: 42, seg: 64 });
    k.knurl(68, 86, 19, 32, { y: 42, size: 1.3 });
    k.side([[72, 60, 2], [74, 72, 3], [80, 72, 3], [82, 60, 2]], 5, { bevel: 1.6 });
    k.knurl(112, 124, 21.4, 40, { y: 42, size: 1 });
    k.tube(-132, -130, 18.4, { y: 42, slot: 'amber' });
    k.tube(123, 125, 17, { y: 42, slot: 'lens' });
    k.loft([[-30, 42, 90, 15, 15, 15, 2.4], [-22, 42, 90, 19, 19, 19, 3], [6, 42, 90, 19, 19, 19, 3], [14, 42, 90, 15, 15, 15, 2.4]]);
    turret(k, -8, 61);
    const spin = (a) => at(0, 42, 0).multiply(new THREE.Matrix4().makeRotationX(a)).multiply(at(0, -42, 0));
    k.moved(spin(-PI / 2), (q) => turret(q, -8, 61));
    k.moved(spin(PI / 2), (q) => turret(q, -8, 61, 12, 10));
  },
  lpvo(k) {
    const y = 42;
    const mid = -32; // middle of the turrets
    for (const x of [-76, 14]) scopeRing(k, x, y, 15);
    k.moved(at(0, y), (q) => {
      // straight tube, then the zoom ring and the wider eyepiece
      q.turn([[-122, 13], [-122, 15], [49, 15], [51, 17], [54, 17], [54, 13]], { seg: 72 });
      q.turn([[53.4, 14], [53.4, 16.4], [55, 16.4], [55, 14]], { slot: 'dark', seg: 56 });
      q.turn([[54.8, 14], [54.8, 20.4], [56, 21.6], [76, 21.6], [76.6, 22.2], [82.4, 22.2], [83, 21.4], [83, 14]], { seg: 72 });
      q.knurl(56.6, 75.6, 21.7, 44, { size: 2 });
      q.turn([[82.8, 14], [82.8, 20.4], [83.6, 20.8], [124, 20.8], [126, 19.8], [126, 16.4], [123, 15.6], [122.8, 14]], { seg: 72 });
      [1, 2, 3, 4, 5, 6].forEach((n, i) => digit(q, n, 78.2, 2.4 - i * 0.42, 22.2, 2.8));
      q.tube(-117, -116, 13.4, { slot: 'amber' });
      q.tube(121, 122, 15.8, { slot: 'lens' });
      // turret housing with a dial on top and on the right, dimmer on the left
      q.loft([
        [mid - 27, 0, 90, 15, 15, 15, 2.1], [mid - 21, 0, 90, 16.4, 16.4, 16.4, 2.3], [mid - 14, 0, 90, 19, 19, 19, 2.7], [mid, 0, 90, 19.6, 19.6, 19.6, 2.9],
        [mid + 14, 0, 90, 19, 19, 19, 2.7], [mid + 21, 0, 90, 16.4, 16.4, 16.4, 2.3], [mid + 27, 0, 90, 15, 15, 15, 2.1],
      ], { steps: 6 });
      const out = (turn) => at(mid).multiply(turn).multiply(rotZ(90, 0, 0)).multiply(at(20.6));
      const roll = (a) => new THREE.Matrix4().makeRotationX(a);
      q.moved(out(roll(0)), (d) => dial(d));
      q.moved(out(roll(-PI / 2)), (d) => dial(d));
      q.moved(out(roll(PI / 2)), (d) => dimmer(d));
      // throw lever on the zoom ring
      q.post(66, 0, 5, 21, 25, 'steel');
      q.post(66, 0, 3.6, 24, 41, 'steel');
      for (let i = 0; i < 12; i++) q.post(66 + 3.6 * Math.cos((i / 12) * 2 * PI), 3.6 * Math.sin((i / 12) * 2 * PI), 0.6, 27, 40.4, 'steel');
      q.moved(at(127), (c) => flipCover(c, 23.4, 24, 52));
      q.moved(at(-124).multiply(new THREE.Matrix4().makeRotationY(PI)), (c) => flipCover(c, 17.6, 24, 42));
    });
  },
  micro(k) {
    riser(k, 26);
    k.side([[-17, 25, 3], [-17, 31, 3], [17, 31, 3], [17, 25, 3]], 30, { bevel: 2 });
    k.turn([[-32, 12], [-32, 15.4], [-30, 16], [28, 16], [30, 15.4], [30, 12], [-31.9, 12]], { y: 44, seg: 56 });
    k.side([[-14, 28, 3], [-14, 40], [14, 40], [14, 28, 3]], 24, { bevel: 3 });
    for (const x of [-27, 24]) k.turn([[x - 3, 15], [x - 2, 17], [x + 2, 17], [x + 3, 15]], { y: 44, seg: 56 });
    lensPair(k, -29, 28, 12.2, 44);
    k.pin(2, 44, 10, -24, -13, 'body');
    k.moved(at(2, 44, 0), (q) => sideKnob(q, 0, 0, 8.4, -23, -28, 'body'));
    k.post(-4, 0, 5.4, 58, 63);
    k.post(-4, 0, 3.8, 62.6, 63.8, 'steel');
    k.pin(-4, 44, 5, 14, 19, 'body');
  },
};

// Built on the left side: z = 0 is the mounting face, the body grows to +Z.
const railFoot = (k, x0, x1, top = 9) => {
  k.box(x0, x1, -13, 13, -5, 4, 'steel', 1.6);
  k.box(x0 + 2, x1 - 2, -8, 8, 2, top, 'steel', 2);
  k.moved(new THREE.Matrix4().makeRotationX(-PI / 2), (q) => q.pin((x0 + x1) / 2, 0, 4, 12, 17, 'steel'));
};

/** Polished bowl with a bright emitter, seen through the front glass. */
function reflector(k, x, r, z, depth = 14) {
  k.turn([[x + 1, r], [x + depth * 0.5, r * 0.78], [x + depth, r * 0.3]], { z, slot: 'bolt', seg: 48 });
  k.tube(x + depth - 1, x + depth + 1, r * 0.34, { z, slot: 'lamp' });
  k.tube(x, x + 0.8, r, { z, slot: 'lens' });
}

export const lights = {
  tube(k) {
    railFoot(k, -18, 14, 12);
    // head with crenellated bezel and cooling fins
    k.turn([[-74, 15], [-74, 18.4], [-72, 19], [-52, 19], [-46, 16.4], [-36, 14], [-30, 12.6]], { z: 24, seg: 56 });
    for (let i = 0; i < 6; i++) k.box(-78, -71, 14.8, 18.6, -4.4, 4.4, 'body', 1).rotateX((i / 6) * 2 * PI).translate(0, 0, 24);
    for (const x of [-50, -46, -42]) k.turn([[x, 13], [x + 0.6, 17.4], [x + 2, 17.4], [x + 2.6, 13]], { z: 24, seg: 48 });
    reflector(k, -71, 15.2, 24);
    k.tube(-32, 46, 12.6, { z: 24 });
    k.knurl(-6, 34, 12.5, 22, { z: 24, size: 1.1 });
    k.pipe(-16, 12, 14.6, 10, { z: 24, slot: 'steel' });
    for (const x of [-9, 5]) k.moved(at(x, 0, 24), (q) => q.bolt(0, 0, 14, 2.2));
    // tail cap and pressure-pad lead
    k.turn([[44, 12], [46, 14.4], [62, 14.4], [64, 12.6], [64, 0]], { z: 24, seg: 48 });
    k.knurl(48, 60, 14.2, 28, { z: 24, size: 1.2 });
    k.turn([[63, 8.6], [66, 8], [68, 5], [68.4, 0]], { z: 24, slot: 'rubber' });
  },
  compact(k) {
    railFoot(k, -18, 22, 10);
    k.side([[-22, -15, 4], [-24, 15, 4], [10, 14, 5], [30, 8, 6], [30, -8, 6], [10, -14, 5]], 22, { z: 19, bevel: 4 });
    k.turn([[-50, 14], [-50, 17.4], [-48, 18], [-28, 18], [-22, 15.6], [-18, 14]], { z: 19, seg: 56 });
    for (const x of [-41, -36, -31]) k.turn([[x, 17], [x + 0.6, 19.2], [x + 2, 19.2], [x + 2.6, 17]], { z: 19, seg: 48 });
    reflector(k, -48, 14.2, 19);
    for (const s of [1, -1]) {
      k.side([[26, s > 0 ? 1 : -11, 2], [26, s > 0 ? 11 : -1, 2], [38, s > 0 ? 9 : -2, 3], [38, s > 0 ? 2 : -9, 3]], 14, { z: 19, slot: 'rubber', bevel: 1.6 });
      k.moved(at(0, 0, 29), (q) => q.bolt(s * 14 - 4, 9, 1, 1.9));
    }
    etched(k, -12, 2, 29.8, 18);
  },
  dual(k) {
    railFoot(k, -20, 20, 10);
    k.side([[-40, -19, 5], [-42, 19, 5], [34, 19, 5], [40, 10, 5], [40, -10, 5], [34, -19, 5]], 25, { z: 20, bevel: 4 });
    k.moved(at(0, 7, 0), (q) => {
      q.turn([[-58, 9], [-58, 11.8], [-56, 12.4], [-38, 12.4]], { z: 20, seg: 48 });
      reflector(q, -56, 9.6, 20, 10);
    });
    k.moved(at(0, -11, 0), (q) => {
      q.pipe(-52, -38, 6.6, 4.4, { z: 20 });
      q.tube(-49, -47, 4.6, { z: 20, slot: 'red' });
    });
    for (let i = 0; i < 5; i++) k.side([[-18 + i * 8, -10, 1], [-14 + i * 8, 10, 1], [-10 + i * 8, 10, 1], [-14 + i * 8, -10, 1]], 1.6, { z: 32.6, bevel: 0.5 });
    k.box(24, 35, -12, 12, 30, 34, 'rubber', 2);
    caution(k, -27, -9, 32.2, 11, 7);
  },
};

export const lasers = {
  box(k) {
    railFoot(k, -34, 34, 8);
    // stepped case: wide body, tapered tail
    k.side([[-46, -29, 4], [-46, 29, 4], [30, 29, 6], [46, 20, 5], [46, -20, 5], [30, -29, 6]], 24, { z: 18, bevel: 3 });
    k.side([[-40, -24, 4], [-40, 24, 4], [26, 24, 5], [34, 14, 4], [34, -14, 4], [26, -24, 5]], 5, { z: 30, bevel: 2 });
    // twin emitter block on one side, battery tube on the other
    k.side([[-60, 2, 4], [-60, 28, 4], [-44, 28, 3], [-44, 2, 3]], 21, { z: 17.5, bevel: 3 });
    for (const y of [9, 21]) {
      k.pipe(-63.5, -58, 5, 3.4, { y, z: 18 });
      k.tube(-61, -60, 3.6, { y, z: 18, slot: y === 9 ? 'lens' : 'red' });
    }
    k.turn([[-74, 4], [-74, 9.4], [-72, 11], [-58, 11], [-56, 12.4], [-44, 12.4]], { y: -16, z: 17, seg: 48 });
    k.knurl(-71, -59, 10.8, 24, { y: -16, z: 17, size: 1.3 });
    k.box(-74.6, -73.6, -17, -15, 10, 24, 'dark', 0.2);
    k.tube(-44, 40, 12, { y: -16, z: 18 });
    // mode dial, fire button, screws, adjusters
    k.moved(at(18, 8, 31), (q) => {
      q.pin(0, 0, 8, 0, 4.4, 'body');
      q.side([[-7, -1.6, 1], [-7, 1.6, 1], [7, 1.6, 1], [7, -1.6, 1]], 3, { z: 5.4, bevel: 0.8 });
    });
    k.moved(at(18, -12, 31), (q) => q.pin(0, 0, 5, 0, 3, 'rubber'));
    for (const [x, y] of [[-36, 20], [-36, -20], [28, 19], [28, -19]]) k.pin(x, y, 1.9, 31.5, 33, 'bolt');
    for (const x of [-30, -16]) k.moved(new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(x, 0, 18), (q) => q.pin(0, 0, 3.2, 28, 31.6, 'steel'));
    caution(k, -20, 11, 32.2, 18, 10);
    etched(k, -28, -6, 32.4, 24, 4);
    k.moved(at(46, 12, 17), (q) => q.tube(-2, 9, 5.4, { slot: 'steel' }));
  },
  slim(k) {
    railFoot(k, -26, 26, 7);
    k.side([[-40, -15, 5], [-40, 15, 5], [30, 15, 6], [42, 6, 5], [42, -6, 5], [30, -15, 6]], 19, { z: 15, bevel: 3.4 });
    for (const y of [-7, 7]) {
      k.pipe(-46, -38, 6, 4, { y, z: 15 });
      k.tube(-44, -42.6, 4.2, { y, z: 15, slot: y > 0 ? 'red' : 'lens' });
    }
    for (let i = 0; i < 4; i++) k.side([[-28 + i * 6, -9, 1], [-25 + i * 6, 9, 1], [-22 + i * 6, 9, 1], [-25 + i * 6, -9, 1]], 1.4, { z: 24.8, bevel: 0.4 });
    k.box(8, 26, -7, 7, 23.5, 27, 'rubber', 1.8);
    k.pin(33, 0, 4, 23, 25.6, 'steel');
    caution(k, 1, -11.4, 24.3, 9, 4.6);
  },
};

// y = 0 is the underside of the handguard, bodies hang down.
function foot(k, x0, x1) {
  k.box(x0, x1, -6, 1.5, -10, 10, 'steel', 1.6);
  const mid = (x0 + x1) / 2;
  for (const x of [mid - (x1 - x0) * 0.28, mid + (x1 - x0) * 0.28]) k.bolt(x, -2.4, 9.6, 2);
}

/** Short rail section fixed under a handguard, for a grip that clamps onto a rail: 100 mm long, teeth 10.6 mm down. */
export function railSection(k) {
  k.along([[-7.8, 0.6], [7.8, 0.6], [7.8, -7.6], [-7.8, -7.6]], -50, 50, { slot: 'steel' });
  k.rail(-50, 50, 10.6, { slot: 'steel', turnX: PI });
}

export const foregrips = {
  angled(k) {
    // rail section on the handguard, and the long channel that slides over it
    k.rail(-58, 58, 8, { slot: 'steel', turnX: PI });
    k.along([[-15.6, -14, 3], [15.6, -14, 3], [15.6, -0.6, 1.4], [11.3, -0.6], [11.3, -8.8], [-11.3, -8.8], [-11.3, -0.6], [-15.6, -0.6, 1.4]], -68, 68, { bevel: 0.8 });
    // finger hook in front, ramp deepening to the rear, open triangle behind it
    k.side(
      [[-67, -9], [68, -9], [69, -14, 2], [66.5, -53, 7], [57, -58, 6], [49, -55, 6], [-43, -18.6, 10], [-49, -17.6, 3], [-54, -27.4, 3], [-62, -27.4, 3], [-68, -14, 3]],
      27, { bevel: 2.6, holes: [[[14, -18], [58, -18, 4], [56.6, -42, 4], [47.6, -37, 5]]] },
    );
    const swell = [[-38, -18.6, 68, 4, 3, 9, 2.6], [-22, -24.6, 68, 6, 5, 14, 2.6], [2, -33.4, 68, 8, 6, 17, 2.6], [26, -42.6, 68, 8, 5, 17, 2.7], [44, -50.4, 70, 6, 3.6, 15, 2.8], [54, -54, 74, 3.6, 3, 11.6, 3]];
    k.loft(swell);
    ribs(k, swell, { t0: 0.1, t1: 0.9, count: 24, arc: [128, 232], grow: 0.7, cols: 16 });
    for (const s of [1, -1]) {
      for (const [x, y] of [[60.5, -15.6], [58, -49.6], [-58, -21.6]]) k.bolt(x, y, s * 13.2, 3);
      for (let i = 0; i < 5; i++) k.side([[-14 + i * 3.4, -17.4 - i * 1.7], [12 + i * 3.6, -17.4 - i * 1.7], [12.6 + i * 3.6, -18.3 - i * 1.7], [-13 + i * 3.4, -18.3 - i * 1.7]], 1, { z: s * 13.8, bevel: 0.2 });
      for (const x of [-36, 37]) k.box(x - 6, x + 6, -7.6, -5.6, s > 0 ? 15 : -15.9, s > 0 ? 15.9 : -15, 'dark', 0.2);
      k.pin(2, -7.6, 6.4, s * 14, s * 17, 'body');
    }
    k.pin(2, -7.6, 4.6, 16, 20.4, 'steel');
    k.pin(2, -7.6, 2.2, 20.2, 20.7, 'dark');
  },
  vertical(k) {
    foot(k, -22, 22);
    const p = [
      [0, -5, 0, 24, 24, 14, 4], [0, -13, 0, 20, 20, 14, 3.2], [0, -26, 0, 17, 17.5, 14, 2.8], [0, -48, 0, 18.5, 19, 15, 2.7],
      [0, -72, 0, 18, 18, 15, 2.7], [0, -92, 0, 18.5, 18.5, 15, 3], [0, -100, 0, 17, 17, 13.5, 3.4],
    ];
    k.loft(p);
    k.patch(p, { t0: 0.3, t1: 0.9, arcs: [[36, 144], [216, 324]] });
    for (const c of [0, 180]) for (let i = 0; i < 13; i++) k.patch(p, { t0: 0.3 + i * 0.046, t1: 0.325 + i * 0.046, arcs: [[c - 30, c + 30]], slot: 'body', rows: 3, cols: 10, grow: 0.9 });
  },
  stubby(k) {
    foot(k, -24, 22);
    const p = [
      [-2, -5, 0, 28, 24, 14, 4], [0, -12, 4, 22, 20, 14, 3.2], [3, -24, 10, 17, 18, 14.4, 2.8], [8, -42, 12, 17, 18, 15, 2.7],
      [13, -60, 12, 18, 18, 14.8, 2.8], [16, -72, 8, 18, 18, 14, 3.2],
    ];
    k.loft(p);
    k.patch(p, { t0: 0.3, t1: 0.93, arcs: [[26, 154], [206, 334]], cols: 26 });
  },
  boxy(k) {
    foot(k, -22, 22);
    const p = [[0, -5, 0, 24, 24, 14, 5], [0, -14, 0, 21, 22, 14, 4.4], [0, -40, 0, 20, 21, 14.6, 4], [0, -66, 0, 21, 21, 14.6, 4.4], [0, -73, 0, 20, 20, 13.6, 4.6]];
    k.loft(p);
    for (const s of [1, -1]) {
      k.side([[-6, -16, 3], [18, -16, 4], [18, -64, 5], [4, -64, 4], [-6, -50, 4]], 2.2, { z: s * 14.6, slot: 'stipple', bevel: 0.8 });
      for (let i = 0; i < 9; i++) k.side([[-19, -18 - i * 5, 1], [-9, -18 - i * 5, 1], [-9, -20.6 - i * 5, 1], [-19, -20.6 - i * 5, 1]], 2.2, { z: s * 14.2, bevel: 0.8 });
    }
    for (let i = 0; i < 9; i++) k.box(-21.6, -18, -20.8 - i * 5, -18 - i * 5, -10, 10, 'body', 1);
  },
  ribbed(k) {
    // flared top, pinched waist, stacked ribs front and back
    foot(k, -24, 24);
    k.side([[-28, -4, 2], [34, -4, 3], [20, -18, 10], [15, -34, 12], [16, -70, 4], [-14, -70, 4], [-14, -34, 14], [-20, -16, 8]], 24, { bevel: 4 });
    for (let i = 0; i < 12; i++) {
      const y = -13 - i * 4.8;
      const f = y > -32 ? ((y + 32) / 20) * 7 : 0;
      k.box(-17 - f * 0.8, 18.4 + f * 1.4, y - 1.2, y + 1.2, -8.6, 8.6, 'body', 1.1);
    }
    for (const s of [1, -1]) k.side([[-5, -12, 3], [8, -12, 3], [3.4, -34, 6], [7, -62, 3], [-5, -62, 3], [-1, -34, 6]], 2.2, { z: s * 12.4, bevel: 0.9 });
  },
};

export const handstops = {
  stop(k) {
    foot(k, -20, 20);
    const p = [[0, -4, 0, 27, 23, 12, 4], [-1, -10, -4, 24, 19, 12, 3.2], [-6, -20, -10, 17, 11, 11.6, 2.8], [-11, -30, -12, 11, 7, 11, 2.8], [-13, -35, -12, 8, 5, 9.4, 3]];
    k.loft(p);
    k.patch(p, { t0: 0.2, t1: 0.9, arcs: [[-70, 70]], cols: 20 });
  },
  hook(k) {
    // swept claw with finger grooves
    foot(k, -24, 24);
    k.side([[-30, -3, 2], [30, -3, 2], [28, -9, 4], [10, -13, 8], [-8, -22, 10], [-20, -42, 4], [-27, -43, 4], [-25, -26, 12], [-31, -12, 5]], 17, {
      bevel: 2.4, holes: [[[-21, -9, 3], [-4, -9, 3], [-18, -22, 4]]],
    });
    for (let i = 0; i < 5; i++) k.box(-2, 2, -1.6, 1.6, -9.6, 9.6, 'body', 0.9).applyMatrix4(at(8 - i * 5.4, -12.6 - i * 4.6).multiply(new THREE.Matrix4().makeRotationZ(0.75)));
  },
  long(k) {
    // low rail cover between two stops
    foot(k, -60, 60);
    k.side([[-74, -3, 2], [74, -3, 2], [78, -30, 4], [70, -32, 4], [58, -14, 8], [44, -9, 5], [-44, -9, 5], [-58, -14, 8], [-70, -32, 4], [-78, -30, 4]], 16, {
      bevel: 2.2, holes: [[[60, -8, 2], [69, -8, 2], [70, -18, 3]], [[-60, -8, 2], [-70, -18, 3], [-69, -8, 2]]],
    });
    for (let i = 0; i < 9; i++) k.box(-38 + i * 9, -34 + i * 9, -10.6, -8, -6.4, 6.4, 'body', 0.9);
  },
};

/** Spring-loaded base shared by the folding sights. */
const sightBase = (k, x, dir) => {
  k.along([[-13, -6.6, 1], [-10.9, -6.6], [-10.9, 0], [10.9, 0], [10.9, -6.6], [13, -6.6, 1], [13, 5, 2], [-13, 5, 2]], x - 13, x + 13);
  k.side([[x - 13, 3, 2], [x - 13, 9, 4], [x + 13, 9, 4], [x + 13, 3, 2]], 22, { bevel: 2 });
  k.pin(x - dir * 8, -2, 4, 12.5, 16.6, 'steel');
  k.box(x - dir * 8 - 3, x - dir * 8 + 3, -2.6, -1.4, 16.2, 16.9, 'dark', 0.1);
  k.pin(x, -2, 3, -16, -12.5, 'steel');
};

const ears = [[-12.5, 4, 2], [12.5, 4, 2], [13, 30, 6], [10.5, 47, 2], [7, 48, 1], [8, 34, 5], [5, 24, 4], [-5, 24, 4], [-8, 34, 5], [-7, 48, 1], [-10.5, 47, 2], [-13, 30, 6]];

export const sights = {
  // two pieces; the second argument is where each one goes
  folded(k, { front, rear }) {
    for (const [x, d] of [[front, 1], [rear, -1]]) {
      sightBase(k, x, d);
      const lid = [[x - d * 12, 6, 2], [x - d * 12, 13, 4], [x + d * 34, 11.4, 4], [x + d * 36, 6, 3]];
      k.side(d > 0 ? lid : lid.reverse(), 20, { bevel: 2.4 });
      for (let i = 0; i < 4; i++) k.side([[x + d * (4 + i * 6.4), 11.6], [x + d * (8 + i * 6.4), 14, 1], [x + d * (9.6 + i * 6.4), 11.4]], 15, { bevel: 0.6 });
      k.pin(x - d * 4, 9, 4.4, -12.6, 12.6, 'steel');
    }
  },
  raised(k, { front, rear }) {
    sightBase(k, front, 1);
    sightBase(k, rear, -1);
    k.along(ears, front - 5, front + 5, { bevel: 1.4 });
    k.post(front, 0, 3, 22, 29, 'steel');
    k.post(front, 0, 1, 28, 41, 'steel');
    k.along(ears, rear - 5, rear + 5, { bevel: 1.4 });
    k.along([[-5.4, 20, 2], [5.4, 20, 2], [5.4, 40, 4], [-5.4, 40, 4]], rear - 2.5, rear + 2.5, { bevel: 1, slot: 'steel', holes: [Array.from({ length: 10 }, (_, i) => [Math.cos((i / 10) * 2 * PI) * 2.6, 35 + Math.sin((i / 10) * 2 * PI) * 2.6, 0.5])] });
    k.moved(at(rear, 18, 0), (q) => sideKnob(q, 0, 0, 7, -12, -18.5, 'body'));
    for (const [x, d] of [[front, 1], [rear, -1]]) {
      k.side(d > 0 ? [[x + 2, 8, 2], [x + 4, 26, 5], [x + 12, 8, 2]] : [[x - 12, 8, 2], [x - 4, 26, 5], [x - 2, 8, 2]], 20, { bevel: 2 });
      k.pin(x, 8, 4.4, -12.8, 12.8, 'steel');
    }
  },
  fixed(k, { front, rear }) {
    for (const [x, d] of [[front, 1], [rear, -1]]) {
      clamp(k, x - 15, x + 15, { slot: 'body' });
      const web = [[x - d * 13, 3, 2], [x - d * 4, 44, 3], [x + d * 4, 44, 3], [x + d * 11, 3, 2]];
      for (const s of [1, -1]) k.side(d > 0 ? web : [...web].reverse(), 3.4, { z: s * 10.5, bevel: 1.1, holes: [[[x - 6, 12, 2], [x - 1.6, 33, 1.5], [x + 1.6, 33, 1.5], [x + 5, 12, 2]]] });
      k.box(x - 8, x + 8, 3, 12, -11, 11, 'body', 2);
    }
    k.box(front - 4, front + 4, 11, 26, -4, 4, 'body', 1.6);
    k.post(front, 0, 1.1, 25, 41, 'steel');
    k.along([[-9, 18, 2], [9, 18, 2], [9, 42, 5], [-9, 42, 5]], rear - 3, rear + 3, { bevel: 1, holes: [Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * 2 * PI) * 3, 35 + Math.sin((i / 12) * 2 * PI) * 3, 0.5])] });
    k.moved(at(rear, 22, 0), (q) => sideKnob(q, 0, 0, 8, -12, -19, 'body'));
  },
};

function bipod(k, open) {
  foot(k, -22, 24);
  k.post(0, 0, 12, -14, -5, 'steel');
  k.box(-15, 19, -27, -12, -17, 17, 'body', 4);
  k.pin(2, -19, 6.4, -24, 24, 'steel');
  k.side([[18, -16, 2], [34, -20, 3], [34, -24, 3], [18, -23, 2]], 7, { slot: 'steel', bevel: 1.4 });
  for (const s of [-1, 1]) {
    const m = at(2, -19, s * 23);
    if (open) m.multiply(new THREE.Matrix4().makeRotationX(-s * 0.4)).multiply(new THREE.Matrix4().makeRotationZ(0.06));
    else m.multiply(new THREE.Matrix4().makeRotationZ(-PI / 2 + 0.02));
    k.moved(m, (q) => {
      // pivot knuckle, notched tube, sliding leg and foot
      q.loft([[0, 9, 0, 9, 9, 7.5, 3.4], [0, 0, 0, 10, 10, 8, 3.4], [0, -13, 0, 8, 8, 7.4, 3]], { steps: 4 });
      q.pin(0, 0, 5, s * 6, s * 10, 'steel');
      q.post(0, 0, 7, -84, -10);
      for (let i = 0; i < 5; i++) q.box(-8, 8, -34 - i * 10, -29.5 - i * 10, 5.4, 8.2, 'body', 1.2);
      for (let i = 0; i < 5; i++) q.post(0, 0, 3.4, -32 - i * 10, -30 - i * 10, 'dark');
      q.post(0, 0, 8.6, -92, -80, 'steel');
      q.box(6, 13, -90, -84, -3, 3, 'steel', 1.2);
      q.post(0, 0, 4.8, -134, -88, 'steel');
      for (let i = 0; i < 4; i++) q.post(0, 0, 5.1, -104 - i * 8, -102.6 - i * 8, 'dark');
      q.post(0, 0, 9.6, -146, -132, 'rubber', 6.6);
      for (let i = 0; i < 2; i++) q.post(0, 0, 9.9, -144 + i * 4, -142.4 + i * 4, 'rubber');
    });
  }
}

export const bipods = {
  folded: (k) => bipod(k, false),
  open: (k) => bipod(k, true),
};

/** Panels that clip along both sides and the underside of the handguard. */
function coverSet(k, hg, draw) {
  const count = Math.floor((hg.len - 110) / 64);
  for (const turn of [0, PI, PI / 2]) {
    for (let i = 0; i < (turn === PI / 2 ? 1 : count); i++) {
      const x = turn === PI / 2 ? -hg.len + 58 : -hg.len + 112 + i * 64;
      // nothing across the step of a shroud, which is wider in front
      const [front, rear] = [reachAt(hg, x - 30), reachAt(hg, x + 30)];
      if (turn !== PI / 2 && front.side !== rear.side) continue;
      const reach = turn === PI / 2 ? -front.bottom : front.side;
      k.moved(new THREE.Matrix4().makeRotationX(turn).multiply(at(x, 0, reach)), (q) => draw(q, i));
    }
  }
}

export const covers = {
  ladder: (k, { hg }) => coverSet(k, hg, (q) => {
    q.side([[-29, -9, 3], [-29, 9, 3], [29, 9, 3], [29, -9, 3]], 4, { z: 1.6, slot: 'rubber', bevel: 1 });
    for (let i = 0; i < 6; i++) q.box(-26 + i * 9.2, -20.4 + i * 9.2, -10, 10, 1, 6, 'body', 1.6);
  }),
  panel: (k, { hg }) => coverSet(k, hg, (q, i) => {
    q.side([[-30, -9.5, 4], [-28, 9.5, 4], [28, 9.5, 4], [30, -9.5, 4]], 5, { z: 2, bevel: 1.6 });
    q.side([[-20, -6.6, 2], [-18, 6.6, 2], [18, 6.6, 2], [20, -6.6, 2]], 1.6, { z: 4.8, slot: 'stipple', bevel: 0.5 });
    for (const s of [1, -1]) q.bolt(s * 24, 0, 4.2, 2 + i * 0);
  }),
  mini: (k, { hg }) => coverSet(k, hg, (q) => {
    q.box(-28, 28, -8, 8, 0, 3, 'body', 1);
    for (let i = 0; i < 6; i++) q.box(-27 + i * 10, -22 + i * 10, -10.4, 10.4, 2, 7.4, 'body', 1.2);
    for (const s of [1, -1]) q.pin(s * 19.4, 0, 2.2, 3, 3.6, 'dark');
  }),
};

/** Wire loop in the XY plane around (x, y). */
export function loop(k, x, y, w, h, z, r = 1.9) {
  const path = new THREE.CatmullRomCurve3(
    [[-w, h * 0.4], [-w * 0.75, h], [w * 0.75, h], [w, h * 0.4], [w, -h * 0.4], [w * 0.75, -h], [-w * 0.75, -h], [-w, -h * 0.4]].map(([a, b]) => new THREE.Vector3(x + a, y + b, z)),
    true, 'catmullrom', 0.4,
  );
  k.add(new THREE.TubeGeometry(path, 64, r, 10, true), 'steel');
}

// Behind the receiver (x = 204) or on the left of the handguard.
export const slings = {
  qd(k, ctx) {
    if (ctx?.mount === 'rail') {
      // the rail adapter has its own socket low on the left
      k.pin(214.4, -33.4, 4.6, 19.4, 24.4, 'steel');
      k.box(209.4, 219.4, -48.4, -29.4, 22, 25.4, 'steel', 1.4);
      loop(k, 214.4, -59.4, 17, 11, 23.8);
      return;
    }
    k.side([[203.5, -24, 5], [203.5, 16, 8], [208.5, 16, 3], [208.5, -24, 4]], 36, { slot: 'steel', bevel: 1.4 });
    k.pin(206, -12, 8.4, 14, 23, 'steel');
    k.pin(206, -12, 4.6, 22, 27, 'steel');
    k.box(201, 211, -27, -8, 24.6, 28, 'steel', 1.4);
    loop(k, 206, -38, 17, 11, 26.4);
  },
  loop(k) {
    k.side([[203.5, -24, 5], [203.5, 16, 8], [208.5, 16, 3], [208.5, -24, 4]], 33, { slot: 'steel', bevel: 1.4 });
    k.moved(new THREE.Matrix4().makeRotationY(PI / 2).setPosition(206, 0, 0), (q) => loop(q, -25, -8, 11, 15, 0, 2.2));
    k.moved(new THREE.Matrix4().makeRotationY(PI / 2).setPosition(206, 0, 0), (q) => loop(q, 25, -8, 11, 15, 0, 2.2));
  },
  front(k, { hg }) {
    const x = -hg.len + 74;
    const side = reachAt(hg, x - 19).side;
    k.box(x - 19, x + 19, -8, 8, side, side + 5, 'steel', 1.8);
    for (const s of [1, -1]) k.bolt(x + s * 14, 0, side + 4.4, 2.2);
    k.pin(x, 0, 8, side + 3, side + 11, 'steel');
    k.pin(x, 0, 4.6, side + 10, side + 15, 'steel');
    k.box(x - 5, x + 5, -15, 4, side + 13, side + 16.4, 'steel', 1.4);
    loop(k, x, -26, 17, 11, side + 14.6);
  },
};
