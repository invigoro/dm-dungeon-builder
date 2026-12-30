/** For tests: what the generators must always do, on one kind of grid. Each has a file of its own, as they take a while. */
import { describe, expect, it } from 'vitest';
import { PRESETS } from '../../presets';
import { mulberry32, randomInt } from '../../kit/rng';
import { cellsOf, newLevel, SOLID, type Level } from '../dungeon';
import { drawBlock, paint, writeRoom } from '../edit';
import { isShut } from '../paths';
import { gridOf } from '../topology/grid';
import type { GridKind } from '../topology/topology';
import { wrongWith } from './check';
import { generate, keptIn, rerollOnly, rerollRoom, wholeRooms } from './generate';
import { KNOB_NAMES, KNOBS } from './settings';

export const SEEDS = Array.from({ length: 25 }, (_, seed) => seed);
export const all = (level: Level) => [...level.ground.keys()];
export const openCells = (level: Level) => all(level).filter((cell) => level.ground[cell] !== SOLID);

/** Whether everything about some cells is the same in two levels: what's in them, and on the edges between them. */
export function expectSame(before: Level, after: Level, cells: readonly number[]) {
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

export function testGenerating(kind: GridKind) {
  describe(`generating in ${kind}s`, () => {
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
}
