// Original display models, drawn by code. They are visual stand-ins for an
// airsoft configurator: outer shapes only, no internals and no real tolerances.
import * as THREE from 'three';
import { fromEdges, rotZ } from './kit.js';

const { PI } = Math;

/* ---------- receivers ---------- */

function upperCore(k) {
  k.tube(0, 190, 17);
  // threaded nose with its notched barrel nut
  k.tube(-4, 6, 19);
  k.tube(-9, -3, 20.5, { slot: 'steel' });
  k.knurl(-9, -4, 20.2, 20, { slot: 'steel', size: 3 });
  k.side([[4, -14], [4, 18, 5], [12, 27], [190, 27], [199, 21, 3], [199, -14]], 24, { bevel: 2 });
  // belt line that meets the lower, with front and rear lugs
  k.side([[3, -15], [3, -6, 4], [196, -6, 4], [196, -15]], 29, { bevel: 1.6 });
  k.side([[5, -15], [5, 2, 6], [26, 2, 10], [34, -8, 3], [34, -15]], 31, { bevel: 2 });
  k.side([[166, -15], [170, 10, 8], [197, 10, 4], [197, -15]], 30, { bevel: 2.4 });
  k.rail(2, 200, 33);
  // charging handle: T bar with a latch on the left
  k.box(186, 208, 16.5, 23, -8, 8, 'steel');
  k.loft([[204, 20, 90, 3.5, 3.5, 25, 5], [209, 20, 90, 3.5, 3.5, 24, 5]], { slot: 'steel', steps: 2 });
  k.side([[186, 16, 2], [186, 23.5, 2], [209, 24, 3], [212, 16, 3]], 8, { z: 24, slot: 'steel', bevel: 1.6 });
  for (let i = 0; i < 5; i++) k.box(191 + i * 3.2, 192.6 + i * 3.2, 17, 23, 27.4, 28.8, 'steel', 0.4);
  // right side: port, bolt carrier, dust cover on its rod
  k.box(57, 131, -6.5, 12, -18, -14, 'dark', 1);
  k.box(60, 128, -4, 10, -18.3, -15, 'bolt', 3);
  k.box(90, 128, 2, 7, -18.8, -16, 'steel', 1);
  k.side([[56, -20, 3], [56, -8, 2], [133, -8, 2], [133, -20, 3]], 2.6, { z: -17.6, slot: 'steel', bevel: 0.6 });
  k.side([[78, -18, 2], [78, -11, 2], [111, -11, 2], [111, -18, 2]], 2.4, { z: -19, slot: 'steel', bevel: 0.6 });
  k.tube(50, 138, 1.9, { y: -7.6, z: -18.4, slot: 'steel', seg: 14 });
}

/** Round forward assist housing and the brass deflector hump. */
function rightControls(k) {
  k.side([[133, -10, 2], [133, 13, 4], [141, 14, 5], [158, -10, 3]], 11, { z: -18.5, bevel: 3 });
  k.moved(new THREE.Matrix4().makeRotationY(0.36).setPosition(170, 6, -18.5), (q) => {
    q.tube(-20, 15, 8);
    q.tube(13, 18, 5, { slot: 'steel' });
    q.tube(17, 23, 7.2, { slot: 'steel' });
    q.knurl(17.5, 22.5, 7, 16, { slot: 'steel', size: 1.3 });
  });
}

export const uppers = {
  flat(k) {
    upperCore(k);
    rightControls(k);
  },
  slick(k) {
    upperCore(k);
    k.side([[38, -2, 3], [44, 12, 3], [150, 12, 3], [158, -2, 3]], 34.6, { z: 1, bevel: 2 });
  },
  ribbed(k) {
    upperCore(k);
    rightControls(k);
    // chunky billet panels with angled pockets
    k.side([[36, -4, 3], [46, 18, 4], [162, 18, 4], [168, -4, 3]], 14, {
      z: 12, bevel: 1.6,
      holes: [0, 1, 2, 3].map((i) => [[50 + i * 26, 2, 2], [56 + i * 26, 12, 2], [74 + i * 26, 12, 2], [68 + i * 26, 2, 2]]),
    });
  },
};

function rifleWell(k, holes) {
  k.side([[7, -14.5], [77, -14.5], [77, -70, 2], [74, -74, 2], [12, -79, 3], [6, -74, 4]], 29, { bevel: 3.4, holes });
  k.side([[4, -69, 3], [77, -63, 3], [78, -72, 3], [9, -81.5, 4]], 33.5, { bevel: 3 });
}

