/** Money, whatever a game calls it, and adding it up. */

/** A game's coins. */
export interface Money {
  /** The one that prices are in. */
  unit: string;
  /** What each is worth in that one. */
  coins: Readonly<Record<string, number>>;
}

const amounts = ({ coins }: Money) => new RegExp(`(?<![\\d.,\\p{L}])(\\d{1,3}(?:,\\d{3})+|\\d+)(\\.\\d+)?\\s*(${Object.keys(coins).join('|')})(?!\\p{L})`, 'giu');

/** Every sum of money in some writing, added together: "50 gp and 5 sp" is 50.5. Dice that haven't been rolled don't count. */
export function moneyIn(text: string, money: Money): number {
  let sum = 0;
  for (const [, whole, part = '', coin] of text.matchAll(amounts(money))) sum += Number(whole.replaceAll(',', '') + part) * money.coins[coin.toLowerCase()];
  return sum;
}

/** Whether some writing is a sum of money and nothing else. */
export const isMoney = (text: string, money: Money) => text.trim() !== '' && moneyIn(text, money) > 0 && text.replace(amounts(money), '').replace(/\band\b|[,\s]/gi, '') === '';
