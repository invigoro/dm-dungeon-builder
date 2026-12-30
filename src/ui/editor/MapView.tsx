import { memo, useCallback, useEffect, useMemo, useRef, type PointerEvent, type TouchEvent } from 'react';
import { isDoor, type Level } from '../../engine/dungeon';
import type { Solid } from '../../engine/generate/settings';
import { pinOf, type Leads } from '../../engine/pins';
import { roomPlaces } from '../../engine/rooms';
import { gridOf } from '../../engine/topology/grid';
import { CELL, type Point } from '../../engine/topology/topology';
import { cellsPath, edgePaths, groundPaths, openPath, sidesPath } from './drawing';
import { Pins } from './Pins';
import { clearOf, held, markSize, pan, toMap, zoom, type Box, type View } from './view';

interface MapViewProps {
  /** The level as it's to be drawn, any stroke in progress and all. */
  level: Level;
  view: View;
  onView(change: (view: View) => View): void;
  /** How big the map's window is, when it's first known and whenever it changes. */
  onBox(box: Box): void;
  /** Another level to show faintly through this one, or null. */
  behind: Level | null;
  /** Where the pins that join this level to another go. */
  leads: Leads;
  /** What solid cells look like. */
  solid: Solid;
  /** Whether to show which cells are locked. */
  showLocks: boolean;
  /** The room picked out, or 0. */
  selected: number;
  /** The pin picked out, or 0, whose doors are picked out too. */
  selectedPin: number;
  /** The pins being looked for, or null when none are in particular. */
  found: ReadonlySet<number> | null;
  /** Something to draw over the map: where the pointer would act. */
  preview: string;
  /** Whether dragging moves the map, rather than drawing on it. */
  panning: boolean;
  /** A press while dragging moves the map. True if it's on a pin that can be carried, which the stroke that's begun then does. */
  onGrab(at: Point, touch: boolean): boolean;
  onOpenPin(id: number): void;
  /** A stroke: started, carried on, ended, or given up because a second finger came down. */
  onStart(at: Point): void;
  onMove(at: Point): void;
  onEnd(): void;
  onCancel(): void;
  /** A click that moved nothing, while dragging moves the map. */
  onTap(at: Point): void;
  /** The pointer over the map with nothing pressed, or null when it leaves. */
  onHover(at: Point | null): void;
}

/** How far a press can move and still be a click, in pixels. */
const STILL = 5;
/** The fewest pixels across a cell that its lines are worth drawing at. */
const FINEST = 7;

