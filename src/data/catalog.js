// Every gun and every part you can pick lives here.
//
// n      number used inside build codes. Never reuse or change it once published.
// build  shape from src/three/
// model  OR a .glb in /public, with `fit` telling where it sits
//        (position in mm, rotation in degrees, scale). See README.
// credit key in credits.js when someone else made the model
// cal    9 for 9mm lowers and magazines; parts only pair with the same cal
// len    handguards and barrels: how far they reach in front of the receiver (mm)
// rail   stocks: clamps to a 1913 rail, so it needs the rail adapter
//        handguards: how far the top rail reaches, if not all the way
import * as S from '../three/shapes';
import { lowers, triggers } from '../three/lowers';
import { uppers } from '../three/uppers';
import { magazines } from '../three/magazines';
import { adapters, stocks } from '../three/stocks';
import { handguards, shroudReach } from '../three/handguards';
import * as B from '../three/bullpup';

export const COLORS = [
  { id: 'black', hex: '#2b2f32', th: 'ดำ', en: 'Black' },
  { id: 'gray', hex: '#6a6f73', th: 'เทา', en: 'Gray' },
  { id: 'fde', hex: '#a58660', th: 'ทราย FDE', en: 'FDE' },
  { id: 'od', hex: '#555e43', th: 'เขียว OD', en: 'OD green' },
  { id: 'blue', hex: '#2c62c9', th: 'น้ำเงินซ้อม', en: 'Training blue' },
  { id: 'white', hex: '#d8d9d6', th: 'ขาว', en: 'White' },
  { id: 'bronze', hex: '#5e4a42', th: 'บรอนซ์น้ำตาล', en: 'Bronze' },
];

const none = { n: 0, id: 'none', th: 'ไม่ใส่', en: 'None' };
const p = (n, id, th, en, build, more) => ({ n, id, th, en, build, ...more });

