import { useEffect, useMemo, useRef, useState } from 'react';
import { cellsOf, EDGES, GROUNDS, LONGEST, newId, roomOf, SOLID, type Dungeon, type Level } from '../../engine/dungeon';
import { addPin, lock, newPinId, removePin, removeRoom, renumberRoom, resize, withLevel, writeDetails, writePin, writeRoom } from '../../engine/edit';
import { find, NO_FILTER, type Filter } from '../../engine/find';
import { begin as beginHistory, change, redo, undo, type History } from '../../engine/history';
import { generate, rerollOnly, rerollRoom, wholeRooms } from '../../engine/generate/generate';
import { KIND_NAMES, pinAt, pinOf, pinTitle, type Pin } from '../../engine/pins';
import { roomPlaces } from '../../engine/rooms';
import { begin, blockOf, doorNear, edgeNear, extend, finish, type Action, type Stroke } from '../../engine/stroke';
import { gridOf } from '../../engine/topology/grid';
import type { Point } from '../../engine/topology/topology';
import { download, fileName } from '../../kit/files';
import { exportFile } from '../../kit/library';
import { randomSeed } from '../../kit/rng';
import { SITE_NAME } from '../../kit/site';
import { PRESETS, presetOf } from '../../presets';
import { MATERIALS } from '../../sisters/stele';
import { IconCredit } from '../IconCredit';
import { cellsPath, EDGE_NAMES, GROUND_NAMES, sidesPath } from './drawing';
import { GeneratePanel, type Recipe } from './GeneratePanel';
import { MapView } from './MapView';
import { CheckPanel, LevelPanel, RoomList, RoomPanel, roomTitle } from './panels';
import { KIND_PICTURES, pictureOf } from './pinLooks';
import { PinPanel } from './PinPanel';
import { createSaver, entryOf, type Saving } from './saver';
import { actionOf, FIRST_SETTINGS, Toolbar, TOOLS, type Settings } from './tools';
import { badgeReach, centred, fit, held, markSize, pan, zoom, type Box, type View } from './view';

interface EditorProps {
  /** The dungeon as it was opened. */
  dungeon: Dungeon;
  /** When it was last saved, or null if it couldn't be. */
  last: number | null;
  /** Opens another dungeon in its place: a copy of this one. */
  onOpen(dungeon: Dungeon): void;
  /** Opens this one again, as it's saved now. */
  onReload(): void;
}

const SAYS: Record<Saving, string> = {
  saved: 'Saved in this browser',
  saving: 'Saving…',
  failed: 'Not saved',
  elsewhere: 'Not saved',
};

/** What's open in the side panel. `isNew` is for a pin that's only just been put there. */
interface Chosen {
  what: 'room' | 'pin';
  id: number;
  isNew?: boolean;
}

/** Whether what's typed should go where it's typed, rather than be a tool's key. */
const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && (target.closest('input:not([type=checkbox]), textarea, select') !== null || target.isContentEditable);

