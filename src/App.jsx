import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown, ArrowDownUp, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUp, Bookmark, Camera, Crosshair, Dices, Eye, Languages, Layers, Maximize, Moon, MoveHorizontal,
  PersonStanding, Redo2, RefreshCw, Repeat, RotateCcw, Search, Share2, Sun, Undo2,
} from 'lucide-react';
import Viewer from './components/Viewer';
import Exploded from './components/Exploded';
import { FitPanel, GunPanel, PartPanel, PositionPanel, Rail } from './components/Panels';
import Credits from './components/Credits';
import { PhotoDialog, SavesDialog, SearchDialog, ShareDialog } from './components/Dialogs';
import { IconButton } from './components/ui';
import { GUNS, gunOf } from './data/catalog';
import { decode, encode, randomBuild, settle, slideRange } from './lib/build';
import { translator } from './lib/i18n';
import { storage, useHistory } from './lib/store';
import { assemble, MM } from './three/assemble';
import { FIGURE, loadFigure } from './three/figure';
import { Box3 } from 'three';

/** Buttons and keys for what a gun can do in the figure's hands. */
const MOVES = {
  fire: { icon: Crosshair, key: 'f' },
  cycle: { icon: ArrowLeftRight, key: 'b' },
  reload: { icon: ArrowDownUp, key: 'r' },
};
const firstBuild = () => decode(location.hash) || decode(storage.get('current', '')) || GUNS[0].start;
/** Letter of a key press, also when the keyboard is set to Thai. */
const keyOf = (e) => (/^Key[A-Z]$/.test(e.code) && !/^[a-z]$/i.test(e.key) ? e.code.slice(3) : e.key).toLowerCase();
const lengthOf = (build) => {
  const box = new Box3().setFromObject(assemble(build));
  return Math.round((box.max.x - box.min.x) / MM);
};

