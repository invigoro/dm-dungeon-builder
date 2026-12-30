/** Picking things at random, some likelier than others. */
import type { Random } from '../../kit/rng';

/** One of some things, each as likely as its weight, or null when none can be. */
export function pick<T>(things: readonly T[], random: Random, weight: (thing: T) => number = () => 1): T | null {
  const weights = things.map(weight);
  const sum = weights.reduce((sum, each) => sum + each, 0);
  if (sum <= 0) return null;
  let at = random() * sum;
  const found = weights.findIndex((each) => each > 0 && (at -= each) < 0);
  return things[found < 0 ? weights.findLastIndex((each) => each > 0) : found];
}

/** A whole number near another: 2.3 is 2 seven times in ten, and 3 the rest. */
export const about = (number: number, random: Random) => Math.floor(number + random());
