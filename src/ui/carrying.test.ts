import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { newDungeon, type Dungeon } from '../engine/dungeon';
import { addPin, writeDetails } from '../engine/edit';
import { BLANK_ROW, YOUR_ITEMS, type LootTable } from '../engine/loot/tables';
import { readDungeon } from '../engine/read';
import { BLANK_CREATURE, type Roster } from '../engine/stock/rosters';
import { exportFile, readExport, rosterShelf, tableShelf } from '../kit/library';
import { bringIn, dungeonFile } from './carrying';
import { ownPlaces } from './ownPlaces';
import { rosters } from './rosters';
import { tables } from './tables';

beforeEach(() => anotherBrowser());
afterEach(() => vi.unstubAllGlobals());
/** As though everything from here on were somewhere else. */
function anotherBrowser() {
  vi.stubGlobal('indexedDB', new IDBFactory());
  tables.forget();
  rosters.forget();
  ownPlaces.forget();
}

const table = (id: string, mixed: boolean, ...names: string[]): LootTable => ({ id, name: id, mixed, places: [], rows: names.map((name) => ({ ...BLANK_ROW, name })) });
const roster = (id: string, mixed: boolean): Roster => ({ id, name: id, mixed, places: [], rows: [{ ...BLANK_CREATURE, name: `${id} wolf` }] });
async function keepAll(loot: readonly LootTable[], creatures: readonly Roster[] = [], saved = 5) {
  for (const data of loot) await tableShelf.keep({ id: data.id, title: data.name, saved, data }, null);
  for (const data of creatures) await rosterShelf.keep({ id: data.id, title: data.name, saved, data }, null);
  await Promise.all([tables.find(), rosters.find()]);
}
const inFile = (text: string) => {
  const { dungeons, tables, creatures } = readExport(text)!;
  return { dungeon: readDungeon(dungeons[0].data)!, tables: tables.map(({ data }) => data as LootTable), creatures: creatures.map(({ data }) => data as Roster) };
};
/** A dungeon with a chest that's rolled on a table. */
function rolledOn(from: string): Dungeon {
  const dungeon = newDungeon({ title: 'The drowned mill', width: 10 });
  return { ...dungeon, levels: [writeDetails(addPin(dungeon.levels[0], 5, 'loot'), 1, 'loot', { from })] };
}

it('a dungeon’s file has the lists it uses, and no others', async () => {
  await keepAll([table('Mixed', true, 'A cup'), table('Alone', false, '2 [Gems]'), table('Gems', false, 'A ruby', '[Alone]'), table('Elsewhere', false, 'A spoon'), table('Turned off', true, 'A fork')], [roster('marsh', false), roster('moor', true), roster('hill', false)]);
  const dungeon = { ...rolledOn('Alone'), lists: { marsh: true, 'Turned off': false } };
  // An id's never got a space in it, but nothing here minds.
  const { dungeon: sent, tables: loot, creatures } = inFile(dungeonFile(dungeon, 9));
  expect(loot.map(({ id }) => id).sort()).toEqual(['Alone', 'Gems', 'Mixed']);
  expect(creatures.map(({ id }) => id).sort()).toEqual(['marsh', 'moor']);
  expect([...loot, ...creatures].some(({ mixed }) => mixed)).toBe(false);
  expect(sent.lists).toMatchObject({ Mixed: true, Alone: false, Gems: false, marsh: true, moor: true });
});

it('it’s filled from them in another browser, where nothing else is', async () => {
  await keepAll([table('mixed', true, 'A cup')], [roster('moor', true)]);
  const text = dungeonFile(rolledOn(''), 9);
  anotherBrowser();
  expect(await bringIn(readExport(text)!)).toEqual({ dungeons: 1, tables: 1, rosters: 1, places: 0, same: 0, unread: 0 });
  expect([tables.now().lists[0], rosters.now().lists[0]]).toMatchObject([{ id: 'mixed', mixed: false }, { id: 'moor', mixed: false, rows: [{ name: 'moor wolf' }] }]);
});

it('lists that are here already keep how they’re used, and the newer of each stays', async () => {
  await keepAll([table('mixed', true, 'A cup')], [roster('moor', true)]);
  const text = dungeonFile(rolledOn(''), 9);
  expect(await bringIn(readExport(text)!)).toMatchObject({ dungeons: 1, tables: 0, rosters: 0, same: 2 });
  const newer = { ...table('mixed', false, 'A better cup') };
  expect(await bringIn({ dungeons: [], tables: [{ id: 'mixed', title: '', saved: 99, data: newer }], creatures: [], places: [] })).toMatchObject({ tables: 1, same: 0 });
  expect(tables.now().lists).toEqual([{ ...newer, mixed: true }]);
});

it('Your items has what’s in both, as every browser has one', async () => {
  await keepAll([table(YOUR_ITEMS, true, 'A cup', 'A bell')]);
  const theirs = exportFile([], [{ id: YOUR_ITEMS, title: 'Your items', saved: 3, data: table(YOUR_ITEMS, false, 'A bell', 'A crown') }]);
  expect(await bringIn(readExport(theirs)!)).toMatchObject({ tables: 1 });
  expect(tables.now().lists[0]).toMatchObject({ mixed: true, rows: [{ name: 'A cup' }, { name: 'A bell' }, { name: 'A crown' }] });
  expect(await bringIn(readExport(theirs)!)).toMatchObject({ tables: 0, same: 1 });
});

it('the game master’s own places go with everything else, but not with one dungeon', async () => {
  const flooded = { id: 'flooded', name: 'Flooded mine', base: 'mine', settings: { rough: 100 }, stock: { preset: 'sewers', settings: {} } };
  const text = exportFile([], [], [], [{ id: 'flooded', title: 'Flooded mine', saved: 3, data: flooded }]);
  expect(await bringIn(readExport(text)!)).toMatchObject({ dungeons: 0, places: 1, same: 0 });
  expect(ownPlaces.now().lists).toEqual([flooded]);
  expect(await bringIn(readExport(text)!)).toMatchObject({ places: 0, same: 1 });
  expect(readExport(dungeonFile(rolledOn(''), 9))!.places).toEqual([]);
});

it('what can’t be read is left out', async () => {
  const bad = { id: 'x', title: '', saved: 1, data: { rows: 'none' } };
  expect(await bringIn({ dungeons: [bad], tables: [bad], creatures: [bad], places: [bad] })).toEqual({ dungeons: 0, tables: 0, rosters: 0, places: 0, same: 0, unread: 1 });
});
