/**
 * The ways between a dungeon's levels.
 *
 * A way that joins two levels is a pin at each end, and the two share an id nothing else has. Neither
 * says where the other is, so levels can be moved, rerolled and taken away without anything here going
 * out of date: an end whose other half has gone simply leads nowhere.
 */
import { levelName, levelOf, newId, type Dungeon, type Level } from './dungeon';
import { addPin, newPinId, paint, removePin, setWayIn, withLevel, writeDetails } from './edit';
import { isWalkable } from './paths';
import { detailsOf, joinOf, MOST_PINS, pinOf, type Lead, type Leads, type Pin, type WayKind } from './pins';
import { gridOf } from './topology/grid';
import type { Point } from './topology/topology';

type Levels = Pick<Dungeon, 'levels'>;
/** One end of a way: its pin, and the level that's on. */
export interface End {
  level: Level;
  pin: Pin;
}
/** The same, by their ids. */
export interface EndId {
  level: string;
  pin: number;
}

/** Both ends of every way, by the id they share. */
export type Ends = ReadonlyMap<string, readonly End[]>;
export function endsOf(levels: readonly Level[]): Ends {
  const ends = new Map<string, End[]>();
  for (const level of levels) {
    for (const pin of level.pins) {
      const join = joinOf(pin);
      if (join !== '') ends.set(join, [...(ends.get(join) ?? []), { level, pin }]);
    }
  }
  return ends;
}

/** The other end of a way, or null if it hasn't one. */
export const otherEnd = (ends: Ends, level: Level, pin: Pin): End | null => ends.get(joinOf(pin))?.find((end) => end.pin !== pin || end.level !== level) ?? null;

/** Where each of a level's joined ways goes. */
export function leadsFrom(dungeon: Levels, level: Level): Leads {
  const ends = endsOf(dungeon.levels);
  const leads = new Map<number, Lead>();
  for (const pin of level.pins) {
    const end = otherEnd(ends, level, pin);
    if (!end) continue;
    const below = dungeon.levels.indexOf(end.level) - dungeon.levels.indexOf(level);
    const turn = below === 0 || detailsOf(pin, 'way').how === 'portal' ? '' : below > 0 ? 'down' : 'up';
    const says = below === 0 ? 'to elsewhere on this level' : `${turn} to ${levelName(dungeon, end.level.id)}`.trim();
    leads.set(pin.id, { level: end.level.id, pin: end.pin.id, turn, says });
  }
  return leads;
}

/** The ends on other levels of every way to one. */
export function waysTo({ levels }: Levels, id: string): End[] {
  return [...endsOf(levels).values()].flatMap((ends) => (ends.some((end) => end.level.id === id) ? ends.filter((end) => end.level.id !== id) : []));
}

/** The ways on a level that aren't joined to anything. */
export function looseWays({ levels }: Levels, level: Level): Pin[] {
  const ends = endsOf(levels);
  return level.pins.filter((pin) => pin.kind === 'way' && !otherEnd(ends, level, pin));
}

const writeWay = (dungeon: Dungeon, { level, pin }: EndId, change: { how?: WayKind; join?: string }): Dungeon =>
  withLevel(dungeon, level, (level) => writeDetails(level, pin, 'way', change));
const endOf = (dungeon: Dungeon, { level: id, pin: pinId }: EndId): End | null => {
  const level = levelOf(dungeon, id);
  const pin = level && pinOf(level, pinId);
  return level && pin ? { level, pin } : null;
};
const partnerOf = (dungeon: Dungeon, id: EndId): EndId | null => {
  const end = endOf(dungeon, id);
  const other = end && otherEnd(endsOf(dungeon.levels), end.level, end.pin);
  return other && { level: other.level.id, pin: other.pin.id };
};

/** Makes two pins the ends of one way, of the first one's kind. Whatever either led to before then leads nowhere. */
export function join(dungeon: Dungeon, one: EndId, other: EndId): Dungeon {
  const [from, to] = [endOf(dungeon, one), endOf(dungeon, other)];
  if (!from || !to || (from.level === to.level && from.pin === to.pin) || from.pin.kind !== 'way' || to.pin.kind !== 'way') return dungeon;
  const shared = { how: detailsOf(from.pin, 'way').how, join: newId() };
  return writeWay(writeWay(dungeon, one, shared), other, shared);
}

/** Makes one way into two, that lead nowhere. */
export function unjoin(dungeon: Dungeon, end: EndId): Dungeon {
  const other = partnerOf(dungeon, end);
  const apart = writeWay(dungeon, end, { join: '' });
  return other ? writeWay(apart, other, { join: '' }) : apart;
}

/** Changes what kind of way it is, at both ends. */
export function remake(dungeon: Dungeon, end: EndId, how: WayKind): Dungeon {
  const other = partnerOf(dungeon, end);
  const made = writeWay(dungeon, end, { how });
  return other ? writeWay(made, other, { how }) : made;
}

/** A level without one end of a way. If that's how it was entered, it isn't any more. */
export function takeEnd(level: Level, id: number): Level {
  const left = removePin(level, id);
  return pinOf(level, id)?.cell === level.wayIn ? setWayIn(left, -1) : left;
}

/** Takes a pin off its level, and with a way that's joined, its other end too. */
export function takePin(dungeon: Dungeon, end: EndId): Dungeon {
  const other = partnerOf(dungeon, end);
  if (!other) return withLevel(dungeon, end.level, (level) => removePin(level, end.pin));
  return [end, other].reduce((dungeon, { level, pin }) => withLevel(dungeon, level, (level) => takeEnd(level, pin)), dungeon);
}

/** The cell nearest a point of the map, of those that will do, or -1. */
export function nearest(level: Level, { x, y }: Point, willDo: (cell: number) => boolean): number {
  const grid = gridOf(level);
  let [best, least] = [-1, Infinity];
  for (let cell = 0; cell < grid.cells; cell++) {
    if (!willDo(cell)) continue;
    const centre = grid.centre(cell);
    const far = Math.hypot(centre.x - x, centre.y - y);
    if (far < least) [best, least] = [cell, far];
  }
  return best;
}

/**
 * Joins a way to another level by a new pin there, in the same place, or as near as there's somewhere to
 * stand. On a level with nothing dug out yet, that's dug out.
 */
export function leadTo(dungeon: Dungeon, end: EndId, id: string): Dungeon {
  const [from, to] = [endOf(dungeon, end), levelOf(dungeon, id)];
  if (!from || !to || from.level === to || to.pins.length >= MOST_PINS) return dungeon;
  const point = gridOf(from.level).centre(from.pin.cell);
  const taken = new Set(to.pins.map((pin) => pin.cell));
  let level = to;
  let cell = nearest(to, point, (cell) => isWalkable(to.ground[cell]) && !taken.has(cell));
  if (cell < 0) {
    cell = nearest(to, point, (cell) => !taken.has(cell));
    level = paint(to, [cell], 'floor');
  }
  level = addPin(level, cell, 'way');
  if (level.wayIn < 0) level = setWayIn(level, cell);
  return join(
    withLevel(dungeon, id, () => level),
    end,
    { level: id, pin: newPinId(to) },
  );
}
