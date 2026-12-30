/**
 * Hexes, a point at the top, in rows, each odd row half a cell to the right. Sides: right, lower
 * right, lower left, left, upper left, upper right.
 */
import { CELL, type Point, type Topology } from './topology';

/** From a hex's middle to a corner, which is also how long a side is. */
const RADIUS = CELL / Math.sqrt(3);
/** From one row's middles to the next's. */
const ROW = RADIUS * 1.5;

const odd = (row: number) => row & 1;

/** The column and row in axes that run along the hexes, where distances are plain sums. */
const axial = (column: number, row: number) => [column - (row - odd(row)) / 2, row] as const;
const offset = (q: number, r: number) => [q + (r - odd(r)) / 2, r] as const;

/** How many steps it is from one hex to another. */
function steps([c1, r1]: readonly [number, number], [c2, r2]: readonly [number, number]): number {
  const [q1, s1] = axial(c1, r1);
  const [q2, s2] = axial(c2, r2);
  const [dq, dr] = [q1 - q2, s1 - s2];
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

const corner = (index: number): Point => {
  const angle = (Math.PI / 180) * (60 * index - 30);
  return { x: RADIUS * Math.cos(angle), y: RADIUS * Math.sin(angle) };
};

const centre = (column: number, row: number): Point => ({ x: (column + 0.5 + odd(row) / 2) * CELL, y: RADIUS + row * ROW });

const HALF = CELL / 2;

export const hex: Topology = {
  kind: 'hex',
  sides: 6,
  cell: 'hex',
  across: (column, row, side) => {
    const right = odd(row);
    switch (side) {
      case 0:
        return [column + 1, row];
      case 1:
        return [column + right, row + 1];
      case 2:
        return [column + right - 1, row + 1];
      case 3:
        return [column - 1, row];
      case 4:
        return [column + right - 1, row - 1];
      default:
        return [column + right, row - 1];
    }
  },
  centre,
  corners: [0, 1, 2, 3, 4, 5].map(corner),
  extent: (width, height) => ({ width: (width + (height > 1 ? 0.5 : 0)) * CELL, height: ROW * (height - 1) + RADIUS * 2 }),
  at: ({ x, y }) => {
    // The point along the hexes' axes, then rounded so the three axes still add up to nothing.
    const r = (y - RADIUS) / ROW;
    const q = (x - HALF) / CELL - r / 2;
    let [near, down] = [Math.round(q), Math.round(r)];
    const third = Math.round(-q - r);
    const off = [Math.abs(near - q), Math.abs(down - r), Math.abs(third + q + r)];
    if (off[0] > off[1] && off[0] > off[2]) near = -down - third;
    else if (off[1] > off[2]) down = -near - third;
    // Adding nothing turns -0 into 0.
    return offset(near + 0, down + 0);
  },
  // A hexagon, dragged from its middle outwards, as rectangles are ragged on hexes.
  inBlock: (from, to, cell) => steps(from, cell) <= steps(from, to),
  // A hexagon, drawn out into a longer one when it's wider than it's tall, or the other way about.
  footprint: ([column, row], width, height) => {
    const around = Math.floor((Math.min(width, height) - 1) / 2);
    const found = new Map<string, readonly [number, number]>();
    for (let along = 0; along <= Math.abs(width - height); along++) {
      const [c, r] = width > height ? [column + around + along, row + around] : [column + around, row + around + along];
      for (let down = -around; down <= around; down++) {
        for (let over = -around - 1; over <= around + 1; over++) {
          const each = [c + over, r + down] as const;
          if (steps([c, r], each) <= around) found.set(each.join(), each);
        }
      }
    }
    return [...found.values()];
  },
  straight: false,
  // Two rows of hexes, by the lines round one and the upright between two of the next row.
  tile: {
    width: CELL,
    height: ROW * 2,
    lines: [
      `M0 ${RADIUS / 2}L${HALF} 0L${CELL} ${RADIUS / 2}`,
      `M0 ${RADIUS / 2}V${RADIUS * 1.5}L${HALF} ${RADIUS * 2}L${CELL} ${RADIUS * 1.5}V${RADIUS / 2}`,
      `M${HALF} ${RADIUS * 2}V${RADIUS * 3}`,
    ].join(''),
  },
};
