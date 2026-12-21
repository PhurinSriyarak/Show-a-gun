// Magazines. Rifle bodies are skins with their panels raised or pressed in;
// drums and pistol magazines are put together from plain solids.
import * as THREE from 'three';
import { any, area, onSleeve, sleeve, stroke } from './relief.js';

const { PI } = Math;
const at = (x, y = 0, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z);

/* ---------- rifle magazines ---------- */

const WELL = 55.2; // middle of the magazine well, front to back
const TOP = -15.4; // upper edge, hidden between the receivers

/** Straight inside the well, then one even curve toward the muzzle. */
function rifleBody({ length, straight = length, bend = 0, slant = 0, half = 11.4, depth = 61, front = 5, rear = 2.4 }) {
  const k = bend / Math.max(1, length - straight);
  return {
    length, slant, half, depth, front, rear,
    bend: (v) => (v > straight ? k : 0),
    axis(v) {
      const a = Math.max(0, v - straight) * k;
      if (!a) return { x: WELL, y: TOP - v, a: 0 };
      return { x: WELL - (1 - Math.cos(a)) / k, y: TOP - straight - Math.sin(a) / k, a };
    },
    // the curve itself needs a cut every so often
    lines: k ? [[(q, v) => v, ...Array.from({ length: Math.ceil((length - straight) / 13) }, (_, i) => straight + i * 13)]] : [],
  };
}

/** Draw at a point of the centre line; y runs up along it. */
const along = (k, body, v, fn) => {
  const { x, y, a } = body.axis(v);
  k.moved(new THREE.Matrix4().makeRotationZ(-a).setPosition(x, y, 0), fn);
};

const skin = (k, body, steps, slot) => k.add(sleeve({ ...body, steps: [{ to: 0 }, ...steps] }), slot);

/** Feed tube and winding gear on top, as on airsoft magazines. */
function feedTop(k) {
  k.box(WELL - 24, WELL + 6, TOP - 1, TOP + 3.4, -6.6, 6.6, 'steel', 1);
  k.post(WELL - 16, 0, 5.2, TOP, TOP + 6.6, 'steel');
  k.post(WELL - 16, 0, 3.4, TOP, TOP + 6.7, 'dark');
  k.box(WELL + 10, WELL + 25, TOP - 1, TOP + 0.6, -5, 5, 'dark', 0.4);
}

/** Small raised blocks on both flanks: list of [q, v]. */
function studs(k, body, spots, [w, h, rise], slot) {
  const on = onSleeve(body);
  for (const [q, v, base = 0] of spots) {
    const p = on(q, v, base + rise / 2 - 0.2);
    for (const side of [1, -1]) {
      const g = new THREE.BoxGeometry(w, h, rise + 0.4);
      const out = new THREE.Vector3(p.nu * p.c, -p.nu * p.s, p.nz * side);
      const up = new THREE.Vector3(p.s, p.c, 0);
      g.applyMatrix4(new THREE.Matrix4().makeBasis(up.clone().cross(out), up, out).setPosition(p.x, p.y, p.z * side));
      k.add(g, slot);
    }
  }
}

const grid = (q0, q1, nq, v0, v1, nv, shift = 0, base) =>
  Array.from({ length: nq * nv }, (_, i) => {
    const [c, r] = [i % nq, Math.floor(i / nq)];
    return [q0 + ((q1 - q0) * (c + (r % 2 ? shift : 0))) / (nq - 1 || 1), v0 + ((v1 - v0) * r) / (nv - 1 || 1), base];
  });

const cell = (q0, q1, v0, v1, r) => area([[q0, v0, r], [q1, v0, r], [q1, v1, r], [q0, v1, r]]);
const AROUND = 70; // past the middle of the front and back faces
const PRESSED = { by: -0.95, wall: 0.8, climb: 'round' };

/** Slot for the catch, up near the rear. */
const catchSlot = { on: cell(10, 23.5, 17, 24.5, 1.6), by: -2, wall: 0.6, climb: 'round' };

