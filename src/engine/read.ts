/**
 * A dungeon as plain data, to save or to put in a file, and read back again. What's read is never
 * trusted: a file can come from anywhere. Every field is checked, and a dungeon whose map doesn't
 * add up gives null, rather than one with something quietly missing.
 */
import { EDGES, GROUNDS, isId, LARGEST, LONGEST, MOST_LEVELS, MOST_LISTS, MOST_ROOMS, NONE, RULES, SMALLEST, SOLID, type Dungeon, type Level, type Room } from './dungeon';
import { readSettings } from './generate/settings';
import { BLANK, HARDNESS, isWebLink, LINKS, longest, MOST_DOORS, MOST_PINS, MOST_ROWS, PIN_KINDS, ROWS, WAYS, type Pin, type PinKind } from './pins';
import { FIRST_PARTY, HIGHEST_LEVEL, LARGEST_PARTY, type Party } from './rules';
import { readStockSettings } from './stock/settings';
import { gridOf } from './topology/grid';
import { GRID_KINDS, type GridKind } from './topology/topology';
import { isIconName } from '../kit/iconNames';

/** Bumped only if the data changes so that older versions can't be read as they are. */
const VERSION = 1;

/**
 * A list of values as text, in runs: "340 2*12 0*88" is 340 once, 2 twelve times, then 0
 * eighty-eight times. Most of a map is long runs of the same thing, so this is short.
 */
export function packRuns(values: ArrayLike<number>): string {
  const runs: string[] = [];
  for (let at = 0; at < values.length; ) {
    let end = at + 1;
    while (end < values.length && values[end] === values[at]) end++;
    runs.push(end - at === 1 ? `${values[at]}` : `${values[at]}*${end - at}`);
    at = end;
  }
  return runs.join(' ');
}

/** What `packRuns` packed, if it holds exactly so many values, each below a limit; or null. */
export function unpackRuns(text: unknown, count: number, below: number): number[] | null {
  if (typeof text !== 'string') return null;
  const values: number[] = [];
  for (const run of text.split(' ')) {
    const [, value, times] = run.match(/^(\d{1,5})(?:\*(\d{1,6}))?$/) ?? [];
    if (value === undefined || Number(value) >= below) return null;
    const length = times === undefined ? 1 : Number(times);
    if (length === 0 || values.length + length > count) return null;
    for (let i = 0; i < length; i++) values.push(Number(value));
  }
  return values.length === count ? values : null;
}

/** A dungeon as plain data. Grounds and edges are saved with their names, so the lists of them can change. */
export function writeDungeon(dungeon: Dungeon): unknown {
  return {
    v: VERSION,
    id: dungeon.id,
    title: dungeon.title,
    rules: dungeon.rules,
    party: dungeon.party,
    money: dungeon.money,
    own: dungeon.own,
    lists: dungeon.lists,
    was: dungeon.was,
    levels: dungeon.levels.map(({ id, name, kind, width, height, scale, ground, edges, roomAt, rooms, pins, locked, wayIn, recipe, stock }) => ({
      id,
      name,
      kind,
      width,
      height,
      scale,
      grounds: GROUNDS,
      ground: packRuns(ground),
      onEdges: EDGES,
      edges: packRuns(edges),
      roomAt: packRuns(roomAt),
      rooms,
      pins,
      locked: packRuns(locked),
      wayIn,
      recipe,
      stock,
    })),
  };
}

type Fields = Record<string, unknown>;
const fieldsOf = (data: unknown): Fields | null => (data && typeof data === 'object' && !Array.isArray(data) ? (data as Fields) : null);

const text = (value: unknown, longest: number) => (typeof value === 'string' ? value.slice(0, longest) : '');

/**
 * Values packed with a list of what each number meant, as the numbers they are here. A name this
 * version doesn't know becomes `unknown`.
 */
function named(packed: unknown, names: unknown, count: number, here: readonly string[], unknown: number): Uint8Array | null {
  if (!Array.isArray(names) || names.length === 0 || names.length > 255) return null;
  const values = unpackRuns(packed, count, names.length);
  if (!values) return null;
  const codes = names.map((name) => {
    const code = here.indexOf(name as string);
    return code < 0 ? unknown : code;
  });
  return Uint8Array.from(values, (value) => codes[value]);
}

