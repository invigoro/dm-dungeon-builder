/**
 * Filling a level: who and what's in each room. Every pin it puts down is marked as `made`, and filling
 * the level again replaces those and no others. One that the game master changes is theirs from then on,
 * and one they lock is kept as it is.
 */
import { AS_USUAL, DOORS, edgeCode, groundCode, GROUNDS, SOLID, type Dungeon, type Ground, type Level, type Room } from '../dungeon';
import { newPinId } from '../edit';
import { findLoot, insteadOf, type Looting } from '../loot/loot';
import type { LootTable } from '../loot/tables';
import { isWalkable, stepsFrom } from '../paths';
import { BLANK, detailsOf, HARDNESS, longest, MOST_PINS, MOST_ROWS, pinOf, type Details, type Item, type Pin, type PinKind } from '../pins';
import { roomPlaces } from '../rooms';
import type { Band, Doing, Hardness, Monster, Party, Peril, Ruleset } from '../rules';
import { gridOf } from '../topology/grid';
import { mulberry32, shuffled, type Random } from '../../kit/rng';
import type { Contents } from './contents';
import { encounter } from './encounters';
import type { Kind } from './lists';
import { about, pick } from './pick';
import { chanceOf, ownEncounter, usedName, type Roster } from './rosters';
import { stockSettings, type StockSettings } from './settings';

/** The kinds of pin that can be made up. The rest are for the game master: a puzzle's made in Daedalus, and stairs lead somewhere. */
export const MADE_UP = ['encounter', 'trap', 'challenge', 'loot', 'character', 'feature', 'inscription'] as const satisfies readonly PinKind[];
export type MadeUp = (typeof MADE_UP)[number];
export const canMakeUp = (kind: PinKind): kind is MadeUp => (MADE_UP as readonly PinKind[]).includes(kind);

/** What to fill a level with. */
export interface Stocking {
  /** The preset's id, and what there is in that kind of place. */
  preset: string;
  contents: Contents;
  rules: Ruleset;
  party: Party;
  /** The game master's loot tables and lists of creatures, as this dungeon uses them. */
  tables: readonly LootTable[];
  rosters?: readonly Roster[];
  /** Whether creatures and loot come only from those. In a game with none of its own, they always do. */
  own?: Dungeon['own'];
  /** Every kind of place there is, for what the lists say about where things are. */
  kinds?: readonly Kind[];
  /** Changes to the usual settings. */
  settings: Partial<StockSettings>;
  seed: number;
  /** What pins on other levels are called, so that few things come up twice. */
  used?: readonly string[];
}

/** Whether filling the level again would replace a pin. */
export const isLoose = (pin: Pin) => pin.made === true && !pin.locked;
/** Whether a pin fills its room, so that nothing more goes in with it. */
const fillsRoom = ({ kind }: Pin) => kind !== 'way' && kind !== 'note';

/** Where something's to go. */
interface Spot {
  cell: number;
  /** The room's name, or '' in a passage. */
  room: string;
  /** How many cells of each ground there are. */
  grounds: readonly number[];
  /** Whether it's the last room, which has the best of everything. */
  last: boolean;
}

/** Everything that's the same for each pin as a level's filled. */
interface Filling extends Omit<Required<Stocking>, 'seed' | 'settings' | 'used'> {
  random: Random;
  settings: StockSettings;
  /** How often everything's come up so far, by its title. */
  used: Map<string, number>;
  /** The creatures on the level so far, with how many places they're in, and the bands they came as. */
  living: Map<Monster, number>;
  bands: Map<Band, number>;
}

function begin(level: Pick<Level, 'pins'>, { seed, settings, used = [], contents, rosters = [], own = AS_USUAL.own, kinds = [], ...rest }: Stocking): Filling {
  const filling: Filling = { ...rest, contents, rosters, own, kinds, random: mulberry32(seed), settings: stockSettings(contents.settings ?? {}, settings), used: new Map(), living: new Map(), bands: new Map() };
  for (const title of used) use(filling, title);
  for (const pin of level.pins) {
    if (pin.title.trim() !== '') use(filling, pin.title);
    if (pin.kind === 'encounter') live(filling, detailsOf(pin, 'encounter').creatures);
    if (pin.kind === 'loot') for (const { name } of detailsOf(pin, 'loot').items) use(filling, name);
  }
  return filling;
}

