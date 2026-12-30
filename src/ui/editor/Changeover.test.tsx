// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Dungeon } from '../../engine/dungeon';
import { addPin, writeDetails } from '../../engine/edit';
import { detailsOf } from '../../engine/pins';
import { BLANK_CREATURE } from '../../engine/stock/rosters';
import * as rules from '../../rules';
// Here from the start, as loading them for the first time can take longer than a test waits.
import '../../rules/dnd-2024';
import '../../rules/other';
import { click, made, openFilled, write } from '../../test/filling';
import { rosters } from '../rosters';
import { tables } from '../tables';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});
afterEach(async () => {
  cleanup();
  await Promise.all([rosters.save(), tables.save()]);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  rosters.forget();
  tables.forget();
});

const group = () => screen.queryByRole('group', { name: 'From the old rules' });
/** Changes the rules, and waits for what's left from the old ones, or for there to be nothing. */
async function change(to: string, left = true) {
  write('Rules', to);
  await waitFor(() => expect(screen.getByRole('button', { name: /Reroll what’s in the rooms|Fill the rooms/ })).toBeEnabled());
  if (left) await waitFor(() => expect(group()).toBeInTheDocument());
}
const lines = () => within(group()!).getAllByRole('listitem').map((line) => line.querySelector('span')!.textContent);
const creatures = ({ levels: [{ pins }] }: Dungeon) => pins.filter(({ kind }) => kind === 'encounter').map((pin) => detailsOf(pin, 'encounter').creatures.map(({ count, name }) => `${count} ${name}`).join(', '));

/** A level with goblins in two places, orcs in one of those, and a potion. */
function camp(): Dungeon {
  const dungeon = made(false);
  let [level] = dungeon.levels;
  const cells = [...level.roomAt.keys()].filter((cell) => level.roomAt[cell] !== 0);
  level = writeDetails(addPin(level, cells[0], 'encounter'), 1, 'encounter', { creatures: [{ count: '3', name: 'goblins', danger: '1/4' }] });
  level = writeDetails(addPin(level, cells[1], 'encounter'), 2, 'encounter', { creatures: [{ count: '1', name: 'goblin', danger: '1/4' }, { count: '2', name: 'orcs', danger: '1/2' }] });
  level = writeDetails(addPin(level, cells[2], 'loot'), 3, 'loot', { items: [{ name: 'potion of invisibility', worth: 'very rare, 20,000 gp', locked: false }] });
  return { ...dungeon, levels: [level] };
}

describe('changing a dungeon’s rules', () => {
  it('lists what the new ones call something else, to swap one at a time', async () => {
    const { saved } = await openFilled(camp());
    expect(group()).not.toBeInTheDocument();
    await change('dnd-2024');
    expect(group()).toHaveTextContent('still from D&D 2014');
    expect(lines()).toEqual(['goblin is now goblin warrior, in 2 places', 'potion of invisibility is rare now', 'orc has nothing by its name']);
    click('Swap goblin');
    expect(lines()).toHaveLength(2);
    expect(group()).toHaveFocus();
    click('Swap potion of invisibility');
    expect(lines()).toEqual(['orc has nothing by its name']);
    click('Leave it as it is');
    expect(group()).not.toBeInTheDocument();
    const dungeon = await saved();
    expect(creatures(dungeon)).toEqual(['3 goblin warriors', '1 goblin warrior, 2 orcs']);
    expect(dungeon).toMatchObject({ rules: 'dnd-2024', was: null });
  });

  it('is all put back by undoing it', async () => {
    const start = camp();
    const { saved } = await openFilled(start);
    await change('dnd-2024');
    click('Swap all 2');
    click('Replace orc');
    expect(group()).not.toBeInTheDocument();
    click('Undo');
    expect(lines()).toEqual(['orc has nothing by its name']);
    click('Undo');
    expect(lines()).toHaveLength(3);
    click('Undo');
    expect(screen.getByLabelText('Rules')).toHaveValue('dnd-2014');
    await waitFor(() => expect(group()).not.toBeInTheDocument());
    expect(await saved()).toEqual(start);
  });

  it('goes to 2024 and back with nothing lost', async () => {
    const start = made(true, 'cave', 7);
    const { saved } = await openFilled(start);
    await change('dnd-2024');
    const swapAll = () => {
      const next = () => group() && within(group()!).queryAllByRole('button', { name: /^Swap (?!all)/ })[0];
      for (let button = next(); button; button = next()) fireEvent.click(button);
    };
    swapAll();
    await change('dnd-2014');
    swapAll();
    expect(group()).not.toBeInTheDocument();
    const { levels, rules } = await saved();
    expect([levels, rules]).toEqual([start.levels, 'dnd-2014']);
  });

  it('opens where something is, and is asked about again when the dungeon’s opened next', async () => {
    const { saved } = await openFilled(camp());
    await change('dnd-2024');
    click('orc');
    expect(screen.getByLabelText('Name, creature 2')).toHaveValue('orcs');
    const dungeon = await saved();
    expect(dungeon.was).toBe('dnd-2014');
    await openFilled(dungeon);
    await waitFor(() => expect(lines()).toHaveLength(3));
  });

  it('to another game’s puts the game master’s creatures in place of D&D’s', async () => {
    const { saved } = await openFilled(camp());
    await change('other');
    expect(lines()).toEqual(['goblin, in 2 places', 'orc', 'potion of invisibility']);
    expect(group()).toHaveTextContent('There’s nothing on your lists of creatures or loot to replace them with yet.');
    expect(screen.queryByRole('button', { name: /^Replace/ })).not.toBeInTheDocument();
    await waitFor(() => expect(rosters.now().keeping).toBe('kept'));
    act(() => rosters.write({ id: 'marsh', name: 'Marsh', mixed: true, places: [], rows: [{ ...BLANK_CREATURE, name: 'reed men', count: '3', danger: 'low' }] }));
    click('Replace all 2');
    expect(lines()).toEqual(['potion of invisibility']);
    expect(creatures(await saved())).toEqual(['3 reed men', '3 reed men']);
  });

  it('says so when the old rules can’t be fetched', async () => {
    const { supplies } = rules;
    const failing = vi.spyOn(rules, 'supplies').mockImplementation((which, money) => (which === 'dnd-2014' ? Promise.reject(new Error('offline')) : supplies(which, money)));
    await openFilled({ ...camp(), rules: 'dnd-2024', was: 'dnd-2014' });
    expect(await screen.findByText(/What’s left from its old rules couldn’t be looked up/)).toBeInTheDocument();
    failing.mockRestore();
    click('Look again');
    await waitFor(() => expect(lines()).toHaveLength(3));
  });
});