function readRooms(data: unknown): Room[] {
  const seen = new Set<number>();
  const rooms: Room[] = [];
  for (const each of Array.isArray(data) ? data.slice(0, MOST_ROOMS) : []) {
    const input = fieldsOf(each);
    const id = input?.id;
    if (!input || !Number.isInteger(id) || (id as number) < 1 || (id as number) > 0xffff || seen.has(id as number)) continue;
    seen.add(id as number);
    rooms.push({
      id: id as number,
      name: text(input.name, LONGEST.name),
      readAloud: text(input.readAloud, LONGEST.readAloud),
      notes: text(input.notes, LONGEST.notes),
      ...(input.made === true && { made: true as const }),
    });
  }
  return rooms;
}

/** What a pin has as one of its kinds: whatever that kind has when it's blank, each thing checked. */
function readDetails(data: unknown, kind: PinKind): unknown {
  const input = fieldsOf(data);
  if (!input) return undefined;
  return Object.fromEntries(
    Object.keys(BLANK[kind]).map((field) => {
      const value = input[field];
      if (field in ROWS) {
        const blank = ROWS[field as keyof typeof ROWS];
        const rows = (Array.isArray(value) ? value.slice(0, MOST_ROWS) : []).map(fieldsOf).filter((row) => row !== null);
        return [field, rows.map((row) => Object.fromEntries(Object.entries(blank).map(([name, empty]) => [name, typeof empty === 'boolean' ? row[name] === true : text(row[name], longest(name))])))];
      }
      // Half a link is no use, and one that isn't to the web could do anything.
      if (LINKS.has(field)) return [field, typeof value === 'string' && value.length <= longest(field) && isWebLink(value) ? value : ''];
      if (field === 'how') return [field, WAYS.find((way) => way === value) ?? 'stairs'];
      if (field === 'join' || field === 'from') return [field, isId(value) ? value : ''];
      if (field === 'hard') return [field, HARDNESS.some((hard) => hard === value) ? value : ''];
      return [field, text(value, longest(field))];
    }),
  );
}

/** The pins that can be put on a level of so many cells and edges, one to a cell. */
function readPins(data: unknown, cells: number, edges: number): Pin[] {
  const [ids, taken] = [new Set<unknown>(), new Set<unknown>()];
  const pins: Pin[] = [];
  const isIn = (value: unknown, from: number, below: number): value is number => Number.isInteger(value) && (value as number) >= from && (value as number) < below;
  for (const each of Array.isArray(data) ? data.slice(0, MOST_PINS) : []) {
    const input = fieldsOf(each);
    if (!input || !isIn(input.id, 1, 0x10000) || !isIn(input.cell, 0, cells) || ids.has(input.id) || taken.has(input.cell)) continue;
    ids.add(input.id);
    taken.add(input.cell);
    const more = fieldsOf(input.more) ?? {};
    pins.push({
      id: input.id,
      // A kind from a newer version of the site becomes a note, and keeps its words.
      kind: PIN_KINDS.find((kind) => kind === input.kind) ?? 'note',
      cell: input.cell,
      icon: isIconName(input.icon) ? input.icon : '',
      title: text(input.title, longest('title')),
      readAloud: text(input.readAloud, longest('readAloud')),
      notes: text(input.notes, longest('notes')),
      more: Object.fromEntries(PIN_KINDS.flatMap((kind) => (more[kind] === undefined ? [] : [[kind, readDetails(more[kind], kind) ?? BLANK[kind]]]))),
      opens: [...new Set(Array.isArray(input.opens) ? input.opens.filter((edge) => isIn(edge, 0, edges)) : [])].slice(0, MOST_DOORS),
      ...(input.made === true && { made: true as const, ...(input.locked === true && { locked: true as const }) }),
    });
  }
  return pins;
}

