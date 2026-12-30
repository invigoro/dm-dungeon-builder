/**
 * The game master's own lists, as every part of the page shares them: found once, changed at once on the
 * page, and saved a moment later. They belong to no one dungeon, so undo doesn't reach them.
 */
import { useEffect, useSyncExternalStore } from 'react';
import type { OwnList } from '../engine/stock/lists';
import type { Entry, Shelf } from '../kit/library';

export interface Lists<List> {
  /** In the order they're shown, which stays as it is while they're being changed. */
  lists: readonly List[];
  /** `blocked` is when the browser won't keep them, so they'll last only as long as the page. */
  keeping: 'finding' | 'kept' | 'blocked';
  /** Something to say about what's just happened to them. */
  said: string;
}

/** Somewhere that one sort of list is kept, and the page's own copy of it. */
export interface ListStore<List> {
  /** The lists, for as long as part of the page shows or uses them. */
  use(): Lists<List>;
  now(): Lists<List>;
  /** Finds the lists that are kept, or looks again for what's been changed in another tab. */
  find(): Promise<void>;
  /** Saves whatever's waiting now. */
  save(): Promise<void>;
  /** Changes a list, or adds it. */
  write(list: List): void;
  /** Takes a list away for good. */
  drop(id: string): Promise<void>;
  nameOf(list: List): string;
  /** When a list was last saved, as far as this page knows. */
  savedAt(id: string): number | null;
  /** Whether something that's kept, or from a file, is one of these. */
  isOne(entry: Entry): boolean;
  /** For tests: as though the page had just been opened. */
  forget(): void;
}

export function listStore<List extends Pick<OwnList, 'id' | 'name'>>(shelf: Shelf, read: (data: unknown) => List | null, unnamed: string): ListStore<List> {
  const START: Lists<List> = { lists: [], keeping: 'finding', said: '' };
  let state = START;
  const listeners = new Set<() => void>();
  function change(next: Partial<Lists<List>>) {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  }

  /** When each was last saved, as far as this page knows. */
  const times = new Map<string, number>();
  /** Those that have changed since they were saved. */
  const waiting = new Map<string, List>();
  /** Those that are being taken away, which may be found until that's done. */
  const going = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let writing: Promise<void> | null = null;
  /** How many times any have been changed, to tell when what's been found is out of date already. */
  let changes = 0;

  const nameOf = (list: List) => list.name.trim() || unnamed;
  /** A list as it was kept, if it can be read. */
  const listIn = ({ id, data }: Entry): List | null => {
    const list = read(data);
    return list && { ...list, id };
  };

  async function find() {
    try {
      let found: Entry[];
      let known: number;
      do {
        await save();
        known = changes;
        found = await shelf.entries();
      } while (changes !== known);
      const there = new Map(found.flatMap((entry) => (going.has(entry.id) ? [] : (listIn(entry) ?? []))).map((list) => [list.id, list]));
      for (const { id, saved } of found) if (!waiting.has(id)) times.set(id, saved);
      const here = state.lists.flatMap(({ id }) => waiting.get(id) ?? there.get(id) ?? []);
      const rest = [...there.values()].filter(({ id }) => !state.lists.some((list) => list.id === id)).sort((one, other) => nameOf(one).localeCompare(nameOf(other)));
      change({ lists: [...here, ...rest], keeping: 'kept' });
    } catch {
      change({ keeping: 'blocked' });
    }
  }

  function save(): Promise<void> {
    clearTimeout(timer);
    writing ??= writeAll().finally(() => (writing = null));
    return writing;
  }

  async function writeAll() {
    for (;;) {
      const [list] = waiting.values();
      if (!list) return;
      waiting.delete(list.id);
      const last = times.get(list.id) ?? null;
      // Always later than the last, whatever the clock does.
      const saved = Math.max(Date.now(), (last ?? 0) + 1);
      try {
        if (await shelf.keep({ id: list.id, title: list.name.trim(), saved, data: list }, last)) {
          times.set(list.id, saved);
          if (state.keeping !== 'kept') change({ keeping: 'kept' });
          continue;
        }
        // Another tab has changed it since. Its work is kept rather than undone, and shown here instead.
        const theirs = await shelf.entry(list.id);
        if (!theirs) continue;
        times.set(list.id, theirs.saved);
        waiting.delete(list.id);
        change({ lists: state.lists.map((each) => (each.id === list.id ? (listIn(theirs) ?? each) : each)), said: `“${nameOf(list)}” was changed in another tab, so that’s what’s here now.` });
      } catch {
        // The next change tries again.
        if (!waiting.has(list.id)) waiting.set(list.id, list);
        change({ keeping: 'blocked' });
        return;
      }
    }
  }

  function write(list: List) {
    const there = state.lists.some(({ id }) => id === list.id);
    change({ lists: there ? state.lists.map((each) => (each.id === list.id ? list : each)) : [...state.lists, list], said: '' });
    waiting.set(list.id, list);
    changes++;
    clearTimeout(timer);
    timer = setTimeout(() => void save(), 400);
  }

  async function drop(id: string) {
    const list = state.lists.find((each) => each.id === id);
    if (!list) return;
    waiting.delete(id);
    going.add(id);
    changes++;
    change({ lists: state.lists.filter((each) => each !== list), said: `Removed “${nameOf(list)}”.` });
    await writing;
    times.delete(id);
    await shelf.forget(id).catch(() => change({ keeping: 'blocked' }));
    changes++;
    going.delete(id);
  }

  function listen(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  }
  function use() {
    const lists = useSyncExternalStore(listen, () => state);
    useEffect(() => {
      void find();
      const turned = () => void (document.visibilityState === 'hidden' ? save() : find());
      document.addEventListener('visibilitychange', turned);
      return () => {
        document.removeEventListener('visibilitychange', turned);
        void save();
      };
    }, []);
    return lists;
  }

  function forget() {
    clearTimeout(timer);
    state = START;
    times.clear();
    waiting.clear();
    writing = null;
  }
  return { use, now: () => state, find, save, write, drop, nameOf, savedAt: (id) => times.get(id) ?? null, isOne: (entry) => listIn(entry) !== null, forget };
}
