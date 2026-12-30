/**
 * What a grid's shape decides: how many sides a cell has, what's across each, and where it's drawn.
 * Squares and hexes each have one of these, and nothing else in the site may do its own arithmetic
 * on neighbours, edges or corners: it asks a Grid (grid.ts), which asks one of these.
 *
 * Cells are numbered row by row from the top left. A cell's sides are numbered clockwise from the
 * one facing right, so that the side opposite another is half way round. Side `n` runs from corner
 * `n` to the next one clockwise.
 */

export type GridKind = 'square' | 'hex';
export const GRID_KINDS: readonly GridKind[] = ['square', 'hex'];

export interface Point {
  x: number;
  y: number;
}

/** How wide a cell is, in map units: across a square, or from one upright side of a hex to the other. */
export const CELL = 40;

export interface Topology {
  kind: GridKind;
  sides: number;
  /** What a cell is called: "square", "hex". */
  cell: string;
  /** The column and row across a side from a cell's. They may be off the map. */
  across(column: number, row: number, side: number): readonly [column: number, row: number];
  /** The middle of a cell. */
  centre(column: number, row: number): Point;
  /** Each corner, from a cell's middle. */
  corners: readonly Point[];
  /** How big a map of so many cells is. */
  extent(width: number, height: number): { width: number; height: number };
  /** The column and row under a point. They may be off the map. */
  at(point: Point): readonly [column: number, row: number];
  /** Whether a cell is in the block dragged from one cell to another. */
  inBlock(from: readonly [number, number], to: readonly [number, number], cell: readonly [number, number]): boolean;
  /** The cells of a plain room about so many across and down, with its top left near a cell. They may be off the map. */
  footprint(at: readonly [number, number], width: number, height: number): (readonly [column: number, row: number])[];
  /** Whether rectangles fit together with straight sides, so that a building can be split into them. */
  straight: boolean;
  /** A piece of the grid's lines that repeats across the whole map, for drawing them as a pattern. */
  tile: { width: number; height: number; lines: string };
}
