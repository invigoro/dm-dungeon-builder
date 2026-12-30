/**
 * A dungeon, as it's built. It holds its cells themselves, never a seed to make them again from,
 * so that improving a generator can't alter a dungeon that's already made.
 *
 * Nothing here is ever changed in place: every edit (edit.ts) makes a new dungeon that shares
 * whatever it didn't touch, which is what makes undoing cheap.
 */
import type { Settings } from './generate/settings';
import type { Pin } from './pins';
import { FIRST_PARTY, type Party } from './rules';
import type { StockSettings } from './stock/settings';
import { gridOf } from './topology/grid';
import type { GridKind } from './topology/topology';

/** What's in a cell. Where each stands in this list is how it's kept in memory; its name is how it's saved. */
export const GROUNDS = ['solid', 'floor', 'water', 'deep-water', 'lava', 'chasm', 'rubble', 'undergrowth', 'planks'] as const;
export type Ground = (typeof GROUNDS)[number];
export const groundCode = (ground: Ground) => GROUNDS.indexOf(ground);
export const SOLID = 0;

/** What's on an edge between two open cells. Kept and saved as grounds are. */
export const EDGES = ['none', 'wall', 'door', 'locked-door', 'barred-door', 'secret-door', 'portcullis', 'window', 'archway'] as const;
export type Edge = (typeof EDGES)[number];
export const edgeCode = (edge: Edge) => EDGES.indexOf(edge);
export const NONE = 0;
/** What can be opened and shut, whatever it takes to. */
export const DOORS: readonly Edge[] = ['door', 'locked-door', 'barred-door', 'secret-door', 'portcullis'];
const DOOR_CODES = new Set(DOORS.map(edgeCode));
export const isDoor = (code: number) => DOOR_CODES.has(code);

/** The rules a dungeon is for. */
export const RULES = ['dnd-2014', 'dnd-2024', 'other'] as const;
export type Rules = (typeof RULES)[number];

export interface Room {
  /** Unique on its level. It isn’t the room’s number, which is its place in the list. */
  id: number;
  name: string;
  /** What the game master reads to the players. */
  readAloud: string;
  /** What only the game master sees. */
  notes: string;
  /** Set while the room says only what the generator gave it, so there's nothing to lose in it. */
  made?: true;
}

export interface Level {
  id: string;
  name: string;
  kind: GridKind;
  width: number;
  height: number;
  /** How far across a cell is, for measuring: 5 and "ft". */
  scale: { length: number; unit: string };
  /** Each cell's ground, as its place in GROUNDS. */
  ground: Uint8Array;
  /** Each edge, by its number, as its place in EDGES. */
  edges: Uint8Array;
  /** The id of the room each cell's in, or 0. */
  roomAt: Uint16Array;
  /** The rooms in the order they're numbered: the first is room 1. */
  rooms: readonly Room[];
  /** What's been put on the map, in the order it was. */
  pins: readonly Pin[];
  /** 1 for each cell that rerolling leaves alone, open or solid. Anything changed by hand is. */
  locked: Uint8Array;
  /** The cell the level's entered at, or -1. */
  wayIn: number;
  /** What it was last generated as, or null if it never has been: a preset's id, and its settings. */
  recipe: { preset: string; settings: Partial<Settings> } | null;
  /** What it was last filled as, in the same way, or null if it never has been. */
  stock: { preset: string; settings: Partial<StockSettings> } | null;
}

export interface Dungeon {
  id: string;
  title: string;
  rules: Rules;
  /** Who it's for: how many characters there are, and of what level. */
  party: Party;
  /** What money's called in another game, or '' for the usual. D&D has its own. */
  money: string;
  /** Whether creatures, and loot, are made up only from the game master's own lists, rather than from those and the rules'. */
  own: Readonly<Record<'creatures' | 'loot', boolean>>;
  /** Which of the game master's lists it's made up from, by their ids, where that isn't as the list itself says. */
  lists: Readonly<Record<string, boolean>>;
  /** The edition that some of what's in it may be from still, since its rules were changed. */
  was: Rules | null;
  /** From the top down. */
  levels: readonly Level[];
}

