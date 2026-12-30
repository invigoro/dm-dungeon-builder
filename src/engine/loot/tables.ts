/**
 * Loot tables of the game master's own. Each line has something to find, what it's worth, and how often it
 * comes up. A line can have dice in it, and another table's name in square brackets, to roll on that instead.
 */
import { readTableOf } from '../../kit/csv';
import type { Random } from '../../kit/rng';
import { longest, type Item } from '../pins';
import { isFilled, readList, weightIn, weightOf, type OwnList, type OwnRow } from '../stock/lists';
import { howMany, rollIn } from './dice';
import { hasMoney, isMoney, priced, type Money } from './money';

export interface TableRow extends OwnRow {
  worth: string;
}
export type LootTable = OwnList<TableRow>;

export const BLANK_ROW: TableRow = { weight: '', name: '', worth: '', where: '', note: '' };
/** The table that what's kept from a pin goes into. */
export const YOUR_ITEMS = 'your-items';
export const readTable = (data: unknown): LootTable | null => readList(data, BLANK_ROW);

/** Whether a line can come up: only in some kinds of place, perhaps. */
type Suits = (row: TableRow) => boolean;
const ANY: Suits = () => true;
/** Whether there's anything to roll. */
export const canRoll = (table: LootTable, suits = ANY) => table.rows.some((row) => isFilled(row) && weightOf(row) > 0 && suits(row));

const plain = (name: string) => name.trim().toLowerCase();
export const tableNamed = (tables: readonly LootTable[], name: string) => tables.find((table) => plain(table.name) === plain(name) && plain(name) !== '') ?? null;

/** "[Gems]", or "2d4 [Gems]" to roll on it several times. */
const REFERENCE = /^(.*?)\s*[×x]?\s*\[([^[\]]+)\]$/;
/** The tables a table names that aren't there. */
export const missingFrom = (table: LootTable, tables: readonly LootTable[]) => [
  ...new Set(table.rows.map(({ name }) => name.trim().match(REFERENCE)?.[2]).filter((name) => name !== undefined && !tableNamed(tables, name))),
] as string[];

/** The most that one roll gives, and how many tables deep it goes, as one can name itself. */
const [MOST_ITEMS, DEEPEST] = [20, 6];

/** What a roll on a table gives, which may be several things, if it sends it to another table more than once. */
export function rollOn(table: LootTable, tables: readonly LootTable[], money: Money, random: Random, suits = ANY, depth = 0): Item[] {
  const rows = table.rows.filter((row) => isFilled(row) && suits(row));
  let at = random() * rows.reduce((sum, row) => sum + weightOf(row), 0);
  const row = rows.find((row) => (at -= weightOf(row)) < 0);
  if (!row) return [];
  const [, times = '', name = ''] = row.name.trim().match(REFERENCE) ?? [];
  const other = tableNamed(tables, name);
  const count = howMany(rollIn(times, random));
  if (other && count !== null) {
    if (depth >= DEEPEST) return [];
    const found: Item[] = [];
    for (let i = 0; i < count && found.length < MOST_ITEMS; i++) found.push(...rollOn(other, tables, money, random, suits, depth + 1));
    return found.slice(0, MOST_ITEMS);
  }
  const [what, worth] = [rollIn(row.name.trim(), random), rollIn(row.worth.trim(), random)];
  const note = row.note.trim();
  // "2d6 gp" by itself is some coins.
  return [worth === '' && isMoney(what, money) ? item('Coins', what) : item(note ? `${what || 'Coins'} (${note})` : what || 'Coins', worth)];
}

export const item = (name: string, worth: string): Item => ({ name: name.slice(0, longest('name')), worth: worth.slice(0, longest('worth')), locked: false });

const HEADINGS = {
  name: ['name', 'item', 'items', 'what', 'what it is', 'loot', 'treasure', 'thing', 'object'],
  worth: ['worth', 'value', 'price', 'cost', 'gp', 'value gp', 'price gp', 'cost gp', 'worth gp', 'rarity'],
  weight: ['weight', 'how often', 'chance', 'odds', 'frequency', 'likelihood', 'd100', 'roll', 'd20', 'd12', 'd10', 'd8', 'd6'],
  where: ['where', 'place', 'places', 'terrain', 'environment', 'environments', 'habitat', 'location', 'preset', 'presets', 'kind of place'],
  note: ['note', 'notes', 'page', 'pages', 'source', 'reference', 'book', 'comment', 'comments', 'description', 'details'],
} as const;

/** Loot from a list that's been pasted or read from a file: a table with headings, or one thing to a line. */
export function readLoot(text: string, money: Money): TableRow[] {
  const table = readTableOf(text, HEADINGS, 'name');
  if (!table) return readLines(text, money);
  return table.map((row) => ({
    weight: weightIn(row.weight ?? ''),
    name: (row.name ?? '').slice(0, longest('name')),
    // A number by itself in a column of prices is in the usual coin.
    worth: (row.worth ?? '').split('; ').map((each) => (/^\d[\d,.]*$/.test(each) ? priced(each, money) : each)).join(', ').slice(0, longest('worth')),
    where: (row.where ?? '').slice(0, longest('where')),
    note: (row.note ?? '').slice(0, longest('note')),
  }));
}

/**
 * Lines from a list that's been pasted, one thing to a line. A line may start with how often it comes up
 * ("3 ×", or a range from a d100 table such as "01–40"), and end with what it's worth, after a tab, a
 * semicolon or a comma, or in brackets.
 */
export function readLines(text: string, money: Money): TableRow[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const range = /^(\d{1,3})\s*[-–—]\s*(\d{1,3})(?=[\s.:)]|\t)[.:)]?\s*/;
  // In a table with ranges, a number by itself is a roll of its own.
  const ranged = lines.some((line) => range.test(line));
  return lines.map((line) => {
    let [weight, rest] = ['', line.replace(/^[•*·]\s+/, '')];
    const [all, from, to] = rest.match(range) ?? [];
    const [counted, times] = rest.match(/^(\d{1,4})\s*[×x]\s+/i) ?? [];
    const [alone] = (ranged && rest.match(/^\d{1,3}(?:[.:)]\s*|\s+)/)) || [];
    if (all) [weight, rest] = [String(Math.max(1, (Number(to) || 100) - Number(from) + 1)), rest.slice(all.length)];
    else if (counted) [weight, rest] = [times, rest.slice(counted.length)];
    else if (alone) [weight, rest] = ['1', rest.slice(alone.length)];
    const cells = rest.split('\t').map((cell) => cell.trim());
    const [, name, worth] = rest.match(/^(.*\S)\s*\(([^()]*)\)$/) ?? rest.match(/^(.*?\S)\s*[;,]\s*((?:[^;,]|,(?=\d{3}))*)$/) ?? [];
    const row = cells.length > 1 ? { name: cells[0], worth: cells.slice(1).filter(Boolean).join(', ') } : name && hasMoney(worth, money) ? { name, worth } : { name: rest, worth: '' };
    return { ...BLANK_ROW, weight, name: row.name.slice(0, longest('name')), worth: row.worth.slice(0, longest('worth')) };
  });
}

