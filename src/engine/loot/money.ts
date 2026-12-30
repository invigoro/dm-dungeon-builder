/** Money, whatever a game calls it, and adding it up. */

/** A game's coins. */
export interface Money {
  /** The one that prices are in: a word, or a sign, such as £. */
  unit: string;
  /** What each is worth in that one. */
  coins: Readonly<Record<string, number>>;
}

/** Whether money's written before its number, as £5 is. */
const isSign = (unit: string) => !/\p{L}/u.test(unit);
/** A sum as it's written: "25 gp", or "£25". */
export const priced = (sum: string, { unit }: Pick<Money, 'unit'>) => (isSign(unit) ? unit + sum : `${sum} ${unit}`);

const escaped = (text: string) => text.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&');
/** Any of a game's coins, the longest names first, so that none's taken for the start of another. */
const anyOf = (coins: readonly string[]) => (coins.length === 0 ? '(?!)' : [...coins].sort((one, other) => other.length - one.length).map(escaped).join('|'));
const [NUMBER, ALONE] = ['(\\d{1,3}(?:,\\d{3})+|\\d+)(\\.\\d+)?', '(?<![\\d.,\\p{L}])'];

/** Every sum in some writing: a number and a coin, or a sign and a number. */
function amounts({ coins }: Money): RegExp {
  const names = Object.keys(coins);
  return new RegExp(`(?:(?<sign>${anyOf(names.filter(isSign))})\\s*|${ALONE})${NUMBER}(?:\\s*(?<coin>${anyOf(names)})(?!\\p{L}))?`, 'giu');
}

/** Every sum of money in some writing, added together: "50 gp and 5 sp" is 50.5. Dice that haven't been rolled don't count. */
export function moneyIn(text: string, money: Money): number {
  const worth = new Map(Object.entries(money.coins).map(([coin, worth]) => [coin.toLowerCase(), worth]));
  let sum = 0;
  for (const { 2: whole, 3: part = '', groups } of text.matchAll(amounts(money))) sum += Number(whole.replaceAll(',', '') + part) * (worth.get((groups!.coin ?? groups!.sign ?? '').toLowerCase()) ?? 0);
  return sum;
}

/** Whether some writing is a sum of money and nothing else. */
export const isMoney = (text: string, money: Money) =>
  text.trim() !== '' && moneyIn(text, money) > 0 && text.replace(amounts(money), (all, ...rest) => (rest.at(-1).coin ?? rest.at(-1).sign ? '' : all)).replace(/\band\b|[,\s]/gi, '') === '';

/** Whether some writing has a price in it, even if it's still dice. */
export const hasMoney = (text: string, { coins }: Money) => {
  const names = Object.keys(coins);
  return new RegExp(`\\d\\s*(${anyOf(names)})(?!\\p{L})|(${anyOf(names.filter(isSign))})\\s*\\d`, 'iu').test(text);
};
