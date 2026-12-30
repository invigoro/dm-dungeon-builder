/**
 * Every change to a level. Each takes a level and gives a new one, sharing whatever didn't change,
 * or the very same level when nothing did, so that nothing is put down to undo.
 *
 * Two things always hold afterwards, and `settled` sees to them:
 * - something is on an edge only when both its cells are open, as walls round solid draw themselves
 * - only open cells are in a room, or the way in
 *
 * These are all made by hand, so each also locks what it changes (`byHand`), and rerolling the level
 * works round it.
 */
import { cellsOf, edgeCode, EDGES, groundCode, isDoor, isWritten, LARGEST, MOST_ROOMS, NONE, SMALLEST, SOLID, type Dungeon, type Edge, type Ground, type Level, type Room } from './dungeon';
import { detailsOf, joinOf, MOST_DOORS, MOST_PINS, pinAt, pinOf, type Details, type Pin, type PinKind } from './pins';
import { gridOf } from './topology/grid';

const WALL = edgeCode('wall');

/** A dungeon with one of its levels changed. The same dungeon if the level is. */
export function withLevel(dungeon: Dungeon, id: string, change: (level: Level) => Level): Dungeon {
  let changed = false;
  const levels = dungeon.levels.map((level) => {
    if (level.id !== id) return level;
    const next = change(level);
    changed ||= next !== level;
    return next;
  });
  return changed ? { ...dungeon, levels } : dungeon;
}

/** Rooms with somewhere on the map, or something written: an empty room that says nothing is let go. */
function keptRooms(rooms: readonly Room[], roomAt: Uint16Array): readonly Room[] {
  const placed = new Set(roomAt);
  const kept = rooms.filter((room) => placed.has(room.id) || isWritten(room));
  return kept.length === rooms.length ? rooms : kept;
}

/** Takes cells that have become solid out of their rooms, and clears the edges round them. Changes the arrays given. */
function settled(level: Level, cells: Iterable<number>): void {
  const grid = gridOf(level);
  for (const cell of cells) {
    if (level.ground[cell] !== SOLID) continue;
    level.roomAt[cell] = 0;
    if (level.wayIn === cell) level.wayIn = -1;
    for (let side = 0; side < grid.sides; side++) {
      const edge = grid.edge(cell, side);
      if (edge >= 0) level.edges[edge] = NONE;
    }
  }
}

/** A level with arrays of its own to change. */
const copied = (level: Level): Level => ({ ...level, ground: level.ground.slice(), edges: level.edges.slice(), roomAt: level.roomAt.slice() });

const same = (one: ArrayLike<number>, other: ArrayLike<number>) => {
  if (one.length !== other.length) return false;
  for (let i = 0; i < one.length; i++) if (one[i] !== other[i]) return false;
  return true;
};

/** The changed level, but holding on to each of the old one's arrays that came out the same. */
function finished(before: Level, after: Level): Level {
  const result = { ...after, rooms: keptRooms(after.rooms, after.roomAt) };
  let changed = result.rooms !== before.rooms || result.wayIn !== before.wayIn;
  for (const part of ['ground', 'edges', 'roomAt'] as const) {
    if (same(before[part], after[part])) Object.assign(result, { [part]: before[part] });
    else changed = true;
  }
  return changed ? result : before;
}

/** The changed level with the cells that were changed locked, and the whole of any room they're in. */
function byHand(before: Level, after: Level, cells: Iterable<number>): Level {
  if (after === before) return before;
  const locked = after.locked.slice();
  const rooms = new Set<number>();
  for (const cell of cells) {
    locked[cell] = 1;
    rooms.add(before.roomAt[cell]).add(after.roomAt[cell]);
  }
  rooms.delete(0);
  if (rooms.size > 0) after.roomAt.forEach((room, cell) => rooms.has(room) && (locked[cell] = 1));
  return same(locked, after.locked) ? after : { ...after, locked };
}

