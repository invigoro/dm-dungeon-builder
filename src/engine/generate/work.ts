/**
 * A level while it's being generated. Unlike a finished level it's changed in place, and only its
 * free cells are: everything else is the game master's, or outside the area being rerolled.
 */
import { edgeCode, groundCode, MOST_ROOMS, NONE, SOLID, type Level, type Room } from '../dungeon';
import { isShut } from '../paths';
import { gridOf, type Grid } from '../topology/grid';
import { CELL } from '../topology/topology';
import type { Random } from '../../kit/rng';
import type { Settings } from './settings';

export const FLOOR = groundCode('floor');
export const PLANKS = groundCode('planks');
export const WALL = edgeCode('wall');

export interface Work {
  grid: Grid;
  kind: Level['kind'];
  width: number;
  height: number;
  settings: Settings;
  random: Random;
  /** 1 for each cell that can be changed. */
  free: Uint8Array;
  /** The free cells. */
  cells: readonly number[];
  /** Whether the whole level's being made, rather than an area of one. */
  whole: boolean;
  /** Whether rooms are built, with walls between them, or natural, and open to one another. */
  built: boolean;
  /** The level it started as. */
  before: Level;
  ground: Uint8Array;
  edges: Uint8Array;
  roomAt: Uint16Array;
  /** The rooms that were kept. */
  kept: Room[];
  /** The ids of the rooms made so far. */
  made: number[];
  wayIn: number;
  /** The edges to leave open, or put a door on, when walls go up between one place and the next. */
  openings: Set<number>;
  /** A cell to come in near, from the edge of the map, when it matters where; or -1. */
  front: number;
  /** What's put down to cross anything that can't be walked on. */
  crossing: number;
}

/**
 * A level ready to be worked on. `blank` clears the free cells first; without it, they're only to
 * have their doors, ground or names changed.
 */
export function workOn(before: Level, settings: Settings, random: Random, { area, blank, built }: { area?: Iterable<number>; blank: boolean; built: boolean }): Work {
  const grid = gridOf(before);
  const free = new Uint8Array(grid.cells);
  if (area) for (const cell of area) free[cell] = 1 - before.locked[cell];
  else before.locked.forEach((locked, cell) => (free[cell] = 1 - locked));

  const { kind, width, height, wayIn } = before;
  const cells = [...free.keys()].filter((cell) => free[cell] === 1);
  const work: Work = {
    grid,
    kind,
    width,
    height,
    settings,
    random,
    free,
    cells,
    whole: area === undefined,
    built,
    before,
    ground: before.ground.slice(),
    edges: before.edges.slice(),
    roomAt: before.roomAt.slice(),
    kept: [],
    made: [],
    wayIn: blank && wayIn >= 0 && free[wayIn] ? -1 : wayIn,
    openings: new Set(),
    front: -1,
    crossing: PLANKS,
  };
  if (blank) {
    for (const cell of cells) {
      work.ground[cell] = SOLID;
      work.roomAt[cell] = 0;
      for (let side = 0; side < grid.sides; side++) if (grid.edge(cell, side) >= 0) work.edges[grid.edge(cell, side)] = NONE;
    }
  }
  const left = new Set(work.roomAt);
  // A room whose cells have all gone stays only if the game master wrote something in it.
  work.kept = before.rooms.filter((room) => left.has(room.id) || (!room.made && !before.roomAt.includes(room.id)));
  eachEdge(work, (edge) => !isShut(work.edges[edge]) && work.openings.add(edge));
  return work;
}

/** Every edge between two open cells. */
export function eachEdge(work: Work, visit: (edge: number, cell: number, other: number) => void): void {
  const { grid, ground } = work;
  for (let cell = 0; cell < grid.cells; cell++) {
    if (ground[cell] === SOLID) continue;
    for (let side = 0; side < grid.sides / 2; side++) {
      const other = grid.across(cell, side);
      if (other >= 0 && ground[other] !== SOLID) visit(grid.edge(cell, side), cell, other);
    }
  }
}

/** The cells round one, those off the map left out. */
export function around(grid: Grid, cell: number): number[] {
  const found: number[] = [];
  for (let side = 0; side < grid.sides; side++) if (grid.across(cell, side) >= 0) found.push(grid.across(cell, side));
  return found;
}

/** Whether a cell's at the edge of the map. */
export function isAtRim(grid: Grid, cell: number): boolean {
  for (let side = 0; side < grid.sides; side++) if (grid.across(cell, side) < 0) return true;
  return false;
}

/** How far apart the middles of two cells are, in cells. */
export function apart(grid: Grid, one: number, other: number): number {
  const [from, to] = [grid.centre(one), grid.centre(other)];
  return Math.hypot(from.x - to.x, from.y - to.y) / CELL;
}

/** Cells reached from one by steps that are allowed, itself first, in the order they're reached. */
export function flood(grid: Grid, from: number, allowed: (cell: number, before: number, side: number) => boolean, most = Infinity): number[] {
  const found = new Set([from]);
  for (const cell of found) {
    for (let side = 0; side < grid.sides; side++) {
      if (found.size >= most) return [...found];
      const next = grid.across(cell, side);
      if (next >= 0 && !found.has(next) && allowed(next, cell, side)) found.add(next);
    }
  }
  return [...found];
}

/** Opens cells up as a new room, and gives its id; or 0, opening them all the same, if there are too many rooms already. */
export function makeRoom(work: Work, cells: readonly number[]): number {
  for (const cell of cells) if (work.ground[cell] === SOLID) work.ground[cell] = FLOOR;
  if (work.kept.length + work.made.length >= MOST_ROOMS) return 0;
  const taken = new Set([...work.kept.map((room) => room.id), ...work.made]);
  let id = 1;
  while (taken.has(id)) id++;
  for (const cell of cells) work.roomAt[cell] = id;
  work.made.push(id);
  return id;
}

/**
 * Puts up walls between places that ought to have them, but for the edges that have been opened.
 * Built places have them round every room, and between what's new and what was kept. Natural ones
 * have them only round what the game master drew.
 */
export function wallOff(work: Work): void {
  const { free, roomAt, edges, built, openings, before } = work;
  eachEdge(work, (edge, cell, other) => {
    if (edges[edge] !== NONE || openings.has(edge) || (!free[cell] && !free[other])) return;
    const seam = free[cell] !== free[other];
    const drawn = seam && before.locked[free[cell] ? other : cell] === 1;
    if (built ? seam || roomAt[cell] !== roomAt[other] : drawn) edges[edge] = WALL;
  });
}

/** Opens an edge, whatever's on it, and remembers to leave it open. */
export function openUp(work: Work, edge: number): void {
  if (isShut(work.edges[edge])) work.edges[edge] = NONE;
  work.openings.add(edge);
}
