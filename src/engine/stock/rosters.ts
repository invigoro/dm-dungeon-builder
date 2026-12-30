/**
 * Creatures of the game master's own, and whole encounters. Each line has who's there, how many of them,
 * how dangerous they are, and how often they come up. Only a name is ever needed.
 */
import { howMany, rollIn } from '../loot/dice';
import { longest, MOST_ROWS, type Creature } from '../pins';
import type { Hardness, Mind, Monster, Party, Ruleset } from '../rules';
import { readTableOf } from '../../kit/csv';
import { plural, singular } from '../../kit/plural';
import type { Random } from '../../kit/rng';
import { measure, MOST, type Measure } from './encounters';
import { isFilled, listSuits, placesIn, readList, spanOf, suits, weightIn, weightOf, type Kind, type OwnList, type OwnRow, type Where } from './lists';
import { pick } from './pick';

export interface RosterRow extends OwnRow {
  /** How many there are: "3", or "2d4". Nothing is as many as suits the party, if there's any telling. */
  count: string;
  /** Low, moderate or high for how hard it is to meet them, or how dangerous each one is, as the rules put it. */
  danger: string;
}
export type Roster = OwnList<RosterRow>;

export const BLANK_CREATURE: RosterRow = { weight: '', count: '', name: '', danger: '', where: '', note: '' };
export const readRoster = (data: unknown): Roster | null => readList(data, BLANK_CREATURE);

const HARD_WORDS: Readonly<Record<Hardness, ReadonlySet<string>>> = {
  low: new Set(['low', 'l', 'easy', 'weak', 'minor', 'trivial']),
  moderate: new Set(['moderate', 'mod', 'm', 'medium', 'middling', 'average']),
  high: new Set(['high', 'h', 'hard', 'deadly', 'tough', 'severe', 'boss', 'extreme']),
};
/** How hard some writing says an encounter is, if it does. */
export const hardnessIn = (text: string): Hardness | null => (['low', 'moderate', 'high'] as const).find((hard) => HARD_WORDS[hard].has(text.trim().toLowerCase())) ?? null;

const COUNT = /^(\d{0,2}d\d{1,3}(?:\s*[+\-−×x*]\s*\d{1,3})?|\d{1,3}(?:\s*(?:-|–|to|or)\s*\d{1,3})?)\s*[×x]?\s+(\S.*)$/i;
/** "3 wolves" as how many, and of what. */
function counted(text: string): { count: string; name: string } {
  const [, count = '', name = text] = text.trim().match(COUNT) ?? [];
  return { count, name: name.trim() };
}
/** Everyone in a whole encounter: "3 wolves and 1 huntsman (CR 1/2)" is two lines of a pin. */
function everyone(row: RosterRow): RosterRow[] {
  const parts = row.name.split(/\s*(?:,|;|\+|&|\band\b)\s*(?=\d)/i);
  if (row.count.trim() !== '' || !COUNT.test(parts[0])) return [row];
  return parts.slice(0, MOST_ROWS).map((part) => {
    const [, name = part, danger] = part.match(/^(.*\S)\s*\((?:cr\s*)?([^()]{1,10})\)$/i) ?? [];
    return { ...row, ...counted(name), danger: danger ?? '' };
  });
}

/** An encounter from the game master's own lists. */
export interface OwnEncounter {
  creatures: Creature[];
  /** How hard it is, if the line says. */
  hard: Hardness | '';
  note: string;
  /** Who's there first, if the rules know them. */
  monster: Monster | null;
  mind: Mind;
  count: number;
  row: RosterRow;
}

export interface Wanting extends Where {
  hard: Hardness;
  /** How often each name's come up already. */
  used: ReadonlyMap<string, number>;
}

/** The lines that could come up in a place. */
const linesFor = (rosters: readonly Roster[], where: Where) => rosters.flatMap((roster) => (listSuits(roster, where.place) ? roster.rows.filter((row) => isFilled(row) && row.name.trim() !== '' && weightOf(row) > 0 && suits(row, where)) : []));

const ORDER = ['low', 'moderate', 'high', 'beyond'] as const;
/** How well an encounter that's one thing does for another. One that's far too hard hardly ever comes up, and only if there's little else. */
const near = (is: Measure['hard'] | null, wanted: Hardness) => (is === null ? 0.4 : is === 'beyond' ? 0.01 : [1, 0.05, 0.01][Math.abs(ORDER.indexOf(is) - ORDER.indexOf(wanted))]);

/** A name with a capital where another has one. */
export const asTyped = (name: string, typed: string) => (/^\p{Lu}/u.test(typed) ? name.charAt(0).toUpperCase() + name.slice(1) : name);