/** Puts ground in some cells. Solid ground fills them in. */
export function paint(level: Level, cells: readonly number[], ground: Ground): Level {
  const next = copied(level);
  const code = groundCode(ground);
  for (const cell of cells) next.ground[cell] = code;
  settled(next, cells);
  return byHand(level, finished(level, next), cells);
}

export interface BlockOptions {
  ground: Ground;
  /** Whether to wall it off from any open cells beside it, keeping doors already there. */
  walls: boolean;
  /** Whether to make it a room of its own. */
  room: boolean;
}

/** Digs out a block of cells at once: with walls round it, and as a room, if they're wanted. */
export function drawBlock(level: Level, cells: readonly number[], { ground, walls, room }: BlockOptions): Level {
  const grid = gridOf(level);
  const next = copied(level);
  const inside = new Set(cells);
  const code = groundCode(ground);
  for (const cell of cells) next.ground[cell] = code;
  if (walls && code !== SOLID) {
    for (const cell of cells) {
      for (let side = 0; side < grid.sides; side++) {
        const [edge, other] = [grid.edge(cell, side), grid.across(cell, side)];
        if (edge < 0) continue;
        if (inside.has(other)) next.edges[edge] = NONE;
        else if (next.ground[other] !== SOLID && next.edges[edge] === NONE) next.edges[edge] = WALL;
      }
    }
  }
  settled(next, cells);
  const drawn = byHand(level, finished(level, next), cells);
  return room && code !== SOLID ? addRoom(drawn, cells) : drawn;
}

/** Puts something on some edges, or clears them. Edges beside solid cells are left alone. */
export function setEdges(level: Level, edges: readonly number[], edge: Edge): Level {
  const grid = gridOf(level);
  const next = { ...level, edges: level.edges.slice() };
  const code = EDGES.indexOf(edge);
  const beside: number[] = [];
  for (const each of edges) {
    const { cell, other } = grid.edgeAt(each);
    if (other < 0 || level.ground[cell] === SOLID || level.ground[other] === SOLID || next.edges[each] === code) continue;
    next.edges[each] = code;
    beside.push(cell, other);
  }
  return byHand(level, finished(level, next), beside);
}

/** Makes a room of some cells, taking them from any they were in. Its id is `newRoomId`’s. */
export function addRoom(level: Level, cells: readonly number[]): Level {
  const open = cells.filter((cell) => level.ground[cell] !== SOLID);
  if (open.length === 0 || level.rooms.length >= MOST_ROOMS) return level;
  const id = newRoomId(level);
  const roomAt = level.roomAt.slice();
  for (const cell of open) roomAt[cell] = id;
  return byHand(level, { ...level, roomAt, rooms: [...keptRooms(level.rooms, roomAt), { id, name: '', readAloud: '', notes: '' }] }, open);
}

/** The id the next room on a level gets: the lowest that's free, so that ids never outgrow `roomAt`. */
export function newRoomId(level: Level): number {
  const taken = new Set(level.rooms.map((room) => room.id));
  let id = 1;
  while (taken.has(id)) id++;
  return id;
}

/** Puts cells in a room, or takes them out of any with 0. Solid cells are left alone. */
export function assignRoom(level: Level, cells: readonly number[], id: number): Level {
  if (id !== 0 && !level.rooms.some((room) => room.id === id)) return level;
  const roomAt = level.roomAt.slice();
  const open = cells.filter((cell) => level.ground[cell] !== SOLID);
  for (const cell of open) roomAt[cell] = id;
  return byHand(level, finished(level, { ...level, roomAt }), open);
}

/** Changes what a room says. */
export function writeRoom(level: Level, id: number, change: Partial<Omit<Room, 'id'>>): Level {
  const room = level.rooms.find((room) => room.id === id);
  if (!room || Object.entries(change).every(([key, value]) => room[key as keyof Room] === value)) return level;
  const { made: _, ...rest } = room;
  return byHand(level, { ...level, rooms: level.rooms.map((each) => (each === room ? { ...rest, ...change } : each)) }, cellsOf(level, id));
}

