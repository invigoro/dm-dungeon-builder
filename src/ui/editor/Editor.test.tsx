// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newDungeon, type Level } from '../../engine/dungeon';
import { readDungeon } from '../../engine/read';
import { gridOf } from '../../engine/topology/grid';
import type { GridKind, Point } from '../../engine/topology/topology';
import { entry, keep } from '../../kit/library';
import { Editor } from './Editor';
import { entryOf } from './saver';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** An editor with an empty level. Nothing has a size here, so the map's at one pixel to a unit. */
async function open(kind: GridKind = 'square') {
  const dungeon = newDungeon({ title: 'The drowned mill', kind, width: 12, height: 12 });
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
