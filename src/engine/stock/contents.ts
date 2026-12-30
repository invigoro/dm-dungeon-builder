/**
 * What there is to put in a kind of place, besides its creatures and magic items, which come from the
 * rules. It's data alone, and written so that it suits any rules: a word in braces, such as `{Athletics}`
 * or `{damage}`, is filled in by whichever they are.
 */
import type { Ground } from '../dungeon';
import type { Doing, Mind } from '../rules';
import type { StockSettings } from './settings';

interface Idea {
  title: string;
  /** Its picture, by its name in the picker, if it isn't its kind's own. */
  icon?: string;
  /** Only for rooms with one of these words in their names, with bars between: "kitchen|larder". */
  rooms?: string;
  /** Only where there's some of this ground. */
  ground?: Ground;
  /** How often it comes up, beside the others. 1 unless it says. */
  weight?: number;
}

export interface Trap extends Idea {
  noticed: string;
  setOff: string;
  does: string;
  disarmed: string;
  /** Whether it could be in a passage: `only` there, or there `too`. */
  passage?: 'only' | 'too';
}

export interface Challenge extends Idea {
  stands: string;
  /** Ways past it, each with the test it takes, if it takes one. */
  ways: readonly { how: string; by?: string; is?: 'easy' | 'hard' }[];
}

/** Something to see, or someone to meet. */
export interface Sight extends Idea {
  readAloud: string;
  notes?: string;
}

export interface Words extends Idea {
  words: string;
  notes?: string;
}

/** Somewhere that loot's kept. */
export interface Cache extends Idea {
  kept: string;
}

/** Something worth having, and what it could be worth, in the coin prices are in. */
export type Valuable = readonly [name: string, least: number, most: number];

export interface Contents {
  /** How it's filled, where that isn't as usual. */
  settings?: Partial<StockSettings>;
  traps: readonly Trap[];
  challenges: readonly Challenge[];
  features: readonly Sight[];
  characters: readonly Sight[];
  inscriptions: readonly Words[];
  caches: readonly Cache[];
  /** Everyday things that turn up among the loot. */
  finds: readonly string[];
  valuables: readonly Valuable[];
  /** What coins are found as. */
  coins: readonly string[];
  doing: Readonly<Record<Mind, Doing>>;
}