/** Curved polymer body: smooth inside the well, then rows of panels between thin bands. */
function longPolymer(k) {
  const body = rifleBody({ length: 163, straight: 46, bend: 0.23 });
  const rows = [66, 86.4, 106.8, 127.2];
  skin(k, body, [
    // thicker body below the well, meeting it along the slope of its mouth
    { on: area([[-80, 43.4], [80, 70.6], [80, 300], [-80, 300]]), by: 1.2, wall: 1.3, climb: 'round' },
    { on: cell(25, AROUND, 59.4, 63, 1), by: 1.3, wall: 0.9 },
    { on: any(rows.flatMap((v) => [
      cell(-AROUND, -21.5, v, v + 16.8, 3.2),
      cell(-14.6, 11.6, v, v + 16.8, 2.4),
      cell(18.4, AROUND, v, v + 16.8, 2.4),
    ])), ...PRESSED },
    catchSlot,
  ]);
  feedTop(k);
  studs(k, body, grid(-13, 27, 11, 148.6, 159.6, 5, 0, 1.2), [1.3, 1.9, 0.6]);
  studs(k, body, grid(-38, -24, 4, 148.6, 159.6, 5, 0, 1.2), [1.3, 1.9, 0.6]);
  along(k, body, body.length, (q) => {
    // rim, then the floor plate sliding under it
    q.side([[-33, 2.4, 1.6], [32.4, 2.4, 1.6], [32.8, -2.4, 0.8], [-33.6, -2.4, 0.8]], 27.2, { bevel: 0.9 });
    q.side([[-32, -1, 0.4], [32, -1, 0.4], [32, -4, 0.4], [-32, -4, 0.4]], 25.4, { bevel: 0.3 });
    q.side([[-33.8, -2.9, 0.8], [33, -2.9, 0.8], [33.6, -10, 3.2], [-35, -10, 4]], 27.8, { bevel: 1.2 });
    q.post(2, 0, 3.4, -10.3, -9.6, 'dark');
  });
}

/** Short straight polymer body with big rounded panels and a rubbery foot. */
function shortPolymer(k) {
  const body = rifleBody({ length: 104, half: 11.4 });
  skin(k, body, [
    { on: cell(-AROUND, AROUND, 58.6, 300), by: 1.2, wall: 1.2, climb: 'round' },
    { on: any([
      cell(-AROUND, -19.6, 63.4, 81.6, 4.4), cell(-13.4, 12.6, 63.4, 81.6, 4.4), cell(17.6, AROUND, 63.4, 81.6, 4.4),
      cell(-AROUND, -19.6, 86.6, 140, 4.4), area([[-9, 87, 4], [26.4, 87, 2.4], [23.6, 99, 3.4], [-9, 100.4, 4]]),
    ]), ...PRESSED },
    // plain inlay on the upper half
    { on: cell(-4, 14.6, 12, 54, 1), by: -0.4, wall: 0.4, climb: 'flat' },
    catchSlot,
  ]);
  feedTop(k);
  along(k, body, body.length, (q) => {
    q.side([[-33.6, 2.6, 2], [33, 2.6, 2], [34.6, -10.6, 4], [-36, -10.6, 4.6]], 29, { bevel: 3 });
    q.side([[-32.6, 4, 0.6], [32, 4, 0.6], [32, 2, 0.6], [-32.6, 2, 0.6]], 26.2, { bevel: 0.6 });
  });
}

/** Folded sheet metal with three long ribs a side and a flush floor plate. */
function sheetMetal(k, body) {
  const L = body.length;
  const s = body.slant;
  skin(k, body, [
    { on: any([
      stroke([[20.4, -20], [20.4, 300]], 7),
      // the middle rib stops short of the floor with a round end
      stroke([[3.2, -20], [3.2, L - 8 + s * 3]], 7),
      stroke([[-15.8, -20], [-15.8, 300]], 7),
    ]), by: 1, wall: 2.4 },
    // folded seam along the spine
    { on: cell(26.4, AROUND, -20, 400), by: -0.55, wall: 0.4, climb: 'flat' },
    { on: cell(10, 17, 17, 25, 1.4), by: -1.6, wall: 0.5, climb: 'round' },
  ]);
  feedTop(k);
  along(k, body, L, (q) => q.moved(new THREE.Matrix4().makeRotationZ(-Math.atan(s)), (p) => {
    p.side([[-31.2, 1.2, 0.6], [31, 1.2, 0.6], [31, -1.4, 0.8], [-31.2, -1.4, 0.8]], body.half * 2 + 0.4, { bevel: 0.6 });
    for (const [x0, x1] of [[-27, -18], [9, 20]]) p.side([[x0, 0.5, 0.4], [x1, 0.5, 0.4], [x1, -2.5, 0.6], [x0, -2.5, 0.6]], body.half * 2 + 1.6, { bevel: 0.5 });
  }));
}

