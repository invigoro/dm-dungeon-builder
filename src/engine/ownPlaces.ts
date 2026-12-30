/**
 * Kinds of place that are the game master's own: a preset, with what they've changed about how it's
 * generated and what it's filled with, under a name of theirs. A level remembers the preset and the
 * settings rather than the name, so a dungeon opens the same where its place isn't known.
 */
import { readSettings, type Settings } from './generate/settings';
import { longest } from './pins';
import { readStockSettings, type StockSettings } from './stock/settings';

export interface OwnPlace {
  id: string;
  name: string;
  /** The preset it's generated from, by its id, and what's changed about that. */
  base: string;
  settings: Partial<Settings>;
  /** What it's filled like, in the same way. */
  stock: { preset: string; settings: Partial<StockSettings> };
}

const isId = (value: unknown): value is string => typeof value === 'string' && /^[\w-]{1,64}$/.test(value);

/** One from anything at all, or null if there's no telling what it's a kind of. */
export function readOwnPlace(data: unknown): OwnPlace | null {
  const { id, name, base, settings, stock } = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  if (!isId(id) || !isId(base)) return null;
  const filled = (stock && typeof stock === 'object' ? stock : {}) as Record<string, unknown>;
  return {
    id,
    name: typeof name === 'string' ? name.slice(0, longest('name')) : '',
    base,
    settings: readSettings(settings),
    stock: { preset: isId(filled.preset) ? filled.preset : base, settings: readStockSettings(filled.settings) },
  };
}

/** What a level's to be generated and filled as. */
export type Making = Pick<OwnPlace, 'base' | 'settings' | 'stock'>;

/** Whether some changes to the settings are the same as others. */
export const isSame = (one: Readonly<Record<string, number | undefined>>, other: Readonly<Record<string, number | undefined>>) =>
  [...new Set([...Object.keys(one), ...Object.keys(other)])].every((name) => one[name] === other[name]);
const isGeneratedAs = (one: Making, other: Making) => one.base === other.base && isSame(one.settings, other.settings);
/** Whether two are generated and filled alike, whatever they're called. */
export const isAlike = (one: Making, other: Making): boolean => isGeneratedAs(one, other) && one.stock.preset === other.stock.preset && isSame(one.stock.settings, other.stock.settings);

/** Which of the game master's own a level is, as far as can be told: one that's filled as it is too, or one with settings that no other place has. */
export const ownMatching = (all: readonly OwnPlace[], level: Making): OwnPlace | null =>
  all.find((own) => isAlike(own, level)) ?? all.find((own) => Object.keys(own.settings).length > 0 && isGeneratedAs(own, level)) ?? null;
