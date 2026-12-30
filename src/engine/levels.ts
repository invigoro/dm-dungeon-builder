/** A dungeon's levels, from the top down: adding one, moving one, and taking one away. */
import { groundCode, isDoor, levelOf, MOST_LEVELS, newId, SOLID, type Dungeon, type Level } from './dungeon';
import { newPinId, withLevel, writeDetails } from './edit';
import { explore } from './explore';
import { generate, type Making } from './generate/generate';
import { isShut, isWalkable } from './paths';
import { MOST_PINS, pinOf, type Pin, type WayKind } from './pins';
import { gridOf } from './topology/grid';
import { nearest, takeEnd, waysTo } from './ways';

/** A name for a level that none of the others has: "Cave", or else "Cave 2". */
export function freeName({ levels }: Pick<Dungeon, 'levels'>, name: string): string {
  const taken = new Set(levels.map((level) => level.name.trim()));
  let free = name;
  for (let i = 2; taken.has(free); i++) free = `${name} ${i}`;
  return free;
}

/** A level to add, and how it's joined to one that's there. */
export interface Adding {
  /** The level it goes above or below. */
  beside: string;
  where: 'above' | 'below';
  /** The new level, with nothing in it yet. */
  level: Level;
  /** What to make it as, or null to leave it to be drawn. */
  making: Omit<Making, 'seed' | 'arrive'> | null;
  /** What joins the two, or null for nothing yet. */
  way: WayKind | null;
  /** A way on the first level to join it by, or 0 for a new one. */
  pin: number;
  seed: number;
}

/**
 * Adds a level, joined to the one beside it by a way that comes out in the same place on both if it can. The
 * new level's entered by it, so its rooms are numbered from there. A way that's made for it locks nothing,
 * as nobody's chosen where it goes; a reroll moves it rather than lose it.
 */
export function addLevel(dungeon: Dungeon, { beside, where, level: empty, making, way, pin, seed }: Adding): Dungeon {
  const from = levelOf(dungeon, beside);
  if (!from || dungeon.levels.length >= MOST_LEVELS) return dungeon;
  const { centre } = gridOf(from);
  const given = way && pinOf(from, pin);
  const spots = !way ? [] : given ? [given.cell] : from.pins.length < MOST_PINS ? spotsFor(dungeon, from) : [];
  const points = spots.map(centre);
  const grid = gridOf(empty);
  const far = Float32Array.from({ length: points.length > 0 ? grid.cells : 0 }, (_, cell) => {
    const { x, y } = grid.centre(cell);
    return points.reduce((least, point) => Math.min(least, (point.x - x) ** 2 + (point.y - y) ** 2), Infinity);
  });

  let level = making ? generate(empty, { ...making, seed, ...(points.length > 0 && { arrive: (cell: number) => far[cell] }) }) : empty;
  let changed = from;
  if (way && points.length > 0) {
    if (!making) {
      const least = far.indexOf(Math.min(...far));
      level = { ...level, ground: level.ground.map((ground, cell) => (cell === least ? groundCode('floor') : ground)), wayIn: least };
    }
    const details = { how: way, join: newId() };
    const arrival = grid.centre(level.wayIn);
    const open = new Set(spots);
    level = { ...level, pins: [wayPin(1, level.wayIn, details)] };
    changed = given
      ? writeDetails(from, pin, 'way', details)
      : { ...from, pins: [...from.pins, wayPin(newPinId(from), nearest(from, arrival, (cell) => open.has(cell)), details)] };
  }
  const levels = dungeon.levels.flatMap((each) => (each !== from ? [each] : where === 'above' ? [level, changed] : [changed, level]));
  return { ...dungeon, levels };
}

const wayPin = (id: number, cell: number, way: { how: WayKind; join: string }): Pin => ({ id, kind: 'way', cell, icon: '', title: '', readAloud: '', notes: '', more: { way: { leadsTo: '', ...way } }, opens: [] });

/**
 * Where on a level a new way could go: somewhere to stand that can be got to and has nothing in it,
 * and then, as long as that leaves anywhere, in a room, well on from the way in, against a wall, and out
 * of the way of doors.
 */
function spotsFor(dungeon: Dungeon, level: Level): number[] {
  const grid = gridOf(level);
  const { steps } = explore(dungeon).get(level.id)!;
  const farthest = steps.reduce((most, each) => Math.max(most, each), 0);
  const sides = Array.from({ length: grid.sides }, (_, side) => side);
  const edgeAt = (cell: number, side: number) => (grid.edge(cell, side) < 0 ? 0 : level.edges[grid.edge(cell, side)]);
  const isWalled = (cell: number, side: number) => grid.across(cell, side) < 0 || level.ground[grid.across(cell, side)] === SOLID || isShut(edgeAt(cell, side));
  const wishes: ((cell: number) => boolean)[] = [
    (cell) => steps[cell] >= 0,
    (cell) => level.roomAt[cell] !== 0,
    (cell) => steps[cell] >= farthest * 0.4,
    (cell) => sides.some((side) => isWalled(cell, side)),
    (cell) => !sides.some((side) => isDoor(edgeAt(cell, side))),
  ];
  const taken = new Set([level.wayIn, ...level.pins.map((pin) => pin.cell)]);
  const free = [...level.ground.keys()].filter((cell) => isWalkable(level.ground[cell]) && !taken.has(cell));
  return wishes.reduce((spots, wish) => {
    const better = spots.filter(wish);
    return better.length > 0 ? better : spots;
  }, free);
}

/** Moves a level up or down the list by so many. */
export function moveLevel(dungeon: Dungeon, id: string, by: number): Dungeon {
  const at = dungeon.levels.findIndex((level) => level.id === id);
  const to = Math.max(0, Math.min(dungeon.levels.length - 1, at + by));
  if (at < 0 || to === at) return dungeon;
  const levels = dungeon.levels.filter((level) => level.id !== id);
  levels.splice(to, 0, dungeon.levels[at]);
  return { ...dungeon, levels };
}

/** Takes a level away, unless it's the only one, and the ends of the ways to it that are on other levels too, if they're to go. */
export function removeLevel(dungeon: Dungeon, id: string, ways: boolean): Dungeon {
  if (dungeon.levels.length < 2 || !levelOf(dungeon, id)) return dungeon;
  const left: Dungeon = { ...dungeon, levels: dungeon.levels.filter((level) => level.id !== id) };
  return ways ? waysTo(dungeon, id).reduce((dungeon, { level, pin }) => withLevel(dungeon, level.id, (level) => takeEnd(level, pin.id)), left) : left;
}
