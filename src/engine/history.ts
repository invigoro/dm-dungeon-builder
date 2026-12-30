/** Undoing and redoing: every version of something, as it was changed. */

export interface History<T> {
  past: readonly T[];
  present: T;
  future: readonly T[];
  /** What the last change was to, when more of the same should be undone with it. */
  key: string | null;
}

/** The most changes that can be undone. */
export const MOST_UNDO = 200;

export const begin = <T>(present: T): History<T> => ({ past: [], present, future: [], key: null });

/**
 * A change. One with the same `key` as the change before it joins it, so that typing a name is
 * undone all at once rather than a letter at a time.
 */
export function change<T>(history: History<T>, next: T, key: string | null = null): History<T> {
  if (next === history.present) return history;
  if (key !== null && key === history.key && history.past.length > 0) return { ...history, present: next, future: [] };
  return { past: [...history.past, history.present].slice(-MOST_UNDO), present: next, future: [], key };
}

export function undo<T>(history: History<T>): History<T> {
  const last = history.past.at(-1);
  if (last === undefined) return history;
  return { past: history.past.slice(0, -1), present: last, future: [history.present, ...history.future], key: null };
}

export function redo<T>(history: History<T>): History<T> {
  const [next, ...future] = history.future;
  if (next === undefined) return history;
  return { past: [...history.past, history.present], present: next, future, key: null };
}
