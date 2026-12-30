import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../kit/rng';
import { longest } from '../pins';
import { MOST_LINES, weightOf } from '../stock/lists';
import type { Money } from './money';
import { BLANK_ROW, canRoll, missingFrom, readLines, readLoot, readTable, rollOn, type LootTable } from './tables';

const MONEY: Money = { unit: 'gp', coins: { cp: 0.01, sp: 0.1, gp: 1, pp: 10 } };
const table = (name: string, ...rows: readonly (readonly [weight: string, name: string, worth?: string])[]): LootTable => ({
  id: name.toLowerCase(),
  name,
  mixed: false,
  places: [],
  rows: rows.map(([weight, name, worth = '']) => ({ ...BLANK_ROW, weight, name, worth })),
});
/** What comes up over many rolls, and how often. */
function rolls(from: LootTable, tables: readonly LootTable[] = [from], times = 2000) {
  const counts = new Map<string, number>();
  const random = mulberry32(7);
  for (let i = 0; i < times; i++) for (const { name } of rollOn(from, tables, MONEY, random)) counts.set(name, (counts.get(name) ?? 0) + 1);
  return counts;
}

describe('a loot table', () => {
  it('gives each line as often as its weight says', () => {
    const counts = rolls(table('Finds', ['3', 'Bread'], ['', 'Cheese'], ['0', 'Never'], ['1', '']));
    expect([...counts.keys()].sort()).toEqual(['Bread', 'Cheese']);
    expect(counts.get('Bread')! / 2000).toBeCloseTo(0.75, 1);
  });

  it('counts a weight that makes no sense as 1', () => {
    expect(['', '2', '2.5', '3 ×', 'often', '-4'].map((weight) => weightOf({ weight }))).toEqual([1, 2, 2.5, 3, 1, 1]);
  });

  it('rolls the dice in it, and calls money by itself coins', () => {
    const [ring] = rollOn(table('Finds', ['', '1d1 silver rings', '2d1 gp']), [], MONEY, mulberry32(1));
    expect(ring).toEqual({ name: '1 silver rings', worth: '2 gp', locked: false });
    expect(rollOn(table('Finds', ['', '3d1 gp']), [], MONEY, mulberry32(1))).toEqual([{ name: 'Coins', worth: '3 gp', locked: false }]);
  });

  it('rolls on another table by its name, as often as it says', () => {
    const [gems, hoard] = [table('Gems', ['', 'Ruby', '50 gp']), table('Hoard', ['', '3 [ gems ]'])];
    expect(rollOn(hoard, [gems, hoard], MONEY, mulberry32(1)).map(({ name }) => name)).toEqual(['Ruby', 'Ruby', 'Ruby']);
    expect(missingFrom(hoard, [gems, hoard])).toEqual([]);
    expect(missingFrom(hoard, [hoard])).toHaveLength(1);
    // Without the table there, the line stands as it's written.
    expect(rollOn(hoard, [hoard], MONEY, mulberry32(1)).map(({ name }) => name)).toEqual(['3 [ gems ]']);
  });

  it('stops when tables go round in a circle', () => {
    const [one, other] = [table('One', ['', '9 [Other]']), table('Other', ['', '9 [One]'], ['', 'Bean'])];
    for (let seed = 0; seed < 50; seed++) expect(rollOn(one, [one, other], MONEY, mulberry32(seed)).length).toBeLessThanOrEqual(20);
    const itself = table('Itself', ['', '[Itself]']);
    expect(rollOn(itself, [itself], MONEY, mulberry32(1))).toEqual([]);
  });

  it('can’t be rolled on with nothing in it', () => {
    expect(canRoll(table('Empty'))).toBe(false);
    expect(canRoll(table('Blank', ['5', ' ']))).toBe(false);
    expect(canRoll(table('Never', ['0', 'Bread']))).toBe(false);
    expect(rollOn(table('Empty'), [], MONEY, mulberry32(1))).toEqual([]);
  });

  it('says what there is to say about something, and leaves out what isn’t from here', () => {
    const from: LootTable = { ...table('Finds'), rows: [{ ...BLANK_ROW, name: 'A bone flute', worth: '3 gp', note: 'p. 12', where: 'cave' }, { ...BLANK_ROW, name: 'A pressed flower', where: 'forest' }] };
    expect(new Set(Array.from({ length: 50 }, (_, seed) => rollOn(from, [], MONEY, mulberry32(seed), ({ where }) => where === 'cave')[0].name))).toEqual(new Set(['A bone flute (p. 12)']));
    expect(canRoll(from, ({ where }) => where === 'castle')).toBe(false);
  });

  it('is read with care', () => {
    const good = { id: 'gems', name: 'Gems', mixed: true, places: ['cave'], rows: [{ weight: '2', name: 'Ruby', worth: '50 gp', where: 'forest', note: 'p. 3' }] };
    expect(readTable(good)).toEqual(good);
    // One from before lines said where they were from.
    expect(readTable({ id: 'gems', name: 'Gems', mixed: true, rows: [{ weight: '2', name: 'Ruby', worth: '50 gp' }] })).toEqual({ ...good, places: [], rows: [{ ...good.rows[0], where: '', note: '' }] });
    expect(readTable({ id: 'gems', rows: [null, 3, { name: 7, worth: 'x'.repeat(999) }], mixed: 'yes' })).toEqual({ id: 'gems', name: '', mixed: false, places: [], rows: [{ ...BLANK_ROW, worth: 'x'.repeat(longest('worth')) }] });
    expect(readTable({ ...good, rows: Array.from({ length: 999 }, () => ({})) })!.rows).toHaveLength(MOST_LINES);
    for (const bad of [null, 'gems', {}, { id: '../x', rows: [] }, { id: 'gems', rows: {} }]) expect(readTable(bad)).toBeNull();
  });
});

