// Handguards. Display shapes only: flat-sided tubes cut with windows, a top
// rail at the height of the upper's, nothing modelled inside but the nut.
// x runs to the rear: the handguard ends at x = BACK against the upper and
// reaches forward to x = -len.
import * as THREE from 'three';

const { PI } = Math;
// The upper's front face is at x = 3.4: every handguard runs back to meet it.
const BACK = 3;

/* ---------- the first six ---------- */

/**
 * One flat of a many-sided tube. `rake` slants the front so the top reaches
 * further forward than the bottom, like most free-float rails.
 */
function facet(k, x0, x1, { apothem, sides = 8, index, holes = [], thickness = 2.6, rake = 0, slot }) {
  const angle = (index * 2 * PI) / sides;
  const half = apothem * Math.tan(PI / sides) + 0.3;
  const front = (v) => x0 + rake * (apothem - (v * Math.cos(angle) + apothem * Math.sin(angle)));
  const inside = (hole) => hole.every(([x, y]) => x > front(y) + 1.6);
  const g = k.side([[front(-half), -half], [x1, -half], [x1, half], [front(half), half]], thickness, {
    bevel: 0.5, z: apothem - thickness / 2, holes: holes.filter(inside), slot,
  });
  g.rotateX(-angle);
}

/** Evenly spaced slots; `lean` turns them into parallelograms. */
const slotRow = (x0, x1, half, { pitch = 40, len = 31, lean = 0, shift = 0 } = {}) => {
  const out = [];
  const n = Math.floor((x1 - x0 - 12) / pitch);
  const start = (x0 + x1 - n * pitch) / 2 + (pitch - len) / 2 + shift;
  const r = Math.min(half * 0.95, 3.6);
  for (let i = 0; i < n; i++) {
    const a = start + i * pitch;
    out.push([[a - lean / 2, -half, r], [a + len - lean / 2, -half, r], [a + len + lean / 2, half, r], [a + lean / 2, half, r]]);
  }
  return out;
};

const roundHoles = (x0, x1, r, pitch) => {
  const out = [];
  for (let x = x0 + 14; x < x1 - 10; x += pitch) {
    out.push(Array.from({ length: 8 }, (_, i) => [x + Math.cos((i / 8) * 2 * PI) * r * 1.08, Math.sin((i / 8) * 2 * PI) * r * 1.08, r * 0.4]));
  }
  return out;
};

function topRail(k, len) {
  k.rail(-len + 1, BACK - 1.2, 33);
  k.along([[-9.5, 18], [9.5, 18], [7.8, 26], [-7.8, 26]], -len, BACK);
}

/** Barrel nut clamp: split block under the rear with two cross bolts. */
function clampBlock(k, y = -22) {
  k.box(-34, 0, y - 5, y + 4, -7, 7, 'body', 2);
  for (const x of [-26, -8]) for (const s of [1, -1]) k.bolt(x, y - 1.2, s * 7, 2.6);
  for (const s of [1, -1]) k.side([[-14, 6, 2], [-14, 16, 3], [6, 16, 3], [6, 6, 2]], 3, { z: s * 18.4, bevel: 0.8 });
}

function freeFloat(k, len, { upper, side, rake = 0.36 } = {}) {
  const x0 = -len;
  for (let i = 0; i < 8; i++) {
    if (i === 2) continue; // the rail goes here
    const main = i % 2 === 0;
    const low = i === 5 || i === 7;
    facet(k, x0, BACK, {
      apothem: 22, index: i, rake,
      holes: main || low ? slotRow(x0 + 14, -8, 3.5, side) : upper(x0 + 8, -8),
    });
  }
  k.pipe(BACK - 28, BACK, 22.6, 18);
  k.pipe(-44, -38, 20.4, 18);
  topRail(k, len);
  clampBlock(k);
}

const ovals = (x0, x1) => slotRow(x0, x1, 3.6, { pitch: 20, len: 13 });