const use = ({ used }: Filling, title: string) => used.set(title, (used.get(title) ?? 0) + 1);
function live({ living, rules }: Filling, creatures: Details['encounter']['creatures']) {
  for (const { name } of creatures) {
    const monster = rules.monster(name);
    if (monster) living.set(monster, (living.get(monster) ?? 0) + 1);
  }
}

const hasGround = ({ grounds }: Spot, ground: Ground) => grounds[groundCode(ground)] + (ground === 'water' ? grounds[groundCode('deep-water')] : 0) >= 2;

/** One of some ideas that suits a spot, and that hasn't come up already if it can be helped. */
function suited<T extends { title: string; rooms?: string; ground?: Ground; weight?: number }>(filling: Filling, ideas: readonly T[], spot: Spot, fits: (idea: T) => boolean = () => true): T | null {
  const room = spot.room.toLowerCase();
  const found = pick(ideas, filling.random, (idea) => {
    if (!fits(idea) || (idea.ground && !hasGround(spot, idea.ground))) return 0;
    if (idea.rooms && !idea.rooms.split('|').some((word) => room.includes(word))) return 0;
    return (idea.weight ?? 1) * (idea.rooms ? 9 : 1) * (idea.ground ? 5 : 1) * 0.02 ** (filling.used.get(idea.title) ?? 0);
  });
  if (found) use(filling, found.title);
  return found;
}

/** Writing with its words in braces filled in. */
const filled = ({ rules, party, random }: Filling, text: string, peril: Peril): string => text.replace(/\{([^{}]+)\}/g, (_, word: string) => rules.word(word, peril, party, random) ?? word);

/** How likely each of three things is, from a setting: the first at its least, the last at its most. */
const leaning = (random: Random, setting: number, [gentle, usual, harsh]: readonly (readonly [number, number, number])[]): 0 | 1 | 2 => {
  const [from, to, by] = setting < 50 ? [gentle, usual, setting / 50] : [usual, harsh, (setting - 50) / 50];
  return pick([0, 1, 2] as const, random, (each) => from[each] + (to[each] - from[each]) * by) ?? 1;
};

type Written = Pick<Pin, 'icon' | 'title' | 'readAloud' | 'notes'> & { details: Partial<Details[MadeUp]> };
const BARE = { icon: '', title: '', readAloud: '', notes: '' };

const looting = ({ contents, rules, party, tables, own, preset, kinds, used, settings: { treasure } }: Filling): Looting => ({ contents, rules, party, tables, only: own.loot || rules.bare, place: preset, kinds, treasure, used });

