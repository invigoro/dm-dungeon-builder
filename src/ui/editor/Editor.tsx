import { useEffect, useMemo, useRef, useState } from 'react';
import type { Finding } from '../../engine/check';
import { cellsOf, EDGES, GROUNDS, levelName, levelOf, LONGEST, newId, roomOf, SOLID, type Dungeon, type Level } from '../../engine/dungeon';
import { addPin, lock, lockPin, newPinId, removeRoom, renumberRoom, resize, withLevel, writeDetails, writePin, writeRoom } from '../../engine/edit';
import { explore } from '../../engine/explore';
import { find, NO_FILTER, type Filter } from '../../engine/find';
import { begin as beginHistory, change, redo, undo, type History } from '../../engine/history';
import { generate, rerollOnly, rerollRoom, wholeRooms } from '../../engine/generate/generate';
import { addLevel, moveLevel, removeLevel, type Adding } from '../../engine/levels';
import { canRoll, type LootTable } from '../../engine/loot/tables';
import { detailsOf, KIND_NAMES, MOST_ROWS, pinAt, pinOf, pinTitle, type Item, type Pin } from '../../engine/pins';
import { roomPlaces } from '../../engine/rooms';
import { ownMatching } from '../../engine/ownPlaces';
import { changeRules, replace, settle, strays, swap, type Changing } from '../../engine/stock/changeover';
import { asUsed } from '../../engine/stock/lists';
import { canMeet } from '../../engine/stock/rosters';
import { anotherItem, fill, isLoose, makeUpPin, refill, rerollItem, type Stocking } from '../../engine/stock/stock';
import { begin, blockOf, doorNear, edgeNear, extend, finish, type Action, type Stroke } from '../../engine/stroke';
import { gridOf } from '../../engine/topology/grid';
import type { Point } from '../../engine/topology/topology';
import { join, leadsFrom, leadTo, remake, takePin, unjoin } from '../../engine/ways';
import { download, fileName } from '../../kit/files';
import { randomSeed } from '../../kit/rng';
import { SITE_NAME } from '../../kit/site';
import { PRESETS, presetOf } from '../../presets';
import { MATERIALS } from '../../sisters/stele';
import { dungeonFile } from '../carrying';
import { IconCredit } from '../IconCredit';
import { ownPlaces } from '../ownPlaces';
import { rosters as rosterStore } from '../rosters';
import { tables as tableStore } from '../tables';
import { useOthers, useSupplies } from '../useSupplies';
import { Changeover } from './Changeover';
import { cellsPath, EDGE_NAMES, GROUND_NAMES, sidesPath } from './drawing';
import { FillPanel, type Stock } from './FillPanel';
import { GeneratePanel, type Recipe } from './GeneratePanel';
import { LevelSwitch, NewLevel, WayPart, type Faint } from './Levels';
import { MapView } from './MapView';
import { CheckPanel, LevelPanel, RoomList, RoomPanel, roomTitle } from './panels';
import { KIND_PICTURES, pictureOf } from './pinLooks';
import { PinPanel } from './PinPanel';
import { createSaver, type Saving } from './saver';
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

/** What a tool's in hand when a level's opened: one that's already drawn is there to look at, and an empty one to draw. */
const toolFor = (level: Level) => (level.ground.every((ground) => ground === SOLID) ? FIRST_SETTINGS.tool : 'select');

/** Whether what's typed should go where it's typed, rather than be a tool's key. */
const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && (target.closest('input:not([type=checkbox]), textarea, select') !== null || target.isContentEditable);

