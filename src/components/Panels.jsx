import { useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { CATEGORIES, CATEGORY, findPart } from '../data/catalog';
import { slideRange } from '../lib/build';
import { updateFit } from '../three/assemble';
import { IconButton, Swatches, Thumb } from './ui';

export function Rail({ t, lang, build, active, onOpen }) {
  return (
    <nav className="rail" aria-label={t('categories')}>
      {CATEGORIES.map((c) => {
        const s = build[c.id];
        const empty = s.id === 'none';
        return (
          <button key={c.id} type="button" aria-pressed={active === c.id} className={empty ? 'empty' : ''} onClick={() => onOpen(active === c.id ? null : c.id)}>
            <Thumb cat={c.id} id={empty ? c.parts[1].id : s.id} color={s.color} />
            {c[lang]}
          </button>
        );
      })}
    </nav>
  );
}

export function PartPanel({ t, lang, cat, build, onPart, onColor, onPaintAll, onClose }) {
  const [q, setQ] = useState('');
  const def = CATEGORY[cat];
  const pick = build[cat];
  const part = findPart(cat, pick.id);
  const list = def.parts.filter((x) => `${x.th} ${x.en}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <aside className="panel" aria-label={def[lang]}>
      <header>
        <h2>{def[lang]}</h2>
        <IconButton icon={X} label={t('close')} onClick={onClose} />
        {def.parts.length > 5 && (
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${t('searchIn')} ${def[lang]}`} aria-label={`${t('searchIn')} ${def[lang]}`} />
        )}
      </header>
      <div className="cards">
        {list.map((x) => (
          <button key={x.id} type="button" className="card" aria-pressed={x.id === pick.id} onClick={() => onPart(cat, x.id)}>
            {x.id === 'none' ? <span className="thumb nothing"><X size={26} /></span> : <Thumb cat={cat} id={x.id} color={pick.color} />}
            <span>{x[lang]}</span>
            {x.id === pick.id && <i><Check size={14} strokeWidth={3} /></i>}
          </button>
        ))}
        {!list.length && <p className="note">{t('noneFound')}</p>}
      </div>
      {pick.id !== 'none' && (
        <footer>
          {part.fixedColor ? <p className="note">{t('fixedColor')}</p> : (
            <>
              <Swatches lang={lang} label={t('color')} value={pick.color} onPick={(c) => onColor(cat, c)} />
              <button type="button" onClick={() => onPaintAll(pick.color)}>{t('paintAll')}</button>
            </>
          )}
        </footer>
      )}
    </aside>
  );
}

export function PositionPanel({ t, lang, build, cat, movable, onCat, onShift, onShiftEnd, onSide, onClose }) {
  const def = CATEGORY[cat];
  const range = cat && slideRange(build, cat);
  const dx = cat ? build[cat].dx || 0 : 0;
  const shift = (v) => onShift(cat, v);
  return (
    <section className="position" aria-label={t('position')}>
      <header>
        <h2>{t('position')}</h2>
        <IconButton icon={X} label={t('close')} onClick={onClose} />
      </header>
      {!cat ? <p className="note">{t('noMovable')}</p> : (
        <>
          <label>
            {t('part')}
            <select value={cat} onChange={(e) => onCat(e.target.value)}>
              {movable.map((c) => <option key={c} value={c}>{CATEGORY[c][lang]}</option>)}
            </select>
          </label>
          {def.sides && (
            <div className="seg" role="group" aria-label={t('side')}>
              {def.sides.map((s) => (
                <button key={s} type="button" aria-pressed={(build[cat].side || def.sides[0]) === s} onClick={() => onSide(cat, s)}>{t(s)}</button>
              ))}
            </div>
          )}
          <label htmlFor="shift">{t('foreAft')} <output>{dx > 0 ? '+' : ''}{dx} mm</output></label>
          <div className="slide">
            <IconButton icon={Minus} label="-5 mm" onClick={() => shift(dx - 5)} />
            <input id="shift" type="range" min={range[0]} max={range[1]} value={dx} onChange={(e) => shift(+e.target.value)} onPointerUp={onShiftEnd} onKeyUp={onShiftEnd} />
            <IconButton icon={Plus} label="+5 mm" onClick={() => shift(dx + 5)} />
          </div>
          <button type="button" disabled={!dx} onClick={() => shift(0)}>{t('center')}</button>
          <p className="note">{t('dragNote')}</p>
        </>
      )}
    </section>
  );
}

/** Development only: line up each .glb in the build, then paste the result into catalog.js. */
export function FitPanel({ build }) {
  const parts = CATEGORIES.map((c) => findPart(c.id, build[c.id].id)).filter((x) => x.model);
  if (!parts.length) return null;
  return <div className="fits">{parts.map((part) => <FitOne key={part.model} part={part} />)}</div>;
}

function FitOne({ part }) {
  const [, redraw] = useState(0);
  const { position, rotation, scale } = part.fit;
  const set = (key, i, v) => {
    const value = key === 'scale' ? v : part.fit[key].map((old, j) => (j === i ? v : old));
    updateFit(part, { [key]: value });
    redraw((n) => n + 1);
  };
  return (
    <details className="fit">
      <summary>DEV · {part.en}</summary>
      {[['position', position, 1], ['rotation', rotation, 5]].map(([key, list, inc]) => (
        <fieldset key={key}>
          <legend>{key}</legend>
          {list.map((v, i) => <input key={i} type="number" step={inc} value={v} aria-label={`${key} ${'xyz'[i]}`} onChange={(e) => set(key, i, +e.target.value)} />)}
        </fieldset>
      ))}
      <fieldset>
        <legend>scale</legend>
        <input type="number" step="0.01" value={scale} aria-label="scale" onChange={(e) => set('scale', 0, +e.target.value || 0.01)} />
      </fieldset>
      <code>fit: {JSON.stringify(part.fit)}</code>
    </details>
  );
}