/** Takes a room off the list. Its cells stay open. */
export function removeRoom(level: Level, id: number): Level {
  if (!level.rooms.some((room) => room.id === id)) return level;
  const next = { ...level, rooms: level.rooms.filter((room) => room.id !== id), roomAt: level.roomAt.map((room) => (room === id ? 0 : room)) };
  return byHand(level, next, cellsOf(level, id));
}

/** Gives a room another number, moving those between along by one. */
export function renumberRoom(level: Level, id: number, number: number): Level {
  const from = level.rooms.findIndex((room) => room.id === id);
  const to = Math.max(0, Math.min(level.rooms.length - 1, number - 1));
  if (from < 0 || from === to) return level;
  const rooms = level.rooms.filter((room) => room.id !== id);
  rooms.splice(to, 0, level.rooms[from]);
  return { ...level, rooms };
}

/** Locks cells, so that rerolling leaves them alone, or lets them go. Whatever was made up for them is locked or let go too. */
export function lock(level: Level, cells: readonly number[], locked: boolean): Level {
  const next = level.locked.slice();
  for (const cell of cells) next[cell] = Number(locked);
  const inside = new Set(cells);
  const pins = level.pins.map((pin) => (inside.has(pin.cell) ? withLock(pin, locked) : pin));
  const changed = pins.some((pin, i) => pin !== level.pins[i]);
  if (same(next, level.locked)) return changed ? { ...level, pins } : level;
  return { ...level, locked: next, ...(changed && { pins }) };
}

/** A pin that was made up, locked or not. The game master's own have no need of it. */
function withLock(pin: Pin, locked: boolean): Pin {
  if (!pin.made || locked === (pin.locked === true)) return pin;
  const { locked: _, ...rest } = pin;
  return locked ? { ...rest, locked: true } : rest;
}

/** Keeps a pin that was made up when the level's filled again, or lets it go. Keeping it locks its room too, so that it has somewhere to be. */
export function lockPin(level: Level, id: number, locked: boolean): Level {
  const pin = pinOf(level, id);
  const next = pin && withLock(pin, locked);
  if (!next || next === pin) return level;
  const changed = { ...level, pins: level.pins.map((each) => (each === pin ? next : each)) };
  return locked ? byHand(level, changed, [pin.cell]) : changed;
}

/** Makes a cell the way in, or, with -1, leaves the level without one. Only that cell is locked, as nothing round it has changed. */
export function setWayIn(level: Level, cell: number): Level {
  if (cell === level.wayIn || (cell >= 0 && level.ground[cell] === SOLID)) return level;
  return cell < 0 ? { ...level, wayIn: -1 } : { ...lock(level, [cell], true), wayIn: cell };
}

/** Changes a level's size, from its right and bottom edges. Whatever no longer fits is lost. */
export function resize(level: Level, width: number, height: number): Level {
  if (width === level.width && height === level.height) return level;
  if (![width, height].every((size) => Number.isInteger(size) && size >= SMALLEST && size <= LARGEST)) return level;
  const [before, after] = [gridOf(level), gridOf({ kind: level.kind, width, height })];
  const next: Level = {
    ...level,
    width,
    height,
    ground: new Uint8Array(after.cells),
    edges: new Uint8Array(after.edges),
    roomAt: new Uint16Array(after.cells),
    locked: new Uint8Array(after.cells),
    wayIn: -1,
  };
  /** Where each cell and edge that's still there has gone. */
  const [cells, edges] = [new Map<number, number>(), new Map<number, number>()];
  for (let cell = 0; cell < after.cells; cell++) {
    const old = before.cell(...after.place(cell));
    if (old < 0) continue;
    cells.set(old, cell);
    next.ground[cell] = level.ground[old];
    next.roomAt[cell] = level.roomAt[old];
    next.locked[cell] = level.locked[old];
    if (old === level.wayIn) next.wayIn = cell;
    for (let side = 0; side < after.sides / 2; side++) {
      const [edge, was] = [after.edge(cell, side), before.edge(old, side)];
      if (edge < 0 || was < 0) continue;
      next.edges[edge] = level.edges[was];
      edges.set(was, edge);
    }
  }
  const pins = level.pins.flatMap((pin) => {
    const cell = cells.get(pin.cell);
    return cell === undefined ? [] : [{ ...pin, cell, opens: pin.opens.flatMap((edge) => edges.get(edge) ?? []) }];
  });
  return { ...next, pins, rooms: keptRooms(next.rooms, next.roomAt) };
}

