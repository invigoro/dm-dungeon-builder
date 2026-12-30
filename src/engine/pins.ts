/**
 * Pins: what a game master puts on the map. Each is in a cell, one to a cell, with something to say:
 * a trap, a chest, someone to talk to.
 *
 * A pin can be anywhere, even in solid rock, so that filling in the floor under one never loses what
 * was written about it. The dungeon check says when one's been left like that.
 */
import { LONGEST, type Level } from './dungeon';

/** Every kind of pin, in the order they're offered. Saved by name, so never renamed. */
export const PIN_KINDS = ['encounter', 'trap', 'challenge', 'puzzle', 'inscription', 'loot', 'character', 'feature', 'way', 'note'] as const;
export type PinKind = (typeof PIN_KINDS)[number];

export const KIND_NAMES: Record<PinKind, string> = {
  encounter: 'Encounter',
  trap: 'Trap',
  challenge: 'Challenge',
  puzzle: 'Puzzle',
  inscription: 'Inscription',
  loot: 'Loot',
  character: 'Character',
  feature: 'Feature',
  way: 'Stairs',
  note: 'Note',
};

export interface Creature {
  /** How many: "3", or "2d4". */
  count: string;
  name: string;
  /** How dangerous it is, as the rules put it: a challenge rating, in D&D. */
  danger: string;
}
/** A way past a challenge, and how hard it is: a DC, or whatever the game uses. */
export interface WayPast {
  how: string;
  dc: string;
}
export interface Item {
  name: string;
  /** What it would sell for. A magic item says how rare it is too, which is how it's told from the rest. */
  worth: string;
  /** Whether it stays when the rest is rolled again. */
  locked: boolean;
}

/** How hard an encounter is. */
export const HARDNESS = ['low', 'moderate', 'high'] as const;

/** What can join one level to another. Saved by name, as kinds of pin are. */
export const WAYS = ['stairs', 'ladder', 'shaft', 'trapdoor', 'portal'] as const;
export type WayKind = (typeof WAYS)[number];
export const WAY_NAMES: Record<WayKind, string> = { stairs: 'Stairs', ladder: 'Ladder', shaft: 'Shaft', trapdoor: 'Trapdoor', portal: 'Portal' };

/** What each kind of pin has besides what they all do, with nothing in it yet. */
export const BLANK = {
  encounter: { creatures: [] as readonly Creature[], hard: '', doing: '' },
  trap: { noticed: '', setOff: '', does: '', disarmed: '' },
  challenge: { stands: '', ways: [] as readonly WayPast[] },
  /** `puzzle` is which kind of Daedalus's. The links are to its maker's page, answer and all, and its players'. */
  puzzle: { puzzle: '', maker: '', player: '' },
  /** `carved` is a link to it in Stele, once it's been worked on there. */
  inscription: { words: '', material: '', lettering: '', carved: '' },
  /** `from` is the loot table it's rolled on, by its id, or '' for random loot. */
  loot: { items: [] as readonly Item[], kept: '', from: '' },
  character: {},
  feature: {},
  /**
   * `leadsTo` is for a way that goes somewhere there's no map of. One that joins two levels has a pin at
   * each end, and `join` is an id that only the two of them have.
   */
  way: { how: 'stairs' as WayKind, leadsTo: '', join: '' },
  note: {},
};
export type Details = typeof BLANK;

/** The lists some kinds have, and a line of each with nothing in it yet. */
export const ROWS = {
  creatures: { count: '', name: '', danger: '' } satisfies Creature,
  ways: { how: '', dc: '' } satisfies WayPast,
  items: { name: '', worth: '', locked: false as boolean } satisfies Item,
};

export interface Pin {
  /** Unique on its level. */
  id: number;
  kind: PinKind;
  cell: number;
  /** Its picture, by its name in the picker, or '' for its kind's own. */
  icon: string;
  title: string;
  /** What the game master reads to the players. */
  readAloud: string;
  /** What only the game master sees. */
  notes: string;
  /** What its kind has besides. What it said as another kind is kept too, in case it's changed back. */
  more: { readonly [K in PinKind]?: Details[K] };
  /** The doors it opens, by their edges: with a key, a lever, or an answer. */
  opens: readonly number[];
  /** Set while it says only what filling the level gave it, so there's nothing to lose in it. Filling it again replaces it. */
  made?: true;
  /** Set on one like that if it's to be kept all the same. The game master's own are always kept. */
  locked?: true;
}

export const MOST_PINS = 1000;
/** The most lines in a pin's list, and the most doors it opens. */
export const MOST_ROWS = 50;
export const MOST_DOORS = 20;

