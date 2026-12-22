// Bolt-action bullpup. Display shapes only, traced from product photos: outer surfaces,
// nothing modelled inside.
// x = 0 is the joint between receiver and handguard, y = 0 the bore, the muzzle points to -x.
// Handguard and barrel are drawn from their length, so catalog.js can list any length.
import * as THREE from 'three';
import { fromEdges } from './kit.js';
import { band, lean, octagon, round, screw, slotAt } from './handguards.js';
import { SMOOTH, area, plate, stroke } from './relief.js';

const { PI } = Math;
const TUBE = octagon(21.5, 13); // receiver and handguard share one section
const REAR = 462; // back of the chassis
const curve = (...points) => points.map(([x, y]) => [x, y, SMOOTH]);
const rect = (x0, x1, y0, y1, r = 0) => area([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);
const spin = (a) => new THREE.Matrix4().makeRotationX(a);
/** Hole in a flank at z, and the same with a socket screw in it. */
const hole = (k, x, y, z, r = 2.9) => k.pin(x, y, r, z - Math.sign(z) * 2, z + Math.sign(z) * 0.1, 'dark');
const flush = (k, x, y, z, r = 2.9) => {
  const s = Math.sign(z);
  hole(k, x, y, z, r);
  k.pin(x, y, r * 0.8, z - s * 2, z + s * 0.18, 'bolt');
  k.pin(x, y, r * 0.46, z, z + s * 0.26, 'dark');
};

/** Rail on a riser. Its teeth stand on whole centimetres, so they run on over the joint at x = 0. */
function topRail(k, x0, x1) {
  k.rail(Math.ceil((x0 - 0.1) / 10) * 10, x1, 33);
  k.along([[-7.8, 25], [7.8, 25], [7.8, 29.8], [-7.8, 29.8]], x0, x1, { bevel: 0.2 });
  k.along([[-8.6, 20.6], [8.6, 20.6], [7.8, 25.6], [-7.8, 25.6]], x0, x1);
}

/* ---------- barrel and handguard ---------- */

/** Heavy barrel with a thread cover; the long ones are fluted from the handguard on. */
export function barrel(k, len) {
  const [R, tip] = [11.4, -len + 15];
  k.pipe(-len, tip, 12, 5);
  k.tube(-len + 3, tip, 5.2, { slot: 'dark', seg: 24 });
  if (len < 250) {
    k.turn([[tip - 0.1, 0], [tip - 0.1, 10.4], [tip + 1.4, 10.4], [tip + 1.4, R], [2, R], [2, 0]]);
    return;
  }
  const [x0, x1] = [tip + 24, -40];
  k.turn([[tip - 0.1, 0], [tip - 0.1, 10.4], [tip + 1.4, 10.4], [tip + 1.4, R], [x0 + 2, R], [x0 + 10, 8.8], [x0 + 10, 0]]);
  k.turn([[x1 - 10, 0], [x1 - 10, 8.8], [x1 - 2, R], [2, R], [2, 0]]);
  const flutes = Array.from({ length: 96 }, (_, i) => {
    const a = (i / 96) * 2 * PI;
    const r = R - 2.7 * Math.max(0, Math.cos(6 * a)) ** 0.8;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  k.along(flutes, x0, x1, { bevel: 0 });
}

/** Eight-sided handguard, slots 40 mm apart: a longer one simply gets more of them. The top rail covers `rail` mm of it. */
export function handguard(k, len, rail) {
  const row = (x, stop) => {
    const out = [];
    for (let a = x; a - 30 > -len + stop; a -= 40) out.push(slotAt(a - 30, a, -3.4, 3.4));
    return out;
  };
  band(k, -len, 0, TUBE, TUBE, {
    thickness: 2.8,
    cut(kind) {
      if (kind === 'side') return { through: [...row(-32, 16), round(-len + 12, 0, 4.4)] };
      if (kind === 'top') return rail < len ? { through: row(-52, 4) } : {};
      return { through: row(-52, 4) };
    },
    add(kind, q, at) {
      if (kind === 'upper') for (const x of [-9, -21]) screw(q, at(x, 0), -0.2, 2.6);
    },
  });
  topRail(k, -rail, -0.1);
  k.pipe(-30, -1, 18.4, 13, { slot: 'dark' });
}

/* ---------- receiver ---------- */

export function receiver(k) {
  band(k, 0, 250, TUBE, TUBE, {
    thickness: 3,
    // four leaning windows on both shoulders
    cut: (kind) => (kind === 'upper' ? { through: [4, 24, 44, 64].map((x) => lean(x, 7.6, -7.4, 6.8, 10, 2.8)) } : {}),
  });
  k.along(octagon(17, 10.5, 1), 1, 100, { slot: 'dark' });
  topRail(k, 0, 216);
  // open on the right behind the hump, where the bolt lies
  k.along([
    [21.5, 8.5], [8.5, 21.5], [-8.6, 21.5, 0.8], [-9.6, 18.4, 0.8], [2, 15], [4, 12], [4, -4], [-21, -4], [-21.5, -8.5], [-8.5, -21.5], [8.5, -21.5], [21.5, -8.5],
  ], 249, 347);
  k.box(251, 345.6, -3.9, 14.6, 3.4, 3.9, 'dark', 0.1);
  k.box(250.4, 336, -1.6, -0.3, -20.6, 4, 'dark', 0.1);
  // closed again, with a long groove along the top
  band(k, 346, REAR, TUBE, TUBE, {
    thickness: 3, depth: 1.2,
    cut: (kind) => (kind === 'top' ? { sunk: [slotAt(352, REAR - 26, -3.4, 3.4, 1.4)] } : kind === 'upper' ? { sunk: [slotAt(352, REAR - 6, -2.2, 0.6, 1)] } : {}),
  });
  k.along(octagon(18, 11), 346.4, 350, { slot: 'dark' });
  k.box(439, 459, 21, 26.6, -8.4, 8.4, 'body', 1.4);
}

/* ---------- chassis ---------- */

// underside of both halves, from the butt forward
const HOOK = curve([403, -109], [399.6, -98.6], [388, -86], [372.6, -74.6], [358.6, -65.4]);
const UNDER = [
  [REAR, -131, 1.5], [443, -131, 1.5], [443, -125.4, 1], [403, -125.4, 1.5], ...HOOK, [347, -57.5, 5],
  [243, -57.5, 2], [243, -44, 1], [233, -44, 4.5], [230.6, -33, 5], [243, -28], [243, -25],
  [61, -25, 5], [49, -16, 9], [-15, -16, 3], [-16.6, -27, 4], [-27, -27, 4.5], [-28, -5, 1.5],
];
const FLANK = 24.5;
const BODY = 19;

const chassisSteps = [
  { to: FLANK },
  // the band leans in along its lower edge; the stock and the well below it stand out a little
  { on: rect(-14, 900, -400, -17.5), by: -6.5, wall: 7.5, climb: 'flat' },
  { on: rect(243, 900, -400, -25), to: BODY, wall: 0.8, climb: 'flat' },
  { on: rect(200, 243, -60, -26.4), to: 11, wall: 0.8, climb: 'flat' },
  // front of the stock rounded off like a handle, four finger grooves at its foot
  { on: stroke([[403, -140], ...HOOK, [347, -57.5], [336, -57.5]], 24), by: -9.5, wall: 12, climb: 'edge' },
  ...[-107.5, -112.5, -117.5, -122.5].map((y) => ({ on: stroke([[380, y], [429, y]], 2.2), by: -1.1, wall: 0.9 })),
];
const lever = (d) => [[415.5 - d, -25.6 - d, 1], [309 + d, -25.6 - d, 1.4], [309 + d, -35.2 + d, 1.4], [400.6 + d, -35.2 + d], [400.6 + d, -43.6 + d, 1.4], [415.5 - d, -43.6 + d, 1.4]];

export function chassis(k) {
  const half = (left, edge, steps) => {
    const own = [...chassisSteps, ...steps];
    const flat = [{ to: 0.1 }];
    k.add(plate({ edge: [[217, -5, 3], [217, 9], ...edge, [REAR, 9, 1], ...UNDER], round: 1.4, left: left ? own : flat, right: left ? flat : own }));
  };
  half(true, [], [{ on: rect(357.4, 370.4, -45.6, -28.6, 1.6), by: -1.6, wall: 0.7, climb: 'flat' }]);
  half(false, [[249, 9], [249, -0.6, 2], [337, -0.6, 5], [345.6, 9, 3]], [{ on: area(lever(0)), by: -2.4, wall: 0.5, climb: 'flat' }]);

  // hump over the back end of the rail, and the little plate behind it
  const ring = (x, list) => list.map(([z, y]) => [x, y, z]);
  const wide = FLANK + 0.15; // just proud of the shells
  const over = (w, top, mid = 10) => [[wide, 2], [wide, mid], [wide - 0.7, mid + 1.4], [w + 0.9, top - 1.3], [w - 0.6, top], [-w + 0.6, top], [-w - 0.9, top - 1.3], [-wide + 0.7, mid + 1.4], [-wide, mid], [-wide, 2]];
  k.skin([ring(217, over(10, 32.2, 9.4)), ring(218, over(10.6, 33.2)), ring(229, over(10.6, 33.2)), ring(247.4, over(10, 22.6)), ring(248.4, over(9.4, 21.8, 9))]);
  k.box(246, 262, 19, 23.4, -8.6, 8.6, 'body', 1);

  // trigger housing with its guard in one piece, thinning out where the grip takes over
  const housing = [{ to: 17 }, { on: rect(118, 300, -200, 60), by: -6, wall: 30 }, { on: rect(86, 108, -38, -26.6, 1), by: -2, wall: 0.5, climb: 'flat' }];
  k.add(plate({
    edge: [[48.6, -12], [50.6, -18], [62.4, -39.4, 6], [66.6, -50, 6], [75.6, -72.4, 5], [81.6, -78.2, 6], [148, -78.2], [148, -12]],
    holes: [[[71.4, -41.6, 4], [81.4, -69.6, 5], [86, -73.6, 5], [118, -73.6, 6], ...curve([127, -68], [131, -59], [130.6, -49.6]), [125, -41.6, 5]]],
    round: 2.2, left: housing, right: housing,
  }));
  const grip = fromEdges([
    [[119, -22], [191, -22], 17.2, 5], [[122, -33], [183, -33], 17, 4.6], [[131.6, -45], [176.6, -45], 16.2, 3.8], [[133.6, -57], [173.6, -57], 15.6, 3.2],
    [[135, -68], [175, -67], 15.8, 2.9], [[139, -79], [181.6, -77], 16.8, 2.7], [[141.6, -90], [191, -88], 17.8, 2.6], [[143, -101], [199, -99], 18.4, 2.5],
    [[146.6, -111], [204.6, -110], 18.5, 2.5], [[145.6, -122], [208, -121], 18.2, 2.5], [[149.4, -132], [210.8, -132], 17.8, 2.6], [[148.4, -143], [213, -143.4], 17.4, 2.7],
    [[147, -151], [214.8, -152], 17.6, 2.8], [[148.4, -153.4], [213.6, -154.6], 16.4, 2.8],
  ]);
  k.loft(grip, { steps: 6 });
  // moulded palm panels, and three pairs of ribs for the fingers
  k.patch(grip, { slot: 'body', t0: 0.49, t1: 0.9, arcs: [[22, 102], [258, 338]], grow: 0.55, rows: 26, cols: 20 });
  for (const t of [0.52, 0.55, 0.68, 0.71, 0.85, 0.88]) k.patch(grip, { slot: 'body', t0: t, t1: t + 0.016, arcs: [[122, 168], [192, 238]], grow: 0.75, rows: 3, cols: 12 });

  // screws, pins and cups
  for (const s of [1, -1]) {
    flush(k, -21.8, -20.8, s * FLANK, 3.2);
    flush(k, 238.4, -38.4, s * 11, 2.8);
    flush(k, 153, -59, s * 15.7, 3);
    flush(k, 182, -128, s * 18.7, 3);
    flush(k, 68.8, -46, s * 17, 2);
    flush(k, 440, -112, s * BODY, 2.8);
    k.moved(spin(s * 1.02), (q) => {
      q.post(226, 0, 2.9, 24, 26.6, 'dark');
      q.post(226, 0, 2.3, 24, 26.7, 'bolt');
      q.post(226, 0, 1.3, 26, 26.8, 'dark');
    });
    // safety: ribbed roller in its window, a white and a red mark above
    for (let i = 0; i < 7; i++) k.box(89.4 + i * 2, 90.8 + i * 2, -36.4, -28.2, s > 0 ? 15 : -18.4, s > 0 ? 18.4 : -15, 'steel', 0.4);
    k.pin(104.4, -15, 1.4, s * 24, s * 24.62, 'white');
    k.pin(88.6, -15, 1.4, s * 24, s * 24.62, 'red');
    // sling cup
    k.moved(new THREE.Matrix4().makeRotationY((-s * PI) / 2).setPosition(451, -12, 0), (q) => {
      q.pipe(FLANK - 6, FLANK + 7, 7.6, 5, { slot: 'steel' });
      q.tube(FLANK - 6, FLANK + 1, 5.2, { slot: 'dark' });
    });
  }
  for (const x of [96, 127, 158, 189]) hole(k, x, -12, -FLANK);
  for (const x of [66, 364]) flush(k, x, x > 200 ? -7 : -12, -FLANK);
  for (const x of [66, 82, 300, 400]) flush(k, x, x > 200 ? -7 : -12, FLANK, x === 82 ? 3.8 : 2.8);
  flush(k, 369, -49, -BODY, 2.8);
  flush(k, 369, -52, BODY, 2.8);

  // magazine release: long lever on the right, button on the left
  k.side(lever(0.7), 3, { z: -(BODY - 1.7), slot: 'steel', bevel: 0.5 });
  for (let i = 0; i < 5; i++) k.box(402.4, 413.8, -41.8 + i * 3, -40.2 + i * 3, -BODY - 0.9, -BODY + 1, 'steel', 0.3);
  k.box(352, 366, -32.4, -28.4, -BODY - 0.5, -BODY + 1, 'dark', 0.3);
  k.box(358.6, 369.2, -44.4, -29.8, BODY - 2, BODY + 1.2, 'steel', 0.8);
  for (let i = 0; i < 6; i++) k.box(359.4, 368.4, -43.4 + i * 2.3, -42.2 + i * 2.3, BODY + 1, BODY + 1.8, 'steel', 0.3);

  // knurled foot wheel under the stock
  k.post(422, 0, 17.4, -131.4, -125, 'bolt');
  k.moved(new THREE.Matrix4().makeRotationZ(PI / 2).setPosition(422, 0, 0), (q) => q.knurl(-131, -126.2, 17.4, 64, { slot: 'bolt', size: 1 }));
  k.post(422, 0, 14, -133.4, -131, 'steel');
}

/* ---------- bolt, trigger, magazine, butt ---------- */

export function bolt(k) {
  const slot = 'bolt';
  const y = 2;
  k.turn([[286, 0], [286, 10.4], [287, 11.4], [352, 11.4], [352, 0]], { y, slot });
  k.turn([[261, 0], [261, 9], [287, 9], [287, 0]], { y, slot });
  k.knurl(263, 285, 8.8, 9, { y, slot: 'dark', size: 2.6 });
  k.turn([[250.4, 0], [250.4, 9.4], [251.6, 10.8], [261, 10.8], [262, 9.8], [262, 0]], { y, slot });
  // arm with a knee, ball at the end
  const rod = (list, r) => {
    const path = new THREE.CatmullRomCurve3(list.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    k.add(new THREE.TubeGeometry(path, 28, r, 14));
  };
  rod([[255.6, 3, -7], [255.8, 1, -14], [257, -3.6, -20.6], [261.6, -15.6, -30], [268.4, -33, -41.4]], 4.4);
  const ball = new THREE.SphereGeometry(13.6, 40, 28);
  ball.translate(270.6, -38.6, -45);
  k.add(ball);
  k.pin(255.6, 2, 5.6, -13.4, -8, slot);
}

export function trigger(k) {
  k.side([[101.6, -36], [110.4, -36], ...curve([110.6, -48], [109.6, -58]), [106.6, -69, 2], [102.4, -70.4, 1.6], ...curve([104, -62], [103.4, -50])], 8, { bevel: 1.6 });
  k.pin(106, -40, 1.7, -5.4, 5.4, 'steel');
}

export function magazine(k) {
  // drawn lying down: x along the gun, then its height
  k.moved(spin(-PI / 2), (q) => {
    const box = (x0, x1, half, y0, y1, r, slot) => q.side([[x0, -half, r], [x1, -half, r], [x1, half, r], [x0, half, r]], y1 - y0, { z: (y0 + y1) / 2, bevel: 0.6, slot });
    box(245.6, 345.4, 11.8, -101, -48, 3.4);
    box(248.4, 276, 12.5, -98.6, -50, 0.8);
    box(285.6, 341.6, 12.5, -98.6, -50, 0.8);
    box(244.2, 347, 13.2, -104, -100.6, 3.8);
  });
}

export function butt(k) {
  // spacers that carry on the section of the chassis
  const half = [[10, 21.2], [23.6, 8.2], [23.6, -13], [17, -24.6], [18.4, -26], [18.4, -128, 4], [14, -130.6, 4]];
  const section = [...half, ...half.map(([z, y, r]) => [-z, y, r]).reverse()];
  for (const x of [REAR, REAR + 9, REAR + 18]) k.along(section, x + 0.2, x + 9.1, { bevel: 0.9 });
  // rubber pad, taller than the rest, with a toothed back
  const back = Array.from({ length: 27 }, (_, i) => {
    const y = 8 - i * 5;
    return [507.4 - ((y + 40) / 47) ** 2 * (y > -40 ? 2.6 : 3) + (i % 2 ? 0 : -1.2), y, 0.4];
  });
  k.side([[489, -131, 2], [489, 20.6], [479, 21.4, 1.5], [479, 36, 5], [485, 42, 5], [497, 42, 7], [503.4, 24, 9], ...back, [498, -131, 4]], 45, { slot: 'rubber', bevel: 4.4, rings: 4 });
}