// Pins. Putting one somewhere, or writing in it, locks its cell and the room it's in, as writing in a room does.

/** The id the next pin on a level gets. */
export function newPinId(level: Level): number {
  const taken = new Set(level.pins.map((pin) => pin.id));
  let id = 1;
  while (taken.has(id)) id++;
  return id;
}

/** Puts a pin in a cell that hasn't one: a new one, or a copy of another. Its id is `newPinId`’s. */
export function addPin(level: Level, cell: number, from: PinKind | Pin): Level {
  if (cell < 0 || cell >= level.ground.length || pinAt(level, cell) || level.pins.length >= MOST_PINS) return level;
  const { made: _made, locked: _locked, ...made }: Omit<Pin, 'id' | 'cell' | 'opens'> = typeof from === 'string' ? { kind: from, icon: '', title: '', readAloud: '', notes: '', more: {} } : from;
  // A copy doesn't open what the first one does, as there's seldom a second key, nor lead where it leads.
  const more = made.more.way ? { ...made.more, way: { ...made.more.way, join: '' } } : made.more;
  return byHand(level, { ...level, pins: [...level.pins, { ...made, id: newPinId(level), cell, more, opens: [] }] }, [cell]);
}

/** Changes one pin, which makes it the game master's own. */
function withPin(level: Level, id: number, change: (pin: Pin) => Pin): Level {
  const pin = pinOf(level, id);
  const changed = pin && change(pin);
  if (!pin || !changed || changed === pin) return level;
  const { made: _made, locked: _locked, ...next } = changed;
  return byHand(level, { ...level, pins: level.pins.map((each) => (each === pin ? next : each)) }, [next.cell]);
}

const changes = <T extends object>(before: T, change: Partial<T>) => (Object.keys(change) as (keyof T)[]).some((key) => before[key] !== change[key]);

/** Changes what every pin has: its title, say, or its kind. */
export const writePin = (level: Level, id: number, change: Partial<Pick<Pin, 'kind' | 'icon' | 'title' | 'readAloud' | 'notes'>>): Level =>
  withPin(level, id, (pin) => (changes(pin, change) ? { ...pin, ...change } : pin));

/** Changes what a pin has for being one of the kinds. */
export const writeDetails = <K extends PinKind>(level: Level, id: number, kind: K, change: Partial<Details[K]>): Level =>
  withPin(level, id, (pin) => {
    const details = detailsOf(pin, kind);
    return changes(details, change) ? { ...pin, more: { ...pin.more, [kind]: { ...details, ...change } } } : pin;
  });

/** Moves a pin to a cell that hasn't one. When it's the stairs the level's entered by, the way in goes with them. */
export function movePin(level: Level, id: number, cell: number): Level {
  if (cell < 0 || cell >= level.ground.length || pinAt(level, cell)) return level;
  const pin = pinOf(level, id);
  const moved = withPin(level, id, (pin) => ({ ...pin, cell }));
  return pin && pin.cell === level.wayIn && joinOf(pin) !== '' ? setWayIn(moved, cell) : moved;
}

export function removePin(level: Level, id: number): Level {
  const pins = level.pins.filter((pin) => pin.id !== id);
  return pins.length === level.pins.length ? level : { ...level, pins };
}

/** Says a pin opens a door, or that it doesn't after all. */
export const toggleOpens = (level: Level, id: number, edge: number): Level =>
  withPin(level, id, (pin) => {
    if (pin.opens.includes(edge)) return { ...pin, opens: pin.opens.filter((each) => each !== edge) };
    return isDoor(level.edges[edge]) && pin.opens.length < MOST_DOORS ? { ...pin, opens: [...pin.opens, edge] } : pin;
  });
