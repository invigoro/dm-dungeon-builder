/**
 * What both editions of D&D share. The sums are from their System Reference Documents, 5.1 for 2014 and
 * 5.2.1 for 2024: SOURCES.md says which came from where.
 */
import type { Band, Hardness, MagicItem, Mind, Monster, Party, Peril, Ruleset, Test } from '../engine/rules';
import type { Money } from '../engine/loot/money';
import { plural as pluralOf } from '../kit/plural';
import { randomInt, type Random } from '../kit/rng';
import { waysOf } from './ways';

/** What a creature of each challenge rating is worth. The same in both editions. */
const XP: Readonly<Record<string, number>> = {
  '0': 10, '1/8': 25, '1/4': 50, '1/2': 100, '1': 200, '2': 450, '3': 700, '4': 1100, '5': 1800, '6': 2300, '7': 2900,
  '8': 3900, '9': 5000, '10': 5900, '11': 7200, '12': 8400, '13': 10_000, '14': 11_500, '15': 13_000, '16': 15_000, '17': 18_000,
  '18': 20_000, '19': 22_000, '20': 25_000, '21': 33_000, '22': 41_000, '23': 50_000, '24': 62_000, '25': 75_000, '26': 90_000,
  '27': 105_000, '28': 120_000, '29': 135_000, '30': 155_000,
}; // prettier-ignore

const FRACTIONS: Readonly<Record<string, string>> = { '⅛': '1/8', '¼': '1/4', '½': '1/2', '0.125': '1/8', '0.25': '1/4', '0.5': '1/2' };

/** What a challenge rating's worth, however it's typed: "1/4", "¼", "CR 1/4". */
export function xpOf(rating: string): number | null {
  const plain = rating.trim().replace(/^cr\s*/i, '').replace(/\s+/g, '');
  return XP[FRACTIONS[plain] ?? plain] ?? null;
}

/** A challenge rating as a number, to compare. */
export function rankOf(rating: string): number {
  const [over, under = '1'] = rating.split('/');
  return Number(over) / Number(under);
}

/** The XP budget for each character, by level, for a low, a moderate and a high encounter. From SRD 5.2.1; SRD 5.1 has nothing like it. */
const BUDGET: readonly (readonly [number, number, number])[] = [
  [50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100],
  [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100],
  [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800],
  [3800, 6100, 9800], [4500, 7200, 11_700], [5000, 8700, 14_200], [5500, 10_700, 17_200], [6400, 13_200, 22_000],
]; // prettier-ignore

export function budget(level: number): Readonly<Record<Hardness, number>> {
  const [low, moderate, high] = BUDGET[Math.min(BUDGET.length, Math.max(1, level)) - 1];
  return { low, moderate, high };
}

/** A creature much stronger than the party can kill someone in a blow, whatever its XP says, so only hard encounters have one. */
export const strongest = (level: number, hard: Hardness): number => level + { low: 0, moderate: 1, high: level < 5 ? 1 : level < 17 ? 3 : 4 }[hard];

export const MONEY: Money = { unit: 'gp', coins: { cp: 0.01, sp: 0.1, ep: 0.5, gp: 1, pp: 10 } };

export const RARITIES = ['common', 'uncommon', 'rare', 'very rare', 'legendary'] as const;
type Rarity = (typeof RARITIES)[number];

/** What a magic item's worth, by its rarity. What's used up is worth half. From SRD 5.2.1, as is what a scroll's worth. */
const VALUE: Record<Rarity, number> = { common: 100, uncommon: 400, rare: 4000, 'very rare': 40_000, legendary: 200_000 };
/** What a spell costs to write out, by its level, from a cantrip up. Its scroll's worth double. */
const SCRIBING = [15, 25, 100, 150, 1000, 1500, 10_000, 12_500, 15_000, 50_000];
export function price({ name, rarity, once }: MagicItem): number {
  const [, spell] = name.match(/^spell scroll \((.+)\)$/) ?? [];
  return spell ? 2 * SCRIBING[Number(spell.match(/\d/) ?? 0)] : VALUE[rarity as Rarity] / (once ? 2 : 1);
}

/** How often each rarity comes up. Made up for this site, as neither document says. */
export function luck(level: number): Record<Rarity, number> {
  const [common, uncommon, rare, very, legendary] = level < 5 ? [40, 56, 4, 0, 0] : level < 11 ? [20, 50, 28, 2, 0] : level < 17 ? [5, 28, 46, 19, 2] : [0, 12, 38, 38, 12];
  return { common, uncommon, rare, 'very rare': very, legendary };
}

