// Raised and sunken detail on flat-sided parts: forged ridges, machined
// pockets, moulded panels.
//
// A region tells how deep inside it a point lies (mm, negative outside) and in
// which direction that grows. A list of steps turns regions into a height map.
// The mesh is cut along every edge of every step, so edges stay crisp and the
// flat areas in between cost next to nothing.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const { PI } = Math;
const FAR = 5; // beyond this a rough distance will do

/* ---------- regions ---------- */

/** As a corner radius: run one flowing line past neighbouring points. */
export const SMOOTH = Infinity;

/** Turn [x, y, cornerRadius?] points into a plain polyline. */
export function flatten(points, closed = false) {
  const n = points.length;
  const out = [];
  points.forEach((p, i) => {
    const r = !closed && (i === 0 || i === n - 1) ? 0 : p[2] || 0;
    if (!r) {
      out.push([p[0], p[1]]);
      return;
    }
    const sides = [points[(i - 1 + n) % n], points[(i + 1) % n]].map((q) => [q[0] - p[0], q[1] - p[1], Math.hypot(q[0] - p[0], q[1] - p[1])]);
    const half = r === SMOOTH ? Math.min(sides[0][2], sides[1][2]) * 0.5 : r;
    const [a, b] = sides.map(([dx, dy, d]) => {
      const k = Math.min(half, d * 0.5) / d;
      return [p[0] + dx * k, p[1] + dy * k];
    });
    const steps = Math.min(6, 2 + Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.5));
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const u = 1 - t;
      out.push([0, 1].map((k) => u * u * a[k] + 2 * u * t * p[k] + t * t * b[k]));
    }
  });
  // neighbouring arcs can share an end
  return out.filter((p, i) => {
    const q = out[(i + 1) % out.length];
    return (!closed && i === out.length - 1) || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4;
  });
}

const boxOf = (list) => [
  Math.min(...list.map((p) => p[0])), Math.max(...list.map((p) => p[0])),
  Math.min(...list.map((p) => p[1])), Math.max(...list.map((p) => p[1])),
];
const outside = (b, x, y) => Math.max(b[0] - x, x - b[1], b[2] - y, y - b[3]);

