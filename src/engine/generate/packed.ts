/** Packed rooms: a building split again and again, with only a wall between one room and the next. */
import { edgeCode, SOLID } from '../dungeon';
import { randomInt, shuffled } from '../../kit/rng';
import { findWay } from './dig';
import { PLANS, type Add, type What } from './plans';
import type { Preset } from './settings';
import { apart, around, eachEdge, flood, FLOOR, isAtRim, makeRoom, openUp, PLANKS, WALL, wallOff, type Work } from './work';

const WINDOW = edgeCode('window');

interface Part {
  what: What;
  cells: number[];
}

/** A preset can have a plan of its own, for a whole level. Part of one is only filled in again. */
export function packed(work: Work, _: unknown, { plan: name }: Pick<Preset, 'plan'>): void {
  const { grid, random, settings, cells, before, whole } = work;
  const plan = whole && name ? PLANS[name](work) : null;
  const building = new Set(whole ? cells.filter(plan?.within ?? within(work)) : cells.filter((cell) => before.ground[cell] !== SOLID));
  // An area with nothing in it yet is built on all over.
  if (building.size === 0) for (const cell of cells) building.add(cell);
  if (building.size === 0) return;

  const partAt = new Int32Array(grid.cells).fill(-1);
  const parts: Part[] = [];
  const add: Add = (what, cells) => {
    const part: Part = { what, cells: [] };
    for (const cell of cells) {
      if (!building.has(cell) || partAt[cell] >= 0) continue;
      partAt[cell] = parts.length;
      part.cells.push(cell);
    }
    if (part.cells.length > 0) parts.push(part);
  };

  // However big it is, it's never split into more rooms than can be numbered.
  const smallest = Math.max(settings.smallest, Math.ceil(Math.sqrt(building.size / 300)));
  const largest = Math.max(settings.largest, smallest * 2 - 1);
  const fillIn = (cells: readonly number[], add: Add) => (grid.topology.straight ? split(work, cells, smallest, largest, add) : grow(work, cells, smallest, largest, add));

  const [width, height] = [grid.width, grid.height];
  const across = Math.min(width, height);
  if (plan) {
    plan.lay([...building], add, fillIn);
    work.front = plan.front ?? -1;
  } else if (whole && across >= 20) {
    if (random() < 0.8) for (const tower of towers(work)) add('room', tower.filter((cell) => work.free[cell] && (building.add(cell), true)));
    if (random() < 0.85) {
      const share = () => 0.34 - 0.14 * (settings.crowded / 100) + random() * 0.08;
      const [w, h] = [Math.round(width * share()), Math.round(height * share())];
      add('court', grid.footprint(Math.round((width - w) / 2), Math.round((height - h) / 2), w, h) ?? []);
    }
  }
  fillIn([...building].filter((cell) => partAt[cell] < 0), add);

  const decks = parts.flatMap(({ what, cells }) => (what === 'pier' || what === 'ship' ? [...cells] : []));
  const tidied = tidy(work, parts, Math.max(3, (smallest * smallest) / 2));
  for (const { what, cells } of tidied) {
    if (isHall(what)) for (const cell of cells) work.ground[cell] = FLOOR;
    else makeRoom(work, cells);
  }
  for (const cell of decks) work.ground[cell] = PLANKS;
  wallOff(work);
  openDoorways(work, tidied, plan?.match);
  if (settings.fallen > 0) knockDown(work);
}

const isHall = (what: What) => what === 'hall' || what === 'pier';

/** Whether a cell's inside the building, when there's a whole level to put it in: clear of the edge, with a corner missing here and there. */
function within({ grid, random, settings }: Work): (cell: number) => boolean {
  const { width, height } = grid;
  const clear = Math.min(width, height) >= 20 ? 3 : Math.min(width, height) >= 10 ? 1 : 0;
  const bites = [0, 1, 2, 3].map(() => (random() < 0.7 * (1 - settings.crowded / 100) ? [width * (0.15 + random() * 0.2), height * (0.15 + random() * 0.2)] : [0, 0]));
  return (cell) => {
    const [column, row] = grid.place(cell);
    const [right, below] = [width - 1 - column, height - 1 - row];
    if (Math.min(column, row, right, below) < clear) return false;
    const corners = [
      [column, row],
      [right, row],
      [right, below],
      [column, below],
    ];
    return corners.every(([over, down], i) => over - clear >= bites[i][0] || down - clear >= bites[i][1]);
  };
}

/** Round towers at the corners. */
function towers({ grid, random }: Work): number[][] {
  const { width, height } = grid;
  const size = Math.min(3.4, 1.6 + Math.min(width, height) / 40 + random() * 0.8);
  const inset = 3 + Math.floor(size / 2);
  const corners = [grid.cell(inset, inset), grid.cell(width - 1 - inset, inset), grid.cell(width - 1 - inset, height - 1 - inset), grid.cell(inset, height - 1 - inset)];
  return corners.map((corner) => flood(grid, corner, (cell) => apart(grid, corner, cell) <= size && !isAtRim(grid, cell)));
}

