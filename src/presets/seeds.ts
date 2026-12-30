/** For tests: a preset tried over many seeds, bare and filled. Each has a file of its own, so that they run side by side. */
import { expect, it } from 'vitest';
import { newLevel } from '../engine/dungeon';
import { wrongWith } from '../engine/generate/check';
import { generate } from '../engine/generate/generate';
import type { Preset } from '../engine/generate/settings';
import { GRID_KINDS } from '../engine/topology/topology';
import { tryFilling } from './filled';

const SEEDS = 1000;

/** Generates a thousand levels in squares and a thousand in hexes, of every shape up to medium, and checks each. */
export function trySeeds(preset: Preset): void {
  it.each(GRID_KINDS)(`${preset.id}: every room can be reached, whatever the seed, in %ss`, { timeout: 120_000 }, (kind) => {
    const wrong: string[] = [];
    for (let seed = 0; seed < SEEDS; seed++) {
      const [width, height] = [5 + ((seed * 7) % 31), 5 + ((seed * 13) % 29)];
      const found = wrongWith(generate(newLevel(kind, width, height), { preset, seed }));
      if (found.length > 0) wrong.push(`seed ${seed}, ${width} by ${height}: ${found.slice(0, 3).join('; ')}`);
    }
    expect(wrong.slice(0, 5)).toEqual([]);
  });
  tryFilling(preset);
}