/** Well for 9mm stick magazines: cut back under the front pin, with finger notches and a wide funnel. */
function pistolWell(k) {
  k.side([[7, -14.5], [80, -14.5], [80, -74, 2], [20, -72, 2], [25, -60, 6], [22, -39, 8], [12, -31, 5], [7, -29, 4]], 28, { bevel: 3 });
  // raised frame around a sunken panel
  k.side([[21, -16.5, 2], [79, -16.5, 2], [79, -30, 3], [76.5, -34, 3], [78, -69], [27, -69], [28, -40, 5]], 33, {
    bevel: 1.2, holes: [[[34, -24.5, 3], [56, -22.5, 4], [61.5, -28, 4], [66.5, -54, 5], [61, -60, 4], [37, -59, 3]]],
  });
  for (let i = 0; i < 4; i++) k.box(20 + i * 0.75, 29, -43.8 - i * 5.8, -39.4 - i * 5.8, -14.9, 14.9, 'body', 1.5);
  k.side([[17, -67, 3], [25, -62, 5], [80, -64, 4], [85, -71, 3], [85, -82, 3], [16, -78, 3]], 36, { bevel: 3.6 });
  k.side([[24, -77], [78, -80], [78, -82.4], [24, -79]], 25, { slot: 'dark', bevel: 0.3 });
}

function lowerCore(k, { wellHoles = [], squareGuard = false, well, guard } = {}) {
  const nose = well ? [[26, -47], [22, -37, 6], [6, -29, 4]] : [[6, -47]];
  k.side([[6, -14.5], [203, -14.5], [203, -21, 5], [186, -41, 12], [167, -47, 4], [74, -47], ...nose], 22, { bevel: 2 });
  // magazine well: slab, rounded front strap and flared mouth
  if (well) well(k);
  else rifleWell(k, wellHoles);
  // receiver step above the guard
  k.side([[74, -15], [74, -40, 4], [172, -40, 8], [196, -24, 8], [200, -15]], 26, { bevel: 2.4 });
  // guard
  const square = {
    outer: [[73, -34], [73, -74, 4], [80, -83, 5], [126, -80, 7], [141, -62, 6], [143, -34]],
    inner: [[79, -46], [79, -73, 4], [85, -78, 4], [123, -75, 6], [135, -60, 5], [136, -46]],
  };
  const round = {
    outer: [[73, -34], [73, -72, 4], [82, -76, 8], [122, -73, 10], [139, -58, 8], [142, -34]],
    inner: [[79, -46], [79, -70, 6], [88, -72, 6], [119, -69, 8], [133, -56, 6], [135, -46]],
  };
  const { outer, inner } = guard || (squareGuard ? square : round);
  k.side(outer, 13, { bevel: 1.8, holes: [inner] });
  if (!well) k.bolt(79, -64, 6.6, 2);
  // buffer tower
  k.tube(183, 204, 18.8);
  k.side([[168, -15], [184, 7, 8], [203, 12], [203, -20]], 22, { bevel: 2.4 });
  // pins, selector, bolt catch, magazine button
  for (const z of [1, -1]) {
    k.pin(15, -21, 5.6, z * 13, z * 15.2, 'body');
    k.pin(15, -21, 3.4, z * 14, z * 16.4);
    k.pin(187, -24, 3.6, z * 11, z * 14.6);
    k.pin(101, -31, 2.4, z * 12, z * 14.6);
    k.pin(123, -29, 2.4, z * 12, z * 14.6);
  }
  k.pin(146, -31, 7.4, 12, 14.2, 'body');
  k.pin(146, -31, 5, 13, 17);
  k.loft([[146, -31, 90, 4, 4, 1.8, 4], [156, -31.5, 90, 3, 3, 1.8, 4], [168, -32, 90, 2.6, 2.6, 2, 4]], { steps: 3, slot: 'steel' }).translate(0, 0, 17);
  k.side([[81, -15, 2], [80, -27, 4], [84, -38, 3], [89, -38, 3], [90.5, -27, 4], [90, -15, 2]], 3.6, { z: 14.6, slot: 'steel', bevel: 1.2 });
  for (let i = 0; i < 4; i++) k.box(82, 89.4, -19 - i * 2.6, -17.8 - i * 2.6, 16, 17.6, 'steel', 0.4);
  k.side([[74, -27, 3], [74, -46, 4], [92, -46, 4], [94, -27, 3]], 6, { z: -13.4, bevel: 1.6 });
  k.box(79, 88, -41, -32, -18.6, -14, 'steel', 1.5);
  for (let i = 0; i < 3; i++) k.box(79.6, 87.4, -39.8 + i * 2.7, -38.6 + i * 2.7, -19.4, -18, 'steel', 0.4);
}

