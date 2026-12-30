/**
 * A grid of cells of some size, square or hex: what everything else asks about neighbours, edges
 * and places.
 *
 * Every edge between two cells has one number. A cell owns the first half of its sides, so a side
 * in the second half is the first half of the neighbour's. Numbers for owned sides at the map's rim
 * are never used, so an edge's number doesn't depend on how many rows there are.
 */
import { hex } from './hex';
import { square } from './square';
import { type GridKind, type Point, type Topology } from './topology';

const TOPOLOGIES: Record<GridKind, Topology> = { square, hex };

export interface Grid {
  kind: GridKind;
  width: number;
  height: number;
  topology: Topology;
  sides: number;
  /** How many cells there are. */
  cells: number;
  /** How many numbers for edges there are, the unused ones included. */
  edges: number;
  /** How big the map is, in map units. */
  extent: { width: number; height: number };
  /** The cell at a column and row, or -1 off the map. */
  cell(column: number, row: number): number;
  /** A cell's column and row. */
  place(cell: number): readonly [column: number, row: number];
  /** The cell across a side, or -1 off the map. */
  across(cell: number, side: number): number;
  /** The number of the edge at a side, or -1 at the map's rim. */
  edge(cell: number, side: number): number;
  /** The cell that owns an edge, the side it is, and the cell across it. */
  edgeAt(edge: number): { cell: number; side: number; other: number };
  centre(cell: number): Point;
  /** The two ends of a cell's side, clockwise. */
  side(cell: number, side: number): readonly [Point, Point];
  /** The cell under a point, or -1 off the map. */
  at(point: Point): number;
  /** The side of a cell nearest a point, how far it is, and how far the next nearest is. */
  nearestSide(cell: number, point: Point): { side: number; distance: number; next: number };
  /** The cells in a block dragged from one cell to another. */
  block(from: number, to: number): number[];
  /** The cells of a plain room about so many across and down, its top left near a column and row; or null if it isn't all on the map. */
  footprint(column: number, row: number, width: number, height: number): number[] | null;
}

/** How far a point is from a line between two others. */
function distanceTo(point: Point, from: Point, to: Point): number {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const along = Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(point.x - from.x - along * dx, point.y - from.y - along * dy);
}

export function createGrid(kind: GridKind, width: number, height: number): Grid {
  const topology = TOPOLOGIES[kind];
  const { sides } = topology;
  const half = sides / 2;
  const cells = width * height;

  const cell = (column: number, row: number) => (column >= 0 && row >= 0 && column < width && row < height ? row * width + column : -1);
  const place = (cell: number) => [cell % width, Math.floor(cell / width)] as const;

  // Asked for so often, when walls are traced and areas filled, that it's worked out once.
  const neighbours = new Int32Array(cells * sides);
  for (let at = 0; at < cells; at++) {
    const [column, row] = place(at);
    for (let side = 0; side < sides; side++) neighbours[at * sides + side] = cell(...topology.across(column, row, side));
  }

  const across = (at: number, side: number) => neighbours[at * sides + side];
  const centre = (at: number) => topology.centre(...place(at));
  const side = (at: number, side: number) => {
    const { x, y } = centre(at);
    const [from, to] = [topology.corners[side], topology.corners[(side + 1) % sides]];
    return [
      { x: x + from.x, y: y + from.y },
      { x: x + to.x, y: y + to.y },
    ] as const;
  };

  return {
    kind,
    width,
    height,
    topology,
    sides,
    cells,
    edges: cells * half,
    extent: topology.extent(width, height),
    cell,
    place,
    across,
    edge: (at, side) => {
      const other = across(at, side);
      if (other < 0) return -1;
      return side < half ? at * half + side : other * half + side - half;
    },
    edgeAt: (edge) => {
      const [at, side] = [Math.floor(edge / half), edge % half];
      return { cell: at, side, other: across(at, side) };
    },
    centre,
    side,
    at: (point) => cell(...topology.at(point)),
    nearestSide: (at, point) => {
      let nearest = { side: 0, distance: Infinity, next: Infinity };
      for (let each = 0; each < sides; each++) {
        const distance = distanceTo(point, ...side(at, each));
        if (distance < nearest.distance) nearest = { side: each, distance, next: nearest.distance };
        else if (distance < nearest.next) nearest.next = distance;
      }
      return nearest;
    },
    block: (from, to) => {
      const [start, end] = [place(from), place(to)];
      const found: number[] = [];
      for (let at = 0; at < cells; at++) if (topology.inBlock(start, end, place(at))) found.push(at);
      return found;
    },
    footprint: (column, row, width, height) => {
      const found = topology.footprint([column, row], width, height).map(([column, row]) => cell(column, row));
      return found.includes(-1) ? null : found;
    },
  };
}

/** The grids asked for lately, the last one first. */
const recent: Grid[] = [];
const MOST_KEPT = 12;

/** The grid of something with a kind and a size. A few are kept, as it's nearly always the same one, or that of another level. */
export function gridOf({ kind, width, height }: { kind: GridKind; width: number; height: number }): Grid {
  const at = recent.findIndex((grid) => grid.kind === kind && grid.width === width && grid.height === height);
  if (at === 0) return recent[0];
  const [grid] = at > 0 ? recent.splice(at, 1) : [createGrid(kind, width, height)];
  recent.unshift(grid);
  if (recent.length > MOST_KEPT) recent.pop();
  return grid;
}
