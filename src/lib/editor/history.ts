import { useCallback, useReducer } from "react";

interface State<T> { past: T[]; present: T; future: T[]; last: { key: string; at: number } | null }
type Action<T> =
  | { type: "commit"; next: T; key?: string; now: number }
  | { type: "begin" }
  | { type: "live"; next: T }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "reset"; value: T };

const LIMIT = 100;
const COALESCE_MS = 700;

/** Pure reducer: easy to test, no refs read during render. */
export function historyReducer<T>(s: State<T>, a: Action<T>): State<T> {
  switch (a.type) {
    case "commit": {
      const coalesce = !!a.key && s.last?.key === a.key && a.now - s.last.at < COALESCE_MS;
      return {
        past: coalesce ? s.past : [...s.past.slice(-(LIMIT - 1)), s.present],
        present: a.next,
        future: coalesce ? s.future : [],
        last: a.key ? { key: a.key, at: a.now } : null,
      };
    }
    case "begin": // one undo step for a whole drag gesture
      return { ...s, past: [...s.past.slice(-(LIMIT - 1)), s.present], future: [], last: null };
    case "live":
      return { ...s, present: a.next };
    case "undo": {
      if (!s.past.length) return s;
      return { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [...s.future, s.present], last: null };
    }
    case "redo": {
      if (!s.future.length) return s;
      return { past: [...s.past, s.present], present: s.future[s.future.length - 1], future: s.future.slice(0, -1), last: null };
    }
    case "reset":
      return { past: [], present: a.value, future: [], last: null };
  }
}

export const initialHistory = <T,>(value: T): State<T> => ({ past: [], present: value, future: [], last: null });

/**
 *  commit(next, key?) : push an undo step; same-key commits within 700 ms coalesce (typing = one step)
 *  begin() + live(next): drags → one undo step, live updates without history spam
 */
export function useHistory<T>(init: () => T) {
  const [s, dispatch] = useReducer(historyReducer<T>, init, (f: () => T) => initialHistory<T>(f()));
  return {
    state: s.present,
    canUndo: s.past.length > 0,
    canRedo: s.future.length > 0,
    commit: useCallback((next: T, key?: string) => dispatch({ type: "commit", next, key, now: Date.now() }), []),
    begin: useCallback(() => dispatch({ type: "begin" }), []),
    live: useCallback((next: T) => dispatch({ type: "live", next }), []),
    undo: useCallback(() => dispatch({ type: "undo" }), []),
    redo: useCallback(() => dispatch({ type: "redo" }), []),
    reset: useCallback((value: T) => dispatch({ type: "reset", value }), []),
  };
}