const M4 = [
  {
    // shown from the right, where the ejection port and forward assist are
    id: 'upper', th: 'โครงบน', en: 'Upper', finish: 'alu', explode: [40, 52], thumbFrom: 'right',
    parts: [
      p(1, 'flat', 'โครงบนแฟลตท็อป', 'Flat-top upper', uppers.flat),
      p(2, 'slick', 'โครงบนเรียบ', 'Slick-side upper', uppers.slick),
      p(3, 'ribbed', 'โครงบนเซาะร่อง', 'Ribbed upper', uppers.ribbed),
    ],
  },
  {
    id: 'lower', th: 'โครงล่าง', en: 'Lower', finish: 'alu', explode: [40, -42],
    parts: [
      p(1, 'forged', 'โครงล่างมาตรฐาน', 'Forged lower', lowers.forged),
      p(2, 'billet', 'โครงล่างเซาะร่อง', 'Billet lower', lowers.billet),
      p(3, 'skeleton', 'โครงล่างเจาะเบา', 'Skeleton lower', lowers.skeleton),
      p(4, 'pistol', 'โครงล่าง 9mm', '9mm lower', lowers.pistol, { cal: 9 }),
    ],
  },
  {
    id: 'handguard', th: 'ประกับหน้า', en: 'Handguard', finish: 'alu', explode: [-70, 70],
    parts: [
      p(1, 'slot10', 'ประกับเจาะช่อง 10"', 'Slotted rail 10"', handguards.slot10, { len: 250, side: 22, bottom: -22 }),
      p(2, 'slot13', 'ประกับเจาะช่อง 13"', 'Slotted rail 13"', handguards.slot13, { len: 330, side: 22, bottom: -22 }),
      p(3, 'blade12', 'ประกับช่องเฉียง 12"', 'Angled-cut rail 12"', handguards.blade12, { len: 300, side: 22, bottom: -22 }),
      p(4, 'quad9', 'ประกับราง 4 ด้าน 9"', 'Quad rail 9"', handguards.quad9, { len: 230, side: 27, bottom: -27 }),
      p(5, 'classic', 'ประกับกลมคลาสสิก', 'Classic round', handguards.classic, { len: 196, side: 25, bottom: -25, finish: 'poly' }),
      p(6, 'hex11', 'ประกับรังผึ้ง 11"', 'Honeycomb rail 11"', handguards.hex11, { len: 280, side: 22, bottom: -22 }),
      p(7, 'truss95', 'ประกับโครงถัก 9.5"', 'Truss rail 9.5"', handguards.truss95, { len: 241, side: 22, bottom: -22 }),
      p(8, 'truss137', 'ประกับโครงถัก 13.7"', 'Truss rail 13.7"', handguards.truss137, { len: 348, side: 22, bottom: -22 }),
      p(9, 'truss15', 'ประกับโครงถัก 15"', 'Truss rail 15"', handguards.truss15, { len: 381, side: 22, bottom: -22 }),
      p(10, 'truss17', 'ประกับโครงถัก 17"', 'Truss rail 17"', handguards.truss17, { len: 432, side: 22, bottom: -22 }),
      // base: length over the barrel; the rest covers a suppressor, so the barrel ends inside
      p(11, 'sd12', 'ประกับครอบเก็บเสียง 12.75"', 'Suppressor shroud rail 12.75"', handguards.sd12, { len: 324, base: 222, side: 22, bottom: -22, wide: shroudReach(222) }),
      p(12, 'sd15', 'ประกับครอบเก็บเสียง 15.5"', 'Suppressor shroud rail 15.5"', handguards.sd15, { len: 394, base: 292, side: 22, bottom: -22, wide: shroudReach(292) }),
      p(13, 'sd16', 'ประกับครอบเก็บเสียง 16.5"', 'Suppressor shroud rail 16.5"', handguards.sd16, { len: 419, base: 328, side: 22, bottom: -22, wide: shroudReach(328) }),
    ],
  },
  {
    id: 'barrel', th: 'ลำกล้อง', en: 'Barrel', finish: 'steel', explode: [-120, 0],
    parts: [
      p(1, 'b10', 'ลำกล้อง 10.5"', '10.5" barrel', S.barrels.b10, { len: 267 }),
      p(2, 'b12', 'ลำกล้อง 12.5"', '12.5" barrel', S.barrels.b12, { len: 318 }),
      p(3, 'b14', 'ลำกล้อง 14.5"', '14.5" barrel', S.barrels.b14, { len: 368 }),
      p(4, 'b16', 'ลำกล้องเซาะร่อง 16"', '16" fluted barrel', S.barrels.b16, { len: 406 }),
      p(5, 'b18', 'ลำกล้องเซาะร่อง 18"', '18" fluted barrel', S.barrels.b18, { len: 457 }),
    ],
  },
  {
    id: 'trigger', th: 'ไกปืน', en: 'Trigger', finish: 'steel', explode: [30, -110],
    parts: [
      p(1, 'curved', 'ไกโค้ง', 'Curved trigger', triggers.curved),
      p(2, 'straight', 'ไกตรง', 'Flat trigger', triggers.straight),
      p(3, 'skeleton', 'ไกเจาะเบา', 'Skeleton trigger', triggers.skeleton),
    ],
  },
  {
    id: 'stock', th: 'พานท้าย', en: 'Stock', finish: 'poly', explode: [140, -4],
    parts: [
      p(1, 'carbine', 'พานท้ายปรับระดับ', 'Adjustable carbine stock', stocks.carbine),
      p(2, 'frame', 'พานท้ายโครงโปร่ง', 'Open-frame stock', stocks.frame),
      p(3, 'fixed', 'พานท้ายตายตัว', 'Fixed rifle stock', stocks.fixed),
      p(4, 'pdw', 'พานท้าย PDW สั้น', 'Compact PDW stock', stocks.pdw),
      p(5, 'le', 'พานท้ายทรง M4', 'M4-style stock', stocks.le),
      p(6, 'sniper', 'พานท้ายสไนเปอร์', 'Precision stock', stocks.sniper),
      p(7, 'riser', 'พานท้ายมีรองแก้ม', 'Stock with cheek rest', stocks.riser),
      p(8, 'comb', 'พานท้ายสไนเปอร์โครงโปร่ง', 'Open-frame precision stock', stocks.comb),
      p(9, 'bagrest', 'พานท้ายโครงใหญ่ฐานราบ', 'Flat-foot frame stock', stocks.bagrest),
      p(10, 'marksman', 'พานท้ายสไนเปอร์ปรับละเอียด', 'Dial-adjust precision stock', stocks.marksman),
      p(11, 'flatrod', 'พานท้าย PDW ก้านแบน', 'Flat-rod PDW stock', stocks.flatrod),
      p(12, 'dualfold', 'พานท้ายพับได้สองทาง', 'Two-way folding stock', stocks.dualfold, { rail: true }),
      p(13, 'skelfold', 'พานท้ายพับโครงกระดูก', 'Skeleton folding stock', stocks.skelfold, { rail: true }),
      p(14, 'telefold', 'พานท้ายพับยืดหดได้', 'Telescoping folding stock', stocks.telefold, { rail: true }),
      p(15, 'visor', 'พานท้ายพับทรงต่ำ (ใส่หน้ากาก)', 'Low folding stock for masks', stocks.visor, { rail: true }),
    ],
  },
  {
    id: 'adapter', th: 'ฐานพานท้าย', en: 'Stock mount', finish: 'alu', explode: [70, -62],
    parts: [
      { n: 0, id: 'none', th: 'ไม่ใส่ (ท่อพานท้ายปกติ)', en: 'None (standard tube)' },
      p(1, 'rail', 'อะแดปเตอร์ราง Picatinny', 'Picatinny stock adapter', adapters.rail),
    ],
  },
  {
    id: 'grip', th: 'กริปมือ', en: 'Grip', finish: 'poly', explode: [100, -90],
    parts: [
      p(1, 'ergo', 'กริปเออร์โก', 'Ergo grip', S.grips.ergo),
      p(2, 'standard', 'กริปมาตรฐาน', 'Standard grip', S.grips.standard),
      p(3, 'skeleton', 'กริปโครงเปลือย', 'Skeleton grip', S.grips.skeleton),
      p(4, 'gwh15', 'กริป GWH-15', 'GWH-15 grip', null, {
        credit: 'gwh15',
        model: 'models/parts/grip/GWH-15_Rifle_Grip.glb',
        fit: { position: [216, -152.7, 15.4], rotation: [90, 0, 180], scale: 1 },
      }),
      p(5, 'slotted', 'กริปอะลูมิเนียมเซาะร่อง', 'Slotted metal grip', S.grips.slotted, { finish: 'alu' }),
      p(6, 'stippled', 'กริปผิวหยาบเต็มชิ้น', 'Full-texture grip', S.grips.stippled),
      p(7, 'straight', 'กริปทรงตรง', 'Straight grip', S.grips.straight),
      p(8, 'tail', 'กริปมีหางท้าย', 'Beavertail grip', S.grips.tail),
      p(9, 'match', 'กริปสไนเปอร์มีแหวนรองมือ', 'Sniper grip with palm rest', S.grips.match),
    ],
  },
  {
    id: 'foregrip', th: 'กริปหน้า', en: 'Foregrip', finish: 'poly', explode: [-50, -70], mount: 'bottom', at: (c) => -c.len * 0.42,
    parts: [
      none,
      // the file holds two versions (`node` picks the one without side plates) and is in metres
      p(1, 'angled', 'กริปหน้าทรงเฉียง', 'Angled foregrip', S.railSection, {
        credit: 'afg',
        model: 'models/parts/foregrip/low-poly_magpul_afg.glb',
        node: 'normal_0',
        slots: { metal_bright: 'steel', metal_dark: 'dark' },
        fit: { position: [0, -4, 0], rotation: [0, 90, 0], scale: 1000 },
      }),
      p(2, 'vertical', 'กริปหน้าแนวตั้ง', 'Vertical foregrip', S.foregrips.vertical),
      p(3, 'stubby', 'กริปหน้าสั้น', 'Stubby foregrip', S.foregrips.stubby),
      p(4, 'boxy', 'กริปหน้าทรงเหลี่ยม', 'Square foregrip', S.foregrips.boxy),
      p(5, 'ribbed', 'กริปหน้าลายบั้ง', 'Ribbed foregrip', S.foregrips.ribbed),
      p(6, 'long', 'กริปหน้าทรงเฉียงยาว', 'Long angled foregrip', S.foregrips.angled),
    ],
  },
  {
    id: 'optic', th: 'ศูนย์เล็ง', en: 'Optic', finish: 'alu', explode: [40, 120], mount: 'top', at: (c, part) => (part.at ?? 95) + c.back,
    parts: [
      none,
      p(1, 'dot', 'เรดดอททรงหลอด', 'Tube red dot', S.optics.dot),
      p(2, 'reflex', 'เรดดอทจอเปิด', 'Open reflex sight', S.optics.reflex),
      p(3, 'holo', 'โฮโลกราฟิก', 'Holographic sight', S.optics.holo),
      p(4, 'holomag', 'โฮโลกราฟิก + แว่นขยาย', 'Holographic + magnifier', S.optics.holomag, { at: 82 }),
      p(5, 'prism', 'สโคปปริซึม', 'Prism scope', S.optics.prism),
      p(6, 'scope', 'สโคปซูม', 'Variable scope', S.optics.scope, { at: 84 }),
      p(7, 'micro', 'เรดดอทเล็กบนฐานยก', 'Micro red dot on riser', S.optics.micro),
      p(8, 'lpvo', 'สโคป LPVO 1.2-6x', 'LPVO scope 1.2-6x', S.optics.lpvo, { at: 92 }),
    ],
  },
  {
    id: 'light', th: 'ไฟฉาย', en: 'Light', finish: 'alu', explode: [-160, 128], mount: 'side', sides: ['left', 'right'], at: (c) => -c.len + 52,
    parts: [
      none,
      p(1, 'tube', 'ไฟฉายทรงยาว', 'Tube light', S.lights.tube),
      p(2, 'compact', 'ไฟฉายสั้น', 'Compact light', S.lights.compact),
      p(3, 'dual', 'ไฟฉายพร้อมเลเซอร์', 'Light with laser', S.lights.dual, { finish: 'poly' }),
    ],
  },
  {
    id: 'laser', th: 'เลเซอร์', en: 'Laser', finish: 'poly', explode: [-80, 132], mount: 'side', sides: ['top', 'left', 'right'], at: (c) => -c.len + 98,
    parts: [
      none,
      p(1, 'box', 'กล่องเลเซอร์', 'Laser box', S.lasers.box),
      p(2, 'slim', 'เลเซอร์บาง', 'Slim laser', S.lasers.slim),
    ],
  },
  {
    id: 'magazine', th: 'แม็กกาซีน', en: 'Magazine', finish: 'poly', explode: [-10, -120],
    parts: [
      p(1, 'poly30', 'แม็กโพลิเมอร์ยาว', 'Long polymer magazine', magazines.poly30),
      p(2, 'poly20', 'แม็กโพลิเมอร์สั้น', 'Short polymer magazine', magazines.poly20),
      p(3, 'steel30', 'แม็กเหล็กยาว', 'Long metal magazine', magazines.steel30, { finish: 'alu' }),
      p(10, 'steel20', 'แม็กเหล็กสั้น', 'Short metal magazine', magazines.steel20, { finish: 'alu' }),
      p(4, 'drum', 'แม็กดรัม', 'Drum magazine', magazines.drum),
      p(5, 'clear30', 'แม็กใสเห็นลูก', 'Clear magazine', magazines.clear30),
      p(6, 'discdrum', 'แม็กดรัมหน้าจาน', 'Disc-face drum', magazines.discdrum),
      p(7, 'slimdrum', 'แม็กดรัมบาง', 'Slim drum', magazines.slimdrum),
      p(8, 'nine', 'แม็ก 9mm ยาว', '9mm stick magazine', magazines.nine, { cal: 9 }),
      p(9, 'ninedrum', 'แม็กดรัม 9mm', '9mm drum', magazines.ninedrum, { cal: 9 }),
    ],
  },
  {
    id: 'muzzle', th: 'ปลายกระบอก', en: 'Muzzle', finish: 'steel', explode: [-190, -36],
    parts: [
      p(1, 'birdcage', 'ปลอกลดแสง', 'Birdcage', S.muzzles.birdcage),
      p(2, 'brake', 'คอมป์สามช่อง', 'Three-port brake', S.muzzles.brake),
      p(3, 'can', 'ท่อเก็บเสียงยาว', 'Long suppressor', S.muzzles.can),
      p(4, 'short', 'ท่อเก็บเสียงแปดเหลี่ยม', 'Octagonal suppressor', S.muzzles.short),
      p(5, 'tip', 'ปลายส้มแอร์ซอฟต์', 'Airsoft orange tip', S.muzzles.tip, { fixedColor: true }),
      p(6, 'linear', 'คอมป์ทรงกระบอก', 'Linear compensator', S.muzzles.linear),
      p(7, 'dimple', 'ท่อเก็บเสียงลายหลุม', 'Dimpled suppressor', S.muzzles.dimple),
      p(8, 'prong', 'ปลอกลดแสงสามแฉก', 'Three-prong flash hider', S.muzzles.prong),
      p(9, 'tracer', 'เทรเซอร์', 'Tracer unit', S.muzzles.tracer),
    ],
  },
  {
    id: 'sights', th: 'ศูนย์เหล็ก', en: 'Iron sights', finish: 'poly', explode: [40, 235], mount: 'pair',
    parts: [
      none,
      p(1, 'folded', 'ศูนย์พับ (พับเก็บ)', 'Flip-up sights, folded', S.sights.folded, { fits: (c) => c.front }),
      p(2, 'raised', 'ศูนย์พับ (ตั้งขึ้น)', 'Flip-up sights, raised', S.sights.raised, { fits: (c) => c.front }),
      p(3, 'fixed', 'ศูนย์เหล็กตายตัว', 'Fixed sights', S.sights.fixed, { fits: (c) => c.front }),
    ],
  },
  {
    id: 'bipod', th: 'ขาทราย', en: 'Bipod', finish: 'alu', explode: [-165, -70], mount: 'bottom', at: (c) => -c.len + 26,
    parts: [
      none,
      p(1, 'folded', 'ขาทราย (พับ)', 'Bipod, folded', S.bipods.folded),
      p(2, 'open', 'ขาทราย (กาง)', 'Bipod, open', S.bipods.open),
    ],
  },
  {
    id: 'handstop', th: 'แฮนด์สต็อป', en: 'Hand stop', finish: 'poly', explode: [-130, -135], mount: 'bottom', at: (c) => -c.len * 0.74,
    parts: [
      none,
      p(1, 'stop', 'แฮนด์สต็อป', 'Hand stop', S.handstops.stop),
      p(2, 'hook', 'แฮนด์สต็อปทรงตะขอ', 'Hooked hand stop', S.handstops.hook),
      p(3, 'long', 'แฮนด์สต็อปยาว', 'Extended hand stop', S.handstops.long),
    ],
  },
  {
    id: 'cover', th: 'ประกับราง', en: 'Rail covers', finish: 'poly', explode: [-70, 190],
    parts: [
      none,
      p(1, 'ladder', 'ประกับรางยางขั้นบันได', 'Ladder covers', S.covers.ladder, { fits: (c) => c.hg.id }),
      p(2, 'panel', 'แผ่นประกับกันลื่น', 'Textured panels', S.covers.panel, { fits: (c) => c.hg.id }),
      p(3, 'mini', 'รางเสริมสั้น', 'Short rail sections', S.covers.mini, { fits: (c) => c.hg.id, finish: 'alu' }),
    ],
  },
  {
    id: 'sling', th: 'หูสลิง', en: 'Sling mount', finish: 'steel', explode: [96, 60],
    parts: [
      none,
      p(1, 'qd', 'หูกวินท้ายโครง', 'Rear QD swivel', S.slings.qd, { fixedColor: true, fits: (c) => c.mount || 'none' }),
      p(2, 'loop', 'หูสลิงสองข้าง', 'Two-sided loop plate', S.slings.loop, { fixedColor: true }),
      p(3, 'front', 'หูกวินประกับหน้า', 'Handguard QD swivel', S.slings.front, { fixedColor: true, fits: (c) => c.hg.id }),
    ],
  },
];

