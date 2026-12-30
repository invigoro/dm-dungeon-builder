/** Placing rooms apart from one another, and linking them with passages. */
import { SOLID } from '../dungeon';
import { randomInt } from '../../kit/rng';
import { dig, digging, findWay, turning } from './dig';
import { apart, around, flood, isAtRim, makeRoom, type Work } from './work';

export interface Placed {
  id: number;
  cells: readonly number[];
  /** A cell in the middle, or near it. */
  middle: number;
}

/** Makes a shape about so big, starting from a cell; or null if it won't go there. */
type Shape = (at: number, width: number, height: number) => number[] | null;

/** A plain room: a rectangle in squares, and a hexagon in hexes. */
export const plain =
  ({ grid }: Work): Shape =>
  (at, width, height) =>
    grid.footprint(...grid.place(at), width, height);

/** A round room. */
export const round =
  ({ grid }: Work): Shape =>
  (at, width) =>
    flood(grid, at, (cell) => apart(grid, at, cell) <= width / 2 - 0.2);

/** Two plain rooms run together: an L, a T or a cross. */
export const crossed =
  ({ grid, random }: Work): Shape =>
  (at, width, height) => {
    const [column, row] = grid.place(at);
    const [thin, low] = [Math.max(2, Math.ceil(width / 2)), Math.max(2, Math.ceil(height / 2))];
    const one = grid.footprint(column, row + randomInt(random, height - low + 1), width, low);
    const other = grid.footprint(column + randomInt(random, width - thin + 1), row, thin, height);
    if (!one || !other) return null;
    const cells = new Set([...one, ...other]);
    // In hexes the two can miss each other.
    return flood(grid, one[0], (cell) => cells.has(cell)).length === cells.size ? [...cells] : null;
  };

/** A clearing, with a ragged edge. */
export const ragged =
  ({ grid }: Work, hills: Float32Array): Shape =>
  (at, width) =>
    flood(grid, at, (cell) => apart(grid, at, cell) <= (width / 2) * (0.55 + 0.75 * hills[cell]));

/** Whether there's nothing open within so many steps of some cells. */
function isClear({ grid, ground }: Work, cells: readonly number[], margin: number): boolean {
  const seen = new Set(cells);
  let edge = cells;
  for (let i = 0; i < margin; i++) {
    const next: number[] = [];
    for (const cell of edge) {
      for (const beside of around(grid, cell)) {
        if (seen.has(beside)) continue;
        if (ground[beside] !== SOLID) return false;
        seen.add(beside);
        next.push(beside);
      }
    }
    edge = next;
  }
  return true;
}

/**
 * Places rooms at random until they take up a share of the free cells, or there's nowhere left. At
 * least one is placed wherever anything's free, however small it has to be.
 */
export function placeRooms(work: Work, { share, margin, shape }: { share: number; margin: number; shape(): Shape }): Placed[] {
  const { grid, random, settings, free, ground, cells, whole } = work;
  const placed: Placed[] = [];
  if (cells.length === 0) return placed;
  const roomy = whole && Math.min(grid.width, grid.height) >= 12;
  const fits = (found: number[] | null): found is number[] =>
    found !== null && found.length > 0 && found.every((cell) => free[cell] && ground[cell] === SOLID && !(roomy && isAtRim(grid, cell)));

  // A room is never more than half as wide as what it's in.
  const most = Math.max(3, Math.floor(Math.sqrt(cells.length) * (whole ? 0.45 : 0.9)));
  const [smallest, largest] = [Math.min(settings.smallest, most), Math.min(settings.largest, most)];
  const size = () => smallest + Math.floor(((random() + random()) / 2) * (largest - smallest + 1));
  const add = (found: readonly number[]) => {
    const middle = [...found].sort((one, other) => one - other)[found.length >> 1];
    placed.push({ id: makeRoom(work, found), cells: found, middle });
  };

  let wanted = share * cells.length;
  for (let tries = 60 + cells.length / 5; tries > 0 && wanted > 0; tries--) {
    const found = shape()(cells[randomInt(random, cells.length)], size(), size());
    if (!fits(found) || !isClear(work, found, margin)) continue;
    add(found);
    wanted -= found.length;
  }
  for (let width = smallest; placed.length === 0 && width > 1; width--) {
    for (let tries = 40; tries > 0 && placed.length === 0; tries--) {
      const found = plain(work)(cells[randomInt(random, cells.length)], width, width);
      if (fits(found) && isClear(work, found, 0)) add(found);
    }
  }
  if (placed.length === 0) add(flood(grid, cells[randomInt(random, cells.length)], (cell) => free[cell] === 1 && ground[cell] === SOLID, 6));
  return placed;
}

