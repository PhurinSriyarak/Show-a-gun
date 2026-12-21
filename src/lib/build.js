// A build is { [category]: { id, color, dx?, side? } }.
import { CATEGORIES, CATEGORY, COLORS, DEFAULT_BUILD, findPart } from '../data/catalog';

const PREFIX = 'SG1';
export const MAX_SHIFT = 400;
// Codes list the categories in the order they were added, so older codes keep
// working whatever order the menu shows them in. New categories go on the end.
const CODE_ORDER = ['upper', 'lower', 'handguard', 'barrel', 'trigger', 'stock', 'grip', 'foregrip', 'optic', 'light', 'laser', 'magazine', 'muzzle', 'sights', 'bipod', 'handstop', 'cover', 'sling', 'adapter'].map((id) => CATEGORY[id]);

/** Slide limits (mm) for a part that sits on the handguard or top rail. */
export function slideRange(build, cat) {
  const def = CATEGORY[cat];
  if (!def.mount || def.mount === 'pair') return null;
  const base = baseX(build, cat);
  const len = findPart('handguard', build.handguard.id).len;
  return cat === 'optic' ? [Math.round(-len + 70 - base), Math.round(160 - base)] : [Math.round(-len + 20 - base), Math.round(-24 - base)];
}

export function baseX(build, cat) {
  const def = CATEGORY[cat];
  return def.at({ len: findPart('handguard', build.handguard.id).len }, findPart(cat, build[cat].id));
}

const sameCal = (a, b) => (a.cal || 0) === (b.cal || 0);
/** The barrel sticks out past a handguard, or ends inside the wide front of a suppressor shroud. */
const reaches = (hg, barrel) => (hg.base ? barrel.len >= hg.base && barrel.len <= hg.len - 40 : barrel.len >= hg.len + 10);
const family = (part) => part.id.replace(/\d+$/, '');

/** Keep a build physically sensible; reports the part it had to change. */
export function settle(build, changed) {
  const next = { ...build };
  let note = null;
  const hg = findPart('handguard', next.handguard.id);
  const barrel = findPart('barrel', next.barrel.id);
  if (!reaches(hg, barrel)) {
    const fix = changed === 'barrel' ? 'handguard' : 'barrel';
    const list = CATEGORY[fix].parts;
    // the longest handguard that fits, of the same family if one does, else the same kind
    const longest = [...list].sort((a, b) => b.len - a.len);
    const fit =
      fix === 'barrel'
        ? list.find((b) => reaches(hg, b))
        : [(h) => family(h) === family(hg), (h) => !h.base === !hg.base, () => true]
            .map((like) => longest.find((h) => like(h) && reaches(h, barrel)))
            .find(Boolean);
    next[fix] = { ...next[fix], id: fit.id };
    note = { cat: fix, part: fit };
  }
  // rail stocks clamp to the rail adapter; the others slide on the buffer tube
  const stock = findPart('stock', next.stock.id);
  const onRail = next.adapter.id === 'rail';
  if (!!stock.rail !== onRail) {
    const [fix, fit] = changed === 'adapter'
      ? ['stock', CATEGORY.stock.parts.find((x) => !!x.rail === onRail)]
      : ['adapter', findPart('adapter', stock.rail ? 'rail' : 'none')];
    next[fix] = { ...next[fix], id: fit.id };
    note = { cat: fix, part: fit };
  }
  // the loop plate takes the place of the end plate, which the adapter does not have
  if (next.adapter.id === 'rail' && next.sling.id === 'loop') {
    const fit = findPart('sling', 'qd');
    next.sling = { ...next.sling, id: fit.id };
    note = { cat: 'sling', part: fit };
  }
  const lower = findPart('lower', next.lower.id);
  const magazine = findPart('magazine', next.magazine.id);
  if (!sameCal(lower, magazine)) {
    // the part just picked wins, the other one follows
    const [fix, keep] = changed === 'magazine' ? ['lower', magazine] : ['magazine', lower];
    const fit = CATEGORY[fix].parts.find((x) => sameCal(x, keep));
    next[fix] = { ...next[fix], id: fit.id };
    note = { cat: fix, part: fit };
  }
  for (const c of CATEGORIES) {
    const range = slideRange(next, c.id);
    const dx = next[c.id].dx;
    if (dx && range) next[c.id] = { ...next[c.id], dx: Math.min(range[1], Math.max(range[0], dx)) };
  }
  return { build: next, note };
}

