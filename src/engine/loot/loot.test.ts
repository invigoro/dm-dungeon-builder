import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../kit/rng';
import { CONTENTS } from '../../presets/contents';
import { rules } from '../../rules/dnd-2014';
import { newLevel } from '../dungeon';
import { addPin, writeDetails } from '../edit';
import { HIGHEST_LEVEL } from '../rules';
import { findLoot, insteadOf, rarityOf, tallyOf, type Looting } from './loot';
import { moneyIn } from './money';
import { item, type LootTable } from './tables';

const looting = (more: Partial<Looting> = {}): Looting => ({ contents: CONTENTS.dungeon, rules, party: { size: 4, level: 3 }, tables: [], treasure: 50, ...more });
const many = (from: Looting, share = 1, times = 400) => Array.from({ length: times }, (_, seed) => findLoot(from, mulberry32(seed), share));
/** What a find comes to, on average. */
const worth = (finds: readonly ReturnType<typeof findLoot>[]) => finds.flat().reduce((sum, each) => sum + (rarityOf(each, rules) ? 0 : moneyIn(each.worth, rules.money)), 0) / finds.length;

const table: LootTable = { id: 'mine', name: 'Mine', mixed: true, rows: [{ weight: '', name: 'A tooth of my own', worth: '3 gp' }] };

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
