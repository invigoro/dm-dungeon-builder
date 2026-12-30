import { describe, expect, it } from 'vitest';
import { PRESETS } from '../../presets';
import { castle } from '../../presets/castle';
import { cave } from '../../presets/cave';
import { dungeon } from '../../presets/dungeon';
import { mulberry32, randomInt } from '../../kit/rng';
import { cellsOf, edgeCode, groundCode, newLevel, NONE, SOLID, type Level } from '../dungeon';
import { drawBlock, lock, paint, setEdges, writeRoom } from '../edit';
import { isShut, reachOf } from '../paths';
import { gridOf } from '../topology/grid';
import { GRID_KINDS } from '../topology/topology';
import { wrongWith } from './check';
import { generate, keptIn, rerollOnly, rerollRoom, wholeRooms } from './generate';
import { KNOB_NAMES, KNOBS, readSettings, settingsOf } from './settings';

const SEEDS = Array.from({ length: 25 }, (_, seed) => seed);
const all = (level: Level) => [...level.ground.keys()];
const openCells = (level: Level) => all(level).filter((cell) => level.ground[cell] !== SOLID);

/** Whether everything about some cells is the same in two levels: what's in them, and on the edges between them. */
function expectSame(before: Level, after: Level, cells: readonly number[]) {
  const grid = gridOf(before);
  const inside = new Set(cells);
  for (const cell of cells) {
    if (before.ground[cell] !== after.ground[cell] || before.roomAt[cell] !== after.roomAt[cell]) throw new Error(`cell ${cell} changed`);
    for (let side = 0; side < grid.sides; side++) {
      const edge = grid.edge(cell, side);
      if (inside.has(grid.across(cell, side)) && before.edges[edge] !== after.edges[edge]) throw new Error(`edge ${edge} changed`);
    }
  }
}

