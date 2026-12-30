/**
 * What the engine asks of a set of rules: its creatures and magic items, how hard an encounter is, and how
 * it words a test. A set of rules is data with a few sums, and lives in `rules/`. The engine never knows
 * which one it has.
 */
import type { Ground, Rules } from './dungeon';
import type { Money } from './loot/money';
import type { HARDNESS } from './pins';
import type { Random } from '../kit/rng';

/** The players' characters. */
export interface Party {
  size: number;
  level: number;
}
export const FIRST_PARTY: Party = { size: 4, level: 1 };
export const LARGEST_PARTY = 10;
export const HIGHEST_LEVEL = 20;

export type Hardness = (typeof HARDNESS)[number];
/** How bad a trap's meant to be. */
export type Peril = 'mild' | 'dangerous' | 'deadly';

export interface Monster {
  name: string;
  /** What several are called. */
  plural: string;
  /** How dangerous it is, as the rules put it: "1/4". */
  danger: string;
  /** The same as a number, to compare. */
  rank: number;
  /** What beating one is worth, for measuring encounters. */
  xp: number;
  mind: Mind;
  /** What it might be doing, if that's not what the rest of its kind do. */
  doing?: Doing;
  /** Where to read about it. */
  page: string;
}

/** What sort of mind a creature has, for what it might be doing. `anyone` is one that nobody's said anything about. */
export type Mind = 'anyone' | 'people' | 'beast' | 'undead' | 'made' | 'mindless' | 'fiend' | 'monster' | 'dragon' | 'element';

/** What creatures might be up to: however many there are, one by itself, or only several together. */
export interface Doing {
  any: readonly string[];
  one?: readonly string[];
  several?: readonly string[];
}

/** Creatures that would be found together. */
export interface Band {
  /** Its picture, by its name in the picker. */
  icon: string;
  /** The presets it suits, by their ids. */
  places: readonly string[];
  /** Its creatures, by their names. */
  who: readonly string[];
  /** Only where there's some of this. */
  ground?: Ground;
  /** How often it comes up, beside the others. 1 unless it says. */
  weight?: number;
}

export interface MagicItem {
  name: string;
  rarity: string;
  /** Whether it's used up. */
  once: boolean;
  page: string;
  /** How often it comes up, beside others as rare. */
  weight: number;
}

/** A test, worded: how hard it is, and what it's called. */
export interface Test {
  hard: string;
  name: string;
}

export interface Ruleset {
  id: Rules;
  /** Where its creatures and items come from, for saying so on the page. */
  source: string;
  /** What there is to say about what's from there, and what isn't. */
  about: string;
  /** Whether it has no creatures or loot, so that they come only from the game master's own lists. */
  bare: boolean;
  monsters: readonly Monster[];
  /** A creature by its name, or by what several are called. */
  monster(name: string): Monster | null;
  /** What beating a creature is worth, by how dangerous it is, or null if that makes no sense. */
  xp(danger: string): number | null;
  /** The most that a low, a moderate and a high encounter come to, for each character of a level. */
  budget(level: number): Readonly<Record<Hardness, number>>;
  /** The most dangerous creature that's fair in an encounter, by its rank. */
  strongest(level: number, hard: Hardness): number;
  bands: readonly Band[];

  magic: readonly MagicItem[];
  magicItem(name: string): MagicItem | null;
  /** How rare things can be, the commonest first. */
  rarities: readonly string[];
  /** How often each rarity comes up. */
  luck(level: number): Readonly<Record<string, number>>;
  price(item: MagicItem): number;
  /** What these rules call a creature or an item that others have by another name, one or several of it, or null. */
  instead(name: string): string | null;
  money: Money;
  /** About what there is to find in one place, for each character. */
  purse(level: number): number;

  /** What the page's empty boxes suggest: what a creature's danger is called, how a trap's found and stopped, and how hard something is. */
  says: Readonly<{ danger: { label: string; placeholder: string }; noticed: string; disarmed: string; dc: string }>;

  /** A test, by what it's called in the presets' writing, or null if the rules have nothing by that name. */
  test(name: string, how: 'easy' | 'middling' | 'hard', party: Party, random: Random): Test | null;
  /** What goes in place of a word in braces in a trap, or null for one it doesn't know. */
  word(word: string, peril: Peril, party: Party, random: Random): string | null;
}