/** Links rooms with passages: the shortest set that joins them all, then more for ways round. */
export function linkRooms(work: Work, rooms: readonly Placed[], twisty: Float32Array): void {
  const { grid, random, roomAt, settings } = work;
  const away = (one: number, other: number) => apart(grid, rooms[one].middle, rooms[other].middle);
  const links: [number, number][] = [];
  const nearest = rooms.map((_, i) => ({ to: 0, distance: i === 0 ? 0 : away(0, i) }));
  const outside = new Set(rooms.keys());
  outside.delete(0);
  while (outside.size > 0) {
    let next = -1;
    for (const each of outside) if (next < 0 || nearest[each].distance < nearest[next].distance) next = each;
    outside.delete(next);
    links.push([nearest[next].to, next]);
    for (const each of outside) {
      const distance = away(next, each);
      if (distance < nearest[each].distance) nearest[each] = { to: next, distance };
    }
  }
  const linked = new Set(links.map(([one, other]) => Math.min(one, other) * rooms.length + Math.max(one, other)));
  for (const one of rooms.keys()) {
    const near = [...rooms.keys()].filter((other) => other !== one).sort((a, b) => away(one, a) - away(one, b));
    for (const other of near.slice(0, 3)) {
      const link = Math.min(one, other) * rooms.length + Math.max(one, other);
      if (linked.has(link) || random() * 100 >= settings.loops * 0.45) continue;
      linked.add(link);
      links.push([one, other]);
    }
  }

  const cost = digging(work, twisty);
  for (const [one, other] of links) {
    const [from, to] = [rooms[one], rooms[other]];
    const way = findWay(work, {
      from: from.cells,
      to: (cell) => roomAt[cell] === to.id && to.id !== 0,
      toward: to.middle,
      // Round other rooms, never through them.
      enter: (cell) => (roomAt[cell] !== 0 ? Infinity : cost(cell)),
      turn: turning(work),
    });
    if (way) dig(work, way, settings.passage);
  }
}

/** Passages that go nowhere, dug out from the others and given up on. */
export function digEnds(work: Work): void {
  const { grid, random, settings, cells, ground, roomAt, free } = work;
  const passages = cells.filter((cell) => ground[cell] !== SOLID && roomAt[cell] === 0);
  if (passages.length === 0) return;
  /** Whether a cell's rock, with nothing open beside it but where it was come from. */
  const isRock = (cell: number, from: readonly number[]) =>
    cell >= 0 && free[cell] === 1 && ground[cell] === SOLID && !isAtRim(grid, cell) && around(grid, cell).every((beside) => ground[beside] === SOLID || from.includes(beside));
  for (let tries = Math.round((settings.ends / 100) * (cells.length / 22)); tries > 0; tries--) {
    let cell = passages[randomInt(random, passages.length)];
    let side = randomInt(random, grid.sides);
    const way = [cell];
    for (let long = 2 + randomInt(random, 6); long > 0; long--) {
      if (random() < settings.winding / 400) side = (side + (random() < 0.5 ? 1 : grid.sides - 1)) % grid.sides;
      const next = grid.across(cell, side);
      // The first is beside the passage it leaves, as well as the cell it leaves from.
      if (!isRock(next, way.length === 1 ? [cell, ...around(grid, cell)] : way)) break;
      way.push((cell = next));
    }
    if (way.length < 3) continue;
    for (const each of dig(work, way)) passages.push(each);
  }
}