/** Splits columns and rows in two, and each half again, until they're the size of rooms. Now and then a hall's left between two halves. */
function split({ grid, random, settings }: Work, cells: readonly number[], smallest: number, largest: number, add: Add): void {
  const places = cells.map((cell) => grid.place(cell));
  const ends = (axis: 0 | 1) => [Math.min(...places.map((place) => place[axis])), Math.max(...places.map((place) => place[axis]))];
  if (cells.length === 0) return;
  const [[left, right], [top, bottom]] = [ends(0), ends(1)];
  const rectangle = function* (x: number, y: number, w: number, h: number) {
    for (let row = y; row < y + h; row++) for (let column = x; column < x + w; column++) yield grid.cell(column, row);
  };
  const halve = (x: number, y: number, w: number, h: number) => {
    const [canAcross, canDown] = [w >= smallest * 2, h >= smallest * 2];
    const small = w <= largest && h <= largest;
    if ((!canAcross && !canDown) || (small && random() < 0.65)) return add('room', rectangle(x, y, w, h));
    const acrossIt = canAcross && (!canDown || w > h * 1.25 || (h <= w * 1.25 && random() < 0.5));
    const length = acrossIt ? w : h;
    const hall = length > largest * 1.4 && length >= smallest * 2 + settings.passage && random() < 0.8 ? settings.passage : 0;
    const spare = length - hall - smallest * 2;
    const first = smallest + Math.floor(((random() + random()) / 2) * (spare + 1));
    if (acrossIt) {
      if (hall) add('hall', rectangle(x + first, y, hall, h));
      halve(x, y, first, h);
      halve(x + first + hall, y, w - first - hall, h);
    } else {
      if (hall) add('hall', rectangle(x, y + first, w, hall));
      halve(x, y, w, first);
      halve(x, y + first + hall, w, h - first - hall);
    }
  };
  halve(left, top, right - left + 1, bottom - top + 1);
}

/** Grows rooms from their middles until they meet, where rectangles wouldn't fit together, after running a hall or two through. */
function grow(work: Work, cells: readonly number[], smallest: number, largest: number, add: Add): void {
  const { grid, random, settings } = work;
  const inside = new Set(cells);
  if (Math.sqrt(cells.length) > largest * 1.6) {
    const edge = cells.filter((cell) => around(grid, cell).some((beside) => !inside.has(beside)));
    for (let halls = 1 + Math.floor(Math.sqrt(cells.length) / 22); halls > 0; halls--) {
      const from = edge[randomInt(random, edge.length)];
      const to = edge.reduce((best, cell) => (apart(grid, from, cell) * (0.8 + random() * 0.2) > apart(grid, from, best) ? cell : best), from);
      const way = findWay(work, { from: [from], to: (cell) => cell === to, toward: to, enter: (cell) => (inside.has(cell) ? 1 : Infinity), turn: 1.5 });
      if (way) add('hall', settings.passage > 1 ? way.flatMap((cell) => [cell, grid.across(cell, 0)]) : way);
    }
  }
  const middles: number[] = [];
  for (const cell of shuffled(cells, random)) {
    const size = smallest + random() * Math.max(1, largest - smallest) * 0.6;
    if (middles.every((middle) => apart(grid, middle, cell) >= size)) middles.push(cell);
  }
  const rooms: number[][] = middles.map(() => []);
  for (const cell of cells) {
    let nearest = 0;
    for (let i = 1; i < middles.length; i++) if (apart(grid, middles[i], cell) < apart(grid, middles[nearest], cell)) nearest = i;
    rooms[nearest]?.push(cell);
  }
  for (const room of rooms) add('room', room);
}

/** The parts with each in one piece, and scraps too small to be rooms given to whatever they touch most. */
function tidy({ grid }: Work, parts: readonly Part[], least: number): Part[] {
  const at = new Map<number, Part>();
  const pieces: Part[] = [];
  for (const { what, cells } of parts) {
    const left = new Set(cells);
    for (const cell of cells) {
      if (!left.has(cell)) continue;
      const piece: Part = { what, cells: flood(grid, cell, (next) => left.has(next)) };
      for (const each of piece.cells) {
        left.delete(each);
        at.set(each, piece);
      }
      pieces.push(piece);
    }
  }
  const join = (piece: Part, into: Part) => {
    for (const cell of piece.cells) {
      at.set(cell, into);
      into.cells.push(cell);
    }
    piece.cells = [];
  };
  const beside = (piece: Part) => {
    const touching = new Map<Part, number>();
    for (const cell of piece.cells) {
      for (const next of around(grid, cell)) {
        const other = at.get(next);
        if (other && other !== piece) touching.set(other, (touching.get(other) ?? 0) + 1);
      }
    }
    return [...touching].sort(([, one], [, other]) => other - one).map(([part]) => part);
  };
  // Halls that touch are one hall.
  for (const piece of pieces) if (isHall(piece.what)) for (const other of beside(piece)) if (isHall(other.what)) join(other, piece);
  for (const piece of [...pieces].sort((one, other) => one.cells.length - other.cells.length)) {
    if (piece.cells.length === 0 || piece.cells.length >= least || piece.what === 'court' || piece.what === 'ship') continue;
    const [into] = beside(piece).filter((part) => part.what !== 'court' && part.what !== 'ship');
    if (into) join(piece, into);
  }
  return pieces.filter((piece) => piece.cells.length > 0);
}

