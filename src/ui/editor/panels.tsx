import { useId, useState } from 'react';
import { cellsOf, LARGEST, LONGEST, SMALLEST, type Level, type Room } from '../../engine/dungeon';
import { reachOf } from '../../engine/paths';
import { roomPlaces } from '../../engine/rooms';
import { gridOf } from '../../engine/topology/grid';

/** A room as it's listed: "3. Shrine", or "3. Unnamed room". */
export const roomTitle = (room: Room, number: number) => `${number}. ${room.name.trim() || 'Unnamed room'}`;

/** "1 square", "24 hexes". */
const count = (size: number, cell: string) => `${size} ${size === 1 ? cell : cell === 'hex' ? 'hexes' : `${cell}s`}`;

interface RoomPanelProps {
  level: Level;
  room: Room;
  number: number;
  onWrite(change: Partial<Omit<Room, 'id'>>, field: string): void;
  onRenumber(number: number): void;
  onFind(): void;
  onLock(locked: boolean): void;
  onReroll(): void;
  onRemove(): void;
  onClose(): void;
}

/** The selected room: its name, what to read aloud, and the game master's notes. */
export function RoomPanel({ level, room, number, onWrite, onRenumber, onFind, onLock, onReroll, onRemove, onClose }: RoomPanelProps) {
  const id = useId();
  const place = roomPlaces(level).get(room.id);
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
        </div>
      )}
      <div className="field">
        <label htmlFor={`${id}-name`}>Name</label>
        <input id={`${id}-name`} value={room.name} maxLength={LONGEST.name} placeholder="Guardroom" onChange={(event) => onWrite({ name: event.target.value }, 'name')} />
      </div>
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

/** Every room, numbered as on the map. */
export function RoomList({ level, onOpen }: { level: Level; onOpen(id: number): void }) {
  const places = roomPlaces(level);
  const reach = reachOf(level);
  return (
    <section className="side-panel">
      <h2>Rooms</h2>
      {level.rooms.length > 0 && !reach && <p className="hint">This level has no way in yet. Way in, among the tools, puts one there.</p>}
      {level.rooms.length === 0 ? (
        <p className="hint">None yet. Draw a block to dig one out, or use Rooms on an area you’ve painted.</p>
      ) : (
        <ol className="room-list">
          {level.rooms.map((room, i) => (
            <li key={room.id}>
              <button type="button" onClick={() => onOpen(room.id)}>
                {roomTitle(room, i + 1)}
                {!places.has(room.id) && <span className="hint"> · not on the map</span>}
                {reach?.get(room.id) === 'secret' && <span className="hint"> · by a secret door</span>}
                {reach?.get(room.id) === 'none' && <span className="warning"> · can’t be reached</span>}
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

interface LevelPanelProps {
  level: Level;
  onResize(width: number, height: number): void;
  onScale(scale: Level['scale']): void;
}

/** The level's size, and what a cell measures. */
export function LevelPanel({ level, onResize, onScale }: LevelPanelProps) {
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
  return (
    <section className="side-panel">
      <h2>Level</h2>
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
