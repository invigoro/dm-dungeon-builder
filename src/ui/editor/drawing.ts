/**
 * What the map's made of, as SVG paths. However large a level is, it's a handful of paths: one for
 * each kind of ground, and four for everything on its edges.
 */
import { EDGES, GROUNDS, SOLID, type Edge, type Ground, type Level } from '../../engine/dungeon';
import { outline } from '../../engine/outline';
import { gridOf } from '../../engine/topology/grid';
import { CELL } from '../../engine/topology/topology';

/** The names of what can be painted, in the order they're offered. */
export const GROUND_NAMES: Record<Ground, string> = {
  solid: 'Solid',
  floor: 'Floor',
  water: 'Water',
  'deep-water': 'Deep water',
  lava: 'Lava',
  chasm: 'Chasm',
  rubble: 'Rubble',
  undergrowth: 'Undergrowth',
  planks: 'Planks',
};

export const EDGE_NAMES: Record<Edge, string> = {
  none: 'Nothing',
  wall: 'Wall',
  door: 'Door',
  'locked-door': 'Locked door',
  'barred-door': 'Barred door',
  'secret-door': 'Secret door',
  portcullis: 'Portcullis',
  window: 'Window',
  archway: 'Archway',
};

/** The outline of every open cell, which is also where walls draw themselves. */
export const openPath = (level: Level): string => outline(gridOf(level), (cell) => level.ground[cell] !== SOLID);

/** Each kind of ground on the level but plain floor, which lies under the rest, and its outline. */
export function groundPaths(level: Level): { ground: Ground; path: string }[] {
  const grid = gridOf(level);
  const there = new Set(level.ground);
  return GROUNDS.flatMap((ground, code) =>
    code === SOLID || ground === 'floor' || !there.has(code) ? [] : [{ ground, path: outline(grid, (cell) => level.ground[cell] === code) }],
  );
}

/** What's on the edges, by how it's drawn. */
export interface EdgePaths {
  /** Thick lines: walls, and what's left of one either side of a door. */
  walls: string;
  /** Outlined boxes: doors. */
  leaves: string;
  /** Thin lines: the marks that tell one kind of door from another. */
  marks: string;
  /** Filled shapes: locks, and a portcullis's bars. */
  dots: string;
}

/**
 * A place on an edge: how far along it, from 0 to 1, and how far to its side, in cells. Marks are also
 * so many cells further on, so that they keep their shape however long the edge is.
 */
type Spot = readonly [along: number, aside: number, on?: number];

/** One kind of thing on an edge: lines through spots for each way of drawing, a closed shape ending with 'close'. */
type Shape = Partial<Record<keyof EdgePaths, readonly (readonly [...Spot[]])[]>>;

const box = (from: number, to: number, half: number): Spot[] => [
  [from, -half],
  [to, -half],
  [to, half],
  [from, half],
];
const diamond = (at: number, size: number): Spot[] => [
  [at, 0, -size],
  [at, -size],
  [at, 0, size],
  [at, size],
];
const STUBS: Spot[][] = [
  [[0, 0], [0.18, 0]],
  [[0.82, 0], [1, 0]],
];
/** Drawn round an edge's middle, from places in cells. */
const middle = (...places: [on: number, aside: number][]): Spot[] => places.map(([on, aside]) => [0.5, aside, on]);
const LEAF = [box(0.18, 0.82, 0.09)];

const SHAPES: Record<Edge, Shape> = {
  none: {},
  wall: { walls: [[[0, 0], [1, 0]]] },
  door: { walls: STUBS, leaves: LEAF },
  'locked-door': { walls: STUBS, leaves: LEAF, dots: [diamond(0.5, 0.07)] },
  'barred-door': { walls: [...STUBS, [[0.1, 0.17], [0.9, 0.17]]], leaves: LEAF },
  'secret-door': {
    walls: [[[0, 0], [1, 0]]],
    leaves: [middle([-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18])],
    // An S.
    marks: [middle([0.09, -0.09], [0.03, -0.12], [-0.05, -0.11], [-0.08, -0.06], [-0.04, -0.01], [0.04, 0.01], [0.08, 0.06], [0.05, 0.11], [-0.03, 0.12], [-0.09, 0.09])],
  },
  portcullis: { walls: [[[0, 0], [0.08, 0]], [[0.92, 0], [1, 0]]], marks: [[[0, 0], [1, 0]]], dots: [0.2, 0.4, 0.6, 0.8].map((at) => diamond(at, 0.05)) },
  window: { walls: STUBS, leaves: [box(0.18, 0.82, 0.06)], marks: [[[0.18, 0], [0.82, 0]]] },
  archway: { walls: [...STUBS, [[0.18, -0.1], [0.18, 0.1]], [[0.82, -0.1], [0.82, 0.1]]] },
};
const CLOSED: ReadonlySet<string> = new Set(['leaves', 'dots']);

export function edgePaths(level: Level): EdgePaths {
  const grid = gridOf(level);
  const paths: Record<keyof EdgePaths, string[]> = { walls: [], leaves: [], marks: [], dots: [] };
  level.edges.forEach((code, edge) => {
    if (code === 0) return;
    const { cell, side } = grid.edgeAt(edge);
    const [from, to] = grid.side(cell, side);
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const length = Math.hypot(dx, dy);
    const at = ([along, aside, on = 0]: Spot) => {
      const x = from.x + dx * along + ((dx * on - dy * aside) / length) * CELL;
      const y = from.y + dy * along + ((dy * on + dx * aside) / length) * CELL;
      return `${+x.toFixed(2)} ${+y.toFixed(2)}`;
    };
    for (const [part, lines] of Object.entries(SHAPES[EDGES[code]]) as [keyof EdgePaths, Spot[][]][]) {
      for (const line of lines) paths[part].push(`M${line.map(at).join('L')}${CLOSED.has(part) ? 'Z' : ''}`);
    }
  });
  return { walls: paths.walls.join(''), leaves: paths.leaves.join(''), marks: paths.marks.join(''), dots: paths.dots.join('') };
}

/** The outline of some cells: a selected room, or where a block's being dragged. */
export function cellsPath(level: Level, cells: Iterable<number>): string {
  const picked = new Set(cells);
  return picked.size === 0 ? '' : outline(gridOf(level), (cell) => picked.has(cell));
}

/** A line along each of some edges. */
export function sidesPath(level: Level, edges: readonly number[]): string {
  const grid = gridOf(level);
  return edges
    .map((edge) => {
      const { cell, side } = grid.edgeAt(edge);
      const [from, to] = grid.side(cell, side);
      return `M${from.x} ${from.y}L${to.x} ${to.y}`;
    })
    .join('');
}