/** Nearest point on a polyline; `reach` is half the width of a stroke, or 0 for a filled outline. */
function shape(list, closed, reach) {
  const n = closed ? list.length : list.length - 1;
  const [X, Y, EX, EY, VX, VY] = Array.from({ length: 6 }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    const [p, q] = [list[i], list[(i + 1) % list.length]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    [X[i], Y[i], EX[i], EY[i]] = [p[0], p[1], q[0] - p[0], q[1] - p[1]];
    // inward direction at each corner: outlines run anticlockwise, so the left is inside
    for (const j of [i, (i + 1) % n]) {
      VX[j] -= EY[i] / l;
      VY[j] += EX[i] / l;
    }
  }
  const b = boxOf(list);
  const box = [b[0] - reach, b[1] + reach, b[2] - reach, b[3] + reach];

  // which segments can be the nearest one, per 4 mm square
  const SIZE = 4;
  const squares = new Map();
  const gaps = new Float64Array(n);
  const nearby = (x, y) => {
    const i = Math.floor(x / SIZE);
    const j = Math.floor(y / SIZE);
    const key = (j + 500) * 1000 + i + 500;
    let found = squares.get(key);
    if (found) return found;
    const cx = (i + 0.5) * SIZE;
    const cy = (j + 0.5) * SIZE;
    let limit = Infinity;
    for (let k = 0; k < n; k++) {
      const px = cx - X[k];
      const py = cy - Y[k];
      const t = Math.min(1, Math.max(0, (px * EX[k] + py * EY[k]) / (EX[k] * EX[k] + EY[k] * EY[k])));
      const dx = px - EX[k] * t;
      const dy = py - EY[k] * t;
      gaps[k] = Math.sqrt(dx * dx + dy * dy);
      limit = Math.min(limit, gaps[k] + SIZE * 1.42);
    }
    found = [];
    for (let k = 0; k < n; k++) if (gaps[k] <= limit) found.push(k);
    squares.set(key, found);
    return found;
  };

  return {
    box,
    at(x, y, g) {
      const away = outside(box, x, y);
      if (away > FAR) return -away;
      let best = Infinity;
      let gx = 0;
      let gy = 0;
      let near = 0;
      let along = 0;
      for (const i of nearby(x, y)) {
        const px = x - X[i];
        const py = y - Y[i];
        const ex = EX[i];
        const ey = EY[i];
        let t = (px * ex + py * ey) / (ex * ex + ey * ey);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = px - ex * t;
        const dy = py - ey * t;
        const d = dx * dx + dy * dy;
        if (d < best) {
          best = d;
          gx = dx;
          gy = dy;
          near = i;
          along = t;
        }
      }
      // the direction across the line, pointing inward
      const corner = along === 0 ? near : along === 1 ? (near + 1) % n : -1;
      const ix = corner < 0 ? -EY[near] : VX[corner];
      const iy = corner < 0 ? EX[near] : VY[corner];
      const s = reach || gx * ix + gy * iy < 0 ? -1 : 1;
      const d = Math.sqrt(best);
      if (g) {
        const l = d > 1e-6 ? s / d : 1 / Math.hypot(ix, iy);
        g[0] = (d > 1e-6 ? gx : ix) * l;
        g[1] = (d > 1e-6 ? gy : iy) * l;
      }
      return reach + d * s;
    },
  };
}

/** Filled outline from [x, y, cornerRadius?] points. */
export function area(points) {
  const list = flatten(points, true);
  const size = list.reduce((sum, p, i) => {
    const q = list[(i + 1) % list.length];
    return sum + p[0] * q[1] - q[0] * p[1];
  }, 0);
  return shape(size < 0 ? list.reverse() : list, true, 0);
}

/** Line of a given width with round ends. */
export const stroke = (points, width, closed = false) => shape(flatten(points, closed), closed, width / 2);

export const disc = (cx, cy, r) => ({
  box: [cx - r, cx + r, cy - r, cy + r],
  at(x, y, g) {
    const d = Math.hypot(x - cx, y - cy) || 1e-9;
    if (g) {
      g[0] = (cx - x) / d;
      g[1] = (cy - y) / d;
    }
    return r - d;
  },
});

/** Convex outline whose edges flow into each other, so narrow ends stay round on top. */
export function pillow(points, soft = 2) {
  const size = points.reduce((sum, p, i) => sum + p[0] * points[(i + 1) % points.length][1] - points[(i + 1) % points.length][0] * p[1], 0);
  const list = size < 0 ? [...points].reverse() : points;
  const edges = list.map((p, i) => {
    const q = list[(i + 1) % list.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [p[0], p[1], (p[1] - q[1]) / l, (q[0] - p[0]) / l];
  });
  return {
    box: boxOf(list),
    at(x, y, g) {
      let d = Infinity;
      let gx = 0;
      let gy = 0;
      for (const [px, py, nx, ny] of edges) {
        const e = (x - px) * nx + (y - py) * ny;
        const k = d === Infinity ? 1 : Math.min(1, Math.max(0, 0.5 + (0.5 * (d - e)) / soft));
        d = k === 1 ? e : d + (e - d) * k - soft * k * (1 - k);
        gx += (nx - gx) * k;
        gy += (ny - gy) * k;
      }
      if (g) {
        g[0] = gx;
        g[1] = gy;
      }
      return d;
    },
  };
}

/** Regions melted together; `soft` is the width of the fillet between them. */
export function blend(list, soft = 2) {
  const box = boxOf(list.flatMap(({ box: b }) => [[b[0], b[2]], [b[1], b[3]]]));
  const ga = [0, 0];
  const gb = [0, 0];
  return {
    box,
    slack: 0.05,
    at(x, y, g) {
      let d = list[0].at(x, y, ga);
      let [gx, gy] = ga;
      for (let i = 1; i < list.length; i++) {
        const e = list[i].at(x, y, gb);
        const k = Math.min(1, Math.max(0, 0.5 + (0.5 * (d - e)) / soft));
        d = e + (d - e) * k + soft * k * (1 - k);
        gx = gb[0] + (gx - gb[0]) * k;
        gy = gb[1] + (gy - gb[1]) * k;
      }
      if (g) {
        g[0] = gx;
        g[1] = gy;
      }
      return d;
    },
  };
}

/** Several separate regions treated as one. */
export function any(list) {
  const ga = [0, 0];
  return {
    box: boxOf(list.flatMap(({ box: b }) => [[b[0], b[2]], [b[1], b[3]]])),
    at(x, y, g) {
      let d = -Infinity;
      for (const r of list) {
        const e = r.at(x, y, ga);
        if (e <= d) continue;
        d = e;
        if (g) [g[0], g[1]] = ga;
      }
      return d;
    },
  };
}

/** Strip that follows the outline of a region, between `from` and `to` mm inside it. */
export function inset(a, from, to) {
  const [mid, half] = [(from + to) / 2, (to - from) / 2];
  return {
    box: a.box,
    at(x, y, g) {
      const d = a.at(x, y, g) - mid;
      if (g && d > 0) {
        g[0] = -g[0];
        g[1] = -g[1];
      }
      return half - Math.abs(d);
    },
  };
}

/** Only the part that all regions share. */
export function common(list) {
  const b = list.map((r) => r.box);
  const ga = [0, 0];
  return {
    box: [Math.max(...b.map((r) => r[0])), Math.min(...b.map((r) => r[1])), Math.max(...b.map((r) => r[2])), Math.min(...b.map((r) => r[3]))],
    at(x, y, g) {
      let d = Infinity;
      for (const r of list) {
        const e = r.at(x, y, ga);
        if (e >= d) continue;
        d = e;
        if (g) [g[0], g[1]] = ga;
      }
      return d;
    },
  };
}

/** A region with others cut out of it. */
export function without(a, holes) {
  const gb = [0, 0];
  return {
    box: a.box,
    at(x, y, g) {
      let d = a.at(x, y, g);
      for (const hole of holes) {
        const e = -hole.at(x, y, gb);
        if (e < d) {
          d = e;
          if (g) {
            g[0] = -gb[0];
            g[1] = -gb[1];
          }
        }
      }
      return d;
    },
  };
}

/* ---------- mesh ---------- */

// Where a patch of the mesh lies with respect to a line or a step.
const [OUTSIDE, ACROSS, INSIDE] = [0, 1, 2];

/** Whether a line crosses a rectangle as one straight stroke, or stays out of it. */
function straightIn(line, x, y, w, h, middle) {
  const slack = line.slack || 0.1;
  const p = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const d = p.map(([u, v]) => line.at(u, v));
  if (Math.abs(middle - (d[0] + d[2]) / 2) < slack && Math.abs(middle - (d[1] + d[3]) / 2) < slack) return true;
  for (const level of [line.levels[0], line.levels[line.levels.length - 1]]) {
    const hits = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const [a, b] = [d[i] - level, d[j] - level];
      if (a > 0 === b > 0) continue;
      const point = (t) => [p[i][0] + (p[j][0] - p[i][0]) * t, p[i][1] + (p[j][1] - p[i][1]) * t];
      let t = a / (a - b);
      const off = line.at(...point(t)) - level;
      t = off * a > 0 ? t + ((1 - t) * off) / (off - b) : (t * a) / (a - off);
      hits.push(point(t));
    }
    if (hits.length === 2) {
      const [a, b] = hits;
      if (Math.abs(line.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) - level) > slack) return false;
    } else if (hits.length || Math.min(Math.abs(middle - level), ...d.map((v) => Math.abs(v - level))) < Math.max(w, h) / 2) return false;
  }
  return true;
}

