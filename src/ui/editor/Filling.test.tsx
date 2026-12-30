// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as supplying from '../../rules';
import { click, kinds, made, openFilled, pinNames, rooms, write } from '../../test/filling';
import { forgetTables } from '../tables';
import { Editor } from './Editor';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  forgetTables();
});

describe('filling a level', () => {
  it('puts something in its rooms, says what it comes to, and is undone at once', async () => {
    const { saved } = await openFilled(made(false));
    click(/Fill the rooms/);
    expect(pinNames().length).toBeGreaterThan(2);
    const sums = screen.getByLabelText('What it comes to');
    expect(sums).toHaveTextContent(/\d+ encounters?.*(low|moderate|high).*Treasure.*gp/);
    expect(screen.getByText(/Nothing looks wrong/)).toBeInTheDocument();
    click('Undo');
    expect(rooms().querySelector('.pin-item')).toBeNull();
    click('Redo');
    const { levels } = await saved();
    expect(levels[0].stock).toEqual({ preset: 'dungeon', settings: {} });
    expect(levels[0].pins.every((pin) => pin.made)).toBe(true);
  });

  it('is for the party, and as the settings say', async () => {
    const { saved } = await openFilled(made(false));
    write('How many characters', '2');
    write('Their level', '12');
    write('Like a', 'cave');
    for (const name of ['Traps', 'Treasure', 'People, sights and obstacles']) write(name, '0');
    click(/Fill the rooms/);
    const dungeon = await saved();
    expect(dungeon.party).toEqual({ size: 2, level: 12 });
    expect(dungeon.levels[0].stock).toEqual({ preset: 'cave', settings: { traps: 0, treasure: 0, others: 0 } });
    expect(new Set(dungeon.levels[0].pins.map(({ kind }) => kind))).toEqual(new Set(['encounter']));
  });

  it('fills what a reroll makes new, and says nothing of what was only made up', async () => {
    const { saved } = await openFilled(made(true));
    const before = pinNames();
    click(/Reroll the level/);
    expect(pinNames().length).toBeGreaterThan(2);
    expect(pinNames()).not.toEqual(before);
    expect(screen.queryByText(/went with what was there/)).not.toBeInTheDocument();
    // Only the names, and what's in the rooms stays.
    const now = pinNames();
    click('Names');
    expect(pinNames()).toEqual(now);
    expect((await saved()).levels[0].pins.every((pin) => pin.made)).toBe(true);
  });

  it('can be of one room, which keeps what’s the game master’s own', async () => {
    const dungeon = made(true);
    const [level] = dungeon.levels;
    const room = level.rooms.findIndex(({ id }) => level.pins.some((pin) => level.roomAt[pin.cell] === id));
    await openFilled(dungeon);
    fireEvent.click(within(rooms()).getByRole('button', { name: new RegExp(`^${room + 1}\\. `) }));
    const list = () => within(screen.getByRole('list', { name: 'In this room' })).getAllByRole('button');
    const inRoom = () => list().map((pin) => pin.getAttribute('aria-label')!);
    const before = inRoom();
    click(/Reroll what’s in it/);
    expect(inRoom().length).toBeGreaterThan(0);
    expect(inRoom()).not.toEqual(before);
    fireEvent.click(list()[0]);
    write('Title', 'Mine now');
    fireEvent.click(within(screen.getByRole('region', { name: / pin$/ })).getByRole('button', { name: /^\d+\. / }));
    click(/Reroll what’s in it|Fill it/);
    expect(inRoom().some((name) => name.endsWith(': Mine now'))).toBe(true);
    click('All rooms');
    expect(screen.getByText(/^Keeps 1 pin of your own/)).toBeInTheDocument();
    expect(pinNames().length).toBeGreaterThan(2);
  });

  it('goes with a new level, if it’s asked to', async () => {
    const { saved } = await openFilled(made(true));
    click('+ Level');
    expect(screen.getByRole('checkbox', { name: /Fill it/ })).toBeChecked();
    write('Kind of place', 'castle');
    click(/Generate it/);
    expect(screen.getByLabelText('What it comes to')).toHaveTextContent('On every level');
    const { levels } = await saved();
    expect(levels[1].stock).toEqual({ preset: 'castle', settings: {} });
    expect(kinds(levels[1], 'encounter').length).toBeGreaterThan(1);
    expect(kinds(levels[1], 'way')).toHaveLength(1);
  });

  it('can be tried again when the rules can’t be fetched', async () => {
    const failing = vi.spyOn(supplying, 'supplies').mockRejectedValue(new Error('offline'));
    render(<Editor dungeon={made(false)} last={null} onOpen={() => {}} onReload={() => {}} />);
    expect(await screen.findByText(/couldn’t be fetched/)).toBeInTheDocument();
    failing.mockRestore();
    click('Try again');
    await waitFor(() => expect(screen.getByRole('button', { name: /Fill the rooms/ })).toBeEnabled());
  });
});
