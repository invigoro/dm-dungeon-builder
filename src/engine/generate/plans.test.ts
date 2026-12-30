import { describe, expect, it } from 'vitest';
import { city } from '../../presets/city';
import { docks } from '../../presets/docks';
import { mine } from '../../presets/mine';
import { sewers } from '../../presets/sewers';
import { ship } from '../../presets/ship';
import { temple } from '../../presets/temple';
import { tower } from '../../presets/tower';
import { volcano } from '../../presets/volcano';
import { cellsOf, edgeCode, groundCode, newLevel, SOLID, type Level } from '../dungeon';
import { isShut } from '../paths';
import { gridOf } from '../topology/grid';
import { GRID_KINDS } from '../topology/topology';
import { generate } from './generate';
import type { Preset, Settings } from './settings';

const SEEDS = Array.from({ length: 20 }, (_, seed) => seed);
const [WATER, LAVA, FLOOR, PLANKS] = (['water', 'lava', 'floor', 'planks'] as const).map(groundCode);
const made = (kind: 'square' | 'hex', preset: Preset, seed: number, size = 40, settings: Partial<Settings> = {}) => generate(newLevel(kind, size, size), { preset, seed, settings });
const open = (level: Level) => [...level.ground.keys()].filter((cell) => level.ground[cell] !== SOLID);
/** What's in a room, and not a gangway or a path. */
const inRooms = (level: Level) => open(level).filter((cell) => level.roomAt[cell] !== 0);
const count = (level: Level, code: number) => level.ground.filter((ground) => ground === code).length;
/** How many ways there are out of a cell without going through a wall. */
const waysOut = (level: Level, cell: number) => {
  const grid = gridOf(level);
  return Array.from({ length: grid.sides }, (_, side) => side).filter((side) => {
    const other = grid.across(cell, side);
    return other >= 0 && level.ground[other] !== SOLID && !isShut(level.edges[grid.edge(cell, side)]);
  }).length;
};

describe.each(GRID_KINDS)('on a %s grid', (kind) => {
  it('a temple’s two sides match, room for room', () => {
    for (const seed of SEEDS) {
      const level = made(kind, temple, seed);
      const grid = gridOf(level);
      // The mirror is whichever line down or across the level leaves the fewest cells without a twin.
      const at = open(level).map((cell) => grid.centre(cell));
      const key = (x: number, y: number) => `${Math.round(x)} ${Math.round(y)}`;
      const there = new Set(at.map(({ x, y }) => key(x, y)));
      const middle = (each: readonly number[]) => (Math.min(...each) + Math.max(...each)) / 2;
      const [mx, my] = [middle(at.map(({ x }) => x)), middle(at.map(({ y }) => y))];
      const near = (x: number, y: number) => [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => there.has(key(x + dx, y + dy))));
      const matched = Math.max(at.filter(({ x, y }) => near(2 * mx - x, y)).length, at.filter(({ x, y }) => near(x, 2 * my - y)).length);
      expect(matched / at.length, `seed ${seed}`).toBeGreaterThan(0.93);
    }
  });

  it('docks have ships at their piers, all of planks, and named as ships', () => {
    let ships = 0;
    for (const seed of SEEDS) {
      const level = made(kind, docks, seed);
      const decks = level.rooms.filter(({ id }) => cellsOf(level, id).every((cell) => level.ground[cell] === PLANKS));
      ships += decks.length;
      const names = new Set(docks.purposes.filter(({ place }) => place === 'deck').map(({ name }) => name));
      for (const room of level.rooms) if (room.name) expect(names.has(room.name.replace(/ \d+$/, '')), `seed ${seed}: ${room.name}`).toBe(decks.includes(room));
    }
    expect(ships).toBeGreaterThan(SEEDS.length * 2);
  });

  it('a ship’s in one piece, and floored with planks where it isn’t leaking', () => {
    for (const seed of SEEDS) {
      const level = made(kind, ship, seed);
      expect(open(level).every((cell) => level.ground[cell] === PLANKS || level.ground[cell] === WATER)).toBe(true);
      expect(count(level, PLANKS)).toBeGreaterThan(count(level, WATER));
      // Longer than it's wide, whichever way it's lying.
      const { extent } = gridOf(level);
      const at = inRooms(level).map((cell) => gridOf(level).centre(cell));
      const span = (each: readonly number[]) => Math.max(...each) - Math.min(...each);
      const [wide, high] = [span(at.map(({ x }) => x)) / extent.width, span(at.map(({ y }) => y)) / extent.height];
      expect(Math.max(wide, high) / Math.min(wide, high), `seed ${seed}`).toBeGreaterThan(1.5);
    }
  });

  it('a tower’s round, near enough, with nothing in the corners', () => {
    for (const seed of SEEDS) {
      const level = made(kind, tower, seed);
      const { extent } = gridOf(level);
      const furthest = Math.max(...inRooms(level).map((cell) => Math.hypot(gridOf(level).centre(cell).x - extent.width / 2, gridOf(level).centre(cell).y - extent.height / 2)));
      expect(furthest / Math.min(extent.width, extent.height), `seed ${seed}`).toBeLessThan(0.62);
    }
  });

  it('sewers have water down the middle of their tunnels, and a way along beside it', () => {
    for (const seed of SEEDS) {
      const level = made(kind, sewers, seed);
      const tunnels = open(level).filter((cell) => level.roomAt[cell] === 0);
      const wet = tunnels.filter((cell) => level.ground[cell] === WATER).length;
      expect(wet / tunnels.length, `seed ${seed}`).toBeGreaterThan(0.12);
      expect(wet / tunnels.length, `seed ${seed}`).toBeLessThan(0.6);
    }
  });

  it('a mine has dead ends, and as many as it’s set to', () => {
    const ends = (settings: Partial<Settings>) => SEEDS.reduce((sum, seed) => {
      const level = made(kind, mine, seed, 40, settings);
      return sum + open(level).filter((cell) => level.roomAt[cell] === 0 && waysOut(level, cell) === 1).length;
    }, 0);
    const [none, many] = [ends({ ends: 0 }), ends({ ends: 100 })];
    expect(many).toBeGreaterThan(none + SEEDS.length * 2);
  });

  it('a city’s lost some of its walls, and none of them if it’s set to that', () => {
    const walls = (level: Level) => level.edges.filter((edge) => edge === edgeCode('wall')).length;
    let [stood, fell] = [0, 0];
    for (const seed of SEEDS) {
      stood += walls(made(kind, city, seed, 40, { fallen: 0 }));
      fell += walls(made(kind, city, seed, 40, { fallen: 100 }));
    }
    expect(fell).toBeLessThan(stood * 0.93);
  });

  it('what crosses lava is rock, and what crosses anything else is planks', () => {
    let crossed = 0;
    for (const seed of SEEDS) {
      const level = made(kind, volcano, seed);
      expect(count(level, PLANKS)).toBe(0);
      if (count(level, LAVA) > 0 && count(level, FLOOR) > 0) crossed++;
    }
    expect(crossed).toBeGreaterThan(SEEDS.length / 2);
  });
});