/** What a new pin of a kind says, or null when there's nothing that suits. */
function makeUp(filling: Filling, kind: MadeUp, spot: Spot, hard?: Hardness, from: LootTable | null = null): Written | null {
  const { contents, random, settings, party, rules, preset, living, bands, own, kinds, used } = filling;
  const peril = (['mild', 'dangerous', 'deadly'] as const)[leaning(random, settings.danger, [[90, 10, 0], [45, 45, 10], [10, 50, 40]])];
  const say = (text: string | undefined) => filled(filling, text ?? '', peril);
  switch (kind) {
    case 'encounter': {
      const wanted = hard ?? (['low', 'moderate', 'high'] as const)[leaning(random, settings.danger, [[85, 15, 0], [45, 42, 13], [10, 45, 45]])];
      const doingOf = ({ any, one = [], several = [] }: Doing, count: number) => suited(filling, [...any, ...(count > 1 ? several : one)].map((title) => ({ title })), spot)?.title ?? '';
      const [rosters, where, only] = [filling.rosters.filter(({ mixed }) => mixed), { place: preset, kinds }, own.creatures || rules.bare];
      const chance = only ? 1 : chanceOf(rosters, where);
      const mine = chance > 0 && random() < chance ? ownEncounter(rosters, { ...where, hard: wanted, used }, party, rules, random) : null;
      if (mine) {
        live(filling, mine.creatures);
        use(filling, usedName(mine.row));
        return { ...BARE, notes: mine.note, details: { creatures: mine.creatures, hard: mine.hard, doing: doingOf(mine.monster?.doing ?? contents.doing[mine.mind], mine.count) } };
      }
      // With nothing to choose from, there's still somewhere for the game master to put someone.
      if (only) return { ...BARE, details: { creatures: [], hard: wanted, doing: '' } };
      const made = encounter({ hard: wanted, place: preset, has: (ground) => hasGround(spot, ground), living, bands }, party, rules, random);
      if (!made) return null;
      const { creatures, band, count } = made;
      live(filling, creatures);
      bands.set(band, (bands.get(band) ?? 0) + 1);
      return { ...BARE, icon: band.icon, details: { creatures, hard: '', doing: doingOf(made.doing ?? contents.doing[made.mind], count) } };
    }
    case 'trap': {
      const found = suited(filling, contents.traps, spot, ({ passage }) => (spot.room === '' ? passage !== undefined : passage !== 'only'));
      return found && { ...BARE, icon: found.icon ?? '', title: found.title, details: { noticed: say(found.noticed), setOff: say(found.setOff), does: say(found.does), disarmed: say(found.disarmed) } };
    }
    case 'challenge': {
      const found = suited(filling, contents.challenges, spot);
      const ways = found?.ways.map(({ how, by, is }) => {
        const test = by === undefined ? null : rules.test(by, is ?? 'middling', party, random);
        return { how: test ? `${how} (${test.name})` : how, dc: test?.hard ?? '' };
      });
      return found && { ...BARE, icon: found.icon ?? '', title: found.title, details: { stands: say(found.stands), ways } };
    }
    case 'loot': {
      const found = suited(filling, contents.caches, spot);
      const items = findLoot(looting(filling), random, spot.last ? 3 : 1, from).slice(0, MOST_ROWS);
      for (const { name } of items) use(filling, name);
      return { ...BARE, icon: found?.icon ?? '', title: found?.title ?? '', details: { items, kept: say(found?.kept) } };
    }
    case 'character':
    case 'feature': {
      const found = suited(filling, kind === 'character' ? contents.characters : contents.features, spot);
      return found && { ...BARE, icon: found.icon ?? '', title: found.title, readAloud: say(found.readAloud), notes: say(found.notes), details: {} };
    }
    case 'inscription': {
      const found = suited(filling, contents.inscriptions, spot);
      return found && { ...BARE, icon: found.icon ?? '', title: found.title, notes: say(found.notes), details: { words: found.words, material: '', lettering: '', carved: '' } };
    }
  }
}

const cut = (written: Written): Written => ({ ...written, title: written.title.slice(0, longest('title')), readAloud: written.readAloud.slice(0, longest('readAloud')), notes: written.notes.slice(0, longest('notes')) });

/** A pin with what's just been made up in it, instead of whatever it said. */
const saying = (pin: Pin, written: Written): Pin => {
  const { details, ...said } = cut(written);
  return { ...pin, ...said, more: { ...pin.more, [pin.kind]: { ...BLANK[pin.kind], ...details } } };
};

/** Each room's cells, and what's under them. */
function placesOf(level: Level): ReadonlyMap<number, { cells: number[]; grounds: number[] }> {
  const places = new Map<number, { cells: number[]; grounds: number[] }>();
  level.roomAt.forEach((room, cell) => {
    if (level.ground[cell] === SOLID) return;
    const place = places.get(room) ?? { cells: [], grounds: GROUNDS.map(() => 0) };
    places.set(room, place);
    place.cells.push(cell);
    place.grounds[level.ground[cell]]++;
  });
  return places;
}

/** How many steps it is to each cell from wherever the level's come into, and to each room. */
function farness(level: Level) {
  const ways = level.wayIn >= 0 ? [level.wayIn] : level.pins.filter(({ kind }) => kind === 'way').map(({ cell }) => cell);
  const steps = stepsFrom(level, ways);
  const open = stepsFrom(level, ways, false);
  const far = new Map<number, number>();
  const hidden = new Set(level.rooms.map(({ id }) => id));
  level.roomAt.forEach((room, cell) => {
    if (room === 0) return;
    if (steps[cell] >= 0) far.set(room, Math.min(far.get(room) ?? Infinity, steps[cell]));
    if (open[cell] >= 0) hidden.delete(room);
  });
  return { steps, far, /** The rooms that are only reached by a secret door. */ hidden: new Set([...hidden].filter((room) => far.has(room))), known: ways.length > 0 };
}