const firstSix = {
  slot10: (k) => freeFloat(k, 250, { upper: ovals }),
  slot13: (k) => freeFloat(k, 330, { upper: ovals }),
  blade12: (k) => freeFloat(k, 300, {
    rake: 0.6,
    upper: (a, b) => slotRow(a, b, 6, { pitch: 24, len: 13, lean: 11 }),
    side: { pitch: 48, len: 33, lean: 6 },
  }),
  quad9(k) {
    const x0 = -230;
    for (let i = 0; i < 8; i++) {
      facet(k, x0, BACK, { apothem: 20.5, index: i, thickness: 3, holes: i % 2 ? roundHoles(x0, -6, 4.3, 17) : [] });
    }
    topRail(k, 230);
    for (const a of [PI / 2, -PI / 2, PI]) k.rail(x0 + 1, -2, 27, { turnX: a });
    k.pipe(x0 - 1, x0 + 5, 22, 17);
    k.pipe(BACK - 8, BACK, 23, 17);
    for (const s of [1, -1]) for (const x of [-14, -38]) k.bolt(x, -14.5, s * 16.4, 2.6);
  },
  classic(k) {
    // two-piece round guard: smooth taper, finger ribs below, vent holes above
    k.turn([[-190, 12], [-190, 21], [-184, 24.5], [-30, 30], [-10, 28.5], [-6, 25], [BACK, 24], [BACK, 12]], { seg: 56 });
    for (let i = 0; i < 11; i++) {
      const x = -176 + i * 13.2;
      const r = 24.8 + ((x + 184) / 154) * 5.4;
      k.turn([[x, r - 1.6], [x + 1.5, r + 0.7], [x + 6, r + 0.7], [x + 7.5, r - 1.6]], { seg: 56 });
    }
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) {
      k.pin(-170 + i * 16.5, 0, 3, 22, 25.9 + i * 0.52, 'dark').rotateX(s > 0 ? -0.95 : -(PI - 0.95));
    }
    topRail(k, 189);
    // delta ring against the upper
    k.turn([[-8, 22], [-5, 31], [1, 31], [BACK, 24]], { slot: 'steel', seg: 48 });
    k.knurl(-5, 1, 30.6, 34, { slot: 'steel', size: 1.6 });
    k.pipe(-197, -189, 20, 10, { slot: 'steel' });
  },
  hex11(k) {
    const x0 = -280;
    for (let i = 0; i < 12; i++) {
      if (i === 3) continue;
      const holes = [];
      for (let x = x0 + 16 + (i % 2) * 7; x < -34; x += 14) {
        holes.push(Array.from({ length: 6 }, (_, j) => [x + Math.cos((j / 6) * 2 * PI) * 4.9, Math.sin((j / 6) * 2 * PI) * 4.9]));
      }
      facet(k, x0, BACK, { apothem: 22, sides: 12, index: i, holes, rake: 0.3, thickness: 2.2 });
    }
    k.pipe(BACK - 24, BACK, 23, 18);
    k.pipe(x0 + 14, x0 + 19, 21.4, 19);
    topRail(k, 280);
    clampBlock(k);
  },
};

/* ---------- windows ---------- */