export const lowers = {
  forged(k) {
    lowerCore(k);
    k.side([[14, -28, 4], [14, -62, 4], [69, -58, 4], [69, -28, 4]], 31.4, { bevel: 2 });
  },
  billet(k) {
    lowerCore(k, { squareGuard: true });
    // raised web between triangular pockets, as on machined bodies
    k.side([[10, -24, 3], [10, -67, 3], [73, -61, 3], [73, -24, 3]], 33.4, {
      bevel: 1.8,
      holes: [
        [[17, -30, 3], [17, -54, 3], [36, -30, 3]],
        [[44, -30, 3], [67, -30, 3], [67, -53, 3]],
        [[23, -60, 3], [60, -56.5, 3], [40, -36, 3]],
      ],
    });
    k.side([[98, -20, 2], [104, -36, 3], [136, -36, 3], [136, -20, 2]], 28.4, { bevel: 1.6, holes: [[[106, -24, 2], [110, -33, 2], [131, -33, 2], [131, -24, 2]]] });
  },
  skeleton(k) {
    lowerCore(k, {
      squareGuard: true,
      wellHoles: [
        [[15, -27, 3], [15, -44, 3], [34, -27, 3]],
        [[42, -27, 3], [66, -27, 3], [66, -56, 3]],
        [[16, -54, 3], [16, -66, 3], [56, -62, 3], [37, -34, 3]],
      ],
    });
  },
  pistol(k) {
    lowerCore(k, {
      well: pistolWell,
      // deep round guard growing out of the well
      guard: {
        outer: [[74, -34], [78, -81, 3], [94, -84, 5], [122, -85.4, 7], [136, -76, 7], [142, -60, 5], [143, -34]],
        inner: [[82, -46], [81.6, -66, 14], [93, -79, 9], [118, -79.6, 9], [129.6, -70, 9], [133, -57, 7], [130, -46, 6]],
      },
    });
    for (let i = 0; i < 8; i++) k.box(95 + i * 3.6, 97 + i * 3.6, -86.4, -83.6, -5, 5, 'body', 0.7);
    // matching selector on the right, as on ambidextrous bodies
    k.pin(146, -31, 7.4, -14.2, -12, 'body');
    k.pin(146, -31, 5, -17, -13);
    k.loft([[146, -31, 90, 4, 4, 1.8, 4], [155, -31.5, 90, 3, 3, 1.8, 4], [162, -32, 90, 2.6, 2.6, 2, 4]], { steps: 3, slot: 'steel' }).translate(0, 0, -17);
  },
};

export const triggers = {
  curved(k) {
    k.side([[104, -44], [115, -44], [114, -53, 8], [110, -60, 8], [104, -68, 3], [101, -67, 2], [106, -57, 8], [105, -50, 6]], 7, { bevel: 1.3 });
  },
  straight(k) {
    k.side([[104, -44], [115, -44], [111, -56, 4], [106, -69, 2], [101, -69, 2], [103, -56, 2]], 7, { bevel: 1.3 });
  },
  skeleton(k) {
    k.side([[102, -44], [117, -44], [115, -56, 5], [107, -70, 3], [100, -68, 2], [104, -56, 6]], 7, {
      bevel: 1,
      holes: [[[107, -48, 1], [112.5, -48, 1], [111, -55, 2], [107.5, -61, 1]]],
    });
  },
};

/* ---------- front end ---------- */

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
  k.rail(-len + 1, 0, 33);
  k.along([[-9.5, 18], [9.5, 18], [7.8, 26], [-7.8, 26]], -len, -2);
}

/** Barrel nut clamp: split block under the rear with two cross bolts. */
function clampBlock(k, y = -22) {
  k.box(-40, -6, y - 5, y + 4, -7, 7, 'body', 2);
  for (const x of [-32, -14]) for (const s of [1, -1]) k.bolt(x, y - 1.2, s * 7, 2.6);
  for (const s of [1, -1]) k.side([[-14, 6, 2], [-14, 16, 3], [6, 16, 3], [6, 6, 2]], 3, { z: s * 18.4, bevel: 0.8 });
}

