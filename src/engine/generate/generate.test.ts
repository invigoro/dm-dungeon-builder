import { describe, expect, it } from 'vitest';
import { castle } from '../../presets/castle';
import { cave } from '../../presets/cave';
import { dungeon } from '../../presets/dungeon';
import { edgeCode, groundCode, newLevel, NONE, SOLID } from '../dungeon';
import { drawBlock, lock, paint, setEdges } from '../edit';
import { reachOf } from '../paths';
import { gridOf } from '../topology/grid';
import { wrongWith } from './check';
import { generate, rerollOnly } from './generate';
import { all, expectSame, openCells, SEEDS } from './generating';
import { readSettings, settingsOf } from './settings';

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
