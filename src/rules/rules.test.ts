import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../kit/rng';
import { moneyIn } from '../engine/loot/money';
import { longest } from '../engine/pins';
import { HIGHEST_LEVEL, type Peril } from '../engine/rules';
import { measure } from '../engine/stock/encounters';
import { PRESETS } from '../presets';
import { EVERY_ICON } from '../test/everyIcon';
import { supplies } from '.';
import { rules } from './dnd-2014';
import { rules as rules2024 } from './dnd-2024';
import { RENAMED } from './renamed';
import { rulesFor } from './other';
import { WAYWARD } from './ways';

const PARTY = { size: 4, level: 3 };
const EDITIONS = [
  { rules, creatures: 318, items: 301, few: { goblin: ['1/4', 50], 'cult fanatic': ['2', 450], drow: ['1/4', 50] } },
  { rules: rules2024, creatures: 330, items: 318, few: { 'goblin warrior': ['1/4', 50], 'tough boss': ['4', 1100], 'half-dragon': ['5', 1800] } },
] as const;

describe.each(EDITIONS)('$rules.id', ({ rules, creatures, items, few }) => {
  it('has every creature in the document, each once', () => {
    expect(new Set(rules.monsters.map(({ name }) => name)).size).toBe(creatures);
    expect(rules.monsters).toHaveLength(creatures);
    for (const { name, plural, danger, rank, xp, mind, page } of rules.monsters) {
      expect(xp, name).toBeGreaterThan(0);
      expect(Number.isFinite(rank) && mind !== undefined && danger.length <= longest('danger'), name).toBe(true);
      expect(name === name.toLowerCase() || /^[a-z]/.test(name) || name.startsWith('Will'), name).toBe(true);
      expect(rules.monster(plural)?.xp, plural).toBe(xp);
      expect(page).toMatch(/^https:\/\/\S+#page=\d+$/);
    }
  });

  it('knows a few by heart', () => {
    const facts = { ...few, 'adult red dragon': ['17', 18_000], tarrasque: ['30', 155_000], 'swarm of rats': ['1/4', 50], lich: ['21', 33_000], archmage: ['12', 8400] } as const;
    for (const [name, [danger, xp]] of Object.entries(facts)) expect(rules.monster(name), name).toMatchObject({ danger, xp });
    expect(['Ogres', '  gelatinous  cubes ', 'WOLVES', 'will-o\'-wisp', 'suits of animated armor'].map((name) => rules.monster(name)?.name)).toEqual(['ogre', 'gelatinous cube', 'wolf', 'will-o’-wisp', 'animated armor']);
    expect(rules.monster('Sir Nobody')).toBeNull();
    expect(['1/4', '¼', 'CR 5', '0.5', ' 30 '].map(rules.xp)).toEqual([50, 50, 1800, 100, 155_000]);
    expect(['', 'x', '31', '1/3'].map(rules.xp)).toEqual([null, null, null, null]);
  });

  it('has magic items of every rarity, at a price', () => {
    // A +1 weapon or armour is one of several, and in 2024 so is ammunition.
    expect(new Set(rules.magic.map(({ name, page }) => (/^\+\d (?!(shield|wand))/.test(name) ? `${name.slice(0, 2)} ${page}` : name))).size).toBeGreaterThan(items - 10);
    expect(new Set(rules.magic.map(({ name }) => name)).size).toBe(rules.magic.length);
    expect(new Set(rules.magic.map(({ rarity }) => rarity))).toEqual(new Set(rules.rarities));
    expect(rules.magicItem('Bag of Holding')).toMatchObject({ rarity: 'uncommon', once: false });
    expect(rules.price(rules.magicItem('bag of holding')!)).toBe(400);
    expect(rules.price(rules.magicItem('potion of healing')!)).toBe(50);
    expect(['+1 longsword', '+1 plate', '+3 arrows'].map((name) => rules.magicItem(name)?.rarity)).toEqual(['uncommon', 'rare', 'very rare']);
    expect(rules.magicItem('+3 arrows')?.once).toBe(true);
    // A scroll's worth twice what it costs to write, and the best ones a good deal more than half as much as other things as rare.
    const scrolls = rules.magic.filter(({ name }) => name.startsWith('spell scroll'));
    expect(scrolls.map((scroll) => rules.price(scroll)).sort((one, other) => one - other)).toEqual([30, 50, 200, 300, 2000, 3000, 20_000, 25_000, 30_000, 100_000]);
    for (const { name } of rules.magic) expect(name.length).toBeLessThanOrEqual(longest('name'));
    for (let level = 1; level <= HIGHEST_LEVEL; level++) expect(Object.keys(rules.luck(level)).every((rarity) => rules.rarities.includes(rarity))).toBe(true);
  });

  it('only bands together creatures and pictures that there are', () => {
    const places = new Set(PRESETS.map(({ id }) => id));
    for (const { icon, who, places: where } of rules.bands) {
      expect(who.filter((name) => rules.monster(name)?.name !== name)).toEqual([]);
      expect(where.length > 0 && where.every((place) => places.has(place)), icon).toBe(true);
      expect(EVERY_ICON.has(icon), icon).toBe(true);
    }
  });

  it('words a trap for the party', () => {
    const random = mulberry32(1);
    expect(rules.word('damage', 'dangerous', PARTY, random)).toBe('11 (2d10)');
    expect(rules.word('damage', 'deadly', { size: 4, level: 20 }, random)).toBe('132 (24d10)');
    expect(rules.word('a little damage', 'deadly', PARTY, random)).toBe('5 (1d10)');
    for (const [peril, least, most] of [['mild', 10, 11], ['dangerous', 12, 15], ['deadly', 16, 20]] as [Peril, number, number][]) {
      const all = Array.from({ length: 200 }, () => Number(rules.word('Dexterity save', peril, PARTY, random)!.match(/^DC (\d+) Dexterity save$/)![1]));
      expect([Math.min(...all), Math.max(...all)]).toEqual([least, most]);
    }
    expect(rules.word('Juggling', 'mild', PARTY, random)).toBeNull();
    expect(rules.test('Juggling', 'easy', PARTY, random)).toBeNull();
  });

  it('is loaded with what every preset’s filled with', async () => {
    const ready = await supplies(rules.id);
    expect(ready.rules).toBe(rules);
    expect(Object.keys(ready.contents).sort()).toEqual(PRESETS.map(({ id }) => id).sort());
  });
});

describe('the two editions', () => {
  const editions = [rules, rules2024];
  it('know what each calls the other’s creatures and items', () => {
    const [creatures, items] = [RENAMED.creatures, RENAMED.items].map((pairs) => pairs.flatMap((names) => names.filter((name, i) => !editions[i].monster(name) && !editions[i].magicItem(name))));
    expect([creatures, items]).toEqual([[], []]);
    for (const [before, after] of RENAMED.creatures) {
      expect(rules2024.monster(after)?.danger, after).toBe(rules.monster(before)?.danger);
      // Neither is there under the other's name, or there'd be no telling which was meant.
      expect([rules.monster(after), rules2024.monster(before)], after).toEqual([null, null]);
      expect(rules2024.instead(rules.monster(before)!.plural), after).toBe(rules2024.monster(after)!.plural);
    }
    for (const [before, after] of RENAMED.items) expect(rules2024.magicItem(after)?.rarity, after).toBe(rules.magicItem(before)?.rarity);
    expect([rules2024.instead('Goblins'), rules.instead('goblin warriors'), rules.instead('Potion of healing (greater)')]).toEqual(['goblin warriors', 'goblins', 'potion of greater healing']);
    expect([rules2024.instead('ogre'), rules2024.instead('drow'), rules.instead('goblin')]).toEqual([null, null, null]);
  });

  it('leave few creatures without one or the other', () => {
    const lost = rules.monsters.filter(({ name }) => !rules2024.monster(rules2024.instead(name) ?? name)).map(({ name }) => name);
    expect(lost).toEqual(['deep gnome', 'drow', 'duergar', 'lizardfolk', 'orc']);
    expect(rules.magic.filter(({ name }) => !rules2024.magicItem(rules2024.instead(name) ?? name)).map(({ name }) => name)).toEqual(['feather token', 'restorative ointment']);
  });

  it('agree on how creatures think, whatever sort of thing each says they are', () => {
    const differ = rules.monsters.flatMap(({ name, mind }) => {
      const other = rules2024.monster(rules2024.instead(name) ?? name);
      return other && other.mind !== mind ? [`${name}: ${mind}, ${other.mind}`] : [];
    });
    expect(differ).toEqual([]);
  });

  it('agree on how dangerous whoever’s in both is, and on how rare everything is but one', () => {
    expect(rules.monsters.filter(({ name, danger }) => (rules2024.monster(name)?.danger ?? danger) !== danger)).toEqual([]);
    expect(rules.magic.filter(({ name, rarity }) => (rules2024.magicItem(name)?.rarity ?? rarity) !== rarity).map(({ name }) => name)).toEqual(['potion of invisibility']);
  });

  it('have everyone who has ways of their own', () => {
    expect(WAYWARD.filter((name) => !editions.some((rules) => rules.monster(name)))).toEqual([]);
  });
});

describe('another game', () => {
  const other = rulesFor('');
  it('has nothing of its own but words', () => {
    expect([other.monsters, other.magic, other.bands, other.rarities]).toEqual([[], [], [], []]);
    expect([other.monster('goblin'), other.magicItem('bag of holding'), other.xp('1/4'), other.instead('goblin')]).toEqual([null, null, null, null]);
    expect(measure([{ count: '3', name: 'wolves', danger: '1/4' }], PARTY, other)).toBeNull();
    const random = mulberry32(1);
    expect(['damage', 'a little damage', 'attack', 'Dexterity save', 'Juggling'].map((word) => other.word(word, 'deadly', PARTY, random))).toEqual(['terrible', 'a little', 'very hard to dodge', 'quick dodge', null]);
    expect(other.test('Athletics', 'middling', PARTY, random)).toEqual({ hard: 'fair', name: 'strength' });
    expect(other.test('constructor', 'middling', PARTY, random)).toBeNull();
  });

  it('knows its money by one or by several, whatever it’s called', () => {
    const worth = (text: string, called: string) => moneyIn(text, rulesFor(called).money);
    expect([worth('5 crowns', 'crowns'), worth('1 crown', 'crowns'), worth('5 crowns', 'Crown'), worth('5 pennies and 1 penny', 'pennies'), worth('30 silver', 'silver')]).toEqual([5, 1, 5, 6, 30]);
    expect([worth('£5', '£'), worth('5 brass', 'brass'), worth('12 coins', '  '), worth('5 gp', 'crowns')]).toEqual([5, 5, 12, 0]);
  });

  it('is loaded with its money', async () => {
    const ready = await supplies('other', 'marks');
    expect([ready.rules.id, ready.rules.money.unit, Object.keys(ready.contents).length]).toEqual(['other', 'marks', PRESETS.length]);
    expect((await supplies('other', 'shells')).rules.money.unit).toBe('shells');
  });
});

describe('an encounter', () => {
  const row = (count: string, name: string, danger: string) => ({ count, name, danger });

  it('is measured against the party', () => {
    // Four characters of level 3 have up to 600, 900 and 1,600.
    expect(measure([row('12', 'goblins', '1/4')], PARTY, rules)).toEqual({ xp: 600, hard: 'low' });
    expect(measure([row('', 'an ogre', '2'), row('2d4', 'goblins', '¼')], PARTY, rules)).toEqual({ xp: 700, hard: 'moderate' });
    expect(measure([row('2', 'trolls', '5')], PARTY, rules)?.hard).toBe('beyond');
    expect(measure([row('1', 'the duke', '')], PARTY, rules)).toBeNull();
    expect(measure([row('some', 'goblins', '1/4')], PARTY, rules)).toBeNull();
    expect(measure([], PARTY, rules)).toBeNull();
    expect(measure([row('', '', ''), row('1', 'goblin', '1/4')], PARTY, rules)?.xp).toBe(50);
  });
});