/** The longest each thing written in a pin may be. Any not named here may be as long as a room's name. */
const LIMITS: Readonly<Record<string, number>> = {
  readAloud: LONGEST.readAloud,
  notes: LONGEST.notes,
  count: 20,
  dc: 30,
  danger: 10,
  worth: 60,
  weight: 10,
  where: 200,
  note: 300,
  how: 300,
  doing: 2000,
  noticed: 2000,
  setOff: 2000,
  does: 2000,
  disarmed: 2000,
  stands: 2000,
  kept: 2000,
  // As long as Stele takes.
  words: 4000,
  // Damage painted on by hand makes for a long link.
  maker: 60_000,
  player: 60_000,
  carved: 60_000,
};
export const longest = (field: string) => LIMITS[field] ?? LONGEST.name;

/** The fields that hold links, which are followed, so are only ever kept if they're to the web. */
export const LINKS: ReadonlySet<string> = new Set(['maker', 'player', 'carved']);
/** The fields that aren't writing: a link, or what's been chosen from a list. A pin with only these is still blank. */
const UNWRITTEN: ReadonlySet<string> = new Set([...LINKS, 'how', 'join', 'from', 'hard']);
export const isWebLink = (text: string) => /^https:\/\/[^\s"'<>\\]+$/.test(text);

export const pinOf = (level: Pick<Level, 'pins'>, id: number): Pin | null => level.pins.find((pin) => pin.id === id) ?? null;
export const pinAt = (level: Pick<Level, 'pins'>, cell: number): Pin | null => level.pins.find((pin) => pin.cell === cell) ?? null;
/** The pins in a room, or, for 0, those that aren't in any. */
export const pinsIn = (level: Level, room: number): Pin[] => level.pins.filter((pin) => level.roomAt[pin.cell] === room);

/** What a pin has as one of the kinds. */
export const detailsOf = <K extends PinKind>(pin: Pin, kind: K): Details[K] => (pin.more[kind] as Details[K] | undefined) ?? BLANK[kind];

/** The id a way shares with its other end, or ''. A pin that's some other kind now isn't an end of anything. */
export const joinOf = (pin: Pin): string => (pin.kind === 'way' ? detailsOf(pin, 'way').join : '');

/** Where a way that's joined goes. */
export interface Lead {
  /** The level its other end's on, and that end's pin. */
  level: string;
  pin: number;
  /** Which way that is, or '' if it's neither. */
  turn: 'up' | 'down' | '';
  /** The same in words: "down to the cellars". */
  says: string;
}
/** Where each of a level's joined ways goes, by its pin. `leadsFrom` (levels.ts) finds them. */
export type Leads = ReadonlyMap<number, Lead>;
export const NO_LEADS: Leads = new Map();

const wordsIn = (row: object) => Object.values(row).filter((value) => typeof value === 'string');
const isEmpty = (row: object) => wordsIn(row).every((text) => text.trim() === '');
const lines = <Row extends object>(rows: readonly Row[], say: (row: Row) => string) =>
  rows
    .filter((row) => !isEmpty(row))
    .map(say)
    .join(', ');

/** What a pin's called: its title, or else what's in it or where it goes, or else only its kind. */
export function pinTitle(pin: Pin, leads: Leads = NO_LEADS): string {
  const cut = (text: string) => (text.length > 60 ? `${text.slice(0, 59).trimEnd()}…` : text);
  const inIt = () => {
    switch (pin.kind) {
      case 'encounter':
        return lines(detailsOf(pin, 'encounter').creatures, ({ count, name }) => `${count} ${name}`.trim());
      case 'loot':
        return lines(detailsOf(pin, 'loot').items, ({ name, worth }) => name.trim() || worth.trim());
      case 'inscription': {
        const words = detailsOf(pin, 'inscription').words.trim().replace(/\s+/g, ' ');
        return words && `“${words}”`;
      }
      case 'way': {
        const { how, leadsTo } = detailsOf(pin, 'way');
        const to = leads.get(pin.id)?.says ?? (leadsTo.trim() && `to ${leadsTo.trim()}`);
        return to && `${WAY_NAMES[how]} ${to}`;
      }
      default:
        return '';
    }
  };
  return pin.title.trim() || cut(inIt()) || `Unnamed ${(pin.kind === 'way' ? WAY_NAMES[detailsOf(pin, 'way').how] : KIND_NAMES[pin.kind]).toLowerCase()}`;
}

/** Everything written in a pin, as it is now, its links and what it said as another kind left out. */
export function writtenIn(pin: Pin): string[] {
  const more = Object.entries(detailsOf(pin, pin.kind)).flatMap(([field, value]: [string, string | readonly object[]]) =>
    UNWRITTEN.has(field) ? [] : typeof value === 'string' ? [value] : value.flatMap(wordsIn),
  );
  return [pin.title, pin.readAloud, pin.notes, ...more].filter((text) => text.trim() !== '');
}

/** Whether a pin says nothing yet, and leads nowhere. */
export const isBlank = (pin: Pin): boolean =>
  writtenIn(pin).length === 0 && joinOf(pin) === '' && !Object.entries(detailsOf(pin, pin.kind)).some(([field, value]) => LINKS.has(field) && value !== '');
