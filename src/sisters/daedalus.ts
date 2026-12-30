/**
 * Links to Daedalus, which makes puzzles and sends them to players. Its own code for them is
 * `src/kit/route.ts` and each kind's `design.ts`, in dm-puzzle-maker. If it changes them, this has to
 * change too, so check there first.
 */
import { pack, unpack } from '../kit/packing';
import { cutTo, fieldsOf, linkIn } from './links';

export const DAEDALUS = 'https://daedalus.invigoro.me/';

/** Its kinds of puzzle, by the ids its links use. */
export const PUZZLES: readonly { id: string; name: string }[] = [
  { id: 'discs', name: 'Turning discs' },
  { id: 'word-guess', name: 'Word guess' },
  { id: 'maze', name: 'Maze' },
  { id: 'trapped-floor', name: 'Trapped floor' },
  { id: 'pedestals', name: 'Pedestals' },
  { id: 'cipher', name: 'Cipher' },
  { id: 'braziers', name: 'Braziers' },
];

/** The kinds that are a floor of squares, and the fewest and most they can have each way. */
const FLOORS: Readonly<Record<string, readonly [least: number, most: number]>> = { maze: [4, 30], 'trapped-floor': [3, 20] };

/** The longest a title and an introduction may be there. */
const LONGEST = { title: 100, intro: 600 };

export interface Size {
  width: number;
  height: number;
}

/** Whether a kind of puzzle can be the size of a room. */
export function fitsRoom(kind: string, { width, height }: Size): boolean {
  const [least, most] = FLOORS[kind] ?? [1, 0];
  return [width, height].every((size) => size >= least && size <= most);
}

/** A link that opens a new puzzle in Daedalus's maker, with its title and introduction already in, and at a room's size if it can be. */
export async function newPuzzleLink(kind: string, { title, intro, room }: { title: string; intro: string; room?: Size | null }): Promise<string> {
  // Anything left out gets what a new puzzle there has.
  const size = room && fitsRoom(kind, room) ? { width: room.width, height: room.height } : {};
  return `${DAEDALUS}#m=${await pack({ v: 1, kind, data: { v: 1, words: { title: cutTo(title, LONGEST.title), intro: cutTo(intro, LONGEST.intro) }, ...size } })}`;
}

export interface PuzzleLink {
  /** Whose it is: the maker's, which holds the answer, or the players'. */
  side: 'maker' | 'player';
  link: string;
  /** The kind of puzzle, and its title, or '' where the link doesn't say. */
  kind: string;
  title: string;
}

/** What a link from Daedalus opens, or null if some text hasn't got one. One it shortened doesn't say, but is always the players'. */
export async function readPuzzleLink(text: string): Promise<PuzzleLink | null> {
  const link = linkIn(text, DAEDALUS);
  if (!link) {
    const short = linkIn(text, 'https://is.gd/');
    return short && /^https:\/\/is\.gd\/[\w-]+$/.test(short) ? { side: 'player', link: short, kind: '', title: '' } : null;
  }
  const [, side, packed] = link.match(/#([mp])=([\w-]+)$/) ?? [];
  if (!packed) return null;
  const { v, kind, data } = fieldsOf(await unpack(packed)) ?? {};
  const words = fieldsOf(fieldsOf(data)?.words);
  if (v !== 1 || typeof kind !== 'string' || !/^[a-z-]{1,40}$/.test(kind)) return null;
  return { side: side === 'm' ? 'maker' : 'player', link, kind, title: typeof words?.title === 'string' ? words.title.trim().slice(0, LONGEST.title) : '' };
}
