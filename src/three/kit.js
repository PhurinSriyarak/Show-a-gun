// Small modelling toolkit. Everything is in millimetres.
// Axes: muzzle points to -X, up is +Y, the shooter's left side is +Z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Closed outline from [x, y, cornerRadius?] points. */
export function outline(points, Type = THREE.Shape) {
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

export class Kit {
  constructor() {
    this.slots = {};
  }

  add(geometry, slot = 'body') {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    }
    (this.slots[slot] ||= []).push(g);
    return g;
  }

  /** Side profile (XY) extruded across the width (Z). */
  side(points, width, { slot, bevel = 1.2, holes = [], z = 0 } = {}) {
    const shape = outline(points);
    shape.holes = holes.map((h) => outline(h, THREE.Path));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: width - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
      curveSegments: 7,
    });
    g.translate(0, 0, z - width / 2 + bevel);
    return this.add(toCreasedNormals(g, 0.6), slot);
  }

  /** Cross-section given as [z, y, r?] extruded along X. */
  along(points, x0, x1, { slot, bevel = 0.6, holes = [] } = {}) {
    const flip = (list) => list.map(([z, y, r]) => [-z, y, r]);
    const shape = outline(flip(points));
    shape.holes = holes.map((h) => outline(flip(h), THREE.Path));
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
    return this.add(toCreasedNormals(g, 0.6), slot);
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

  /** Run fn, then roll/move whatever it added. */
  moved(matrix, fn) {
    const before = Object.fromEntries(Object.entries(this.slots).map(([k, v]) => [k, v.length]));
    fn(this);
    for (const [k, v] of Object.entries(this.slots)) {
      for (let i = before[k] || 0; i < v.length; i++) v[i].applyMatrix4(matrix);
    }
  }

  build() {
    return Object.entries(this.slots).map(([slot, list]) => {
      const geometry = mergeGeometries(list);
      list.forEach((g) => g.dispose());
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      return { slot, geometry };
    });
  }
}

export const rotZ = (deg, x = 0, y = 0) =>
  new THREE.Matrix4()
    .makeTranslation(x, y, 0)
    .multiply(new THREE.Matrix4().makeRotationZ((deg * Math.PI) / 180))
    .multiply(new THREE.Matrix4().makeTranslation(-x, -y, 0));
