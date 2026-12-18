// Original display models, drawn by code. They are visual stand-ins for an
// airsoft configurator: outer shapes only, no internals and no real tolerances.
import * as THREE from 'three';
import { rotZ } from './kit.js';

const { PI } = Math;

/* ---------- receivers ---------- */

function upperCore(k) {
  k.tube(0, 198, 17.5);
  k.tube(-5, 3, 20, { slot: 'steel' });
  k.side([[2, -14], [2, 20, 4], [10, 27], [190, 27], [199, 22, 3], [199, -14]], 25, { bevel: 2 });
  k.side([[4, -15], [4, -4, 4], [196, -4, 4], [196, -15]], 29, { bevel: 1.6 });
  k.rail(2, 200, 33);
  // charging handle
  k.box(190, 207, 17, 23, -9, 9, 'steel');
  k.side([[199, 16, 2], [199, 24, 2], [208, 24, 3], [210, 16, 3]], 52, { slot: 'steel' });
  k.box(189, 204, 17, 23, 21, 27, 'steel', 1.5);
  // port side
  k.box(58, 132, -7, 12, -18.6, -15, 'bolt', 1);
  k.box(60, 130, 4, 10.5, -19, -17, 'steel', 0.6);
  k.box(56, 134, -13, -8, -20, -14, 'steel', 1.4);
}

export const uppers = {
  flat(k) {
    upperCore(k);
    k.side([[134, -9, 2], [134, 13, 3], [142, 13, 5], [156, -9, 2]], 9, { z: -19, bevel: 2 });
    k.moved(new THREE.Matrix4().makeRotationY(0.42).setPosition(172, 8, -18), (q) => {
      q.tube(-16, 14, 7.5);
      q.tube(12, 20, 6, { slot: 'steel' });
      q.knurl(13, 19, 5.8, 14, { slot: 'steel', size: 1.2 });
    });
  },
  slick(k) {
    upperCore(k);
    k.side([[18, -2, 3], [26, 12, 3], [120, 12, 3], [128, -2, 3]], 33, { bevel: 2.5 });
  },
  ribbed(k) {
    upperCore(k);
    for (let i = 0; i < 6; i++) {
      const x = 22 + i * 13;
      k.side([[x, -3, 1], [x + 8, 17, 1], [x + 14, 17, 1], [x + 6, -3, 1]], 33, { z: 1.2, bevel: 1.2 });
    }
    k.side([[134, -9, 2], [134, 13, 3], [142, 13, 5], [156, -9, 2]], 9, { z: -19, bevel: 2 });
    k.side([[146, -3, 3], [154, 14, 3], [190, 14, 3], [190, -3, 3]], 32, { bevel: 2 });
  },
};

function lowerCore(k, { wellHoles = [], bodyHoles = [] } = {}) {
  k.side(
    [[6, -14.5], [204, -14.5], [204, -21, 5], [184, -42, 10], [165, -47, 4], [74, -47], [6, -47]],
    23,
    { bevel: 1.6, holes: bodyHoles },
  );
  k.side([[6, -14.5], [77, -14.5], [77, -71, 2], [74, -75, 2], [10, -81, 3], [5, -76, 3]], 30, { bevel: 2, holes: wellHoles });
  k.side([[4, -71, 2], [76, -65, 2], [76, -73, 2], [8, -82, 3]], 34, { bevel: 2 });
  // guard
  k.side(
    [[73, -44], [73, -75, 3], [82, -80, 6], [124, -76, 8], [139, -60, 6], [142, -44]],
    13,
    { bevel: 1.5, holes: [[[79, -46], [79, -71, 6], [121, -70, 8], [133, -57, 6], [135, -46]]] },
  );
  // rear ring and small controls
  k.tube(184, 205, 19);
  k.side([[172, -15], [188, 8, 6], [204, 8], [204, -20]], 20);
  k.pin(15, -21, 3.6, -17, 17);
  k.pin(187, -24, 3.6, -14, 14);
  k.pin(100, -31, 2.4, -12.4, 12.4);
  k.pin(122, -29, 2.4, -12.4, 12.4);
  k.pin(143, -31, 6, -13.5, 14.5);
  k.side([[139, -28, 2], [139, -34, 2], [166, -33, 3], [166, -29, 3]], 3.4, { z: 15.2, slot: 'steel', bevel: 0.7 });
  k.side([[80, -15, 2], [80, -27, 3], [86, -40, 2], [91, -40, 2], [92, -15, 2]], 5, { z: 13.4, slot: 'steel' });
  k.pin(83, -36, 5, -16.5, -11);
}