/**
 * A level filled with things to find, or only some of its rooms, by their ids, with 0 for its passages.
 * Rooms with something of the game master's own in them are left at that, though anything that was made up
 * beside it is made up again.
 */
export function fill(level: Level, stocking: Stocking, only?: ReadonlySet<number>): Level {
  const inScope = (cell: number) => !only || only.has(level.roomAt[cell]);
  const going = level.pins.filter((pin) => isLoose(pin) && canMakeUp(pin.kind) && inScope(pin.cell));
  const kept = level.pins.filter((pin) => !going.includes(pin));
  const filling = begin({ ...level, pins: kept }, stocking);
  // Asking for one room again is asking for something else in it.
  if (only) for (const { title } of going) if (title.trim() !== '') use(filling, title);
  const { random, settings } = filling;
  const grid = gridOf(level);
  const places = placesOf(level);
  const { steps, far, hidden, known } = farness(level);
  const nameOf = new Map(level.rooms.map(({ id, name }) => [id, name]));
  const order = level.rooms.filter(({ id }) => places.has(id) && (!known || far.has(id))).sort((one, other) => (far.get(one.id) ?? 0) - (far.get(other.id) ?? 0));
  const [first, last] = [order.length > 1 ? order[0].id : 0, order.at(-1)?.id ?? 0];
  const mine = new Set(kept.filter(fillsRoom).map(({ cell }) => level.roomAt[cell]));
  mine.delete(0);

  const pins = [...kept];
  const taken = new Set([...pins.map(({ cell }) => cell), level.wayIn]);
  const spotAt = (cell: number): Spot => {
    const room = level.roomAt[cell];
    return { cell, room: room === 0 ? '' : nameOf.get(room)?.trim() || 'room', grounds: room === 0 ? GROUNDS.map(() => 0) : places.get(room)!.grounds, last: room !== 0 && room === last };
  };
  const put = (kind: MadeUp, cell: number, hard?: Hardness): boolean => {
    if (cell < 0 || pins.length >= MOST_PINS) return false;
    const written = makeUp(filling, kind, spotAt(cell), hard);
    if (!written) return false;
    const blank: Pin = { ...BARE, id: newPinId({ ...level, pins }), kind, cell, more: {}, opens: [], made: true };
    pins.push(saying(blank, written));
    taken.add(cell);
    return true;
  };

  const rooms = order.filter(({ id }) => !mine.has(id) && (!only || only.has(id)));
  const middles = roomPlaces({ ...level, pins });
  /** How many pins a room has space for, with its number still to be seen. */
  const space = new Map(
    rooms.map(({ id }) => {
      const free = places.get(id)!.cells.filter((cell) => standable(cell)).length;
      return [id, free < 2 ? free : free < 5 ? 1 : free < 12 ? 2 : free < 30 ? 3 : 4];
    }),
  );
  const has = new Map<number, Set<MadeUp>>(rooms.map(({ id }) => [id, new Set()]));

  function standable(cell: number) {
    return isWalkable(level.ground[cell]) && !taken.has(cell) && (!known || steps[cell] >= 0);
  }
  /** Somewhere in a room for something: a guard near the middle, a chest well away from the door, and all of them apart. */
  function cellFor(room: number, kind: MadeUp): number {
    const { cells } = places.get(room)!;
    const middle = grid.centre(middles.get(room)!.middle);
    const others = [...taken].filter((cell) => cell >= 0 && level.roomAt[cell] === room).map((cell) => grid.centre(cell));
    const inside = cells.map((cell) => grid.centre(cell));
    const wide = Math.max(1, ...inside.map(({ x, y }) => Math.hypot(x - middle.x, y - middle.y)));
    const deepest = Math.max(1, ...cells.map((cell) => steps[cell] - (far.get(room) ?? 0)));
    let [best, most] = [-1, -Infinity];
    for (const cell of cells) {
      if (!standable(cell)) continue;
      const { x, y } = grid.centre(cell);
      const out = Math.hypot(x - middle.x, y - middle.y);
      const apart = Math.min(3, ...others.map((other) => Math.hypot(x - other.x, y - other.y)));
      const deep = kind === 'loot' && known ? ((steps[cell] - (far.get(room) ?? 0)) / deepest) * 3 : 0;
      const score = apart * 1.5 + (out < 0.9 ? -4 : 0) + deep + (kind === 'encounter' ? (-1.5 * out) / wide : 0) + random();
      if (score > most) [best, most] = [cell, score];
    }
    return best;
  }
  // What shares a room with the game master's own is made up again where it was, if there's still somewhere to stand.
  for (const { kind, cell } of going) if (mine.has(level.roomAt[cell])) put(kind as MadeUp, standable(cell) ? cell : cellFor(level.roomAt[cell], kind as MadeUp));

  const fits = (room: number) => has.get(room)!.size < space.get(room)!;
  function add(kind: MadeUp, room: number, hard?: Hardness) {
    if (fits(room) && put(kind, cellFor(room, kind), hard)) has.get(room)!.add(kind);
  }
  /** Shares some of a kind out among the rooms, the likelier ones first. */
  function share(kind: MadeUp, count: number, likely: (room: Room) => number) {
    let left = [...rooms];
    for (let i = 0; i < count; i++) {
      const room = pick(left, random, (each) => (fits(each.id) && !has.get(each.id)!.has(kind) ? likely(each) : 0));
      if (!room) return;
      left = left.filter((each) => each !== room);
      // Nobody should meet the worst of it on the doorstep.
      add(kind, room.id, room.id === first ? 'low' : undefined);
    }
  }

  const { encounters, danger, traps, treasure, others } = settings;
  const alone = order.length === 1;
  // The last room is what the rest lead up to.
  if (rooms.some(({ id }) => id === last)) {
    if (encounters > 0) add('encounter', last, danger < 15 ? 'low' : danger < 35 ? 'moderate' : 'high');
    if (treasure > 0) add('loot', last);
  }
  const rest = rooms.filter(({ id }) => id !== last || alone).length;
  const usual = (setting: number, share: number) => about((rest * share * setting) / 50, random);
  share('encounter', usual(encounters, 0.42), ({ id }) => (id === last ? 0 : id === first ? 0.1 : hidden.has(id) ? 0.3 : 1));
  share('challenge', usual(others, 0.12), ({ id }) => (id === last ? 0 : (has.get(id)!.size === 0 ? 2 : 0.5) * (['water', 'chasm', 'lava', 'rubble', 'undergrowth'] as const).reduce((sum, ground) => sum + (hasGround(spotAt(places.get(id)!.cells[0]), ground) ? 4 : 0), 1)));
  const passages = only && !only.has(0) ? [] : passageCells(level, (cell) => standable(cell) && (!known || steps[cell] > 2));
  const inPassages = passages.length < 8 ? 0 : about((order.length * 0.06 * traps) / 50, random);
  for (const cell of shuffled(passages, random).slice(0, inPassages)) put('trap', cell);
  share('trap', usual(traps, 0.14), ({ id }) => (id === first ? 0.2 : has.get(id)!.has('encounter') ? 0.5 : 1));
  share('loot', usual(treasure, 0.32), ({ id }) => (id === last || id === first ? 0.2 : (hidden.has(id) ? 9 : 1) * (1 + has.get(id)!.size)));
  share('character', usual(others, 0.09), ({ id }) => (id === last || has.get(id)!.has('encounter') || has.get(id)!.has('trap') ? 0 : 1));
  share('inscription', usual(others, 0.08), ({ id }) => (id === first ? 3 : 1));
  share('feature', usual(others, 0.42), ({ id }) => (has.get(id)!.size === 0 ? 4 : 1));

  // One that's asked for by itself always has something in it.
  if (only?.size === 1 && rooms.length === 1 && has.get(rooms[0].id)!.size === 0) {
    const kind = pick(['encounter', 'trap', 'loot', 'feature'] as const, random, (each) => ({ encounter: encounters, trap: traps, loot: treasure, feature: others })[each]);
    if (kind) add(kind, rooms[0].id);
  }

  const byId = [...pins].sort((one, other) => one.id - other.id);
  // Filling one room says nothing about the rest.
  return { ...level, pins: byId, stock: only ? level.stock : { preset: stocking.preset, settings: stocking.settings } };
}

