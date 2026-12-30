/** What can be set about how a level's filled. */

interface Knob {
  name: string;
  /** What its least and its most mean, in a word or two. */
  low: string;
  high: string;
}

/** Each is from 0 to 100, and 50 is the usual. */
export const STOCK_KNOBS = {
  encounters: { name: 'Encounters', low: 'none', high: 'many' },
  danger: { name: 'How dangerous', low: 'gentle', high: 'deadly' },
  traps: { name: 'Traps', low: 'none', high: 'many' },
  treasure: { name: 'Treasure', low: 'none', high: 'rich' },
  others: { name: 'People, sights and obstacles', low: 'none', high: 'many' },
} as const satisfies Record<string, Knob>;

export type StockKnob = keyof typeof STOCK_KNOBS;
export const STOCK_KNOB_NAMES = Object.keys(STOCK_KNOBS) as StockKnob[];
export type StockSettings = Readonly<Record<StockKnob, number>>;

export const stockSettings = (...changes: readonly Partial<StockSettings>[]): StockSettings => Object.assign({ encounters: 50, danger: 50, traps: 50, treasure: 50, others: 50 }, ...changes);

/** Some settings, from anything at all: those that are numbers, brought within their limits. */
export function readStockSettings(data: unknown): Partial<StockSettings> {
  const input = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  return Object.fromEntries(
    STOCK_KNOB_NAMES.flatMap((name) => {
      const value = input[name];
      return typeof value === 'number' && Number.isFinite(value) ? [[name, Math.round(Math.min(Math.max(value, 0), 100))]] : [];
    }),
  );
}