/**
 * Triangles over the region `solid`, cut along the given lines.
 * A line is { at, levels: [distance, ...], slack, full }: `slack` is how far, in
 * mm, the cut may stray from the true curve, `full` the depth past which nothing
 * changes any more.
 * Returns the points, the triangles, the patch each triangle came from, and for
 * every patch the side it has of each line.
 */
function tessellate([x0, x1, y0, y1], solid, lines, { cell = 10, fine = 1.25 } = {}) {
  const all = [{ at: solid.at, levels: [0] }, ...lines];
  const n = 2 ** Math.round(Math.log2(cell / fine));
  const [nx, ny] = [Math.ceil((x1 - x0) / cell), Math.ceil((y1 - y0) / cell)];
  // whole squares only, so the corners of the box are corners of the mesh
  const [dx, dy] = [(x1 - x0) / (nx * n), (y1 - y0) / (ny * n)];
  const row = nx * n + 1;
  const X = [];
  const Y = [];
  const put = (x, y) => {
    X.push(x);
    return Y.push(y) - 1;
  };
  const grid = new Map();
  const corner = (i, j) => {
    const key = j * row + i;
    if (!grid.has(key)) grid.set(key, put(x0 + i * dx, y0 + j * dy));
  };

  // 1. a grid that only gets finer where an edge bends or squeezes between two others
  const patches = [];
  const visit = (i, j, size, known) => {
    const [w, h] = [size * dx, size * dy];
    const [ax, ay] = [x0 + i * dx, y0 + j * dy];
    const half = Math.hypot(w, h) * 0.51;
    const sides = known.slice();
    let split = false;
    for (let l = 0; l < all.length; l++) {
      if (sides[l] !== ACROSS) continue;
      const line = all[l];
      const c = line.at(ax + w / 2, ay + h / 2);
      const last = line.levels[line.levels.length - 1];
      if (c + half < line.levels[0]) sides[l] = OUTSIDE;
      else if (c - half > (line.full || last)) sides[l] = INSIDE;
      else split ||= size > 1 && c - half < last && !straightIn(line, ax, ay, w, h, c);
      if (!l && sides[0] === OUTSIDE) return;
    }
    if (split) {
      const m = size / 2;
      for (const [a, b] of [[0, 0], [m, 0], [0, m], [m, m]]) visit(i + a, j + b, m, sides);
    } else {
      patches.push({ i, j, size, sides });
      for (const [a, b] of [[0, 0], [size, 0], [size, size], [0, size]]) corner(i + a, j + b);
    }
  };
  const open = all.map(() => ACROSS);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) visit(i * n, j * n, n, open);

  let tris = [];
  let from = [];
  patches.forEach(({ i, j, size }, patch) => {
    const rim = [];
    const walk = (di, dj, ai, aj) => {
      for (let s = 0; s < size; s++) {
        const v = grid.get((aj + dj * s) * row + ai + di * s);
        if (v !== undefined) rim.push(v);
      }
    };
    walk(1, 0, i, j);
    walk(0, 1, i + size, j);
    walk(-1, 0, i + size, j + size);
    walk(0, -1, i, j + size);
    if (rim.length === 4) {
      tris.push(rim[0], rim[1], rim[2], rim[0], rim[2], rim[3]);
      from.push(patch, patch);
    } else {
      const c = put(x0 + (i + size / 2) * dx, y0 + (j + size / 2) * dy);
      for (let k = 0; k < rim.length; k++) {
        tris.push(c, rim[k], rim[(k + 1) % rim.length]);
        from.push(patch);
      }
    }
  });

  // 2. split every triangle that crosses a line
  const EPS = 0.004;
  all.forEach((line, l) => {
    const D = [];
    const depth = (v) => (D[v] ??= line.at(X[v], Y[v]));
    const touched = [];
    for (let t = 0; t < from.length; t++) if (patches[from[t]].sides[l] === ACROSS) touched.push(t);
    for (const level of line.levels) {
      const cuts = new Map();
      const cut = (a, b) => {
        const key = a < b ? a * 4194304 + b : b * 4194304 + a;
        const known = cuts.get(key);
        if (known !== undefined) return known;
        const da = D[a] - level;
        const db = D[b] - level;
        const [ex, ey] = [X[b] - X[a], Y[b] - Y[a]];
        let t = da / (da - db);
        const off = line.at(X[a] + ex * t, Y[a] + ey * t) - level;
        if (Math.abs(off) > 1e-3) t = off * da > 0 ? t + ((1 - t) * off) / (off - db) : (t * da) / (da - off);
        const v = put(X[a] + ex * t, Y[a] + ey * t);
        D[v] = level;
        cuts.set(key, v);
        return v;
      };
      for (let j = touched.length - 1; j >= 0; j--) {
        const i = touched[j] * 3;
        let a = tris[i];
        let b = tris[i + 1];
        let c = tris[i + 2];
        const p = depth(a) - level;
        const q = depth(b) - level;
        const r = depth(c) - level;
        if (!(Math.max(p, q, r) > EPS && Math.min(p, q, r) < -EPS)) continue;
        const add = (u, v, w) => {
          touched.push(from.length);
          tris.push(u, v, w);
          from.push(from[touched[j]]);
        };
        const zero = (d) => d <= EPS && d >= -EPS;
        if (zero(p) || zero(q) || zero(r)) {
          // one corner on the line: cut the side facing it
          if (zero(q)) [a, b, c] = [b, c, a];
          else if (zero(r)) [a, b, c] = [c, a, b];
          const m = cut(b, c);
          tris[i] = a;
          tris[i + 1] = b;
          tris[i + 2] = m;
          add(a, m, c);
        } else {
          // one corner alone on its side of the line
          if (q > 0 !== p > 0 && q > 0 !== r > 0) [a, b, c] = [b, c, a];
          else if (r > 0 !== p > 0 && r > 0 !== q > 0) [a, b, c] = [c, a, b];
          const [u, v] = [cut(a, b), cut(a, c)];
          tris[i] = a;
          tris[i + 1] = u;
          tris[i + 2] = v;
          if (Math.hypot(X[b] - X[v], Y[b] - Y[v]) < Math.hypot(X[u] - X[c], Y[u] - Y[c])) {
            add(u, b, v);
            add(b, c, v);
          } else {
            add(u, b, c);
            add(u, c, v);
          }
        }
      }
    }
    if (l) return;
    // the outline comes first, so nothing outside it gets in the way later
    const inside = [];
    const kept = [];
    for (let t = 0; t < from.length; t++) {
      const [a, b, c] = [tris[t * 3], tris[t * 3 + 1], tris[t * 3 + 2]];
      const in3 = patches[from[t]].sides[0] === INSIDE || depth(a) + depth(b) + depth(c) > 0.01 ||
        // (a corner piece can have all three points on the outline)
        solid.at((X[a] + X[b] + X[c]) / 3, (Y[a] + Y[b] + Y[c]) / 3) > 0;
      if (!in3) continue;
      inside.push(a, b, c);
      kept.push(from[t]);
    }
    tris = inside;
    from = kept;
  });
  return { X, Y, tris, from, patches };
}

