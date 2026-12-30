/** Open ground: ragged clearings, and paths that wander between them. */
import { SOLID } from '../dungeon';
import { hills } from './noise';
import { linkRooms, placeRooms, ragged } from './place';
import { around, FLOOR, isAtRim, type Work } from './work';

export function open(work: Work, twisty: Float32Array): void {
  const { grid, random, settings, cells, ground, roomAt, whole } = work;
  const edge = hills(grid, random, 2);
  const clearings = placeRooms(work, { share: whole ? 0.16 + 0.34 * (settings.crowded / 100) : 0.5, margin: 1, shape: () => ragged(work, edge) });
  linkRooms(work, clearings, twisty);

  // Paths are wider in some places than others, and something stands alone in the larger clearings.
  const paths = cells.filter((cell) => ground[cell] !== SOLID && roomAt[cell] === 0);
  for (const cell of paths) for (const beside of around(grid, cell)) if (work.free[beside] && ground[beside] === SOLID && !isAtRim(grid, beside) && random() < 0.12) ground[beside] = FLOOR;
  for (const { cells } of clearings) {
    if (cells.length < 25) continue;
    for (const cell of cells) {
      // Well inside, and clear of any other, so that it can't cut the clearing in two.
      const near = around(grid, cell).flatMap((beside) => [beside, ...around(grid, beside)]);
      if (random() >= 0.05 || near.some((beside) => roomAt[beside] !== roomAt[cell])) continue;
      ground[cell] = SOLID;
      roomAt[cell] = 0;
    }
  }
}
