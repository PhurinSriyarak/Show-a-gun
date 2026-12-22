// A build is { gun, [category]: { id, color, dx?, side? } }.
import { COLORS, categoryOf, gunOf, partOf } from '../data/catalog';

export const MAX_SHIFT = 400;

/**
 * How each gun's codes look. They list its categories in the order they were added, so older
 * codes keep working whatever order the menu shows them in. New categories go on the end.
 *   first   how many there were in the first version
 *   always  how many are written out even when the last ones are empty
 */
const CODES = {
  m4: {
    prefix: 'SG1', first: 16, always: 18,
    order: ['upper', 'lower', 'handguard', 'barrel', 'trigger', 'stock', 'grip', 'foregrip', 'optic', 'light', 'laser', 'magazine', 'muzzle', 'sights', 'bipod', 'handstop', 'cover', 'sling', 'adapter'],
  },
  bullpup: {
    prefix: 'SG2', first: 9, always: 9,
    order: ['receiver', 'chassis', 'handguard', 'barrel', 'bolt', 'magazine', 'trigger', 'stock', 'optic'],
  },
};

/** Slide limits (mm) for a part that sits on the handguard or top rail. */
export function slideRange(build, cat) {
  const def = categoryOf(build, cat);
  if (!def.mount || def.mount === 'pair') return null;
  const base = baseX(build, cat);
  const { len, rail = len } = partOf(build, 'handguard');
  return cat === 'optic' ? [Math.round(-rail + 70 - base), Math.round(gunOf(build).rail - 26 - base)] : [Math.round(-len + 20 - base), Math.round(-24 - base)];
}

export function baseX(build, cat) {
  return categoryOf(build, cat).at({ len: partOf(build, 'handguard').len, back: gunOf(build).back }, partOf(build, cat));
}

const sameCal = (a, b) => (a.cal || 0) === (b.cal || 0);
/** The barrel sticks out past a handguard, or ends inside the wide front of a suppressor shroud. */
const reaches = (hg, barrel) => (hg.base ? barrel.len >= hg.base && barrel.len <= hg.len - 40 : barrel.len >= hg.len + 10);
const family = (part) => part.id.replace(/\d+$/, '');

/** Keep a build physically sensible; reports the part it had to change. */
export function settle(build, changed) {
  const next = { ...build };
  let note = null;
  const swap = (cat, part) => {
    next[cat] = { ...next[cat], id: part.id };
    note = { cat, part };
  };
  const partsOf = (cat) => categoryOf(next, cat).parts;

  const hg = partOf(next, 'handguard');
  const barrel = partOf(next, 'barrel');
  if (!reaches(hg, barrel)) {
    if (changed === 'barrel') {
      // the longest handguard that fits, of the same family if one does, else the same kind
      const longest = [...partsOf('handguard')].sort((a, b) => b.len - a.len);
      swap('handguard', [(h) => family(h) === family(hg), (h) => !h.base === !hg.base, () => true]
        .map((like) => longest.find((h) => like(h) && reaches(h, barrel)))
        .find(Boolean));
    } else swap('barrel', partsOf('barrel').find((b) => reaches(hg, b)));
  }

  if (next.gun === 'm4') {
    // rail stocks clamp to the rail adapter; the others slide on the buffer tube
    const { rail } = partOf(next, 'stock');
    const onRail = next.adapter.id === 'rail';
    if (!!rail !== onRail) {
      if (changed === 'adapter') swap('stock', partsOf('stock').find((x) => !!x.rail === onRail));
      else swap('adapter', partsOf('adapter').find((x) => x.id === (rail ? 'rail' : 'none')));
    }
    // the loop plate takes the place of the end plate, which the adapter does not have
    if (next.adapter.id === 'rail' && next.sling.id === 'loop') swap('sling', partsOf('sling').find((x) => x.id === 'qd'));
    const [lower, magazine] = [partOf(next, 'lower'), partOf(next, 'magazine')];
    if (!sameCal(lower, magazine)) {
      // the part just picked wins, the other one follows
      const [fix, keep] = changed === 'magazine' ? ['lower', magazine] : ['magazine', lower];
      swap(fix, partsOf(fix).find((x) => sameCal(x, keep)));
    }
  }

  for (const c of gunOf(next).categories) {
    const range = slideRange(next, c.id);
    const dx = next[c.id].dx;
    if (dx && range) next[c.id] = { ...next[c.id], dx: Math.min(range[1], Math.max(range[0], dx)) };
  }
  return { build: next, note };
}