/** One line made into an encounter, with as many of each as it says, or as suits the party. */
function meet(row: RosterRow, wanted: Hardness, party: Party, rules: Ruleset, random: Random): OwnEncounter & { is: Measure['hard'] | null } {
  const [said, group] = [hardnessIn(row.danger), everyone(row)];
  const creatures = group.map((each) => {
    const typed = each.name.trim();
    const known = rules.monster(typed);
    const danger = hardnessIn(each.danger) ? '' : each.danger.trim().replace(/^cr\s*/i, '');
    const count = rollIn(each.count.trim(), random).replace(/\s+/g, ' ');
    // "1d6 smugglers" can turn out to be one smuggler.
    const name = count === '1' && each.count.trim() !== '1' ? (known ? asTyped(known.name, typed) : singular(typed)) : typed;
    return { count, name, danger: (danger || (known?.danger ?? '')).slice(0, longest('danger')), known };
  });
  const [first] = creatures;
  // One that doesn't say how many has as many as make it as hard as it's meant to be, if its danger can be measured.
  if (creatures.length === 1 && first.count === '' && !said && rules.xp(first.danger) !== null) {
    const fits = Array.from({ length: MOST }, (_, i) => i + 1).filter((count) => measure([{ ...first, count: String(count) }], party, rules)?.hard === wanted);
    first.count = String(pick(fits, random, (count) => 1 / (1 + Math.max(0, count - party.size))) ?? 1);
    // A name that's one of something is several of it now.
    if (first.count !== '1' && (first.known ? first.known.plural !== first.name.toLowerCase() : !/[^s]s$/i.test(first.name))) first.name = first.known ? asTyped(first.known.plural, first.name) : plural(first.name);
  }
  const bare = creatures.map(({ known: _, ...creature }) => ({ ...creature, count: creature.count.slice(0, longest('count')), name: creature.name.slice(0, longest('name')) }));
  return {
    creatures: bare,
    hard: said ?? '',
    note: row.note.trim(),
    monster: first.known,
    mind: first.known?.mind ?? 'anyone',
    count: bare.reduce((sum, { count }) => sum + (count === '' ? 1 : (howMany(count) ?? 2)), 0),
    row,
    is: said ?? measure(bare, party, rules)?.hard ?? null,
  };
}

/** How many of the lines could come up, and how likely it is that one should, beside what the rules have. */
export function chanceOf(rosters: readonly Roster[], where: Where): number {
  const lines = linesFor(rosters, where).length;
  return lines === 0 ? 0 : Math.min(0.6, 0.25 + 0.05 * lines);
}

/** An encounter from the game master's own lists that suits a place, as hard as it's wanted if there's one that is, or null if there's nothing. */
export function ownEncounter(rosters: readonly Roster[], wanting: Wanting, party: Party, rules: Ruleset, random: Random): OwnEncounter | null {
  const ready = linesFor(rosters, wanting).map((row) => ({ row, made: meet(row, wanting.hard, party, rules, random) }));
  const chosen = pick(ready, random, ({ row, made }) => weightOf(row) * near(made.is, wanting.hard) * (suits(row, wanting) === 'there' ? 2 : 1) * 0.25 ** (wanting.used.get(usedName(row)) ?? 0));
  if (!chosen) return null;
  const { is: _, ...made } = chosen.made;
  return made;
}
/** What a line's counted under, so that others come up before it does again. */
export const usedName = ({ name }: Pick<RosterRow, 'name'>) => `roster ${name.trim().toLowerCase()}`;

const HEADINGS = {
  name: ['name', 'creature', 'creatures', 'monster', 'monsters', 'encounter', 'encounters', 'who', 'who s there', 'what', 'enemy', 'enemies', 'foe', 'npc'],
  count: ['count', 'number', 'how many', 'quantity', 'qty', 'amount', 'no', 'appearing', 'number appearing', 'no appearing'],
  danger: ['danger', 'how dangerous', 'cr', 'challenge', 'challenge rating', 'difficulty', 'level', 'threat', 'hardness', 'how hard', 'rating', 'tier', 'hd', 'hit dice'],
  weight: ['weight', 'how often', 'chance', 'odds', 'frequency', 'likelihood', 'd100', 'roll', 'd20', 'd12', 'd10', 'd8', 'd6'],
  where: ['where', 'place', 'places', 'terrain', 'environment', 'environments', 'habitat', 'biome', 'location', 'preset', 'presets', 'kind of place'],
  note: ['note', 'notes', 'page', 'pages', 'source', 'reference', 'book', 'comment', 'comments', 'description', 'details'],
} as const;

