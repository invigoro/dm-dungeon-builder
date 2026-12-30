import { describe, expect, it } from 'vitest';
import { createGrid, gridOf } from './grid';
import { CELL, GRID_KINDS } from './topology';

const range = (count: number) => Array.from({ length: count }, (_, i) => i);

describe.each(GRID_KINDS)('a %s grid', (kind) => {
  const grid = createGrid(kind, 7, 6);
  const sides = range(grid.sides);

  it('numbers cells row by row', () => {
    expect(grid.cells).toBe(42);
    expect(grid.cell(0, 0)).toBe(0);
    expect(grid.cell(6, 0)).toBe(6);
    expect(grid.cell(0, 1)).toBe(7);
    expect(grid.place(8)).toEqual([1, 1]);
    for (const [column, row] of [[-1, 0], [0, -1], [7, 0], [0, 6]]) expect(grid.cell(column, row)).toBe(-1);
  });

  it('gets back to a cell from across any side, by the side opposite', () => {
    for (const cell of range(grid.cells)) {
      for (const side of sides) {
        const other = grid.across(cell, side);
        if (other >= 0) expect(grid.across(other, (side + grid.sides / 2) % grid.sides)).toBe(cell);
      }
    }
  });

  it('gives a cell in the middle a different neighbour across each side, one cell’s width away', () => {
    const middle = grid.cell(3, 3);
    const around = sides.map((side) => grid.across(middle, side));
    expect(new Set(around).size).toBe(grid.sides);
    for (const cell of around) {
      const [one, other] = [grid.centre(middle), grid.centre(cell)];
      expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeCloseTo(CELL);
    }
  });

  it('gives the two cells beside an edge the same number for it, and no two edges the same', () => {
    const seen = new Map<number, string>();
    for (const cell of range(grid.cells)) {
      for (const side of sides) {
        const [edge, other] = [grid.edge(cell, side), grid.across(cell, side)];
        if (other < 0) {
          expect(edge).toBe(-1);
          continue;
        }
        expect(edge).toBeGreaterThanOrEqual(0);
        expect(edge).toBeLessThan(grid.edges);
        const pair = [cell, other].sort((a, b) => a - b).join();
        expect(seen.get(edge) ?? pair).toBe(pair);
        seen.set(edge, pair);
        const at = grid.edgeAt(edge);
        expect([at.cell, at.other].sort((a, b) => a - b).join()).toBe(pair);
        expect(grid.across(at.cell, at.side)).toBe(at.other);
      }
    }
  });

  it('draws two neighbours’ shared side in the same place, each clockwise', () => {
    const middle = grid.cell(3, 2);
    for (const side of sides) {
      const [from, to] = grid.side(middle, side);
      const [back, forth] = grid.side(grid.across(middle, side), (side + grid.sides / 2) % grid.sides);
      expect(from.x).toBeCloseTo(forth.x);
      expect(from.y).toBeCloseTo(forth.y);
      expect(to.x).toBeCloseTo(back.x);
      expect(to.y).toBeCloseTo(back.y);
    }
  });

  it('finds the cell under a point, anywhere in it', () => {
    for (const cell of range(grid.cells)) {
      const { x, y } = grid.centre(cell);
      expect(grid.at({ x, y })).toBe(cell);
      for (const side of sides) {
        const [corner] = grid.side(cell, side);
        expect(grid.at({ x: x + (corner.x - x) * 0.95, y: y + (corner.y - y) * 0.95 })).toBe(cell);
      }
    }
    expect(grid.at({ x: -5, y: 20 })).toBe(-1);
    expect(grid.at({ x: 20, y: grid.extent.height + 5 })).toBe(-1);
  });

  it('keeps every corner inside the map', () => {
    for (const cell of range(grid.cells)) {
      for (const side of sides) {
        const [{ x, y }] = grid.side(cell, side);
        expect(x).toBeGreaterThanOrEqual(-1e-6);
        expect(y).toBeGreaterThanOrEqual(-1e-6);
        expect(x).toBeLessThanOrEqual(grid.extent.width + 1e-6);
        expect(y).toBeLessThanOrEqual(grid.extent.height + 1e-6);
      }
    }
  });

  it('finds the side nearest a point', () => {
    const cell = grid.cell(2, 2);
    const middle = grid.centre(cell);
    for (const side of sides) {
      const [from, to] = grid.side(cell, side);
      const half = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
      expect(grid.nearestSide(cell, half)).toMatchObject({ side, distance: expect.closeTo(0) });
      const near = { x: half.x + (middle.x - half.x) * 0.2, y: half.y + (middle.y - half.y) * 0.2 };
      const found = grid.nearestSide(cell, near);
      expect(found).toMatchObject({ side, distance: expect.closeTo(CELL * 0.1) });
      expect(found.next).toBeGreaterThan(found.distance);
    }
  });

  it('makes a block of one cell from one cell', () => {
    expect(grid.block(9, 9)).toEqual([9]);
  });

  it('draws lines that repeat where the cells do', () => {
    // The pattern's lines all lie on cells' sides, wherever the pattern is laid.
    const { width, height, lines } = grid.topology.tile;
    const first = grid.centre(0);
    const below = grid.centre(grid.cell(0, kind === 'hex' ? 2 : 1));
    expect(width).toBeCloseTo(grid.centre(1).x - first.x);
    expect(height).toBeCloseTo(below.y - first.y);
    expect(lines).not.toContain('NaN');
  });
});