/** One dummy round lying front to back, tip toward the muzzle. */
function dummyRound(q, y, z) {
  q.turn([[28.4, 0], [28.4, 4.3], [27.2, 4.6], [26.6, 4.1], [25.4, 4.1], [24.8, 4.6], [-10, 4.4], [-14.4, 3.1], [-19, 3.1], [-19, 0]], { slot: 'brass', seg: 12, y, z });
  q.turn([[-18.6, 2.8], [-22, 2.5], [-25.6, 1.4], [-28.4, 0.2]], { slot: 'bolt', seg: 12, y, z });
}

/** See-through body with collar, bands and ribs; the dummy rounds show inside. */
function clearBody(k) {
  const body = rifleBody({ length: 150, straight: 52, bend: 0.21, half: 11.6 });
  const cells = [[-11.2, 5], [7, 16.4], [18.6, 70]];
  skin(k, body, [
    { on: cell(-AROUND, AROUND, 57.6, 300), by: 0.7, wall: 0.6, climb: 'round' },
    { on: any([cell(-AROUND, AROUND, 57.6, 66.4), cell(-AROUND, AROUND, 92.6, 97), cell(-AROUND, AROUND, 121.6, 126)]), by: 1.1, wall: 0.7, climb: 'round' },
    { on: any([[68.4, 90.6], [99, 119.6], [128, 147.6]].flatMap(([a, b]) => [cell(-70, -13, a, b, 2), ...cells.map(([c, d]) => cell(c, d, a, b, 1))])), by: -0.6, wall: 0.5, climb: 'flat' },
    { on: cell(-12.4, -10.2, 3, 54, 0.8), by: 0.7, wall: 0.5, climb: 'flat' },
    catchSlot,
  ], 'smoke');
  const pattern = (q0, q1, n, v0, v1, rows) => studs(k, body, grid(q0, q1, n, v0, v1, rows, 0.5, 0), [1.4, 1.5, 0.5], 'smoke');
  pattern(-9, 1.6, 4, 70.6, 88.6, 8);
  pattern(-9, 1.6, 4, 101, 117.8, 8);
  for (const [a, b, n] of [[-24, -16, 3], [-9, 1.6, 4], [9, 13.4, 2], [20.6, 26, 2]]) pattern(a, b, n, 130, 145.6, 7);
  feedTop(k);
  for (let i = 0; i < 27; i++) along(k, body, 8.5 + i * 5, (q) => dummyRound(q, 0, i % 2 ? 4.4 : -4.4));
  along(k, body, body.length, (q) => {
    // follower stop, dark skirt and coloured floor plate
    q.box(-28, 28, 0.4, 3, -9.6, 9.6, 'dark', 0.6);
    q.side([[-33, 2, 1], [32.6, 2, 1], [32.6, -4, 1], [-20, -4, 4], [-22, -10, 4], [-35, -9, 2]], 27, { slot: 'rubber', bevel: 1.4 });
    q.side([[-35.2, -8.4, 1], [-22, -8.8, 4], [-19, -3, 4], [33, -3, 1], [33, -11.6, 1.6], [-28, -13, 8]], 27.4, { bevel: 1.4 });
  });
}

/* ---------- 9mm magazines ---------- */

// 9mm magazines lean the other way: the foot sits further back than the mouth.
const NINE = 0.096;
const nineX = (y) => 48.7 + (-25 - y) * NINE;
const nineAt = (y) => new THREE.Matrix4().makeRotationZ(NINE).setPosition(nineX(y), y, 0);