describe.each(GRID_KINDS)('generating in %ss', (kind) => {
  it.each(PRESETS.map((preset) => ({ id: preset.id, preset })))('makes the same $id from the same seed, and another from another', ({ preset }) => {
    const empty = newLevel(kind, 30, 24);
    const level = generate(empty, { preset, seed: 7 });
    expect(generate(empty, { preset, seed: 7 })).toEqual(level);
    const { ground, edges } = generate(empty, { preset, seed: 8 });
    expect({ ground, edges }).not.toEqual({ ground: level.ground, edges: level.edges });
    expect(level.recipe).toEqual({ preset: preset.id, settings: {} });
    expect(level.rooms.length).toBeGreaterThan(3);
    expect(level.rooms.every((room) => room.made)).toBe(true);
    expect(keptIn(level)).toEqual({ rooms: 0, cells: 0 });
    expect(empty.ground.every((ground) => ground === SOLID)).toBe(true);
  });

  it.each(PRESETS.map((preset) => ({ id: preset.id, preset })))('makes a sound $id whatever it’s set to, and at any size', ({ preset }) => {
    const random = mulberry32(99);
    for (const seed of SEEDS) {
      const settings = Object.fromEntries(KNOB_NAMES.map((name) => [name, KNOBS[name].min + randomInt(random, KNOBS[name].max - KNOBS[name].min + 1)]));
      const [width, height] = [5 + randomInt(random, 40), 5 + randomInt(random, 40)];
      const wrong = wrongWith(generate(newLevel(kind, width, height), { preset, settings, seed }));
      expect(wrong, `seed ${seed}, ${width} by ${height}, ${JSON.stringify(settings)}`).toEqual([]);
    }
  });

  it.each(PRESETS.map((preset) => ({ id: preset.id, preset })))('works a $id round what was drawn by hand, and joins it up', ({ preset }) => {
    const empty = newLevel(kind, 32, 32);
    const { cell } = gridOf(empty);
    let drawn = drawBlock(empty, gridOf(empty).block(cell(10, 10), cell(14, 13)), { ground: 'water', walls: true, room: true });
    drawn = writeRoom(drawn, 1, { name: 'Mill pond', notes: 'The miller is under the ice.' });
    drawn = paint(drawn, [cell(25, 25), cell(26, 25)], 'floor');
    for (const seed of SEEDS) {
      const level = generate(drawn, { preset, seed });
      expect(wrongWith(level)).toEqual([]);
      expectSame(drawn, level, all(drawn).filter((cell) => drawn.locked[cell]));
      expect(level.rooms.find((room) => room.id === 1)).toEqual(drawn.rooms[0]);
      expect(level.rooms.length).toBeGreaterThan(1);
    }
  });

  it.each(PRESETS.map((preset) => ({ id: preset.id, preset })))('rerolls an area of a $id and leaves the rest', ({ preset }) => {
    for (const seed of SEEDS) {
      const before = generate(newLevel(kind, 32, 32), { preset, seed });
      const { cell, block } = gridOf(before);
      const area = block(cell(8, 8), kind === 'square' ? cell(20, 18) : cell(14, 8));
      const whole = new Set(wholeRooms(before, area));
      const after = generate(before, { preset, seed: seed + 1000 }, area);
      expect(wrongWith(after)).toEqual([]);
      const outside = all(before).filter((cell) => !whole.has(cell));
      expectSame(before, after, outside);
      expect(after.recipe).toBe(before.recipe);
      // Rooms outside keep their names and what's in them.
      const staying = before.rooms.filter((room) => outside.some((cell) => before.roomAt[cell] === room.id));
      for (const room of staying) expect(after.rooms).toContainEqual(room);
    }
  });

  it.each(PRESETS.map((preset) => ({ id: preset.id, preset })))('rerolls one room of a $id', ({ preset }) => {
    for (const seed of SEEDS) {
      const before = generate(newLevel(kind, 30, 30), { preset, seed });
      const { id } = before.rooms[seed % before.rooms.length];
      const after = rerollRoom(before, { preset, seed: seed + 1 }, id);
      expect(wrongWith(after)).toEqual([]);
      expect(after.rooms.length).toBeGreaterThanOrEqual(before.rooms.length);
      for (const room of before.rooms) if (room.id !== id) expect(cellsOf(after, room.id)).toEqual(cellsOf(before, room.id));
    }
  });

  it('rerolls doors and ground without moving a wall, and names without moving anything', () => {
    for (const preset of PRESETS) {
      const before = generate(newLevel(kind, 30, 30), { preset, seed: 3 });
      const doors = rerollOnly(before, { preset, seed: 4 }, 'doors');
      expect(wrongWith(doors)).toEqual([]);
      expect(openCells(doors)).toEqual(openCells(before));
      expect(doors.roomAt).toEqual(before.roomAt);
      expect(doors.rooms).toBe(before.rooms);
      expect([...doors.edges].map(isShut)).toEqual([...before.edges].map(isShut));
      const names = rerollOnly(before, { preset, seed: 4 }, 'names');
      expect(names.ground).toBe(before.ground);
      expect(names.rooms.map((room) => room.id)).toEqual(before.rooms.map((room) => room.id));
      expect(names.rooms).not.toEqual(before.rooms);
    }
  });
});