export const SMALLEST = 5;
export const LARGEST = 100;
export const SIZES: readonly { name: string; size: number }[] = [
  { name: 'Small', size: 30 },
  { name: 'Medium', size: 50 },
  { name: 'Large', size: 70 },
  { name: 'Huge', size: 100 },
];
export const MOST_LEVELS = 30;
export const MOST_ROOMS = 500;

/** The longest each piece of writing may be. */
export const LONGEST = { title: 100, name: 100, readAloud: 4000, notes: 10_000, unit: 10, money: 20 } as const;
/** The most of the game master's lists that a dungeon says anything about. */
export const MOST_LISTS = 200;

/** A fresh id, for a dungeon or a level. */
export const newId = (): string => Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(36).padStart(2, '0')).join('').slice(0, 20);

/** Whether something could be a dungeon's or a level's id. */
export const isId = (value: unknown): value is string => typeof value === 'string' && /^[\w-]{1,64}$/.test(value);

/** A level with nothing dug out yet. */
export function newLevel(kind: GridKind, width: number, height: number, name = ''): Level {
  const grid = gridOf({ kind, width, height });
  return {
    id: newId(),
    name,
    kind,
    width,
    height,
    scale: { length: 5, unit: 'ft' },
    ground: new Uint8Array(grid.cells),
    edges: new Uint8Array(grid.edges),
    roomAt: new Uint16Array(grid.cells),
    rooms: [],
    pins: [],
    locked: new Uint8Array(grid.cells),
    wayIn: -1,
    recipe: null,
    stock: null,
  };
}

/** What a dungeon has that's seldom changed. One from before there were any gets the same. */
export const AS_USUAL = { money: '', own: { creatures: false, loot: false }, lists: {}, was: null } satisfies Partial<Dungeon>;

export function newDungeon({ title = '', kind = 'square', width = SIZES[0].size, height = width, rules = RULES[0], money = '', party = FIRST_PARTY }: { title?: string; kind?: GridKind; width?: number; height?: number; rules?: Rules; money?: string; party?: Party } = {}): Dungeon {
  return { id: newId(), title, rules, party, ...AS_USUAL, money, levels: [newLevel(kind, width, height)] };
}

export const levelOf = ({ levels }: Pick<Dungeon, 'levels'>, id: string): Level | null => levels.find((level) => level.id === id) ?? null;

/** What a level's called: its name, or "Level 2". */
export function levelName({ levels }: Pick<Dungeon, 'levels'>, id: string): string {
  const at = levels.findIndex((level) => level.id === id);
  return levels[at]?.name.trim() || `Level ${at + 1}`;
}

/** The room with an id, and its number on the map. */
export function roomOf(level: Level, id: number): { room: Room; number: number } | null {
  const at = id === 0 ? -1 : level.rooms.findIndex((room) => room.id === id);
  return at < 0 ? null : { room: level.rooms[at], number: at + 1 };
}

/** The cells in a room, in order. */
export function cellsOf(level: Level, id: number): number[] {
  const cells: number[] = [];
  if (id !== 0) level.roomAt.forEach((room, cell) => room === id && cells.push(cell));
  return cells;
}

/** Some cells, with the whole of any room they touch. */
export function withRooms(level: Level, cells: readonly number[]): number[] {
  const rooms = new Set(cells.map((cell) => level.roomAt[cell]));
  rooms.delete(0);
  const all = new Set(cells);
  if (rooms.size > 0) level.roomAt.forEach((room, cell) => rooms.has(room) && all.add(cell));
  return [...all];
}

/** Whether a room says anything worth keeping. */
export const isWritten = (room: Room) => !room.made && [room.name, room.readAloud, room.notes].some((text) => text.trim() !== '');