/** Double-stack stick body from y = -24 down, rounded at the front. */
function nineBody(k, len) {
  k.moved(nineAt(-24), (q) => {
    q.loft([[0, 0, 0, 21, 21, 10.6, 5], [0, -2, 0, 22.4, 22, 11.4, 5], [0, -len + 1, 0, 22.4, 22, 11.4, 5], [0, -len, 0, 22, 21.6, 11, 5]], { steps: 1 });
    // feed lips and the first BB
    q.box(-16, 14, -1, 4, -7, 7, 'body', 1.6);
    q.tube(-17, -9, 3.6, { y: 4.4, slot: 'steel', seg: 24 });
    for (const s of [1, -1]) q.side([[11, -4, 1], [11, -len + 4, 1], [13, -len + 4, 1], [13, -4, 1]], 1, { z: s * 11.2, slot: 'dark', bevel: 0.2 });
  });
}

function nineStick(k, len) {
  nineBody(k, len);
  k.moved(nineAt(-24), (q) => {
    // thicker sleeve below the well, count holes down the back edge, flared foot
    q.side([[-23, -61, 2], [22.6, -61, 2], [22.6, -len + 8, 1], [-23, -len + 8, 1]], 24.4, { bevel: 2.6 });
    for (const s of [1, -1]) {
      for (let y = -78; y > -len + 18; y -= 13) q.pin(17.4, y, 1.7, s * 11, s * 12.4, 'dark');
      q.side([[-15, -74, 3], [5, -74, 3], [5, -len + 18, 3], [-15, -len + 18, 3]], 1.2, { z: s * 12.2, bevel: 0.5 });
      for (let i = 0; i < 5; i++) q.box(-13, 3, -len + 22 + i * 5, -len + 24.4 + i * 5, s > 0 ? 12.2 : -13.6, s > 0 ? 13.6 : -12.2, 'body', 0.6);
    }
    q.side([[-24, -len + 9, 2], [23.6, -len + 9, 2], [26, -len - 6, 3], [22, -len - 9, 3], [-27, -len - 9, 4], [-27, -len - 4, 3]], 28, { bevel: 3 });
    for (let i = 0; i < 4; i++) q.box(-28, -25, -len - 6 + i * 3, -len - 4.6 + i * 3, -8, 8, 'body', 0.5);
  });
}

// Drums lie along the bore: their round faces look at the muzzle and the shooter.
// Drawn around their own centre, with the neck standing on top.
function drum(k, draw) {
  const neck = rifleBody({ length: 80, front: 4 });
  skin(k, neck, [catchSlot, { on: cell(-22, -20.6, 4, 62), by: -0.6, wall: 0.4, climb: 'flat' }]);
  feedTop(k);
  draw((y, fn) => k.moved(at(WELL, y), fn));
}

const ringAt = (q, x, r, w = 1.6, h = 1, opts = {}) => {
  const d = Math.sign(x);
  q.turn([[x - d * 0.6, r - w], [x + d * h, r - w + 0.4], [x + d * h, r + w - 0.4], [x - d * 0.6, r + w]], { seg: 64, ...opts });
};

