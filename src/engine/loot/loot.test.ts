import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../kit/rng';
import { PRESETS } from '../../presets';
import { CONTENTS } from '../../presets/contents';
import { rules } from '../../rules/dnd-2014';
import { newLevel } from '../dungeon';
import { addPin, writeDetails } from '../edit';
import { HIGHEST_LEVEL } from '../rules';
import { findLoot, insteadOf, rarityOf, tallyOf, type Looting } from './loot';
import { hasMoney, isMoney, moneyIn, priced } from './money';
import { BLANK_ROW, item, type LootTable } from './tables';

const looting = (more: Partial<Looting> = {}): Looting => ({ contents: CONTENTS.dungeon, rules, party: { size: 4, level: 3 }, tables: [], only: false, place: 'dungeon', kinds: PRESETS, treasure: 50, ...more });
const many = (from: Looting, share = 1, times = 400) => Array.from({ length: times }, (_, seed) => findLoot(from, mulberry32(seed), share));
/** What a find comes to, on average. */
const worth = (finds: readonly ReturnType<typeof findLoot>[]) => finds.flat().reduce((sum, each) => sum + (rarityOf(each, rules) ? 0 : moneyIn(each.worth, rules.money)), 0) / finds.length;

const table: LootTable = { id: 'mine', name: 'Mine', mixed: true, places: [], rows: [{ ...BLANK_ROW, name: 'A tooth of my own', worth: '3 gp' }] };

describe('random loot', () => {
  it('always has something in it, and most of it’s worth having', () => {
    for (let level = 1; level <= HIGHEST_LEVEL; level++) {
      const finds = many(looting({ party: { size: 1, level } }), 1, 100);
      expect(finds.every((found) => found.length > 0)).toBe(true);
      expect(finds.filter((found) => found.some((each) => each.worth !== '')).length).toBeGreaterThan(90);
    }
  });

  it('grows with the party’s level and size, the share, and the setting', () => {
    const usual = worth(many(looting()));
    expect(worth(many(looting({ party: { size: 4, level: 8 } })))).toBeGreaterThan(usual * 3);
    expect(worth(many(looting({ party: { size: 8, level: 3 } })))).toBeGreaterThan(usual * 1.6);
    expect(worth(many(looting(), 3))).toBeGreaterThan(usual * 2);
    expect(worth(many(looting({ treasure: 100 })))).toBeGreaterThan(usual * 2.3);
    expect(worth(many(looting({ treasure: 0 })))).toBeLessThan(usual / 2);
  });

  it('has magic items as rare as the party’s ready for', () => {
    const rarities = (level: number) => new Set(many(looting({ party: { size: 4, level } }), 3).flat().map((each) => rarityOf(each, rules)));
    expect(rarities(1).has('very rare') || rarities(1).has('legendary')).toBe(false);
    expect(rarities(20).has('legendary')).toBe(true);
    expect(rarities(20).has('common')).toBe(false);
  });

  it('has the game master’s own tables mixed in, if they say so', () => {
    const has = (mixed: boolean) => many(looting({ tables: [{ ...table, mixed }] })).filter((found) => found.some(({ name }) => name === 'A tooth of my own')).length;
    expect(has(true)).toBeGreaterThan(150);
    expect(has(false)).toBe(0);
    expect(findLoot(looting(), mulberry32(1), 1, table).every(({ name }) => name === 'A tooth of my own')).toBe(true);
  });
});

describe('one thing instead of another', () => {
  const instead = (old: ReturnType<typeof item>, from: LootTable | null = null) => Array.from({ length: 100 }, (_, seed) => insteadOf(old, looting(), mulberry32(seed), from)).flat();

  it('is as rare, if it was magic', () => {
    expect(new Set(instead(item('Ring of protection', 'rare, 4,000 gp')).map((each) => rarityOf(each, rules)))).toEqual(new Set(['rare']));
  });
  it('is worth about as much, if it wasn’t', () => {
    const found = instead(item('A silver mirror', '80 gp')).map((each) => moneyIn(each.worth, rules.money));
    expect(Math.min(...found)).toBeGreaterThan(20);
    expect(Math.max(...found)).toBeLessThan(130);
  });
  it('comes from the table it’s to come from', () => {
    expect(new Set(instead(item('A left glove', ''), table).map(({ name }) => name))).toEqual(new Set(['A tooth of my own']));
    expect(instead(item('A left glove', '')).some(({ name }) => name === 'A left glove')).toBe(false);
  });
});