function readLevel(data: unknown): Level | null {
  const input = fieldsOf(data);
  if (!input || !isId(input.id) || !GRID_KINDS.includes(input.kind as GridKind)) return null;
  const { width, height } = input as { width: number; height: number };
  if (![width, height].every((size) => Number.isInteger(size) && size >= SMALLEST && size <= LARGEST)) return null;
  const kind = input.kind as GridKind;
  const grid = gridOf({ kind, width, height });
  const ground = named(input.ground, input.grounds, grid.cells, GROUNDS, GROUNDS.indexOf('floor'));
  const edges = named(input.edges, input.onEdges, grid.edges, EDGES, EDGES.indexOf('wall'));
  const roomAt = unpackRuns(input.roomAt, grid.cells, 0x10000);
  // A level saved before anything could be generated was all drawn by hand, so it's all kept.
  const locked = input.locked === undefined ? ground?.map((ground) => Number(ground !== SOLID)) : unpackRuns(input.locked, grid.cells, 2);
  if (!ground || !edges || !roomAt || !locked) return null;

  const rooms = readRooms(input.rooms);
  const ids = new Set(rooms.map((room) => room.id));
  const scale = fieldsOf(input.scale);
  const length = scale?.length;
  const wayIn = Number.isInteger(input.wayIn) ? (input.wayIn as number) : -1;
  const [recipe, stock] = [fieldsOf(input.recipe), fieldsOf(input.stock)];
  return {
    id: input.id,
    name: text(input.name, LONGEST.name),
    kind,
    width,
    height,
    scale: {
      length: typeof length === 'number' && length > 0 && length <= 10_000 ? length : 5,
      unit: text(scale?.unit, LONGEST.unit) || 'ft',
    },
    ground,
    // Something on an edge, or a room, only where both could be drawn.
    edges: edges.map((edge, at) => {
      if (edge === NONE) return NONE;
      const { cell, other } = grid.edgeAt(at);
      return other >= 0 && ground[cell] !== SOLID && ground[other] !== SOLID ? edge : NONE;
    }),
    roomAt: Uint16Array.from(roomAt, (room, cell) => (ground[cell] !== SOLID && ids.has(room) ? room : 0)),
    rooms,
    pins: readPins(input.pins, grid.cells, grid.edges),
    locked: Uint8Array.from(locked),
    wayIn: wayIn >= 0 && wayIn < grid.cells && ground[wayIn] !== SOLID ? wayIn : -1,
    recipe: recipe && isId(recipe.preset) ? { preset: recipe.preset, settings: readSettings(recipe.settings) } : null,
    stock: stock && isId(stock.preset) ? { preset: stock.preset, settings: readStockSettings(stock.settings) } : null,
  };
}

/** A party from untrusted data. A dungeon from before there were any gets the usual one. */
export function readParty(data: unknown): Party {
  const input = fieldsOf(data);
  const within = (value: unknown, most: number, usual: number) => (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= most ? (value as number) : usual);
  return { size: within(input?.size, LARGEST_PARTY, FIRST_PARTY.size), level: within(input?.level, HIGHEST_LEVEL, FIRST_PARTY.level) };
}

/** Which rules, and what their money's called, from untrusted data: the first, if it's none that there are. */
export function readGame(data: unknown): Pick<Dungeon, 'rules' | 'money'> {
  const input = fieldsOf(data);
  return { rules: RULES.find((rules) => rules === input?.rules) ?? RULES[0], money: text(input?.money, LONGEST.money) };
}

/** Which of the game master's lists a dungeon uses, and whether it uses nothing else. */
function readUsing(input: Fields): Pick<Dungeon, 'own' | 'lists'> {
  const own = fieldsOf(input.own) ?? {};
  const lists = Object.entries(fieldsOf(input.lists) ?? {}).filter((each): each is [string, boolean] => isId(each[0]) && typeof each[1] === 'boolean');
  return { own: { creatures: own.creatures === true, loot: own.loot === true }, lists: Object.fromEntries(lists.slice(0, MOST_LISTS)) };
}

/** A dungeon from untrusted data, or null if it doesn't hold a whole one. */
export function readDungeon(data: unknown): Dungeon | null {
  const input = fieldsOf(data);
  if (!input || input.v !== VERSION || !isId(input.id)) return null;
  if (!Array.isArray(input.levels) || input.levels.length === 0 || input.levels.length > MOST_LEVELS) return null;
  const levels = input.levels.map(readLevel);
  if (levels.some((level) => level === null)) return null;
  const ids = new Set(levels.map((level) => level!.id));
  if (ids.size !== levels.length) return null;
  // A way has two ends, however many say they're one.
  const ends = new Map<string, number>();
  const joined = (levels as Level[]).map((level) => ({
    ...level,
    pins: level.pins.map((pin) => {
      const { way } = pin.more;
      if (!way || way.join === '') return pin;
      ends.set(way.join, (ends.get(way.join) ?? 0) + 1);
      return ends.get(way.join)! > 2 ? { ...pin, more: { ...pin.more, way: { ...way, join: '' } } } : pin;
    }),
  }));
  return {
    id: input.id,
    title: text(input.title, LONGEST.title),
    ...readGame(input),
    party: readParty(input.party),
    ...readUsing(input),
    was: RULES.find((rules) => rules === input.was && rules !== 'other' && rules !== input.rules) ?? null,
    levels: joined,
  };
}
