/** Which part of the map shows, and how large: panning and zooming. */
import { CELL, type Point } from '../../engine/topology/topology';

export interface View {
  /** The point of the map at the window's top left, in map units. */
  x: number;
  y: number;
  /** Pixels to a map unit. */
  scale: number;
}

/** A size, of the map or of its window. */
export interface Box {
  width: number;
  height: number;
}

export const CLOSEST = 3;
export const FARTHEST = 0.04;
/** How much of the map always shows, in pixels, so that it can't be lost off the side. */
const KEPT = 60;

const within = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/**
 * How large the numbers and pins on the map are, in map units: a readable size on the screen as the
 * map gets smaller, up to a cell or two.
 */
export const markSize = (scale: number) => Math.min(Math.max(15, 12 / scale), CELL * 1.6);
/** How far a pin reaches from its middle, each way, at a size. */
export const badgeReach = (size: number) => size * 0.92;

/** Where a mark goes so that it's clear of another beside it: pushed straight away from it, if they'd overlap at this size. */
export function clearOf(at: Point, other: Point | null, size: number): Point {
  if (!other) return at;
  const [dx, dy] = [at.x - other.x, at.y - other.y];
  const [apart, clear] = [Math.hypot(dx, dy), size * 1.75];
  if (apart >= clear) return at;
  return apart === 0 ? { x: at.x, y: at.y + clear } : { x: other.x + (dx / apart) * clear, y: other.y + (dy / apart) * clear };
}

/** The point of the map under a point of the window. */
export const toMap = (view: View, { x, y }: Point): Point => ({ x: view.x + x / view.scale, y: view.y + y / view.scale });

/** A view moved so that some of the map shows. */
export function held(view: View, map: Box, box: Box): View {
  if (box.width === 0 || box.height === 0) return view;
  const kept = KEPT / view.scale;
  return {
    scale: view.scale,
    x: within(view.x, kept - box.width / view.scale, map.width - kept),
    y: within(view.y, kept - box.height / view.scale, map.height - kept),
  };
}

/** The view after the map's been dragged by so many pixels. */
export const pan = (view: View, dx: number, dy: number): View => ({ ...view, x: view.x - dx / view.scale, y: view.y - dy / view.scale });

/** The view closer or farther, keeping whatever's under a point of the window where it is. */
export function zoom(view: View, at: Point, by: number): View {
  const scale = within(view.scale * by, FARTHEST, CLOSEST);
  const { x, y } = toMap(view, at);
  return { scale, x: x - at.x / scale, y: y - at.y / scale };
}

/** The view that shows the whole map, in the middle of the window. */
export function fit(map: Box, box: Box, margin = 16): View {
  if (box.width === 0 || box.height === 0) return { x: 0, y: 0, scale: 1 };
  const scale = within(Math.min((box.width - margin * 2) / map.width, (box.height - margin * 2) / map.height), FARTHEST, CLOSEST);
  return { scale, x: (map.width - box.width / scale) / 2, y: (map.height - box.height / scale) / 2 };
}

/** The view with a point of the map in the middle of the window, close enough to see its cells. */
export function centred(view: View, point: Point, box: Box): View {
  const scale = Math.max(view.scale, 0.5);
  return { scale, x: point.x - box.width / scale / 2, y: point.y - box.height / scale / 2 };
}