/** About what one character's share of a find comes to, in gold. Made up for this site too: it goes up by two fifths a level. */
export const purse = (level: number): number => 6 * 1.4 ** (level - 1);

const SKILLS = [
  'Acrobatics', 'Animal Handling', 'Arcana', 'Athletics', 'Deception', 'History', 'Insight', 'Intimidation', 'Investigation',
  'Medicine', 'Nature', 'Perception', 'Performance', 'Persuasion', 'Religion', 'Sleight of Hand', 'Stealth', 'Survival',
]; // prettier-ignore
const ABILITIES = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];
/** Every test the presets' writing can ask for. */
const TESTS: ReadonlySet<string> = new Set([...SKILLS, ...ABILITIES, ...ABILITIES.map((ability) => `${ability} save`), 'thieves’ tools']);

/** The usual difficulties, give or take a little, and a little harder for a strong party. */
export function test(name: string, how: 'easy' | 'middling' | 'hard', party: Party, random: Random): Test | null {
  const dc = { easy: 9, middling: 12, hard: 16 }[how] + randomInt(random, 4) + Math.floor(party.level / 8);
  return TESTS.has(name) ? { hard: `DC ${dc}`, name } : null;
}

/** How hard a trap is to avoid, and how well it aims: the least and the most of each. From SRD 5.1. */
const TRAPS: Record<Peril, { dc: [number, number]; attack: [number, number] }> = {
  mild: { dc: [10, 11], attack: [3, 5] },
  dangerous: { dc: [12, 15], attack: [6, 8] },
  deadly: { dc: [16, 20], attack: [9, 12] },
};
/** How many tens-sided dice a trap does, by the party's level. From SRD 5.1. */
const HARM: readonly { upTo: number; dice: Record<Peril, number> }[] = [
  { upTo: 4, dice: { mild: 1, dangerous: 2, deadly: 4 } },
  { upTo: 10, dice: { mild: 2, dangerous: 4, deadly: 10 } },
  { upTo: 16, dice: { mild: 4, dangerous: 10, deadly: 18 } },
  { upTo: Infinity, dice: { mild: 10, dangerous: 18, deadly: 24 } },
];

/** What goes in place of a word in braces: `{damage}`, `{a little damage}`, `{attack}`, or a test, such as `{Perception}`. */
export function word(word: string, peril: Peril, party: Party, random: Random): string | null {
  const within = ([least, most]: [number, number]) => least + randomInt(random, most - least + 1);
  const harm = (peril: Peril) => {
    const dice = HARM.find(({ upTo }) => party.level <= upTo)!.dice[peril];
    return `${Math.floor(dice * 5.5)} (${dice}d10)`;
  };
  if (word === 'damage') return harm(peril);
  if (word === 'a little damage') return harm('mild');
  if (word === 'attack') return `+${within(TRAPS[peril].attack)} to hit`;
  return TESTS.has(word) ? `DC ${within(TRAPS[peril].dc)} ${word}` : null;
}

/** Creatures with a plural of their own. The rest are as any English word is. */
const PLURALS: readonly (readonly [RegExp, string])[] = [
  [/^animated armor$/, 'suits of animated armor'],
  [/(drow|sahuagin|duergar|erinyes|triceratops|rex)$/, '$1'],
  [/djinni$/, 'djinn'],
  [/efreeti$/, 'efreet'],
  [/(succ|inc)ubus$/, '$1ubi'],
];
export function plural(name: string): string {
  const own = PLURALS.find(([ending]) => ending.test(name));
  return own ? name.replace(...own) : pluralOf(name);
}

