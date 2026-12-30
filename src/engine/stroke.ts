/**
 * What each tool does to a level as it's dragged across the map. A stroke remembers the level it
 * started from and everywhere it's been, so that dragging back over a block makes it smaller again,
 * and the whole stroke is undone at once.
 */
import { edgeCode, isDoor, type Edge, type Ground, type Level, SOLID, withRooms } from './dungeon';
import { addPin, addRoom, assignRoom, drawBlock, lock, movePin, newPinId, newRoomId, paint, setEdges, setWayIn, toggleOpens, type BlockOptions } from './edit';
import { areaRound } from './paths';
import { pinAt, type Pin, type PinKind } from './pins';
import { gridOf, type Grid } from './topology/grid';
import { CELL, type Point } from './topology/topology';

/** What a tool's set to do. */
export type Action =
  | { tool: 'paint'; ground: Ground }
  | ({ tool: 'block' } & BlockOptions)
  | { tool: 'edge'; edge: Edge }
  /** Makes the area under it a room. */
  | { tool: 'area' }
  /** Puts cells in a room, or takes them out of any, with 0. */
  | { tool: 'assign'; room: number }
  /** Locks a block and the rooms it touches, or lets them go. */
  | { tool: 'lock'; locked: boolean }
  /** Marks out a block to reroll. That's done once the stroke's finished, as it's random. */
  | { tool: 'reroll' }
  /** Makes a cell the way in, or stops it being. */
  | { tool: 'way-in' }
  /** Puts a new pin in a cell, or a copy of another. */
  | { tool: 'pin'; from: PinKind | Pin }
  /** Carries a pin to another cell. */
  | { tool: 'move-pin'; pin: number }
  /** Says a pin opens the door under it, or that it doesn't. */
  | { tool: 'opens'; pin: number };

/** The tools that are dragged from one corner of a block to another. */
const BLOCKS: ReadonlySet<Action['tool']> = new Set(['block', 'lock', 'reroll']);
/** The tools that act on the one cell where they're let go. */
const SINGLE: ReadonlySet<Action['tool']> = new Set(['way-in', 'pin', 'move-pin']);

export interface Stroke {
  action: Action;
  /** The level as it was before the stroke. */
  before: Level;
  /** Where the stroke's got to. */
  at: Point;
  /** The cells it's crossed, the first one first, or for a block, the two it's dragged between. */
  cells: readonly number[];
  /** The edges it's crossed. */
  edges: readonly number[];
  /** What it puts on them: nothing, when it started on an edge that already had what it puts up. */
  edge: Edge;
}

/** How near an edge the pointer must be to mean it, in map units. */
const NEAR = CELL * 0.36;
/** While dragging, it must be nearer, and clear of the corners, so that going along a wall doesn't catch the ones that meet it. */
const NEAR_DRAGGING = CELL * 0.22;
const CLEAR = CELL * 0.27;

/** The edge a point means, if it's near one that something can go on; or -1. */
export function edgeNear(level: Level, point: Point, dragging = false): number {
  const grid = gridOf(level);
  const cell = grid.at(point);
  if (cell < 0 || level.ground[cell] === SOLID) return -1;
  const { side, distance, next } = grid.nearestSide(cell, point);
  if (distance > (dragging ? NEAR_DRAGGING : NEAR) || (dragging && next < CLEAR)) return -1;
  const other = grid.across(cell, side);
  return other >= 0 && level.ground[other] !== SOLID ? grid.edge(cell, side) : -1;
}

/** The door a point means, or -1. */
export function doorNear(level: Level, point: Point): number {
  const edge = edgeNear(level, point);
  return edge >= 0 && isDoor(level.edges[edge]) ? edge : -1;
}

/** Points along the way from one to another, close enough that no cell between them is missed. */
function* along(from: Point, to: Point): Generator<Point> {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (CELL / 5)));
  for (let i = 1; i <= steps; i++) yield { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps };
}

/** Starts a stroke, or gives null where the tool can't. */
export function begin(level: Level, action: Action, at: Point): Stroke | null {
  const cell = gridOf(level).at(at);
  if (cell < 0) return null;
  const stroke: Stroke = { action, before: level, at, cells: [cell], edges: [], edge: 'none' };
  if (action.tool === 'opens') {
    const door = doorNear(level, at);
    return door < 0 ? null : { ...stroke, edges: [door] };
  }
  if (action.tool !== 'edge') return stroke;
  const edge = edgeNear(level, at);
  // It can start in the open, and catch the first edge it comes to.
  if (edge < 0) return { ...stroke, edge: action.edge };
  return { ...stroke, edges: [edge], edge: level.edges[edge] === edgeCode(action.edge) ? 'none' : action.edge };
}

/** Carries a stroke on to another point. */
export function extend(stroke: Stroke, to: Point): Stroke {
  const grid: Grid = gridOf(stroke.before);
  const { tool } = stroke.action;
  if (tool === 'area' || tool === 'opens') return { ...stroke, at: to };
  if (SINGLE.has(tool)) {
    const cell = grid.at(to);
    // There's one pin to a cell, so one that's being carried stops short of another.
    const free = cell >= 0 && (tool === 'way-in' || !pinAt(stroke.before, cell));
    return { ...stroke, at: to, cells: [free ? cell : stroke.cells[0]] };
  }
  if (BLOCKS.has(tool)) {
    const cell = grid.at(to);
    return cell < 0 ? { ...stroke, at: to } : { ...stroke, at: to, cells: [stroke.cells[0], cell] };
  }
  const found = new Set(tool === 'edge' ? stroke.edges : stroke.cells);
  for (const point of along(stroke.at, to)) {
    const each = tool === 'edge' ? edgeNear(stroke.before, point, true) : grid.at(point);
    if (each >= 0) found.add(each);
  }
  return { ...stroke, at: to, [tool === 'edge' ? 'edges' : 'cells']: [...found] };
}

/** The cells a block stroke covers. */
export const blockOf = ({ before, cells }: Stroke): number[] => gridOf(before).block(cells[0], cells.at(-1)!);

/** The level as the stroke leaves it, and the room or the pin it made, or 0. */
export function finish(stroke: Stroke): { level: Level; room: number; pin: number } {
  const { action, before, cells, edges } = stroke;
  const made = (level: Level) => ({ level, room: level.rooms.some((room) => room.id === newRoomId(before)) ? newRoomId(before) : 0, pin: 0 });
  switch (action.tool) {
    case 'paint':
      return { level: paint(before, cells, action.ground), room: 0, pin: 0 };
    case 'block':
      return made(drawBlock(before, blockOf(stroke), action));
    case 'edge':
      return { level: setEdges(before, edges, stroke.edge), room: 0, pin: 0 };
    case 'area':
      return made(addRoom(before, areaRound(before, cells[0])));
    case 'assign':
      return { level: assignRoom(before, cells, action.room), room: 0, pin: 0 };
    case 'lock':
      return { level: lock(before, withRooms(before, blockOf(stroke)), action.locked), room: 0, pin: 0 };
    case 'way-in':
      return { level: setWayIn(before, cells[0] === before.wayIn ? -1 : cells[0]), room: 0, pin: 0 };
    case 'reroll':
      return { level: before, room: 0, pin: 0 };
    case 'pin': {
      const level = addPin(before, cells[0], action.from);
      return { level, room: 0, pin: level === before ? 0 : newPinId(before) };
    }
    case 'move-pin':
      return { level: movePin(before, action.pin, cells[0]), room: 0, pin: 0 };
    case 'opens':
      return { level: toggleOpens(before, action.pin, edges[0]), room: 0, pin: 0 };
  }
}
