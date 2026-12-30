/** Random hills and hollows, for caves, clearings and anything else that shouldn't look built. */
import type { Random } from '../../kit/rng';
import type { Grid } from '../topology/grid';

/**
 * A number for each cell, from 0 to 1 and spread evenly between, where cells near each other have
 * numbers near each other. The smoother, the wider its hills.
 */
export function hills(grid: Grid, random: Random, smooth: number): Float32Array {
  let now = Float32Array.from({ length: grid.cells }, random);
  for (let i = 0; i < smooth; i++) {
    const next = new Float32Array(grid.cells);
    for (let cell = 0; cell < grid.cells; cell++) {
      let [sum, count] = [now[cell], 1];
      for (let side = 0; side < grid.sides; side++) {
        const other = grid.across(cell, side);
        if (other < 0) continue;
        sum += now[other];
        count++;
      }
      next[cell] = sum / count;
    }
    now = next;
  }
  // Each cell's place among them all, so that half are always below 0.5.
  const order = [...now.keys()].sort((one, other) => now[one] - now[other]);
  const even = new Float32Array(grid.cells);
  order.forEach((cell, i) => (even[cell] = i / grid.cells));
  return even;
}