// Window outlines are [x, v] points (v up the face from its middle line), with an
// optional corner radius as a third number, like every other outline here.
export const slotAt = (x0, x1, v0, v1, r = Math.min(x1 - x0, v1 - v0) * 0.48) => [[x0, v0, r], [x1, v0, r], [x1, v1, r], [x0, v1, r]];
/** Parallelogram: `w` wide, from v0 up to v1, its top end shifted by `dx`. */
export const lean = (x, w, v0, v1, dx, r = 1.3) => [[x, v0, r], [x + w, v0, r], [x + w + dx, v1, r], [x + dx, v1, r]];
export const round = (x, v, r, n = 18) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * PI), v + r * Math.sin((i / n) * 2 * PI), 0.6]);
/** Pointed both ends, widest (`w` each side of v) at `peak` of the way from xa to xb. */
function spindle(xa, xb, v, w, peak = 0.6, n = 12) {
  const p = Math.log(0.5) / Math.log(peak);
  const at = (t, s) => [xa + (xb - xa) * t, v + s * w * Math.sin(PI * t ** p), 0.5];
  const out = [];
  for (let i = 0; i <= n; i++) out.push(at(i / n, 1));
  for (let i = n - 1; i > 0; i--) out.push(at(i / n, -1));
  return out;
}
/** `size`-long windows from x0 to x1, `pitch` apart and centred in the run. */
function every(x0, x1, pitch, size, make) {
  const n = Math.max(0, Math.floor((x1 - x0 - size) / pitch) + 1);
  const start = x0 + (x1 - x0 - (n - 1) * pitch - size) / 2;
  return Array.from({ length: n }, (_, i) => make(start + i * pitch));
}

const areaOf = (poly) => poly.reduce((s, p, i) => s + p[0] * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * p[1], 0) / 2;

/** Keep the part of a convex outline where a·x + b·v <= c. */
function clip(poly, [a, b, c]) {
  const out = [];
  const f = (p) => a * p[0] + b * p[1] - c;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const [fp, fq] = [f(p), f(q)];
    if (fp <= 0) out.push(p);
    if (fp * fq < 0) {
      const t = fp / (fp - fq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out.filter((p, i) => Math.hypot(p[0] - out[(i + 1) % out.length][0], p[1] - out[(i + 1) % out.length][1]) > 0.4);
}

/** Convex outline moved in by d on every side (out for d < 0); null once it has shrunk away. */
function inset(poly, d) {
  const n = poly.length;
  const turn = Math.sign(areaOf(poly));
  const normal = (p, q) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(-(q[1] - p[1]) / l) * turn, ((q[0] - p[0]) / l) * turn];
  };
  const out = poly.map((p, i) => {
    const a = normal(poly[(i - 1 + n) % n], p);
    const b = normal(p, poly[(i + 1) % n]);
    const k = d / (1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k, p[2]];
  });
  const kept = out.every((p, i) => {
    const q = out[(i + 1) % n];
    const [P, Q] = [poly[i], poly[(i + 1) % n]];
    return (q[0] - p[0]) * (Q[0] - P[0]) + (q[1] - p[1]) * (Q[1] - P[1]) > 0;
  });
  return kept && Math.sign(areaOf(out)) === turn ? out : null;
}

/**
 * Windows of a Warren truss: struts zig-zag between a chord at v = lo (nodes at x0, x0 + bay, ...)
 * and one at v = hi (nodes half a bay on), crossed by a strut along the middle when `mid` is set.
 * Gives the open cells, before they are drawn in to leave the struts.
 */
function warren(x0, x1, lo, hi, { bay = 44, mid = true } = {}) {
  const n = Math.max(1, Math.round((x1 - x0) / bay));
  const b = (x1 - x0) / n;
  const m = (lo + hi) / 2;
  const cells = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + i * b;
    if (mid) {
      cells.push([[x + b / 4, m], [x + (b * 3) / 4, m], [x + b / 2, hi]]);
      cells.push([[x, lo], [x + b, lo], [x + (b * 3) / 4, m], [x + b / 4, m]]);
    } else cells.push([[x, lo], [x + b, lo], [x + b / 2, hi]]);
    if (i < n - 1) {
      if (mid) {
        cells.push([[x + (b * 3) / 4, m], [x + (b * 5) / 4, m], [x + b, lo]]);
        cells.push([[x + b / 2, hi], [x + (b * 3) / 2, hi], [x + (b * 5) / 4, m], [x + (b * 3) / 4, m]]);
      } else cells.push([[x + b / 2, hi], [x + (b * 3) / 2, hi], [x + b, lo]]);
    }
  }
  // the half cells at both ends
  if (mid) {
    cells.push([[x0, m], [x0 + b / 4, m], [x0 + b / 2, hi], [x0, hi]], [[x0, m], [x0, lo], [x0 + b / 4, m]]);
    cells.push([[x1 - b / 4, m], [x1, m], [x1, hi], [x1 - b / 2, hi]], [[x1 - b / 4, m], [x1, lo], [x1, m]]);
  } else cells.push([[x0, lo], [x0 + b / 2, hi], [x0, hi]], [[x1, lo], [x1, hi], [x1 - b / 2, hi]]);
  return cells;
}

