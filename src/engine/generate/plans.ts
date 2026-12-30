/**
 * Plans for packed rooms that aren't a plain building: a temple whose two halves match, a ship, a round
 * tower, and a waterfront with ships moored at it. Each says where there's something, and which parts
 * have to be where. Whatever it leaves is split into rooms as any building is.
 */
import { randomInt, type Random } from '../../kit/rng';
import type { Grid } from '../topology/grid';
import { CELL } from '../topology/topology';
import type { Plan } from './settings';
import { flood, isAtRim, type Work } from './work';

/** Somewhere in the building: a room, a hall that rooms open off, a courtyard, or something afloat. */
export type What = 'room' | 'hall' | 'court' | 'ship' | 'pier';
export type Add = (what: What, cells: Iterable<number>) => void;

export interface Drawn {
  /** Whether there's anything at a cell. */
  within(cell: number): boolean;
  /** Puts down the parts that have to be somewhere. `fillIn` splits some cells into rooms. */
  lay(cells: readonly number[], add: Add, fillIn: (cells: readonly number[], add: Add) => void): void;
  /** Where to come in, if it matters: from the edge of the map as near this cell as can be. */
  front?: number;
  /** For a plan with two sides alike: the cell across the middle from another, or -1. */
  match?(cell: number): number;
}

/** A line that a plan's drawn about: how far along it each cell is and how far to its side, in cells, and which cell is its match across it. */
interface Spine {
  along(cell: number): number;
  aside(cell: number): number;
  match(cell: number): number;
  /** How long it is, and how far it is from it to the edge of the map. */
  length: number;
  half: number;
}

/** A line down the middle of the map, or across it. */
function spineOf(grid: Grid, down: boolean): Spine {
  // Rows of hexes are set over by half a hex, so only rows an even number apart match.
  const last = grid.height - 1 - ((grid.height - 1) % 2);
  const [one, other] = [grid.centre(grid.cell(0, 0)), grid.centre(down ? grid.cell(grid.width - 1, 0) : grid.cell(0, last))];
  const [x, y] = [(one.x + other.x) / 2, (one.y + other.y) / 2];
  const [width, height] = [grid.extent.width / CELL, grid.extent.height / CELL];
  return {
    along: (cell) => (down ? grid.centre(cell).y : grid.centre(cell).x) / CELL,
    aside: (cell) => (down ? grid.centre(cell).x - x : grid.centre(cell).y - y) / CELL,
    match: (cell) => {
      const at = grid.centre(cell);
      return grid.at(down ? { x: 2 * x - at.x, y: at.y } : { x: at.x, y: 2 * y - at.y });
    },
    length: down ? height : width,
    half: (down ? x : y) / CELL,
  };
}

/** How much is left clear round the edge of the map. */
const clearOf = ({ width, height }: Grid) => (Math.min(width, height) >= 20 ? 3 : Math.min(width, height) >= 10 ? 1 : 0);

/** Cuts a length into pieces that are each about the size of a room. Gives where each ends. */
function lengths(random: Random, from: number, to: number, least: number, most: number): number[] {
  const ends: number[] = [];
  for (let at = from; at < to; ) {
    at += least + random() * Math.max(0, most - least);
    ends.push(to - at < least ? (at = to) : at);
  }
  return ends;
}

/** Splits the cells on one side of a line, and puts the same on the other. */
function both({ along: _, aside, match }: Spine, cells: readonly number[], add: Add, fillIn: (cells: readonly number[], add: Add) => void): void {
  fillIn(
    cells.filter((cell) => aside(cell) < 0),
    (what, found) => {
      const part = [...found];
      add(what, part);
      add(what, part.map(match).filter((cell) => cell >= 0));
    },
  );
}