/** Long drum: smooth barrel, bevelled caps and four clasps along its length. */
function barrelDrum(place) {
  place(-150, (q) => {
    q.side([[-39, 34], [-39, 64, 2], [38, 64, 2], [43, 34]], 35, { bevel: 2.4 });
    q.side([[-42, 63, 1], [-42, 67, 1.4], [40, 67, 1.4], [40, 63, 1]], 38, { bevel: 1 });
    q.side([[-24, 50], [-24, 61, 2], [26, 61, 2], [26, 50]], 37, { bevel: 1.4 });
    q.moved(at(-5), (d) => {
      d.turn([[-47, 0], [-47, 41], [-45, 44], [-34, 54.6], [-32, 55.6], [-30, 55.6], [-29.4, 54.4], [29.4, 54.4], [30, 55.6], [32, 55.6], [34, 54.6], [45, 44], [47, 41], [47, 0]], { seg: 80 });
      for (let i = 0; i < 4; i++) {
        const turn = PI / 4 + (i * PI) / 2;
        d.side([[-48, 34], [-50.5, 42, 3], [-37, 59.6, 4], [37, 59.6, 4], [50.5, 42, 3], [48, 34]], 25, { bevel: 4 }).rotateX(turn);
        for (const s of [1, -1]) {
          // seam between cap and barrel, and the slot of the catch
          d.box(s * 33 - 0.4, s * 33 + 0.4, 50, 59.8, -8.6, 8.6, 'dark', 0.1).rotateX(turn);
          d.side([[s * 40, 55.9], [s * 45.4, 48.9], [s * 43, 47], [s * 38, 54]], 10, { slot: 'dark', bevel: 0 }).rotateX(turn);
        }
      }
      for (const s of [1, -1]) {
        ringAt(d, s * 47, 23, 1.2, 0.7);
        d.tube(s > 0 ? 46.8 : -47.5, s > 0 ? 47.5 : -46.8, 21.6, { slot: 'body', seg: 64 });
        for (const up of [1, -1]) d.box(s > 0 ? 46 : -48.4, s > 0 ? 48.4 : -46, up > 0 ? 36 : -43, up > 0 ? 43 : -36, -9, 9, 'body', 1);
      }
      // winding shaft and its folding lever on the front face
      d.tube(-48.2, -47.2, 4.4, { slot: 'dark', seg: 24 });
      d.tube(-52, -47, 2.8, { slot: 'steel', seg: 6 });
      d.along([[8, 47, 4], [-14, 50, 8], [-33, 39, 9], [-40, 25, 4], [-34, 21, 4], [-27, 33, 8], [-12, 41, 8], [7, 38, 4]], -54, -47.4, { bevel: 1.8 });
      d.pipe(-55.4, -50, 6.4, 3, { z: -36, y: 26 });
    });
  });
}

/** Wide flat drum: winding disc with six finger slots, clamps round the rim. */
function discDrum(place) {
  place(-145, (q) => {
    q.side([[-26, 50], [-35, 61, 4], [-35, 66, 2], [35, 66, 2], [35, 61, 4], [26, 50]], 33, { bevel: 2.4 });
    q.turn([[-25, 0], [-25, 48], [-28, 50], [-28, 56.6], [-25, 59], [-5, 59], [-3.6, 57], [3.6, 57], [5, 59], [25, 59], [28, 56.6], [28, 50], [25, 48], [25, 0]], { seg: 88 });
    q.turn([[-1, 56], [-1, 57.4], [1, 57.4], [1, 56]], { slot: 'dark', seg: 88 });
    for (let i = 0; i < 8; i++) {
      const turn = ((i + 0.5) / 8) * 2 * PI;
      q.side([[-30, 49], [-30.6, 57, 2], [-25, 63.4, 3], [25, 63.4, 3], [30.6, 57, 2], [30, 49]], 17, { bevel: 2.4 }).rotateX(turn);
      q.side([[-31, 50], [-31.6, 55.6, 2], [-27, 61, 2], [27, 61, 2], [31.6, 55.6, 2], [31, 50]], 9, { bevel: 1.8 }).rotateX(turn);
    }
    for (const s of [1, -1]) {
      const x = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
      q.turn([[s * 24, 47], [s * 26.4, 46], [s * 27.4, 43], [s * 27.4, 0]], { seg: 80 });
      for (let i = 0; i < 6; i++) {
        const turn = (i / 6) * 2 * PI + 0.26;
        q.along([[-7, 17, 6], [7, 17, 6], [6.4, 42, 2], [-6.4, 42, 2]], ...x(27, 32), { bevel: 1.2, holes: [[[-3, 21.5, 2.9], [3, 21.5, 2.9], [3, 39.4, 1], [-3, 39.4, 1]]] }).rotateX(turn);
        q.along([[-3.4, 21], [3.4, 21], [3.4, 40], [-3.4, 40]], ...x(27.2, 27.9), { bevel: 0, slot: 'dark' }).rotateX(turn);
        for (let j = 0; j < 3; j++) q.box(...x(26.8, 29.4), 25 + j * 5.4, 28.4 + j * 5.4, 6.6, 12.4, 'body', 0.8).rotateX(turn);
      }
      ringAt(q, s * 27.4, 14.6, 1.1, 1.6);
      ringAt(q, s * 27.4, 9.4, 0.8, 2);
      q.tube(...x(27, 30), 7, { seg: 40 });
      q.tube(...x(29.8, 30.5), 3.6, { slot: 'bolt', seg: 24 });
      q.tube(...x(30.3, 30.8), 1.8, { slot: 'dark', seg: 6 });
    }
  });
}