function freeFloat(k, len, { upper, side, rake = 0.36 } = {}) {
  const x0 = -len;
  for (let i = 0; i < 8; i++) {
    if (i === 2) continue; // the rail goes here
    const main = i % 2 === 0;
    const low = i === 5 || i === 7;
    facet(k, x0, -3, {
      apothem: 22, index: i, rake,
      holes: main || low ? slotRow(x0 + 14, -8, 3.5, side) : upper(x0 + 8, -8),
    });
  }
  k.pipe(-30, -2, 22.6, 18);
  k.pipe(-44, -38, 20.4, 18);
  topRail(k, len);
  clampBlock(k);
}

const ovals = (x0, x1) => slotRow(x0, x1, 3.6, { pitch: 20, len: 13 });

export const handguards = {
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
      facet(k, x0, -3, { apothem: 20.5, index: i, thickness: 3, holes: i % 2 ? roundHoles(x0, -6, 4.3, 17) : [] });
    }
    topRail(k, 230);
    for (const a of [PI / 2, -PI / 2, PI]) k.rail(x0 + 1, -8, 27, { turnX: a });
    k.pipe(x0 - 1, x0 + 5, 22, 17);
    k.pipe(-10, -2, 23, 17);
    for (const s of [1, -1]) for (const x of [-20, -44]) k.bolt(x, -14.5, s * 16.4, 2.6);
  },
  classic(k) {
    // two-piece round guard: smooth taper, finger ribs below, vent holes above
    k.turn([[-190, 12], [-190, 21], [-184, 24.5], [-30, 30], [-16, 28.5], [-12, 25], [-3, 24], [-3, 12]], { seg: 56 });
    for (let i = 0; i < 11; i++) {
      const x = -176 + i * 13.2;
      const r = 24.8 + ((x + 184) / 154) * 5.4;
      k.turn([[x, r - 1.6], [x + 1.5, r + 0.7], [x + 6, r + 0.7], [x + 7.5, r - 1.6]], { seg: 56 });
    }
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) {
      k.pin(-170 + i * 16.5, 0, 3, 22, 25.9 + i * 0.52, 'dark').rotateX(s > 0 ? -0.95 : -(PI - 0.95));
    }
    topRail(k, 189);
    k.turn([[-14, 22], [-11, 31], [-5, 31], [-3, 24]], { slot: 'steel', seg: 48 });
    k.knurl(-11, -5, 30.6, 34, { slot: 'steel', size: 1.6 });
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
      facet(k, x0, -3, { apothem: 22, sides: 12, index: i, holes, rake: 0.3, thickness: 2.2 });
    }
    k.pipe(-26, -2, 23, 18);
    k.pipe(x0 + 14, x0 + 19, 21.4, 19);
    topRail(k, 280);
    clampBlock(k);
  },
};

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

/* ---------- rear end ---------- */

function bufferTube(k, end = 372) {
  k.tube(200, end, 14.6, { slot: 'steel' });
  // end plate and castle nut
  k.side([[203, -22, 3], [203, 17, 6], [206, 17, 2], [206, -22, 3]], 30, { slot: 'steel', bevel: 1 });
  k.tube(206, 215, 18.2, { slot: 'steel' });
  for (let i = 0; i < 8; i++) k.box(209, 215.6, 16.4, 19.4, -2.4, 2.4, 'dark', 0.6).rotateX((i / 8) * 2 * PI);
  k.box(212, end - 4, -20.5, -10, -4.5, 4.5, 'steel');
  for (let x = 226; x < end - 14; x += 19) k.post(x, 0, 2.6, -21, -19, 'dark');
}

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