/** Cells drawn in by half a strut, cut back to a line, corners rounded; slivers dropped. */
const struts = (cells, strut, r, line) =>
  cells
    .map((c) => (line ? clip(c, line) : c))
    .map((c) => (c.length > 2 ? inset(c, strut / 2) : null))
    .filter((c) => c && Math.abs(areaOf(c)) > 10)
    .map((c) => c.map(([x, v]) => [x, v, r]));

/* ---------- flat-sided tubes ---------- */

/** Octagon seen from the muzzle as [z, y] corners, anticlockwise from the bottom of the left side; `y` moves it up. */
export const octagon = (half, cut, y = 0) =>
  [
    [half, -half + cut], [half, half - cut], [half - cut, half], [-half + cut, half],
    [-half, half - cut], [-half, -half + cut], [-half + cut, -half], [half - cut, -half],
  ].map(([a, b]) => [a, b + y]);
// what each face of an octagon is, from the left side round over the top
const KIND = ['side', 'upper', 'top', 'upper', 'side', 'lower', 'bottom', 'lower'];

/**
 * Flat-sided tube from x0 (front) to x1 (rear), a plate for each face, lofted from the section
 * `front` to `rear` (same faces, same directions). `cut(kind, half)` lays a face out in [x, v]:
 * `through` windows, shallow `sunk` pockets and `deep` windows in a pocket's floor. The right
 * side is a mirror of the left. `add(kind, q, at)` draws more in a face's own frame, where
 * `at(x, v)` gives the spot and +z points out of the face.
 */
export function band(k, x0, x1, front, rear, { cut = () => ({}), add, thickness = 2.6, depth = 1 } = {}) {
  const P = (x, [z, y]) => new THREE.Vector3(x, y, z);
  front.forEach((a0, i) => {
    const kind = KIND[i];
    const j = (i + 1) % front.length;
    const [b0, a1, b1] = [front[j], rear[i], rear[j]];
    const m0 = P(x0, a0).add(P(x0, b0)).multiplyScalar(0.5);
    const m1 = P(x1, a1).add(P(x1, b1)).multiplyScalar(0.5);
    const u = P(0, b0).sub(P(0, a0)).normalize();
    const along = m1.clone().sub(m0);
    const len = along.length();
    along.normalize();
    const out = new THREE.Vector3().crossVectors(along, u);
    const w0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) / 2;
    const w1 = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]) / 2;
    const flip = u.y < -1e-6 ? -1 : 1;
    const at = (x, v) => [((x - x0) / (x1 - x0)) * len, v * flip];
    const place = (list) => list.map((h) => h.map(([x, v, r]) => [...at(x, v), r]));
    const { through = [], sunk = [], deep = [] } = cut(kind, Math.min(w0, w1));
    k.moved(new THREE.Matrix4().makeBasis(along, u, out).setPosition(m0), (q) => {
      // window corners are small: a few segments each keeps the many windows light
      q.side([[0, -w0 - 0.35], [len, -w1 - 0.35], [len, w1 + 0.35], [0, w0 + 0.35]], thickness, {
        bevel: 0.5, z: -thickness / 2, holes: place([...through, ...sunk]), curve: 3,
      });
      if (sunk.length) {
        // the pockets' floor, a plate just under the surface with the windows cut through it as well
        const wide = through.map((h) => (inset(h, -0.15) || h).map((p, n) => [p[0], p[1], h[n][2]]));
        q.side([[0.4, -w0 + 0.4], [len - 0.4, -w1 + 0.4], [len - 0.4, w1 - 0.4], [0.4, w0 - 0.4]], thickness - depth - 0.2, {
          bevel: 0.2, z: -(depth + thickness - 0.2) / 2, holes: place([...wide, ...deep]), curve: 2, rings: 1,
        });
      }
      add?.(kind, q, at);
    });
  });
}

