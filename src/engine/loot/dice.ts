/** Dice as a game master writes them: "2d6", "1d4+1", "3d6 × 10". */
import { randomInt, type Random } from '../../kit/rng';

const DICE = /(?<![\p{L}\d])(\d{0,2})d(\d{1,3})(?:\s*([+\-−])\s*(\d{1,4})(?!\d*d))?(?:\s*[×x*]\s*(\d{1,3}(?:,\d{3})+|\d{1,6}))?(?!\d)/giu;

/** A number as it's written: "1,200". */
export const written = (value: number) => value.toLocaleString('en-GB', { maximumFractionDigits: 2 });

/** Some writing with every dice in it rolled: "2d6 silver rings" is "7 silver rings". */
export const rollIn = (text: string, random: Random): string =>
  text.replace(DICE, (_, count: string, sides: string, sign: string | undefined, more = '0', times = '1') => {
    let total = 0;
    for (let i = 0; i < Number(count || 1); i++) total += randomInt(random, Number(sides)) + 1;
    total += (sign === '+' ? 1 : -1) * Number(more);
    return written(Math.max(0, total) * Number(times.replaceAll(',', '')));
  });

/** About how many "3", "2d4", "2 to 5" or nothing at all comes to, or null if there's no telling. */
export function howMany(text: string): number | null {
  const plain = text.trim();
  if (plain === '') return 1;
  if (/^\d{1,4}$/.test(plain)) return Number(plain);
  const [, from, to] = plain.match(/^(\d{1,4})\s*(?:-|–|to|or)\s*(\d{1,4})$/i) ?? [];
  if (to) return Math.round((Number(from) + Number(to)) / 2);
  const [all, count, sides, sign, more = '0', times = '1'] = [...plain.matchAll(DICE)][0] ?? [];
  if (all !== plain) return null;
  return Math.max(0, Math.round((Number(count || 1) * (Number(sides) + 1)) / 2 + (sign === '+' ? 1 : -1) * Number(more))) * Number(times.replaceAll(',', ''));
}
