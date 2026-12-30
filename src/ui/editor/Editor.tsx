import { useEffect, useMemo, useRef, useState } from 'react';
import { cellsOf, EDGES, GROUNDS, LONGEST, newId, roomOf, SOLID, type Dungeon, type Level } from '../../engine/dungeon';
import { lock, removeRoom, renumberRoom, resize, withLevel, writeRoom } from '../../engine/edit';
import { begin as beginHistory, change, redo, undo, type History } from '../../engine/history';
import { generate, rerollOnly, rerollRoom, wholeRooms } from '../../engine/generate/generate';
import { roomPlaces } from '../../engine/rooms';
import { begin, blockOf, edgeNear, extend, finish, type Stroke } from '../../engine/stroke';
import { gridOf } from '../../engine/topology/grid';
import type { Point } from '../../engine/topology/topology';
import { download, fileName } from '../../kit/files';
import { exportFile } from '../../kit/library';
import { randomSeed } from '../../kit/rng';
import { SITE_NAME } from '../../kit/site';
import { PRESETS, presetOf } from '../../presets';
import { cellsPath, EDGE_NAMES, GROUND_NAMES } from './drawing';
import { GeneratePanel, type Recipe } from './GeneratePanel';
import { MapView } from './MapView';
import { LevelPanel, RoomList, RoomPanel, roomTitle } from './panels';
import { createSaver, entryOf, type Saving } from './saver';
import { actionOf, FIRST_SETTINGS, Toolbar, TOOLS, type Settings } from './tools';
import { centred, fit, held, pan, zoom, type Box, type View } from './view';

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

/** Whether what's typed should go where it's typed, rather than be a tool's key. */
const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && (target.closest('input:not([type=checkbox]), textarea, select') !== null || target.isContentEditable);