/* ---------- heights ---------- */

// How a step climbs from its edge (0) to its full height (1). Normals follow the
// curve exactly, so a few cuts are enough.
const CLIMB = {
  flat: { cuts: () => [0, 1], w: (t) => t, d: () => 1 },
  // rounded at the foot and at the top, like a forging
  soft: {
    cuts: (wall) => (wall < 2.5 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]),
    w: (t) => t * t * (3 - 2 * t),
    d: (t) => 6 * t * (1 - t),
  },
  // crisp at the edge, rounded at full height
  round: {
    cuts: (wall) => (wall < 2 ? [0, 0.2, 1] : [0, 0.08, 0.3, 0.6, 1]),
    w: (t) => Math.sqrt(t * (2 - t)),
    d: (t) => (1 - t) / Math.sqrt(Math.max(t, 0.004) * (2 - t)),
  },
  // flat at first, steepest at the far side: rounds an edge off
  edge: {
    cuts: () => [0, 0.6, 0.92],
    w: (t) => 1 - Math.sqrt(Math.max(0, 1 - t * t)),
    d: (t) => t / Math.sqrt(Math.max(0.02, 1 - t * t)),
  },
};

const prepare = (steps) => steps.map((s) => ({ wall: 1, ...s, ...CLIMB[s.climb || 'soft'] }));
const lineOf = (s) => ({ at: s.on.at, levels: s.cuts(s.wall).map((c) => c * s.wall), slack: s.on.slack, full: s.wall });

