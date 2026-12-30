/** What can be reached from where. */
import { NONE, SOLID, type Level } from './dungeon';
import { gridOf } from './topology/grid';

/**
 * The area a cell's in: every open cell reached from it without crossing a wall, a door or anything
 * else on an edge, or entering a room. Nothing for a solid cell, or one that's in a room.
 */
export function areaRound(level: Level, cell: number): number[] {
  const free = (at: number) => level.ground[at] !== SOLID && level.roomAt[at] === 0;
  if (cell < 0 || !free(cell)) return [];
  const grid = gridOf(level);
  const found = new Set([cell]);
  for (const at of found) {
    for (let side = 0; side < grid.sides; side++) {
      const next = grid.across(at, side);
      if (next >= 0 && !found.has(next) && free(next) && level.edges[grid.edge(at, side)] === NONE) found.add(next);
    }
  }
  return [...found].sort((one, other) => one - other);
}
