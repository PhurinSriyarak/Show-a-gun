// People whose work is in this site.
//
// Add `credit: '<key>'` to a part in catalog.js and its author appears on the
// credits page by itself. Entries no part points to are listed as "planned".
// `changes` is needed by the Creative Commons licences: say what we altered.

const BY = { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };

const sketchfab = (title, author, user, slug, about) => ({
  title,
  author,
  authorUrl: `https://sketchfab.com/${user}`,
  url: `https://sketchfab.com/3d-models/${slug}`,
  source: 'Sketchfab',
  license: BY,
  about,
  changes: {
    th: 'แยกเป็นชิ้น จัดตำแหน่งใหม่ และเปลี่ยนสีได้',
    en: 'Split into parts, repositioned and made recolourable.',
  },
});

export const CREDITS = {
  gwh15: {
    title: 'GWH-15 Rifle Grip',
    author: null, // not recorded in the file; fill in author, authorUrl, url and license once known
    changes: { th: 'จัดตำแหน่งใหม่และเปลี่ยนสีได้', en: 'Repositioned and made recolourable.' },
  },
  urgi: sketchfab('low-poly URG-I SOCOM', 'D_U', 'DU1701', 'low-poly-urg-i-socom-3533ef82f07742e1a261d5ccced627a7', {
    th: 'ตัวปืน ประกับหน้า สโคป ท่อเก็บเสียง กริปหน้า', en: 'Rifle, handguard, scope, suppressor, foregrip',
  }),
  mk18: sketchfab('Low-Poly Mk18/CQBR parts collection', 'notcplkerry', 'notcplkerry', 'low-poly-mk18cqbr-parts-collection-4a838877f8d44225a6d52c14b1792b68', {
    th: 'ประกับหน้า โครงบน ประกับราง ท่อเก็บเสียง', en: 'Quad rails, uppers, rail covers, suppressor',
  }),
  magazines: sketchfab('Low-Poly AR-15 magazines', 'notcplkerry', 'notcplkerry', 'low-poly-ar-15-magazines-72b06590aa4b4b6ab324dc7e0c11b884', {
    th: 'แม็กกาซีน', en: 'Magazines',
  }),
  collimators: sketchfab('low-poly Collimator Set', 'D_U', 'DU1701', 'low-poly-collimator-set-288373d26dd84db2898920222ac3e430', {
    th: 'เรดดอทและโฮโลกราฟิก', en: 'Red dots and holographic sights',
  }),
  sights: sketchfab('low-poly Iron Sight Set', 'D_U', 'DU1701', 'low-poly-iron-sight-set-dd89d27a54474b2aa3bf1cadc699c556', {
    th: 'ศูนย์เหล็ก', en: 'Iron sights',
  }),
  muzzles: sketchfab('low-poly Muzzle Device Set', 'D_U', 'DU1701', 'low-poly-muzzle-device-set-07f62ec5ca604446848d1a0238b11f1d', {
    th: 'ปลายกระบอก', en: 'Muzzle devices',
  }),
  peq15: sketchfab('low-poly AN/PEQ 15', 'D_U', 'DU1701', 'low-poly-anpeq-15-522f6a04c34946dbb168022187645c1a', {
    th: 'เลเซอร์', en: 'Laser',
  }),
  m600: sketchfab('SureFire M600DF Game Ready Flashlight', 'mbvisuals1', 'mbvisuals1', 'surefire-m600df-game-ready-flashlight-c04c7a9b2f8346bd90c3938b0af8024a', {
    th: 'ไฟฉาย', en: 'Light',
  }),
  afg: {
    ...sketchfab('Low-Poly Magpul AFG', 'notcplkerry', 'notcplkerry', 'low-poly-magpul-afg-a92a52cbb5854f7c8e33507f579073f7', {
      th: 'กริปหน้าทรงเฉียง', en: 'Angled foregrip',
    }),
    changes: {
      th: 'ใช้เฉพาะแบบไม่มีแผ่นข้าง ปรับขนาดและตำแหน่ง ให้เปลี่ยนสีได้ และเพิ่มรางสั้นให้จับ',
      en: 'Used the version without side plates, rescaled, repositioned, made recolourable, and given a short rail to clamp onto.',
    },
  },
  harris: sketchfab('Harris Bipod (Low-Poly)', 'GoldbergR', 'GoldbergR', 'harris-bipod-low-poly-daa7dd1e247e453496974a5d252396f4', {
    th: 'ขาทราย', en: 'Bipod',
  }),
};

/** The figure in the "in hand" view. Fill in author, authorUrl, url and license once known. */
export const FIGURE_CREDIT = {
  title: 'Hatsune Miku (miku.fbx)',
  author: null,
  character: { label: 'Hatsune Miku, © Crypton Future Media, Inc. 2007', url: 'https://piapro.net/intl/en_for_creators.html' },
  about: {
    th: 'สิ่งที่ปรับ: ใส่กระดูกให้จัดท่าได้ ทำแขนเสื้อให้สั้นลง และเก็บพื้นผิวให้เรียบ',
    en: 'Changes: added a skeleton so it can be posed, shortened the sleeves, cleaned up the surfaces.',
  },
};

export const TOOLS = [
  ['React', 'https://react.dev', 'MIT'],
  ['Three.js', 'https://threejs.org', 'MIT'],
  ['React Three Fiber', 'https://github.com/pmndrs/react-three-fiber', 'MIT'],
  ['Drei', 'https://github.com/pmndrs/drei', 'MIT'],
  ['GSAP', 'https://gsap.com', 'Standard License'],
  ['Lucide', 'https://lucide.dev', 'ISC'],
  ['Bai Jamjuree', 'https://fonts.google.com/specimen/Bai+Jamjuree', 'OFL 1.1'],
];
