// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newDungeon, type Level } from '../../engine/dungeon';
import { addPin, drawBlock, paint, setEdges, setWayIn, withLevel, writeRoom } from '../../engine/edit';
import { readDungeon } from '../../engine/read';
import { gridOf } from '../../engine/topology/grid';
import type { GridKind, Point } from '../../engine/topology/topology';
import { entry, keep } from '../../kit/library';
import { unpack } from '../../kit/packing';
import { newPuzzleLink } from '../../sisters/daedalus';
import { steleLink } from '../../sisters/stele';
import { Editor } from './Editor';
import { entryOf } from './saver';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** An editor with two rooms side by side, a locked door between them, entered from the first. */
async function open(kind: GridKind = 'square', change: (level: Level) => Level = (level) => level) {
  const empty = newDungeon({ title: 'The drowned mill', kind, width: 14, height: 10 });
  const grid = gridOf(empty.levels[0]);
  const cells = (from: number, to: number) => [3, 4, 5].flatMap((row) => Array.from({ length: to - from + 1 }, (_, i) => grid.cell(from + i, row)));
  const dungeon = withLevel(empty, empty.levels[0].id, (level) => {
    const options = { ground: 'floor', walls: true, room: true } as const;
    const drawn = writeRoom(writeRoom(drawBlock(drawBlock(level, cells(2, 5), options), cells(6, 9), options), 1, { name: 'Wheelhouse' }), 2, { name: 'Grain store' });
    const side = Array.from({ length: grid.sides }, (_, side) => side).find((side) => grid.across(grid.cell(5, 4), side) === grid.cell(6, 4))!;
    return change(setWayIn(setEdges(drawn, [grid.edge(grid.cell(5, 4), side)], 'locked-door'), grid.cell(2, 3)));
  });
  await keep(entryOf(dungeon, 1), null);
  const page = render(<Editor dungeon={dungeon} last={1} onOpen={() => {}} onReload={() => {}} />);
  const map = screen.getByRole('group', { name: 'The map' });
  const press = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', { x, y }: Point, more = {}) => fireEvent[type](map, { pointerId: 1, clientX: x, clientY: y, ...more });
  return {
    grid,
    map,
    press,
    drag(...points: Point[]) {
      press('pointerDown', points[0]);
      for (const point of points.slice(1)) press('pointerMove', point);
      press('pointerUp', points.at(-1)!);
    },
    at: (column: number, row: number) => grid.centre(grid.cell(column, row)),
    /** The middle of the edge between two cells. */
    between: (one: number, other: number, row: number) => ({ x: (grid.centre(grid.cell(one, row)).x + grid.centre(grid.cell(other, row)).x) / 2, y: grid.centre(grid.cell(one, row)).y }),
    async saved(): Promise<Level> {
      page.unmount();
      await vi.waitFor(async () => expect((await entry(dungeon.id))!.saved).toBeGreaterThan(1));
      return readDungeon((await entry(dungeon.id))!.data)!.levels[0];
    },
  };
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
/** Opens a pin from the list of rooms, and then puts the map back, as that moves to it. */
const openPin = (name: string) => {
  fireEvent.click(within(screen.getByRole('list', { name: 'Rooms' })).getByRole('button', { name }));
  key('f');
};
const write = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const key = (key: string) => fireEvent.keyDown(document.body, { key });
const onMap = (map: HTMLElement) => within(map).queryAllByRole('button').map((pin) => pin.getAttribute('aria-label'));

describe.each(['square', 'hex'] as const)('pins on %ss', (kind) => {
  it('are put down, written in, and kept', async () => {
    const { drag, at, map, saved } = await open(kind);
    key('i');
    click('Trap');
    drag(at(3, 4));
    expect(screen.getByRole('region', { name: 'Trap pin' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveFocus();
    write('Title', 'Swinging blade');
    write('What it does', 'A blade swings from the ceiling.');
    expect(onMap(map)).toEqual(['Trap: Swinging blade']);
    click('1. Wheelhouse');
    expect(within(screen.getByRole('list', { name: 'In this room' })).getByRole('button', { name: 'Trap: Swinging blade' })).toBeInTheDocument();
    const level = await saved();
    expect(level.pins).toMatchObject([{ kind: 'trap', cell: gridOf(level).cell(3, 4), title: 'Swinging blade', more: { trap: { does: 'A blade swings from the ceiling.' } } }]);
  });

  it('open when they’re clicked, and move when they’re dragged', async () => {
    const { drag, press, at, map, saved } = await open(kind, (level) => addPin(level, gridOf(level).cell(3, 4), 'loot'));
    key('v');
    drag(at(3, 4));
    expect(screen.getByRole('region', { name: 'Loot pin' })).toBeInTheDocument();
    expect(map).toHaveClass('panning');
    // A shaky click doesn't move it, and nor does a finger, unless it's open.
    click('All rooms');
    drag(at(3, 4), { x: at(3, 4).x + 3, y: at(3, 4).y });
    click('All rooms');
    press('pointerDown', at(3, 4), { pointerType: 'touch' });
    press('pointerMove', at(4, 5), { pointerType: 'touch' });
    press('pointerUp', at(4, 5), { pointerType: 'touch' });
    expect(screen.queryByRole('region', { name: 'Loot pin' })).not.toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: 'f' });
    drag(at(3, 4), at(5, 4), at(8, 5));
    expect(screen.getByRole('region', { name: 'Loot pin' })).toHaveTextContent('In 2. Grain store');
    expect((await saved()).pins[0].cell).toBe(gridOf({ kind, width: 14, height: 10 }).cell(8, 5));
  });
});

describe('pins', () => {
  it('open from the keyboard, are removed with Delete, and come back', async () => {
    const { map } = await open('square', (level) => addPin(level, gridOf(level).cell(3, 4), 'note'));
    fireEvent.keyDown(within(map).getByRole('button', { name: 'Note: Unnamed note' }), { key: 'Enter' });
    expect(screen.getByRole('region', { name: 'Note pin' })).toBeInTheDocument();
    key('Delete');
    expect(onMap(map)).toEqual([]);
    click('Undo');
    expect(onMap(map)).toEqual(['Note: Unnamed note']);
  });

  it('are copied, as often as they’re wanted, until Escape', async () => {
    const { drag, at, map } = await open('square', (level) => addPin(level, gridOf(level).cell(3, 4), 'encounter'));
    openPin('Encounter: Unnamed encounter');
    write('Name, creature 1', 'wolves');
    write('How many, creature 1', '3');
    click('Copy');
    expect(screen.getByRole('button', { name: 'Copies of “3 wolves”' })).toBeInTheDocument();
    drag(at(7, 4));
    drag(at(8, 4));
    expect(onMap(map)).toEqual(Array(3).fill('Encounter: 3 wolves'));
    key('Escape');
    drag(at(8, 5));
    expect(onMap(map)).toHaveLength(4);
    expect(onMap(map).at(-1)).toBe('Encounter: Unnamed encounter');
  });

  it('list what’s in them a line at a time', async () => {
    const { saved } = await open('square', (level) => addPin(level, gridOf(level).cell(3, 4), 'loot'));
    openPin('Loot: Unnamed loot');
    const line = (n: number) => screen.getByLabelText(`Name, item ${n}`);
    write('Name, item 1', 'Silver cup');
    write('Name, item 2', 'Bent spoon');
    write('Name, item 3', 'Pearl');
    click('Remove item 2');
    expect(line(2)).toHaveValue('Pearl');
    fireEvent.keyDown(line(2), { key: 'Enter' });
    expect(line(3)).toHaveFocus();
    expect((await saved()).pins[0].more.loot?.items).toEqual([{ name: 'Silver cup', worth: '', locked: false }, { name: 'Pearl', worth: '', locked: false }]);
  });

  it('are added from a room, where there’s space', async () => {
    const { map } = await open('square', (level) => paint(level, [3, 4].flatMap((row) => [2, 3, 4, 5].map((column) => gridOf(level).cell(column, row))), 'solid'));
    click(/^1\. Wheelhouse/);
    for (let i = 0; i < 4; i++) {
      write('Kind of pin to add', 'feature');
      click('Add it here');
      click('1. Wheelhouse');
    }
    expect(onMap(map)).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Add it here' })).toBeDisabled();
  });

  it('are searched, and shown by kind', async () => {
    const { map } = await open('square', (level) => addPin(addPin(level, gridOf(level).cell(3, 4), 'trap'), 0, 'note'));
    const rooms = () => within(screen.getByRole('list', { name: 'Rooms' })).queryAllByRole('button').map((button) => button.textContent);
    expect(rooms()).toEqual(['1. Wheelhouse', 'Unnamed trap', '2. Grain store']);
    expect(within(screen.getByRole('list', { name: 'Not in any room' })).getAllByRole('button')).toHaveLength(1);
    write('Search the rooms and pins', 'GRAIN');
    expect(rooms()).toEqual(['2. Grain store']);
    expect(screen.getByText(/Found 1 room\./)).toBeInTheDocument();
    write('Search the rooms and pins', '');
    click('Trap, 1');
    expect(rooms()).toEqual(['1. Wheelhouse', 'Unnamed trap']);
    expect(within(map).getByRole('button', { name: 'Note: Unnamed note' })).toHaveClass('faint');
    write('Search the rooms and pins', 'dragon');
    expect(screen.getByText(/Nothing’s like that/)).toBeInTheDocument();
    click('Show everything');
    expect(rooms()).toHaveLength(3);
  });

  it('open doors, and the check says when one’s shut in behind its own', async () => {
    const { drag, between, saved } = await open('square', (level) => addPin(level, gridOf(level).cell(8, 4), 'loot'));
    expect(screen.getByText('1 thing to look at')).toBeInTheDocument();
    click('The loot in room 2 has nothing written about it.');
    key('f');
    write('Title', 'Iron key');
    click('Choose doors');
    drag(between(3, 4, 4));
    drag(between(5, 6, 4));
    expect(screen.getByText('Opens 1 door')).toBeInTheDocument();
    click('Done');
    click('All rooms');
    expect(screen.getByRole('button', { name: '“Iron key” is behind the door it opens.' })).toBeInTheDocument();
    expect((await saved()).pins[0].opens).toHaveLength(1);
  });

  it('go with a reroll only once they’ve been let go, and it says so', async () => {
    const { map } = await open('square', (level) => addPin(level, gridOf(level).cell(3, 4), 'trap'));
    click(/Generate/);
    expect(onMap(map)).toHaveLength(1);
    click('Unlock them all');
    click(/Reroll the level/);
    expect(onMap(map)).toEqual([]);
    expect(screen.getByText('A pin went with what was there. Undo brings it back.')).toBeInTheDocument();
  });
});

describe('puzzles and inscriptions', () => {
  const holds = async (name: string) => {
    const link = await waitFor(() => {
      const href = screen.getByRole('link', { name }).getAttribute('href');
      expect(href).toBeTruthy();
      return href!;
    });
    return { link, data: await unpack(link.slice(link.indexOf('=') + 1)) };
  };

  it('go to Daedalus with their words and the room’s size, and come back with its links', async () => {
    const copied = vi.fn(async () => {});
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: copied } });
    const { saved } = await open('square', (level) => addPin(level, gridOf(level).cell(3, 4), 'puzzle'));
    openPin('Puzzle: Unnamed puzzle');
    write('Kind of puzzle', 'trapped-floor');
    write('Read aloud', 'Tiles, some of them loose.');
    await waitFor(async () => expect((await holds('Make it in Daedalus')).data).toEqual({ v: 1, kind: 'trapped-floor', data: { v: 1, words: { title: '', intro: 'Tiles, some of them loose.' }, width: 4, height: 3 } }));
    write('Paste a link from Daedalus', 'the password');
    expect(await screen.findByText(/isn’t a link to anything made in Daedalus/)).toBeInTheDocument();
    const maker = await newPuzzleLink('maze', { title: 'The hedge gate', intro: '' });
    const player = maker.replace('#m=', '#p=');
    write('Paste a link from Daedalus', `[The hedge gate](${player})`);
    expect(await screen.findByRole('link', { name: 'See it as a player' })).toHaveAttribute('href', player);
    write('Paste a link from Daedalus', maker);
    expect(await screen.findByRole('link', { name: 'Change it in Daedalus' })).toHaveAttribute('href', maker);
    expect(screen.getByLabelText('Title')).toHaveValue('The hedge gate');
    expect(screen.getByLabelText('Kind of puzzle')).toHaveValue('maze');
    click('Copy the player link');
    expect(await screen.findByText(/^Copied/)).toBeInTheDocument();
    expect(copied).toHaveBeenCalledWith(player);
    expect((await saved()).pins[0].more.puzzle).toEqual({ puzzle: 'maze', maker, player });
  });

  it('go to Stele as they’re described, and come back as they were left', async () => {
    const { saved } = await open('square', (level) => addPin(level, gridOf(level).cell(3, 4), 'inscription'));
    openPin('Inscription: Unnamed inscription');
    write('What’s written', 'Turn back');
    write('On', 'bronze');
    write('Lettering', 'futhorc');
    await waitFor(async () => expect((await holds('Open in Stele')).data).toMatchObject({ medium: 'bronze', blocks: [{ text: 'Turn back', script: 'futhorc' }] }));
    const carved = await steleLink({ words: 'Turn back, or pay', material: 'slate', lettering: '' });
    write('Paste a link from Stele', carved);
    await waitFor(() => expect(screen.getByLabelText('What’s written')).toHaveValue('Turn back, or pay'));
    expect((await holds('Open in Stele')).link).toBe(carved);
    write('What’s written', 'Turn back now');
    expect(await screen.findByText(/What’s written in Stele is different now/)).toBeInTheDocument();
    click('Forget how it looks');
    await waitFor(async () => expect((await holds('Open in Stele')).data).toMatchObject({ medium: 'slate', blocks: [{ text: 'Turn back now' }] }));
    expect((await saved()).pins[0].more.inscription).toEqual({ words: 'Turn back now', material: 'slate', lettering: '', carved: '' });
  });

  it('never follow a link that only says it’s to them', async () => {
    await open('square', (level) => {
      const pinned = addPin(level, gridOf(level).cell(3, 4), 'puzzle');
      return { ...pinned, pins: [{ ...pinned.pins[0], more: { puzzle: { puzzle: 'maze', maker: 'https://example.com/#m=a', player: 'https://example.com/#p=a' } } }] };
    });
    openPin('Puzzle: Unnamed puzzle');
    expect(screen.queryByRole('link', { name: 'See it as a player' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Change it in Daedalus' })).not.toBeInTheDocument();
  });
});