/** A temple: great rooms one after another down the middle, with the same on either hand. */
function matching(work: Work): Drawn {
  const { grid, random, settings } = work;
  const spine = spineOf(grid, random() < 0.7 ? grid.height >= grid.width * 0.8 : grid.height > grid.width * 1.25);
  const { along, aside, length } = spine;
  const clear = clearOf(grid);
  const [half, start, end] = [spine.half - clear, clear, length - clear];
  const middle = Math.max(1.5, Math.min(settings.largest / 2, half * 0.45));
  // Narrower at one end or both, as a porch and an apse are; but never by so little as to leave a sliver at the side.
  const pinch = () => {
    if (random() > 0.75 - settings.crowded / 250) return { deep: 0, wide: half };
    const wide = half * (0.45 + random() * 0.25);
    return { deep: (0.12 + random() * 0.2) * length, wide: wide - middle < settings.smallest ? middle : wide };
  };
  const [porch, apse] = [pinch(), pinch()];
  const rounded = random() < 0.5;
  const backwards = random() < 0.5;
  const from = (cell: number) => (backwards ? end - along(cell) : along(cell) - start);
  const long = end - start;
  const within = (cell: number) => {
    const [at, off] = [from(cell), Math.abs(aside(cell))];
    if (at < 0 || at > long || off > half) return false;
    if (at < porch.deep && off > porch.wide) return false;
    const left = long - at;
    if (left >= apse.deep) return true;
    return off <= (rounded ? apse.wide * Math.sqrt(1 - (1 - left / apse.deep) ** 2) + 0.5 : apse.wide);
  };
  return {
    within,
    front: frontOf(grid, spine, backwards),
    match: spine.match,
    lay: (cells, add, fillIn) => {
      const nave = cells.filter((cell) => Math.abs(aside(cell)) <= middle);
      const ends = lengths(random, 0, long, Math.max(settings.smallest, middle), settings.largest * 1.6);
      const court = ends.length > 3 && middle >= 2.5 && random() < 0.6 ? 1 + randomInt(random, ends.length - 2) : -1;
      ends.forEach((to, i) => add(i === court ? 'court' : 'room', nave.filter((cell) => from(cell) <= to && from(cell) > (i === 0 ? -1 : ends[i - 1]))));
      both(spine, cells.filter((cell) => Math.abs(aside(cell)) > middle), add, fillIn);
    },
  };
}

/** The end of a line that's at one side of the map or the other. */
function frontOf(grid: Grid, { along, aside }: Spine, far: boolean): number {
  const worth = (cell: number) => (far ? -along(cell) : along(cell)) + Math.abs(aside(cell)) * 2;
  return [...Array(grid.cells).keys()].reduce((best, cell) => (worth(cell) < worth(best) ? cell : best));
}

/** A ship: pointed at the bow, with rooms right across it here and there, and cabins either side of a passage between them. */
function hull(work: Work): Drawn {
  const { grid, random, settings } = work;
  const spine = spineOf(grid, grid.height >= grid.width);
  const { along, aside, length } = spine;
  const clear = clearOf(grid);
  const long = length - clear * 2;
  const beam = Math.min(spine.half - clear, Math.max(2.2, long * (0.15 + 0.08 * (settings.crowded / 100) + random() * 0.03)));
  const backwards = random() < 0.5;
  /** How far a cell is from the bow, as a share of the ship. */
  const from = (cell: number) => (backwards ? length - clear - along(cell) : along(cell) - clear) / long;
  const within = (cell: number) => {
    const at = from(cell);
    if (at < 0 || at > 1) return false;
    const wide = at < 0.38 ? Math.sin((at / 0.38) * (Math.PI / 2)) ** 0.75 : at > 0.8 ? 1 - 0.8 * (at - 0.8) : 1;
    return Math.abs(aside(cell)) <= Math.max(0.6, beam * wide);
  };
  const side = [...Array(grid.cells).keys()].filter((cell) => isAtRim(grid, cell) && Math.abs(from(cell) - 0.55) < 0.12 && Math.abs(aside(cell)) > beam);
  return {
    within,
    front: side.length > 0 ? side[randomInt(random, side.length)] : undefined,
    match: spine.match,
    lay: (cells, add, fillIn) => {
      const passage = settings.passage / 2;
      // Too narrow for anything but rooms from one side to the other.
      const cabins = beam - passage >= settings.smallest - 0.5;
      const ends = lengths(random, 0, 1, settings.smallest / long, (settings.largest * 1.2) / long);
      const across = ends.map((_, i) => !cabins || i === 0 || i === ends.length - 1 || random() < 0.3);
      const at = (cell: number) => Math.max(0, ends.findIndex((to) => from(cell) <= to));
      across.forEach((whole, i) => whole && add('room', cells.filter((cell) => at(cell) === i)));
      const rest = cells.filter((cell) => !across[at(cell)]);
      add('hall', rest.filter((cell) => Math.abs(aside(cell)) <= passage));
      both(spine, rest.filter((cell) => Math.abs(aside(cell)) > passage), add, fillIn);
    },
  };
}

