// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { edgeCode, newDungeon, NONE, type Dungeon, type Level } from '../../engine/dungeon';
import { wrongWith } from '../../engine/generate/check';
import { generate } from '../../engine/generate/generate';
import { readDungeon } from '../../engine/read';
import { gridOf } from '../../engine/topology/grid';
import type { GridKind, Point } from '../../engine/topology/topology';
import { entry, keep } from '../../kit/library';
import { castle } from '../../presets/castle';
import { dungeon as dungeonPreset } from '../../presets/dungeon';
import { Editor } from './Editor';
import { entryOf } from './saver';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** An editor with a dungeon in it, or an empty level. Nothing has a size here, so the map's at one pixel to a unit. */
async function open(kind: GridKind = 'square', dungeon: Dungeon = newDungeon({ title: 'The drowned mill', kind, width: 12, height: 12 })) {
  const [level] = dungeon.levels;
  const grid = gridOf(level);
  await keep(entryOf(dungeon, 1), null);
  const page = render(<Editor dungeon={dungeon} last={1} onOpen={() => {}} onReload={() => {}} />);
  const map = screen.getByRole('group', { name: 'The map' });
  const press = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', { x, y }: Point, pointerId = 1) => fireEvent[type](map, { pointerId, clientX: x, clientY: y });
  const drag = (...points: Point[]) => {
    press('pointerDown', points[0]);
    for (const point of points.slice(1)) press('pointerMove', point);
    press('pointerUp', points.at(-1)!);
  };
  return {
    grid,
    map,
    press,
    drag,
    /** The middle of a cell. */
    at: (column: number, row: number) => grid.centre(grid.cell(column, row)),
    /** The level, once it's saved. */
    async saved(): Promise<Level> {
      page.unmount();
      await vi.waitFor(async () => expect((await entry(dungeon.id))!.saved).toBeGreaterThan(1));
      return readDungeon((await entry(dungeon.id))!.data)!.levels[0];
    },
  };
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const openCells = (level: Level) => level.ground.filter((ground) => ground !== 0).length;

describe.each(['square', 'hex'] as const)('drawing in %ss', (kind) => {
  it('digs out a room, selects it, and takes what’s written about it', async () => {
    const { drag, at, saved } = await open(kind);
    drag(at(4, 4), at(5, 4), at(6, 4));
    expect(screen.getByRole('region', { name: 'Room 1' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Wheelhouse' } });
    fireEvent.change(screen.getByLabelText('Read aloud'), { target: { value: 'Water drips from the great wheel.' } });
    const level = await saved();
    expect(level.rooms).toMatchObject([{ name: 'Wheelhouse', readAloud: 'Water drips from the great wheel.' }]);
    expect(level.roomAt.filter((room) => room === level.rooms[0].id)).toHaveLength(kind === 'square' ? 3 : 19);
  });

  it('undoes a whole stroke at once, and redoes it', async () => {
    const { drag, at, saved } = await open(kind);
    click('Paint');
    drag(at(2, 2), at(3, 2), at(7, 2));
    click('Undo');
    expect(screen.getByText(/Drag on the map to dig out/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    fireEvent.keyDown(document.body, { key: 'Z', ctrlKey: true, shiftKey: true });
    expect(openCells(await saved())).toBe(6);
  });

  it('puts a door between two open cells, and takes it down again', async () => {
    const { drag, at, grid, saved } = await open(kind);
    click('Paint');
    drag(at(2, 2), at(3, 2));
    fireEvent.keyDown(document.body, { key: 'd' });
    const [from, to] = [at(2, 2), at(3, 2)];
    const between = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    fireEvent.change(screen.getByLabelText('Put up'), { target: { value: 'portcullis' } });
    drag(between);
    drag(between);
    drag(between);
    const level = await saved();
    const cell = grid.cell(2, 2);
    const side = Array.from({ length: grid.topology.cell === 'hex' ? 6 : 4 }, (_, side) => side).find((side) => grid.across(cell, side) === grid.cell(3, 2))!;
    expect(level.edges[grid.edge(cell, side)]).not.toBe(0);
    expect(level.edges.filter((edge) => edge !== 0)).toHaveLength(1);
  });
});

describe('the editor', () => {
  it('gives up a stroke when a second finger comes down', async () => {
    const { press, at } = await open();
    press('pointerDown', at(2, 2), 1);
    press('pointerMove', at(5, 5), 1);
    press('pointerDown', at(8, 8), 2);
    press('pointerUp', at(5, 5), 1);
    press('pointerUp', at(8, 8), 2);
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(screen.getByText(/Drag on the map to dig out/)).toBeInTheDocument();
  });

  it('makes a painted area a room, and opens a room that’s already one', async () => {
    const { drag, at } = await open();
    click('Paint');
    drag(at(2, 2), at(6, 2));
    click('Rooms');
    drag(at(4, 2));
    expect(screen.getByRole('region', { name: 'Room 1' })).toBeInTheDocument();
    click('All rooms');
    drag(at(6, 2));
    expect(screen.getByRole('region', { name: 'Room 1' })).toBeInTheDocument();
  });

  it('adds cells to a room, once one’s chosen', async () => {
    const { drag, at } = await open();
    drag(at(2, 2), at(3, 3));
    click('All rooms');
    click('Paint');
    drag(at(4, 2), at(6, 2));
    click('Rooms');
    fireEvent.change(screen.getByLabelText('Clicking'), { target: { value: 'add' } });
    expect(screen.getByText('Click a room first, to choose it.')).toBeInTheDocument();
    drag(at(2, 2));
    expect(screen.getByText('Adding to 1. Unnamed room.')).toBeInTheDocument();
    drag(at(4, 2), at(6, 2));
    expect(within(screen.getByRole('region', { name: 'Room 1' })).getByText('7 squares')).toBeInTheDocument();
  });

  it('opens a room that’s clicked with nothing in hand, and moves the map when it’s dragged', async () => {
    const { drag, at, map } = await open();
    drag(at(2, 2), at(3, 3));
    click('All rooms');
    fireEvent.keyDown(document.body, { key: 'v' });
    const before = map.querySelector('g[transform]')!.getAttribute('transform');
    drag(at(2, 2), at(4, 4));
    expect(map.querySelector('g[transform]')!.getAttribute('transform')).not.toBe(before);
    expect(screen.queryByRole('region', { name: 'Room 1' })).not.toBeInTheDocument();
    drag(at(4, 4));
    expect(screen.getByRole('region', { name: 'Room 1' })).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByRole('region', { name: 'Room 1' })).not.toBeInTheDocument();
  });

  it('leaves its keys alone while something’s being typed', async () => {
    const { drag, at } = await open();
    drag(at(2, 2), at(3, 3));
    const name = screen.getByLabelText('Name');
    fireEvent.keyDown(name, { key: 'p' });
    fireEvent.keyDown(name, { key: 'z', ctrlKey: true });
    expect(screen.getByRole('button', { name: 'Block' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('region', { name: 'Room 1' })).toBeInTheDocument();
  });

  it('says what’s under the pointer, and how big a block is', async () => {
    const { press, at } = await open();
    press('pointerDown', at(2, 2));
    press('pointerMove', at(5, 3));
    expect(screen.getByText('4 by 2 squares, 20 ft by 10 ft')).toBeInTheDocument();
    press('pointerUp', at(5, 3));
    press('pointerMove', at(2, 2));
    expect(screen.getByText('Square 3, 3 · floor · 1. Unnamed room')).toBeInTheDocument();
  });

  it('removes a room but not its floor, renumbers, and resizes', async () => {
    const { drag, at, saved } = await open();
    drag(at(1, 1), at(2, 2));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Wheelhouse' } });
    drag(at(5, 1), at(6, 2));
    fireEvent.change(screen.getByLabelText('Room'), { target: { value: '1' } });
    click('All rooms');
    expect(screen.getByRole('button', { name: '2. Wheelhouse' })).toBeInTheDocument();
    click('1. Unnamed room');
    click('Remove the room');
    expect(screen.getByRole('button', { name: '1. Wheelhouse' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '6' } });
    click('Resize');
    const level = await saved();
    expect(level).toMatchObject({ width: 6, height: 12 });
    expect(level.rooms).toHaveLength(1);
    expect(openCells(level)).toBe(6);
  });
});

describe('generating', () => {
  const generated = (preset = dungeonPreset) => {
    const dungeon = newDungeon({ title: 'The old keep', width: 30 });
    return { ...dungeon, levels: [generate(dungeon.levels[0], { preset, seed: 4 })] };
  };
  const roomNames = () => within(screen.getByRole('list', { name: 'Rooms' })).getAllByRole('button').map((button) => button.textContent);

  it('fills in round what’s been drawn, says what it keeps, and is undone at once', async () => {
    const { drag, at, saved } = await open();
    drag(at(4, 4), at(6, 6));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Wheelhouse' } });
    click('All rooms');
    expect(screen.getByText(/^Keeps 1 room, locked/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Kind of place'), { target: { value: 'cave' } });
    click(/Generate/);
    expect(screen.getByRole('button', { name: /Reroll the level/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Wheelhouse/ })).toBeInTheDocument();
    click('Undo');
    expect(roomNames()).toEqual(['1. Wheelhouse']);
    click('Redo');
    const level = await saved();
    expect(level.recipe?.preset).toBe('cave');
    expect(wrongWith(level)).toEqual([]);
  });

  it('uses the settings it’s given, and remembers them', async () => {
    const { saved } = await open('square', generated());
    fireEvent.change(screen.getByLabelText('Doors'), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText('Secret doors'), { target: { value: '0' } });
    click(/Reroll the level/);
    click('Back to the dungeon’s own');
    expect(screen.getByLabelText('Doors')).toHaveValue(String(dungeonPreset.settings.doors));
    const level = await saved();
    expect(level.recipe).toEqual({ preset: 'dungeon', settings: { doors: 0, secret: 0 } });
    // Some levels need thin walls between rooms and some don't, but none has a door.
    expect([...new Set(level.edges)].filter((edge) => edge !== NONE && edge !== edgeCode('wall'))).toEqual([]);
  });

  it('opens a level that’s been generated to look at, not to draw on', async () => {
    const { map } = await open('square', generated(castle));
    expect(screen.getByRole('button', { name: 'Select' })).toHaveAttribute('aria-pressed', 'true');
    expect(map).toHaveClass('grass');
    expect(within(map).getByText('The way in')).toBeInTheDocument();
  });

  it('rerolls only the names, or only one room', async () => {
    const dungeon = generated();
    await open('square', dungeon);
    const before = roomNames();
    click('Names');
    expect(roomNames()).toHaveLength(before.length);
    expect(roomNames()).not.toEqual(before);
    fireEvent.click(within(screen.getByRole('list', { name: 'Rooms' })).getAllByRole('button')[2]);
    click(/Reroll this room/);
    expect(screen.getByRole('region', { name: 'Room 3' })).toBeInTheDocument();
  });

  it('won’t reroll what’s locked', async () => {
    const dungeon = generated();
    const { grid, drag } = await open('square', dungeon);
    fireEvent.click(within(screen.getByRole('list', { name: 'Rooms' })).getAllByRole('button')[0]);
    fireEvent.click(screen.getByLabelText('Locked'));
    expect(screen.getByRole('button', { name: /Reroll this room/ })).toBeDisabled();
    const level = dungeon.levels[0];
    const cell = level.roomAt.indexOf(level.rooms[0].id);
    // Choosing it moved the map to it. This puts it back.
    fireEvent.keyDown(document.body, { key: 'f' });
    fireEvent.keyDown(document.body, { key: 'g' });
    drag(grid.centre(cell));
    expect(screen.getByText('Everything there is locked, so nothing’s changed.')).toBeInTheDocument();
    click('All rooms');
    click('Unlock them all');
    expect(screen.queryByText(/^Keeps/)).not.toBeInTheDocument();
  });

  it('rerolls an area that’s dragged across', async () => {
    const dungeon = generated();
    const { at, drag, saved } = await open('square', dungeon);
    fireEvent.keyDown(document.body, { key: 'g' });
    drag(at(2, 2), at(12, 12));
    const level = await saved();
    expect(wrongWith(level)).toEqual([]);
    expect(level.ground).not.toEqual(dungeon.levels[0].ground);
    // Far from it, nothing's moved.
    const corner = [...level.ground.keys()].filter((cell) => level.ground[cell] !== 0 && dungeon.levels[0].roomAt[cell] === 0 && cell > 30 * 26);
    for (const cell of corner) expect(dungeon.levels[0].ground[cell]).not.toBe(0);
  });

  it('saves what’s waiting when it’s closed, and says nothing to a page that’s gone', async () => {
    const dungeon = newDungeon({ title: 'The drowned mill', width: 12 });
    const { saved } = await open('square', dungeon);
    fireEvent.change(screen.getByLabelText('The dungeon’s title'), { target: { value: 'The drowned milk' } });
    const saving = saved();
    // Any word of it now would fail, as there's no window to put it in.
    vi.stubGlobal('window', undefined);
    await saving;
    expect((await entry(dungeon.id))?.title).toBe('The drowned milk');
  });

  it('puts the way in where it’s clicked, and says what can’t be reached from it', async () => {
    const { drag, at } = await open();
    drag(at(1, 1), at(2, 2));
    click('All rooms');
    expect(screen.getByText(/no way in yet/)).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: 'b' });
    drag(at(6, 6), at(7, 7));
    click('All rooms');
    fireEvent.keyDown(document.body, { key: 'w' });
    drag(at(1, 1));
    expect(roomNames()).toEqual(['1. Unnamed room', '2. Unnamed room · can’t be reached']);
    drag(at(1, 1));
    expect(screen.getByText(/no way in yet/)).toBeInTheDocument();
  });
});
