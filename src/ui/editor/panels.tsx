import { useId, useMemo, useState } from 'react';
import { checkDungeon, type Finding } from '../../engine/check';
import { cellsOf, LARGEST, levelName, LONGEST, SMALLEST, type Dungeon, type Level, type Room } from '../../engine/dungeon';
import { find, NO_FILTER, type Filter, type Found } from '../../engine/find';
import { reachOf } from '../../engine/paths';
import { detailsOf, KIND_NAMES, PIN_KINDS, pinAt, pinsIn, pinTitle, WAY_NAMES, type Leads, type Pin, type PinKind } from '../../engine/pins';
import { roomPlaces } from '../../engine/rooms';
import { gridOf } from '../../engine/topology/grid';
import { isLoose } from '../../engine/stock/stock';
import { waysTo } from '../../engine/ways';
import { Badge } from './pinLooks';

/** A room as it's listed: "3. Shrine", or "3. Unnamed room". */
export const roomTitle = (room: Room, number: number) => `${number}. ${room.name.trim() || 'Unnamed room'}`;

/** "1 square", "24 hexes". */
const count = (size: number, cell: string) => `${size} ${size === 1 ? cell : cell === 'hex' ? 'hexes' : `${cell}s`}`;

interface RoomPanelProps {
  level: Level;
  leads: Leads;
  room: Room;
  number: number;
  onWrite(change: Partial<Omit<Room, 'id'>>, field: string): void;
  onRenumber(number: number): void;
  onFind(): void;
  onLock(locked: boolean): void;
  onReroll(): void;
  /** Makes up what's in it, or null until there's anything to make it up from. */
  onFill: (() => void) | null;
  onOpenPin(id: number): void;
  /** Puts a new pin somewhere in the room. */
  onAddPin(cell: number, kind: PinKind): void;
  onRemove(): void;
  onClose(): void;
}