/** Building a dungeon: its map, the tools to draw it with, and what's in it. */
export function Editor({ dungeon: opened, last, onOpen, onReload }: EditorProps) {
  const [history, setHistory] = useState<History<Dungeon>>(() => beginHistory(opened));
  const [settings, setSettings] = useState<Settings>(() => ({ ...FIRST_SETTINGS, tool: toolFor(opened.levels[0]) }));
  /** The level that's open. */
  const [levelId, setLevelId] = useState(opened.levels[0].id);
  const [faint, setFaint] = useState<Faint>('');
  /** A level that's being added, from where the side panel would be: where it goes, and the pin that's to lead to it, or 0. */
  const [adding, setAdding] = useState<{ where: Adding['where']; pin: number } | null>(null);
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
  const level = levelOf(dungeon, levelId) ?? dungeon.levels[0];
  const levelAt = dungeon.levels.indexOf(level);
  const behind = dungeon.levels[levelAt + (faint === 'above' ? -1 : 1)];
  const shown = useMemo(() => (drawing ? finish(drawing).level : level), [drawing, level]);
  const selected = chosen?.what === 'room' ? roomOf(level, chosen.id) : null;
  const room = selected ? selected.room.id : 0;
  const pin = chosen?.what === 'pin' ? pinOf(level, chosen.id) : null;
  const { from } = useMemo(() => explore(dungeon), [dungeon.levels]).get(level.id)!;
  const going = useMemo(() => leadsFrom(dungeon, level), [dungeon.levels, level]);
  // The same until one of them goes somewhere else, so that the pins aren't drawn again for nothing.
  const leads = useMemo(() => going, [JSON.stringify([...going])]);
  const found = useMemo(() => find(level, filter, leads), [level, filter, leads]);
  const elsewhere = useMemo(
    () =>
      dungeon.levels.flatMap((other) => {
        const found = other === level ? null : find(other, filter, leadsFrom(dungeon, other));
        return found && found.rooms.size + found.pins.size > 0 ? [{ level: other, name: levelName(dungeon, other.id), found }] : [];
      }),
    [dungeon.levels, level, filter],
  );
  const grid = gridOf(level);
  const { extent } = grid;
  /** What's been chosen to make each level as, where that isn't what it was made as last. */
  const [recipes, setRecipes] = useState<Readonly<Record<string, Recipe>>>({});
  const recipe = recipes[level.id] ?? { preset: presetOf(level.recipe?.preset ?? level.stock?.preset) ?? PRESETS[0], settings: level.recipe?.settings ?? {} };
  const { ready, failed, retry } = useSupplies(dungeon.rules, dungeon.money);
  const { lists: tables } = tableStore.use();
  const { lists: rosters } = rosterStore.use();
  const using = useMemo(() => ({ tables: asUsed(tables, dungeon.lists), rosters: asUsed(rosters, dungeon.lists) }), [tables, rosters, dungeon.lists]);
  /** Whether any of what's in it may be from the rules it had before, and what is. */
  const isChanged = dungeon.was !== null;
  const { ready: others, failed: lost, retry: findOthers } = useOthers(dungeon.rules, isChanged);
  const changing = useMemo((): Changing | null => (isChanged && ready && others ? { now: ready.rules, others, ...using } : null), [isChanged, ready, others, using]);
  const left = useMemo(() => (changing ? strays(dungeon, changing) : []), [dungeon.levels, changing]);
  /** What's been chosen to fill each level with, in the same way. Unless it's said, that goes with the kind of place. */
  const [stocks, setStocks] = useState<Readonly<Record<string, Partial<Stock>>>>({});
  const stock: Stock = {
    preset: stocks[level.id]?.preset ?? (recipes[level.id] ? recipe.preset.id : (presetOf(level.stock?.preset)?.id ?? recipe.preset.id)),
    settings: stocks[level.id]?.settings ?? level.stock?.settings ?? {},
  };
  const { lists: places } = ownPlaces.use();
  /** Which of the game master's own places it is, if it's one of those. */
  const own = recipe.own === undefined ? ownMatching(places, { base: recipe.preset.id, settings: recipe.settings, stock }) : (places.find(({ id }) => id === recipe.own) ?? null);

  function choose(next: Chosen | null) {
    setChosen(next);
    setChoosingDoors(false);
    setAdding(null);
  }
  const openRoom = (id: number) => choose(id === 0 ? null : { what: 'room', id });
  const openPin = (id: number) => choose({ what: 'pin', id });

  const apply = (edit: (dungeon: Dungeon) => Dungeon, key: string | null = null) => setHistory((history) => change(history, edit(history.present), key));
  const editLevel = (edit: (level: Level) => Level, key: string | null = null) => apply((dungeon) => withLevel(dungeon, level.id, edit), key && `${level.id} ${key}`);

  // Saving

  const [saving, setSaving] = useState<Saving>('saved');
  // Closing it saves what's waiting, which can finish after it's gone from the page.
  const closed = useRef(false);
  const [saver] = useState(() => createSaver(last, (saving) => closed.current || setSaving(saving)));
  const sent = useRef(last === null ? null : opened);
  useEffect(() => {
    if (sent.current === dungeon) return;
    sent.current = dungeon;
    saver.change(dungeon);
  }, [saver, dungeon]);
  useEffect(() => {
    closed.current = false;
    const leaving = () => void (document.visibilityState === 'hidden' && saver.now());
    document.addEventListener('visibilitychange', leaving);
    return () => {
      closed.current = true;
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

  const exportIt = () => download(`${fileName(dungeon.title, 'dungeon')}.json`, dungeonFile(dungeon, Date.now()));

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
  /** All it takes to fill a level, or null if the rules aren't here yet. */
  function stocking({ preset, settings }: Stock, { levels, party, own, lists }: Dungeon = dungeon, id = level.id): Stocking | null {
    const contents = ready?.contents[preset];
    if (!ready || !contents) return null;
    const used = levels.flatMap((other) => (other.id === id ? [] : other.pins.map(({ title }) => title).filter((title) => title.trim() !== '')));
    return { preset, contents, rules: ready.rules, party, tables: asUsed(tables, lists), rosters: asUsed(rosters, lists), own, kinds: PRESETS, settings, seed: randomSeed(), used };
  }
  /** Makes something again at random, and says so if it was all locked. Whatever's new is filled, if the level was, unless there's nothing new but its names. */
  function reroll(make: (making: Recipe & { seed: number }) => Level, namesOnly = false): Level {
    const bared = make({ ...recipe, seed: randomSeed() });
    const making = level.stock && bared !== level && !namesOnly ? stocking(stock) : null;
    const next = making ? refill(level, bared, making) : bared;
    const left = new Set(bared.pins.map(({ id }) => id));
    const gone = level.pins.filter((pin) => !left.has(pin.id) && !(making && isLoose(pin))).length;
    if (next === level) setSaid('Everything there is locked, so nothing’s changed.');
    else setSaid(gone > 0 ? `${gone === 1 ? 'A pin' : `${gone} pins`} went with what was there. Undo brings ${gone === 1 ? 'it' : 'them'} back.` : '');
    editLevel(() => next);
    return next;
  }
  /** Fills the level, or one of its rooms. */
  function fillUp(only?: ReadonlySet<number>) {
    const making = stocking(stock);
    if (!making) return;
    const next = fill(level, making, only);
    const same = next.pins.length === level.pins.length && next.pins.every((pin, i) => pin === level.pins[i]);
    setSaid(same ? 'Everything there is yours or locked, so nothing’s changed.' : '');
    if (!same) editLevel(() => next);
  }
  /** Puts something else in place of what's left from the old rules, which has to be from the game master's lists if everything is. */
  function replaceLeft(keys: ReadonlySet<string>) {
    const contents = ready?.contents[stock.preset];
    if (!changing || !contents) return;
    const { party, own } = dungeon;
    const place = ({ stock, recipe }: Level) => stock?.preset ?? recipe?.preset ?? PRESETS[0].id;
    apply((dungeon) => replace(dungeon, keys, { ...changing, party, own, place, contents, kinds: PRESETS, seed: randomSeed() }));
  }
  /** Rolls some of the chosen pin's loot, on whatever it's set to be rolled on. */
  function rollLoot(id: number, roll: (items: readonly Item[], making: Stocking, table: LootTable | null) => Item[]) {
    const [making, from] = [stocking(stock), pinOf(level, id)];
    if (!making || !from) return;
    const loot = detailsOf(from, 'loot');
    const items = roll(loot.items, making, tables.find((table) => table.id === loot.from) ?? null);
    editLevel((level) => writeDetails(level, id, 'loot', { items }));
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
      pin && `${KIND_NAMES[pin.kind]}: ${pinTitle(pin, leads)}`,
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
  /** Opens a room or a pin from a list, on this level or another, and shows where it is. */
  function goTo({ what, id }: Chosen, there = level) {
    if (there !== level) goToLevel(there);
    choose({ what, id });
    const cell = what === 'pin' ? pinOf(there, id)?.cell : roomPlaces(there).get(id)?.middle;
    const { centre, extent } = gridOf(there);
    if (cell !== undefined) setView((view) => held(centred(view, centre(cell), box.current), extent, box.current));
  }

  function openFinding({ level: id, about }: Finding) {
    const there = levelOf(dungeon, id);
    if (there && about) goTo(about, there);
    else if (there) goToLevel(there);
  }

  // Going from level to level

  /** Opens another level, as it was looking at this one if they're the same size, so that what's above or below stays in sight. */
  function goToLevel(next: Level) {
    draw(null);
    setHovering(null);
    choose(null);
    setLevelId(next.id);
    const there = gridOf(next).extent;
    if (there.width !== extent.width || there.height !== extent.height) setView(fit(there, box.current));
  }
  /** Goes to the other end of the chosen way. */
  function follow() {
    const lead = pin && leads.get(pin.id);
    const there = lead && levelOf(dungeon, lead.level);
    if (!there) return;
    goTo({ what: 'pin', id: lead.pin }, there);
    setSheet(false);
  }
  function add(made: Adding, filled: Stock | null) {
    const next = addLevel(dungeon, made);
    const added = levelOf(next, made.level.id);
    if (!added) return;
    const making = filled && stocking(filled, next, added.id);
    apply(() => (making ? withLevel(next, added.id, (level) => fill(level, making)) : next));
    goToLevel(added);
    setSettings((settings) => ({ ...settings, tool: made.making ? 'select' : FIRST_SETTINGS.tool }));
    setSheet(false);
  }
  function takeAway(ways: boolean) {
    const next = removeLevel(dungeon, level.id, ways);
    setSaid(`${levelName(dungeon, level.id)} has gone. Undo brings it back.`);
    apply(() => next);
    goToLevel(next.levels[Math.min(levelAt, next.levels.length - 1)]);
  }
  /** Takes the chosen pin off the map, and its other end with it. */
  function takeOff() {
    if (!pin) return;
    const lead = leads.get(pin.id);
    apply((dungeon) => takePin(dungeon, { level: level.id, pin: pin.id }));
    if (lead) setSaid(`Its other end, on ${levelName(dungeon, lead.level)}, went too. Undo brings both back.`);
    choose(null);
  }

  /** Undoes or redoes, and goes to the level where that changed something, if it isn't this one. */
  function travel(step: (history: History<Dungeon>) => History<Dungeon>) {
    const next = step(history);
    if (next === history) return;
    setHistory(next);
    const { levels } = next.present;
    const here = levels.find(({ id }) => id === level.id);
    const [changed] = levels.filter((each) => !dungeon.levels.includes(each));
    if (!here) goToLevel(changed ?? levels[Math.min(levelAt, levels.length - 1)]);
    else if (here === level && changed) goToLevel(changed);
  }
  const takeBack = () => travel(undo);
  const putBack = () => travel(redo);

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
    // The side panel scrolls by them, when it's what was last clicked.
    else if ((key === 'pageup' || key === 'pagedown') && !(event.target instanceof Element && event.target.closest('.side'))) {
      const next = dungeon.levels[levelAt + (key === 'pageup' ? -1 : 1)];
      if (next) goToLevel(next);
    }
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
      takeOff();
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
        choosingDoorsFor={choosingDoors && pin ? pinTitle(pin, leads) : null}
        onDoorsChosen={() => setChoosingDoors(false)}
      />

      <div className="workspace">
        <div className="map-window">
          <MapView
            level={shown}
            view={view}
            onView={setView}
            onBox={onBox}
            behind={(faint !== '' && behind) || null}
            leads={leads}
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
          <LevelSwitch
            dungeon={dungeon}
            level={level}
            onGo={goToLevel}
            onAdd={() => {
              choose(null);
              setAdding({ where: 'below', pin: 0 });
              setSheet(true);
            }}
            faint={faint}
            onFaint={setFaint}
          />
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
          {sheet ? 'Back to the map' : selected ? roomTitle(selected.room, selected.number) : pin ? pinTitle(pin, leads) : adding ? 'New level' : 'Rooms and level'}
        </button>
        <aside className={sheet ? 'side open' : 'side'}>
          {adding ? (
            <NewLevel key={level.id} dungeon={dungeon} level={level} where={adding.where} pin={adding.pin} onAdd={add} onClose={() => setAdding(null)} />
          ) : selected ? (
            <RoomPanel
              key={`${level.id} ${room}`}
              level={level}
              leads={leads}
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
              onFill={ready && (() => fillUp(new Set([room])))}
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
              key={`${level.id} pin ${pin.id}`}
              level={level}
              pin={pin}
              isNew={chosen?.isNew === true}
              material={presetOf(level.recipe?.preset)?.material ?? MATERIALS[0].id}
              making={
                ready && {
                  rules: ready.rules,
                  party: dungeon.party,
                  tables,
                  onMakeUp: () => {
                    const making = stocking(stock);
                    const table = pin.kind === 'loot' ? tables.find(({ id }) => id === detailsOf(pin, 'loot').from) : null;
                    if (making) editLevel((level) => makeUpPin(level, pin.id, making, table));
                  },
                  onLock: (locked) => editLevel((level) => lockPin(level, pin.id, locked)),
                  onRerollItem: (at) => rollLoot(pin.id, (items, making, table) => rerollItem(items, at, making, table)),
                  onAnotherItem: () => rollLoot(pin.id, (items, making, table) => [...items, ...anotherItem(making, table)].slice(0, MOST_ROWS)),
                }
              }
              way={
                <WayPart
                  dungeon={dungeon}
                  level={level}
                  pin={pin}
                  lead={leads.get(pin.id)}
                  onRemake={(how) => apply((dungeon) => remake(dungeon, { level: level.id, pin: pin.id }, how))}
                  onWords={(leadsTo) => editLevel((level) => writeDetails(level, pin.id, 'way', { leadsTo }), `pin ${pin.id} leadsTo`)}
                  onFollow={follow}
                  onUnjoin={() => apply((dungeon) => unjoin(dungeon, { level: level.id, pin: pin.id }))}
                  onLeadTo={(to) => apply((dungeon) => leadTo(dungeon, { level: level.id, pin: pin.id }, to))}
                  onJoin={(other) => apply((dungeon) => join(dungeon, { level: level.id, pin: pin.id }, other))}
                  onNewLevel={(where) => setAdding({ where, pin: pin.id })}
                />
              }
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
              onRemove={takeOff}
              onClose={() => choose(null)}
            />
          ) : (
            <>
              <GeneratePanel
                level={level}
                recipe={recipe}
                stock={stock}
                own={own}
                onChange={(recipe) => setRecipes({ ...recipes, [level.id]: recipe })}
                onChoose={(place) => {
                  setRecipes({ ...recipes, [level.id]: { preset: place.preset, settings: place.settings, own: place.own?.id ?? '' } });
                  // The game master's own say what they're filled with, which goes with them when they do.
                  if (place.own || own) setStocks({ ...stocks, [level.id]: place.own ? place.stock : { settings: {} } });
                }}
                onGenerate={() => {
                  setSheet(false);
                  reroll((making) => generate(level, making));
                }}
                onRerollOnly={(what) => reroll((making) => rerollOnly(level, making, what), what === 'names')}
                onUnlock={() => editLevel((level) => lock(level, [...level.locked.keys()], false))}
              />
              <FillPanel
                dungeon={dungeon}
                level={level}
                ready={ready}
                failed={failed}
                onRetry={retry}
                stock={stock}
                onChange={(change) => setStocks({ ...stocks, [level.id]: { ...stocks[level.id], ...change } })}
                onParty={(party) => apply((dungeon) => ({ ...dungeon, party }), 'party')}
                onRules={(rules) => apply((dungeon) => changeRules(dungeon, rules), 'rules')}
                changeover={
                  <Changeover
                    dungeon={dungeon}
                    strays={left}
                    failed={lost}
                    onRetry={findOthers}
                    can={{
                      creature: !(dungeon.own.creatures || dungeon.rules === 'other') || using.rosters.some((roster) => roster.mixed && canMeet(roster)),
                      item: !(dungeon.own.loot || dungeon.rules === 'other') || using.tables.some((table) => table.mixed && canRoll(table)),
                    }}
                    onOpen={({ level: id, pin }) => goTo({ what: 'pin', id: pin }, levelOf(dungeon, id) ?? level)}
                    onSwap={(keys) => changing && apply((dungeon) => swap(dungeon, keys, changing))}
                    onReplace={replaceLeft}
                    onLeave={() => apply(settle)}
                  />
                }
                onUsing={(change, field) => apply((dungeon) => ({ ...dungeon, ...change }), field)}
                onFill={() => fillUp()}
                onUnlock={() => editLevel((level) => level.pins.reduce((level, { id }) => lockPin(level, id, false), level))}
              />
              <CheckPanel dungeon={dungeon} level={level} onOpen={openFinding} />
              <RoomList
                level={level}
                leads={leads}
                from={from}
                elsewhere={elsewhere}
                onGo={goToLevel}
                filter={filter}
                onFilter={setFilter}
                onOpen={(id) => goTo({ what: 'room', id })}
                onOpenPin={(id) => goTo({ what: 'pin', id })}
              />
              <LevelPanel
                key={`${level.id} ${level.width} ${level.height}`}
                dungeon={dungeon}
                level={level}
                onName={(name) => editLevel((level) => ({ ...level, name }), 'name')}
                onMove={(by) => apply((dungeon) => moveLevel(dungeon, level.id, by))}
                onRemove={takeAway}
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
