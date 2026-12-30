/**
 * What the game master's own lists have in common, whether they're of creatures or of loot: a name, where
 * they suit, and lines that come up more or less often. They belong to no one dungeon, so any can use them.
 */
import { isId, type Dungeon } from '../dungeon';
import { longest } from '../pins';

/** What every line has. Each part's kept as it was typed. */
export interface OwnRow {
  /** How often it comes up beside the others: twice as often as a 1, for a 2. */
  weight: string;
  name: string;
  /** The kinds of place it suits, as they're called on the page: "cave, forest". Nothing is anywhere. */
  where: string;
  /** Anything else to say about it, such as a page number. */
  note: string;
}

export interface OwnList<Row extends OwnRow = OwnRow> {
  id: string;
  name: string;
  /** Whether what's made up comes from it as well, in any dungeon that doesn't say otherwise. */
  mixed: boolean;
  /** The kinds of place it suits, by their presets' ids. None is anywhere. */
  places: readonly string[];
  rows: readonly Row[];
}

export const MOST_LINES = 500;

/** A kind of place, by its preset's id and name. */
export interface Kind {
  id: string;
  name: string;
}

const textOf = (value: unknown, most: number) => (typeof value === 'string' ? value.slice(0, most) : '');

/** A list from untrusted data, each line as long as a blank one says, or null if it isn't one. */
export function readList<Row extends OwnRow>(data: unknown, blank: Row): OwnList<Row> | null {
  const input = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  if (!isId(input.id) || !Array.isArray(input.rows)) return null;
  return {
    id: input.id,
    name: textOf(input.name, longest('name')),
    mixed: input.mixed === true,
    places: Array.isArray(input.places) ? [...new Set(input.places.filter(isId))].slice(0, 50) : [],
    rows: input.rows.slice(0, MOST_LINES).flatMap((row) => {
      const each = row && typeof row === 'object' ? (row as Record<string, unknown>) : null;
      return each ? [Object.fromEntries(Object.keys(blank).map((field) => [field, textOf(each[field], longest(field))])) as unknown as Row] : [];
    }),
  };
}

/** A line's weight as a number. One that isn't filled in counts as 1, and so does one that makes no sense. */
export function weightOf({ weight }: Pick<OwnRow, 'weight'>): number {
  const [, number] = weight.trim().match(/^(\d{1,6}(?:\.\d+)?)\s*[×x]?$/i) ?? [];
  return number === undefined ? 1 : Number(number);
}

/** Whether a line says anything. Where it suits, and how often, say nothing by themselves. */
export const isFilled = ({ weight: _, where: __, ...rest }: OwnRow) => Object.values(rest).some((text: string) => text.trim() !== '');

const plain = (text: string) => text.trim().toLowerCase().replace(/^(an?|the)\s+/, '').replace(/s$/, '');
const ANYWHERE: ReadonlySet<string> = new Set(['any', 'anywhere', 'all', 'everywhere', 'every', '*', '-']);

/** The kinds of place that some writing names, by their ids, and whatever's there that isn't one. */
export function placesIn(where: string, kinds: readonly Kind[]): { places: readonly string[]; unknown: readonly string[] } {
  const words = where.split(/[,;/|\n]|\band\b|\bor\b/i).map((each) => each.trim()).filter((each) => each !== '' && !ANYWHERE.has(each.toLowerCase()));
  const found = words.map((word) => kinds.find(({ id, name }) => plain(id) === plain(word) || plain(name) === plain(word)));
  return { places: found.flatMap((kind) => kind?.id ?? []), unknown: words.filter((_, i) => !found[i]) };
}

/** Where something's wanted: the preset, by its id, and all the kinds of place there are, to know their names. */
export interface Where {
  place: string;
  kinds: readonly Kind[];
}
/** Whether a line suits a kind of place: `there` if it says so, and `any` if it doesn't say. One that names only places that nobody's heard of could be anywhere. */
export function suits({ where }: Pick<OwnRow, 'where'>, { place, kinds }: Where): 'there' | 'any' | null {
  if (where.trim() === '') return 'any';
  const { places } = placesIn(where, kinds);
  return places.length === 0 ? 'any' : places.includes(place) ? 'there' : null;
}
export const listSuits = ({ places }: Pick<OwnList, 'places'>, place: string) => places.length === 0 || places.includes(place);

/** Lists as a dungeon uses them, which may not be as each says. */
export const asUsed = <List extends Pick<OwnList, 'id' | 'mixed'>>(lists: readonly List[], use: Dungeon['lists']): List[] =>
  lists.map((list) => (Object.hasOwn(use, list.id) && use[list.id] !== list.mixed ? { ...list, mixed: use[list.id] } : list));

/** "01–40" as 40, for a line of a table that's rolled on with a d100. 00 is a hundred. */
export function spanOf(text: string): { from: number; to: number } | null {
  const [, from, to = from] = text.trim().match(/^(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?$/) ?? [];
  if (from === undefined) return null;
  const [first, last] = [from, to].map((each) => (/^0+$/.test(each) ? 100 : Number(each)));
  return last < first ? null : { from: first, to: last };
}
/** What's in a column of weights, or of ranges on a d100, as weights. */
export function weightIn(cell: string): string {
  const span = /[-–—]/.test(cell) ? spanOf(cell) : null;
  return (span ? String(span.to - span.from + 1) : cell).slice(0, longest('weight'));
}
