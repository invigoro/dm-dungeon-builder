/** Digging ways from one place to another, which is how every layout makes sure that all of it can be reached. */
import { SOLID } from '../dungeon';
import { isShut, isWalkable } from '../paths';
import { createHeap } from './heap';
import { apart, around, flood, FLOOR, openUp, wallOff, type Work } from './work';

export interface Trip {
  from: readonly number[];
  /** Whether a cell is somewhere it could end. */
  to(cell: number): boolean;
  /** A cell to head for, which finds the way sooner. */
  toward?: number;
  /** What it costs to go into a cell: Infinity if it can't. */
  enter(cell: number): number;
  /** What it costs to turn. */
  turn?: number;
  /** Whether it goes through everything, whatever's there: a river does. */
  anywhere?: boolean;
  /** Whether it can cut through rock that's being kept, when there's no other way. */
  through?: boolean;
}

/**
 * The cheapest way from some cells to another, both ends included, or null if there isn't one. It
 * can go through a wall, at a cost, unless both sides of it are being kept.
 */
export function findWay(work: Work, { from, to, toward, enter, turn = 0, anywhere = false, through = false }: Trip): number[] | null {
  const { grid, free, ground, edges } = work;
  const { sides } = grid;
  // Each cell is looked at once for each side it can be come in by, so that turning can cost something.
  const best = new Float32Array(grid.cells * sides).fill(Infinity);
  const came = new Int32Array(grid.cells * sides);
  const done = new Uint8Array(grid.cells * sides);
  const start = new Uint8Array(grid.cells);
  for (const cell of from) start[cell] = 1;
  const left = toward === undefined ? () => 0 : (cell: number) => apart(grid, cell, toward) * 0.9;
  const heap = createHeap();

  const step = (cell: number, side: number, spent: number, before: number) => {
    const next = grid.across(cell, side);
    if (next < 0 || start[next]) return;
    let cost = spent;
    if (!anywhere) {
      if (ground[next] === SOLID && !free[next]) {
        if (!through) return;
        cost += 3;
      }
      if (ground[next] !== SOLID && ground[cell] !== SOLID && isShut(edges[grid.edge(cell, side)])) {
        if (!free[cell] && !free[next]) return;
        cost += 2;
      }
    }
    if (!to(next)) cost += enter(next);
    const state = next * sides + side;
    if (cost >= best[state]) return;
    best[state] = cost;
    came[state] = before;
    heap.push(cost + left(next), state);
  };

  for (const cell of from) for (let side = 0; side < sides; side++) step(cell, side, 0, -cell - 1);
  while (heap.size > 0) {
    const state = heap.pop();
    if (done[state]) continue;
    done[state] = 1;
    const cell = Math.floor(state / sides);
    if (to(cell)) {
      const way: number[] = [];
      let at = state;
      while (at >= 0) {
        way.push(Math.floor(at / sides));
        at = came[at];
      }
      return [...way, -at - 1].reverse();
    }
    for (let side = 0; side < sides; side++) step(cell, side, best[state] + (side === state % sides ? 0 : turn), state);
  }
  return null;
}

/** The cells a passage takes up at one of the cells on its way: more than that one, if it's wide. */
function brush({ grid }: Work, cell: number, width: number): number[] {
  if (width <= 1) return [];
  if (width > 2) return around(grid, cell);
  return [grid.across(cell, 0), grid.across(cell, 1)].filter((each) => each >= 0);
}

/**
 * Digs along a way: opens solid cells, lays planks over what can't be walked on, and goes through
 * walls. Gives the cells it dug.
 */
