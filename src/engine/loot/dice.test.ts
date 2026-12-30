import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../kit/rng';
import { howMany, rollIn } from './dice';
import { isMoney, moneyIn, type Money } from './money';

const MONEY: Money = { unit: 'gp', coins: { cp: 0.01, sp: 0.1, gp: 1, pp: 10 } };

describe('dice', () => {
  const rolls = (text: string) => Array.from({ length: 300 }, (_, seed) => rollIn(text, mulberry32(seed)));
  const between = (text: string) => {
    const found = rolls(text).map((rolled) => Number(rolled.replaceAll(',', '')));
    return [Math.min(...found), Math.max(...found)];
  };

  it('are rolled wherever they’re written', () => {
    expect(between('d6')).toEqual([1, 6]);
    expect(between('1d4+1')).toEqual([2, 5]);
    expect(between('1d4 − 2')).toEqual([0, 2]);
    expect(between('1d4 × 1,000')).toEqual([1000, 4000]);
    for (const rolled of rolls('2d6 silver rings, and 1d4 gold')) expect(rolled).toMatch(/^\d{1,2} silver rings, and [1-4] gold$/);
    expect(rolls('1d1 × 1000')[0]).toBe('1,000');
  });

  it('are left alone in what only looks like them', () => {
    for (const text of ['Room 2', 'A4d paper', 'Third door', '', 'model3d6x']) expect(rollIn(text, mulberry32(1))).toBe(text);
  });

  it('are counted on average', () => {
    expect(['', '3', ' 12 ', '2d4', '1d6+2', '2 to 5', '2–4', '1d4 × 10'].map(howMany)).toEqual([1, 3, 12, 5, 6, 4, 3, 30]);
    expect(['a few', '2d', '3 or so', '−1'].map(howMany)).toEqual([null, null, null, null]);
  });
});

describe('money', () => {
  it('is added up, in whatever coins it’s in', () => {
    expect(moneyIn('50 gp and 5 sp', MONEY)).toBeCloseTo(50.5);
    expect(moneyIn('1,250gp', MONEY)).toBe(1250);
    expect(moneyIn('rare, 4,000 gp', MONEY)).toBe(4000);
    expect(moneyIn('2.5 pp', MONEY)).toBe(25);
    expect(moneyIn('30 GP', MONEY)).toBe(30);
  });

  it('isn’t found where there’s none', () => {
    for (const text of ['', '4 gpx', 'gp', 'a lot', '2d6 goblins']) expect(moneyIn(text, MONEY)).toBe(0);
  });

  it('is told from things that are worth it', () => {
    expect(['7 gp', '7 gp, 3 sp', '7 gp and 12 cp'].every((text) => isMoney(text, MONEY))).toBe(true);
    expect(['', 'A ring, 7 gp', '7'].some((text) => isMoney(text, MONEY))).toBe(false);
  });
});
