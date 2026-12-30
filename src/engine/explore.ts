/**
 * What can be got to in a whole dungeon, going from level to level by the ways that join them. It
 * starts wherever the dungeon's entered from outside: any level's way in that isn't the end of some
 * stairs. A level's own way in may only be where they come out.
 */
import { SOLID, type Dungeon, type Level } from './dungeon';
import { stepsFrom } from './paths';
import { endsOf, otherEnd } from './ways';

export interface Reached {
  /** The cells the level's come into at, by its own way in or by a way from another level that can be got to. */
  from: readonly number[];
  /** How many steps it is to each cell from the nearest of those, or -1. */
  steps: Int32Array;
}
/** Every level, by its id. */
export type Explored = ReadonlyMap<string, Reached>;
/** Edges on each level, by its id, that can't be got through. */
export type Shut = ReadonlyMap<string, ReadonlySet<number>>;

/** The last look at each level, by its ground: most changes are to words, or to another level. */
const looks = new WeakMap<Uint8Array, { edges: Uint8Array; from: string; steps: Int32Array }>();

function look(level: Level, from: readonly number[], shut?: ReadonlySet<number>): Int32Array {
  if (shut && shut.size > 0) return stepsFrom(level, from, true, shut);
  const key = from.join();
  const last = looks.get(level.ground);
  if (last && last.edges === level.edges && last.from === key) return last.steps;
  const steps = stepsFrom(level, from);
  looks.set(level.ground, { edges: level.edges, from: key, steps });
  return steps;
}

export function explore({ levels }: Pick<Dungeon, 'levels'>, shut?: Shut): Explored {
  const ends = endsOf(levels);
  const from = new Map<string, number[]>(levels.map((level) => [level.id, []]));
  const steps = new Map<string, Int32Array>();

  const entered = levels.filter((level) => level.wayIn >= 0);
  const outside = entered.filter((level) => !level.pins.some((pin) => pin.cell === level.wayIn && otherEnd(ends, level, pin)));
  // Stairs that only lead round to one another have to be started on somewhere.
  const waiting = outside.length > 0 ? outside : entered.slice(0, 1);
  for (const level of waiting) from.get(level.id)!.push(level.wayIn);

  for (let level = waiting.shift(); level; level = waiting.shift()) {
    const here = look(level, from.get(level.id)!, shut?.get(level.id));
    steps.set(level.id, here);
    for (const pin of level.pins) {
      const end = here[pin.cell] < 0 ? null : otherEnd(ends, level, pin);
      if (!end || end.level.ground[end.pin.cell] === SOLID || (steps.get(end.level.id)?.[end.pin.cell] ?? -1) >= 0) continue;
      const into = from.get(end.level.id)!;
      if (into.includes(end.pin.cell)) continue;
      into.push(end.pin.cell);
      if (!waiting.includes(end.level)) waiting.push(end.level);
    }
  }
  return new Map(levels.map((level) => [level.id, { from: from.get(level.id)!, steps: steps.get(level.id) ?? stepsFrom(level, []) }]));
}
