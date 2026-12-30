/** Putting doors in the openings of rooms. */
import { edgeCode, NONE, type Edge } from '../dungeon';
import { isShut, stepsFrom } from '../paths';
import type { Preset } from './settings';
import { around, eachEdge, type Work } from './work';

const SECRET = edgeCode('secret-door');

/** The openings between a room and somewhere else that's free to change, those side by side together. */
function openingsOf(work: Work, gate: number): number[][] {
  const { grid, free, edges, roomAt } = work;
  const found: { edge: number; cell: number; other: number }[] = [];
  eachEdge(work, (edge, cell, other) => {
    if (roomAt[cell] !== roomAt[other] && (free[cell] || free[other]) && !isShut(edges[edge]) && edges[edge] !== gate) found.push({ edge, cell, other });
  });
  const touch = (one: number, other: number) => one === other || around(grid, one).includes(other);
  const groups: (typeof found)[] = [];
  const byCell = new Map<number, typeof found>();
  for (const each of found) for (const cell of [each.cell, each.other]) byCell.set(cell, [...(byCell.get(cell) ?? []), each]);
  const left = new Set(found);
  for (const first of found) {
    if (!left.delete(first)) continue;
    const group = [first];
    for (const each of group) {
      for (const cell of [each.cell, each.other].flatMap((cell) => [cell, ...around(grid, cell)])) {
        for (const next of byCell.get(cell) ?? []) {
          const beside = (touch(each.cell, next.cell) && touch(each.other, next.other)) || (touch(each.cell, next.other) && touch(each.other, next.cell));
          if (beside && left.delete(next)) group.push(next);
        }
      }
    }
    groups.push(group);
  }
  return groups.map((group) => group.map(({ edge }) => edge));
}

/** Puts a door, or nothing, in each opening. A secret door never hides more than a room or two. */
export function hangDoors(work: Work, { doors, gate }: Pick<Preset, 'doors' | 'gate'>): void {
  const { random, settings, edges, roomAt, before } = work;
  const kinds = Object.entries(doors) as [Edge, number][];
  const total = kinds.reduce((sum, [, weight]) => sum + weight, 0);
  const pick = () => {
    let at = random() * total;
    for (const [kind, weight] of kinds) if ((at -= weight) < 0) return edgeCode(kind);
    return NONE;
  };
  const rooms = new Set(roomAt).size;
  /** How many rooms can't be got to without going through a secret door. */
  const hidden = () => {
    const steps = stepsFrom({ ...before, ground: work.ground, edges }, work.wayIn, false);
    const seen = new Set<number>();
    roomAt.forEach((room, cell) => steps[cell] >= 0 && seen.add(room));
    return rooms - seen.size;
  };

  const groups = openingsOf(work, gate ? edgeCode(gate) : -1);
  for (const group of groups) for (const edge of group) edges[edge] = NONE;
  for (const group of groups) {
    // Too wide for a door.
    if (group.length > 3 || total === 0) continue;
    if (group.length === 1 && random() * 100 < settings.secret * 0.3) {
      edges[group[0]] = SECRET;
      if (hidden() <= Math.max(1, rooms * 0.12)) continue;
      edges[group[0]] = NONE;
    }
    if (random() * 100 >= settings.doors) continue;
    const door = pick();
    for (const edge of group) edges[edge] = door;
  }
}
