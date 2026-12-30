/** Where a level's entered: at the edge of the map, or somewhere inside, as by stairs. */
import { edgeCode, SOLID, type Edge } from '../dungeon';
import { isWalkable } from '../paths';
import { randomInt, shuffled } from '../../kit/rng';
import { dig, digging, findWay, turning } from './dig';
import { apart, around, isAtRim, WALL, type Work } from './work';

/**
 * Gives a level a way in, unless it has one that was kept: from the edge of the map, somewhere inside, or
 * wherever's least far, by how far each cell is from where some stairs would best come out.
 */
export function makeWayIn(work: Work, how: 'edge' | 'inside' | ((cell: number) => number), gate: Edge | undefined, twisty: Float32Array): void {
  const { ground } = work;
  if (work.wayIn >= 0 && ground[work.wayIn] !== SOLID) return;
  work.wayIn = (how === 'edge' ? fromEdge(work, gate, twisty) : -1) ?? -1;
  if (work.wayIn < 0) work.wayIn = inside(work, typeof how === 'function' ? how : undefined);
}

/** Digs in from the edge of the map to the nearest place that isn't a room, or to a room if it must. */
function fromEdge(work: Work, gate: Edge | undefined, twisty: Float32Array): number | null {
  const { grid, random, free, ground, roomAt, edges, cells, built, front } = work;
  const rim = cells.filter((cell) => isAtRim(grid, cell) && (ground[cell] === SOLID || isWalkable(ground[cell])));
  const isPlace = (cell: number) => free[cell] === 1 && isWalkable(ground[cell]);
  if (rim.length === 0 || !cells.some(isPlace)) return null;
  /** Those nearest the front of the place, if it has one, or any. */
  const starts = front >= 0 ? [...rim].sort((one, other) => apart(grid, front, one) - apart(grid, front, other)) : shuffled(rim, random);
  // A maze can come right to the edge, and then it's only a gap in it. So can a town.
  const already = rim.filter(isPlace);
  if (already.length > 0) return front >= 0 ? starts.find(isPlace)! : already[randomInt(random, already.length)];

  const cost = digging(work, twisty);
  for (const from of starts.slice(0, 4)) {
    // What has a front has a way in there, whatever's behind it.
    for (const wanted of front >= 0 ? [() => true] : [(cell: number) => roomAt[cell] === 0, () => true]) {
      const way = findWay(work, {
        from: [from],
        to: (cell) => isPlace(cell) && wanted(cell),
        // Straight up to it, rather than along its walls.
        enter: (cell) => (ground[cell] !== SOLID ? Infinity : cost(cell) + around(grid, cell).filter((beside) => ground[beside] !== SOLID).length * 2),
        turn: turning(work),
      });
      if (!way) continue;
      const dug = new Set(dig(work, way));
      const [last, first] = [way.at(-2)!, way.at(-1)!];
      if (built) {
        for (const cell of dug) {
          for (let side = 0; side < grid.sides; side++) {
            const beside = grid.across(cell, side);
            if (beside < 0 || ground[beside] === SOLID || dug.has(beside)) continue;
            const edge = grid.edge(cell, side);
            if (cell !== last || beside !== first) edges[edge] = WALL;
            else if (gate) edges[edge] = edgeCode(gate);
          }
        }
      }
      return from;
    }
  }
  return null;
}

/** A cell against a wall, in a room near one side of the level, or as near as there is to somewhere. */
function inside(work: Work, arrive?: (cell: number) => number): number {
  const { grid, random, cells, ground, roomAt } = work;
  const open = cells.filter((cell) => isWalkable(ground[cell]));
  const choices = [open.filter((cell) => roomAt[cell] !== 0), open].find((each) => each.length > 0);
  // With nothing free, wherever the game master's drawn will have to do.
  if (!choices) return [...ground.keys()].find((cell) => isWalkable(ground[cell])) ?? -1;
  if (arrive) {
    const least = choices.reduce((least, cell) => Math.min(least, arrive(cell)), Infinity);
    const near = choices.filter((cell) => arrive(cell) <= least);
    const walled = near.filter((cell) => around(grid, cell).some((beside) => ground[beside] === SOLID || roomAt[beside] !== roomAt[cell]));
    return (walled.length > 0 ? walled : near)[randomInt(random, (walled.length > 0 ? walled : near).length)];
  }
  const towards = randomInt(random, grid.sides);
  const angle = (towards / grid.sides) * Math.PI * 2;
  const far = (cell: number) => {
    const { x, y } = grid.centre(cell);
    return x * Math.cos(angle) + y * Math.sin(angle);
  };
  const farthest = choices.reduce((best, cell) => (far(cell) > far(best) ? cell : best));
  const room = roomAt[farthest];
  const near = choices.filter((cell) => roomAt[cell] === room);
  const cornered = near.filter((cell) => around(grid, cell).some((beside) => ground[beside] === SOLID) && around(grid, cell).every((beside) => ground[beside] === SOLID || roomAt[beside] === room));
  const last = cornered.length > 0 ? cornered : near;
  return last[randomInt(random, last.length)];
}
