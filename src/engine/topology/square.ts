/** Squares. Sides: right, bottom, left, top. */
import { CELL, type Topology } from './topology';

const STEPS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

const HALF = CELL / 2;

const between = (value: number, one: number, other: number) => value >= Math.min(one, other) && value <= Math.max(one, other);

export const square: Topology = {
  kind: 'square',
  sides: 4,
  cell: 'square',
  across: (column, row, side) => [column + STEPS[side][0], row + STEPS[side][1]],
  centre: (column, row) => ({ x: (column + 0.5) * CELL, y: (row + 0.5) * CELL }),
  corners: [
    { x: HALF, y: -HALF },
    { x: HALF, y: HALF },
    { x: -HALF, y: HALF },
    { x: -HALF, y: -HALF },
  ],
  extent: (width, height) => ({ width: width * CELL, height: height * CELL }),
  at: ({ x, y }) => [Math.floor(x / CELL), Math.floor(y / CELL)],
  // A rectangle, dragged from corner to corner.
  inBlock: ([x1, y1], [x2, y2], [x, y]) => between(x, x1, x2) && between(y, y1, y2),
  footprint: ([column, row], width, height) => Array.from({ length: width * height }, (_, i) => [column + (i % width), row + Math.floor(i / width)] as const),
  straight: true,
  tile: { width: CELL, height: CELL, lines: `M0 0H${CELL}M0 0V${CELL}` },
};