/** Slim drum: screwed rim, round cover with six pebbled segments. */
function slimDrum(place, neck = 34) {
  place(-147, (q) => {
    q.side([[-20, 42], [-neck, 60, 8], [-neck, 67, 2], [neck, 67, 2], [neck, 60, 8], [18, 42]], 30, { bevel: 2.6 });
    q.side([[4, 56], [4, 63, 1.4], [18, 63, 1.4], [18, 56]], 31.4, { bevel: 0.8 });
    q.turn([[-24, 0], [-24, 42], [-22, 47], [-17, 52.6], [-15, 53.4], [16, 53.4], [18, 52.4], [21, 49], [21, 0]], { seg: 80 });
    q.turn([[14.6, 53], [14.8, 53.7], [15.6, 53.7], [15.8, 53]], { slot: 'dark', seg: 80 });
    for (let i = 0; i < 6; i++) {
      const turn = ((i + 0.5) / 6) * 2 * PI;
      q.side([[-24, 40], [-24.6, 46, 2], [-18, 54.6, 2], [-8, 54.6, 2], [-8, 40]], 12, { bevel: 2 }).rotateX(turn);
      const y = Math.cos(turn) * 45.6;
      const z = Math.sin(turn) * 45.6;
      q.tube(-25.6, -23, 2.7, { y, z, slot: 'steel', seg: 20 });
      q.tube(-25.9, -25.4, 1.4, { y, z, slot: 'dark', seg: 6 });
    }
    q.turn([[-23, 40], [-26, 39], [-28, 36.6], [-28, 0]], { seg: 72 });
    const arc = (r0, r1, a0, a1) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) pts.push([Math.sin(a0 + ((a1 - a0) * i) / 8) * r1, Math.cos(a0 + ((a1 - a0) * i) / 8) * r1]);
      for (let i = 8; i >= 0; i--) pts.push([Math.sin(a0 + ((a1 - a0) * i) / 8) * r0, Math.cos(a0 + ((a1 - a0) * i) / 8) * r0]);
      return pts;
    };
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI;
      q.along(arc(22, 33.5, a + 0.1, a + 0.95), -29.4, -27.4, { bevel: 0.6 });
      for (let r = 25; r < 32; r += 3) for (let j = 0; j < 7; j++) {
        const b = a + 0.2 + j * 0.108;
        q.box(-29.9, -29, Math.cos(b) * r - 0.6, Math.cos(b) * r + 0.6, Math.sin(b) * r - 0.6, Math.sin(b) * r + 0.6, 'dark', 0.2);
      }
    }
    ringAt(q, -28, 17.6, 1.2, 1.4);
    q.tube(-29, -27.6, 15, { seg: 56 });
    ringAt(q, 21, 34, 1.6, 1);
    q.box(-10, 8, -57, -51, -5, 5, 'steel', 1.4);
  });
}

export const magazines = {
  poly30: longPolymer,
  poly20: shortPolymer,
  steel30: (k) => sheetMetal(k, rifleBody({ length: 170, straight: 88, bend: 0.2, slant: 0.04, half: 10.9, front: 3.4, rear: 1.6 })),
  steel20: (k) => sheetMetal(k, rifleBody({ length: 98, slant: 0.135, half: 10.9, front: 3.4, rear: 1.6 })),
  clear30: clearBody,
  drum: (k) => drum(k, barrelDrum),
  discdrum: (k) => drum(k, discDrum),
  slimdrum: (k) => drum(k, slimDrum),
  nine: (k) => nineStick(k, 178),
  ninedrum(k) {
    nineBody(k, 66);
    slimDrum((y, fn) => k.moved(nineAt(y), fn), 26);
  },
};