const plain = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['‘’]/g, '’').replace(/\s+/g, ' ').trim().toLowerCase();
/** Finds things by name, however it's capitalised, and by whatever else they go by. */
export function byName<T>(things: readonly T[], names: (thing: T) => readonly string[]): (name: string) => T | null {
  const found = new Map(things.flatMap((thing) => names(thing).map((name) => [plain(name), thing] as const)));
  return (name) => found.get(plain(name)) ?? null;
}

/** How each kind of creature thinks, near enough. */
const MINDS: Readonly<Record<string, Mind>> = {
  humanoid: 'people', giant: 'people', fey: 'people', beast: 'beast', undead: 'undead', construct: 'made', ooze: 'mindless', plant: 'mindless',
  fiend: 'fiend', monstrosity: 'monster', aberration: 'monster', celestial: 'monster', elemental: 'element', dragon: 'dragon',
}; // prettier-ignore
/** The ones that don't think as the rest of their kind do, whichever edition says what kind that is. */
const OTHERWISE: readonly (readonly [RegExp, Mind])[] = [
  [/^(centaur|gnoll|sahuagin|merfolk|kobold|grimlock|half-dragon|oni$|were(bear|boar|rat|tiger|wolf)$)/, 'people'],
  [/^(worg|lamia|spirit naga|gorgon)$/, 'monster'],
  [/^(giant (eagle|elk|owl|vulture)|axe beak|flying snake|stirge)$/, 'beast'],
];
const mindOf = (name: string, kind: string): Mind => OTHERWISE.find(([who]) => who.test(name))?.[1] ?? MINDS[kind];

/** The documents' creatures, from their lists. */
export const monstersFrom = (rows: readonly (readonly [name: string, cr: string, kind: string, page: number])[], link: (page: number) => string): Monster[] =>
  rows.map(([name, danger, kind, page]) => ({ name, plural: plural(name), danger, rank: rankOf(danger), xp: xpOf(danger)!, mind: mindOf(name, kind), doing: waysOf(name), page: link(page) }));

/** Creatures that would be found together, with their picture, and the presets they suit. */
export const band = (icon: string, places: string, who: string, more: Pick<Band, 'ground' | 'weight'> = {}): Band => ({ icon, places: places.split(' '), who: who.split(', '), ...more });

/** What "any weapon" and the like might be, so that a +1 weapon is a +1 longsword. */
const ANY: Readonly<Record<string, readonly string[]>> = {
  weapon: ['longsword', 'shortsword', 'greatsword', 'rapier', 'scimitar', 'dagger', 'battleaxe', 'greataxe', 'handaxe', 'warhammer', 'mace', 'spear', 'quarterstaff', 'shortbow', 'longbow', 'light crossbow', 'halberd', 'morningstar'],
  armor: ['leather armor', 'studded leather', 'chain shirt', 'scale mail', 'breastplate', 'half plate', 'chain mail', 'splint', 'plate'],
  ammunition: ['arrows', 'crossbow bolts'],
  'ammunition of slaying': ['arrow of slaying', 'crossbow bolt of slaying'],
};
/** Items besides potions and scrolls that are gone once they've been used. */
const USED_UP = /^(\+\d ammunition|\+\d (arrows|crossbow bolts)|(arrow|ammunition) of slaying|bag of beans|bead of|candle of|dust of|elemental gem|feather token|necklace of fireballs|restorative ointment|sovereign glue|universal solvent|oil of|philter)/;
/** Several of a kind come up no oftener than one thing would. */
const alike = (name: string) => (/^(Ioun stone of|figurine of|(potion|belt) of .*giant|feather token \(|spell scroll)/.test(name) ? 0.3 : /^potion of .*healing/.test(name) ? 6 : 1);

/** The documents' magic items, from their lists. */
export const magicFrom = (rows: readonly (readonly [name: string, rarity: string, sort: string, page: number])[], link: (page: number) => string): MagicItem[] =>
  rows.flatMap(([name, rarity, sort, page]) => {
    const once = sort === 'potion' || sort === 'scroll' || USED_UP.test(name);
    const [, plus = '', what] = name.match(/^(\+\d )?(.*)$/)!;
    if (!Object.hasOwn(ANY, what)) return [{ name, rarity, once, page: link(page), weight: alike(name) }];
    return ANY[what].map((each) => ({ name: `${plus}${each}`, rarity, once, page: link(page), weight: 2 / ANY[what].length }));
  });

/** Everything about an edition but its lists, which are what set it apart. */
export function edition(own: Pick<Ruleset, 'id' | 'source' | 'about' | 'bands' | 'monsters' | 'magic' | 'instead'>): Ruleset {
  return {
    ...own,
    bare: false,
    monster: byName(own.monsters, ({ name, plural }) => [name, plural]),
    xp: xpOf,
    budget,
    strongest,
    magicItem: byName(own.magic, ({ name }) => [name]),
    rarities: RARITIES,
    luck,
    price,
    money: MONEY,
    purse,
    says: { danger: { label: 'Challenge rating', placeholder: 'CR' }, noticed: 'Scratches across the floor, DC 13', disarmed: 'Wedge the slot, DC 12', dc: 'DC 12' },
    test,
    word,
  };
}
