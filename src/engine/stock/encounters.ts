/** How hard an encounter is, and making one up. */
import type { Creature } from '../pins';
import type { Band, Doing, Hardness, Mind, Monster, Party, Ruleset } from '../rules';
import type { Random } from '../../kit/rng';
import { howMany } from '../loot/dice';
import { pick } from './pick';

export interface Measure {
  /** What beating them all is worth. */
  xp: number;
  /** `beyond` is harder than a high one should be. */
  hard: Hardness | 'beyond';
}

/** How hard some creatures are for a party, or null if there's no telling: when one has no danger to it that the rules know, say. */
export function measure(creatures: readonly Creature[], party: Party, rules: Ruleset): Measure | null {
  const there = creatures.filter(({ count, name, danger }) => [count, name, danger].some((text) => text.trim() !== ''));
  let xp = 0;
  for (const { count, danger } of there) {
    const [many, each] = [howMany(count), rules.xp(danger)];
    if (many === null || each === null) return null;
    xp += many * each;
  }
  if (there.length === 0) return null;
  const budget = rules.budget(party.level);
  const hard = (['low', 'moderate', 'high'] as const).find((hard) => xp <= budget[hard] * party.size) ?? 'beyond';
  return { xp, hard };
}

/** The most creatures there are in one, as more than this is a chore to run. */
export const MOST = 8;

export interface Encounter {
  creatures: Creature[];
  /** Which of the rules' bands they are. */
  band: Band;
  /** What sort of mind says what they're up to, and what the strongest does if that's particular to it. */
  mind: Mind;
  doing?: Doing;
  /** How many there are of them all. */
  count: number;
}

/** Every way that some of a band make an encounter as hard as it's meant to be, with how good each is. */
function groups(who: readonly Monster[], [least, most]: readonly [number, number], rank: number, size: number, living: ReadonlyMap<Monster, number>): { group: readonly (readonly [Monster, number])[]; weight: number }[] {
  const fair = who.filter((monster) => monster.xp > 0 && monster.rank <= rank);
  const found: { group: readonly (readonly [Monster, number])[]; weight: number }[] = [];
  const add = (group: readonly (readonly [Monster, number])[]) => {
    const [xp, count] = [group.reduce((sum, [{ xp }, count]) => sum + xp * count, 0), group.reduce((sum, [, count]) => sum + count, 0)];
    if (xp <= least || xp > most || count > MOST) return;
    // About as many as the party is easiest to run, and a leader with others is best of all.
    const crowd = count <= size ? 1 : (count - size + 1) ** -2;
    found.push({ group, weight: crowd * (count === 1 ? 0.6 : 1) * (group.length > 1 ? 1.5 / fair.length : 1) * 0.4 ** (living.get(group[0][0]) ?? 0) });
  };
  for (const leader of fair) {
    for (let count = 1; count <= MOST; count++) add([[leader, count]]);
    for (const other of fair) if (other.xp < leader.xp) for (let count = 1; count < MOST; count++) add([[leader, 1], [other, count]]);
  }
  return found;
}

export interface Wanted {
  hard: Hardness;
  /** The preset's id. */
  place: string;
  /** Whether there's some of a ground where they'd be. */
  has(ground: NonNullable<Band['ground']>): boolean;
  /** The creatures that live here already, and in how many places. Others that belong with them are likelier, and more of the same are less so. */
  living: ReadonlyMap<Monster, number>;
  /** How many times each band's been here so far. */
  bands: ReadonlyMap<Band, number>;
}

/** An encounter that suits a place, as hard as it's wanted for the party; or the nearest there is to that. */
export function encounter({ hard, place, has, living, bands: been }: Wanted, party: Party, rules: Ruleset, random: Random): Encounter | null {
  const budget = rules.budget(party.level);
  const [low, moderate, high] = [budget.low, budget.moderate, budget.high].map((each) => each * party.size);
  const range = { low: [low * 0.45, low], moderate: [low, moderate], high: [moderate, high] } as const;
  const bands = rules.bands.filter((band) => band.places.includes(place) && (!band.ground || has(band.ground)));
  const fits = ([least, most]: readonly [number, number]) =>
    bands.flatMap((band) => {
      const who = band.who.flatMap((name) => rules.monster(name) ?? []);
      const found = groups(who, [least, most], rules.strongest(party.level, hard), party.size, living);
      const belongs = who.some((monster) => living.has(monster)) ? 7 : 1;
      // One that would only make a crowd here is likelier somewhere else.
      const best = Math.max(0, ...found.map(({ weight }) => weight));
      return found.length === 0 ? [] : [{ band, found, weight: best * (band.weight ?? 1) * (band.ground ? 2 : 1) * belongs * 0.7 ** (been.get(band) ?? 0) }];
    });
  let ready = fits(range[hard]);
  // A very small party, or a very strong one, may have nothing that's just right.
  if (ready.length === 0) ready = fits([0, range[hard][1]]);
  const chosen = pick(ready, random, ({ weight }) => weight);
  const group = chosen && pick(chosen.found, random, ({ weight }) => weight)?.group;
  if (!group) return null;
  const [leader] = group[0];
  // A dragon with servants does as dragons do, but a tame wolf does as its people do.
  const led = ['beast', 'made', 'mindless', 'monster'].includes(leader.mind) && group.some(([{ mind }]) => mind === 'people');
  return {
    creatures: group.map(([monster, count]) => ({ count: String(count), name: count === 1 ? monster.name : monster.plural, danger: monster.danger })),
    band: chosen.band,
    mind: led ? 'people' : leader.mind,
    doing: led ? undefined : leader.doing,
    count: group.reduce((sum, [, count]) => sum + count, 0),
  };
}