const b36 = (n, w) => n.toString(36).toUpperCase().padStart(w, '0');

export function encode(build) {
  const { prefix, order, always } = CODES[build.gun];
  let main = '';
  let extra = '';
  order.forEach((cat, i) => {
    const s = build[cat];
    const { sides } = categoryOf(build, cat);
    main += b36(partOf(build, cat).n, 1) + b36(COLORS.findIndex((x) => x.id === s.color), 1);
    const side = sides ? Math.max(0, sides.indexOf(s.side)) : 0;
    if (s.dx || side) extra += b36(i, 1) + side + b36((s.dx || 0) + MAX_SHIFT, 2);
  });
  // categories added later stay out of the code while empty, so older builds keep their codes
  while (main.length > always * 2 && main.endsWith('00')) main = main.slice(0, -2);
  return [prefix, main, extra].filter(Boolean).join('-');
}

export const looksLikeCode = (text) => /sg\d-/i.test(text);

/** Build from a code (or a link holding one); null when it is not valid. */
export function decode(text) {
  const m = /(SG\d)-((?:[0-9A-Z]{2})+)(?:-((?:[0-9A-Z]{4})+))?(?![0-9A-Z])/.exec(String(text).toUpperCase());
  const gun = m && Object.keys(CODES).find((id) => CODES[id].prefix === m[1]);
  if (!gun) return null;
  const { order, first } = CODES[gun];
  // codes from the first version leave the newer categories empty
  if (m[2].length < first * 2 || m[2].length > order.length * 2) return null;
  const main = m[2].padEnd(order.length * 2, '0');
  const build = { gun };
  for (const [i, cat] of order.entries()) {
    const part = categoryOf(build, cat).parts.find((x) => x.n === parseInt(main[i * 2], 36));
    const color = COLORS[parseInt(main[i * 2 + 1], 36)];
    if (!part || !color) return null;
    build[cat] = { id: part.id, color: color.id };
  }
  for (const chunk of m[3]?.match(/.{4}/g) || []) {
    const cat = order[parseInt(chunk[0], 36)];
    if (!cat) return null;
    const { mount, sides } = categoryOf(build, cat);
    const dx = parseInt(chunk.slice(2), 36) - MAX_SHIFT;
    if (dx && mount) build[cat].dx = dx;
    if (sides?.[+chunk[1]]) build[cat].side = sides[+chunk[1]];
  }
  return settle(build).build;
}

const any = (list) => list[Math.floor(Math.random() * list.length)];
// parts that take the second colour, and parts that look wrong in white
const ACCENT = ['stock', 'grip', 'foregrip', 'magazine', 'handstop', 'cover', 'chassis'];
const METAL = ['barrel', 'trigger', 'muzzle', 'optic', 'bolt'];

/** Random parts and colours for one gun. */
export function randomBuild(gun) {
  const main = any(COLORS).id;
  const accent = any(COLORS).id;
  const build = { gun };
  for (const c of gunOf(build).categories) {
    const bare = c.parts[0].id === 'none' && Math.random() < (c.id === 'optic' ? 0.08 : 0.5);
    const fits = (x) => x.id !== 'none' && (c.id !== 'magazine' || !build.lower || sameCal(x, partOf(build, 'lower')));
    const part = bare ? c.parts[0] : any(c.parts.filter(fits));
    build[c.id] = { id: part.id, color: ACCENT.includes(c.id) ? accent : main };
  }
  if (main === 'white') for (const c of METAL) if (build[c]) build[c].color = 'black';
  if (gun === 'm4') {
    // things that would fight for the same stretch of rail
    if (build.bipod.id !== 'none') build.handstop.id = 'none';
    if (build.foregrip.id !== 'none' && partOf(build, 'handguard').len < 260) build.handstop.id = 'none';
    if (build.handstop.id === 'long' && (build.foregrip.id !== 'none' || build.bipod.id !== 'none')) build.handstop.id = 'stop';
    if (build.light.id !== 'none' && build.cover.id !== 'none') build.cover.id = 'none';
    if (build.sights.id !== 'folded' && build.sights.id !== 'none' && build.optic.id !== 'none') build.sights.id = 'folded';
  }
  return settle(build).build;
}

/** Categories that have something on this build. */
export const usedParts = (build) => gunOf(build).categories.filter((c) => build[c.id].id !== 'none');
