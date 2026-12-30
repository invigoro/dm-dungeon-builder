/**
 * Taking dungeons, and the game master's own lists and places, to a file and back. A dungeon's file carries the lists
 * it uses, so that it can still be filled from them in another browser.
 */
import type { Dungeon } from '../engine/dungeon';
import { missingFrom, tableNamed, YOUR_ITEMS, type LootTable } from '../engine/loot/tables';
import { detailsOf } from '../engine/pins';
import { readDungeon } from '../engine/read';
import { asUsed, MOST_LINES, type OwnList } from '../engine/stock/lists';
import { addAll, exportFile, placeShelf, rosterShelf, tableShelf, type Entry, type Exported, type Shelf } from '../kit/library';
import { entryOf } from './editor/saver';
import type { ListStore } from './lists';
import { ownPlaces } from './ownPlaces';
import { rosters } from './rosters';
import { tables } from './tables';

/** A dungeon's loot tables: those it uses, those its chests are rolled on, and any that those name. */
function tablesOf(dungeon: Dungeon, all: readonly LootTable[]): LootTable[] {
  const from = new Set(dungeon.levels.flatMap(({ pins }) => pins.flatMap((pin) => (pin.kind === 'loot' ? detailsOf(pin, 'loot').from : []))));
  const found = asUsed(all, dungeon.lists).filter(({ id, mixed }) => mixed || from.has(id));
  // The ones named by these are added as it goes, so that the ones named by those are found too.
  for (const table of found) {
    const named = missingFrom(table, []).flatMap((name) => tableNamed(all, name) ?? []);
    for (const each of named) if (!found.some(({ id }) => id === each.id)) found.push({ ...each, mixed: false });
  }
  return found;
}

/**
 * A dungeon as a file. Its lists say that they're for no other dungeon, and it says that it uses them, so
 * that they change nothing else in the browser it goes to.
 */
export function dungeonFile(dungeon: Dungeon, saved: number): string {
  const using = { tables: tablesOf(dungeon, tables.now().lists), rosters: asUsed(rosters.now().lists, dungeon.lists).filter(({ mixed }) => mixed) };
  const entry = <List extends Pick<OwnList, 'id' | 'name'>>(store: ListStore<List>, list: List): Entry => ({ id: list.id, title: list.name.trim(), saved: store.savedAt(list.id) ?? saved, data: { ...list, mixed: false } });
  const lists = { ...dungeon.lists, ...Object.fromEntries([...using.tables, ...using.rosters].map(({ id, mixed }) => [id, mixed])) };
  return exportFile([entryOf({ ...dungeon, lists }, saved)], using.tables.map((table) => entry(tables, table)), using.rosters.map((roster) => entry(rosters, roster)));
}

const rowKey = (row: LootTable['rows'][number]) => `${row.name.trim()}\n${row.worth.trim()}`;
/** Some lists as they're to be kept here. Whether each is used in every dungeon is for this browser to say, and Your items has what's in both. */
async function asHere(shelf: Shelf, isOne: (entry: Entry) => boolean, incoming: readonly Entry[]): Promise<Entry[]> {
  const here = new Map((await shelf.entries()).filter(isOne).map((entry) => [entry.id, entry]));
  return incoming.map((entry) => {
    const there = here.get(entry.id);
    if (!there) return entry;
    const [mine, theirs] = [there.data as LootTable, entry.data as LootTable];
    if (entry.id !== YOUR_ITEMS) return { ...entry, data: { ...theirs, mixed: mine.mixed } };
    const known = new Set(mine.rows.map(rowKey));
    const more = theirs.rows.filter((row) => !known.has(rowKey(row)));
    return more.length === 0 ? there : { ...there, saved: Math.max(there.saved, entry.saved) + 1, data: { ...mine, rows: [...mine.rows, ...more].slice(-MOST_LINES) } };
  });
}

/** What came of bringing a file in: how many were new, or newer than what was here, how many weren't, and how many couldn't be read. */
export interface Brought {
  dungeons: number;
  tables: number;
  rosters: number;
  places: number;
  same: number;
  unread: number;
}

/** Keeps everything that a file holds. It throws if the browser won't. */
export async function bringIn(found: Exported): Promise<Brought> {
  const good = found.dungeons.filter((entry) => readDungeon(entry.data) !== null);
  const [goodTables, goodRosters, goodPlaces] = [found.tables.filter(tables.isOne), found.creatures.filter(rosters.isOne), found.places.filter(ownPlaces.isOne)];
  await Promise.all([tables.save(), rosters.save(), ownPlaces.save()]);
  const added = {
    dungeons: await addAll(good),
    tables: goodTables.length > 0 ? await tableShelf.addAll(await asHere(tableShelf, tables.isOne, goodTables)) : 0,
    rosters: goodRosters.length > 0 ? await rosterShelf.addAll(await asHere(rosterShelf, rosters.isOne, goodRosters)) : 0,
    places: goodPlaces.length > 0 ? await placeShelf.addAll(goodPlaces) : 0,
  };
  if (added.tables > 0) await tables.find();
  if (added.rosters > 0) await rosters.find();
  if (added.places > 0) await ownPlaces.find();
  const all = good.length + goodTables.length + goodRosters.length + goodPlaces.length;
  return { ...added, same: all - added.dungeons - added.tables - added.rosters - added.places, unread: found.dungeons.length - good.length };
}