/** The selected room: its name, what's in it, what to read aloud, and the game master's notes. */
export function RoomPanel({ level, leads, room, number, onWrite, onRenumber, onFind, onLock, onReroll, onFill, onOpenPin, onAddPin, onRemove, onClose }: RoomPanelProps) {
  const id = useId();
  const place = roomPlaces(level).get(room.id);
  const [adding, setAdding] = useState<PinKind>('encounter');
  const pins = pinsIn(level, room.id);
  const locked = place !== undefined && cellsOf(level, room.id).every((cell) => level.locked[cell]);
  return (
    <section className="side-panel" aria-label={`Room ${number}`}>
      <div className="row">
        <label htmlFor={`${id}-number`}>Room</label>
        <select id={`${id}-number`} value={number} title="Change its number" onChange={(event) => onRenumber(Number(event.target.value))}>
          {level.rooms.map((each, i) => (
            <option key={each.id} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
        <span className="hint">{place ? count(place.size, gridOf(level).topology.cell) : 'not on the map'}</span>
        <button type="button" className="link-button close" onClick={onClose}>
          All rooms
        </button>
      </div>
      {place && (
        <div className="row">
          <label className="check" title="Rerolling the level works round it">
            <input type="checkbox" checked={locked} onChange={(event) => onLock(event.target.checked)} />
            <span>Locked</span>
          </label>
          <button type="button" disabled={locked} title={locked ? 'Unlock it first' : 'Make this room again'} onClick={onReroll}>
            🎲 Reroll this room
          </button>
          <button type="button" disabled={!onFill} title="Make up its encounters, traps and loot. What’s yours or locked stays" onClick={onFill ?? undefined}>
            🎲 {pins.some(isLoose) ? 'Reroll what’s in it' : 'Fill it'}
          </button>
        </div>
      )}
      <div className="field">
        <label htmlFor={`${id}-name`}>Name</label>
        <input id={`${id}-name`} value={room.name} maxLength={LONGEST.name} placeholder="Guardroom" onChange={(event) => onWrite({ name: event.target.value }, 'name')} />
      </div>
      {pins.length > 0 && (
        <ul className="room-list" aria-label="In this room">
          {pins.map((pin) => (
            <PinItem key={pin.id} pin={pin} leads={leads} onOpen={onOpenPin} />
          ))}
        </ul>
      )}
      {place && (
        <div className="row">
          <select aria-label="Kind of pin to add" value={adding} onChange={(event) => setAdding(event.target.value as PinKind)}>
            {PIN_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {KIND_NAMES[kind]}
              </option>
            ))}
          </select>
          <button type="button" disabled={pinAt(level, place.middle) !== null} title={pinAt(level, place.middle) ? 'There’s a pin everywhere already' : 'Put one in this room'} onClick={() => onAddPin(place.middle, adding)}>
            Add it here
          </button>
        </div>
      )}
      <div className="field">
        <label htmlFor={`${id}-aloud`}>Read aloud</label>
        <textarea
          id={`${id}-aloud`}
          rows={4}
          value={room.readAloud}
          maxLength={LONGEST.readAloud}
          placeholder="What the players see, hear and smell"
          onChange={(event) => onWrite({ readAloud: event.target.value }, 'readAloud')}
        />
      </div>
      <div className="field">
        <label htmlFor={`${id}-notes`}>Notes</label>
        <textarea id={`${id}-notes`} rows={7} value={room.notes} maxLength={LONGEST.notes} placeholder="What only you know" onChange={(event) => onWrite({ notes: event.target.value }, 'notes')} />
      </div>
      {!place && <p className="hint">Its cells have all been filled in or given to other rooms. Choose Rooms, then “adds cells to a room”, to put it somewhere.</p>}
      <div className="row">
        {place && (
          <button type="button" onClick={onFind}>
            Show on the map
          </button>
        )}
        <button type="button" onClick={onRemove}>
          Remove the room
        </button>
      </div>
      <p className="hint">Removing it leaves its cells open. Undo brings it back.</p>
    </section>
  );
}

/** A pin in a list. */
function PinItem({ pin, leads, onOpen }: { pin: Pin; leads: Leads; onOpen(id: number): void }) {
  return (
    <li>
      <button type="button" className="pin-item" aria-label={`${KIND_NAMES[pin.kind]}: ${pinTitle(pin, leads)}`} onClick={() => onOpen(pin.id)}>
        <Badge of={pin} />
        <span>{pinTitle(pin, leads)}</span>
      </button>
    </li>
  );
}

/** "2 rooms and 1 pin". */
const tally = ({ rooms, pins }: Found) => [rooms.size > 0 && count(rooms.size, 'room'), pins.size > 0 && count(pins.size, 'pin')].filter(Boolean).join(' and ');

interface RoomListProps {
  level: Level;
  leads: Leads;
  /** Where the level can be come into. */
  from: readonly number[];
  /** What the filter finds on the other levels. */
  elsewhere: readonly { level: Level; name: string; found: Found }[];
  onGo(level: Level): void;
  filter: Filter;
  onFilter(filter: Filter): void;
  onOpen(id: number): void;
  onOpenPin(id: number): void;
}

/** Every room, numbered as on the map, with what's in each; or only those that are being looked for. */
export function RoomList({ level, leads, from, elsewhere, onGo, filter, onFilter, onOpen, onOpenPin }: RoomListProps) {
  const places = useMemo(() => roomPlaces(level), [level]);
  const reach = useMemo(() => reachOf(level, from), [level, from]);
  const found = useMemo(() => find(level, filter, leads), [level, filter, leads]);
  const counts = PIN_KINDS.map((kind) => [kind, level.pins.filter((pin) => pin.kind === kind).length] as const).filter(([kind, count]) => count > 0 || filter.kinds.includes(kind));
  const listed = (room: number) => pinsIn(level, room).filter((pin) => !found || found.pins.has(pin.id));
  const outside = listed(0);
  const pinList = (pins: readonly Pin[], label: string) =>
    pins.length > 0 && (
      <ul aria-label={label}>
        {pins.map((pin) => (
          <PinItem key={pin.id} pin={pin} leads={leads} onOpen={onOpenPin} />
        ))}
      </ul>
    );
  return (
    <section className="side-panel">
      <h2>Rooms</h2>
      {(level.rooms.length > 0 || level.pins.length > 0) && (
        <input type="search" aria-label="Search the rooms and pins" placeholder="Search the rooms and pins" value={filter.text} onChange={(event) => onFilter({ ...filter, text: event.target.value })} />
      )}
      {counts.length > 0 && (
        <div className="kinds" role="group" aria-label="Show only">
          {counts.map(([kind, count]) => {
            const only = filter.kinds.includes(kind);
            return (
              <button
                key={kind}
                type="button"
                aria-pressed={only}
                aria-label={`${KIND_NAMES[kind]}, ${count}`}
                title={`${only ? 'Show the rest too' : 'Show only these'}: ${KIND_NAMES[kind].toLowerCase()}`}
                onClick={() => onFilter({ ...filter, kinds: only ? filter.kinds.filter((each) => each !== kind) : [...filter.kinds, kind] })}
              >
                <Badge of={kind} />
                {count}
              </button>
            );
          })}
        </div>
      )}
      {found && (
        <p className="hint" role="status">
          {found.rooms.size === 0 && found.pins.size === 0 ? `Nothing’s like that${elsewhere.length > 0 ? ' on this level' : ''}.` : `Found ${tally(found)}.`}{' '}
          <button type="button" className="link-button" onClick={() => onFilter(NO_FILTER)}>
            Show everything
          </button>
        </p>
      )}
      {elsewhere.length > 0 && (
        <ul className="room-list" aria-label="On other levels">
          {elsewhere.map(({ level, name, found }) => (
            <li key={level.id}>
              <button type="button" onClick={() => onGo(level)}>
                {name}: {tally(found)}
              </button>
            </li>
          ))}
        </ul>
      )}
      {level.rooms.length > 0 && !reach && (
        <p className="hint">{leads.size > 0 ? 'None of the stairs to this level can be reached yet.' : 'This level has no way in yet. Way in, among the tools, puts one there.'}</p>
      )}
      {level.rooms.length === 0 && !found && <p className="hint">None yet. Draw a block to dig one out, or use Rooms on an area you’ve painted.</p>}
      {level.rooms.length > 0 && (
        <ol className="room-list" aria-label="Rooms">
          {level.rooms.map(
            (room, i) =>
              (!found || found.rooms.has(room.id)) && (
                <li key={room.id}>
                  <button type="button" onClick={() => onOpen(room.id)}>
                    {roomTitle(room, i + 1)}
                    {!places.has(room.id) && <span className="hint"> · not on the map</span>}
                    {reach?.get(room.id) === 'secret' && <span className="hint"> · by a secret door</span>}
                    {reach?.get(room.id) === 'none' && <span className="warning"> · can’t be reached</span>}
                  </button>
                  {pinList(listed(room.id), `In room ${i + 1}`)}
                </li>
              ),
          )}
        </ol>
      )}
      {outside.length > 0 && (
        <div className="room-list">
          <span className="hint">Not in any room</span>
          {pinList(outside, 'Not in any room')}
        </div>
      )}
    </section>
  );
}

/** What the dungeon check finds on every level, this one first, each with a way to whatever it's about. */
export function CheckPanel({ dungeon, level, onOpen }: { dungeon: Dungeon; level: Level; onOpen(finding: Finding): void }) {
  const findings = useMemo(() => checkDungeon(dungeon), [dungeon.levels]);
  if (findings.length === 0 && dungeon.levels.every(({ rooms, pins }) => rooms.length + pins.length === 0)) return null;
  const levels = [level, ...dungeon.levels.filter((other) => other !== level)].map((each) => ({ each, found: findings.filter((finding) => finding.level === each.id) })).filter(({ found }) => found.length > 0);
  return (
    <section className="side-panel">
      <h2>Check</h2>
      {findings.length === 0 ? (
        <p className="hint">Nothing looks wrong. Everything can be reached, and no pin’s been left blank.</p>
      ) : (
        <details>
          <summary>
            {findings.length} {findings.length === 1 ? 'thing' : 'things'} to look at
          </summary>
          {levels.map(({ each, found }) => (
            <div key={each.id}>
              {dungeon.levels.length > 1 && <h3>{levelName(dungeon, each.id)}</h3>}
              <ul className="room-list">
                {found.map((finding) => (
                  <li key={finding.says + finding.about?.id}>
                    {finding.about || each !== level ? (
                      <button type="button" onClick={() => onOpen(finding)}>
                        {finding.says}
                      </button>
                    ) : (
                      <p>{finding.says}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}

interface LevelPanelProps {
  dungeon: Dungeon;
  level: Level;
  onName(name: string): void;
  onMove(by: number): void;
  /** Takes the level away, and the ends of the ways to it that are on other levels too, if they're to go. */
  onRemove(ways: boolean): void;
  onResize(width: number, height: number): void;
  onScale(scale: Level['scale']): void;
}

/** The level itself: its name, its place among the others, its size, and what a cell measures. */
export function LevelPanel({ dungeon, level, onName, onMove, onRemove, onResize, onScale }: LevelPanelProps) {
  const id = useId();
  const cell = gridOf(level).topology.cell;
  const [width, setWidth] = useState(String(level.width));
  const [height, setHeight] = useState(String(level.height));
  // What's typed for a cell's length, while it isn't a length yet.
  const [length, setLength] = useState<string | null>(null);
  const [wide, high] = [Number(width), Number(height)];
  const fits = [wide, high].every((size) => Number.isInteger(size) && size >= SMALLEST && size <= LARGEST);
  const changed = wide !== level.width || high !== level.height;
  const smaller = wide < level.width || high < level.height;
  const [removing, setRemoving] = useState(false);
  const at = dungeon.levels.indexOf(level);
  const last = dungeon.levels.length - 1;
  const ends = removing ? waysTo(dungeon, level.id) : [];
  return (
    <section className="side-panel">
      <h2>Level</h2>
      <div className="field">
        <label htmlFor={`${id}-name`}>The level’s name</label>
        <input id={`${id}-name`} value={level.name} maxLength={LONGEST.name} placeholder={`Level ${at + 1}`} onChange={(event) => onName(event.target.value)} />
      </div>
      {last > 0 && !removing && (
        <div className="row">
          <button type="button" disabled={at === 0} onClick={() => onMove(-1)}>
            Move it up
          </button>
          <button type="button" disabled={at === last} onClick={() => onMove(1)}>
            Move it down
          </button>
          <button type="button" onClick={() => setRemoving(true)}>
            Remove it
          </button>
        </div>
      )}
      {last > 0 && removing && (
        <div className="side-panel" role="group" aria-label="Remove the level">
          {ends.length === 0 ? (
            <p>Remove {levelName(dungeon, level.id)}, and everything on it?</p>
          ) : (
            <>
              <p>Without {levelName(dungeon, level.id)}, {ends.length === 1 ? 'this leads' : 'these lead'} nowhere:</p>
              <ul>
                {ends.map(({ level: other, pin }) => (
                  <li key={`${other.id} ${pin.id}`}>
                    {pin.title.trim() || WAY_NAMES[detailsOf(pin, 'way').how]}, on {levelName(dungeon, other.id)}
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="row">
            {ends.length > 0 && (
              <button type="button" onClick={() => onRemove(true)}>
                Remove it and {ends.length === 1 ? 'that' : 'those'}
              </button>
            )}
            <button type="button" onClick={() => onRemove(false)}>
              {ends.length > 0 ? 'Remove only the level' : 'Remove it'}
            </button>
            <button type="button" onClick={() => setRemoving(false)}>
              Keep it
            </button>
          </div>
          <p className="hint">Undo brings everything back.</p>
        </div>
      )}
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault();
          if (fits && changed) onResize(wide, high);
        }}
      >
        <input type="number" aria-label="Width" min={SMALLEST} max={LARGEST} value={width} onChange={(event) => setWidth(event.target.value)} />
        by
        <input type="number" aria-label="Height" min={SMALLEST} max={LARGEST} value={height} onChange={(event) => setHeight(event.target.value)} />
        <button type="submit" disabled={!fits || !changed}>
          Resize
        </button>
      </form>
      {!fits && (
        <p className="warning">
          A level is from {SMALLEST} to {LARGEST} {cell === 'hex' ? 'hexes' : 'squares'} each way.
        </p>
      )}
      {fits && smaller && <p className="hint">Whatever’s past the new right and bottom edges will go. Undo brings it back.</p>}
      <div className="row">
        <label htmlFor={`${id}-length`}>A {cell} is</label>
        <input
          id={`${id}-length`}
          type="number"
          min={0}
          step="any"
          value={length ?? level.scale.length}
          onChange={(event) => {
            const value = Number(event.target.value);
            const good = value > 0 && value <= 10_000;
            setLength(good && String(value) === event.target.value ? null : event.target.value);
            if (good) onScale({ ...level.scale, length: value });
          }}
          onBlur={() => setLength(null)}
        />
        <input className="unit" aria-label="Unit" value={level.scale.unit} maxLength={LONGEST.unit} onChange={(event) => onScale({ ...level.scale, unit: event.target.value })} />
        across
      </div>
    </section>
  );
}
