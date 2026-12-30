/**
 * Making a level, or part of one, at random. The same seed always makes the same level from the same
 * start, but nothing depends on that: what's kept is the level.
 *
 * Whatever's locked is worked round, and always joined up to what's new. The promise is that every
 * room can be reached from the way in, unless the game master has walled one in, or put lava round it.
 */
import { cellsOf, groundCode, SOLID, withRooms, type Level } from '../dungeon';
import { isWalkable, stepsFrom } from '../paths';
import { joinOf } from '../pins';
import { gridOf } from '../topology/grid';
import { mulberry32 } from '../../kit/rng';
import { caverns } from './caverns';
import { joinUp } from './dig';
import { hangDoors } from './doors';
import { layGround } from './ground';
import { maze } from './maze';
import { listRooms, renameRooms } from './names';
import { hills } from './noise';
import { open } from './open';
import { packed } from './packed';
import { rooms } from './rooms';
import { settingsOf, type Layout, type Preset, type Settings } from './settings';
import { makeWayIn } from './wayIn';
import { flood, makeRoom, workOn, type Work } from './work';

const LAYOUTS: Record<Layout, (work: Work, twisty: Float32Array, preset: Preset) => void> = { rooms, packed, caverns, maze, open };
/** The layouts whose rooms have walls round them. */
const BUILT: ReadonlySet<Layout> = new Set(['rooms', 'packed', 'maze']);

/** What to make a level as. */
export interface Making {
  preset: Preset;
  /** Changes to the preset's own settings. */
  settings?: Partial<Settings>;
  seed: number;
  /** For a level that's entered by stairs, rather than from outside: how far each cell is from where they'd best come out. */
  arrive?: (cell: number) => number;
}

/** How far each cell is from one of them. */
const farFrom = (level: Level, cell: number) => {
  const { centre } = gridOf(level);
  const { x, y } = centre(cell);
  return (other: number) => Math.hypot(centre(other).x - x, centre(other).y - y);
};

/**
 * A level made again, all but what's locked; or only an area of it. The same level if everything's
 * locked, as there's nothing to do.
 *
 * A way to another level is never lost, even where it isn't locked, as the other level still has its
 * other end. It's put as near where it was as there's somewhere to stand.
 */
export function generate(level: Level, { preset, settings = {}, seed, arrive }: Making, area?: readonly number[]): Level {
  const work = workOn(level, settingsOf(preset, settings), mulberry32(seed), { area: area && wholeRooms(level, area), blank: true, built: BUILT.has(preset.layout) });
  if (work.cells.length === 0) return level;
  const twisty = hills(work.grid, work.random, 1);
  LAYOUTS[preset.layout](work, twisty, preset);
  // Somewhere to number, even in the smallest corner, and always one for one that's gone.
  if (work.made.length === 0 && work.kept.length < Math.max(1, level.rooms.length)) {
    const first = work.cells.find((cell) => work.ground[cell] !== SOLID) ?? work.cells[0];
    makeRoom(work, flood(work.grid, first, (cell) => work.free[cell] === 1 && work.ground[cell] !== SOLID, 40));
  }
  joinUp(work, twisty, work.settings.passage);
  const moving = level.pins.filter((pin) => work.free[pin.cell] && joinOf(pin) !== '');
  const entrance = level.pins.find((pin) => pin.cell === level.wayIn && joinOf(pin) !== '');
  makeWayIn(work, arrive ?? (entrance ? farFrom(level, entrance.cell) : preset.wayIn), preset.gate, twisty);
  furnish(work, preset, twisty);

  // Where a pin was may be solid rock by now. Pins lock their cells, so these are ones that have been let go.
  const pins = level.pins.filter((pin) => !work.free[pin.cell]);
  if (moving.length > 0) {
    const steps = stepsFrom(work, work.wayIn);
    const spots = new Set([...steps.keys()].filter((cell) => steps[cell] >= 0 && isWalkable(work.ground[cell]) && cell !== work.wayIn));
    for (const { cell } of pins) spots.delete(cell);
    for (const pin of moving) {
      const far = farFrom(level, pin.cell);
      const onWayIn = pin === entrance && !pins.some((other) => other.cell === work.wayIn);
      const cell = onWayIn ? work.wayIn : [...spots].reduce((best, each) => (best < 0 || far(each) < far(best) ? each : best), -1);
      if (cell < 0) continue;
      spots.delete(cell);
      pins.push({ ...pin, cell });
    }
  }
  return finished(level, work, {
    // A cave under a cellar has no cave mouth.
    rooms: listRooms(work, preset.wayIn === 'edge' && (arrive || entrance) ? preset.purposes.filter(({ place }) => place !== 'first') : preset.purposes),
    pins: level.pins.flatMap((pin) => pins.find(({ id }) => id === pin.id) ?? []),
    recipe: area ? level.recipe : { preset: preset.id, settings },
  });
}

/** One room made again where it was, with a little of the rock round it to move about in. */
export function rerollRoom(level: Level, making: Making, id: number): Level {
  const grid = gridOf(level);
  const cells = new Set(cellsOf(level, id));
  if (!BUILT.has(making.preset.layout) || making.preset.layout === 'rooms') {
    let edge = [...cells];
    for (let i = 0; i < 2; i++) {
      edge = edge.flatMap((cell) => Array.from({ length: grid.sides }, (_, side) => grid.across(cell, side)).filter((next) => next >= 0 && !cells.has(next) && level.ground[next] === SOLID));
      for (const cell of edge) cells.add(cell);
    }
  }
  return generate(level, making, [...cells]);
}

/** Only the doors and the ground changed, or only what the rooms are for. */
export function rerollOnly(level: Level, { preset, settings = {}, seed }: Making, what: 'doors' | 'names'): Level {
  const work = workOn(level, settingsOf(preset, settings), mulberry32(seed), { blank: false, built: BUILT.has(preset.layout) });
  if (what === 'names') {
    const byStairs = preset.wayIn === 'edge' && level.pins.some((pin) => pin.cell === level.wayIn && joinOf(pin) !== '');
    return { ...level, rooms: renameRooms(work, byStairs ? preset.purposes.filter(({ place }) => place !== 'first') : preset.purposes) };
  }
  furnish(work, preset, hills(work.grid, work.random, 1));
  return finished(level, work, {});
}

/** Doors and ground, and then something to cross on to anywhere they've cut off. */
function furnish(work: Work, preset: Preset, twisty: Float32Array): void {
  if (preset.crossing) work.crossing = groundCode(preset.crossing);
  hangDoors(work, preset);
  layGround(work, preset);
  joinUp(work, twisty, 1, true);
}

const finished = (level: Level, { ground, edges, roomAt, wayIn }: Work, rest: Partial<Level>): Level => ({ ...level, ground, edges, roomAt, wayIn, ...rest });

/** An area with every room it touches taken in whole, so that none is left cut in half; but nothing that's locked. */
export function wholeRooms(level: Level, area: readonly number[]): number[] {
  return withRooms(level, area).filter((cell) => !level.locked[cell]);
}

/** How much rerolling a level will leave alone. */
export function keptIn(level: Level): { rooms: number; cells: number } {
  const rooms = new Set<number>();
  let cells = 0;
  level.locked.forEach((locked, cell) => {
    if (!locked) return;
    if (level.roomAt[cell] === 0) cells++;
    else rooms.add(level.roomAt[cell]);
  });
  return { rooms: rooms.size, cells };
}
