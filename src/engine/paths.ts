/** What can be reached from where. */
import { edgeCode, groundCode, NONE, SOLID, type Level } from './dungeon';
import { gridOf } from './topology/grid';

const SHUT = new Set([edgeCode('wall'), edgeCode('window')]);
const SECRET = edgeCode('secret-door');
const PERILOUS = new Set([SOLID, groundCode('deep-water'), groundCode('lava'), groundCode('chasm')]);

/** Whether something on an edge can't be got through. Every door can, one way or another. */
export const isShut = (edge: number) => SHUT.has(edge);
/** Whether ground can be walked on. */
export const isWalkable = (ground: number) => !PERILOUS.has(ground);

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

type Ways = Pick<Level, 'kind' | 'width' | 'height' | 'ground' | 'edges'>;

/**
 * How many steps it is on foot to each cell from another, or from the nearest of several, or -1 to those that can't be reached. Water
 * too deep, lava and chasms can be reached, by standing at their edge, but not crossed. Any `shut` edges
 * can't be got through either.
 */
export function stepsFrom(level: Ways, from: number | readonly number[], secrets = true, shut?: ReadonlySet<number>): Int32Array {
  const grid = gridOf(level);
  const steps = new Int32Array(grid.cells).fill(-1);
  const line = [from].flat().filter((cell) => cell >= 0);
  for (const cell of line) steps[cell] = 0;
  for (const at of line) {
    if (steps[at] > 0 && !isWalkable(level.ground[at])) continue;
    for (let side = 0; side < grid.sides; side++) {
      const next = grid.across(at, side);
      if (next < 0 || steps[next] >= 0 || level.ground[next] === SOLID) continue;
      const edge = level.edges[grid.edge(at, side)];
      if (shut?.has(grid.edge(at, side))) continue;
      if (isShut(edge) || (!secrets && edge === SECRET)) continue;
      steps[next] = steps[at] + 1;
      line.push(next);
    }
  }
  return steps;
}

/** How a room's reached from the way in: openly, only by a secret door, or not at all. */
export type Reach = 'open' | 'secret' | 'none';

/** How each room on the map is reached from the way in, or from other cells, or null if there are none to start from. */
export function reachOf(level: Level, from: readonly number[] = level.wayIn < 0 ? [] : [level.wayIn]): ReadonlyMap<number, Reach> | null {
  if (from.length === 0) return null;
  const [any, open] = [stepsFrom(level, from), stepsFrom(level, from, false)];
  const reach = new Map<number, Reach>();
  level.roomAt.forEach((room, cell) => {
    if (room === 0 || reach.get(room) === 'open') return;
    if (open[cell] >= 0) reach.set(room, 'open');
    else if (any[cell] >= 0) reach.set(room, 'secret');
    else if (!reach.has(room)) reach.set(room, 'none');
  });
  return reach;
}
