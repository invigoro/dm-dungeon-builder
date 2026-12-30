/** Numbering rooms from the way in, and saying what each is for. */
import { edgeCode, groundCode, type Room } from '../dungeon';
import { stepsFrom } from '../paths';
import type { Purpose } from './settings';
import { eachEdge, type Work } from './work';

const WINDOW = edgeCode('window');

/** How far each room is from the way in, by its id. A room that can't be reached is farther than any that can. */
function distances(work: Work): Map<number, number> {
  const steps = stepsFrom({ ...work.before, ground: work.ground, edges: work.edges }, work.wayIn);
  const far = new Map<number, number>();
  work.roomAt.forEach((room, cell) => {
    if (room !== 0) far.set(room, Math.min(far.get(room) ?? Infinity, steps[cell] < 0 ? Infinity : steps[cell]));
  });
  return far;
}

/** The room with the most windows on to it, if it's a courtyard, or 0. */
function courtyard(work: Work): number {
  const windows = new Map<number, number>();
  eachEdge(work, (edge, cell, other) => {
    if (work.edges[edge] !== WINDOW) return;
    for (const each of [cell, other]) windows.set(work.roomAt[each], (windows.get(work.roomAt[each]) ?? 0) + 1);
  });
  windows.delete(0);
  const [[room, count] = [0, 0]] = [...windows].sort(([, one], [, other]) => other - one);
  return count >= 3 ? room : 0;
}

/** What each of some rooms is for, picked from a preset's purposes so that few come up twice. */
function purposesFor(work: Work, rooms: readonly number[], purposes: readonly Purpose[]): Map<number, string> {
  const { random, roomAt, ground, kept } = work;
  const far = distances(work);
  const cells = new Map<number, number[]>();
  roomAt.forEach((room, cell) => {
    if (room === 0) return;
    const found = cells.get(room);
    if (found) found.push(cell);
    else cells.set(room, [cell]);
  });
  const sizes = [...cells.values()].map((cells) => cells.length).sort((one, other) => one - other);
  const [small, large] = [sizes[Math.floor(sizes.length * 0.4)], sizes[Math.floor(sizes.length * 0.75)]];
  const order = [...far].filter(([, distance]) => distance < Infinity).sort(([, one], [, other]) => one - other);
  const [first, last] = [order[0]?.[0], order.length > 1 ? order.at(-1)![0] : undefined];

  const court = courtyard(work);
  // A ship isn't a warehouse, where there are both.
  const isDeck = (cells: readonly number[]) => cells.length > 0 && cells.every((cell) => ground[cell] === groundCode('planks'));
  const hasDecks = purposes.some(({ place }) => place === 'deck');

  const used = new Map<string, number>();
  for (const room of kept) used.set(room.name, 1);
  const names = new Map<number, string>();
  for (const room of rooms) {
    const inside = cells.get(room) ?? [];
    const weights = purposes.map(({ name, weight = 1, size, place, ground: wanted }) => {
      if (place === 'court' ? room !== court : room === court) return 0;
      if (hasDecks && (place === 'deck') !== isDeck(inside)) return 0;
      if (place === 'first' ? room !== first : place === 'last' && room !== last) return 0;
      if (size === 'small' ? inside.length > small : size === 'large' && inside.length < large) return 0;
      if (wanted && inside.filter((cell) => ground[cell] === groundCode(wanted)).length < Math.max(2, inside.length * 0.12)) return 0;
      // What only fits here is likelier here, and what's been used already is much less likely.
      return weight * (place ? 40 : wanted ? 5 : size ? 1.5 : 1) * 0.06 ** (used.get(name) ?? 0);
    });
    let at = random() * weights.reduce((sum, weight) => sum + weight, 0);
    const picked = purposes[weights.findIndex((weight) => (at -= weight) < 0)];
    if (!picked) continue;
    used.set(picked.name, (used.get(picked.name) ?? 0) + 1);
    names.set(room, picked.name);
  }
  return names;
}

/**
 * The level's rooms, in order. When all of it's been made, they're numbered from the way in. When it's
 * only an area, the rooms outside keep their numbers, and the new ones take those that went.
 */
export function listRooms(work: Work, purposes: readonly Purpose[]): Room[] {
  const { kept, made, before, whole } = work;
  const far = distances(work);
  const nearest = (one: number, other: number) => (far.get(one) ?? Infinity) - (far.get(other) ?? Infinity) || one - other;
  const fresh = [...made].sort(nearest);
  const names = purposesFor(work, fresh, purposes);
  const rooms = new Map<number, Room>(kept.map((room) => [room.id, room]));
  for (const id of fresh) rooms.set(id, { id, name: names.get(id) ?? '', readAloud: '', notes: '', made: true });
  if (whole) return [...rooms.values()].sort((one, other) => nearest(one.id, other.id));

  const staying = new Set(kept.map((room) => room.id));
  const list = before.rooms.flatMap((room) => {
    if (staying.has(room.id)) return [room];
    const next = fresh.shift();
    return next === undefined ? [] : [rooms.get(next)!];
  });
  return [...list, ...fresh.map((id) => rooms.get(id)!)];
}

/** The level's rooms with what each is for picked again, but for those that are locked or that the game master has written in. */
export function renameRooms(work: Work, purposes: readonly Purpose[]): Room[] {
  const { before, roomAt, free } = work;
  const open = new Set([...roomAt].filter((_, cell) => free[cell]));
  const again = before.rooms.filter((room) => room.made && open.has(room.id));
  work.kept = before.rooms.filter((room) => !again.includes(room));
  const names = purposesFor(
    work,
    again.map((room) => room.id),
    purposes,
  );
  return before.rooms.map((room) => (names.has(room.id) ? { ...room, name: names.get(room.id)! } : room));
}