/* ---------- bullpup sniper ---------- */

// Its handguards and barrels are drawn from their length in mm, so a new length is one more
// line. `rail` is how far the top rail reaches; handguard slots are 40 mm apart.
const guard = (n, id, th, en, len, rail = len) => p(n, id, th, en, (k) => B.handguard(k, len, rail), { len, rail });
const tube = (n, id, th, en, len) => p(n, id, th, en, (k) => B.barrel(k, len), { len });

const BULLPUP = [
  {
    // shown from the right, where the bolt sits in its opening
    id: 'receiver', th: 'โครงปืน', en: 'Receiver', finish: 'alu', explode: [30, 62], thumbFrom: 'right',
    parts: [p(1, 'rail', 'โครงแปดเหลี่ยมพร้อมราง', 'Octagonal receiver with rail', B.receiver)],
  },
  {
    id: 'chassis', th: 'โครงหุ้มและกริป', en: 'Chassis and grip', finish: 'poly', explode: [30, -40], thumbFrom: 'right',
    parts: [p(1, 'shell', 'โครงหุ้มบูลพัพ', 'Bullpup chassis', B.chassis)],
  },
  {
    id: 'handguard', th: 'ประกับหน้า', en: 'Handguard', finish: 'alu', explode: [-90, 62],
    parts: [
      guard(1, 'short', 'ประกับสั้น 6.5"', 'Short handguard 6.5"', 167, 31),
      guard(2, 'mid', 'ประกับกลาง 9.7"', 'Mid handguard 9.7"', 247),
      guard(3, 'long', 'ประกับยาว 11.3"', 'Long handguard 11.3"', 287),
    ],
  },
  {
    id: 'barrel', th: 'ลำกล้อง', en: 'Barrel', finish: 'steel', explode: [-190, 0],
    parts: [
      // (the rest of the barrel sits inside the receiver)
      tube(1, 'b16', 'ลำกล้อง 16"', '16" barrel', 187),
      tube(2, 'b20', 'ลำกล้องเซาะร่อง 20"', '20" fluted barrel', 289),
      tube(3, 'b22', 'ลำกล้องเซาะร่อง 22"', '22" fluted barrel', 340),
      tube(4, 'b26', 'ลำกล้องเซาะร่อง 26"', '26" fluted barrel', 441),
    ],
  },
  {
    id: 'bolt', th: 'ลูกเลื่อน', en: 'Bolt', finish: 'steel', explode: [90, 168], thumbFrom: 'right',
    parts: [p(1, 'ball', 'ลูกเลื่อนด้ามกลม', 'Bolt with ball handle', B.bolt)],
  },
  {
    id: 'magazine', th: 'แม็กกาซีน', en: 'Magazine', finish: 'alu', explode: [20, -120],
    parts: [p(1, 'box', 'แม็กกล่อง', 'Box magazine', B.magazine)],
  },
  {
    id: 'trigger', th: 'ไกปืน', en: 'Trigger', finish: 'steel', explode: [-10, -120],
    parts: [p(1, 'curved', 'ไกโค้ง', 'Curved trigger', B.trigger)],
  },
  {
    id: 'stock', th: 'แผ่นรองไหล่', en: 'Butt pad', finish: 'poly', explode: [130, -10],
    parts: [p(1, 'pad', 'แผ่นรองไหล่พร้อมแผ่นเสริม', 'Butt pad with spacers', B.butt)],
  },
  M4.find((c) => c.id === 'optic'),
];

