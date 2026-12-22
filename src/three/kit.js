// Small modelling toolkit. Everything is in millimetres.
// Axes: muzzle points to -X, up is +Y, the shooter's left side is +Z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Closed outline from [x, y, cornerRadius?] points. */
export function outline(list, Type = THREE.Shape) {
  // Always run anticlockwise: three.js only turns holes the right way round then.
  const area = list.reduce((sum, p, i) => {
    const q = list[(i + 1) % list.length];
    return sum + p[0] * q[1] - q[0] * p[1];
  }, 0);
  const points = area < 0 ? [...list].reverse() : list;
  const s = new Type();
  const n = points.length;
  points.forEach((p, i) => {
    const r = p[2] || 0;
    const prev = points[(i - 1 + n) % n];
    const next = points[(i + 1) % n];
    if (!r) {
      if (i) s.lineTo(p[0], p[1]);
      else s.moveTo(p[0], p[1]);
      return;
    }
    const toward = (q) => {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const k = Math.min(r, d * 0.49) / d;
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    };
    const a = toward(prev);
    const b = toward(next);
    if (i) s.lineTo(a[0], a[1]);
    else s.moveTo(a[0], a[1]);
    s.quadraticCurveTo(p[0], p[1], b[0], b[1]);
  });
  s.closePath();
  return s;
}

/**
 * A bevel wider than a corner's radius folds the edge over itself, and three.js
 * then fills in cut-outs. Open those corners up before extruding.
 */
function roomFor(bevel, list, hole = false) {
  const n = list.length;
  const cross = list.map((p, i) => {
    const [a, b] = [list[(i - 1 + n) % n], list[(i + 1) % n]];
    return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]);
  });
  const area = list.reduce((sum, p, i) => sum + p[0] * list[(i + 1) % n][1] - list[(i + 1) % n][0] * p[1], 0);
  return list.map((p, i) => {
    const outward = cross[i] * area > 0;
    return p[2] && outward !== hole ? [p[0], p[1], Math.max(p[2], bevel * 1.5)] : p;
  });
}

/** Smooth way through a list of number arrays, t from 0 to 1. */
export const sectionAt = (list, t) => {
  const f = Math.min(1, Math.max(0, t)) * (list.length - 1);
  const i = Math.min(list.length - 2, Math.floor(f));
  const u = f - i;
  const at = (j) => list[Math.min(list.length - 1, Math.max(0, j))];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return b.map((_, k) => {
    const [p0, p1, p2, p3] = [a[k], b[k], c[k], d[k]];
    return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3);
  });
};

const onRing = ([x, y, tilt, front, rear, half, square], angle, grow = 0) => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const p = 2 / square;
  const u = Math.sign(c) * Math.abs(c) ** p * ((c < 0 ? front : rear) + grow);
  const z = Math.sign(s) * Math.abs(s) ** p * (half + grow);
  const r = (tilt * Math.PI) / 180;
  return [x + Math.cos(r) * u, y + Math.sin(r) * u, z];
};
const ring = (section, seg) => Array.from({ length: seg }, (_, j) => onRing(section, (j / seg) * Math.PI * 2));

/**
 * Loft sections from a side view: pairs of points on the front and rear edge,
 * as measured off a photo. [[fx, fy], [rx, ry], halfWidth, squareness]
 */
export const fromEdges = (list) =>
  list.map(([[fx, fy], [rx, ry], half, square]) => {
    const reach = Math.hypot(rx - fx, ry - fy) / 2;
    return [(fx + rx) / 2, (fy + ry) / 2, (Math.atan2(ry - fy, rx - fx) * 180) / Math.PI, reach, reach, half, square];
  });

const fromTriangles = (pos) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
};

export class Kit {
  constructor() {
    this.slots = {};
    this.nodes = {};
  }