/** Rail along the top on a riser, from x0 to x1. */
function topRun(k, x0, x1) {
  k.rail(x0 + 1, x1 - 1.2, 33);
  k.along([[-8.6, 20.6], [8.6, 20.6], [7.8, 25.6], [-7.8, 25.6]], x0, x1);
}
const mlok = (x0, x1, half, pitch = 40, size = 30) => every(x0, x1, pitch, size, (x) => slotAt(x, x + size, -half, half));
/** Socket screw sunk in a face, seen from outside (in a face frame from band). */
export function screw(q, [l, u], top = -0.2, r = 2.3) {
  q.pin(l, u, r, top - 1.6, top, 'steel');
  q.pin(l, u, r * 0.5, top - 0.1, top + 0.05, 'dark');
}

/* ---------- truss rails ---------- */

// big flat sides, small corner faces
const TRUSS = octagon(22, 7);

/**
 * Light rail with sides of triangles: a solid back with an angled front edge and two
 * bronze tabs showing, clamp screws in a lug underneath, slots on the corner faces and
 * underneath. Short rail at each end with slots between, or one rail all the way.
 */
function truss(k, len, { full = false } = {}) {
  const x0 = -len;
  const solid = [1, -0.4, -58]; // in front of the back's edge: x - 0.4v <= -58
  band(k, x0, BACK, TRUSS, TRUSS, {
    cut(kind, half) {
      if (kind === 'side') {
        const cells = warren(x0 + 17, -52, -half + 2.6, half - 2.6);
        return {
          through: [...struts(cells, 3.6, 1.8, solid), round(x0 + 9, -1.5, 3.2), round(-50, 7, 3), round(-54, -7, 3)],
          sunk: [
            [[-41, 2.6, 1.5], [-5, 2.6, 1.5], [-5, 11.2, 1.5], [-36, 11.2, 1.5]],
            [[-45, -11.4, 1.5], [-5, -11.4, 1.5], [-5, -1.4, 1.5], [-25, -1.4, 1.5]],
          ],
        };
      }
      if (kind === 'top') return { through: full ? [] : mlok(x0 + 50, -44, 3.6) };
      if (kind === 'bottom') return { through: mlok(x0 + 8, -52, 3.6) };
      return { through: mlok(x0 + 8, -60, half - 2.4, 38, 28) };
    },
    add(kind, q, at) {
      // bronze anti-rotation tabs behind the two holes in the back
      if (kind === 'side') for (const [x, v] of [[-50, 7], [-54, -7]]) q.pin(...at(x, v), 3.8, -3.4, -2.2, 'brass');
    },
  });
  if (full) topRun(k, x0, BACK);
  else {
    topRun(k, x0 + 1, x0 + 47);
    topRun(k, -35, BACK);
  }
  k.pipe(-34, BACK - 1, 19, 16);
  // split lug under the back, screws from the sides
  k.box(-43, -9, -27.5, -18, -13.6, 13.6, 'body', 1.6);
  for (const x of [-35, -17]) for (const s of [1, -1]) k.bolt(x, -24.4, s * 13.7, 2.2);
}

/* ---------- suppressor shrouds ---------- */

// slim over the barrel, wider over the suppressor (most of it lower down, the rail stays
// straight); big corner faces on both
const SLIM = octagon(22, 13.5);
const WIDE = octagon(25.5, 13, -1.5);