/* ---------- guns ---------- */

const pick = (id, color = 'black') => ({ id, color });

/**
 * rail       where the top rail ends, mm behind x = 0
 * back       how much further back sights go than on the M4
 * thumbFrom  'right' when that is its better side
 * moves      what it does in the figure's hands (src/three/action.js); each gets a button, in this order
 * start      the build you begin with
 * How each one is held is in src/three/hold.js, how its codes look in src/lib/build.js.
 */
export const GUNS = [
  {
    id: 'm4', th: 'คาร์บินทรง M4', en: 'M4-style carbine', rail: 186, back: 0, moves: ['fire', 'reload'], categories: M4,
    start: {
      gun: 'm4',
      upper: pick('flat'), lower: pick('forged'), handguard: pick('slot10'), barrel: pick('b10'),
      trigger: pick('curved'), stock: pick('frame', 'od'), grip: pick('ergo', 'od'), foregrip: pick('angled', 'od'),
      optic: pick('holomag'), light: pick('none'), laser: pick('none'), magazine: pick('poly30', 'od'),
      muzzle: pick('can'), sights: pick('none'), bipod: pick('none'), handstop: pick('none'),
      cover: pick('none'), sling: pick('none'), adapter: pick('none'),
    },
  },
  {
    id: 'bullpup', th: 'สไนเปอร์บูลพัพ', en: 'Bullpup sniper', rail: 216, back: 53, thumbFrom: 'right', moves: ['fire', 'cycle', 'reload'], categories: BULLPUP,
    start: {
      gun: 'bullpup',
      receiver: pick('rail'), chassis: pick('shell', 'fde'), handguard: pick('short'), barrel: pick('b16'),
      bolt: pick('ball'), magazine: pick('box'), trigger: pick('curved'), stock: pick('pad'), optic: pick('scope'),
    },
  },
];

const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
const lookup = byId(GUNS.map((g) => ({ ...g, category: byId(g.categories) })));
export const gunOf = (build) => lookup[build.gun];
/** Category of the build's gun; undefined when that gun has no such parts. */
export const categoryOf = (build, cat) => gunOf(build).category[cat];
/** The part a build has in a category. */
export const partOf = (build, cat) => categoryOf(build, cat).parts.find((x) => x.id === build[cat].id);