const isPage = (text: string) => /^(p|pp|pg|page|pages)\.?\s*\d/i.test(text);
/** Whether some writing, by itself, says how dangerous something is. */
const isDanger = (text: string) => hardnessIn(text) !== null || /^(cr|level|lvl|lv|hd|tier|threat)\.?\s*[\d¼½⅛/.]+$/i.test(text) || /^(\d{1,2}|1\/[2348]|[¼½⅛])$/.test(text);

/** One line that's been pasted: "2d4 goblins (CR 1/4)", "Ogre, CR 2", or "Marsh wolf; low; p. 43". */
function readLine(line: string, kinds: readonly Kind[]): RosterRow {
  const row = { ...BLANK_CREATURE };
  const marked = ['\t', ';'].find((mark) => line.includes(mark));
  let parts = marked ? line.split(marked) : [line];
  if (!marked) {
    const [, before, within] = line.match(/^(.*\S)\s*\(([^()]*)\)$/) ?? [];
    const inside = within?.split(',').map((each) => each.trim()) ?? [];
    if (inside.some((each) => isDanger(each) || isPage(each))) parts = [before, ...inside];
    else {
      const pieces = line.split(/,\s+/);
      const at = pieces.findIndex((_, i) => i > 0 && pieces.slice(i).every((rest) => isDanger(rest) || isPage(rest)));
      if (at > 0) parts = [pieces.slice(0, at).join(', '), ...pieces.slice(at)];
    }
  }
  const [first, ...rest] = parts.map((each) => each.trim()).filter((each) => each !== '');
  // A column of numbers before the names says how many.
  const isCount = marked === '\t' && rest.length > 0 && howMany(first) !== null;
  const name = isCount ? rest.shift()! : (first ?? '');
  const danger = rest.findIndex(isDanger);
  if (danger >= 0) row.danger = rest.splice(danger, 1)[0];
  const isPlace = (text: string) => kinds.length > 0 && placesIn(text, kinds).places.length > 0 && placesIn(text, kinds).unknown.length === 0;
  row.where = rest.filter(isPlace).join(', ');
  row.note = rest.filter((each) => !isPlace(each)).join('; ');
  if (isCount) return { ...row, count: first, name };
  if (everyone({ ...row, name }).length === 1) return { ...row, ...counted(name) };
  // A rating after several creatures is the last one's, but a word for how hard it is goes for them all.
  return row.danger === '' || hardnessIn(row.danger) ? { ...row, name } : { ...row, name: `${name} (${row.danger})`, danger: '' };
}

/**
 * Lines from a list that's been pasted or read from a file: a table with headings, or one to a line. A
 * number or a range before each is a roll on a table only when they follow on from each other, as "2-4
 * wolves" is how many there are.
 */
export function readCreatures(text: string, kinds: readonly Kind[] = []): RosterRow[] {
  const table = readTableOf(text, HEADINGS, 'name');
  const rows: Partial<RosterRow>[] = table ? table.map((row) => ({ ...row, weight: weightIn(row.weight ?? '') })) : linesIn(text, kinds);
  return rows.map((row) => Object.fromEntries(Object.entries({ ...BLANK_CREATURE, ...row }).map(([field, value]) => [field, value.slice(0, longest(field))])) as unknown as RosterRow);
}
function linesIn(text: string, kinds: readonly Kind[]): RosterRow[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim().replace(/^[•*·▪–-]\s+/, '')).filter(Boolean);
  const rolls = lines.map((line) => {
    const [all = '', number] = line.match(/^(\d{1,3}(?:\s*[-–—]\s*\d{1,3})?)(?:[.:)]\s*|\s+)/) ?? [];
    return { all, span: number === undefined ? null : spanOf(number) };
  });
  const inOrder = rolls.length > 1 && rolls.every(({ span }, i) => span && (i === 0 || span.from === rolls[i - 1].span!.to + 1));
  return lines.map((line, i) => {
    const { all, span } = rolls[i];
    return inOrder ? { ...readLine(line.slice(all.length), kinds), weight: span!.to === span!.from ? '' : String(span!.to - span!.from + 1) } : readLine(line, kinds);
  });
}

/** What a list gives, tried by itself: any of its lines, whatever it suits. */
export function tryRoster(roster: Roster, party: Party, rules: Ruleset, random: Random): OwnEncounter | null {
  const row = pick(roster.rows.filter((row) => isFilled(row) && row.name.trim() !== ''), random, weightOf);
  return row && meet(row, pick(['low', 'moderate', 'high'] as const, random)!, party, rules, random);
}
export const canMeet = (roster: Roster) => roster.rows.some((row) => row.name.trim() !== '' && weightOf(row) > 0);
