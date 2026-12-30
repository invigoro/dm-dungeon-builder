/**
 * Rules for a game that isn't D&D. It has no creatures or loot of its own, as those come from the game
 * master's lists, and how hard something is comes as a word rather than a number.
 */
import type { Peril, Ruleset, Test } from '../engine/rules';
import type { Money } from '../engine/loot/money';
import { plural } from '../kit/plural';
import { USUAL_MONEY } from './names';

/** One word for several of them does for one, and the other way about. */
export function moneyOf(called: string): Money {
  const unit = called.trim() || USUAL_MONEY;
  const one = unit.replace(/ies$/i, 'y').replace(/([^s])s$/i, '$1');
  return { unit, coins: Object.fromEntries([unit, one, ...(/\p{L}$/u.test(one) ? [plural(one)] : [])].map((each) => [each.toLowerCase(), 1])) };
}

/** What to call each test the presets' writing asks for. It's read in brackets, or after "a", so none has an "a" of its own. */
const TESTS: Readonly<Record<string, string>> = {
  Acrobatics: 'balance', 'Animal Handling': 'skill with animals', Arcana: 'knowledge of magic', Athletics: 'strength', Deception: 'lying', History: 'knowledge of history',
  Insight: 'judgement', Intimidation: 'menace', Investigation: 'careful searching', Medicine: 'knowledge of healing', Nature: 'knowledge of nature', Perception: 'sharp senses',
  Performance: 'showmanship', Persuasion: 'persuasion', Religion: 'knowledge of the gods', 'Sleight of Hand': 'quick fingers', Stealth: 'stealth', Survival: 'fieldcraft',
  Strength: 'brute strength', Dexterity: 'quickness', Constitution: 'endurance', Intelligence: 'quick wits', Wisdom: 'good sense', Charisma: 'charm',
  'Strength save': 'feat of strength', 'Dexterity save': 'quick dodge', 'Constitution save': 'test of endurance', 'Intelligence save': 'feat of thought', 'Wisdom save': 'test of will', 'Charisma save': 'test of nerve',
  'thieves’ tools': 'nimble fingers',
}; // prettier-ignore
const named = (name: string): string | null => (Object.hasOwn(TESTS, name) ? TESTS[name] : null);

const HOW_HARD = { easy: 'easy', middling: 'fair', hard: 'hard' } as const;
function test(name: string, how: keyof typeof HOW_HARD): Test | null {
  const is = named(name);
  return is === null ? null : { hard: HOW_HARD[how], name: is };
}

/** What goes in place of a word in braces: `{damage}`, `{a little damage}`, `{attack}`, or a test. */
const HARM: Readonly<Record<Peril, string>> = { mild: 'a little', dangerous: 'serious', deadly: 'terrible' };
const AIM: Readonly<Record<Peril, string>> = { mild: 'easy to dodge', dangerous: 'hard to dodge', deadly: 'very hard to dodge' };
function word(word: string, peril: Peril): string | null {
  if (word === 'damage') return HARM[peril];
  if (word === 'a little damage') return HARM.mild;
  if (word === 'attack') return AIM[peril];
  return named(word);
}

const NONE = () => null;
/** The rules for another game, which calls its money whatever the game master says. */
export const rulesFor = (money: string): Ruleset => ({
  id: 'other',
  source: '',
  about: 'Creatures and loot come only from your own lists.',
  bare: true,
  monsters: [],
  monster: NONE,
  xp: NONE,
  budget: () => ({ low: 0, moderate: 0, high: 0 }),
  strongest: () => 0,
  bands: [],
  magic: [],
  magicItem: NONE,
  rarities: [],
  luck: () => ({}),
  price: () => 0,
  instead: NONE,
  money: moneyOf(money),
  purse: () => 0,
  says: {
    danger: { label: 'How dangerous', placeholder: 'fierce' },
    noticed: 'Scratches across the floor, if anyone looks down',
    disarmed: 'Wedge the slot with something hard',
    dc: 'hard',
  },
  test,
  word,
});
