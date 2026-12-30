import { describe, expect, it } from 'vitest';
import { cellsOf, edgeCode, newLevel, type Level } from './dungeon';
import { addRoom, assignRoom, drawBlock, lock, paint, removeRoom, renumberRoom, resize, setEdges, setWayIn, writeRoom } from './edit';
import { gridOf } from './topology/grid';
import { GRID_KINDS } from './topology/topology';

/** The cells that are locked. */
const locked = (level: Level) => [...level.locked.keys()].filter((cell) => level.locked[cell]);
const unlocked = (level: Level) => lock(level, locked(level), false);

describe.each(GRID_KINDS)('what’s changed by hand, in %ss', (kind) => {
  const empty = newLevel(kind, 12, 10);
  const grid = gridOf(empty);
  const row = [2, 3, 4, 5].map((column) => grid.cell(column, 4));
  const block = grid.block(grid.cell(3, 3), grid.cell(5, 4));

  it('is locked: what’s painted, filled in or drawn', () => {
    const painted = paint(empty, row, 'floor');
    expect(locked(painted)).toEqual(row);
    expect(locked(paint(unlocked(painted), [row[0]], 'solid'))).toEqual([row[0]]);
    expect(locked(drawBlock(empty, block, { ground: 'floor', walls: true, room: true }))).toEqual(block);
    // Nothing's locked by changing nothing.
    const loose = unlocked(painted);
    expect(paint(loose, row, 'floor')).toBe(loose);
  });

  it('locks the whole of a room when any of it changes, but not when it’s renumbered', () => {
    const rooms = unlocked(addRoom(addRoom(paint(empty, [...block, grid.cell(9, 8)], 'floor'), block), [grid.cell(9, 8)]));
    expect(locked(rooms)).toEqual([]);
    expect(locked(paint(rooms, [block[0]], 'water'))).toEqual(block);
    expect(locked(writeRoom(rooms, 1, { notes: 'Mind the step.' }))).toEqual(block);
    expect(locked(removeRoom(rooms, 1))).toEqual(block);
    expect(locked(assignRoom(rooms, [block[0]], 2))).toEqual([...block, grid.cell(9, 8)].sort((a, b) => a - b));
    expect(locked(renumberRoom(rooms, 1, 2))).toEqual([]);
  });

  it('locks both sides of a door', () => {
    const open = unlocked(paint(empty, row, 'floor'));
    const side = Array.from({ length: grid.sides }, (_, side) => side).find((side) => grid.across(row[0], side) === row[1])!;
    const door = setEdges(open, [grid.edge(row[0], side)], 'door');
    expect(locked(door)).toEqual([row[0], row[1]]);
    expect(setEdges(door, [grid.edge(row[0], side)], 'door')).toBe(door);
    expect(door.edges[grid.edge(row[0], side)]).toBe(edgeCode('door'));
  });

  it('includes the way in, but nothing round it', () => {
    const open = unlocked(paint(empty, row, 'floor'));
    const entered = setWayIn(open, row[1]);
    expect(entered.wayIn).toBe(row[1]);
    expect(locked(entered)).toEqual([row[1]]);
    expect(setWayIn(entered, row[1])).toBe(entered);
    expect(setWayIn(entered, grid.cell(0, 0))).toBe(entered);
    expect(setWayIn(entered, -1).wayIn).toBe(-1);
    // Filling it in takes it away.
    expect(paint(entered, [row[1]], 'solid').wayIn).toBe(-1);
  });

  it('stays where it is when the level’s resized', () => {
    const entered = setWayIn(paint(empty, row, 'floor'), row[1]);
    const wider = resize(entered, 20, 14);
    expect(wider.wayIn).toBe(gridOf(wider).cell(3, 4));
    expect(locked(wider)).toHaveLength(row.length);
    expect(resize(entered, 12, 5).wayIn).toBe(row[1]);
  });

  it('keeps a room that’s written in when its cells go, but not one only the generator named', () => {
    const level = addRoom(paint(empty, block, 'floor'), block);
    const made: Level = { ...level, rooms: [{ ...level.rooms[0], name: 'Guardroom', made: true }] };
    expect(paint(made, block, 'solid').rooms).toEqual([]);
    const written = writeRoom(made, 1, { name: 'Old guardroom' });
    expect(written.rooms[0]).not.toHaveProperty('made');
    expect(paint(written, block, 'solid').rooms).toHaveLength(1);
    expect(cellsOf(written, 1)).toEqual(block);
  });
});
