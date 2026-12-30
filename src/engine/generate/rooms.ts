/** Rooms and passages: rooms placed apart, joined by the shortest set of passages, then a few more. */
import { crossed, digEnds, linkRooms, placeRooms, plain, round } from './place';
import type { Work } from './work';

export function rooms(work: Work, twisty: Float32Array): void {
  const { random, settings } = work;
  const crowded = settings.crowded / 100;
  const shape = () => {
    if (random() * 100 >= settings.odd) return plain(work);
    return random() < 0.35 ? round(work) : crossed(work);
  };
  const placed = placeRooms(work, { share: work.whole ? 0.12 + 0.36 * crowded : 0.5, margin: crowded > 0.6 || !work.whole ? 1 : 2, shape });
  linkRooms(work, placed, twisty);
  if (settings.ends > 0) digEnds(work);
}