export const stocks = {
  carbine(k) {
    bufferTube(k);
    k.loft(sleeve(250, 380));
    // strut and toe around an open triangle
    k.side(
      [[262, -10], [262, -25, 6], [306, -32, 14], [344, -74, 12], [362, -98, 10], [380, -100, 5], [382, 8, 5], [350, 8, 5]],
      27, { bevel: 3.6, holes: [[[318, -27, 6], [366, -27, 5], [366, -89, 7], [328, -48, 8]]] },
    );
    k.side([[372, 14, 6], [372, -98, 8], [384, -98, 4], [384, 16, 4]], 34, { bevel: 4 });
    for (const s of [1, -1]) {
      k.side([[270, -4, 4], [276, 5, 4], [350, 7, 4], [356, -2, 4]], 2.4, { z: s * 20.6, bevel: 0.9 });
      k.pin(364, -12, 5.6, s * 12, s * 17.6, 'steel');
      k.pin(364, -12, 3.4, s * 14, s * 18, 'dark');
    }
    lever(k, 266, -21);
    buttPad(k, 382, 18, -101, 18.5);
  },
  frame(k) {
    bufferTube(k, 360);
    k.loft(sleeve(236, 388, 1, 20));
    k.side(
      [[242, -12, 5], [242, -26, 6], [262, -36, 12], [356, -92, 10], [382, -98, 6], [390, -90, 6], [392, 8, 5], [350, 10, 5]],
      24, { bevel: 4, holes: [[[300, -25, 6], [372, -24, 6], [376, -78, 8], [368, -82, 7], [304, -43, 8]]] },
    );
    for (const s of [1, -1]) {
      k.side([[248, -8, 4], [252, 6, 4], [372, 9, 4], [376, -6, 4]], 2.2, { z: s * 19.8, bevel: 0.9 });
      for (let i = 0; i < 4; i++) k.box(262 + i * 9, 266 + i * 9, -4, 4, s > 0 ? 20 : -21.6, s > 0 ? 21.6 : -20, 'dark', 0.5);
      k.pin(372, -10, 5.4, s * 10, s * 15.6, 'steel');
      k.bolt(250, -21, s * 12, 3);
    }
    buttPad(k, 388, 20, -98, 18);
  },
  fixed(k) {
    k.tube(200, 212, 18.4, { slot: 'steel' });
    k.side([[203, -22, 3], [203, 17, 6], [206, 17, 2], [206, -22, 3]], 30, { slot: 'steel', bevel: 1 });
    k.loft([
      [207, -1, 90, 19, 18, 17.5, 2.4], [222, -2, 90, 22, 20, 19, 2.6], [270, -9, 90, 32, 27, 20, 3],
      [340, -24, 90, 51, 41, 20, 3.4], [402, -38, 90, 68, 54, 20.5, 4],
    ], { steps: 9 });
    k.loft([[401, -38, 90, 69, 55, 21, 4.4], [406, -38, 90, 69, 55, 21, 4.4], [409, -38, 90, 67, 53, 19.5, 4.4]], { slot: 'steel', steps: 2 });
    k.box(408, 410, -86, -40, -9, 9, 'rubber', 1);
    for (let i = 0; i < 15; i++) k.box(409, 410.6, -84 + i * 3, -82.6 + i * 3, -8, 8, 'rubber', 0.4);
    k.side([[370, -84, 2], [392, -94, 2], [392, -109, 4], [384, -110, 4], [372, -99, 3]], 4, { slot: 'steel', bevel: 1, holes: [[[378, -99, 1], [388, -102, 1], [387, -106.5, 1.5], [382, -106, 1.5]]] });
  },
  pdw(k) {
    k.side([[203, -22, 3], [203, 17, 6], [206, 17, 2], [206, -22, 3]], 34, { slot: 'steel', bevel: 1 });
    k.tube(200, 250, 14.5, { slot: 'steel' });
    k.loft([[206, -1, 90, 19, 19, 22, 5], [212, -1, 90, 20, 20, 24, 5], [246, -1, 90, 20, 20, 24, 5], [251, -1, 90, 18, 18, 22, 5]], { steps: 5 });
    for (const s of [1, -1]) {
      k.tube(214, 346, 4.4, { z: s * 18.5, y: 4, slot: 'steel', seg: 20 });
      for (let i = 0; i < 5; i++) k.tube(264 + i * 16, 268 + i * 16, 3.4, { z: s * 18.5, y: 4, slot: 'dark', seg: 16 });
      k.bolt(240, -12, s * 23.6, 3);
      k.box(216, 234, -8, -4, s > 0 ? 23.4 : -25, s > 0 ? 25 : -23.4, 'steel', 1);
    }
    k.loft([[344, 4, 90, 11, 11, 25, 5], [352, 3, 90, 13, 12, 25, 5]], { steps: 3 });
    k.side([[342, 14, 5], [356, 15, 5], [360, -84, 8], [350, -92, 7], [338, -82, 9], [346, -30, 14]], 34, { bevel: 5 });
    buttPad(k, 354, 16, -90, 18);
  },
  le(k) {
    bufferTube(k);
    k.loft(sleeve(252, 384, 0, 20.5));
    // long flutes along the cheek
    for (const a of [0.62, 0.2, -0.22]) for (const s of [1, -1]) {
      for (const [x0, x1] of [[268, 318], [324, 370]]) k.box(x0, x1, -1.8, 1.8, 19.4, 21.1, 'dark', 0.8).rotateX(s > 0 ? -a : PI + a);
    }
    k.side(
      [[258, -14, 4], [258, -24, 5], [318, -28, 16], [352, -72, 10], [352, -92, 6], [362, -100, 5], [380, -100, 4], [384, -10, 4]],
      21, { bevel: 4, holes: [[[338, -24, 4], [370, -24, 4], [370, -34, 4], [342, -34, 4]]] },
    );
    k.side([[300, -28, 4], [316, -28, 8], [352, -76, 6], [342, -78, 5]], 13, { bevel: 2.4 });
    k.side([[358, -98, 3], [378, -98, 3], [374, -112, 5], [362, -112, 5]], 5, { slot: 'steel', bevel: 1.2, holes: [[[363, -101, 2], [373, -101, 2], [371, -108.5, 2.5], [365, -108.5, 2.5]]] });
    lever(k, 272, -22);
    k.loft([[381, -39, 90, 62, 60, 17.5, 4.4], [388, -39, 90, 62, 60, 17.5, 4.4], [391, -39, 90, 59, 58, 15, 4.4]], { slot: 'body', steps: 3 });
    for (let i = 0; i < 18; i++) k.box(389, 391.8, -93 + i * 6.2, -90 + i * 6.2, -13, 13, 'body', 0.7);
  },
  sniper(k) {
    bufferTube(k, 330);
    k.loft([[214, -2, 90, 23, 18, 19, 4], [226, -4, 90, 27, 20, 21, 4], [262, -6, 90, 30, 22, 21, 4], [384, -8, 90, 34, 22, 21, 4.4], [390, -8, 90, 33, 21, 20, 4.4]]);
    k.side([[306, -26], [352, -104, 6], [392, -106, 5], [392, -26]], 32, { bevel: 3, holes: [[[340, -54, 5], [378, -54, 5], [378, -90, 5], [362, -90, 5]]] });
    // raised cheek piece on two posts, with its thumb wheels
    k.loft([[252, 27, 90, 6, 7, 15, 4], [260, 27, 90, 8, 9, 18.5, 3], [352, 27, 90, 8, 9, 18.5, 3], [360, 27, 90, 6, 7, 15, 4]]);
    for (const x of [276, 336]) k.post(x, 0, 4, 10, 24, 'steel');
    for (const s of [1, -1]) {
      k.pin(306, -12, 10, s * 18, s * 25, 'steel');
      for (let i = 0; i < 14; i++) k.pin(306 + Math.cos((i / 14) * 2 * PI) * 9.6, -12 + Math.sin((i / 14) * 2 * PI) * 9.6, 1.3, s * 20, s * 25.4, 'steel');
      k.side([[326, -2, 3], [326, 6, 3], [378, 6, 3], [378, -2, 3]], 2, { z: s * 21, slot: 'dark', bevel: 0.6 });
    }
    k.rail(349, 389, 113, { slot: 'steel', turnX: PI });
    for (const y of [-6, -70]) k.tube(388, 402, 5, { y, slot: 'steel' });
    k.side([[398, 14, 4], [404, 14, 4], [404, -106, 4], [398, -106, 4]], 34, { slot: 'steel', bevel: 1.5 });
    buttPad(k, 402, 17, -108, 18.5);
  },
  riser(k) {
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
  },
  comb(k) {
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
  },
  bagrest(k) {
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
  },
  marksman(k) {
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
  },
};

