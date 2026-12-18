import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { COLORS } from '../data/catalog';
import { modelStore } from '../three/assemble';
import { thumbnail } from '../three/studio';

// one picture per frame, so opening a panel never freezes the page
const queue = [];
let busy = false;
function pump() {
  if (busy) return;
  busy = true;
  requestAnimationFrame(() => {
    queue.shift()?.();
    busy = false;
    if (queue.length) pump();
  });
}

export function Thumb({ cat, id, color }) {
  const [shot, setShot] = useState({});
  const version = useSyncExternalStore(modelStore.subscribe, modelStore.version);
  const key = `${cat}/${id}/${color}`;
  useEffect(() => {
    let on = true;
    queue.push(() => {
      if (!on) return;
      try {
        setShot({ key, url: thumbnail(cat, id, color) });
      } catch (error) {
        console.warn('Thumbnail failed', error);
      }
    });
    pump();
    return () => {
      on = false;
    };
  }, [key, cat, id, color, version]);
  return shot.url ? <img className="thumb" src={shot.url} alt="" draggable="false" /> : <span className="thumb" />;
}

export function Swatches({ value, onPick, lang, label }) {
  return (
    <div className="swatches" role="group" aria-label={label}>
      {COLORS.map((c) => (
        <button key={c.id} type="button" aria-label={c[lang]} title={c[lang]} aria-pressed={value === c.id} style={{ '--c': c.hex }} onClick={() => onPick(c.id)} />
      ))}
    </div>
  );
}

export function IconButton({ icon: Icon, label, ...rest }) {
  return (
    <button type="button" className="icon" aria-label={label} title={label} {...rest}>
      <Icon size={18} />
    </button>
  );
}

export function Dialog({ title, onClose, closeLabel, wide, children }) {
  const el = useRef(null);
  useEffect(() => {
    const d = el.current;
    if (!d.open) d.showModal();
    d.querySelector('[data-focus]')?.focus();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={el}
      className={wide ? 'wide' : ''}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === el.current && onClose()}
    >
      <div className="sheet">
        <header>
          <h2>{title}</h2>
          <IconButton icon={X} label={closeLabel} onClick={onClose} />
        </header>
        {children}
      </div>
    </dialog>
  );
}
