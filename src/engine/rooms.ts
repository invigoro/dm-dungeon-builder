/** Where rooms are, for showing them. */
import type { Level } from './dungeon';
import { gridOf } from './topology/grid';

export interface RoomPlace {
  /** How many cells it has. */
  size: number;
  /** The cell nearest its middle, for its number. Always one of its own, even in an L-shaped room. */
  middle: number;
}

/** Every room that's on the map, by its id. */
export function roomPlaces(level: Level): ReadonlyMap<number, RoomPlace> {
  const grid = gridOf(level);
  const cells = new Map<number, number[]>();
  level.roomAt.forEach((room, cell) => {
    if (room === 0) return;
    const found = cells.get(room);
    if (found) found.push(cell);
    else cells.set(room, [cell]);
  });
  const places = new Map<number, RoomPlace>();
  for (const [room, found] of cells) {
    const points = found.map((cell) => grid.centre(cell));
    const x = points.reduce((sum, point) => sum + point.x, 0) / points.length;
    const y = points.reduce((sum, point) => sum + point.y, 0) / points.length;
    const far = points.map((point) => Math.hypot(point.x - x, point.y - y));
    places.set(room, { size: found.length, middle: found[far.indexOf(Math.min(...far))] });
  }
  return places;
}