/**
 * A level that's been rerolled, filled again where it needs to be: its new rooms, its passages if what was
 * in them has gone, and any room where something that was made up is under water now, say, or out of reach.
 */
export function refill(before: Level, after: Level, stocking: Stocking): Level {
  const [old, left] = [new Set(before.rooms), new Set(after.pins.map(({ id }) => id))];
  const fresh = after.rooms.filter((room) => !old.has(room));
  if (fresh.length === after.rooms.length) return fill(after, stocking);
  const { steps, known } = farness(after);
  const stranded = after.pins.filter((pin) => isLoose(pin) && (!isWalkable(after.ground[pin.cell]) || (known && steps[pin.cell] < 0)));
  const lost = before.pins.some((pin) => isLoose(pin) && before.roomAt[pin.cell] === 0 && !left.has(pin.id));
  const only = new Set([...fresh.map(({ id }) => id), ...stranded.map(({ cell }) => after.roomAt[cell]), ...(lost ? [0] : [])]);
  return only.size > 0 ? fill(after, stocking, only) : after;
}

/** The cells of passages that a trap could be in: nowhere beside a door, or where another way joins. */
function passageCells(level: Level, stands: (cell: number) => boolean): number[] {
  const grid = gridOf(level);
  const doors = new Set(DOORS.map(edgeCode));
  return [...level.roomAt.keys()].filter((cell) => {
    if (level.roomAt[cell] !== 0 || level.ground[cell] === SOLID || !stands(cell)) return false;
    const sides = Array.from({ length: grid.sides }, (_, side) => side).filter((side) => grid.across(cell, side) >= 0);
    return !sides.some((side) => doors.has(level.edges[grid.edge(cell, side)]) || level.roomAt[grid.across(cell, side)] !== 0);
  });
}

