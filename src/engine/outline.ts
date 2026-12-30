/**
 * Drawing areas as one shape each. A level can have 10,000 cells, too many to draw one by one, so
 * each kind of ground is a single path: only the sides where it stops, joined end to end.
 */
import type { Grid } from './topology/grid';
import type { Point } from './topology/topology';

/** To a hundredth of a map unit: far finer than a pixel, and coarse enough that shared corners match. */
const rounded = (value: number) => Math.round(value * 100) / 100 + 0;
const keyOf = ({ x, y }: Point) => `${rounded(x)} ${rounded(y)}`;

/**
 * The outline of the cells `inside` picks, as an SVG path. Outer edges run clockwise and holes the
 * other way, so it fills as it should.
 */
export function outline(grid: Grid, inside: (cell: number) => boolean): string {
  // Each side where the area stops, by the corner it starts from. Two can start from one corner,
  // where two parts of the area touch at a point.
  const from = new Map<string, string[]>();
  for (let cell = 0; cell < grid.cells; cell++) {
    if (!inside(cell)) continue;
    for (let side = 0; side < grid.sides; side++) {
      const other = grid.across(cell, side);
      if (other >= 0 && inside(other)) continue;
      const [start, end] = grid.side(cell, side).map(keyOf);
      const ends = from.get(start);
      if (ends) ends.push(end);
      else from.set(start, [end]);
    }
  }
  const loops: string[] = [];
  for (const [start, ends] of from) {
    while (ends.length > 0) {
      const loop = [start];
      let at = ends.pop()!;
      while (at !== start) {
        loop.push(at);
        at = from.get(at)!.pop()!;
      }
      loops.push(`M${withoutMiddles(loop).join('L')}Z`);
    }
  }
  return loops.join('');
}

/** A loop without the points that only lie on the way from one corner to the next. */
function withoutMiddles(loop: readonly string[]): string[] {
  const points = loop.map((key) => key.split(' ').map(Number));
  return loop.filter((_, i) => {
    const [[x1, y1], [x, y], [x2, y2]] = [points.at(i - 1)!, points[i], points[(i + 1) % points.length]];
    return Math.abs((x - x1) * (y2 - y) - (y - y1) * (x2 - x)) > 0.5;
  });
}
