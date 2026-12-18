import { useCallback, useReducer } from 'react';

/** localStorage that never throws. */
export const storage = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(`show-a-gun.${key}`)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`show-a-gun.${key}`, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
};

function step(s, a) {
  if (a.type === 'undo' && s.past.length) {
    return { past: s.past.slice(0, -1), now: s.past.at(-1), future: [s.now, ...s.future], tag: null };
  }
  if (a.type === 'redo' && s.future.length) {
    return { past: [...s.past, s.now], now: s.future[0], future: s.future.slice(1), tag: null };
  }
  if (a.type === 'set') {
    // edits sharing a tag (one drag, one slider) collapse into a single undo step
    if (a.tag && a.tag === s.tag) return { ...s, now: a.value };
    return { past: [...s.past, s.now].slice(-80), now: a.value, future: [], tag: a.tag || null };
  }
  if (a.type === 'seal') return s.tag ? { ...s, tag: null } : s;
  return s;
}

export function useHistory(initial) {
  const [s, dispatch] = useReducer(step, initial, (init) => ({ past: [], now: init(), future: [], tag: null }));
  return {
    value: s.now,
    canUndo: s.past.length > 0,
    canRedo: s.future.length > 0,
    set: useCallback((value, tag) => dispatch({ type: 'set', value, tag }), []),
    seal: useCallback(() => dispatch({ type: 'seal' }), []),
    undo: useCallback(() => dispatch({ type: 'undo' }), []),
    redo: useCallback(() => dispatch({ type: 'redo' }), []),
  };
}
