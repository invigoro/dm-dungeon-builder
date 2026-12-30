/** A maze: passages with only a wall between them, round a few chambers. As Daedalus makes its own, but in any grid. */
import { SOLID } from '../dungeon';
import { isShut } from '../paths';
import { randomInt, shuffled } from '../../kit/rng';
import { placeRooms, plain, round } from './place';
import { FLOOR, openUp, WALL, wallOff, type Work } from './work';

export function maze(work: Work): void {
  const { grid, random, settings, cells, ground, edges, roomAt, free } = work;
  const share = work.whole ? 0.04 + 0.28 * (settings.crowded / 100) : 0.15;
  const chambers = placeRooms(work, { share, margin: 1, shape: () => (random() < 0.25 ? round(work) : plain(work)) });

  const passages = cells.filter((cell) => ground[cell] === SOLID);
  const isPassage = (cell: number) => cell >= 0 && free[cell] === 1 && roomAt[cell] === 0;
  for (const cell of passages) ground[cell] = FLOOR;
  for (const cell of passages) for (let side = 0; side < grid.sides; side++) if (isPassage(grid.across(cell, side))) edges[grid.edge(cell, side)] = WALL;

  // Grown from the last cell reached, which winds, or from any, which branches.
  const inside = new Set<number>();
  const sides = Array.from({ length: grid.sides }, (_, side) => side);
  for (const start of shuffled(passages, random)) {
    if (inside.has(start)) continue;
    inside.add(start);
    const trail = [start];
    while (trail.length > 0) {
      const at = random() * 100 < settings.winding ? trail.length - 1 : randomInt(random, trail.length);
      const cell = trail[at];
      const side = shuffled(sides, random).find((side) => isPassage(grid.across(cell, side)) && !inside.has(grid.across(cell, side)));
      if (side === undefined) {
        trail.splice(at, 1);
        continue;
      }
      openUp(work, grid.edge(cell, side));
      inside.add(grid.across(cell, side));
      trail.push(grid.across(cell, side));
    }
  }
  // Ways round: some of the dead ends are opened at the far end too.
  for (const cell of passages) {
    const shut = sides.filter((side) => isPassage(grid.across(cell, side)) && isShut(edges[grid.edge(cell, side)]));
    const ways = sides.filter((side) => isPassage(grid.across(cell, side))).length - shut.length;
    if (ways === 1 && shut.length > 0 && random() * 100 < settings.loops) openUp(work, grid.edge(cell, shut[randomInt(random, shut.length)]));
  }

  // Each chamber has a way in, and often another. Joining up makes sure of the first.
  wallOff(work);
  for (const { cells } of chambers) {
    const ways = cells.flatMap((cell) => sides.filter((side) => isPassage(grid.across(cell, side))).map((side) => grid.edge(cell, side)));
    if (ways.length === 0) continue;
    for (let count = 1 + Number(random() < 0.3 + settings.loops / 150); count > 0; count--) openUp(work, ways[randomInt(random, ways.length)]);
  }
}