  add(geometry, slot = 'body') {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    }
    (this.slots[slot] ||= []).push(g);
    return g;
  }

  /** Side profile (XY) extruded across the width (Z). `curve` and `rings` set how finely corners and bevels are cut. */
  side(points, width, { slot, bevel = 1.2, holes = [], z = 0, curve = 7, rings = 2 } = {}) {
    const shape = outline(holes.length ? roomFor(bevel, points) : points);
    shape.holes = holes.map((h) => outline(roomFor(bevel, h, true), THREE.Path));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: width - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: rings,
      curveSegments: curve,
    });
    g.translate(0, 0, z - width / 2 + bevel);
    return this.add(toCreasedNormals(g, 0.36), slot);
  }

  /** Cross-section given as [z, y, r?] extruded along X. */
  along(points, x0, x1, { slot, bevel = 0.6, holes = [] } = {}) {
    const flip = (list) => list.map(([z, y, r]) => [-z, y, r]);
    const shape = outline(flip(holes.length ? roomFor(bevel, points) : points));
    shape.holes = holes.map((h) => outline(flip(roomFor(bevel, h, true)), THREE.Path));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: x1 - x0 - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: 1,
      curveSegments: 6,
    });
    g.translate(0, 0, x0 + bevel);
    g.rotateY(Math.PI / 2);
    return this.add(toCreasedNormals(g, 0.36), slot);
  }

  box(x0, x1, y0, y1, z0, z1, slot, r = 1) {
    const s = [x1 - x0, y1 - y0, z1 - z0];
    const g = new RoundedBoxGeometry(...s, 2, Math.min(r, Math.min(...s) * 0.45));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return this.add(g, slot);
  }

  /** Solid turned around X from [x, radius] pairs; hard edges kept. */
  turn(pairs, { slot, y = 0, z = 0, seg = 40 } = {}) {
    const pts = pairs.map(([x, r]) => new THREE.Vector2(Math.max(r, 0.001), x));
    if (pts[0].y > pts[pts.length - 1].y) pts.reverse();
    const g = new THREE.LatheGeometry(pts, seg);
    g.rotateZ(-Math.PI / 2);
    g.translate(0, y, z);
    return this.add(toCreasedNormals(g, 0.5), slot);
  }

  tube(x0, x1, r, opts = {}) {
    const c = Math.min(0.8, r * 0.2);
    return this.turn([[x0, 0], [x0, r - c], [x0 + c, r], [x1 - c, r], [x1, r - c], [x1, 0]], opts);
  }

  /** Open pipe, so you can look into the end. */
  pipe(x0, x1, r, inner, opts = {}) {
    return this.turn([[x0 + 0.01, inner], [x0, r - 0.7], [x0 + 0.7, r], [x1 - 0.7, r], [x1, r - 0.7], [x1 - 0.01, inner], [x0 + 0.02, inner]], opts);
  }

  /** Cylinder across the width (pins, knobs). */
  pin(x, y, r, z0, z1, slot = 'steel') {
    const g = new THREE.CylinderGeometry(r, r, Math.abs(z1 - z0), 24);
    g.rotateX(Math.PI / 2);
    g.translate(x, y, (z0 + z1) / 2);
    return this.add(g, slot);
  }

  /** Upright cylinder. */
  post(x, z, r, y0, y1, slot = 'body', r2 = r) {
    const g = new THREE.CylinderGeometry(r2, r, Math.abs(y1 - y0), 28);
    g.translate(x, (y0 + y1) / 2, z);
    return this.add(g, slot);
  }

  /** Accessory rail whose top face sits at y. `turnX` rolls it around the bore. */
  rail(x0, x1, y, { slot, turnX = 0 } = {}) {
    const list = [
      this.along([[-7.8, y - 8], [7.8, y - 8], [7.8, y - 3.2], [-7.8, y - 3.2]], x0, x1, { slot, bevel: 0.2 }),
    ];
    const tooth = [[-7.8, y - 5.4], [7.8, y - 5.4], [10.6, y - 2.7], [8.3, y], [-8.3, y], [-10.6, y - 2.7]];
    for (let x = x0; x + 5 <= x1 + 0.1; x += 10) {
      list.push(this.along(tooth, x, x + 4.9, { slot, bevel: 0.35 }));
    }
    if (turnX) list.forEach((g) => g.rotateX(turnX));
    return list;
  }

  /** Ring of grip flutes around an X-aligned cylinder. */
  knurl(x0, x1, r, count, { slot, y = 0, z = 0, size = 1.4 } = {}) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const g = new THREE.BoxGeometry(x1 - x0, size, size);
      g.rotateX(a);
      g.translate((x0 + x1) / 2, y + Math.sin(-a) * r, z + Math.cos(a) * r);
      this.add(g, slot);
    }
  }

  /**
   * Smooth hand-filling shape through a list of sections.
   * Section: [x, y, tiltDeg, front, rear, halfWidth, squareness]
   *   front/rear  reach toward the muzzle / the shooter, along the tilted axis
   *   squareness  2 = ellipse, 4+ = rounded box
   */
  loft(sections, { slot, seg = 44, steps = 7 } = {}) {
    const rows = (sections.length - 1) * steps;
    const rings = [];
    for (let i = 0; i <= rows; i++) rings.push(ring(sectionAt(sections, i / rows), seg));
    return this.skin(rings, { slot });
  }

  /** Closed surface through rings of [x, y, z] points, top to bottom, all with the same number of points. */
  skin(rings, { slot, crease = 0.7 } = {}) {
    const rows = rings.length - 1;
    const seg = rings[0].length;
    const pos = [];
    const tri = (a, b, c) => pos.push(...a, ...b, ...c);
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < seg; j++) {
        const [a, b, c, d] = [rings[i][j], rings[i][(j + 1) % seg], rings[i + 1][j], rings[i + 1][(j + 1) % seg]];
        tri(a, b, c);
        tri(b, d, c);
      }
    }
    for (const [r, flip] of [[rings[0], false], [rings[rows], true]]) {
      const mid = [0, 1, 2].map((k) => r.reduce((sum, p) => sum + p[k], 0) / seg);
      for (let j = 0; j < seg; j++) {
        const [a, b] = flip ? [r[j], r[(j + 1) % seg]] : [r[(j + 1) % seg], r[j]];
        tri(mid, a, b);
      }
    }
    return this.add(toCreasedNormals(fromTriangles(pos), crease), slot);
  }

  /** Raised panel lying on a loft: t0-t1 down its length, arcs around it (degrees, 0 = rear, 90 = left). */
  patch(sections, { slot = 'stipple', t0 = 0, t1 = 1, arcs = [[40, 140], [220, 320]], grow = 0.7, rows = 22, cols = 18 } = {}) {
    const pos = [];
    for (const [a0, a1] of arcs) {
      const grid = [];
      for (let i = 0; i <= rows; i++) {
        const s = sectionAt(sections, t0 + (t1 - t0) * (i / rows));
        const line = [];
        for (let j = 0; j <= cols; j++) {
          const edge = i === 0 || j === 0 || i === rows || j === cols;
          line.push(onRing(s, ((a0 + (a1 - a0) * (j / cols)) * Math.PI) / 180, edge ? -0.6 : grow));
        }
        grid.push(line);
      }
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          pos.push(...grid[i][j], ...grid[i][j + 1], ...grid[i + 1][j], ...grid[i][j + 1], ...grid[i + 1][j + 1], ...grid[i + 1][j]);
        }
      }
    }
    return this.add(toCreasedNormals(fromTriangles(pos), 0.5), slot);
  }

  /**
   * Staggered grid of small raised studs on both flanks of a loft.
   * span runs from the front edge (-1) to the rear edge (1).
   */
  studs(sections, { slot, t0 = 0, t1 = 1, span = [-0.6, 0.8], rows = 16, cols = 9, size = [2, 1.25, 1.2], grow = 0.6 } = {}) {
    const v = (p) => new THREE.Vector3(...p);
    for (let i = 0; i < rows; i++) {
      const t = t0 + (t1 - t0) * ((i + 0.5) / rows);
      const s = sectionAt(sections, t);
      const below = sectionAt(sections, t + 0.01);
      for (let j = 0; j < cols; j++) {
        const f = span[0] + (span[1] - span[0]) * ((j + (i % 2 ? 0.75 : 0.25)) / cols);
        // even steps along the flank, whatever the squareness of the section
        const angle = Math.acos(Math.sign(f) * Math.abs(f) ** (s[6] / 2));
        for (const a of [angle, -angle]) {
          const p = v(onRing(s, a, grow));
          const across = v(onRing(s, a + 0.02, grow)).sub(p).normalize();
          const down = v(onRing(below, a, grow)).sub(p).normalize();
          const out = across.clone().cross(down).normalize();
          const g = new THREE.BoxGeometry(...size);
          g.applyMatrix4(new THREE.Matrix4().makeBasis(across, out.clone().cross(across), out).setPosition(p));
          this.add(g, slot);
        }
      }
    }
  }

  /**
   * Thin shell folded over the top of something, like a cheek piece.
   * hem     [[x, y], ...] lower edge of both skirts, front to rear
   * top     crown height, `spring` where the skirts start to curve in
   */
  drape(hem, { half, top, spring, thick = 2.6, square = 2.4, soft = 4, slot } = {}) {
    const [x0, x1] = [hem[0][0], hem[hem.length - 1][0]];
    const raw = (x) => {
      const i = Math.max(1, hem.findIndex((p) => p[0] >= Math.min(x, x1)));
      const [a, b] = [hem[i - 1], hem[i]];
      return a[1] + ((b[1] - a[1]) * (Math.max(x, x0) - a[0])) / (b[0] - a[0] || 1);
    };
    // rounded corners: average the hem over a few millimetres
    const low = (x) => [-1, -0.5, 0, 0.5, 1].reduce((sum, d) => sum + raw(x + d * soft), 0) / 5;
    const arch = (x, inset) => {
      const [w, h, y] = [half - inset, top - spring - inset, low(x) + (inset > 0.8 ? 0.5 : 0)];
      const line = [[w - 0.9, y], [w, y + 1.2]];
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI;
        const e = 2 / square;
        line.push([Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e * w, Math.max(y + 1.3, spring) + Math.sin(a) ** e * (h + Math.min(0, spring - y - 1.3))]);
      }
      return [...line, [-w, y + 1.2], [-w + 0.9, y]].map(([z, yy]) => [x, yy, z]);
    };
    const n = Math.ceil((x1 - x0) / 2);
    const xs = [x0, x0 + 0.5, ...Array.from({ length: n }, (_, i) => x0 + 1.2 + ((x1 - x0 - 2.4) * i) / (n - 1)), x1 - 0.5, x1];
    const edge = (x) => Math.max(0, 1 - Math.min(x - x0, x1 - x) / 1.2) * 0.9;
    const skins = [xs.map((x) => arch(x, edge(x))), xs.map((x) => arch(x, thick))];
    const pos = [];
    const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...b, ...d, ...c);
    skins.forEach((skin, inner) => {
      for (let i = 0; i + 1 < skin.length; i++) for (let j = 0; j + 1 < skin[i].length; j++) {
        const [a, b, c, d] = [skin[i][j], skin[i][j + 1], skin[i + 1][j], skin[i + 1][j + 1]];
        if (inner) quad(b, a, d, c);
        else quad(a, b, c, d);
      }
    });
    const [out, inn] = skins;
    const last = out.length - 1;
    const tip = out[0].length - 1;
    for (let j = 0; j < tip; j++) {
      quad(inn[0][j], inn[0][j + 1], out[0][j], out[0][j + 1]);
      quad(out[last][j], out[last][j + 1], inn[last][j], inn[last][j + 1]);
    }
    for (let i = 0; i < last; i++) {
      quad(inn[i][0], out[i][0], inn[i + 1][0], out[i + 1][0]);
      quad(out[i][tip], inn[i][tip], out[i + 1][tip], inn[i + 1][tip]);
    }
    return this.add(toCreasedNormals(fromTriangles(pos), 0.6), slot);
  }

  /** Socket-head bolt seen from the side (axis across the width). */
  bolt(x, y, z, r = 2.6, slot = 'steel') {
    const s = Math.sign(z) || 1;
    this.pin(x, y, r, z - s * 2, z + s * 1.1, slot);
    const g = new THREE.CylinderGeometry(r * 0.52, r * 0.52, 0.3, 6);
    g.rotateX(Math.PI / 2);
    g.translate(x, y, z + s * 1.1);
    this.add(g, 'dark');
  }

  /** Run fn, then roll/move whatever it added. */
  moved(matrix, fn) {
    const before = Object.fromEntries(Object.entries(this.slots).map(([k, v]) => [k, v.length]));
    fn(this);
    for (const [k, v] of Object.entries(this.slots)) {
      for (let i = before[k] || 0; i < v.length; i++) v[i].applyMatrix4(matrix);
    }
  }

  /** Run fn and keep what it draws apart, as a piece called `name` that can move by itself. */
  node(name, fn) {
    const { slots } = this;
    this.slots = this.nodes[name] ||= {};
    fn(this);
    this.slots = slots;
  }

  build() {
    const merge = (slots, node) =>
      Object.entries(slots).map(([slot, list]) => {
        const geometry = mergeGeometries(list);
        list.forEach((g) => g.dispose());
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        return { slot, geometry, node };
      });
    return [...merge(this.slots), ...Object.entries(this.nodes).flatMap(([name, slots]) => merge(slots, name))];
  }
}

export const rotZ = (deg, x = 0, y = 0) =>
  new THREE.Matrix4()
    .makeTranslation(x, y, 0)
    .multiply(new THREE.Matrix4().makeRotationZ((deg * Math.PI) / 180))
    .multiply(new THREE.Matrix4().makeTranslation(-x, -y, 0));