export const lowers = {
  forged(k) {
    lowerCore(k);
    k.side([[14, -30, 3], [14, -62, 3], [68, -58, 3], [68, -30, 3]], 32, { bevel: 2 });
  },
  billet(k) {
    lowerCore(k);
    for (let i = 0; i < 4; i++) {
      const x = 14 + i * 14;
      k.side([[x, -62, 1], [x + 12, -22, 1], [x + 18, -22, 1], [x + 6, -62, 1]], 33, { bevel: 1.4 });
    }
    k.side([[98, -36, 2], [104, -20, 2], [176, -20, 2], [168, -36, 2]], 25.4, { bevel: 1.4 });
  },
  skeleton(k) {
    lowerCore(k, {
      wellHoles: [
        [[15, -27, 3], [15, -44, 3], [34, -27, 3]],
        [[42, -27, 3], [66, -27, 3], [66, -56, 3]],
        [[16, -54, 3], [16, -66, 3], [56, -62, 3], [37, -34, 3]],
      ],
    });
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

/** Flat panel with slots, then rolled around the bore. */
function slotPanel(k, x0, x1, apothem, width, angle, slots, thickness = 2.6) {
  const g = k.side([[x0, -width / 2], [x1, -width / 2], [x1, width / 2], [x0, width / 2]], thickness, {
    bevel: 0.5,
    z: apothem - thickness / 2,
    holes: slots,
  });
  g.rotateX(-angle);
}

const slotRow = (x0, x1, half, pitch = 40, len = 30, skew = 0) => {
  const out = [];
  const n = Math.floor((x1 - x0 - 16) / pitch);
  const start = (x0 + x1 - n * pitch) / 2 + (pitch - len) / 2;
  for (let i = 0; i < n; i++) {
    const a = start + i * pitch;
    out.push([[a, -half, 3], [a + len, -half, 3], [a + len + skew, half, 3], [a + skew, half, 3]]);
  }
  return out;
};

function octagon(k, len, { skew = 0, pitch = 40, slot = 30, wide = 3.6 } = {}) {
  const R = 22;
  const w = 2 * R * Math.tan(PI / 8) + 0.6;
  const x0 = -len;
  [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => {
    if (i === 2) return; // the rail goes here
    const angle = (i * PI) / 4;
    const main = i % 2 === 0;
    slotPanel(k, x0, -3, R, w, angle, main ? slotRow(x0, -3, 3.4) : slotRow(x0, -3, wide, pitch, slot, skew));
  });
  k.rail(x0 + 1, 0, 33);
  k.along([[-9, 18], [9, 18], [7.8, 26], [-7.8, 26]], x0, -3);
  k.pipe(-26, -2, 23.4, 18);
}

export const handguards = {
  slot10: (k) => octagon(k, 250),
  slot13: (k) => octagon(k, 330),
  blade12: (k) => octagon(k, 300, { skew: 12, pitch: 28, slot: 12, wide: 5.4 }),
  quad9(k) {
    const sq = (a) => [[-a, -a, 4], [a, -a, 4], [a, a, 4], [-a, a, 4]];
    k.along(sq(19), -230, -3, { holes: [sq(15)], bevel: 1 });
    k.rail(-229, 0, 33);
    k.along([[-9, 17], [9, 17], [7.8, 26], [-7.8, 26]], -230, -3);
    for (const a of [PI / 2, -PI / 2, PI]) k.rail(-229, -8, 27, { turnX: a });
  },
  classic(k) {
    k.turn([[-190, 14], [-190, 22], [-184, 25], [-20, 30], [-12, 26], [-3, 24], [-3, 14]], { seg: 48 });
    for (let i = 0; i < 12; i++) k.pipe(-178 + i * 13, -172 + i * 13, 26.4 + i * 0.37, 20);
    k.rail(-189, 0, 33);
    k.along([[-9, 14], [9, 14], [7.8, 26], [-7.8, 26]], -190, -3);
    k.pipe(-196, -189, 21, 10, { slot: 'steel' });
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
    k.tube(0, 15, 10.5);
    k.pipe(-34, -28, 11, 6);
    for (let i = 0; i < 6; i++) {
      const g = k.box(-30, 2, -2.6, 2.6, 6.4, 10.8, 'body', 0.8);
      g.rotateX((i / 6) * PI * 2);
    }
    k.tube(-28, 0, 5, { slot: 'dark' });
  },
  brake(k) {
    k.tube(-2, 15, 11);
    const face = [[-12, -11, 4], [12, -11, 4], [12, 11, 4], [-12, 11, 4]];
    [-12, -26, -40].forEach((x) => k.along(face, x, x + 6));
    k.tube(-40, 0, 6.5);
    k.box(-40, 0, 7, 11, -6, 6);
    k.box(-40, 0, -11, -7, -6, 6);
    k.tube(-40.4, -39, 4.2, { slot: 'dark' });
  },
  can(k) {
    k.turn([[14, 10], [14, 17], [10, 19.5], [-150, 19.5], [-156, 16], [-156, 6], [-152, 5]], { seg: 56 });
    k.knurl(-6, 10, 19.3, 30, { size: 1.5 });
    k.pipe(-14, -10, 20.2, 16);
    k.tube(-155, -150, 6, { slot: 'dark' });
  },
  short(k) {
    k.along(
      [[-9, -19, 2], [9, -19, 2], [19, -9, 2], [19, 9, 2], [9, 19, 2], [-9, 19, 2], [-19, 9, 2], [-19, -9, 2]],
      -92, 12, { bevel: 2.4 },
    );
    k.pipe(-95, -90, 12, 5.5, { slot: 'steel' });
    k.tube(-94, -89, 5.6, { slot: 'dark' });
    for (let i = 0; i < 4; i++) k.side([[-80 + i * 20, -5, 2], [-72 + i * 20, 5, 2], [-64 + i * 20, 5, 2], [-72 + i * 20, -5, 2]], 40, { slot: 'steel', bevel: 0.8 });
  },
  tip(k) {
    k.turn([[12, 8], [12, 10.5], [-4, 11.5], [-30, 11.5], [-33, 9.5], [-33, 6], [-30, 5]], { slot: 'orange' });
    k.tube(-31, -28, 5.4, { slot: 'dark' });
  },
};

/* ---------- rear end ---------- */

function bufferTube(k, end = 372) {
  k.tube(200, end, 14.6, { slot: 'steel' });
  k.tube(203, 212, 18.6, { slot: 'steel' });
  k.knurl(204, 211, 18.4, 12, { slot: 'steel', size: 3 });
  k.box(212, end - 6, -20, -10, -4.5, 4.5, 'steel');
}

export const stocks = {
  carbine(k) {
    bufferTube(k);
    k.side(
      [[252, -23, 4], [252, 17, 6], [372, 20, 8], [384, 12, 4], [386, -92, 5], [370, -98, 6], [352, -90, 10], [336, -58, 14], [300, -27, 10]],
      34,
      { bevel: 4, holes: [[[318, -26, 4], [372, -26, 4], [372, -82, 5], [362, -82, 5]]] },
    );
    k.side([[262, -2, 4], [262, 14, 4], [366, 16, 5], [366, -12, 6]], 43, { bevel: 5 });
    k.side([[258, -20, 2], [258, -31, 3], [288, -33, 3], [296, -22, 2]], 14, { slot: 'steel' });
    k.side([[384, 18, 4], [394, 14, 5], [396, -90, 6], [384, -98, 4]], 37, { slot: 'rubber', bevel: 2.5 });
    for (let i = 0; i < 9; i++) k.box(395, 397.4, 4 - i * 11, 8 - i * 11, -15, 15, 'rubber');
  },
  frame(k) {
    bufferTube(k, 360);
    k.side(
      [[232, -22, 4], [238, 20, 6], [380, 22, 6], [392, 14, 4], [396, -84, 8], [384, -98, 8], [366, -96, 8], [262, -34, 14]],
      28,
      {
        bevel: 3,
        holes: [
          [[288, -24, 5], [376, -20, 5], [380, -80, 6], [370, -82, 6]],
        ],
      },
    );
    k.side([[250, 6, 4], [250, 22, 5], [372, 27, 6], [372, 6, 6]], 40, { bevel: 5 });
    k.side([[296, -24], [306, -24], [366, -62], [366, -72]], 14);
    k.pin(250, -8, 5, -16, 16);
    k.pin(366, -4, 5, -16, 16);
    k.side([[390, 20, 5], [402, 12, 6], [404, -84, 8], [392, -98, 5]], 36, { slot: 'rubber', bevel: 3 });
  },
  fixed(k) {
    k.tube(200, 214, 18.4, { slot: 'steel' });
    k.side(
      [[208, -19, 5], [208, 19, 6], [260, 20, 10], [408, 16, 4], [410, -104, 4], [398, -108, 6], [286, -40, 30], [240, -21, 10]],
      38,
      { bevel: 7 },
    );
    k.side([[408, 18, 3], [414, 16, 3], [416, -106, 3], [408, -110, 3]], 40, { slot: 'rubber', bevel: 1.5 });
    k.pin(392, -78, 4, -21, 21);
  },
  pdw(k) {
    k.tube(200, 246, 17.5, { slot: 'steel' });
    k.side([[202, -18, 4], [202, 19, 4], [244, 19, 6], [250, 8, 4], [250, -18, 4]], 46, { bevel: 4 });
    for (const z of [-18, 18]) k.tube(214, 352, 4, { z, y: 4, slot: 'steel', seg: 18 });
    k.side([[344, 14, 5], [358, 14, 5], [364, -84, 8], [350, -92, 6], [342, -70, 10], [348, -20, 12]], 44, { bevel: 3.5 });
    k.side([[357, 14, 4], [364, 10, 4], [371, -84, 6], [361, -92, 4]], 40, { slot: 'rubber', bevel: 2 });
  },
};

const gripBody = (extra = 0) => [
  [132, -43], [168, -43, 4], [176, -50 - extra, 10], [172, -62, 14], [198, -134, 8], [194, -143, 5], [160, -150, 6], [152, -143, 6], [136, -84, 20], [138, -62, 10],
];

export const grips = {
  ergo(k) {
    k.side(gripBody(4), 30, { bevel: 7 });
    k.side([[144, -78, 5], [168, -74, 5], [186, -126, 5], [160, -134, 5]], 32.5, { bevel: 2 });
    for (let i = 0; i < 7; i++) {
      const x = 147 + i * 2.2;
      const y = -84 - i * 7;
      k.side([[x, y, 1], [x + 22, y + 5, 1], [x + 23, y + 2, 1], [x + 1, y - 3, 1]], 34.4, { bevel: 0.8 });
    }
  },
  standard(k) {
    k.side([[134, -43], [166, -43, 4], [170, -58, 10], [190, -126, 5], [160, -138, 5], [150, -104, 3], [141, -99, 5], [145, -88, 5], [140, -66, 8]], 27, { bevel: 6 });
  },
  skeleton(k) {
    k.side(gripBody(), 22, {
      bevel: 2,
      holes: [
        [[146, -60, 5], [164, -60, 5], [170, -82, 4], [150, -88, 5]],
        [[153, -96, 4], [173, -90, 4], [186, -130, 5], [164, -136, 5]],
      ],
    });
    k.side([[171, -62, 4], [177, -60, 4], [201, -134, 4], [194, -138, 3]], 28, { slot: 'rubber', bevel: 2 });
  },
};

/** Magazine body following a gentle arc. */
function magazine(k, len, bend, { width = 22, ribs = true } = {}) {
  const N = 28;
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
  const at = (t) => line[Math.round(Math.min(1, Math.max(0, t)) * N)];
  const patch = (u0, u1, t0, t1, w, slot, bevel = 1.2) => {
    const pts = [];
    const i0 = Math.round(t0 * N);
    const i1 = Math.round(t1 * N);
    const p = (c, u) => [c.x + Math.cos(c.a) * u, c.y - Math.sin(c.a) * u];
    for (let i = i0; i <= i1; i++) pts.push(p(line[i], u0));
    for (let i = i1; i >= i0; i--) pts.push(p(line[i], u1));
    k.side(pts, w, { slot, bevel });
  };
  patch(-31, 31, 0, 1, width, 'body', 2.4);
  if (ribs) {
    patch(-32, -24, 0.36, 0.97, width + 2.6);
    patch(24, 32, 0.36, 0.97, width + 2.6);
    patch(-3, 3, 0.36, 0.97, width + 2.6);
    for (let i = 0; i < 5; i++) {
      const t = 0.36 + i * 0.145;
      patch(-31, 31, t, t + 0.036, width + 2.6);
    }
  } else {
    patch(-18, -12, 0.3, 0.95, width + 1.6);
    patch(10, 16, 0.3, 0.95, width + 1.6);
  }
  const e = at(1);
  k.moved(new THREE.Matrix4().makeRotationZ(-e.a).setPosition(e.x, e.y, 0), (q) => {
    q.side([[-35, 3, 2], [35, 3, 2], [34, -9, 3], [-38, -9, 3]], width + 6, { bevel: 2, slot: ribs ? 'body' : 'steel' });
  });
}

export const magazines = {
  poly30: (k) => magazine(k, 190, 0.5),
  poly20: (k) => magazine(k, 132, 0.28),
  steel30: (k) => magazine(k, 186, 0.46, { ribs: false, width: 21 }),
  drum(k) {
    magazine(k, 74, 0, { ribs: false });
    const turn = new THREE.Matrix4().makeRotationY(PI / 2).setPosition(33, -142, 0);
    k.moved(turn, (q) => {
      q.turn([[-32, 0], [-32, 48], [-27, 55], [27, 55], [32, 48], [32, 0]], { seg: 64 });
      for (const s of [-1, 1]) {
        q.turn([[s * 31, 20], [s * 34, 22], [s * 34, 40], [s * 31, 42]], { seg: 48 });
        q.tube(s > 0 ? 30 : -36, s > 0 ? 36 : -30, 12, { slot: 'steel' });
      }
      q.knurl(-25, 25, 55, 24, { size: 3 });
    });
  },
};

/* ---------- accessories: y = 0 is the rail face ---------- */

const clamp = (k, x0, x1, slot = 'steel') => {
  k.along([[-13, -7, 2], [13, -7, 2], [13, 4, 2], [-13, 4, 2]], x0, x1, { slot, holes: [[[-10.8, -6], [10.8, -6], [10.8, 0], [-10.8, 0]]] });
  k.pin((x0 + x1) / 2, -2, 4.2, 12, 18, slot);
};

const lensPair = (k, x0, x1, r, y, z = 0) => {
  k.tube(x0, x0 + 1.2, r, { y, z, slot: 'lens' });
  k.tube(x1 - 1.2, x1, r, { y, z, slot: 'lens' });
};

function holo(k, at = 0) {
  k.moved(new THREE.Matrix4().makeTranslation(at, 0, 0), (q) => {
    clamp(q, -38, 40);
    q.side([[-46, 3, 2], [-48, 20, 6], [-34, 27, 4], [46, 27, 4], [50, 20, 4], [48, 3, 2]], 38, { bevel: 3 });
    const hood = [[-23, 24, 2], [23, 24, 2], [23, 62, 9], [-23, 62, 9]];
    q.along(hood, -18, 34, { bevel: 2, holes: [[[-17.5, 30, 2], [17.5, 30, 2], [17.5, 56.5, 6], [-17.5, 56.5, 6]]] });
    q.box(-10, -8.6, 29, 57, -18, 18, 'lens', 0.4);
    q.box(27, 28.4, 29, 57, -18, 18, 'lens', 0.4);
    q.side([[-30, 26, 2], [-18, 44, 3], [-12, 44], [-12, 26]], 40, { bevel: 2 });
    q.pin(-32, 15, 8, 17, 21.5, 'steel');
    q.pin(38, 15, 3.4, 17, 21, 'rubber');
    q.pin(28, 15, 3.4, 17, 21, 'rubber');
    q.box(8.6, 9.4, 42.4, 43.6, -0.6, 0.6, 'red', 0.2);
  });
}

function turret(k, x, y, r = 11) {
  k.post(x, 0, r, y, y + 16);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2;
    k.box(x + Math.cos(a) * r - 0.8, x + Math.cos(a) * r + 0.8, y + 4, y + 15, Math.sin(a) * r - 0.8, Math.sin(a) * r + 0.8, 'body', 0.3);
  }
}

export const optics = {
  dot(k) {
    clamp(k, -20, 20);
    k.side([[-18, 2], [-14, 22, 4], [14, 22, 4], [18, 2]], 18);
    k.pipe(-34, 34, 17.5, 14.5, { y: 38 });
    k.pipe(-37, -24, 19, 14.5, { y: 38 });
    k.pipe(26, 37, 19, 14.5, { y: 38 });
    lensPair(k, -31, 31, 14.6, 38);
    k.post(4, 0, 8, 53, 62);
    k.pin(4, 38, 9, 16, 27, 'body');
    k.pin(4, 38, 6, 26, 28.4, 'steel');
  },
  reflex(k) {
    clamp(k, -18, 20);
    k.side([[-24, 3, 2], [-26, 13, 3], [26, 13, 3], [24, 3, 2]], 28, { bevel: 2 });
    k.along([[-16, 10, 2], [16, 10, 2], [16, 42, 10], [-16, 42, 10]], -22, -13, { bevel: 1.5, holes: [[[-12.5, 14, 2], [12.5, 14, 2], [12.5, 38.5, 8], [-12.5, 38.5, 8]]] });
    k.box(-18.5, -17, 13, 39, -12.8, 12.8, 'lens', 0.4);
    k.side([[-18, 12], [-16, 30, 4], [0, 14, 8], [14, 12]], 32, { bevel: 1.4, holes: [[[-13, 14], [-12, 22, 2], [-5, 14]]] });
    k.pin(14, 8, 3, 13, 15.6, 'rubber');
  },
  holo: (k) => holo(k),
  holomag(k) {
    holo(k, -30);
    k.moved(new THREE.Matrix4().makeTranslation(62, 0, 0), (q) => {
      clamp(q, -14, 14);
      q.side([[-12, 2], [-12, 24], [12, 24], [12, 2]], 16);
      q.turn([[-36, 15], [-36, 19], [-20, 19], [-14, 17], [16, 17], [20, 20], [38, 20], [38, 15]], { y: 43 });
      q.knurl(22, 35, 20, 26, { y: 43, slot: 'rubber' });
      lensPair(q, -35, 37, 15.2, 43);
      q.post(0, 0, 6, 56, 64, 'steel');
    });
  },
  prism(k) {
    clamp(k, -30, 32);
    k.side([[-44, 14, 4], [-40, 56, 8], [-10, 56, 6], [2, 50, 4], [40, 50, 5], [44, 22, 5], [30, 3], [-28, 3]], 36, { bevel: 5 });
    k.pipe(-56, -36, 21, 16, { y: 35 });
    k.pipe(38, 62, 17.5, 12, { y: 37 });
    k.knurl(48, 58, 17.4, 24, { y: 37, slot: 'rubber' });
    k.tube(-50, -48, 16.2, { y: 35, slot: 'lens' });
    k.tube(57, 59, 12.2, { y: 37, slot: 'lens' });
    k.post(-18, 0, 9, 54, 62);
    k.rail(0, 40, 57);
    k.pin(-16, 32, 9, 16, 24, 'steel');
  },
  scope(k) {
    for (const x of [-48, 34]) {
      k.side([[x - 10, 18], [x - 10, 60, 8], [x + 10, 60, 8], [x + 10, 18]], 42, { bevel: 2.5, slot: 'steel' });
      for (const z of [-17, 17]) k.pin(x, 40, 2.4, z, z * 1.32, 'bolt');
    }
    k.side([[-64, 3, 2], [-64, 10], [-58, 24, 4], [46, 24, 4], [50, 10], [50, 3, 2]], 22, { slot: 'steel' });
    clamp(k, -58, 46);
    k.turn([[-128, 16], [-128, 21], [-122, 22], [-98, 22], [-78, 15.5], [62, 15.5], [70, 19], [92, 19], [94, 21.5], [126, 21.5], [130, 19], [130, 15]], { y: 40 });
    k.knurl(72, 88, 19, 26, { y: 40 });
    k.box(74, 86, 58, 68, -2, 2, 'body', 1.5);
    k.tube(-124, -122, 18.5, { y: 40, slot: 'lens' });
    k.tube(125, 127, 17, { y: 40, slot: 'lens' });
    k.tube(-20, 12, 18.5, { y: 40 });
    turret(k, -4, 56);
    k.moved(new THREE.Matrix4().makeTranslation(0, 40, 0).multiply(new THREE.Matrix4().makeRotationX(-PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, -40, 0)), (q) => turret(q, -4, 56));
    k.pin(-4, 40, 9, 16, 30, 'body');
  },
};

// Built on the left side: z = 0 is the mounting face, the body grows to +Z.
export const lights = {
  tube(k) {
    k.box(-16, 16, -7, 7, 0, 9, 'steel', 2);
    k.turn([[-66, 13], [-66, 17.5], [-60, 18], [-40, 18], [-30, 13], [42, 13], [45, 14.5], [60, 14.5], [62, 12], [62, 0]], { z: 22 });
    k.tube(-63, -61, 14.6, { z: 22, slot: 'lamp' });
    k.knurl(-26, 34, 13, 18, { z: 22, size: 1.3 });
    k.pipe(47, 58, 15.4, 8, { z: 22, slot: 'rubber' });
    k.pipe(-8, 8, 16, 10, { z: 22, slot: 'steel' });
  },
  compact(k) {
    k.box(-20, 22, -8, 8, 0, 8, 'steel', 2);
    k.side([[-24, -14, 4], [-28, 14, 4], [26, 12, 5], [30, -10, 5]], 22, { z: 18, bevel: 4 });
    k.pipe(-42, -24, 16, 12, { z: 18 });
    k.tube(-39, -37, 12.4, { z: 18, slot: 'lamp' });
    k.box(28, 38, -8, 8, 10, 26, 'rubber', 3);
  },
};

export const lasers = {
  box(k) {
    k.box(-44, 44, -12, 12, 0, 8, 'steel', 2);
    k.box(-58, 56, -26, 26, 6, 30, 'body', 4);
    for (const y of [-16, 0, 16]) {
      k.pipe(-64, -54, 7.4, 5, { y, z: 18 });
      k.tube(-60, -58, 5.2, { y, z: 18, slot: y ? 'lens' : 'red' });
    }
    k.box(-30, 10, -20, 20, 29, 32, 'body', 1.4);
    k.box(24, 46, -9, 9, 29, 33, 'rubber', 1.8);
    k.pipe(54, 64, 8, 4, { y: -12, z: 18, slot: 'steel' });
  },
  slim(k) {
    k.box(-30, 30, -10, 10, 0, 7, 'steel', 2);
    k.side([[-40, -12, 4], [-40, 12, 4], [34, 12, 5], [42, 0, 4], [34, -12, 5]], 18, { z: 14, bevel: 3 });
    k.pipe(-45, -38, 6.5, 4, { y: 0, z: 14 });
    k.tube(-43, -41, 4.2, { z: 14, slot: 'red' });
    k.box(0, 20, -6, 6, 22, 25, 'rubber', 1.4);
  },
};

// y = 0 is the underside of the handguard, bodies hang down.
const foot = (k, x0, x1) => k.box(x0, x1, -8, 1, -10, 10, 'steel', 1.6);

export const foregrips = {
  vertical(k) {
    foot(k, -20, 20);
    k.side([[-22, -5, 3], [22, -5, 3], [16, -22, 8], [17, -94, 5], [12, -100, 4], [-12, -100, 4], [-17, -94, 5], [-16, -22, 8]], 28, { bevel: 7 });
    for (let i = 0; i < 6; i++) k.box(-17.4, 17.4, -34 - i * 10, -30 - i * 10, -14.6, 14.6, 'body', 1.6);
  },
  angled(k) {
    foot(k, -48, 44);
    k.side(
      [[-58, -4, 3], [54, -4, 3], [56, -14, 4], [44, -50, 6], [34, -54, 5], [24, -50, 6], [-52, -17, 8]],
      25,
      { bevel: 5, holes: [[[4, -16, 3], [40, -14, 4], [34, -40, 5]]] },
    );
  },
  stubby(k) {
    foot(k, -18, 18);
    k.side([[-24, -5, 3], [20, -5, 3], [17, -24, 8], [24, -58, 5], [18, -64, 4], [-8, -62, 5], [-13, -26, 10]], 27, { bevel: 6 });
    for (let i = 0; i < 3; i++) k.side([[-10 + i * 1.4, -28 - i * 9], [20 + i * 1.4, -28 - i * 9], [20 + i * 1.4, -32 - i * 9], [-10 + i * 1.4, -32 - i * 9]], 29, { bevel: 1 });
  },
};

export const handstops = {
  stop(k) {
    foot(k, -20, 18);
    k.side([[-26, -4, 2], [22, -4, 2], [4, -14, 8], [-14, -32, 4], [-24, -30, 4]], 18, { bevel: 3 });
  },
  hook(k) {
    foot(k, -20, 18);
    k.side([[-24, -4, 2], [24, -4, 2], [22, -12, 5], [-2, -16, 12], [-18, -36, 5], [-30, -38, 4], [-22, -18, 8]], 15, {
      bevel: 2,
      holes: [[[-14, -8, 2], [4, -8, 2], [-12, -18, 3]]],
    });
  },
};

const sightBase = (k, x) => {
  k.box(x - 12, x + 12, -5, 7, -13, 13, 'body', 2);
  k.pin(x, 1, 3.4, -15.5, 15.5);
};

export const sights = {
  // two pieces; the second argument is where each one goes
  folded(k, { front, rear }) {
    sightBase(k, front);
    k.side([[front - 8, 4, 2], [front - 8, 12, 3], [front + 28, 11, 4], [front + 28, 5, 3]], 18, { bevel: 2 });
    sightBase(k, rear);
    k.side([[rear - 30, 5, 3], [rear - 30, 11, 4], [rear + 8, 12, 3], [rear + 8, 4, 2]], 18, { bevel: 2 });
  },
  raised(k, { front, rear }) {
    for (const [x, isFront] of [[front, true], [rear, false]]) {
      sightBase(k, x);
      k.along([[-11, 4], [11, 4], [9, 44, 6], [-9, 44, 6]], x - 4, x + 4, { holes: [[[-6, 10, 2], [6, 10, 2], [5, 26, 3], [-5, 26, 3]]], bevel: 1 });
      if (isFront) {
        for (const z of [-8, 8]) k.box(x - 4, x + 4, 40, 56, z - 1.5, z + 1.5, 'body', 1);
        k.post(x, 0, 1.2, 42, 53, 'steel');
      } else {
        k.pipe(x - 4, x + 4, 9, 3, { y: 51 });
        k.pin(x, 34, 4.5, 9, 15);
      }
    }
  },
};

function bipod(k, open) {
  foot(k, -20, 22);
  k.box(-16, 20, -24, -6, -15, 15, 'body', 4);
  for (const s of [-1, 1]) {
    const m = new THREE.Matrix4().makeTranslation(2, -18, s * 17);
    if (open) m.multiply(new THREE.Matrix4().makeRotationX(-s * 0.36)).multiply(new THREE.Matrix4().makeRotationZ(0.08));
    else m.multiply(new THREE.Matrix4().makeRotationZ(-PI / 2 + 0.02));
    k.moved(m, (q) => {
      q.post(0, 0, 8, -40, 8);
      q.box(-8, 8, -84, -30, -6.5, 6.5, 'body', 2.5);
      q.post(0, 0, 4.4, -132, -80, 'steel');
      q.post(0, 0, 6.4, -92, -84, 'steel');
      q.post(0, 0, 9.5, -144, -130, 'rubber', 7);
    });
  }
}

export const bipods = {
  folded: (k) => bipod(k, false),
  open: (k) => bipod(k, true),
};

export { rotZ };