describe('a list that’s pasted', () => {
  const read = (text: string) => readLines(text, MONEY).map(({ weight, name, worth }) => [weight, name, worth]);

  it('is split into lines, with what each is worth', () => {
    expect(read('A silver ring, 25 gp\n\n• A gold torc (1,200 gp)\r\nA horn; 2d6 sp\nBread, cheese and wine\nA locket\t30 gp')).toEqual([
      ['', 'A silver ring', '25 gp'],
      ['', 'A gold torc', '1,200 gp'],
      ['', 'A horn', '2d6 sp'],
      ['', 'Bread, cheese and wine', ''],
      ['', 'A locket', '30 gp'],
    ]);
  });

  it('keeps how often each comes up', () => {
    expect(read('01–40 Nothing much\n41-95. A silver ring, 25 gp\n96 A map\n97–00\tA crown\t9,000 gp')).toEqual([
      ['40', 'Nothing much', ''],
      ['55', 'A silver ring', '25 gp'],
      ['1', 'A map', ''],
      ['4', 'A crown', '9,000 gp'],
    ]);
    expect(read('3 × A silver ring\n12 arrows\n2d4 [Gems]')).toEqual([['3', 'A silver ring', ''], ['', '12 arrows', ''], ['', '2d4 [Gems]', '']]);
  });
});

it('reads a spreadsheet by its headings, and anything else a line at a time', () => {
  expect(readLoot('Item;Value (gp);Rarity;Terrain;Page\nRuby;1,200;;cave;p. 3\nWand;400;rare;;\nBread;;;;', MONEY)).toEqual([
    { weight: '', name: 'Ruby', worth: '1,200 gp', where: 'cave', note: 'p. 3' },
    { weight: '', name: 'Wand', worth: '400 gp, rare', where: '', note: '' },
    { weight: '', name: 'Bread', worth: '', where: '', note: '' },
  ]);
  expect(readLoot('01-40 Ruby (50 gp)\n41-00 Bread', MONEY)).toEqual([{ ...BLANK_ROW, weight: '40', name: 'Ruby', worth: '50 gp' }, { ...BLANK_ROW, weight: '60', name: 'Bread' }]);
});