/** A round tower: a room in the middle, a passage round that, and the rest cut like a cake, or with straight walls where those fit better. */
function round(work: Work): Drawn {
  const { grid, random, settings } = work;
  const { width, height } = grid.extent;
  const wide = Math.max(1.5, Math.min(width, height) / CELL / 2 - clearOf(grid));
  const from = (cell: number) => [(grid.centre(cell).x - width / 2) / CELL, (grid.centre(cell).y - height / 2) / CELL] as const;
  const far = (cell: number) => Math.hypot(...from(cell));
  const turn = (cell: number) => {
    const [x, y] = from(cell);
    return (Math.atan2(y, x) / (2 * Math.PI) + 1) % 1;
  };
  return {
    within: (cell) => far(cell) <= wide,
    lay: (cells, add, fillIn) => {
      const { smallest, largest, passage } = settings;
      const ring = (from: number, to: number) => cells.filter((cell) => far(cell) > from && far(cell) <= to);
      const slices = (from: number, to: number) => {
        const deep = to - from;
        if (deep > largest * 1.4 && deep >= smallest * 2 + passage) {
          const cut = from + smallest + random() * (deep - smallest * 2 - passage);
          slices(from, cut);
          add('hall', ring(cut, cut + passage));
          return slices(cut + passage, to);
        }
        const round = Math.PI * (from + to);
        const cuts = lengths(random, 0, 1, Math.min(0.3, smallest / round), Math.min(0.45, largest / round));
        const start = random();
        const part = (cell: number) => cuts.findIndex((cut) => (turn(cell) + start) % 1 <= cut);
        const inside = ring(from, to);
        cuts.forEach((_, i) => add('room', inside.filter((cell) => part(cell) === i)));
      };
      const heart = Math.max(1.6, smallest / 2 + 0.3 + random() * 0.8);
      if (wide < heart + passage + 2) return grid.topology.straight ? fillIn(cells, add) : slices(0, wide);
      if (grid.topology.straight) {
        const square = (cell: number) => Math.max(...from(cell).map(Math.abs));
        const edge = heart + passage;
        add('room', cells.filter((cell) => square(cell) <= heart));
        add('hall', cells.filter((cell) => square(cell) > heart && square(cell) <= edge));
        // Four blocks, each along one side of that and past its corner, like the sails of a windmill.
        const hand = random() < 0.5 ? 1 : -1;
        const sails = [[1, 0], [0, 1], [-1, 0], [0, -1]];
        for (const [x, y] of sails) fillIn(cells.filter((cell) => from(cell)[0] * x + from(cell)[1] * y > edge && hand * (from(cell)[1] * x - from(cell)[0] * y) > -edge), add);
        return;
      }
      add('room', ring(-1, heart));
      add('hall', ring(heart, heart + passage));
      slices(heart + passage, wide);
    },
  };
}

