import { describe, expect, it } from 'vitest';
import { outline } from './outline';
import { createGrid } from './topology/grid';
import { CELL, GRID_KINDS } from './topology/topology';

/** Each loop of a path, as its points. */
const loopsOf = (path: string) => path.split('Z').filter(Boolean).map((loop) => loop.slice(1).split('L').map((point) => point.split(' ').map(Number)));
/** The space a loop holds: more than nothing when it runs clockwise, less for a hole. */
const areaOf = (loop: number[][]) => loop.reduce((sum, [x, y], i) => sum + x * loop[(i + 1) % loop.length][1] - loop[(i + 1) % loop.length][0] * y, 0) / 2;
const total = (path: string) => loopsOf(path).reduce((sum, loop) => sum + areaOf(loop), 0);

describe.each(GRID_KINDS)('outlines of %s cells', (kind) => {
  const cellArea = kind === 'square' ? CELL ** 2 : (CELL ** 2 * Math.sqrt(3)) / 2;

  it('draws nothing for nothing, and one loop for a cell', () => {
    const grid = createGrid(kind, 6, 6);
    expect(outline(grid, () => false)).toBe('');
    const [loop, ...more] = loopsOf(outline(grid, (cell) => cell === 14));
    expect(more).toEqual([]);
    expect(loop).toHaveLength(grid.sides);
    expect(areaOf(loop) / cellArea).toBeCloseTo(1, 2);
  });

  it('leaves a hole, run the other way round', () => {
    const grid = createGrid(kind, 7, 7);
    const middle = grid.cell(3, 3);
    const ring = new Set(grid.block(grid.cell(2, 2), grid.cell(4, 4)).filter((cell) => cell !== middle));
    const areas = loopsOf(outline(grid, (cell) => ring.has(cell))).map(areaOf);
    expect(areas.filter((area) => area > 0)).toHaveLength(1);
    expect(areas.filter((area) => area < 0)).toHaveLength(1);
  });

  it('holds just the cells it was given, however they’re scattered, at the largest size', () => {
    const grid = createGrid(kind, 100, 100);
    const inside = (cell: number) => (cell * 7919) % 11 < 5;
    const count = Array.from({ length: grid.cells }, (_, cell) => cell).filter(inside).length;
    expect(total(outline(grid, inside)) / cellArea / count).toBeCloseTo(1, 3);
    expect(total(outline(grid, () => true)) / cellArea / grid.cells).toBeCloseTo(1, 3);
  });
});

it('needs only four corners for a rectangle of squares', () => {
  const grid = createGrid('square', 20, 20);
  expect(outline(grid, () => true)).toBe('M0 0L800 0L800 800L0 800Z');
});