describe('blocks', () => {
  it('are rectangles of squares, dragged from any corner', () => {
    const grid = createGrid('square', 6, 6);
    const cells = [7, 8, 9, 13, 14, 15];
    expect(grid.block(7, 15)).toEqual(cells);
    expect(grid.block(15, 7)).toEqual(cells);
    expect(grid.block(9, 13)).toEqual(cells);
  });

  it('are hexagons of hexes, dragged from the middle', () => {
    const grid = createGrid('hex', 9, 9);
    const middle = grid.cell(4, 4);
    for (const [reach, count] of [[1, 7], [2, 19], [3, 37]]) expect(grid.block(middle, grid.cell(4 + reach, 4))).toHaveLength(count);
    // The six round the middle are the ones across its sides.
    expect(grid.block(middle, grid.cell(5, 4))).toEqual([middle, ...range(6).map((side) => grid.across(middle, side))].sort((a, b) => a - b));
  });
});

describe('plain rooms', () => {
  it('are rectangles in squares', () => {
    const grid = createGrid('square', 8, 8);
    expect(grid.footprint(2, 1, 3, 2)).toEqual([10, 11, 12, 18, 19, 20]);
    expect(grid.footprint(6, 1, 3, 2)).toBeNull();
  });

  it('are hexagons in hexes, drawn out when they’re longer one way', () => {
    const grid = createGrid('hex', 12, 12);
    const sorted = (cells: number[] | null) => [...cells!].sort((a, b) => a - b);
    expect(sorted(grid.footprint(2, 2, 5, 5))).toEqual(grid.block(grid.cell(4, 4), grid.cell(6, 4)));
    expect(grid.footprint(2, 2, 8, 3)).toHaveLength(7 + 5 * 3);
    expect(new Set(grid.footprint(2, 2, 3, 8)!.map((cell) => grid.place(cell)[1])).size).toBe(8);
    expect(grid.footprint(9, 9, 5, 5)).toBeNull();
  });
});

describe('gridOf', () => {
  it('keeps the last grid, and makes another when the size or kind changes', () => {
    const grid = gridOf({ kind: 'square', width: 5, height: 5 });
    expect(gridOf({ kind: 'square', width: 5, height: 5 })).toBe(grid);
    expect(gridOf({ kind: 'hex', width: 5, height: 5 }).sides).toBe(6);
    expect(gridOf({ kind: 'square', width: 6, height: 5 }).cells).toBe(30);
  });
});