const G = [0, 0];
const T = [0, 0];
/** Height at a point, and its slope in `out`. `state` says which side of each step the point counts as. */
function heightAt(steps, x, y, out, state) {
  let h = 0;
  let hx = 0;
  let hy = 0;
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (state[i] === OUTSIDE) continue;
    let w = 1;
    let wx = 0;
    let wy = 0;
    if (state[i] === ACROSS) {
      const t = Math.min(1, Math.max(0, (s.on.at(x, y, G) - 0.005) / s.wall));
      const d = s.d(t) / s.wall;
      w = s.w(t);
      wx = d * G[0];
      wy = d * G[1];
    }
    if (s.by !== undefined) {
      h += s.by * w;
      hx += s.by * wx;
      hy += s.by * wy;
    } else {
      T[0] = 0;
      T[1] = 0;
      const gap = (typeof s.to === 'function' ? s.to(x, y, T) : s.to) - h;
      hx += (T[0] - hx) * w + gap * wx;
      hy += (T[1] - hy) * w + gap * wy;
      h += gap * w;
    }
  }
  out[0] = hx;
  out[1] = hy;
  return h;
}

const geometryOf = (pos, nor) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (nor) g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
};

/** Shared by both builders: cut the mesh, then place each corner with its own normal. */
function build(box, solid, steps, { extra = [], grid, place, flip }) {
  const stepped = steps.filter((s) => s.on);
  const { X, Y, tris, from, patches } = tessellate(box, solid, [...stepped.map(lineOf), ...extra], grid);
  // lines are numbered from 1, after the outline
  const lineNo = steps.map((s) => stepped.indexOf(s) + 1);
  const H = [];
  const kept = [];
  const pos = new Float32Array(tris.length * 3);
  const nor = new Float32Array(tris.length * 3);
  const state = [];
  const slope = [0, 0];
  // corners that meet on the same side of every step share one slope
  const slopes = [];
  for (let t = 0; t < from.length; t++) {
    const a = tris[t * 3];
    const b = tris[t * 3 + 1];
    const c = tris[t * 3 + 2];
    if ((X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]) < 1e-7) continue;
    const { sides } = patches[from[t]];
    const [mx, my] = [(X[a] + X[b] + X[c]) / 3, (Y[a] + Y[b] + Y[c]) / 3];
    let key = 0;
    for (let i = 0; i < steps.length; i++) {
      let side = lineNo[i] ? sides[lineNo[i]] : INSIDE;
      if (side === ACROSS) {
        const d = steps[i].on.at(mx, my);
        if (d <= 0) side = OUTSIDE;
        else if (d >= steps[i].wall) side = INSIDE;
      }
      state[i] = side;
      key = key * 3 + side;
    }
    for (let j = 0; j < 3; j++) {
      const v = j === 0 ? a : (j === 1) === flip ? c : b;
      const seen = (slopes[v] ??= []);
      let at = 0;
      while (at < seen.length && seen[at] !== key) at += 3;
      if (at === seen.length) {
        const h = heightAt(steps, X[v], Y[v], slope, state);
        H[v] ??= h;
        seen.push(key, slope[0], slope[1]);
      }
      place(X[v], Y[v], H[v], seen[at + 1], seen[at + 2], pos, nor, (kept.length + j) * 3);
    }
    kept.push(a, b, c);
  }
  const end = kept.length * 3;
  return { X, Y, H, kept, geometry: geometryOf(pos.slice(0, end), nor.slice(0, end)) };
}