// Grips are drawn standing upright, the way shops photograph them: (0, 0) is the
// top front corner, x runs to the rear. `seat` leans them back and puts that
// corner under the receiver, so the top edge ends up level with the body.
function seat(k, rake, draw) {
  const m = new THREE.Matrix4().makeTranslation(143, -40, 0).multiply(new THREE.Matrix4().makeRotationZ((rake * PI) / 180));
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
  strip(c, mix(c, b, 0.84), 14);
  strip(mix(c, d, 0.5), c, 14);
}

/** Parting line and battery-door style plate at the foot of a grip. */
function footPlate(k, sections, half = 15) {
  const [x, y, tilt, front, rear] = sections[sections.length - 1];
  const r = (tilt * PI) / 180;
  const ring = (d, g, h) => [x + Math.sin(r) * d, y - Math.cos(r) * d, tilt, front + g, rear + g, h, 3.4];
  k.loft([ring(-0.6, -1, half - 1), ring(0.7, -1, half - 1)], { slot: 'dark', steps: 1 });
  k.loft([ring(0.6, -0.2, half), ring(3.2, -0.2, half), ring(4.4, -2, half - 2)], { steps: 2 });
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
  [[0, 0], [31, -16.5], 12.8, 4.6], [[-6, -13], [31, -24], 13, 4], [[-10.6, -25], [30.8, -33], 13.2, 3.4], [[-6.6, -33], [31.2, -40.5], 13.2, 2.9],
  [[-5.6, -42], [32, -48], 13.4, 2.7], [[-8, -49.5], [32.8, -54.5], 13.6, 2.6], [[-12.2, -55.5], [33.4, -59.5], 13.6, 2.6], [[-8.2, -62], [34, -65], 13.6, 2.6],
  [[-6.8, -71], [34.8, -73], 13.8, 2.7], [[-7.2, -86], [36.4, -86.5], 14, 2.8], [[-8, -97], [37.4, -96], 14, 3], [[-7.6, -102], [36.8, -101], 13.4, 3.2],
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
    k.side([[160, -41], [180, -41.5, 8], [199, -23, 5], [204, -14, 2], [209, -16, 3], [206, -29, 10], [191, -50, 14], [186, -72, 6], [170, -62]], 25, { bevel: 4.5 });
  },
};

