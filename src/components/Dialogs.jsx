import { useEffect, useState } from 'react';
import { Copy, Download, Search, Trash2 } from 'lucide-react';
import { GUNS, gunOf, partOf } from '../data/catalog';
import { decode, encode, looksLikeCode, usedParts } from '../lib/build';
import { ANGLES, photo } from '../three/studio';
import { storage } from '../lib/store';
import { Dialog, Thumb } from './ui';

// The sandboxed preview page cannot download files or share its address.
const PREVIEW = import.meta.env.VITE_PREVIEW === '1';

export function SearchDialog({ t, lang, build, onClose, onGun, onPart, onBuild }) {
  const [q, setQ] = useState('');
  const text = q.trim().toLowerCase();
  const isCode = looksLikeCode(text);
  const code = isCode ? decode(q) : null;
  const match = (...names) => names.map((x) => `${x.th} ${x.en}`).join(' ').toLowerCase().includes(text);
  // parts of the gun being built, after any gun the words name
  const hits = isCode
    ? []
    : [
        ...GUNS.filter((g) => text && match(g)).map((g) => ({ key: g.id, def: g, name: g, note: t('gun'), on: g.id === build.gun, pick: () => onGun(g.id) })),
        ...gunOf(build).categories.flatMap((c) =>
          c.parts
            .filter((x) => x.id !== 'none' && match(c, x))
            .map((x) => ({ key: `${c.id}/${x.id}`, def: c, part: x, color: build[c.id].color, name: x, note: c[lang], on: build[c.id].id === x.id, pick: () => onPart(c.id, x.id) })),
        ),
      ];
  return (
    <Dialog title={t('search')} closeLabel={t('close')} onClose={onClose}>
      <form
        className="field"
        onSubmit={(e) => {
          e.preventDefault();
          if (code) onBuild(code);
          else if (text) hits[0]?.pick();
        }}
      >
        <Search size={18} />
        <input data-focus type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('search')} />
      </form>
      {code && <button type="button" className="primary" onClick={() => onBuild(code)}>{t('openCode')}</button>}
      {isCode && !code && <p className="note" role="status">{t('badCode')}</p>}
      {!isCode && !hits.length && <p className="note" role="status">{t('noneFound')}</p>}
      <ul className="hits">
        {hits.map((h) => (
          <li key={h.key}>
            <button type="button" aria-pressed={h.on} onClick={h.pick}>
              <Thumb def={h.def} part={h.part} color={h.color} />
              <span>{h.name[lang]}<small>{h.note}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

function CopyRow({ label, value, note, t, say }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      say(t('copied'));
    } catch {
      say(t('copyFailed'));
    }
  };
  return (
    <label className="copyrow">
      <b>{label}</b>
      <span>
        <input readOnly value={value} onFocus={(e) => e.target.select()} />
        <button type="button" onClick={copy}><Copy size={16} />{t('copy')}</button>
      </span>
      <small>{note}</small>
    </label>
  );
}

export function ShareDialog({ t, build, onClose, say }) {
  const code = encode(build);
  return (
    <Dialog title={t('share')} closeLabel={t('close')} onClose={onClose}>
      {!PREVIEW && <CopyRow t={t} say={say} label={t('link')} value={`${location.origin}${location.pathname}#${code}`} note={t('linkNote')} />}
      <CopyRow t={t} say={say} label={t('code')} value={code} note={t('codeNote')} />
    </Dialog>
  );
}

export function SavesDialog({ t, lang, build, onClose, onBuild, say }) {
  const [list, setList] = useState(() => storage.get('saves', []));
  const [name, setName] = useState('');
  const write = (next) => {
    const ok = storage.set('saves', next);
    if (ok) setList(next);
    return ok;
  };
  return (
    <Dialog title={t('saves')} closeLabel={t('close')} onClose={onClose}>
      <form
        className="field"
        onSubmit={(e) => {
          e.preventDefault();
          const label = name.trim() || `${t('saves')} ${list.length + 1}`;
          const ok = write([{ id: Date.now(), name: label, code: encode(build) }, ...list]);
          if (ok) setName('');
          say(t(ok ? 'saved' : 'saveFailed'));
        }}
      >
        <input data-focus value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder={t('name')} aria-label={t('name')} />
        <button type="submit" className="primary">{t('save')}</button>
      </form>
      <p className="note">{list.length ? t('saveNote') : `${t('noSaves')} ${t('saveNote')}`}</p>
      <ul className="saves">
        {list.map((s) => {
          const b = decode(s.code);
          return (
            <li key={s.id}>
              <span>
                {s.name}
                {b && <small>{gunOf(b)[lang]} · {usedParts(b).length} {t('parts')} · {partOf(b, 'handguard')[lang]}</small>}
              </span>
              <button type="button" disabled={!b} onClick={() => onBuild(b)}>{t('open')}</button>
              <button type="button" className="icon" aria-label={`${t('remove')} ${s.name}`} title={t('remove')} onClick={() => write(list.filter((x) => x.id !== s.id))}>
                <Trash2 size={17} />
              </button>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}

const GROUNDS = { bgStudio: '#d5d9dc', bgDark: '#1a1e22', bgNone: null };

export function PhotoDialog({ t, build, figure, onClose }) {
  const [width, setWidth] = useState(1600);
  const [ground, setGround] = useState('bgStudio');
  const [shots, setShots] = useState({});
  const key = `${width}/${ground}`;
  useEffect(() => {
    let on = true;
    (async () => {
      const urls = {};
      for (const a of ANGLES) {
        await new Promise((r) => setTimeout(r, 30));
        if (!on) return;
        urls[a.id] = await photo(build, a, width, GROUNDS[ground], figure);
        if (on) setShots({ key, urls: { ...urls } });
      }
    })();
    return () => {
      on = false;
    };
  }, [key, build, figure, width, ground]);
  const urls = shots.key === key ? shots.urls : {};
  const done = Object.keys(urls).length === ANGLES.length;
  const save = (id) => {
    const a = document.createElement('a');
    a.href = urls[id];
    a.download = `show-a-gun-${id}-${width}.png`;
    a.click();
  };
  const saveAll = async () => {
    for (const a of ANGLES) {
      save(a.id);
      await new Promise((r) => setTimeout(r, 250));
    }
  };
  return (
    <Dialog wide title={t('photo')} closeLabel={t('close')} onClose={onClose}>
      <div className="options">
        <div className="seg" role="group" aria-label={t('size')}>
          {[1600, 2560].map((w) => <button key={w} type="button" aria-pressed={w === width} onClick={() => setWidth(w)}>{w} px</button>)}
        </div>
        <div className="seg" role="group" aria-label={t('background')}>
          {Object.keys(GROUNDS).map((g) => <button key={g} type="button" aria-pressed={g === ground} onClick={() => setGround(g)}>{t(g)}</button>)}
        </div>
        {!PREVIEW && <button type="button" className="primary" disabled={!done} onClick={saveAll}><Download size={16} />{t('downloadAll')}</button>}
      </div>
      <p className="note" role="status">{done ? t('holdImage') : t('rendering')}</p>
      <div className="shots">
        {ANGLES.map((a) => (
          <figure key={a.id}>
            {urls[a.id] ? <img src={urls[a.id]} alt={t(a.id)} /> : <span className="wait" />}
            <figcaption>
              {t(a.id)}
              {!PREVIEW && <button type="button" className="icon" disabled={!urls[a.id]} aria-label={`${t('download')} ${t(a.id)}`} title={t('download')} onClick={() => save(a.id)}><Download size={16} /></button>}
            </figcaption>
          </figure>
        ))}
      </div>
    </Dialog>
  );
}
