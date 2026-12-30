import { describe, expect, it } from 'vitest';
import { cellsOf, EDGES, groundCode, newLevel, NONE, SOLID, type Level } from './dungeon';
import { addPin, drawBlock, paint } from './edit';
import { roomPlaces } from './rooms';
import { begin, blockOf, edgeNear, extend, finish, type Action } from './stroke';
import { gridOf } from './topology/grid';
import { CELL, GRID_KINDS, type Point } from './topology/topology';

/** A stroke through some points, and what it leaves. */
function drag(level: Level, action: Action, ...points: Point[]) {
  const [first, ...rest] = points;
  const start = begin(level, action, first);
  return start && finish(rest.reduce(extend, start));
}

describe.each(GRID_KINDS)('strokes across %s cells', (kind) => {
  const empty = newLevel(kind, 12, 10);
  const grid = gridOf(empty);
  const middle = (column: number, row: number) => grid.centre(gridOf(empty).cell(column, row));
  const open = (level: Level) => [...level.ground.keys()].filter((cell) => level.ground[cell] !== SOLID);
  /** Half way along the edge between a cell and the one across its first side, a little to one side of it. */
  const onEdge = (column: number, row: number, off = 0.05) => {
    const { x, y } = middle(column, row);
    return { x: x + CELL * (0.5 - off), y };
  };
  const row = [2, 3, 4, 5, 6].map((column) => grid.cell(column, 4));

  it('paints every cell between two points, however fast it’s dragged', () => {
    const level = drag(empty, { tool: 'paint', ground: 'water' }, middle(2, 4), middle(6, 4))!.level;
    expect(open(level)).toEqual(row);
    expect(level.ground[row[2]]).toBe(groundCode('water'));
    // Off the map and back again.
    const edge = drag(empty, { tool: 'paint', ground: 'floor' }, middle(1, 4), { x: -300, y: middle(1, 4).y }, middle(1, 4))!.level;
    expect(open(edge)).toEqual([grid.cell(0, 4), grid.cell(1, 4)]);
  });

  it('doesn’t start off the map', () => {
    expect(begin(empty, { tool: 'paint', ground: 'floor' }, { x: -1, y: 5 })).toBeNull();
  });

  it('makes a block smaller again when it’s dragged back', () => {
    const action: Action = { tool: 'block', ground: 'floor', walls: true, room: true };
    const out = extend(begin(empty, action, middle(4, 4))!, middle(8, 4));
    const back = extend(out, middle(5, 4));
    expect(blockOf(back).length).toBeLessThan(blockOf(out).length);
    const { level, room } = finish(back);
    expect(cellsOf(level, room)).toEqual(grid.block(grid.cell(4, 4), grid.cell(5, 4)));
    // Dragged off the map, it stays where it last was on it.
    expect(blockOf(extend(back, { x: -500, y: -500 }))).toEqual(blockOf(back));
  });

  it('says no room was made when a block isn’t one', () => {
    expect(drag(empty, { tool: 'block', ground: 'floor', walls: true, room: false }, middle(4, 4))!.room).toBe(0);
    expect(drag(empty, { tool: 'block', ground: 'solid', walls: true, room: true }, middle(4, 4))!.room).toBe(0);
  });

  it('puts up a door, and takes it down again', () => {
    const level = paint(empty, row, 'floor');
    const edge = grid.edge(row[1], 0);
    const doored = drag(level, { tool: 'edge', edge: 'door' }, onEdge(3, 4))!.level;
    expect(EDGES[doored.edges[edge]]).toBe('door');
    expect(doored.edges.filter((each) => each !== NONE)).toHaveLength(1);
    // From the other side of it, too.
    expect(drag(doored, { tool: 'edge', edge: 'door' }, onEdge(3, 4, -0.05))!.level.edges[edge]).toBe(NONE);
    // Another kind takes its place.
    expect(EDGES[drag(doored, { tool: 'edge', edge: 'secret-door' }, onEdge(3, 4))!.level.edges[edge]]).toBe('secret-door');
  });

  it('means no edge from the middle of a cell, beside solid ground, or off the map', () => {
    const level = paint(empty, row, 'floor');
    expect(edgeNear(level, middle(3, 4))).toBe(-1);
    expect(edgeNear(level, onEdge(6, 4))).toBe(-1);
    expect(edgeNear(level, onEdge(9, 9))).toBe(-1);
    expect(edgeNear(level, { x: -3, y: 4 })).toBe(-1);
    expect(edgeNear(level, onEdge(3, 4))).toBe(grid.edge(row[1], 0));
  });

  it('puts walls across a passage it’s dragged along, and leaves those already there when it starts by putting one up', () => {
    const level = drag(paint(empty, row, 'floor'), { tool: 'edge', edge: 'wall' }, onEdge(3, 4))!.level;
    const { edges } = drag(level, { tool: 'edge', edge: 'wall' }, onEdge(2, 4), onEdge(5, 4))!.level;
    expect(row.slice(0, 4).map((cell) => EDGES[edges[grid.edge(cell, 0)]])).toEqual(['wall', 'wall', 'wall', 'wall']);
    // Starting by taking one down, it only takes down.
    const cleared = drag({ ...level, edges }, { tool: 'edge', edge: 'wall' }, onEdge(2, 4), onEdge(5, 4))!.level;
    expect(cleared.edges.every((edge) => edge === NONE)).toBe(true);
  });

  it('makes the area it’s on a room, and puts cells in it and takes them out', () => {
    const level = paint(empty, row, 'floor');
    const made = drag(level, { tool: 'area' }, middle(3, 4), middle(8, 8))!;
    expect(made.room).toBe(1);
    expect(cellsOf(made.level, 1)).toEqual(row);
    expect(drag(made.level, { tool: 'area' }, middle(3, 4))).toEqual({ level: made.level, room: 0, pin: 0 });
    expect(drag(level, { tool: 'area' }, middle(9, 9))).toEqual({ level, room: 0, pin: 0 });
    const less = drag(made.level, { tool: 'assign', room: 0 }, middle(2, 4), middle(3, 4))!.level;
    expect(cellsOf(less, 1)).toEqual(row.slice(2));
    expect(cellsOf(drag(less, { tool: 'assign', room: 1 }, middle(3, 4), middle(4, 4))!.level, 1)).toEqual(row.slice(1));
  });

  it('finds the middle of each room, in a cell of its own', () => {
    // A ring, whose middle isn't in it.
    const block = grid.block(grid.cell(3, 3), grid.cell(5, 5));
    const level = drawBlock(empty, block, { ground: 'floor', walls: true, room: true });
    const hollow = paint(level, [grid.cell(4, 4)], 'solid');
    const place = roomPlaces(hollow).get(1)!;
    expect(place.size).toBe(cellsOf(hollow, 1).length);
    expect(hollow.roomAt[place.middle]).toBe(1);
    expect(roomPlaces(empty).size).toBe(0);
  });

  it('locks a block with every room it touches, and lets it go', () => {
    const level = { ...drawBlock(empty, grid.block(grid.cell(3, 3), grid.cell(5, 4)), { ground: 'floor', walls: true, room: true }), locked: new Uint8Array(grid.cells) };
    const room = cellsOf(level, 1);
    const locked = drag(level, { tool: 'lock', locked: true }, middle(3, 3))!.level;
    expect([...locked.locked.keys()].filter((cell) => locked.locked[cell])).toEqual(room);
    expect(drag(locked, { tool: 'lock', locked: false }, middle(4, 3))!.level.locked).toEqual(level.locked);
    // Marking out what to reroll changes nothing by itself.
    expect(drag(level, { tool: 'reroll' }, middle(3, 3), middle(6, 6))!.level).toBe(level);
  });

  it('puts the way in where it’s let go, and takes it away with a click', () => {
    const level = drag(empty, { tool: 'paint', ground: 'floor' }, middle(2, 4), middle(6, 4))!.level;
    const entered = drag(level, { tool: 'way-in' }, middle(2, 4), middle(5, 4))!.level;
    expect(entered.wayIn).toBe(grid.cell(5, 4));
    expect(drag(entered, { tool: 'way-in' }, middle(5, 4))!.level.wayIn).toBe(-1);
  });

  it('puts a pin where it’s let go, and carries it, but never on to another', () => {
    const placed = drag(empty, { tool: 'pin', from: 'trap' }, middle(2, 2), middle(4, 4))!;
    expect(placed.pin).toBe(1);
    expect(placed.level.pins).toMatchObject([{ id: 1, kind: 'trap', cell: grid.cell(4, 4) }]);
    // Where there's one already, nothing's added.
    expect(drag(placed.level, { tool: 'pin', from: 'loot' }, middle(4, 4))).toEqual({ level: placed.level, room: 0, pin: 0 });
    const two = drag(placed.level, { tool: 'pin', from: placed.level.pins[0] }, middle(6, 4))!.level;
    expect(two.pins.map((pin) => pin.kind)).toEqual(['trap', 'trap']);
    const carry = (...points: Point[]) => drag(two, { tool: 'move-pin', pin: 1 }, middle(4, 4), ...points)!.level.pins[0].cell;
    expect(carry(middle(5, 6))).toBe(grid.cell(5, 6));
    expect(carry(middle(5, 4), middle(6, 4))).toBe(grid.cell(5, 4));
    expect(carry(middle(5, 4), { x: -50, y: -50 })).toBe(grid.cell(5, 4));
    expect(drag(two, { tool: 'move-pin', pin: 1 }, middle(4, 4))!.level).toBe(two);
  });

  it('says which door a pin opens, and only a door', () => {
    const level = drag(empty, { tool: 'paint', ground: 'floor' }, middle(2, 4), middle(6, 4))!.level;
    const doored = addPin(drag(level, { tool: 'edge', edge: 'locked-door' }, onEdge(3, 4))!.level, grid.cell(2, 4), 'loot');
    const door = edgeNear(doored, onEdge(3, 4));
    const keyed = drag(doored, { tool: 'opens', pin: 1 }, onEdge(3, 4))!.level;
    expect(keyed.pins[0].opens).toEqual([door]);
    expect(drag(keyed, { tool: 'opens', pin: 1 }, onEdge(3, 4), middle(5, 4))!.level.pins[0].opens).toEqual([]);
    expect(begin(doored, { tool: 'opens', pin: 1 }, onEdge(4, 4))).toBeNull();
    expect(begin(doored, { tool: 'opens', pin: 1 }, middle(4, 4))).toBeNull();
  });
});

it('puts one long wall along a drag, without the walls that meet it', () => {
  // Squares only: a straight line along hexes' sides isn't one.
  const level = paint(newLevel('square', 12, 10), Array.from({ length: 120 }, (_, cell) => cell), 'floor');
  const grid = gridOf(level);
  const y = 5 * CELL;
  const { edges } = drag(level, { tool: 'edge', edge: 'wall' }, { x: 2.5 * CELL, y: y - 3 }, { x: 5 * CELL, y: y + 4 }, { x: 7.5 * CELL, y: y - 2 })!.level;
  const put = [...edges.keys()].filter((edge) => edges[edge] !== NONE);
  expect(put).toEqual([2, 3, 4, 5, 6, 7].map((column) => grid.edge(grid.cell(column, 4), 1)));
});