export function dig(work: Work, way: readonly number[], width = 1): number[] {
  const { grid, free, ground, roomAt, crossing } = work;
  const dug: number[] = [];
  const open = (cell: number) => {
    if (!free[cell] || isWalkable(ground[cell])) return;
    ground[cell] = ground[cell] === SOLID ? FLOOR : crossing;
    dug.push(cell);
  };
  for (const cell of way) {
    // Rock that was being kept is only on the way when it has to be. What's dug there is new.
    if (ground[cell] === SOLID) free[cell] = 1;
    open(cell);
  }
  const wide = new Set(way);
  for (const cell of [...dug]) {
    for (const beside of brush(work, cell, width)) {
      if (ground[beside] === SOLID) open(beside);
      if (roomAt[beside] === 0) wide.add(beside);
    }
  }
  for (let i = 1; i < way.length; i++) {
    const [one, other] = [way[i - 1], way[i]];
    const side = sideTo(work, one, other);
    openUp(work, grid.edge(one, side));
    // A wide passage meets a room with a wide opening.
    if (width === 1 || roomAt[one] === roomAt[other]) continue;
    const [outside, inside, inward] = roomAt[one] === 0 ? [one, other, side] : [other, one, sideTo(work, other, one)];
    if (roomAt[outside] !== 0) continue;
    for (const beside of brush(work, outside, width)) {
      if (!wide.has(beside) || ground[beside] === SOLID) continue;
      const across = grid.across(beside, inward);
      if (across >= 0 && roomAt[across] === roomAt[inside] && (free[beside] || free[across])) openUp(work, grid.edge(beside, inward));
    }
  }
  return dug;
}

const sideTo = ({ grid }: Work, from: number, to: number): number => {
  for (let side = 0; side < grid.sides; side++) if (grid.across(from, side) === to) return side;
  throw new Error('Those cells aren’t beside each other.');
};

/** How dear it is for a new passage to go through a cell: straight through rock is best, clear of rooms. */
export function digging(work: Work, twisty: Float32Array): (cell: number) => number {
  const { grid, free, ground, roomAt, settings } = work;
  const winding = settings.winding / 100;
  return (cell) => {
    if (ground[cell] !== SOLID) {
      if (isWalkable(ground[cell])) return roomAt[cell] === 0 ? 0.4 : 1;
      return free[cell] ? 1.5 : Infinity;
    }
    let cost = 1 + twisty[cell] * winding * 5;
    for (let side = 0; side < grid.sides; side++) {
      const beside = grid.across(cell, side);
      if (beside < 0) cost += 1;
      else if (roomAt[beside] !== 0) cost += 0.7;
    }
    return cost;
  };
}

/** What a passage's turns cost, by how winding they're meant to be. */
export const turning = ({ settings }: Work) => 0.2 + 2.8 * (1 - settings.winding / 100);

/** Every area that can be walked about in without leaving it, and which of them each cell's in, or -1. */
export function areasOf(work: Work): { areas: number[][]; areaAt: Int32Array } {
  const { grid, ground, edges } = work;
  const areaAt = new Int32Array(grid.cells).fill(-1);
  const areas: number[][] = [];
  for (let cell = 0; cell < grid.cells; cell++) {
    if (areaAt[cell] >= 0 || !isWalkable(ground[cell])) continue;
    const area = flood(grid, cell, (next, before, side) => isWalkable(ground[next]) && !isShut(edges[grid.edge(before, side)]));
    for (const each of area) areaAt[each] = areas.length;
    areas.push(area);
  }
  return { areas, areaAt };
}

/**
 * Joins every area to the rest: through a wall where they touch, by digging where they don't, and
 * over planks where something's in the way. Rock that's being kept is cut through only when there's no
 * other way. A wall between two rooms that are both kept never is, nor is lava the game master put there.
 * `over` is for a level that was joined up until its ground was laid: it's crossed there, and no rock is dug.
 */
export function joinUp(work: Work, twisty: Float32Array, width = 1, over = false): void {
  wallOff(work);
  const { areas, areaAt } = areasOf(work);
  const enter = digging(work, twisty);
  const waiting = new Set(areas.keys());
  while (waiting.size > 1) {
    // The smallest first, as it's the quickest to look round.
    let from = -1;
    for (const each of waiting) if (from < 0 || areas[each].length < areas[from].length) from = each;
    waiting.delete(from);
    const trip = { from: areas[from], to: (cell: number) => areaAt[cell] >= 0 && areaAt[cell] !== from, enter, turn: turning(work) };
    const onFoot = { ...trip, enter: (cell: number) => (work.ground[cell] === SOLID ? Infinity : enter(cell)) };
    const way = (over ? findWay(work, onFoot) : null) ?? findWay(work, trip) ?? findWay(work, { ...trip, through: true });
    if (!way) continue;
    const into = areaAt[way.at(-1)!];
    for (const cell of [...areas[from], ...dig(work, way, width)]) {
      areaAt[cell] = into;
      areas[into].push(cell);
    }
    areas[from] = [];
  }
  wallOff(work);
}
