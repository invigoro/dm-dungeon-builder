// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Level } from '../../engine/dungeon';
import { BLANK_ROW, type LootTable } from '../../engine/loot/tables';
import { detailsOf } from '../../engine/pins';
import { BLANK_CREATURE, type Roster } from '../../engine/stock/rosters';
import { rosterShelf, tableShelf } from '../../kit/library';
import { click, kinds, made, openFilled, openPin, pinNames, write } from '../../test/filling';
import { rosters } from '../rosters';
import { tables } from '../tables';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});
afterEach(async () => {
  cleanup();
  await Promise.all([rosters.save(), tables.save()]);
  vi.unstubAllGlobals();
  rosters.forget();
  tables.forget();
});

const marsh: Roster = { id: 'marsh', name: 'Marsh', mixed: false, places: [], rows: [{ ...BLANK_CREATURE, name: 'Old Marrow', danger: 'high' }, { ...BLANK_CREATURE, name: 'reed men', count: '3', danger: 'low' }] };
const drowned: LootTable = { id: 'drowned', name: 'Drowned', mixed: true, places: [], rows: [{ ...BLANK_ROW, name: 'A tooth of my own', worth: '3 shells' }] };
async function keepLists() {
  await rosterShelf.keep({ id: marsh.id, title: marsh.name, saved: 1, data: marsh }, null);
  await tableShelf.keep({ id: drowned.id, title: drowned.name, saved: 1, data: drowned }, null);
}
const creatures = (level: Level) => new Set(kinds(level, 'encounter').flatMap((pin) => detailsOf(pin, 'encounter').creatures.map(({ name }) => name)));
const items = (level: Level) => new Set(kinds(level, 'loot').flatMap((pin) => detailsOf(pin, 'loot').items.map(({ name }) => name)));
/** There's something, and nothing that isn't on a list. Which of them come up is chance. */
function onlyMine(found: ReadonlySet<string>, mine: readonly string[]) {
  expect(found.size).toBeGreaterThan(0);
  expect([...found].filter((name) => !mine.includes(name))).toEqual([]);
}
/** Everything on the page, and in its boxes. */
const onPage = () => [document.body.textContent, ...[...document.querySelectorAll('input, textarea')].flatMap((each) => [(each as HTMLInputElement).value, (each as HTMLInputElement).placeholder, each.getAttribute('aria-label')])].join('\n');

describe('the game master’s lists', () => {
  it('fill a dungeon that asks for nothing else', async () => {
    await keepLists();
    const { saved } = await openFilled(made(false));
    fireEvent.click(await screen.findByRole('button', { name: /^Marsh/ }));
    fireEvent.click(screen.getByLabelText('Use it in this dungeon'));
    fireEvent.click(screen.getByLabelText('Only from these, with none of D&D’s'));
    fireEvent.click(screen.getByLabelText('Only from these, with nothing of D&D’s'));
    click(/Fill the rooms/);
    // Undo reaches what a dungeon uses, though not the lists.
    const { lists, own, levels } = await saved();
    expect([lists, own]).toEqual([{ marsh: true }, { creatures: true, loot: true }]);
    onlyMine(creatures(levels[0]), ['Old Marrow', 'reed men']);
    expect(items(levels[0])).toEqual(new Set(['A tooth of my own']));
  });
});

describe('another game', () => {
  it('is filled from two lists, and says nothing of D&D', async () => {
    await keepLists();
    const { saved } = await openFilled(made(false, 'dungeon', 4, { rules: 'other', money: 'shells' }));
    expect(screen.queryByLabelText('Their level')).not.toBeInTheDocument();
    expect(await screen.findByText(/None of your lists of creatures is in use/)).toBeInTheDocument();
    click(/^Marsh/);
    fireEvent.click(screen.getByLabelText('Use it in this dungeon'));
    expect(screen.queryByText(/None of your lists/)).not.toBeInTheDocument();
    for (const name of ['Traps', 'People, sights and obstacles']) write(name, '100');
    click(/Fill the rooms/);
    const dnd = /D&D|\bDC\b|\bCR\b|\bXP\b|\bgp\b|\bSRD\b|\dd10|Wizards of the Coast|challenge rating|magic item/i;
    const said = () => onPage().replace(/D&D 20\d\d/g, '');
    expect(said()).not.toMatch(dnd);
    expect(screen.getByLabelText('What it comes to')).toHaveTextContent(/Treasure\d+ shells/);
    for (const kind of ['Encounter', 'Loot', 'Trap', 'Challenge'].filter((kind) => pinNames().some((name) => name.startsWith(kind)))) {
      openPin(kind);
      expect(said()).not.toMatch(dnd);
      if (kind === 'Encounter') expect(screen.getByLabelText('How dangerous, creature 1')).toHaveValue('');
      click('All rooms');
    }
    write('Its money', 'pearls');
    const { money, levels } = await saved();
    expect(money).toBe('pearls');
    onlyMine(creatures(levels[0]), ['Old Marrow', 'reed men']);
  });

  it('leaves places to fill in when there are no lists, which can be written in by hand', async () => {
    const { saved } = await openFilled(made(false, 'dungeon', 4, { rules: 'other' }));
    expect(await screen.findByText(/None of your lists of creatures or of loot is in use/)).toBeInTheDocument();
    click(/Fill the rooms/);
    openPin('Encounter');
    expect((screen.getByLabelText('How hard') as HTMLSelectElement).value).not.toBe('');
    write('Name, creature 1', 'A thing with my face');
    const [level] = (await saved()).levels;
    expect(creatures(level)).toEqual(new Set(['A thing with my face']));
    expect(items(level).size).toBe(0);
  });
});