export default function App() {
  const history = useHistory(firstBuild);
  const { value: build, set, seal, undo, redo } = history;
  const [lang, setLang] = useState(() => storage.get('lang', 'th'));
  const [theme, setTheme] = useState(() => storage.get('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [panel, setPanel] = useState(null); // an open category, or 'gun'
  const [exploded, setExploded] = useState(false);
  const [labels, setLabels] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [positioning, setPositioning] = useState(false);
  const [moveCat, setMoveCat] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [figure, setFigure] = useState(null);
  const [holding, setHolding] = useState(false);
  const [busy, setBusy] = useState(false); // in the middle of a move
  const [toast, setToast] = useState(null);
  const [size, setSize] = useState({ width: 1000, height: 600 });
  const [credits, setCredits] = useState(() => location.hash === '#credits');
  const viewer = useRef(null);
  const stage = useRef(null);
  const gun = gunOf(build);
  const cat = panel === 'gun' || gun.category[panel] ? panel : null; // another gun can lack the open one
  const t = translator(lang);
  const say = useCallback((text) => setToast({ text, at: Date.now() }), []);

  useEffect(() => {
    document.documentElement.lang = lang;
    storage.set('lang', lang);
  }, [lang]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    storage.set('theme', theme);
  }, [theme]);
  useEffect(() => {
    const code = encode(build);
    storage.set('current', code);
    storage.set('guns', { ...storage.get('guns', {}), [build.gun]: code });
  }, [build]);
  useEffect(() => {
    const read = () => {
      setCredits(location.hash === '#credits');
      const b = decode(location.hash);
      if (b) set(b);
    };
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [set]);
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ width: e.contentRect.width, height: e.contentRect.height }));
    ro.observe(stage.current);
    return () => ro.disconnect();
  }, []);

  const closeCredits = useCallback(() => {
    window.history.replaceState(null, '', location.pathname + location.search);
    setCredits(false);
  }, []);

  const closeAll = () => {
    setDialog(null);
    setExploded(false);
    setLabels(null);
  };
  const openCat = (id) => {
    closeAll();
    setPositioning(false);
    setPanel(id);
  };
  /** Change to another gun, the way it was left. */
  const pickGun = (id) => {
    if (id !== build.gun) set(decode(storage.get('guns', {})[id] || '') || GUNS.find((g) => g.id === id).start);
  };
  const change = (id, patch) => {
    const { build: next, note } = settle({ ...build, [id]: { ...build[id], ...patch } }, id);
    set(next);
    if (note) say(`${t('swapped')} ${note.part[lang]}`);
  };
  const setPart = (id, partId) => change(id, { id: partId, ...(partId === 'none' ? { dx: undefined, side: undefined } : {}) });
  const toggleHold = async () => {
    closeAll();
    setHolding(!holding);
    if (holding || figure) return;
    say(t('holdLoading'));
    try {
      setFigure(await loadFigure());
      setToast(null);
    } catch (error) {
      console.warn('Could not load the figure', error);
      setHolding(false);
      say(t('holdFailed'));
    }
  };
  const load = (b) => {
    set(b);
    closeAll();
    say(t('loaded'));
  };

  // things to do with the gun in hand
  const inHand = holding && !!figure && !exploded && !!gun.moves;
  const act = useCallback((move, on) => viewer.current?.act(move, on), []);

  const movable = gun.categories.filter((c) => c.at && build[c.id].id !== 'none').map((c) => c.id);
  const activeMove = positioning ? (movable.includes(moveCat) ? moveCat : movable[0]) : undefined;
  const shift = (id, v) => {
    const [lo, hi] = slideRange(build, id);
    set({ ...build, [id]: { ...build[id], dx: Math.min(hi, Math.max(lo, v)) } }, `shift/${id}`);
  };

  useEffect(() => {
    const onKey = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      const k = keyOf(e);
      const move = inHand && gun.moves.find((id) => MOVES[id].key === k);
      if (credits) {
        if (k === 'escape') closeCredits();
        return;
      }
      if (mod && k === 'k') {
        e.preventDefault();
        setDialog('search');
        return;
      }
      if (dialog || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (mod && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && k === 'y') {
        e.preventDefault();
        redo();
      } else if (mod) return;
      else if (move) {
        if (!e.repeat) act(move);
      } else if (k === 'r') viewer.current?.reset();
      else if (k === 'escape') {
        if (exploded) {
          setExploded(false);
          setLabels(null);
        } else if (positioning) setPositioning(false);
        else setPanel(null);
      } else if (k.startsWith('arrow') && !exploded) {
        e.preventDefault();
        viewer.current?.pan(...{ arrowup: [0, 1], arrowdown: [0, -1], arrowleft: [-1, 0], arrowright: [1, 0] }[k]);
      }
    };
    const letGo = (e) => (e.type === 'blur' || keyOf(e) === MOVES.fire.key) && act('fire', false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', letGo);
    window.addEventListener('blur', letGo);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', letGo);
      window.removeEventListener('blur', letGo);
    };
  }, [credits, closeCredits, dialog, exploded, positioning, undo, redo, inHand, gun, act]);

  const actions = [
    [Dices, 'random', () => { closeAll(); set(randomBuild(build.gun)); }],
    [Layers, 'details', () => { const open = !exploded; closeAll(); setPanel(null); setPositioning(false); setExploded(open); }, exploded],
    ...(FIGURE ? [[PersonStanding, 'hold', toggleHold, holding]] : []),
    [Camera, 'photo', () => setDialog('photo')],
    [Share2, 'share', () => setDialog('share')],
    [Bookmark, 'saves', () => setDialog('saves')],
    [RotateCcw, 'restart', () => { closeAll(); set(gun.start); }],
  ];
  const trigger = {
    onPointerDown: (e) => {
      if (e.button) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      act('fire');
    },
    onLostPointerCapture: () => act('fire', false),
    onKeyDown: (e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && act('fire'),
    onKeyUp: (e) => (e.key === ' ' || e.key === 'Enter') && act('fire', false),
    onBlur: () => act('fire', false),
    onContextMenu: (e) => e.preventDefault(), // a long press on a phone
  };
  const common = { t, lang, build, say, onClose: () => setDialog(null) };
  const hold = {
    onPointerDown: () => setComparing(true),
    onPointerUp: () => setComparing(false),
    onPointerLeave: () => setComparing(false),
    onPointerCancel: () => setComparing(false),
    onKeyDown: (e) => (e.key === ' ' || e.key === 'Enter') && setComparing(true),
    onKeyUp: () => setComparing(false),
    onBlur: () => setComparing(false),
  };

  return (
    <div className="app">
      <header className="top">
        <h1><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 12h19v-3h3v3h6v5h-9l2 9h-6l-2-7h-4l-1 3H6l1-5H2z" /></svg>Show-a-gun</h1>
        <button type="button" className="find" onClick={() => setDialog('search')}>
          <Search size={17} /><span>{t('search')}</span><kbd>Ctrl K</kbd>
        </button>
        <div className="prefs">
          <button type="button" onClick={() => setLang(lang === 'th' ? 'en' : 'th')}><Languages size={17} />{t('language')}</button>
          <IconButton icon={theme === 'dark' ? Sun : Moon} label={t(theme === 'dark' ? 'light' : 'dark')} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
        </div>
      </header>
      <div className="actions" role="toolbar">
        {actions.map(([Icon, key, run, on]) => (
          <button key={key} type="button" aria-pressed={on} onClick={run}><Icon size={17} />{t(key)}</button>
        ))}
      </div>
      <main className={cat ? 'open' : ''}>
        <Rail t={t} lang={lang} build={build} active={cat} onOpen={openCat} />
        {cat === 'gun' && <GunPanel t={t} lang={lang} build={build} onGun={pickGun} onClose={() => setPanel(null)} />}
        {cat && cat !== 'gun' && (
          <PartPanel
            key={cat}
            t={t}
            lang={lang}
            cat={cat}
            build={build}
            onPart={setPart}
            onColor={(id, color) => change(id, { color })}
            onPaintAll={(color) => set({ ...build, ...Object.fromEntries(gun.categories.map((c) => [c.id, { ...build[c.id], color }])) })}
            onClose={() => setPanel(null)}
          />
        )}
        <div className="stage" ref={stage}>
          <Viewer
            ref={viewer}
            build={comparing ? gun.start : build}
            figure={holding ? figure : null}
            exploded={exploded}
            movable={activeMove}
            onShift={shift}
            onShiftEnd={seal}
            onPick={openCat}
            onLabels={setLabels}
            onBusy={setBusy}
            fallback={t('noGl')}
          />
          {exploded ? (
            <Exploded t={t} lang={lang} build={build} labels={labels} size={size} length={lengthOf(build)} onPick={openCat} onClose={closeAll} />
          ) : (
            <>
              <div className="undo">
                <IconButton icon={Undo2} label={t('undo')} disabled={!history.canUndo} onClick={undo} />
                <IconButton icon={Redo2} label={t('redo')} disabled={!history.canRedo} onClick={redo} />
              </div>
              <div className="pad">
                <IconButton icon={ArrowUp} label="↑" onClick={() => viewer.current.pan(0, 1)} />
                <IconButton icon={ArrowLeft} label="←" onClick={() => viewer.current.pan(-1, 0)} />
                <IconButton icon={ArrowRight} label="→" onClick={() => viewer.current.pan(1, 0)} />
                <IconButton icon={ArrowDown} label="↓" onClick={() => viewer.current.pan(0, -1)} />
              </div>
              <div className="tools">
                <IconButton icon={Eye} label={t('compare')} aria-pressed={comparing} {...hold} />
                <IconButton icon={Repeat} label={t('flip')} onClick={() => viewer.current.flip()} />
                <IconButton icon={RefreshCw} label={inHand ? t('reset') : `${t('reset')} (R)`} onClick={() => viewer.current.reset()} />
                <IconButton icon={MoveHorizontal} label={t('position')} aria-pressed={positioning} onClick={() => { setMoveCat(cat || moveCat); setPositioning(!positioning); }} />
                <IconButton
                  icon={Maximize}
                  label={t('full')}
                  onClick={() => (document.fullscreenElement ? document.exitFullscreen() : stage.current.requestFullscreen?.())?.catch(() => {})}
                />
              </div>
              {inHand && !positioning && (
                <div className="act">
                  {gun.moves.map((id) => {
                    const { icon: Icon, key } = MOVES[id];
                    const press = id === 'fire' ? { className: 'primary', ...trigger } : { onClick: () => act(id) };
                    return <button key={id} type="button" aria-disabled={busy} {...press}><Icon size={18} />{t(id)}<kbd>{key.toUpperCase()}</kbd></button>;
                  })}
                </div>
              )}
              <a className="credit-link" href="#credits">{t('credits')}</a>
              {!positioning && <p className="hint">{comparing ? t('comparing') : t('hint')}</p>}
              {positioning && (
                <PositionPanel
                  t={t}
                  lang={lang}
                  build={build}
                  cat={activeMove}
                  movable={movable}
                  onCat={setMoveCat}
                  onShift={shift}
                  onShiftEnd={seal}
                  onSide={(id, side) => change(id, { side })}
                  onClose={() => setPositioning(false)}
                />
              )}
            </>
          )}
          {import.meta.env.DEV && <FitPanel build={build} />}
        </div>
      </main>
      {credits && <Credits t={t} lang={lang} onClose={closeCredits} />}
      {dialog === 'search' && <SearchDialog {...common} onBuild={load} onGun={(id) => { pickGun(id); openCat('gun'); }} onPart={(c, id) => { setPart(c, id); openCat(c); }} />}
      {dialog === 'share' && <ShareDialog {...common} />}
      {dialog === 'saves' && <SavesDialog {...common} onBuild={load} />}
      {dialog === 'photo' && <PhotoDialog {...common} figure={holding ? figure : null} />}
      <p className="toast" role="status" data-on={!!toast}>{toast?.text}</p>
    </div>
  );
}