/** Edges of the mesh that have no triangle on their other side, as [a, b] vertex pairs. */
function borderOf({ X, Y, kept }, solid) {
  // (cuts made later sit on the chords of a curved outline, a little inside it)
  const near = [];
  const onBorder = (v) => (near[v] ??= solid.at(X[v], Y[v]) < 0.3);
  const edges = new Set();
  for (let i = 0; i < kept.length; i++) {
    const [a, b] = [kept[i], kept[i % 3 === 2 ? i - 2 : i + 1]];
    if (onBorder(a) && onBorder(b)) edges.add(a * 4194304 + b);
  }
  const out = [];
  for (const key of edges) {
    const b = key % 4194304;
    const a = (key - b) / 4194304;
    if (!edges.has(b * 4194304 + a)) out.push([a, b]);
  }
  return out;
}

/**
 * Plate standing in the XY plane, with its own relief on each flank.
 *   edge, holes   outlines of [x, y, cornerRadius?] points
 *   round         radius of the outer edges
 *   left, right   steps: { on: region, to: half thickness | by: mm, wall, climb }
 *   lines         extra cuts where the surface curves: [(x, y) => value, ...levels]
 *   middle        (x, y) => z where the two sides of an outline meet, if that is not 0
 */
export function plate({ edge, holes = [], round = 2, left, right, lines = [], middle = () => 0, grid }) {
  const solid = without(area(edge), holes.map(area));
  const [x0, x1, y0, y1] = solid.box;
  const box = [x0 - 0.5, x1 + 0.5, y0 - 0.5, y1 + 0.5];
  const parts = [];
  for (const [own, s] of [[left, 1], [right, -1]]) {
    const steps = prepare(own);
    steps.push({ on: solid, wall: round, by: round, ...CLIMB.round }, { by: -round });
    const mesh = build(box, solid, steps, {
      grid, flip: s < 0,
      extra: lines.map(([at, ...levels]) => ({ at, levels })),
      place(x, y, h, hx, hy, pos, nor, i) {
        const l = Math.sqrt(hx * hx + hy * hy + 1);
        pos[i] = x;
        pos[i + 1] = y;
        pos[i + 2] = h * s;
        nor[i] = -hx / l;
        nor[i + 1] = -hy / l;
        nor[i + 2] = s / l;
      },
    });
    parts.push(mesh.geometry);
    // close the outline down to the middle
    const { X, Y, H } = mesh;
    const wall = [];
    for (const [a, b] of borderOf(mesh, solid)) {
      const [p, q, r, t] = [[X[a], Y[a], middle(X[a], Y[a])], [X[b], Y[b], middle(X[b], Y[b])], [X[b], Y[b], H[b] * s], [X[a], Y[a], H[a] * s]];
      if (s > 0) wall.push(...p, ...q, ...r, ...p, ...r, ...t);
      else wall.push(...p, ...r, ...q, ...p, ...t, ...r);
    }
    parts.push(toCreasedNormals(geometryOf(new Float32Array(wall)), 0.5));
  }
  return mergeGeometries(parts);
}

