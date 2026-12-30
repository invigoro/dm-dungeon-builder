/** Finding rooms and pins by what's written in them, or by what kind they are. */
import type { Level } from './dungeon';
import { KIND_NAMES, NO_LEADS, pinTitle, writtenIn, type Leads, type PinKind } from './pins';

export interface Filter {
  text: string;
  /** Only pins of these kinds; every kind, when there are none. */
  kinds: readonly PinKind[];
}

export const NO_FILTER: Filter = { text: '', kinds: [] };

/** The ids of what a filter finds. */
export interface Found {
  rooms: ReadonlySet<number>;
  pins: ReadonlySet<number>;
}

/** Capitals and accents don't count, nor does how an apostrophe's typed. */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‘’]/g, "'")
    .toLowerCase();

/**
 * What a filter finds, or null if it isn't looking for anything. Every word has to be there somewhere.
 * A room is found by its own words or its number, and brings its pins with it; a pin brings its room.
 * `leads` lets stairs be found by where they go.
 */
export function find(level: Level, { text, kinds }: Filter, leads: Leads = NO_LEADS): Found | null {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (words.length === 0 && kinds.length === 0) return null;
  const has = (texts: readonly string[]) => {
    const all = plain(texts.join('\n'));
    return words.every((word) => all.includes(word));
  };
  const byWords = new Set(words.length === 0 ? [] : level.rooms.filter((room, i) => words.join('') === String(i + 1) || has([room.name, room.readAloud, room.notes])).map(({ id }) => id));
  const pins = level.pins.filter((pin) => {
    if (kinds.length > 0 && !kinds.includes(pin.kind)) return false;
    return byWords.has(level.roomAt[pin.cell]) || has([KIND_NAMES[pin.kind], pinTitle(pin, leads), ...writtenIn(pin)]);
  });
  const rooms = new Set(pins.map((pin) => level.roomAt[pin.cell]));
  // Looking for traps, a room that only mentions one in its notes isn't what's wanted.
  if (kinds.length === 0) for (const room of byWords) rooms.add(room);
  rooms.delete(0);
  return { rooms, pins: new Set(pins.map(({ id }) => id)) };
}