/** Magazine body following a gentle arc. */
function magazine(k, len, bend, { width = 22, style = 'poly', slot = 'body' } = {}) {
  const N = 32;
  const line = [];
  let x = 42;
  let y = -22;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = 0.09 + bend * Math.max(0, t - 0.3);
    line.push({ x, y, a });
    x -= Math.sin(a) * (len / N);
    y -= Math.cos(a) * (len / N);
  }
  const p = (c, u) => [c.x + Math.cos(c.a) * u, c.y - Math.sin(c.a) * u];
  const patch = (u0, u1, t0, t1, w, sl = slot, bevel = 1.2, z = 0) => {
    const pts = [];
    const i0 = Math.round(t0 * N);
    const i1 = Math.max(i0 + 1, Math.round(t1 * N));
    for (let i = i0; i <= i1; i++) pts.push(p(line[i], u0));
    for (let i = i1; i >= i0; i--) pts.push(p(line[i], u1));
    k.side(pts, w, { slot: sl, bevel, z });
  };
  const e = line[N];
  const base = (fn) => k.moved(new THREE.Matrix4().makeRotationZ(-e.a).setPosition(e.x, e.y, 0), fn);
  const start = 60 / len; // just below the magazine well

  if (style === 'clear') {
    patch(-31, 31, 0, start * 0.92, width, 'body', 2.4);
    patch(-31, 31, start * 0.9, 1, width, 'smoke', 2.4);
    for (const u of [-30, 27]) patch(u, u + 3, start * 0.9, 1, width + 1.6, 'body', 0.8);
    // stacked BBs and the follower spring
    for (let i = 0; i < 40; i++) {
      const c = line[Math.min(N, Math.round((start + 0.02 + (i >> 2) * 0.052) * N))];
      const [bx, by] = p(c, -19 + (i % 4) * 11);
      const g = new THREE.SphereGeometry(4.6, 14, 10);
      g.translate(bx, by, i % 2 ? 3.4 : -3.4);
      if (start + (i >> 2) * 0.052 < 0.94) k.add(g, 'white');
    }
  } else patch(-31, 31, 0, 1, width, slot, 2.4);

  if (style === 'poly') {
    // thicker lower body with cross ribs and a smooth spine panel
    patch(-32, 32, start, 0.98, width + 1.6, slot, 1.6);
    const ribs = Math.round((len * (0.96 - start)) / 15);
    for (let i = 0; i < ribs; i++) {
      const t = start + 0.02 + (i / ribs) * (0.96 - start);
      patch(-31.4, -6, t, t + 9 / len, width + 4, slot, 1.1);
      patch(4, 31.4, t, t + 9 / len, width + 4, slot, 1.1);
    }
    patch(-4.6, 2.6, start + 0.02, 0.96, width + 3, slot, 1);
    for (let i = 0; i < ribs * 2; i++) {
      const t = start + 0.03 + (i / (ribs * 2)) * (0.92 - start);
      patch(31, 33.6, t, t + 4 / len, width - 6, slot, 0.7);
      patch(-33.6, -31, t, t + 4 / len, width - 6, slot, 0.7);
    }
  }
  if (style === 'steel') {
    for (const [u, w] of [[-21, 5], [-4, 6], [14, 5]]) patch(u, u + w, 0.06, 0.95, width + 1.5, slot, 0.8);
    for (let i = 0; i < 3; i++) {
      const [hx, hy] = p(line[Math.round((0.5 + i * 0.16) * N)], 25);
      for (const s of [1, -1]) k.pin(hx, hy, 1.5, s * 8, s * (width / 2 + 0.3), 'dark');
    }
  }
  if (style === 'neck') return;
  base((q) => {
    if (style === 'steel') q.side([[-33, 2, 1], [33, 2, 1], [33, -2.6, 1], [-33, -2.6, 1]], width + 3, { slot: 'steel', bevel: 0.8 });
    else {
      q.side([[-36, 4, 3], [35, 4, 3], [35, -7, 3], [26, -10, 3], [-38, -10, 4]], width + 7, { bevel: 2.6 });
      for (let i = 0; i < 4; i++) q.box(-28 + i * 14, -20 + i * 14, -10.6, -8, -10, 10, 'body', 1);
      q.side([[8, 2, 2], [22, 2, 2], [22, -5, 2], [8, -5, 2]], width + 8.4, { slot: 'dark', bevel: 0.5 });
    }
  });
}