/** Where a shroud steps out (from, to) and how far it then reaches, for parts mounted on it. */
export const shroudReach = (base) => ({ from: -(base - 30), to: -(base + 14), side: 25.5, bottom: -27 });

/**
 * Rail that runs on past the muzzle to cover a suppressor: leaning slots and a row of
 * slots over the barrel, long pointed grooves where it widens, slots round the front.
 * `base` is the length to the step.
 */
function shroud(k, len, base) {
  const x0 = -len;
  const { from: xt, to: xf } = shroudReach(base);
  // over the barrel, solid at the back
  band(k, xt, BACK, SLIM, SLIM, {
    cut(kind) {
      const [a, b] = [xt + 4, -56];
      if (kind === 'top') return {};
      if (kind === 'side') return { through: [...mlok(a, b, 3.3, 37), round(-46, 0, 2.6)], sunk: [slotAt(-38, -14, -3, 3, 1)] };
      if (kind === 'bottom') return { through: mlok(a, b, 3.3, 37) };
      // the outer end of each slot leans toward the muzzle
      const upper = kind === 'upper';
      return {
        through: every(a, b, 12.6, 12, (x) => (upper ? lean(x + 4.6, 7.4, -6, 6.2, -4.6) : lean(x, 7.4, -4.4, 4, 3.2))),
        sunk: [upper ? slotAt(-40, -6, -3.6, 3.6, 3) : slotAt(-40, -4, -4.8, 4.2, 2)],
      };
    },
    add(kind, q, at) {
      if (kind === 'lower') for (const x of [-31, -13]) screw(q, at(x, -0.3), -0.3);
      if (kind === 'side') q.pin(...at(-46, 0), 3.4, -3.6, -2.4, 'dark');
    },
  });
  // the step out, with pointed grooves; the two long ones open through in the middle
  band(k, xf, xt, WIDE, SLIM, {
    depth: 1.4,
    cut(kind) {
      if (kind === 'top') return {};
      if (kind !== 'side') return { sunk: [spindle(xt - 2, xt - 32, 0, 3.2)] };
      return {
        sunk: [spindle(xt - 2, xt - 42, 5.6, 2.6), spindle(xt - 2, xt - 42, -5.6, 2.6), spindle(xt - 2, xt - 32, 0, 1.8)],
        deep: [spindle(xt - 12, xt - 34, 5.6, 1.7, 0.5), spindle(xt - 12, xt - 34, -5.6, 1.7, 0.5)],
      };
    },
  });
  // over the suppressor
  band(k, x0, xf, WIDE, WIDE, {
    cut(kind) {
      const [a, b] = [x0 + 4, xf - 2];
      if (kind === 'top') return {};
      if (kind === 'lower') return { through: every(a, b, 15.5, 10, (x) => lean(x, 7, -3.8, 3.8, 3)) };
      return { through: mlok(a, b, kind === 'upper' ? 3 : 3.4, 36, 30) };
    },
  });
  topRun(k, x0, BACK);
  k.pipe(-34, BACK - 1, 19, 16);
}

export const handguards = {
  ...firstSix,
  truss95: (k) => truss(k, 241),
  truss137: (k) => truss(k, 348),
  truss15: (k) => truss(k, 381),
  truss17: (k) => truss(k, 432, { full: true }),
  sd12: (k) => shroud(k, 324, 222),
  sd15: (k) => shroud(k, 394, 292),
  sd16: (k) => shroud(k, 419, 328),
};

/** How far out a handguard's sides and underside are at x, for the parts mounted there. */
export function reachAt(hg, x) {
  if (!hg.wide) return { side: hg.side, bottom: hg.bottom };
  const { from, to, side, bottom } = hg.wide;
  const t = Math.min(1, Math.max(0, (from - x) / (from - to)));
  return { side: hg.side + (side - hg.side) * t, bottom: hg.bottom + (bottom - hg.bottom) * t };
}
