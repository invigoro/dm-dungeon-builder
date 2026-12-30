/** Laying water, rubble and the like over the floor, without cutting anywhere off. */
import { groundCode, NONE, SOLID } from '../dungeon';
import { isShut, isWalkable } from '../paths';
import { randomInt, shuffled } from '../../kit/rng';
import { areasOf, findWay } from './dig';
import { hills } from './noise';
import type { Preset } from './settings';
import { apart, around, eachEdge, flood, FLOOR, isAtRim, PLANKS, type Work } from './work';

/** Where the players will be standing: the way in, and wherever a way comes out. */
const standing = ({ wayIn, before }: Work) => new Set([wayIn, ...before.pins.filter((pin) => pin.kind === 'way').map((pin) => pin.cell)]);

/** Puts down each of a preset's features, on whatever's free. */
export function layGround(work: Work, { features, floor, plan }: Pick<Preset, 'features' | 'floor' | 'plan'>): void {
  const { grid, settings, random, cells, ground, roomAt, before, whole } = work;
  const plain = floor ? groundCode(floor) : FLOOR;
  // Piers and ships are part of how a waterfront's laid out, so their planks stay down.
  const isDeck = (cell: number) => plan === 'quay' && (ground[cell] === PLANKS || (!whole && before.ground[cell] === PLANKS));
  const decks = new Set(cells.filter((cell) => ground[cell] !== SOLID && isDeck(cell)));
  for (const cell of cells) if (ground[cell] !== SOLID) ground[cell] = decks.has(cell) ? PLANKS : plain;
  const much = settings.rough / 50;
  if (much === 0) return;

  // Doorways, the way in, and stairs are left clear.
  const stood = standing(work);
  const clear = new Set(stood);
  eachEdge(work, (edge, cell, other) => {
    if (work.edges[edge] !== NONE || roomAt[cell] !== roomAt[other]) clear.add(cell).add(other);
  });
  // A room's never mostly something that can't be walked on.
  const left = new Map<number, number>();
  for (const room of roomAt) if (room !== 0) left.set(room, (left.get(room) ?? 0) + 0.5);
  const put = (cell: number, code: number, doorways = false) => {
    if (cell < 0 || !work.free[cell] || ground[cell] === SOLID || (!doorways && clear.has(cell)) || stood.has(cell) || decks.has(cell)) return;
    if (!isWalkable(code)) {
      const spare = left.get(roomAt[cell]) ?? Infinity;
      if (spare < 1) return;
      left.set(roomAt[cell], spare - Number(isWalkable(ground[cell])));
    }
    ground[cell] = code;
  };

  for (const { ground: name, how, amount, heart } of features) {
    const code = groundCode(name);
    if (how === 'patches') {
      const height = hills(grid, random, 1);
      for (const cell of cells) if (height[cell] < amount * much * 0.3) put(cell, code);
    } else if (how === 'pools') {
      const open = cells.filter((cell) => ground[cell] !== SOLID && roomAt[cell] !== 0);
      const edge = hills(grid, random, 1);
      const count = amount * much * (cells.length / 220);
      for (let pool = Math.floor(count) + Number(random() < count % 1); pool > 0 && open.length > 0; pool--) {
        const middle = open[randomInt(random, open.length)];
        const wide = 1.2 + random() * 2.6;
        const cells = flood(grid, middle, (cell) => roomAt[cell] === roomAt[middle] && ground[cell] !== SOLID && apart(grid, middle, cell) < wide * (0.6 + 0.7 * edge[cell]));
        for (const cell of cells) put(cell, code);
        if (!heart) continue;
        const pooled = new Set(cells.filter((cell) => ground[cell] === code));
        for (const cell of pooled) if (around(grid, cell).every((beside) => pooled.has(beside))) put(cell, groundCode(heart));
      }
    } else if (how === 'channels') {
      const height = hills(grid, random, 2);
      // Under the doors as well, so that it runs on.
      for (const cell of cells) if (roomAt[cell] === 0 && height[cell] < amount * much && isMiddle(work, cell)) put(cell, code, true);
    } else if (random() < amount * much) river(work, code, put);
  }
  bridge(work);
}

/** Whether a passage's floor goes on all round a cell, with somewhere to walk on either side of it. */
function isMiddle({ grid, ground, edges }: Work, cell: number): boolean {
  for (let side = 0; side < grid.sides; side++) {
    const beside = grid.across(cell, side);
    if (beside < 0 || ground[beside] === SOLID || isShut(edges[grid.edge(cell, side)])) return false;
  }
  return true;
}

/** Runs from one side of the level to another. Where it meets rock it goes under it. */
function river(work: Work, code: number, put: (cell: number, code: number, doorways: boolean) => void): void {
  const { grid, random, cells, ground } = work;
  const rim = shuffled(cells.filter((cell) => isAtRim(grid, cell)), random);
  if (rim.length < 2) return;
  const from = rim[0];
  const to = rim.slice(1, 30).reduce((best, cell) => (apart(grid, from, cell) > apart(grid, from, best) ? cell : best));
  const height = hills(grid, random, 3);
  const way = findWay(work, { from: [from], to: (cell) => cell === to, anywhere: true, enter: (cell) => 0.5 + height[cell] * 6 + (ground[cell] === SOLID ? 1.5 : 0) });
  const wide = random() < 0.5;
  for (const cell of way ?? []) {
    put(cell, code, true);
    if (wide) for (const side of [0, 1]) put(grid.across(cell, side), code, true);
  }
}

/** Sinks scraps of dry land that aren't worth reaching. Whatever's still cut off is joined up afterwards, by planks. */
function bridge(work: Work): void {
  const { grid, ground, free, roomAt } = work;
  const stood = standing(work);
  for (const area of areasOf(work).areas) {
    if (area.length > 2 || area.some((cell) => stood.has(cell)) || area.some((cell) => !free[cell])) continue;
    const round = around(grid, area[0]).find((beside) => free[beside] && ground[beside] !== SOLID && !isWalkable(ground[beside]));
    // A room always keeps somewhere to stand.
    const last = area.some((cell) => roomAt[cell] !== 0 && !roomAt.some((room, other) => room === roomAt[cell] && !area.includes(other) && isWalkable(ground[other])));
    if (round !== undefined && !last) for (const cell of area) ground[cell] = ground[round];
  }
}
