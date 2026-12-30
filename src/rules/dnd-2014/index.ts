/** D&D's 2014 rules, as far as they're free to use: the System Reference Document 5.1. */
import type { MagicItem, Ruleset } from '../../engine/rules';
import { budget, byName, luck, MONEY, monstersFrom, price, purse, RARITIES, strongest, test, word, xpOf } from '../dnd';
import { BANDS } from './bands';
import { CREATURES } from './creatures';
import { MAGIC } from './magic';

/** The document itself, open at a page. */
const page = (number: number) => `https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf#page=${number}`;

/** What "any weapon" and "any armor" might be, so that a +1 weapon is a +1 longsword. */
const ANY: Readonly<Record<string, readonly string[]>> = {
  weapon: ['longsword', 'shortsword', 'greatsword', 'rapier', 'scimitar', 'dagger', 'battleaxe', 'greataxe', 'handaxe', 'warhammer', 'mace', 'spear', 'quarterstaff', 'shortbow', 'longbow', 'light crossbow', 'halberd', 'morningstar'],
  armor: ['leather armor', 'studded leather', 'chain shirt', 'scale mail', 'breastplate', 'half plate', 'chain mail', 'splint', 'plate'],
};
/** Items besides potions and scrolls that are gone once they've been used. */
const USED_UP = /^(\+\d (arrows|crossbow bolts)|arrow of slaying|bag of beans|bead of force|candle of|dust of|elemental gem|feather token|necklace of fireballs|restorative ointment|sovereign glue|universal solvent|oil of|philter)/;
/** Several of a kind come up no oftener than one thing would. */
const alike = (name: string) => (/^(Ioun stone of|figurine of|potion of .* giant|belt of .* giant|spell scroll)/.test(name) ? 0.3 : /healing$/.test(name) ? 6 : 1);

const magic: MagicItem[] = MAGIC.flatMap(([name, rarity, sort, at]) => {
  const once = sort === 'potion' || sort === 'scroll' || USED_UP.test(name);
  const [, plus, what] = name.match(/^(\+\d) (weapon|armor)$/) ?? [];
  if (!what) return [{ name, rarity, once, page: page(at), weight: alike(name) }];
  return ANY[what].map((each) => ({ name: `${plus} ${each}`, rarity, once, page: page(at), weight: 2 / ANY[what].length }));
});
const monsters = monstersFrom(CREATURES, page);

export const rules: Ruleset = {
  id: 'dnd-2014',
  source: 'SRD 5.1',
  monsters,
  monster: byName(monsters, ({ name, plural }) => [name, plural]),
  xp: xpOf,
  budget,
  strongest,
  bands: BANDS,
  magic,
  magicItem: byName(magic, ({ name }) => [name]),
  rarities: RARITIES,
  luck,
  price,
  money: MONEY,
  purse,
  test,
  word,
};