/** One pin made up again, or made up for the first time. What's locked among its loot stays. */
export function makeUpPin(level: Level, id: number, stocking: Stocking, from: LootTable | null = null): Level {
  const pin = pinOf(level, id);
  if (!pin || !canMakeUp(pin.kind)) return level;
  const filling = begin({ ...level, pins: level.pins.filter((each) => each !== pin) }, stocking);
  // Its own title counts too, so that something else comes up.
  if (pin.title.trim() !== '') for (let i = 0; i < 2; i++) use(filling, pin.title);
  if (pin.kind === 'encounter') use(filling, detailsOf(pin, 'encounter').doing);
  const room = level.roomAt[pin.cell];
  const { far } = farness(level);
  const last = [...far].sort(([, one], [, other]) => other - one)[0]?.[0];
  const spot: Spot = {
    cell: pin.cell,
    room: room === 0 ? '' : level.rooms.find((each) => each.id === room)?.name.trim() || 'room',
    grounds: (room !== 0 && placesOf(level).get(room)?.grounds) || GROUNDS.map(() => 0),
    last: room !== 0 && room === last && far.size > 1,
  };
  // A trap that's put in a room by hand can be any sort, and so can one in a passage.
  const { creatures, hard } = detailsOf(pin, 'encounter');
  // One with nobody in it yet may say how hard it's to be.
  const written = makeUp(filling, pin.kind, spot, pin.kind === 'encounter' && creatures.length === 0 ? HARDNESS.find((each) => each === hard) : undefined, from);
  if (!written) return level;
  let next = saying(pin, written);
  if (pin.kind === 'loot') {
    const { items, from: table } = detailsOf(pin, 'loot');
    const locked = items.filter((item) => item.locked);
    const loot = detailsOf(next, 'loot');
    // With something kept, it's still the same chest.
    if (locked.length > 0) next = { ...pin, more: { ...pin.more, loot: { ...detailsOf(pin, 'loot'), items: [...locked, ...loot.items].slice(0, MOST_ROWS) } } };
    else next = { ...next, more: { ...next.more, loot: { ...loot, from: table } } };
  }
  return { ...level, pins: level.pins.map((each) => (each === pin ? next : each)) };
}

/** One thing in a pin's loot swapped for another much like it. */
export function rerollItem(items: readonly Item[], at: number, stocking: Stocking, from: LootTable | null = null): Item[] {
  const filling = begin({ pins: [] }, stocking);
  return [...items.slice(0, at), ...insteadOf(items[at], looting(filling), filling.random, from), ...items.slice(at + 1)].slice(0, MOST_ROWS);
}

/** One more thing for a pin's loot. */
export function anotherItem(stocking: Stocking, from: LootTable | null = null): Item[] {
  const filling = begin({ pins: [] }, stocking);
  const found = findLoot(looting(filling), filling.random, 1, from);
  return found.slice(0, from ? MOST_ROWS : 1);
}
