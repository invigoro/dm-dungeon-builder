/** Finding loot at random, and counting up what there is. */
import type { Dungeon, Level } from '../dungeon';
import { detailsOf, type Item } from '../pins';
import type { MagicItem, Party, Ruleset } from '../rules';
import type { Contents } from '../stock/contents';
import { listSuits, suits, type Kind } from '../stock/lists';
import { about, pick } from '../stock/pick';
import { randomInt, type Random } from '../../kit/rng';
import { written } from './dice';
import { moneyIn, priced } from './money';
import { canRoll, item, rollOn, type LootTable } from './tables';

export interface Looting {
  contents: Contents;
  rules: Ruleset;
  party: Party;
  /** The game master's own, whether they're mixed in or not. */
  tables: readonly LootTable[];
  /** Whether it all comes from those. */
  only: boolean;
  /** Which preset it's in, by its id, and every kind of place there is. */
  place: string;
  kinds: readonly Kind[];
  /** The treasure setting, from 0 to 100. */
  treasure: number;
  /** How often things have come up already, by name. */
  used?: ReadonlyMap<string, number>;
}

/** A sum that looks as though someone would ask it: 1234 is 1250, or 1000 if it's only to be `rough`. */
function neat(sum: number, rough = false): number {
  if (sum < 10) return Math.max(1, Math.round(sum));
  const step = Math.max(1, 10 ** Math.floor(Math.log10(sum)) / (rough ? 2 : 20));
  return Math.round(sum / step) * step;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** A magic item at random, as rare as the party's likely to find, or of one rarity. */
function magicItem({ rules, party }: Looting, random: Random, rarity?: string): Item | null {
  const luck = rules.luck(party.level);
  const rare = rarity ?? pick(rules.rarities, random, (each) => luck[each] ?? 0);
  // What's used up is likelier, as it can be given out freely.
  const found = pick(rules.magic.filter((each) => each.rarity === rare), random, ({ once, weight }) => weight * (once ? 2.5 : 1));
  return found && item(capital(found.name), worthOf(found, rules));
}

/** What's written for a magic item's worth: "rare, 4,000 gp". */
export const worthOf = (found: MagicItem, rules: Ruleset) => `${found.rarity}, ${priced(written(rules.price(found)), rules.money)}`;

function coins({ contents, rules: { money } }: Looting, sum: number, random: Random): Item {
  const name = pick(contents.coins, random) ?? 'Coins';
  // A few coins are likelier to be silver than gold.
  const [small, worth] = Object.entries(money.coins).find(([, worth]) => worth === 0.1) ?? [];
  const inSilver = small !== undefined && sum < 25 && random() < 0.5;
  return item(name, priced(written(neat(inSilver ? sum / worth! : sum)), inSilver ? { unit: small } : money));
}

/** Something worth no more than a sum, and, if it's to be `alike`, not much less. */
function valuable({ contents, rules: { money }, used: before }: Looting, sum: number, random: Random, used: ReadonlySet<string>, alike = false): Item | null {
  const found = pick(contents.valuables, random, ([name, least, most]) => (least > sum || (alike && most < sum / 2) || used.has(name) ? 0 : (1 + Math.log10(least)) * 0.1 ** (before?.get(name) ?? 0)));
  if (!found) return null;
  const [name, least, most] = found;
  return item(name, priced(written(neat(Math.min(most, Math.max(least, sum * (0.7 + random() * 0.3))), true)), money));
}

/** The usual setting gives as much as the rules say; the least gives a third of that, and the most three times. */
const richness = (treasure: number) => 3 ** ((treasure - 50) / 50);

/** A roll on one of the game master's tables that suits the place, or null if there's none. */
function fromTheirs({ tables, rules, place, kinds, used }: Looting, random: Random, not: ReadonlySet<string> = new Set()): Item[] | null {
  const fits = (row: LootTable['rows'][number]) => suits(row, { place, kinds }) !== null;
  const mine = tables.filter((table) => table.mixed && listSuits(table, place) && canRoll(table, fits));
  let found: Item[] | null = null;
  // The same thing twice is only for when there's little else.
  for (let i = 0; i < 6; i++) {
    const table = pick(mine, random);
    if (!table) return null;
    found = rollOn(table, tables, rules.money, random, fits);
    if (!found.some(({ name }) => not.has(name) || (i < 3 && used?.has(name)))) break;
  }
  return found;
}

/**
 * What there is to find in one place. `share` is how much more there is than usual. With a table to roll
 * on, everything comes from that.
 */
export function findLoot(looting: Looting, random: Random, share = 1, from: LootTable | null = null): Item[] {
  const { contents, rules, party, tables, only, treasure, used } = looting;
  if (from) return Array.from({ length: 1 + randomInt(random, 3) }, () => rollOn(from, tables, rules.money, random)).flat();
  if (only) {
    const found: Item[] = [];
    for (let left = Math.max(1, about((0.5 + share) * Math.sqrt(richness(treasure)) * (0.6 + random() * 0.8), random)); left > 0; left--) found.push(...(fromTheirs(looting, random, new Set(found.map(({ name }) => name))) ?? []));
    return found;
  }
  let left = rules.purse(party.level) * party.size * richness(treasure) * share * (0.5 + random());
  const found: Item[] = [];
  if (random() < 0.8) {
    const some = left * (0.35 + random() * 0.4);
    found.push(coins(looting, some, random));
    left -= some;
  }
  for (let i = 0; i < 1 + Math.round(share) && left >= 1; i++) {
    const next = valuable(looting, left, random, new Set(found.map(({ name }) => name)));
    if (!next || random() < 0.25) break;
    found.push(next);
    left -= moneyIn(next.worth, rules.money);
  }
  if (random() < Math.min(0.95, 0.22 * share * Math.sqrt(richness(treasure)))) found.push(...[magicItem(looting, random)].filter((each) => each !== null));
  if (tables.length > 0 && random() < 0.65) found.push(...(fromTheirs(looting, random) ?? []));
  if (found.length === 0 && random() < 0.7 + share) found.push(coins(looting, left * 0.6, random));
  const find = random() < 0.5 || found.length === 0 ? pick(contents.finds, random, (find) => 0.1 ** (used?.get(find) ?? 0)) : null;
  return find ? [...found, item(find, '')] : found;
}

/** How rare something says it is, if it does, which is what makes it magic: "rare, 4,000 gp". */
export const rarityOf = ({ worth }: Item, { rarities }: Ruleset): string | null =>
  [...rarities].sort((one, other) => other.length - one.length).find((rarity) => new RegExp(`(?<!\\p{L})${rarity}(?!\\p{L})`, 'iu').test(worth)) ?? null;

/** Another thing much like one that's there: as rare, if it's magic, or worth about as much. */
export function insteadOf(old: Item, looting: Looting, random: Random, from: LootTable | null = null): Item[] {
  const { contents, rules, tables, only } = looting;
  if (from) return rollOn(from, tables, rules.money, random);
  if (only) return fromTheirs(looting, random, new Set([old.name])) ?? [old];
  const rarity = rarityOf(old, rules);
  const [worth, not] = [moneyIn(old.worth, rules.money), new Set([old.name])];
  const next = rarity
    ? magicItem(looting, random, rarity)
    : worth >= 1
      ? random() < 0.35
        ? coins(looting, worth * (0.8 + random() * 0.4), random)
        : valuable(looting, worth * 1.25, random, not, true)
      : null;
  const find = pick(contents.finds.filter((find) => !not.has(find)), random);
  return next ? [next] : find ? [item(find, '')] : [old];
}

export interface Tally {
  /** All the money, and what the rest would sell for, but for what's magic. */
  worth: number;
  /** How many magic items there are, by how rare they are. */
  magic: Readonly<Record<string, number>>;
}

/** What all the loot on some levels comes to. */
export function tallyOf(levels: Dungeon['levels'] | readonly Level[], rules: Ruleset): Tally {
  let worth = 0;
  const magic: Record<string, number> = {};
  for (const { pins } of levels) {
    for (const pin of pins) {
      if (pin.kind !== 'loot') continue;
      for (const each of detailsOf(pin, 'loot').items) {
        const rarity = rarityOf(each, rules);
        if (rarity) magic[rarity] = (magic[rarity] ?? 0) + 1;
        else worth += moneyIn(each.worth.trim() || each.name, rules.money);
      }
    }
  }
  return { worth, magic };
}
