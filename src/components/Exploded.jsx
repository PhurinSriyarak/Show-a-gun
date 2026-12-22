import { List, X } from 'lucide-react';
import { useState } from 'react';
import { COLORS, categoryOf, partOf } from '../data/catalog';
import { encode, usedParts } from '../lib/build';
import { IconButton } from './ui';

const GAP = 54;

/** Spread labels down one side without overlaps, staying near their part. */
function column(list, height) {
  const sorted = [...list].sort((a, b) => a.y - b.y);
  const top = 92;
  const bottom = height - 84;
  const gap = Math.min(GAP, (bottom - top) / Math.max(1, sorted.length - 1));
  let y = top - gap;
  const out = sorted.map((l) => ({ ...l, ly: (y = Math.max(l.y, y + gap)) }));
  // centre the stack on its parts so the lines stay short and rarely cross
  const drift = out.reduce((sum, l) => sum + l.ly - l.y, 0) / out.length;
  const lift = Math.min(drift, out[0].ly - top);
  out.forEach((l) => (l.ly -= lift));
  let limit = bottom + gap;
  for (let i = out.length - 1; i >= 0; i--) out[i].ly = limit = Math.min(out[i].ly, limit - gap);
  return out;
}

export default function Exploded({ t, lang, build, labels, size, length, onPick, onClose }) {
  const used = usedParts(build);
  const narrow = size.width <= 720;
  const [list, setList] = useState(false);
  let placed = [];
  if (labels && !narrow) {
    // (for a moment after an undo they can still be those of another gun)
    const byX = labels.filter((l) => build[l.cat]).sort((a, b) => a.x - b.x);
    const half = Math.ceil(byX.length / 2);
    placed = [
      ...column(byX.slice(0, half), size.height).map((l) => ({ ...l, side: 'l', lx: 196 })),
      ...column(byX.slice(half), size.height).map((l) => ({ ...l, side: 'r', lx: size.width - 196 })),
    ];
  }
  return (
    <>
      {placed.length > 0 && (
        <div className="labels">
          <svg width={size.width} height={size.height} aria-hidden="true">
            {placed.map((l) => (
              <g key={l.cat}>
                <polyline points={`${l.lx},${l.ly} ${l.lx + (l.side === 'l' ? 18 : -18)},${l.ly} ${l.x},${l.y}`} />
                <circle cx={l.x} cy={l.y} r="3" />
              </g>
            ))}
          </svg>
          {placed.map((l) => (
            <button key={l.cat} type="button" className={l.side} style={{ top: l.ly }} onClick={() => onPick(l.cat)}>
              <small>{categoryOf(build, l.cat)[lang]}</small>
              {partOf(build, l.cat)[lang]}
            </button>
          ))}
        </div>
      )}
      <div className="explode-bar">
        <b>{used.length} {t('parts')}</b>
        {!narrow && <IconButton icon={List} label={t('list')} aria-pressed={list} onClick={() => setList(!list)} />}
        <IconButton icon={X} label={t('close')} onClick={onClose} />
      </div>
      {(list || narrow) && (
        <section className="parts-list" aria-label={t('list')}>
          <h2>{t('list')}</h2>
          <ul>
            {used.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => onPick(c.id)}>
                  <small>{c[lang]}</small>
                  <span>{partOf(build, c.id)[lang]}</span>
                  <i style={{ '--c': COLORS.find((x) => x.id === build[c.id].color).hex }} />
                </button>
              </li>
            ))}
          </ul>
          <p>{t('length')} <b>{length} mm</b></p>
          <p>{t('code')} <code>{encode(build)}</code></p>
        </section>
      )}
    </>
  );
}