/** Building a dungeon: its map, the tools to draw it with, and what's in it. */
export function Editor({ dungeon: opened, last, onOpen, onReload }: EditorProps) {
  const [history, setHistory] = useState<History<Dungeon>>(() => beginHistory(opened));
  // A dungeon that's already drawn is opened to look at, and an empty one to draw.
  const [settings, setSettings] = useState<Settings>(() => (opened.levels[0].ground.every((ground) => ground === SOLID) ? FIRST_SETTINGS : { ...FIRST_SETTINGS, tool: 'select' }));
  const [chosen, setChosen] = useState<Chosen | null>(null);
  /** Whether clicking a door says that the chosen pin opens it. */
  const [choosingDoors, setChoosingDoors] = useState(false);
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  // The pointer's events can come faster than the page draws, so the stroke is kept outside its state too.
  const stroke = useRef<Stroke | null>(null);
  const [drawing, setDrawing] = useState<Stroke | null>(null);
  const [hovering, setHovering] = useState<Point | null>(null);
  const [spaced, setSpaced] = useState(false);
  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 1 });
  const box = useRef<Box>({ width: 0, height: 0 });
  /** On a narrow screen, whether the rooms and level show over the map. */
  const [sheet, setSheet] = useState(false);
  /** Something to say about what was just done, until the pointer moves on. */
  const [said, setSaid] = useState('');

  const dungeon = history.present;
  // One level for now. More come with Phase 4.
  const level = dungeon.levels[0];
  const shown = useMemo(() => (drawing ? finish(drawing).level : level), [drawing, level]);
  const selected = chosen?.what === 'room' ? roomOf(level, chosen.id) : null;
  const room = selected ? selected.room.id : 0;
  const pin = chosen?.what === 'pin' ? pinOf(level, chosen.id) : null;
  const found = useMemo(() => find(level, filter), [level, filter]);
  const grid = gridOf(level);
  const { extent } = grid;
  const [recipe, setRecipe] = useState<Recipe>(() => ({ preset: presetOf(level.recipe?.preset) ?? PRESETS[0], settings: level.recipe?.settings ?? {} }));

  function choose(next: Chosen | null) {
    setChosen(next);
    setChoosingDoors(false);
  }
  const openRoom = (id: number) => choose(id === 0 ? null : { what: 'room', id });
  const openPin = (id: number) => choose({ what: 'pin', id });

  const apply = (edit: (dungeon: Dungeon) => Dungeon, key: string | null = null) => setHistory((history) => change(history, edit(history.present), key));
  const editLevel = (edit: (level: Level) => Level, key: string | null = null) => apply((dungeon) => withLevel(dungeon, level.id, edit), key);

  // Saving

  const [saving, setSaving] = useState<Saving>('saved');
  const [saver] = useState(() => createSaver(last, setSaving));
  const sent = useRef(last === null ? null : opened);
  useEffect(() => {
    if (sent.current === dungeon) return;
    sent.current = dungeon;
    saver.change(dungeon);
  }, [saver, dungeon]);
  useEffect(() => {
    const leaving = () => void (document.visibilityState === 'hidden' && saver.now());
    document.addEventListener('visibilitychange', leaving);
    return () => {
      document.removeEventListener('visibilitychange', leaving);
      void saver.now();
    };
  }, [saver]);
  useEffect(() => {
    if (saving === 'saved') return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saving]);
  useEffect(() => {
    document.title = `${dungeon.title.trim() || 'Untitled dungeon'} · ${SITE_NAME}`;
  }, [dungeon.title]);

  const exportIt = () => download(`${fileName(dungeon.title, 'dungeon')}.json`, exportFile([entryOf(dungeon, Date.now())]));

  // Drawing

  const action: Action | null = choosingDoors && pin ? { tool: 'opens', pin: pin.id } : actionOf(settings, room);
  const roomUnder = (at: Point) => {
    const cell = grid.at(at);
    return cell < 0 ? 0 : level.roomAt[cell];
  };
  /** The pin drawn under a point, which may be larger than its cell: the last, where they overlap, as it's on top. */
  function pinUnder(at: Point): Pin | null {
    const reach = badgeReach(markSize(view.scale));
    const under = level.pins.filter((pin) => {
      const { x, y } = grid.centre(pin.cell);
      return Math.max(Math.abs(at.x - x), Math.abs(at.y - y)) <= reach;
    });
    return under.at(-1) ?? null;
  }
  const draw = (next: Stroke | null) => setDrawing((stroke.current = next));

  function onStart(at: Point) {
    setHovering(null);
    if (action) draw(begin(level, action, at));
  }
  function onGrab(at: Point, touch: boolean): boolean {
    const under = action || spaced ? null : pinUnder(at);
    // A finger moving the map could start anywhere, so it only carries a pin that's already open.
    if (!under || (touch && under.id !== pin?.id)) return false;
    setHovering(null);
    draw(begin(level, { tool: 'move-pin', pin: under.id }, grid.centre(under.cell)));
    return true;
  }
  function onMove(at: Point) {
    if (stroke.current) draw(extend(stroke.current, at));
  }
  function onEnd() {
    const done = stroke.current;
    draw(null);
    if (!done) return;
    const { level: drawn, room, pin } = finish(done);
    editLevel(() => drawn);
    const { action } = done;
    if (action.tool === 'reroll') reroll((making) => generate(level, making, blockOf(done)));
    if (room !== 0) openRoom(room);
    // Clicking a room that's already one opens it, and so does clicking a pin.
    else if (action.tool === 'area') openRoom(roomUnder(grid.centre(done.cells[0])));
    else if (action.tool === 'move-pin') openPin(action.pin);
    else if (pin !== 0) placed(pin);
    else if (action.tool === 'pin') {
      const there = pinAt(level, done.cells[0]);
      if (there) openPin(there.id);
      if (there) setSheet(true);
    }
  }
  /** Opens a pin that's just been put on the map. A search that would leave it out has done its work. */
  function placed(id: number) {
    choose({ what: 'pin', id, isNew: true });
    setFilter(NO_FILTER);
  }
  /** Makes something again at random, and says so if it was all locked. */
  function reroll(make: (making: Recipe & { seed: number }) => Level): Level {
    const next = make({ ...recipe, seed: randomSeed() });
    const gone = level.pins.length - next.pins.length;
    if (next === level) setSaid('Everything there is locked, so nothing’s changed.');
    else setSaid(gone > 0 ? `${gone === 1 ? 'A pin' : `${gone} pins`} went with what was there. Undo brings ${gone === 1 ? 'it' : 'them'} back.` : '');
    editLevel(() => next);
    return next;
  }
  function rerollChosen() {
    if (!selected) return;
    const next = reroll((making) => rerollRoom(level, making, room));
    // The room that's taken its number.
    openRoom(next.rooms[selected.number - 1]?.id ?? 0);
  }

  function onTap(at: Point) {
    const [under, room] = [pinUnder(at), roomUnder(at)];
    if (under) openPin(under.id);
    else openRoom(room);
    if ((under || room !== 0) && settings.tool === 'select') setSheet(true);
  }

  const preview = useMemo(() => {
    if (drawing?.action.tool === 'reroll') return cellsPath(level, wholeRooms(level, blockOf(drawing)));
    const at = hovering;
    if (!at || !action || spaced) return '';
    if (action.tool === 'edge' || action.tool === 'opens') {
      const edge = action.tool === 'edge' ? edgeNear(level, at) : doorNear(level, at);
      return edge < 0 ? '' : sidesPath(level, [edge]);
    }
    const cell = grid.at(at);
    return cell < 0 ? '' : cellsPath(level, [cell]);
  }, [hovering, drawing, action?.tool, level, spaced]);

  /** What's under the pointer, or how big the block being dragged is. */
  function status(): string {
    const cell = grid.topology.cell;
    if (said) return said;
    if (drawing?.action.tool === 'block') {
      const cells = blockOf(drawing);
      const places = cells.map((each) => grid.place(each));
      const across = (axis: 0 | 1) => Math.max(...places.map((place) => place[axis])) - Math.min(...places.map((place) => place[axis])) + 1;
      const measured = (cells: number) => `${+(cells * level.scale.length).toFixed(2)} ${level.scale.unit}`;
      return grid.kind === 'square' ? `${across(0)} by ${across(1)} squares, ${measured(across(0))} by ${measured(across(1))}` : `${across(0)} hexes across, ${measured(across(0))}`;
    }
    const under = hovering ? grid.at(hovering) : -1;
    if (under < 0) return '';
    const [column, row] = grid.place(under);
    const room = roomOf(level, level.roomAt[under]);
    const pin = pinUnder(hovering!);
    const edge = edgeNear(level, hovering!);
    return [
      `${cell[0].toUpperCase()}${cell.slice(1)} ${column + 1}, ${row + 1}`,
      GROUND_NAMES[GROUNDS[level.ground[under]]].toLowerCase(),
      room && roomTitle(room.room, room.number),
      pin && `${KIND_NAMES[pin.kind]}: ${pinTitle(pin)}`,
      edge >= 0 && level.edges[edge] !== 0 && EDGE_NAMES[EDGES[level.edges[edge]]].toLowerCase(),
    ]
      .filter(Boolean)
      .join(' · ');
  }

  // Moving about

  const look = (move: (view: View) => View) => setView((view) => held(move(view), extent, box.current));
  const showAll = () => setView(fit(extent, box.current));
  const middle = () => ({ x: box.current.width / 2, y: box.current.height / 2 });
  const zoomBy = (by: number) => look((view) => zoom(view, middle(), by));
  function onBox(next: Box) {
    const first = box.current.width === 0;
    box.current = next;
    if (first) showAll();
    else look((view) => view);
  }
  const showCell = (cell: number) => look((view) => centred(view, grid.centre(cell), box.current));
  /** Opens a room or a pin from a list, and shows where it is. */
  function goTo({ what, id }: Chosen) {
    choose({ what, id });
    const cell = what === 'pin' ? pinOf(level, id)?.cell : roomPlaces(level).get(id)?.middle;
    if (cell !== undefined) showCell(cell);
  }

  const takeBack = () => setHistory(undo);
  const putBack = () => setHistory(redo);

  /** Changes tool, or what one's set to. */
  function pickUp(next: Settings) {
    setSettings(next);
    setChoosingDoors(false);
  }

  function onKey(event: KeyboardEvent) {
    if (event.defaultPrevented || event.altKey || isTyping(event.target)) return;
    const key = event.key.toLowerCase();
    if (event.ctrlKey || event.metaKey) {
      if (key === 'z') (event.shiftKey ? putBack : takeBack)();
      else if (key === 'y') putBack();
      else return;
      event.preventDefault();
      return;
    }
    const tool = TOOLS.find((tool) => tool.key === key);
    const step = 80;
    if (tool) pickUp({ ...settings, tool: tool.id });
    else if (key === 'f') showAll();
    else if (key === '+' || key === '=') zoomBy(1.25);
    else if (key === '-') zoomBy(0.8);
    else if (key === 'arrowleft') look((view) => pan(view, step, 0));
    else if (key === 'arrowright') look((view) => pan(view, -step, 0));
    else if (key === 'arrowup') look((view) => pan(view, 0, step));
    else if (key === 'arrowdown') look((view) => pan(view, 0, -step));
    else if (key === 'escape') {
      if (stroke.current) draw(null);
      else if (choosingDoors) setChoosingDoors(false);
      else if (settings.tool === 'pin' && typeof settings.pin !== 'string') setSettings({ ...settings, pin: settings.pin.kind });
      else choose(null);
    } else if (key === 'delete' && pin) {
      editLevel((level) => removePin(level, pin.id));
      choose(null);
      // Space on a button or a tick box presses it.
    } else if (key === ' ' && !(event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement)) setSpaced(true);
    else return;
    event.preventDefault();
  }
  const keyed = useRef(onKey);
  keyed.current = onKey;
  useEffect(() => {
    const down = (event: KeyboardEvent) => keyed.current(event);
    const up = (event: KeyboardEvent) => event.key === ' ' && setSpaced(false);
    const away = () => setSpaced(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', away);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', away);
    };
  }, []);

  const bare = level.ground.every((ground) => ground === 0);
  return (
    <div className="editor">
      <header className="editor-bar">
        <a className="home" href="#">
          {SITE_NAME}
        </a>
        <input
          className="dungeon-title"
          aria-label="The dungeon’s title"
          value={dungeon.title}
          maxLength={LONGEST.title}
          placeholder="Untitled dungeon"
          onChange={(event) => {
            const title = event.target.value;
            apply((dungeon) => ({ ...dungeon, title }), 'title');
          }}
        />
        <button type="button" disabled={history.past.length === 0} title="Undo (Ctrl+Z)" onClick={takeBack}>
          Undo
        </button>
        <button type="button" disabled={history.future.length === 0} title="Redo (Ctrl+Shift+Z)" onClick={putBack}>
          Redo
        </button>
        <button type="button" onClick={exportIt}>
          Export
        </button>
        <span className={saving === 'failed' || saving === 'elsewhere' ? 'saving warning' : 'saving hint'} role="status">
          {SAYS[saving]}
        </span>
      </header>

      {saving === 'failed' && (
        <p className="notice" role="alert">
          This browser wouldn’t save the last change. Keep this page open, and export the dungeon to a file so it isn’t lost.{' '}
          <button type="button" onClick={() => void saver.now()}>
            Try again
          </button>
        </p>
      )}
      {saving === 'elsewhere' && (
        <p className="notice" role="alert">
          This dungeon has been changed in another tab since it was opened here, so this tab has stopped saving.{' '}
          <button type="button" onClick={onReload}>
            Open the other tab’s
          </button>{' '}
          <button type="button" onClick={() => onOpen({ ...dungeon, id: newId(), title: `${dungeon.title.trim() || 'Untitled dungeon'} (copy)`.slice(-LONGEST.title) })}>
            Keep this one as a copy
          </button>
        </p>
      )}

      <Toolbar
        settings={settings}
        onChange={pickUp}
        kind={level.kind}
        room={selected && roomTitle(selected.room, selected.number)}
        choosingDoorsFor={choosingDoors && pin ? pinTitle(pin) : null}
        onDoorsChosen={() => setChoosingDoors(false)}
      />

      <div className="workspace">
        <div className="map-window">
          <MapView
            level={shown}
            view={view}
            onView={setView}
            onBox={onBox}
            solid={presetOf(level.recipe?.preset)?.solid ?? 'rock'}
            showLocks={settings.tool === 'reroll'}
            selected={room}
            selectedPin={pin?.id ?? 0}
            found={found && found.pins}
            preview={preview}
            panning={action === null || spaced}
            onGrab={onGrab}
            onOpenPin={(id) => {
              openPin(id);
              setSheet(true);
            }}
            onStart={onStart}
            onMove={onMove}
            onEnd={onEnd}
            onCancel={() => draw(null)}
            onTap={onTap}
            onHover={(at) => {
              setHovering(at);
              if (at) setSaid('');
            }}
          />
          {bare && !drawing && <p className="map-hint">Drag on the map to dig out the first room, or generate a level.</p>}
          <div className="map-buttons">
            <button type="button" aria-label="Closer" title="Closer (+)" onClick={() => zoomBy(1.25)}>
              +
            </button>
            <button type="button" aria-label="Farther" title="Farther (-)" onClick={() => zoomBy(0.8)}>
              −
            </button>
            <button type="button" title="Show the whole level (F)" onClick={showAll}>
              Fit
            </button>
          </div>
          <p className="map-status">{status()}</p>
        </div>

        <button type="button" className="sheet-button" aria-expanded={sheet} onClick={() => setSheet(!sheet)}>
          {sheet ? 'Back to the map' : selected ? roomTitle(selected.room, selected.number) : pin ? pinTitle(pin) : 'Rooms and level'}
        </button>
        <aside className={sheet ? 'side open' : 'side'}>
          {selected ? (
            <RoomPanel
              key={room}
              level={level}
              room={selected.room}
              number={selected.number}
              onWrite={(words, field) => editLevel((level) => writeRoom(level, room, words), `room ${room} ${field}`)}
              onRenumber={(number) => editLevel((level) => renumberRoom(level, room, number))}
              onFind={() => {
                setSheet(false);
                goTo({ what: 'room', id: room });
              }}
              onLock={(locked) => editLevel((level) => lock(level, cellsOf(level, room), locked))}
              onReroll={rerollChosen}
              onOpenPin={openPin}
              onAddPin={(cell, kind) => {
                editLevel((level) => addPin(level, cell, kind));
                placed(newPinId(level));
              }}
              onRemove={() => {
                editLevel((level) => removeRoom(level, room));
                choose(null);
              }}
              onClose={() => choose(null)}
            />
          ) : pin ? (
            <PinPanel
              key={`pin ${pin.id}`}
              level={level}
              pin={pin}
              isNew={chosen?.isNew === true}
              material={presetOf(level.recipe?.preset)?.material ?? MATERIALS[0].id}
              choosingDoors={choosingDoors}
              onWrite={(change, field) => editLevel((level) => writePin(level, pin.id, change), `pin ${pin.id} ${field}`)}
              onDetails={(kind, change, field) => editLevel((level) => writeDetails(level, pin.id, kind, change), `pin ${pin.id} ${field}`)}
              onChooseDoors={(choosing) => {
                setChoosingDoors(choosing);
                if (choosing) setSheet(false);
              }}
              onRoom={openRoom}
              onFind={() => {
                setSheet(false);
                showCell(pin.cell);
              }}
              onCopy={() => {
                setSheet(false);
                pickUp({ ...settings, tool: 'pin', pin });
              }}
              onRemove={() => {
                editLevel((level) => removePin(level, pin.id));
                choose(null);
              }}
              onClose={() => choose(null)}
            />
          ) : (
            <>
              <GeneratePanel
                level={level}
                recipe={recipe}
                onChange={setRecipe}
                onGenerate={() => {
                  setSheet(false);
                  reroll((making) => generate(level, making));
                }}
                onRerollOnly={(what) => reroll((making) => rerollOnly(level, making, what))}
                onUnlock={() => editLevel((level) => lock(level, [...level.locked.keys()], false))}
              />
              <CheckPanel level={level} onOpen={goTo} />
              <RoomList level={level} filter={filter} onFilter={setFilter} onOpen={(id) => goTo({ what: 'room', id })} onOpenPin={(id) => goTo({ what: 'pin', id })} />
              <LevelPanel
                key={`${level.width} ${level.height}`}
                level={level}
                onResize={(width, height) => editLevel((level) => resize(level, width, height))}
                onScale={(scale) => editLevel((level) => ({ ...level, scale }), 'scale')}
              />
            </>
          )}
          <IconCredit names={[...level.pins.map(pictureOf), ...(settings.tool === 'pin' ? KIND_PICTURES : [])]} />
        </aside>
      </div>
    </div>
  );
}