describe('the tally', () => {
  it('adds up money, and counts magic by how rare it is', () => {
    const items = [item('Coins', '30 gp'), item('Coins', '50 sp'), item('12 gp', ''), item('Potion of flying', 'very rare, 20,000 gp'), item('Rope', ''), item('An old sword', 'Uncommon')];
    let level = addPin(newLevel('square', 8, 8), 3, 'loot');
    level = writeDetails(level, 1, 'loot', { items });
    // What it said as loot doesn't count once it's something else.
    level = writeDetails(addPin(level, 5, 'note'), 2, 'loot', { items });
    expect(tallyOf([level], rules)).toEqual({ worth: 47, magic: { 'very rare': 1, uncommon: 1 } });
    expect(tallyOf([level, level], rules).worth).toBe(94);
  });
});

describe('money', () => {
  it('can be called anything, and written before its number', () => {
    const [crowns, pounds] = [{ unit: 'crowns', coins: { crowns: 1, crown: 1 } }, { unit: '£', coins: { '£': 1 } }];
    expect([priced('25', crowns), priced('1,000', pounds)]).toEqual(['25 crowns', '£1,000']);
    expect(['25 crowns', '1 Crown and 3 crowns', '3 crownsworth', '25', '12 gp'].map((text) => moneyIn(text, crowns))).toEqual([25, 4, 0, 0, 0]);
    expect(['£25', '£1,000 and £ 5', '12 £', 'No. 5', 'about £2.50, or 3 more'].map((text) => moneyIn(text, pounds))).toEqual([25, 1005, 12, 0, 2.5]);
    expect([isMoney('£5 and £6', pounds), isMoney('5 pence', pounds), isMoney('5 crowns', crowns), isMoney('5', crowns)]).toEqual([true, false, true, false]);
    expect([hasMoney('£2d6', pounds), hasMoney('2d6 crowns', crowns), hasMoney('a crown', crowns)]).toEqual([true, true, false]);
    // One with marks that mean something else to a computer, or with none at all.
    expect([moneyIn('5 $(x) and 3', { unit: '$(x)', coins: { '$(x)': 1 } }), moneyIn('5 gp', { unit: '', coins: {} })]).toEqual([5, 0]);
  });
});

describe('loot from the game master’s tables alone', () => {
  const only = (more: Partial<Looting> = {}) => looting({ only: true, tables: [table], ...more });
  it('has nothing else in it, and more where there’s more to find', () => {
    const names = (from: Looting) => new Set(many(from).flat().map(({ name }) => name));
    expect(names(only())).toEqual(new Set(['A tooth of my own']));
    expect(many(only({ tables: [] }), 1, 20).flat()).toEqual([]);
    expect(many(only({ tables: [{ ...table, mixed: false }] }), 1, 20).flat()).toEqual([]);
    expect(many(only(), 3).flat().length).toBeGreaterThan(many(only()).flat().length * 1.5);
    expect(many(only({ treasure: 100 })).flat().length).toBeGreaterThan(many(only({ treasure: 0 })).flat().length * 1.5);
    expect(insteadOf(item('A crown', '500 gp'), only(), mulberry32(1))[0].name).toBe('A tooth of my own');
    expect(insteadOf(item('A crown', '500 gp'), only({ tables: [] }), mulberry32(1))[0].name).toBe('A crown');
  });

  it('is only what’s found there, and seldom the same thing twice', () => {
    const rows = ['A', 'B', 'C', 'D', 'E', 'F'].map((name) => ({ ...BLANK_ROW, name, where: name < 'D' ? '' : 'forest' }));
    const finds = many(only({ tables: [{ ...table, rows }, { ...table, id: 'woods', places: ['forest'], rows: [{ ...BLANK_ROW, name: 'A leaf' }] }] }), 1);
    expect(new Set(finds.flat().map(({ name }) => name))).toEqual(new Set(['A', 'B', 'C']));
    expect(finds.filter((found) => found.length <= 3 && new Set(found.map(({ name }) => name)).size < found.length).length).toBeLessThan(8);
  });
});