/** The map: drawn, dragged, zoomed and drawn on. */
export function MapView({ level, view, onView, onBox, behind, leads, solid, showLocks, selected, selectedPin, found, preview, panning, onGrab, onOpenPin, onStart, onMove, onEnd, onCancel, onTap, onHover }: MapViewProps) {
  const svg = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const doing = useRef<'nothing' | 'panning' | 'drawing' | 'carrying' | 'pinching'>('nothing');
  const moved = useRef(0);
  const { kind, width, height, ground, edges, roomAt, rooms, pins, locked, wayIn } = level;
  const { extent, topology } = gridOf(level);

  // Drawn again only when what they're made from changes, so that panning and zooming cost nothing.
  const open = useMemo(() => openPath(level), [kind, width, height, ground]);
  const grounds = useMemo(() => groundPaths(level), [kind, width, height, ground]);
  const onEdges = useMemo(() => edgePaths(level), [kind, width, height, edges]);
  const pinned = pins.map((pin) => pin.cell).join();
  /** Where each room's number goes, and the nearest thing it might be in the way of. */
  const places = useMemo(() => {
    const { centre } = gridOf(level);
    const marks = [...pins.map((pin) => pin.cell), ...(wayIn < 0 ? [] : [wayIn])].map(centre);
    return new Map(
      [...roomPlaces(level)].map(([room, { middle }]) => {
        const at = centre(middle);
        const far = (mark: Point) => Math.hypot(mark.x - at.x, mark.y - at.y);
        return [room, { at, near: marks.reduce<Point | null>((near, mark) => (near && far(near) <= far(mark) ? near : mark), null) }];
      }),
    );
  }, [kind, width, height, roomAt, wayIn, pinned]);
  const picked = useMemo(() => (selected === 0 ? '' : cellsPath(level, [...roomAt.keys()].filter((cell) => roomAt[cell] === selected))), [kind, width, height, roomAt, selected]);

  const opened = useMemo(() => sidesPath(level, pinOf(level, selectedPin)?.opens.filter((edge) => isDoor(edges[edge])) ?? []), [kind, width, height, edges, pins, selectedPin]);

  const locks = useMemo(() => (showLocks ? cellsPath(level, [...locked.keys()].filter((cell) => locked[cell])) : ''), [kind, width, height, locked, showLocks]);

  const layers = useMemo(
    () => (
      <>
        <rect className="solid" width={extent.width} height={extent.height} />
        <rect style={{ fill: `url(#solid-${solid})` }} width={extent.width} height={extent.height} />
        <path className="ground floor" d={open} />
        {grounds.map(({ ground, path }) => (
          <g key={ground}>
            <path className={`ground ${ground}`} d={path} />
            <path style={{ fill: `url(#ground-${ground})` }} d={path} />
          </g>
        ))}
      </>
    ),
    [open, grounds, solid, extent.width, extent.height],
  );
  const lines = useMemo(() => <path style={{ fill: 'url(#grid-lines)' }} d={open} />, [open]);
  const walls = useMemo(
    () => (
      <>
        <path className="walls" d={open} />
        <path className="walls" d={onEdges.walls} />
        <path className="leaves" d={onEdges.leaves} />
        <path className="marks" d={onEdges.marks} />
        <path className="dots" d={onEdges.dots} />
      </>
    ),
    [open, onEdges],
  );

  const box = useRef<Box>({ width: 0, height: 0 });
  const measured = useRef(onBox);
  measured.current = onBox;
  useEffect(() => {
    const element = svg.current!;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width === box.current.width && height === box.current.height) return;
      box.current = { width, height };
      measured.current(box.current);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const move = (change: (view: View) => View) => onView((view) => held(change(view), extent, box.current));
  const moveBy = useRef(move);
  moveBy.current = move;

  // React listens to wheels passively, which can't stop the page from zooming too.
  useEffect(() => {
    const element = svg.current!;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const at = placeOf(event);
      const turned = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      // A trackpad's pinch comes as small turns with Ctrl held.
      moveBy.current((view) => zoom(view, at, Math.exp(-turned * (event.ctrlKey ? 0.01 : 0.0015))));
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, []);

  /** Where a pointer is in the map's window. */
  function placeOf(event: { clientX: number; clientY: number }): Point {
    const { left, top } = svg.current!.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  }

  function onPointerDown(event: PointerEvent) {
    const at = placeOf(event);
    if (event.pointerType === 'mouse' && event.button > 1) return;
    pointers.current.set(event.pointerId, at);
    svg.current!.setPointerCapture?.(event.pointerId);
    if (pointers.current.size > 1) {
      if (doing.current === 'drawing' || doing.current === 'carrying') onCancel();
      doing.current = 'pinching';
      return;
    }
    moved.current = 0;
    // The middle button always moves the map.
    if (panning && event.button === 0 && onGrab(toMap(view, at), event.pointerType === 'touch')) {
      doing.current = 'carrying';
    } else if (panning || event.button === 1) {
      event.preventDefault();
      doing.current = 'panning';
      if (event.button === 1) moved.current = Infinity;
    } else {
      doing.current = 'drawing';
      onStart(toMap(view, at));
    }
  }

  function onPointerMove(event: PointerEvent) {
    const at = placeOf(event);
    const from = pointers.current.get(event.pointerId);
    if (!from) {
      onHover(toMap(view, at));
      return;
    }
    moved.current += Math.hypot(at.x - from.x, at.y - from.y);
    if (doing.current === 'drawing') onMove(toMap(view, at));
    // A hand that shakes as it clicks doesn't carry a pin off.
    if (doing.current === 'carrying' && moved.current >= STILL) onMove(toMap(view, at));
    if (doing.current === 'panning') {
      move((view) => pan(view, at.x - from.x, at.y - from.y));
    }
    if (doing.current === 'pinching' && pointers.current.size === 2) {
      const [[, other]] = [...pointers.current].filter(([id]) => id !== event.pointerId);
      const apart = (point: Point) => Math.max(1, Math.hypot(point.x - other.x, point.y - other.y));
      const half = (point: Point) => ({ x: (point.x + other.x) / 2, y: (point.y + other.y) / 2 });
      const [before, after] = [half(from), half(at)];
      move((view) => zoom(pan(view, after.x - before.x, after.y - before.y), after, apart(at) / apart(from)));
    }
    pointers.current.set(event.pointerId, at);
  }

  /**
   * A tap has been seen to by the time it's over, so nothing more should come of it: a browser would go on to
   * click whatever's under the finger by then, such as the panel that the tap has opened.
   */
  function onTouchEnd(event: TouchEvent) {
    event.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  function onPointerUp(event: PointerEvent, given = false) {
    if (!pointers.current.delete(event.pointerId)) return;
    if (doing.current === 'drawing') {
      if (given) onCancel();
      else onEnd();
    } else if (doing.current === 'carrying') {
      if (given || moved.current < STILL) onCancel();
      else onEnd();
      if (!given && moved.current < STILL) onTap(toMap(view, placeOf(event)));
    } else if (doing.current === 'panning' && !given && moved.current < STILL) onTap(toMap(view, placeOf(event)));
    // After a pinch, the finger still down does nothing until it's lifted too.
    doing.current = pointers.current.size > 0 ? 'pinching' : 'nothing';
  }

  const { tile } = topology;
  const entrance = wayIn < 0 ? null : gridOf(level).centre(wayIn);
  const number = markSize(view.scale);
  const pinOnWayIn = pins.some((pin) => pin.cell === wayIn);
  const openPin = useRef(onOpenPin);
  openPin.current = onOpenPin;
  const onOpen = useCallback((id: number) => openPin.current(id), []);
  return (
    <svg
      ref={svg}
      className={`map ${solid}${panning ? ' panning' : ''}`}
      role="group"
      aria-label="The map"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => onPointerUp(event)}
      onPointerCancel={(event) => onPointerUp(event, true)}
      onPointerLeave={() => onHover(null)}
      onTouchEnd={onTouchEnd}
    >
      <defs>
        <pattern id="grid-lines" patternUnits="userSpaceOnUse" width={tile.width} height={tile.height}>
          <path className="grid-lines" d={tile.lines} />
        </pattern>
        <Textures />
      </defs>
      <g transform={`scale(${view.scale}) translate(${-view.x} ${-view.y})`}>
        {layers}
        {view.scale * CELL >= FINEST && lines}
        <path className="picked" d={picked} />
        <path style={{ fill: 'url(#locked)' }} d={locks} />
        {behind && <Behind level={behind} />}
        {walls}
        {entrance && (
          <g className="way-in" transform={`translate(${entrance.x} ${entrance.y}) scale(${number / 15})${pinOnWayIn ? ' translate(-15 -15) scale(0.6)' : ''}`}>
            <title>The way in</title>
            <circle r={13} />
            <path d="M0 9L-8 0H-3V-8H3V0H8Z" />
          </g>
        )}
        <g className="room-numbers" fontSize={number}>
          {rooms.map((room, i) => {
            const place = places.get(room.id);
            if (!place) return null;
            const { x, y } = clearOf(place.at, place.near, number);
            return (
              <g key={room.id} className={room.id === selected ? 'chosen' : undefined} transform={`translate(${x} ${y})`}>
                <circle r={number * 0.82} />
                <text dy="0.35em">{i + 1}</text>
              </g>
            );
          })}
        </g>
        <path className="opened" d={opened} />
        <Pins pins={pins} leads={leads} kind={kind} width={width} height={height} size={number} chosen={selectedPin} found={found} onOpen={onOpen} />
        <path className="preview" d={preview} />
      </g>
    </svg>
  );
}

/** Another level, showing through this one: where it's been dug out, its walls and doors, and its stairs. */
const Behind = memo(function Behind({ level }: { level: Level }) {
  const { centre } = gridOf(level);
  const { walls, leaves } = edgePaths(level);
  const reach = CELL * 0.38;
  return (
    <g className="behind">
      <path className="dug" d={openPath(level)} />
      <path d={walls + leaves} />
      {level.pins
        .filter((pin) => pin.kind === 'way')
        .map((pin) => {
          const { x, y } = centre(pin.cell);
          return <path key={pin.id} className="stood" d={`M${x - reach} ${y - reach}h${reach * 2}v${reach * 2}h${-reach * 2}zl${reach * 2} ${reach * 2}m0 ${-reach * 2}l${-reach * 2} ${reach * 2}`} />;
        })}
    </g>
  );
});

/** What each kind of ground has drawn over its colour, so that they can be told apart without it; and what's solid, and what's locked. */
function Textures() {
  const texture = (ground: string, size: number, lines: string, kind = 'ground') => (
    <pattern id={`${kind}-${ground}`} patternUnits="userSpaceOnUse" width={size} height={size}>
      <path className={`texture ${kind === 'solid' ? 'on-solid ' : ''}${ground}`} d={lines} />
    </pattern>
  );
  return (
    <>
      {texture('water', 20, 'M2 7q4 -4 8 0t8 0M-8 17q4 -4 8 0t8 0M12 17q4 -4 8 0t8 0')}
      {texture('deep-water', 14, 'M1 4q3 -3 6 0t6 0M-6 11q3 -3 6 0t6 0M8 11q3 -3 6 0t6 0')}
      {texture('lava', 26, 'M3 6l6 3l2 6l7 1l5 6M9 9l7 -5M18 16l5 -5')}
      {texture('chasm', 10, 'M0 10L10 0M-2 2L2 -2M8 12L12 8')}
      {texture('rubble', 26, 'M4 5l5 -1l2 4l-4 3l-4 -2zM16 14l4 -2l4 3l-2 5l-5 0zM17 3l3 0l1 3l-3 1zM5 18l3 1l0 3l-4 0z')}
      {texture('undergrowth', 24, 'M6 11v-6M6 11l-4 -4M6 11l4 -4M18 22v-6M18 22l-4 -4M18 22l4 -4')}
      {texture('planks', 20, 'M0 0H20M0 10H20M6 0V10M16 10V20')}
      {texture('rock', 60, 'M8 14l10 -5l9 6M36 30l7 -8l10 3M12 44l8 5l11 -4M44 52l6 -4', 'solid')}
      {texture('earth', 40, 'M6 8v.01M20 4v.01M31 14v.01M12 22v.01M26 28v.01M5 34v.01M36 36v.01', 'solid')}
      {texture('grass', 44, 'M8 14l-2 -6M8 14l2 -6M30 34l-2 -6M30 34l2 -6M32 10l-1 -4M32 10l2 -4M10 38l-1 -4M10 38l2 -4', 'solid')}
      {texture('stone', 40, 'M0 0H40M0 20H40M10 0V20M30 20V40', 'solid')}
      {texture('trees', 46, 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M26 32a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M27 8a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M5 34a6 6 0 1 0 12 0a6 6 0 1 0 -12 0', 'solid')}
      {texture('sea', 64, 'M6 14q6 -6 12 0t12 0M38 46q6 -6 12 0t12 0M42 18q4 -4 8 0t8 0M4 52q4 -4 8 0t8 0', 'solid')}
      {texture('cinders', 48, 'M8 10l6 3l-1 6l7 4M30 34l5 -4l7 2M34 8v.01M10 36v.01M22 42v.01M42 18v.01M26 22v.01', 'solid')}
      <pattern id="locked" patternUnits="userSpaceOnUse" width={12} height={12}>
        <path className="locked" d="M0 12L12 0M-3 3L3 -3M9 15L15 9" />
      </pattern>
    </>
  );
}