const b36 = (n, w) => n.toString(36).toUpperCase().padStart(w, '0');

export function encode(build) {
  let main = '';
  let extra = '';
  CODE_ORDER.forEach((c, i) => {
    const s = build[c.id];
    main += b36(findPart(c.id, s.id).n, 1) + b36(COLORS.findIndex((x) => x.id === s.color), 1);
    const side = c.sides ? Math.max(0, c.sides.indexOf(s.side)) : 0;
    if (s.dx || side) extra += b36(i, 1) + side + b36((s.dx || 0) + MAX_SHIFT, 2);
  });
  // categories added later stay out of the code while empty, so older builds keep their codes
  while (main.length > 36 && main.endsWith('00')) main = main.slice(0, -2);
  return [PREFIX, main, extra].filter(Boolean).join('-');
}

/** Build from a code (or a link holding one); null when it is not valid. */
export function decode(text) {
  const m = /SG1-((?:[0-9A-Z]{2})+)(?:-((?:[0-9A-Z]{4})+))?(?![0-9A-Z])/.exec(String(text).toUpperCase());
  // the first version had 16 categories; codes from then leave the newer ones empty
  if (!m || m[1].length < 32 || m[1].length > CODE_ORDER.length * 2) return null;
  const main = m[1].padEnd(CODE_ORDER.length * 2, '0');
  const build = {};
  for (const [i, c] of CODE_ORDER.entries()) {
    const part = c.parts.find((x) => x.n === parseInt(main[i * 2], 36));
    const color = COLORS[parseInt(main[i * 2 + 1], 36)];
    if (!part || !color) return null;
    build[c.id] = { id: part.id, color: color.id };
  }
  for (const chunk of m[2]?.match(/.{4}/g) || []) {
    const c = CODE_ORDER[parseInt(chunk[0], 36)];
    if (!c) return null;
    const dx = parseInt(chunk.slice(2), 36) - MAX_SHIFT;
    if (dx && c.mount) build[c.id].dx = dx;
    if (c.sides?.[+chunk[1]]) build[c.id].side = c.sides[+chunk[1]];
  }
  return settle(build).build;
}

const any = (list) => list[Math.floor(Math.random() * list.length)];

export function randomBuild() {
  const main = any(COLORS).id;
  const accent = any(COLORS).id;
  const build = {};
  for (const c of CATEGORIES) {
    const bare = c.parts[0].id === 'none' && Math.random() < (c.id === 'optic' ? 0.08 : 0.5);
    const part = bare ? c.parts[0] : any(c.parts.filter((x) => x.id !== 'none' && (c.id !== 'magazine' || sameCal(x, findPart('lower', build.lower.id)))));
    build[c.id] = { id: part.id, color: ['stock', 'grip', 'foregrip', 'magazine', 'handstop', 'cover'].includes(c.id) ? accent : main };
  }
  if (['barrel', 'trigger', 'muzzle', 'optic'].some((c) => build[c].color === 'white')) {
    for (const c of ['barrel', 'trigger', 'muzzle', 'optic']) build[c].color = 'black';
  }
  // things that would fight for the same stretch of rail
  if (build.bipod.id !== 'none') build.handstop.id = 'none';
  if (build.foregrip.id !== 'none' && findPart('handguard', build.handguard.id).len < 260) build.handstop.id = 'none';
  if (build.handstop.id === 'long' && (build.foregrip.id !== 'none' || build.bipod.id !== 'none')) build.handstop.id = 'stop';
  if (build.light.id !== 'none' && build.cover.id !== 'none') build.cover.id = 'none';
  if (build.sights.id !== 'folded' && build.sights.id !== 'none' && build.optic.id !== 'none') build.sights.id = 'folded';
  return settle(build).build;
}

export const usedParts = (build) => CATEGORIES.filter((c) => build[c.id].id !== 'none');
export { DEFAULT_BUILD };