describe('what’s locked', () => {
  it('can be a whole wing of a castle, redrawn, with the rest rerolled round it', () => {
    for (const seed of SEEDS) {
      const first = generate(newLevel('square', 50, 50), { preset: castle, seed });
      const grid = gridOf(first);
      // Knock the west side down, and build two halls there.
      let level = paint(first, grid.block(grid.cell(0, 10), grid.cell(16, 40)), 'solid');
      level = drawBlock(level, grid.block(grid.cell(4, 12), grid.cell(15, 24)), { ground: 'floor', walls: true, room: true });
      level = drawBlock(level, grid.block(grid.cell(4, 25), grid.cell(15, 38)), { ground: 'planks', walls: true, room: true });
      const wing = openCells(level).filter((cell) => level.locked[cell]);
      const after = generate(level, { preset: castle, seed: seed + 1 });
      expect(wrongWith({ ...after, rooms: after.rooms.map((room) => ({ ...room, name: room.name || 'New hall' })) })).toEqual([]);
      expectSame(level, after, wing);
      expect(after.ground).not.toEqual(level.ground);
    }
  });

  it('has a passage cut to it through locked rock, but nothing more', () => {
    const empty = newLevel('square', 20, 20);
    const { block, cell } = gridOf(empty);
    let level = drawBlock(empty, block(cell(8, 8), cell(10, 10)), { ground: 'floor', walls: true, room: true });
    const rock = block(cell(6, 6), cell(12, 12)).filter((cell) => level.ground[cell] === SOLID);
    level = lock(level, rock, true);
    const after = generate(level, { preset: dungeon, seed: 1 });
    expect(reachOf(after)!.get(1)).toBe('open');
    expect(rock.filter((cell) => after.ground[cell] !== SOLID)).toHaveLength(2);
  });

  it('is left alone even when that leaves it out of reach', () => {
    const empty = newLevel('square', 20, 20);
    const { block, cell } = gridOf(empty);
    // An island in a lake of lava.
    let level = paint(empty, block(cell(6, 6), cell(12, 12)), 'lava');
    level = drawBlock(level, block(cell(8, 8), cell(10, 10)), { ground: 'floor', walls: false, room: true });
    const after = generate(level, { preset: dungeon, seed: 1 });
    expectSame(level, after, block(cell(6, 6), cell(12, 12)));
    expect(reachOf(after)!.get(1)).toBe('none');
    expect([...reachOf(after)!.values()].filter((reach) => reach === 'none')).toHaveLength(1);
  });

  it('can be everything, and then there’s nothing to do', () => {
    const empty = newLevel('square', 20, 20);
    const level = lock(empty, all(empty), true);
    expect(generate(level, { preset: cave, seed: 1 })).toBe(level);
  });

  it('includes a door put up by hand, and the way in', () => {
    const before = generate(newLevel('square', 30, 30), { preset: dungeon, seed: 5 });
    const door = before.edges.findIndex((edge) => edge === edgeCode('door'));
    const barred = setEdges(before, [door], 'barred-door');
    const { cell, other } = gridOf(before).edgeAt(door);
    expect([barred.locked[cell], barred.locked[other]]).toEqual([1, 1]);
    const after = rerollOnly(barred, { preset: dungeon, seed: 6 }, 'doors');
    expect(after.edges[door]).toBe(edgeCode('barred-door'));
  });
});

describe('settings', () => {
  it('make a level fuller, wetter, or without doors', () => {
    const empty = newLevel('square', 40, 40);
    const open = (settings: object) => openCells(generate(empty, { preset: dungeon, settings, seed: 2 })).length;
    expect(open({ crowded: 90 })).toBeGreaterThan(open({ crowded: 5 }) * 1.4);
    const dry = generate(empty, { preset: cave, settings: { rough: 0 }, seed: 2 });
    expect(new Set(dry.ground)).toEqual(new Set([SOLID, groundCode('floor')]));
    const plain = generate(empty, { preset: dungeon, settings: { doors: 0, secret: 0 }, seed: 2 });
    expect([...plain.edges].every((edge) => edge === NONE || edge === edgeCode('wall'))).toBe(true);
  });

  it('are read from anything, within their limits', () => {
    expect(readSettings({ crowded: 1e9, loops: -4, passage: 1.6, doors: 'all', other: 3 })).toEqual({ crowded: 100, loops: 0, passage: 2 });
    expect(readSettings(null)).toEqual({});
    expect(settingsOf(dungeon, { smallest: 12, largest: 4 })).toMatchObject({ smallest: 12, largest: 12 });
  });
});
