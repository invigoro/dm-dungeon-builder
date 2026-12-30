import { describe, expect, it } from 'vitest';
import { cellsOf, edgeCode, groundCode, newDungeon, newLevel, NONE, SOLID, type Level } from './dungeon';
import { addRoom, assignRoom, drawBlock, newRoomId, paint, removeRoom, renumberRoom, resize, setEdges, withLevel, writeRoom } from './edit';
import { areaRound } from './paths';
import { gridOf } from './topology/grid';
import { GRID_KINDS } from './topology/topology';

const FLOOR = groundCode('floor');
const WALL = edgeCode('wall');
const DOOR = edgeCode('door');

/** The edges between a room's cells and any open cell outside it. */
function wayIns(level: Level, id: number): number[] {
  const grid = gridOf(level);
  return cellsOf(level, id).flatMap((cell) =>
    Array.from({ length: grid.sides }, (_, side) => [grid.edge(cell, side), grid.across(cell, side)])
      .filter(([edge, other]) => edge >= 0 && level.roomAt[other] !== id && level.ground[other] !== SOLID)
      .map(([edge]) => edge),
  );
}

describe.each(GRID_KINDS)('editing a level of %s cells', (kind) => {
  const empty = newLevel(kind, 12, 10);
  const grid = gridOf(empty);
  const at = (column: number, row: number) => gridOf(empty).cell(column, row);
  const row = [at(2, 4), at(3, 4), at(4, 4), at(5, 4)];

  it('paints ground, leaving the level it was given alone', () => {
    const level = paint(empty, row, 'water');
    expect(row.map((cell) => level.ground[cell])).toEqual(row.map(() => groundCode('water')));
    expect(level.ground.filter((ground) => ground !== SOLID)).toHaveLength(4);
    expect(empty.ground.every((ground) => ground === SOLID)).toBe(true);
  });

  it('gives back the same level when nothing changes, and shares what didn’t', () => {
    const level = paint(empty, row, 'floor');
    expect(paint(level, row, 'floor')).toBe(level);
    expect(paint(level, [], 'lava')).toBe(level);
    const wetter = paint(level, [row[0]], 'water');
    expect(wetter.edges).toBe(level.edges);
    expect(wetter.roomAt).toBe(level.roomAt);
    expect(setEdges(level, [], 'wall')).toBe(level);
    const dungeon = { ...newDungeon(), levels: [level] };
    expect(withLevel(dungeon, level.id, (each) => each)).toBe(dungeon);
    expect(withLevel(dungeon, level.id, () => wetter).levels[0]).toBe(wetter);
  });

  it('puts doors only between open cells', () => {
    const level = paint(empty, row, 'floor');
    const between = grid.edge(row[1], 0);
    const outside = grid.edge(row[1], 1);
    const doored = setEdges(level, [between, outside], 'door');
    expect(doored.edges[between]).toBe(DOOR);
    expect(doored.edges[outside]).toBe(NONE);
    expect(setEdges(doored, [between], 'none').edges[between]).toBe(NONE);
  });

  it('clears the doors and the room of a cell that’s filled in', () => {
    const level = setEdges(addRoom(paint(empty, row, 'floor'), row), [grid.edge(row[0], 0), grid.edge(row[2], 0)], 'door');
    const filled = paint(level, [row[1]], 'solid');
    expect(filled.edges[grid.edge(row[0], 0)]).toBe(NONE);
    expect(filled.edges[grid.edge(row[2], 0)]).toBe(DOOR);
    expect(cellsOf(filled, 1)).toEqual([row[0], row[2], row[3]]);
  });

  it('draws a block with walls round it, as a room, and keeps the doors already there', () => {
    const hall = paint(empty, grid.block(at(4, 4), at(5, 4)), 'floor');
    const block = grid.block(at(6, 4), at(7, 4));
    const level = drawBlock(hall, block, { ground: 'floor', walls: true, room: true });
    expect(cellsOf(level, 1)).toEqual(block);
    const ways = wayIns(level, 1);
    expect(ways.length).toBeGreaterThan(0);
    expect(ways.every((edge) => level.edges[edge] === WALL)).toBe(true);
    // Nothing's left on the edges inside it.
    const inside = new Set(block);
    level.edges.forEach((edge, i) => {
      const { cell, other } = grid.edgeAt(i);
      if (inside.has(cell) && inside.has(other)) expect(edge).toBe(NONE);
    });
    const doored = setEdges(level, [ways[0]], 'door');
    expect(drawBlock(doored, block, { ground: 'planks', walls: true, room: false }).edges[ways[0]]).toBe(DOOR);
  });

  it('draws a block without walls or a room, for a pool in the middle of one', () => {
    const block = grid.block(at(5, 5), at(7, 5));
    const level = drawBlock(empty, block, { ground: 'floor', walls: true, room: true });
    const pool = drawBlock(level, [at(5, 5)], { ground: 'water', walls: false, room: false });
    expect(pool.ground[at(5, 5)]).toBe(groundCode('water'));
    expect(pool.edges).toBe(level.edges);
    expect(pool.roomAt).toBe(level.roomAt);
  });

  it('fills a block in with solid ground, whatever else is asked for', () => {
    const block = grid.block(at(5, 5), at(7, 5));
    const level = drawBlock(empty, block, { ground: 'floor', walls: true, room: true });
    const filled = drawBlock(level, block, { ground: 'solid', walls: true, room: true });
    expect(filled.ground.every((ground) => ground === SOLID)).toBe(true);
    expect(filled.edges.every((edge) => edge === NONE)).toBe(true);
    // The room said nothing, so it goes too.
    expect(filled.rooms).toEqual([]);
  });

  it('keeps a room that says something when its last cell is filled in', () => {
    const level = writeRoom(addRoom(paint(empty, row, 'floor'), row), 1, { notes: 'The altar turns.' });
    const filled = paint(level, row, 'solid');
    expect(filled.rooms.map((room) => room.notes)).toEqual(['The altar turns.']);
    expect(cellsOf(filled, 1)).toEqual([]);
  });

  it('fills an area out to its walls and doors, and to other rooms', () => {
    const level = setEdges(paint(empty, row, 'floor'), [grid.edge(row[2], 0)], 'door');
    expect(areaRound(level, row[0])).toEqual(row.slice(0, 3));
    expect(areaRound(level, row[3])).toEqual([row[3]]);
    expect(areaRound(level, at(0, 0))).toEqual([]);
    expect(areaRound(level, -1)).toEqual([]);
    const roomed = addRoom(level, [row[1]]);
    expect(areaRound(roomed, row[0])).toEqual([row[0]]);
    expect(areaRound(roomed, row[1])).toEqual([]);
  });

  it('adds cells to a room and takes them away, but never solid ones', () => {
    const level = addRoom(paint(empty, row, 'floor'), row.slice(0, 2));
    const grown = assignRoom(level, [row[2], at(0, 0)], 1);
    expect(cellsOf(grown, 1)).toEqual(row.slice(0, 3));
    expect(cellsOf(assignRoom(grown, [row[0]], 0), 1)).toEqual(row.slice(1, 3));
    expect(assignRoom(level, row, 7)).toBe(level);
  });

  it('makes a room only of open cells, taking them from the room they were in', () => {
    expect(addRoom(empty, row)).toBe(empty);
    const level = addRoom(addRoom(paint(empty, row, 'floor'), row), row.slice(0, 2));
    expect(cellsOf(level, 1)).toEqual(row.slice(2));
    expect(cellsOf(level, 2)).toEqual(row.slice(0, 2));
    // A room left with nothing, and saying nothing, goes, and its id is free again.
    const over = addRoom(level, row.slice(0, 2));
    expect(over.rooms.map((room) => room.id)).toEqual([1, 3]);
    expect(newRoomId(over)).toBe(2);
  });

  it('writes, renumbers and removes rooms', () => {
    let level = paint(empty, row, 'floor');
    for (const cell of row.slice(0, 3)) level = addRoom(level, [cell]);
    level = writeRoom(level, 2, { name: 'Shrine' });
    expect(writeRoom(level, 2, { name: 'Shrine' })).toBe(level);
    level = renumberRoom(level, 2, 1);
    expect(level.rooms.map((room) => room.id)).toEqual([2, 1, 3]);
    expect(renumberRoom(level, 2, 0)).toBe(level);
    expect(renumberRoom(level, 2, 99).rooms.map((room) => room.id)).toEqual([1, 3, 2]);
    const without = removeRoom(level, 2);
    expect(without.rooms.map((room) => room.id)).toEqual([1, 3]);
    expect(without.ground[row[1]]).toBe(FLOOR);
    expect(without.roomAt[row[1]]).toBe(0);
  });

  it('changes size without moving anything, and loses only what doesn’t fit', () => {
    let level = drawBlock(empty, grid.block(at(5, 5), at(7, 7)), { ground: 'floor', walls: true, room: true });
    level = setEdges(level, [grid.edge(at(5, 5), 0), grid.edge(at(5, 5), 1)], 'door');
    const bigger = resize(level, 20, 15);
    const wide = gridOf(bigger);
    expect(cellsOf(bigger, 1).map((cell) => wide.place(cell))).toEqual(cellsOf(level, 1).map((cell) => grid.place(cell)));
    for (const side of [0, 1]) expect(bigger.edges[wide.edge(wide.cell(5, 5), side)]).toBe(DOOR);
    expect(bigger.edges.filter((edge) => edge !== NONE)).toHaveLength(level.edges.filter((edge) => edge !== NONE).length);
    expect(resize(bigger, 12, 10)).toEqual(level);

    const smaller = resize(level, 6, 10);
    expect(cellsOf(smaller, 1).length).toBeLessThan(cellsOf(level, 1).length);
    // An edge that's now the map's rim has nothing on it.
    expect(smaller.edges[gridOf(smaller).cell(5, 5) * (grid.sides / 2)]).toBe(NONE);
    for (const [width, height] of [[4, 10], [101, 10], [10.5, 10], [12, 10]]) expect(resize(level, width, height)).toBe(level);
  });
});