/** A waterfront: a town as far as the quay, and then piers, with ships and boats moored along them. */
function quay(work: Work): Drawn {
  const { grid, random, settings } = work;
  const down = random() < 0.7 ? grid.width >= grid.height * 0.8 : grid.width > grid.height * 1.25;
  const spine = spineOf(grid, down);
  const { length, along, aside } = spine;
  const backwards = random() < 0.5;
  /** How far a cell is from the landward side, and how far along the shore. */
  const out = (cell: number) => (backwards ? length - along(cell) : along(cell));
  const shoreline = spine.half * 2;
  const shore = (cell: number) => aside(cell) + shoreline / 2;
  const land = Math.max(3, Math.round(length * (0.4 + random() * 0.12)));
  const wide = settings.passage;
  const sea = length - land - 1;

  const all = [...Array(grid.cells).keys()];
  // Whatever's over the water, none of it on top of the rest.
  const afloat: { what: 'pier' | 'ship'; cells: readonly number[] }[] = [];
  const taken = new Set<number>();
  const moor = (what: 'pier' | 'ship', has: (cell: number) => boolean) => {
    const cells = all.filter((cell) => out(cell) > land && !taken.has(cell) && has(cell));
    if (cells.length === 0 || (what === 'ship' && (cells.length < 6 || flood(grid, cells[0], (cell) => cells.includes(cell)).length < cells.length))) return;
    for (const cell of cells) taken.add(cell);
    afloat.push({ what, cells });
  };
  if (sea >= 5) {
    const gap = 12 - 5 * (settings.crowded / 100);
    for (let at = gap * (0.35 + random() * 0.4); at < shoreline - 2; at += gap * (0.85 + random() * 0.5)) {
      const [middle, reach] = [Math.round(at) + (wide % 2) / 2, land + sea * (0.5 + random() * 0.4)];
      const pier = wide / 2;
      const off = (cell: number) => shore(cell) - middle;
      moor('pier', (cell) => Math.abs(off(cell)) <= pier && out(cell) <= reach);
      for (const hand of [-1, 1]) {
        const [beam, long] = [(3 + randomInt(random, 3)) / 2, Math.min(reach - land - 1.5, 5 + random() * 7)];
        const [from, to] = [land + 1.6, land + 1.6 + long];
        const line = hand * (pier + beam);
        if (long < 3.5 || random() > 0.4 + settings.crowded / 250 || Math.abs(middle + line - shoreline / 2) + beam > shoreline / 2 - 1) continue;
        moor('ship', (cell) => {
          const at = (out(cell) - from) / (to - from);
          return at >= 0 && at <= 1 && Math.abs(off(cell) - line) <= beam * (at > 0.5 ? Math.cos((at - 0.5) * Math.PI) ** 0.6 : 1);
        });
      }
    }
  }
  const street = shoreline * (0.3 + random() * 0.4);
  const gates = all.filter((cell) => isAtRim(grid, cell) && out(cell) < 1.2);
  return {
    within: (cell) => out(cell) <= land || taken.has(cell),
    front: gates.length > 0 ? gates.reduce((best, cell) => (Math.abs(shore(cell) - street) < Math.abs(shore(best) - street) ? cell : best)) : undefined,
    lay: (cells, add, fillIn) => {
      const ashore = cells.filter((cell) => out(cell) <= land);
      const front = Math.max(1, Math.min(wide + 1, land / 4));
      add('hall', ashore.filter((cell) => out(cell) > land - front || Math.abs(shore(cell) - street) <= Math.max(0.5, wide / 2)));
      for (const { what, cells } of afloat) add(what, cells);
      for (const hand of [-1, 1]) fillIn(ashore.filter((cell) => out(cell) <= land - front && Math.abs(shore(cell) - street) > Math.max(0.5, wide / 2) && Math.sign(shore(cell) - street) === hand), add);
    },
  };
}

export const PLANS: Record<Plan, (work: Work) => Drawn> = { matching, hull, round, quay };
