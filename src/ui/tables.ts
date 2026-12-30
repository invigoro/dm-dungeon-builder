/** The game master's loot tables, on the page and kept in this browser. */
import { BLANK_ROW, readTable, YOUR_ITEMS, type LootTable } from '../engine/loot/tables';
import type { Item } from '../engine/pins';
import { MOST_LINES } from '../engine/stock/lists';
import { tableShelf } from '../kit/library';
import { listStore } from './lists';

export const tables = listStore<LootTable>(tableShelf, readTable, 'Unnamed table');

/** Whether something's in Your items already, as it is. */
export const isYours = (all: readonly LootTable[], { name, worth }: Item) => all.some(({ id, rows }) => id === YOUR_ITEMS && rows.some((row) => row.name.trim() === name.trim() && row.worth.trim() === worth.trim()));

/** Keeps something from a pin in Your items, which is mixed into random loot from then on unless the game master says otherwise. */
export async function keepItem(item: Item): Promise<void> {
  if (tables.now().keeping === 'finding') await tables.find();
  const { lists } = tables.now();
  if (isYours(lists, item)) return;
  const table = lists.find(({ id }) => id === YOUR_ITEMS) ?? { id: YOUR_ITEMS, name: 'Your items', mixed: true, places: [], rows: [] };
  tables.write({ ...table, rows: [...table.rows, { ...BLANK_ROW, name: item.name.trim(), worth: item.worth.trim() }].slice(-MOST_LINES) });
}