/** Building a dungeon: its map, the tools to draw it with, and its rooms. */
export function Editor({ dungeon: opened, last, onOpen, onReload }: EditorProps) {
  const [history, setHistory] = useState<History<Dungeon>>(() => beginHistory(opened));
  // A dungeon that's already drawn is opened to look at, and an empty one to draw.
  const [settings, setSettings] = useState<Settings>(() => (opened.levels[0].ground.every((ground) => ground === SOLID) ? FIRST_SETTINGS : { ...FIRST_SETTINGS, tool: 'select' }));
  const [chosen, setChosen] = useState(0);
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
  const selected = roomOf(level, chosen);
  const grid = gridOf(level);
  const { extent } = grid;
  const [recipe, setRecipe] = useState<Recipe>(() => ({ preset: presetOf(level.recipe?.preset) ?? PRESETS[0], settings: level.recipe?.settings ?? {} }));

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

  const action = actionOf(settings, selected ? chosen : 0);
  const roomUnder = (at: Point) => {
    const cell = grid.at(at);
    return cell < 0 ? 0 : level.roomAt[cell];
  };
  const draw = (next: Stroke | null) => setDrawing((stroke.current = next));

  function onStart(at: Point) {
    setHovering(null);
    if (action) draw(begin(level, action, at));
  }
  function onMove(at: Point) {
    if (stroke.current) draw(extend(stroke.current, at));
  }
  function onEnd() {
    const done = stroke.current;
    draw(null);
    if (!done) return;
    const { level: drawn, room } = finish(done);
    editLevel(() => drawn);
    if (done.action.tool === 'reroll') reroll((making) => generate(level, making, blockOf(done)));
    if (room !== 0) setChosen(room);
    // Clicking a room that's already one opens it.
    else if (done.action.tool === 'area') setChosen(roomUnder(grid.centre(done.cells[0])));
  }
  /** Makes something again at random, and says so if it was all locked. */
  function reroll(make: (making: Recipe & { seed: number }) => Level): Level {
    const next = make({ ...recipe, seed: randomSeed() });
    setSaid(next === level ? 'Everything there is locked, so nothing’s changed.' : '');
    editLevel(() => next);
    return next;
  }
  function rerollChosen() {
    if (!selected) return;
    const next = reroll((making) => rerollRoom(level, making, chosen));
    // The room that's taken its number.
    setChosen(next.rooms[selected.number - 1]?.id ?? 0);
  }

  function onTap(at: Point) {
    const room = roomUnder(at);
    setChosen(room);
    if (room !== 0 && settings.tool === 'select') setSheet(true);
  }

  const preview = useMemo(() => {
    if (drawing?.action.tool === 'reroll') return cellsPath(level, wholeRooms(level, blockOf(drawing)));
    const at = hovering;
    if (!at || !action || spaced) return '';
    if (action.tool === 'edge') {
      const edge = edgeNear(level, at);
      if (edge < 0) return '';
      const { cell, side } = grid.edgeAt(edge);
      const [from, to] = grid.side(cell, side);
      return `M${from.x} ${from.y}L${to.x} ${to.y}`;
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
    const edge = edgeNear(level, hovering!);
    return [
      `${cell[0].toUpperCase()}${cell.slice(1)} ${column + 1}, ${row + 1}`,
      GROUND_NAMES[GROUNDS[level.ground[under]]].toLowerCase(),
      room && roomTitle(room.room, room.number),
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
  function find(id: number) {
    const place = roomPlaces(level).get(id);
    if (place) look((view) => centred(view, grid.centre(place.middle), box.current));
  }

  const takeBack = () => setHistory(undo);
  const putBack = () => setHistory(redo);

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
    if (tool) setSettings({ ...settings, tool: tool.id });
    else if (key === 'f') showAll();
    else if (key === '+' || key === '=') zoomBy(1.25);
    else if (key === '-') zoomBy(0.8);
    else if (key === 'arrowleft') look((view) => pan(view, step, 0));
    else if (key === 'arrowright') look((view) => pan(view, -step, 0));
    else if (key === 'arrowup') look((view) => pan(view, 0, step));
    else if (key === 'arrowdown') look((view) => pan(view, 0, -step));
    else if (key === 'escape') {
      if (stroke.current) draw(null);
      else setChosen(0);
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

      <Toolbar settings={settings} onChange={setSettings} kind={level.kind} room={selected && roomTitle(selected.room, selected.number)} />

      <div className="workspace">
        <div className="map-window">
          <MapView
            level={shown}
            view={view}
            onView={setView}
            onBox={onBox}
            solid={presetOf(level.recipe?.preset)?.solid ?? 'rock'}
            showLocks={settings.tool === 'reroll'}
            selected={selected ? chosen : 0}
            preview={preview}
            panning={action === null || spaced}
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
          {sheet ? 'Back to the map' : selected ? roomTitle(selected.room, selected.number) : 'Rooms and level'}
        </button>
        <aside className={sheet ? 'side open' : 'side'}>
          {selected ? (
            <RoomPanel
              key={chosen}
              level={level}
              room={selected.room}
              number={selected.number}
              onWrite={(words, field) => editLevel((level) => writeRoom(level, chosen, words), `room ${chosen} ${field}`)}
              onRenumber={(number) => editLevel((level) => renumberRoom(level, chosen, number))}
              onFind={() => {
                setSheet(false);
                find(chosen);
              }}
              onLock={(locked) => editLevel((level) => lock(level, cellsOf(level, chosen), locked))}
              onReroll={rerollChosen}
              onRemove={() => {
                editLevel((level) => removeRoom(level, chosen));
                setChosen(0);
              }}
              onClose={() => setChosen(0)}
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
              <RoomList
                level={level}
                onOpen={(id) => {
                  setChosen(id);
                  find(id);
                }}
              />
              <LevelPanel
                key={`${level.width} ${level.height}`}
                level={level}
                onResize={(width, height) => editLevel((level) => resize(level, width, height))}
                onScale={(scale) => editLevel((level) => ({ ...level, scale }), 'scale')}
              />
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