// 9mm magazines lean the other way: the foot sits further back than the mouth.
const NINE = 0.096;
const nineX = (y) => 48.7 + (-25 - y) * NINE;
const nineAt = (y) => new THREE.Matrix4().makeRotationZ(NINE).setPosition(nineX(y), y, 0);

/** Double-stack stick body from y = -24 down, rounded at the front. */
function nineBody(k, len) {
  k.moved(nineAt(-24), (q) => {
    q.loft([[0, 0, 0, 21, 21, 10.6, 5], [0, -2, 0, 22.4, 22, 11.4, 5], [0, -len + 1, 0, 22.4, 22, 11.4, 5], [0, -len, 0, 22, 21.6, 11, 5]], { steps: 2 });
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
  magazine(k, 72, 0, { style: 'neck', width: 23 });
  // feed tower and catch notch, seen when the magazine is out of the gun
  k.box(24, 50, -23, -18.6, -7.5, 7.5, 'body', 1.4);
  k.tube(26, 38, 4.6, { y: -18, slot: 'steel', seg: 24 });
  k.box(52, 60, -39, -32, -11.9, -11, 'dark', 0.3);
  k.side([[16, -24], [16, -80], [17.4, -80], [17.4, -24]], 23.5, { slot: 'dark', bevel: 0.2 });
  draw((y, fn) => k.moved(new THREE.Matrix4().makeRotationZ(-0.09).setPosition(42 - (-22 - y) * 0.09, y, 0), fn));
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
  poly30: (k) => magazine(k, 190, 0.5),
  poly20: (k) => magazine(k, 132, 0.28),
  steel30: (k) => magazine(k, 186, 0.46, { style: 'steel', width: 21 }),
  clear30: (k) => magazine(k, 186, 0.46, { style: 'clear', width: 23 }),
  drum: (k) => drum(k, barrelDrum),
  discdrum: (k) => drum(k, discDrum),
  slimdrum: (k) => drum(k, slimDrum),
  nine: (k) => nineStick(k, 178),
  ninedrum(k) {
    nineBody(k, 66);
    slimDrum((y, fn) => k.moved(nineAt(y), fn), 26);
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
  for (const [turn, reach] of [[0, hg.side], [PI, hg.side], [PI / 2, -hg.bottom]]) {
    for (let i = 0; i < (turn === PI / 2 ? 1 : count); i++) {
      const x = turn === PI / 2 ? -hg.len + 58 : -hg.len + 112 + i * 64;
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
function loop(k, x, y, w, h, z, r = 1.9) {
  const path = new THREE.CatmullRomCurve3(
    [[-w, h * 0.4], [-w * 0.75, h], [w * 0.75, h], [w, h * 0.4], [w, -h * 0.4], [w * 0.75, -h], [-w * 0.75, -h], [-w, -h * 0.4]].map(([a, b]) => new THREE.Vector3(x + a, y + b, z)),
    true, 'catmullrom', 0.4,
  );
  k.add(new THREE.TubeGeometry(path, 64, r, 10, true), 'steel');
}

// Behind the receiver (x = 204) or on the left of the handguard.
export const slings = {
  qd(k) {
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
    k.box(x - 19, x + 19, -8, 8, hg.side, hg.side + 5, 'steel', 1.8);
    for (const s of [1, -1]) k.bolt(x + s * 14, 0, hg.side + 4.4, 2.2);
    k.pin(x, 0, 8, hg.side + 3, hg.side + 11, 'steel');
    k.pin(x, 0, 4.6, hg.side + 10, hg.side + 15, 'steel');
    k.box(x - 5, x + 5, -15, 4, hg.side + 13, hg.side + 16.4, 'steel', 1.4);
    loop(k, x, -26, 17, 11, hg.side + 14.6);
  },
};