/**
 * Opens a doorway between enough of the parts to join them all, by way of halls where it can, and a few more for ways round.
 * Where two sides are alike, so are their doorways.
 */
function openDoorways(work: Work, parts: readonly Part[], match?: (cell: number) => number): void {
  const { grid, random, settings, edges, openings } = work;
  const at = new Map<number, number>();
  parts.forEach(({ cells }, i) => cells.forEach((cell) => at.set(cell, i)));
  const shared = new Map<number, number[]>();
  eachEdge(work, (edge, cell, other) => {
    const [one, two] = [at.get(cell), at.get(other)];
    if (one === undefined || two === undefined || one === two) return;
    const pair = Math.min(one, two) * parts.length + Math.max(one, two);
    const between = shared.get(pair);
    if (between) between.push(edge);
    else shared.set(pair, [edge]);
  });
  const pairs = [...shared].map(([pair, between]) => {
    const [one, two] = [Math.floor(pair / parts.length), pair % parts.length];
    const kinds = [parts[one].what, parts[two].what];
    const dear = kinds.some(isHall) ? 0 : kinds.includes('court') ? 1.5 : kinds.includes('ship') ? 6 : 2;
    return { one, two, between, hall: dear === 0, cost: dear + random() * 2 };
  });
  const group = parts.map((_, i) => i);
  const groupOf = (part: number): number => (group[part] === part ? part : (group[part] = groupOf(group[part])));
  for (const { one, two, between, hall } of pairs.sort((a, b) => a.cost - b.cost)) {
    const joined = groupOf(one) === groupOf(two);
    if (joined && random() * 100 >= settings.loops * (hall ? 0.4 : 0.25)) continue;
    group[groupOf(one)] = groupOf(two);
    const edge = middling(work, between, match ? 0 : 0.8);
    openUp(work, edge);
    if (!match) continue;
    const { cell, other } = grid.edgeAt(edge);
    const [here, there] = [match(cell), match(other)];
    const [side] = Array.from({ length: grid.sides }, (_, side) => side).filter((side) => here >= 0 && grid.across(here, side) === there);
    const [its, beyond] = [at.get(here), at.get(there)];
    if (side === undefined || its === undefined || beyond === undefined || its === beyond) continue;
    group[groupOf(its)] = groupOf(beyond);
    openUp(work, grid.edge(here, side));
  }

  // Windows on to a courtyard.
  parts.forEach(({ what }, i) => {
    if (what !== 'court') return;
    for (const { one, two, between } of pairs) {
      if (one !== i && two !== i) continue;
      for (const edge of between) {
        const { cell, other } = grid.edgeAt(edge);
        const byDoor = [cell, other].some((each) => Array.from({ length: grid.sides }, (_, side) => grid.edge(each, side)).some((edge) => openings.has(edge) && isBetween(work, edge)));
        if (edges[edge] === WALL && !byDoor && random() < 0.3) edges[edge] = WINDOW;
      }
    }
  });
}

/** Whether an edge is between one room and another, or a room and a passage. */
const isBetween = ({ grid, roomAt }: Work, edge: number) => {
  const { cell, other } = grid.edgeAt(edge);
  return other >= 0 && roomAt[cell] !== roomAt[other];
};

/** Breaks holes in the walls, here and there, that go through whatever stands within a step or two. */
function knockDown(work: Work): void {
  const { grid, random, settings, cells, free, ground } = work;
  const open = cells.filter((cell) => ground[cell] !== SOLID);
  for (let holes = Math.round((settings.fallen / 100) * (open.length / 28)); holes > 0; holes--) {
    const middle = open[randomInt(random, open.length)];
    const wide = 1 + random() * 1.6;
    const near = new Set(flood(grid, middle, (cell) => free[cell] === 1 && ground[cell] !== SOLID && apart(grid, middle, cell) <= wide));
    for (const cell of near) for (let side = 0; side < grid.sides / 2; side++) if (near.has(grid.across(cell, side))) openUp(work, grid.edge(cell, side));
  }
}

/** An edge near the middle of some, give or take. */
function middling({ grid, random }: Work, edges: readonly number[], stray: number): number {
  const points = edges.map((edge) => {
    const { cell, side } = grid.edgeAt(edge);
    const [from, to] = grid.side(cell, side);
    return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  });
  const [x, y] = [points.reduce((sum, point) => sum + point.x, 0) / points.length, points.reduce((sum, point) => sum + point.y, 0) / points.length];
  const reach = Math.max(...points.map((point) => Math.hypot(point.x - x, point.y - y)));
  const off = points.map((point) => Math.hypot(point.x - x, point.y - y) + random() * reach * stray);
  return edges[off.indexOf(Math.min(...off))];
}