/**
 * Skin wrapped round a long body with a rounded-box section, such as a magazine.
 * Steps are drawn on the unrolled skin: the first axis runs from the front
 * (negative) to the rear along the flank and on round both corners, the second
 * is the distance from the top. Both flanks are mirror images.
 *   axis(v)   { x, y, a } centre line and lean (radians, foot forward)
 *   bend(v)   how fast it leans, radians per mm
 *   slant     how much further the rear edge runs than the front, per mm
 */
export function sleeve({ steps, lines = [], grid, ...body }) {
  const { length, half, depth, front, rear, bend, slant = 0 } = body;
  const d = depth / 2;
  const quarter = (r) => (r * PI) / 2;
  const reach = [-(d - front + quarter(front) + half - front), d - rear + quarter(rear) + half - rear];
  const solid = { at: (q, v) => Math.min(q - reach[0], reach[1] - q, v, length + slant * Math.max(-d, Math.min(d, q)) - v) };
  const round = [-1, 1].flatMap((s) => {
    const r = s < 0 ? front : rear;
    return (r > 3 ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1]).map((t) => s * (d - r + quarter(r) * t));
  });
  const extra = [
    { at: (q) => q, levels: round.sort((a, b) => a - b) },
    ...lines.map(([at, ...levels]) => ({ at, levels })),
  ];
  const surface = onSleeve(body);
  const parts = [1, -1].flatMap((side) => {
    const mesh = build([reach[0], reach[1], 0, length + Math.abs(slant) * d], solid, prepare(steps), {
      grid, extra, flip: side > 0,
      place(q, v, h, hq, hv, pos, nor, i) {
        const { x, y, z, c, s, u, nu, nz, curl } = surface(q, v, h);
        pos[i] = x;
        pos[i + 1] = y;
        pos[i + 2] = z * side;
        // slopes along the section and down the axis
        const sq = hq / (1 + curl * h);
        const sv = hv / (1 + bend(v) * u);
        const eu = nu - nz * sq;
        const ez = nz + nu * sq;
        const l = Math.sqrt(eu * eu + ez * ez + sv * sv);
        nor[i] = (c * eu + s * sv) / l;
        nor[i + 1] = (-s * eu + c * sv) / l;
        nor[i + 2] = (ez / l) * side;
      },
    });
    // lids over both ends; the halves meet along the middle of the front and back
    const { X, Y, H } = mesh;
    const lid = [];
    for (const [a, b] of borderOf(mesh, solid)) {
      const top = Math.max(Y[a], Y[b]) < 0.01;
      if (!top && Math.min(Y[a], Y[b]) < length - Math.abs(slant) * d - 1) continue;
      if (Math.abs(X[a] - X[b]) < 0.01 && Math.abs(Y[a] - Y[b]) > 0.01) continue;
      const { x, y } = body.axis(top ? 0 : length);
      const [p, q] = [a, b].map((v) => {
        const e = surface(X[v], Y[v], H[v]);
        return [e.x, e.y, e.z * side];
      });
      const up = (p[2] - 0) * (q[0] - x) - (p[0] - x) * (q[2] - 0) > 0;
      lid.push(x, y, 0, ...(up === top ? [...p, ...q] : [...q, ...p]));
    }
    return [mesh.geometry, toCreasedNormals(geometryOf(new Float32Array(lid)), 0.5)];
  });
  return mergeGeometries(parts);
}

/** Where a spot of the unrolled skin ends up, `h` mm above it (left flank). */
export function onSleeve({ half, depth, front, rear, axis }) {
  const d = depth / 2;
  const section = (q) => {
    const s = q < 0 ? -1 : 1;
    const r = q < 0 ? front : rear;
    const past = Math.abs(q) - (d - r);
    if (past <= 0) return [q, half, 0, 1, 0];
    const turn = past / r;
    if (turn < PI / 2) return [s * (d - r + r * Math.sin(turn)), half - r + r * Math.cos(turn), s * Math.sin(turn), Math.cos(turn), 1 / r];
    return [s * d, half - r - (past - (r * PI) / 2), s, 0, 0];
  };
  return (q, v, h = 0) => {
    const [u0, z, nu, nz, curl] = section(q);
    const { x, y, a } = axis(v);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const u = u0 + nu * h;
    return { x: x + c * u, y: y - s * u, z: z + nz * h, c, s, u, nu, nz, curl };
  };
}
