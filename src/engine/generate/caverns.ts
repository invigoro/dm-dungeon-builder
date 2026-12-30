/** Caverns: random hills smoothed into caves, joined by tunnels, with their widest places numbered. */
import { SOLID } from '../dungeon';
import { isShut, isWalkable } from '../paths';
import { randomInt } from '../../kit/rng';
import { dig, digging, findWay, joinUp, turning } from './dig';
import { hills } from './noise';
import { apart, around, flood, FLOOR, isAtRim, makeRoom, type Work } from './work';

export function caverns(work: Work, twisty: Float32Array): void {
  const { grid, random, settings, cells, ground, free, whole } = work;
  const height = hills(grid, random, 2 + Math.round(settings.wide / 10));
  // Lower towards the edge of the map, so that caves close before they reach it rather than being cut off flat.
  if (whole) {
    const near = cells.filter((cell) => isAtRim(grid, cell));
    const steps = new Map(near.map((cell) => [cell, 0]));
    for (const cell of near) {
      const far = steps.get(cell)!;
      height[cell] -= 0.4 * (1 - far / 4);
      if (far < 3) for (const beside of around(grid, cell)) if (!steps.has(beside)) steps.set(beside, far + 1) && near.push(beside);
    }
  }
  const places = cells.filter((cell) => !whole || !isAtRim(grid, cell)).sort((one, other) => height[other] - height[one]);
  for (const cell of places.slice(0, Math.round(places.length * (0.36 + 0.26 * (settings.crowded / 100))))) ground[cell] = FLOOR;

  // Hollows too small to be anything are filled in again, but for the largest.
  const seen = new Set<number>();
  const caves = cells.flatMap((cell) => {
    if (ground[cell] === SOLID || seen.has(cell)) return [];
    const cave = flood(grid, cell, (next) => ground[next] !== SOLID && free[next] === 1);
    cave.forEach((each) => seen.add(each));
    return [cave];
  });
  const least = Math.min(Math.max(8, cells.length / 150), Math.max(0, ...caves.map((cave) => cave.length)));
  for (const cave of caves) if (cave.length < least) for (const cell of cave) ground[cell] = SOLID;

  joinUp(work, twisty, settings.passage);
  tunnel(work, twisty);
  numberChambers(work);
}

/** Digs between caves that are near each other through the rock but a long walk apart. */
function tunnel(work: Work, twisty: Float32Array): void {
  const { grid, random, settings, cells, ground, edges } = work;
  const open = cells.filter((cell) => isWalkable(ground[cell]));
  if (open.length === 0) return;
  const enter = digging(work, twisty);
  for (let tries = Math.round((settings.loops / 100) * (cells.length / 60)); tries > 0; tries--) {
    const from = open[randomInt(random, open.length)];
    const near = open.filter((cell) => apart(grid, from, cell) > 3 && apart(grid, from, cell) < 10);
    if (near.length === 0) continue;
    const to = near[randomInt(random, near.length)];
    const walk = flood(grid, from, (next, cell, side) => isWalkable(ground[next]) && !isShut(edges[grid.edge(cell, side)]) && apart(grid, from, next) < 14);
    if (walk.includes(to)) continue;
    const way = findWay(work, { from: [from], to: (cell) => cell === to, toward: to, enter, turn: turning(work) });
    if (way && way.length < 30) dig(work, way);
  }
}

/** Makes rooms of the widest places, each out from its middle as far as its walls, and leaves the ways between them as passages. */
function numberChambers(work: Work): void {
  const { grid, random, cells, ground, free, roomAt } = work;
  const isOpen = (cell: number) => cell >= 0 && free[cell] === 1 && ground[cell] !== SOLID && roomAt[cell] === 0;
  // How far each cell is from the nearest that isn't open.
  const deep = new Int32Array(grid.cells);
  const line: number[] = [];
  for (const cell of cells) {
    if (!isOpen(cell)) continue;
    for (let side = 0; side < grid.sides && deep[cell] === 0; side++) {
      if (isOpen(grid.across(cell, side))) continue;
      deep[cell] = 1;
      line.push(cell);
    }
  }
  for (const cell of line) {
    for (let side = 0; side < grid.sides; side++) {
      const next = grid.across(cell, side);
      if (!isOpen(next) || deep[next] > 0) continue;
      deep[next] = deep[cell] + 1;
      line.push(next);
    }
  }
  const chance = Float32Array.from({ length: grid.cells }, random);
  const middles = line.filter((cell) => deep[cell] >= 2).sort((one, other) => deep[other] + chance[other] - deep[one] - chance[one]);
  const near = new Set<number>();
  for (const middle of middles) {
    if (near.has(middle) || !isOpen(middle)) continue;
    const wide = Math.min(deep[middle] + 1, 7);
    const steps = new Map([[middle, 0]]);
    const reached = flood(grid, middle, (next, cell) => {
      if (!isOpen(next) || steps.get(cell)! >= wide + 2) return false;
      if (!steps.has(next)) steps.set(next, steps.get(cell)! + 1);
      return true;
    });
    const chamber = reached.filter((cell) => steps.get(cell)! <= wide);
    // The rest of a chamber already taken isn't one of its own.
    if (chamber.length < 9 || chamber.length < deep[middle] * deep[middle] * 1.6) continue;
    for (const cell of reached) near.add(cell);
    makeRoom(work, chamber);
  }
}
