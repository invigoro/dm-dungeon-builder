/**
 * The game master's loot tables, as every part of the page shares them: found once, changed at once on the
 * page, and saved a moment later. They belong to no one dungeon, so undo doesn't reach them.
 */
import { useEffect, useSyncExternalStore } from 'react';
import type { Item } from '../engine/pins';
import { BLANK_ROW, MOST_LINES, readTable, YOUR_ITEMS, type LootTable } from '../engine/loot/tables';
import { tableShelf, type Entry } from '../kit/library';

export interface Tables {
  /** In the order they're listed, which stays as it is while they're being changed. */
  tables: readonly LootTable[];
  /** `blocked` is when the browser won't keep them, so they'll last only as long as the page. */
  keeping: 'finding' | 'kept' | 'blocked';
  /** Something to say about what's just happened to them. */
  said: string;
}

const START: Tables = { tables: [], keeping: 'finding', said: '' };
let state = START;
const listeners = new Set<() => void>();
function change(next: Partial<Tables>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

/** When each was last saved, as far as this page knows. */
const times = new Map<string, number>();
/** Those that have changed since they were saved. */
const waiting = new Map<string, LootTable>();
let timer: ReturnType<typeof setTimeout> | undefined;
let writing: Promise<void> | null = null;

const entryOf = (table: LootTable, saved: number): Entry => ({ id: table.id, title: table.name.trim(), saved, data: table });
export const tableName = (table: LootTable) => table.name.trim() || 'Unnamed table';
/** A table as it was kept, if it can be read. */
const tableIn = ({ id, data }: Entry): LootTable | null => {
  const table = readTable(data);
  return table && { ...table, id };
};
export const isTable = (entry: Entry) => tableIn(entry) !== null;

/** Finds the tables that are kept, or looks again for what's been changed in another tab. */
export async function findTables(): Promise<void> {
  await saveTables();
  try {
    const found = await tableShelf.entries();
    const there = new Map(found.flatMap((entry) => tableIn(entry) ?? []).map((table) => [table.id, table]));
    for (const { id, saved } of found) if (!waiting.has(id)) times.set(id, saved);
    const known = state.tables.flatMap(({ id }) => waiting.get(id) ?? there.get(id) ?? []);
    const rest = [...there.values()].filter(({ id }) => !state.tables.some((table) => table.id === id)).sort((one, other) => tableName(one).localeCompare(tableName(other)));
    change({ tables: [...known, ...rest], keeping: 'kept' });
  } catch {
    change({ keeping: 'blocked' });
  }
}

/** Saves whatever's waiting now. */
export function saveTables(): Promise<void> {
  clearTimeout(timer);
  writing ??= write().finally(() => (writing = null));
  return writing;
}

async function write() {
  for (;;) {
    const [table] = waiting.values();
    if (!table) return;
    waiting.delete(table.id);
    const last = times.get(table.id) ?? null;
    // Always later than the last, whatever the clock does.
    const saved = Math.max(Date.now(), (last ?? 0) + 1);
    try {
      if (await tableShelf.keep(entryOf(table, saved), last)) {
        times.set(table.id, saved);
        if (state.keeping !== 'kept') change({ keeping: 'kept' });
        continue;
      }
      // Another tab has changed it since. Its work is kept rather than undone, and shown here instead.
      const theirs = await tableShelf.entry(table.id);
      if (!theirs) continue;
      times.set(table.id, theirs.saved);
      waiting.delete(table.id);
      change({ tables: state.tables.map((each) => (each.id === table.id ? (tableIn(theirs) ?? each) : each)), said: `“${tableName(table)}” was changed in another tab, so that’s what’s here now.` });
    } catch {
      // The next change tries again.
      if (!waiting.has(table.id)) waiting.set(table.id, table);
      change({ keeping: 'blocked' });
      return;
    }
  }
}

/** Changes a table, or adds it. */
export function writeTable(table: LootTable): void {
  const there = state.tables.some(({ id }) => id === table.id);
  change({ tables: there ? state.tables.map((each) => (each.id === table.id ? table : each)) : [...state.tables, table], said: '' });
  waiting.set(table.id, table);
  clearTimeout(timer);
  timer = setTimeout(() => void saveTables(), 400);
}

/** Takes a table away for good. */
export async function dropTable(id: string): Promise<void> {
  const table = state.tables.find((each) => each.id === id);
  if (!table) return;
  waiting.delete(id);
  change({ tables: state.tables.filter((each) => each !== table), said: `Removed “${tableName(table)}”.` });
  await writing;
  times.delete(id);
  await tableShelf.forget(id).catch(() => change({ keeping: 'blocked' }));
}

/** Whether something's in Your items already, as it is. */
export const isYours = (tables: readonly LootTable[], { name, worth }: Item) => tables.some(({ id, rows }) => id === YOUR_ITEMS && rows.some((row) => row.name.trim() === name.trim() && row.worth.trim() === worth.trim()));

/** Keeps something from a pin in Your items, which is mixed into random loot from then on unless the game master says otherwise. */
export async function keepItem(item: Item): Promise<void> {
  if (state.keeping === 'finding') await findTables();
  if (isYours(state.tables, item)) return;
  const table = state.tables.find(({ id }) => id === YOUR_ITEMS) ?? { id: YOUR_ITEMS, name: 'Your items', mixed: true, rows: [] };
  writeTable({ ...table, rows: [...table.rows, { ...BLANK_ROW, name: item.name.trim(), worth: item.worth.trim() }].slice(-MOST_LINES) });
}

function listen(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The tables, for as long as part of the page shows or uses them. */
export function useTables(): Tables {
  const tables = useSyncExternalStore(listen, () => state);
  useEffect(() => {
    void findTables();
    const turned = () => void (document.visibilityState === 'hidden' ? saveTables() : findTables());
    document.addEventListener('visibilitychange', turned);
    return () => {
      document.removeEventListener('visibilitychange', turned);
      void saveTables();
    };
  }, []);
  return tables;
}

/** For tests: as though the page had just been opened. */
export function forgetTables() {
  clearTimeout(timer);
  state = START;
  times.clear();
  waiting.clear();
  writing = null;
}
