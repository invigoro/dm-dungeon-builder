import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../kit/rng';
import { longest } from '../engine/pins';
import { HIGHEST_LEVEL, type Peril } from '../engine/rules';
import { encounter, measure } from '../engine/stock/encounters';
import { PRESETS } from '../presets';
import { EVERY_ICON } from '../test/everyIcon';
import { supplies } from '.';
import { rules } from './dnd-2014';
import { WAYWARD } from './ways';

const PARTY = { size: 4, level: 3 };
const ALL = [...new Map(rules.monsters.map((monster) => [monster.name, monster])).values()];

describe('D&D’s 2014 rules', () => {
  it('have every creature in the document, each once', () => {
    expect(ALL).toHaveLength(318);
    expect(rules.monsters).toHaveLength(318);
    for (const { name, plural, danger, rank, xp, mind, page } of rules.monsters) {
      expect(xp, name).toBeGreaterThan(0);
      expect(Number.isFinite(rank) && mind !== undefined && danger.length <= longest('danger'), name).toBe(true);
      expect(name === name.toLowerCase() || /^[a-z]/.test(name) || name.startsWith('Will'), name).toBe(true);
      expect(rules.monster(plural)?.xp, plural).toBe(xp);
      expect(page).toMatch(/^https:\/\/\S+#page=\d+$/);
    }
  });

  it('know a few by heart', () => {
    const facts = { goblin: ['1/4', 50], 'adult red dragon': ['17', 18_000], tarrasque: ['30', 155_000], 'swarm of rats': ['1/4', 50], lich: ['21', 33_000], archmage: ['12', 8400] } as const;
    for (const [name, [danger, xp]] of Object.entries(facts)) expect(rules.monster(name), name).toMatchObject({ danger, xp });
    expect(['Goblins', '  gelatinous  cubes ', 'WOLVES', 'will-o\'-wisp', 'suits of animated armor', 'drow'].map((name) => rules.monster(name)?.name)).toEqual(['goblin', 'gelatinous cube', 'wolf', 'will-o’-wisp', 'animated armor', 'drow']);
    expect(rules.monster('Sir Nobody')).toBeNull();
    expect(['1/4', '¼', 'CR 5', '0.5', ' 30 '].map(rules.xp)).toEqual([50, 50, 1800, 100, 155_000]);
    expect(['', 'x', '31', '1/3'].map(rules.xp)).toEqual([null, null, null, null]);
  });

  it('have magic items of every rarity, at a price', () => {
    expect(new Set(rules.magic.map(({ rarity }) => rarity))).toEqual(new Set(rules.rarities));
    expect(rules.magicItem('Bag of Holding')).toMatchObject({ rarity: 'uncommon', once: false });
    expect(rules.price(rules.magicItem('bag of holding')!)).toBe(400);
    expect(rules.price(rules.magicItem('potion of healing')!)).toBe(50);
    expect(rules.magicItem('+1 longsword')?.rarity).toBe('uncommon');
    for (const { name } of rules.magic) expect(name.length).toBeLessThanOrEqual(longest('name'));
    for (let level = 1; level <= HIGHEST_LEVEL; level++) expect(Object.keys(rules.luck(level)).every((rarity) => rules.rarities.includes(rarity))).toBe(true);
  });

  it('only band together creatures and pictures that there are', () => {
    const places = new Set(PRESETS.map(({ id }) => id));
    for (const { icon, who, places: where } of rules.bands) {
      expect(who.filter((name) => rules.monster(name)?.name !== name)).toEqual([]);
      expect(where.length > 0 && where.every((place) => places.has(place)), icon).toBe(true);
      expect(EVERY_ICON.has(icon), icon).toBe(true);
    }
    expect(WAYWARD.filter((name) => !rules.monster(name))).toEqual([]);
  });

  it('word a trap for the party', () => {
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

  it('are loaded with what every preset’s filled with', async () => {
    const { rules, contents } = await supplies('dnd-2014');
    expect(rules.id).toBe('dnd-2014');
    expect(Object.keys(contents).sort()).toEqual(PRESETS.map(({ id }) => id).sort());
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

  it.each(PRESETS.map(({ id }) => id))('can be found in a %s for any party, as hard as it’s wanted', (place) => {
    const wrong: string[] = [];
    for (let level = 1; level <= HIGHEST_LEVEL; level++) {
      for (const size of [1, 4, 8]) {
        for (const hard of ['low', 'moderate', 'high'] as const) {
          const [seen, party] = [new Set<string>(), { size, level }];
          let [off, crowds] = [0, 0];
          for (let seed = 0; seed < 40; seed++) {
            const made = encounter({ hard, place, has: () => false, living: new Map(), bands: new Map() }, party, rules, mulberry32(seed));
            if (!made) return expect.fail(`nothing for ${size} of level ${level}, ${hard}`);
            seen.add(made.band.who[0]);
            if (measure(made.creatures, party, rules)?.hard !== hard) off++;
            if (made.count > Math.max(6, size + 2)) crowds++;
            if (made.creatures.some(({ name }) => !rules.monster(name))) wrong.push('no such creature');
          }
          // There's little in the document that's strong enough for eight of the highest levels.
          if (seen.size < (size * level > 100 ? 2 : 4) || off > 0 || crowds > 10) wrong.push(`${size} of level ${level}, ${hard}: ${seen.size} bands, ${off} not as hard as wanted, ${crowds} crowds`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});
