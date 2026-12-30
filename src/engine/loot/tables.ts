/**
 * Loot tables of the game master's own. Each line has something to find, what it's worth, and how often it
 * comes up. A line can have dice in it, and another table's name in square brackets, to roll on that instead.
 */
import { isId } from '../dungeon';
import { longest, type Item } from '../pins';
import type { Random } from '../../kit/rng';
import { howMany, rollIn } from './dice';
import { isMoney, type Money } from './money';

/** One line. Each part's kept as it was typed. */
export interface TableRow {
  /** How often it comes up beside the others: twice as often as a 1, for a 2. */
  weight: string;
  name: string;
  worth: string;
}

export interface LootTable {
  id: string;
  name: string;
  /** Whether it's mixed into random loot, as well as being there to roll on by itself. */
  mixed: boolean;
  rows: readonly TableRow[];
}

export const BLANK_ROW: TableRow = { weight: '', name: '', worth: '' };
export const MOST_LINES = 300;
/** The table that what's kept from a pin goes into. */
export const YOUR_ITEMS = 'your-items';

const textOf = (value: unknown, most: number) => (typeof value === 'string' ? value.slice(0, most) : '');

/** A table from untrusted data, or null if it isn't one. */
export function readTable(data: unknown): LootTable | null {
  const input = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  if (!isId(input.id) || !Array.isArray(input.rows)) return null;
  return {
    id: input.id,
    name: textOf(input.name, longest('name')),
    mixed: input.mixed === true,
    rows: input.rows.slice(0, MOST_LINES).flatMap((row) => {
      const each = row && typeof row === 'object' ? (row as Record<string, unknown>) : null;
      return each ? [{ weight: textOf(each.weight, 10), name: textOf(each.name, longest('name')), worth: textOf(each.worth, longest('worth')) }] : [];
    }),
  };
}

/** A line's weight as a number. One that isn't filled in counts as 1, and so does one that makes no sense. */
export function weightOf({ weight }: TableRow): number {
  const [, number] = weight.trim().match(/^(\d{1,6}(?:\.\d+)?)\s*[×x]?$/i) ?? [];
  return number === undefined ? 1 : Number(number);
}

const isFilled = ({ name, worth }: TableRow) => name.trim() !== '' || worth.trim() !== '';
/** Whether there's anything to roll. */
export const canRoll = (table: LootTable) => table.rows.some((row) => isFilled(row) && weightOf(row) > 0);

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
export function rollOn(table: LootTable, tables: readonly LootTable[], money: Money, random: Random, depth = 0): Item[] {
  const rows = table.rows.filter(isFilled);
  let at = random() * rows.reduce((sum, row) => sum + weightOf(row), 0);
  const row = rows.find((row) => (at -= weightOf(row)) < 0);
  if (!row) return [];
  const [, times = '', name = ''] = row.name.trim().match(REFERENCE) ?? [];
  const other = tableNamed(tables, name);
  const count = howMany(rollIn(times, random));
  if (other && count !== null) {
    if (depth >= DEEPEST) return [];
    const found: Item[] = [];
    for (let i = 0; i < count && found.length < MOST_ITEMS; i++) found.push(...rollOn(other, tables, money, random, depth + 1));
    return found.slice(0, MOST_ITEMS);
  }
  const [what, worth] = [rollIn(row.name.trim(), random), rollIn(row.worth.trim(), random)];
  // "2d6 gp" by itself is some coins.
  return [worth === '' && isMoney(what, money) ? item('Coins', what) : item(what || 'Coins', worth)];
}

export const item = (name: string, worth: string): Item => ({ name: name.slice(0, longest('name')), worth: worth.slice(0, longest('worth')), locked: false });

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
  return lines.slice(0, MOST_LINES).map((line) => {
    let [weight, rest] = ['', line.replace(/^[•*·]\s+/, '')];
    const [all, from, to] = rest.match(range) ?? [];
    const [counted, times] = rest.match(/^(\d{1,4})\s*[×x]\s+/i) ?? [];
    const [alone] = (ranged && rest.match(/^\d{1,3}(?:[.:)]\s*|\s+)/)) || [];
    if (all) [weight, rest] = [String(Math.max(1, (Number(to) || 100) - Number(from) + 1)), rest.slice(all.length)];
    else if (counted) [weight, rest] = [times, rest.slice(counted.length)];
    else if (alone) [weight, rest] = ['1', rest.slice(alone.length)];
    const cells = rest.split('\t').map((cell) => cell.trim());
    const [, name, worth] = rest.match(/^(.*\S)\s*\(([^()]*)\)$/) ?? rest.match(/^(.*?\S)\s*[;,]\s*((?:[^;,]|,(?=\d{3}))*)$/) ?? [];
    const row = cells.length > 1 ? { name: cells[0], worth: cells.slice(1).filter(Boolean).join(', ') } : name && moneyIsIn(worth, money) ? { name, worth } : { name: rest, worth: '' };
    return { weight, name: row.name.slice(0, longest('name')), worth: row.worth.slice(0, longest('worth')) };
  });
}

/** Whether something reads as a price, dice and all. */
const moneyIsIn = (text: string, money: Money) => new RegExp(`\\d\\s*(${Object.keys(money.coins).join('|')})(?!\\p{L})`, 'iu').test(text);
