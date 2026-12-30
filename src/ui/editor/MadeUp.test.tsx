// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Level } from '../../engine/dungeon';
import { addPin, writeDetails } from '../../engine/edit';
import { detailsOf, type Item } from '../../engine/pins';
import { tableShelf } from '../../kit/library';
import { click, made, openFilled, openPin, write } from '../../test/filling';
import { forgetTables, saveTables } from '../tables';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  forgetTables();
});

describe('a pin that’s been made up', () => {
  it('is locked, rerolled, or made the game master’s by changing it', async () => {
    const dungeon = made(true);
    const { saved } = await openFilled(dungeon);
    openPin('Encounter');
    fireEvent.click(screen.getByLabelText('Locked'));
    expect(screen.getByRole('button', { name: /Reroll it/ })).toBeDisabled();
    click('All rooms');
    expect(screen.getByText(/^Keeps 1 that you’ve locked/)).toBeInTheDocument();
    click(/Reroll what’s in the rooms/);
    click('Unlock what was made up');
    expect(screen.queryByText(/that you’ve locked/)).not.toBeInTheDocument();

    openPin('Encounter');
    const names = () => screen.getAllByLabelText(/^Name, creature/).map((input) => (input as HTMLInputElement).value).join();
    const seen = new Set([names()]);
    for (let i = 0; i < 6; i++) {
      click(/Reroll it/);
      seen.add(names());
    }
    expect(seen.size).toBeGreaterThan(1);
    write('Notes', 'They know the duke.');
    expect(screen.queryByLabelText('Locked')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Make up another/ })).toBeInTheDocument();
    const { levels } = await saved();
    expect(levels[0].pins.filter((pin) => !pin.made)).toMatchObject([{ kind: 'encounter', notes: 'They know the duke.' }]);
  });
});

/** An editor with one pin open in it: the game master's own, with something in it. */
async function withPin(kind: 'encounter' | 'loot' | 'trap', change: (level: Level) => Level = (level) => level) {
  const dungeon = made(false);
  const [level] = dungeon.levels;
  const cell = level.roomAt.indexOf(level.rooms[2].id);
  const page = await openFilled({ ...dungeon, levels: [change(addPin(level, cell, kind))] });
  openPin({ encounter: 'Encounter', loot: 'Loot', trap: 'Trap' }[kind]);
  return page;
}

describe('an encounter', () => {
  it('fills in what it knows of a creature, and works out how hard it is', async () => {
    const { saved } = await withPin('encounter');
    write('Name, creature 1', 'Goblins');
    expect(screen.getByLabelText('Challenge rating, creature 1')).toHaveValue('1/4');
    write('How many, creature 1', '6');
    expect(screen.getByText(/^300 XP between 4 characters of level 3/)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Low, worked out' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'goblin' })).toHaveAttribute('href', expect.stringContaining('.pdf#page='));
    // A different creature has a different rating, unless the game master's given it one of their own.
    write('Name, creature 1', 'ogres');
    expect(screen.getByLabelText('Challenge rating, creature 1')).toHaveValue('2');
    expect(screen.getByRole('option', { name: 'More than high, worked out' })).toBeInTheDocument();
    write('Challenge rating, creature 1', '3');
    write('Name, creature 1', 'goblin');
    expect(screen.getByLabelText('Challenge rating, creature 1')).toHaveValue('3');
    write('Name, creature 2', 'Old Marrow');
    expect(screen.getByText(/^Give each a number and a challenge rating/)).toBeInTheDocument();
    const { levels } = await saved();
    expect(detailsOf(levels[0].pins[0], 'encounter').creatures).toEqual([{ count: '6', name: 'goblin', danger: '3' }, { count: '', name: 'Old Marrow', danger: '' }]);
  });

  it('is made up in a blank pin', async () => {
    await withPin('encounter');
    click(/Make one up/);
    expect((screen.getByLabelText('Name, creature 1') as HTMLInputElement).value).not.toBe('');
    expect((screen.getByLabelText('What they’re doing') as HTMLTextAreaElement).value).not.toBe('');
  });
});

describe('loot', () => {
  const items: Item[] = [{ name: 'The Marrow crown', worth: '500 gp', locked: false }, { name: 'A silver mirror', worth: '40 gp', locked: false }];
  const withItems = (level: Level) => writeDetails(level, 1, 'loot', { items });

  it('is locked, swapped and added to a thing at a time', async () => {
    const { saved } = await withPin('loot', withItems);
    click('Lock item 1');
    expect(screen.getByRole('button', { name: 'Reroll item 1' })).toBeDisabled();
    click('Reroll item 2');
    expect(screen.getByLabelText('Name, item 2')).not.toHaveValue('A silver mirror');
    click(/One more/);
    expect(screen.getByLabelText('Name, item 3')).not.toHaveValue('');
    click(/Make up another/);
    expect(screen.getByLabelText('Name, item 1')).toHaveValue('The Marrow crown');
    const [first] = detailsOf((await saved()).levels[0].pins[0], 'loot').items;
    expect(first).toEqual({ ...items[0], locked: true });
  });

  it('fills in what a magic item’s worth, and says where it’s from', async () => {
    await withPin('loot');
    write('Name, item 1', 'Bag of holding');
    expect(screen.getByLabelText('Worth, item 1')).toHaveValue('uncommon, 400 gp');
    expect(screen.getByRole('link', { name: 'bag of holding' })).toBeInTheDocument();
  });

  it('is kept in Your items, and rolled on a table', async () => {
    const mine = { id: 'mine', name: 'Teeth', mixed: false, rows: [{ weight: '', name: 'A tooth of my own', worth: '3 gp' }] };
    await tableShelf.keep({ id: 'mine', title: 'Teeth', saved: 1, data: mine }, null);
    const { saved } = await withPin('loot', withItems);
    click('Keep item 1 in Your items');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Keep item 1 in Your items' })).toHaveAttribute('aria-pressed', 'true'));
    await saveTables();
    expect((await tableShelf.entry('your-items'))?.data).toMatchObject({ mixed: true, rows: [{ name: 'The Marrow crown', worth: '500 gp' }] });
    write('Rolled on', 'mine');
    click(/One more/);
    expect(screen.getByLabelText('Name, item 3')).toHaveValue('A tooth of my own');
    click(/Make up another/);
    expect(screen.getByLabelText('Name, item 1')).toHaveValue('A tooth of my own');
    expect(detailsOf((await saved()).levels[0].pins[0], 'loot').from).toBe('mine');
  });
});
