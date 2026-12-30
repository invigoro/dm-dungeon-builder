import { EDGES, GROUNDS, type Edge, type Ground } from '../../engine/dungeon';
import { KIND_NAMES, PIN_KINDS, pinTitle, type Pin, type PinKind } from '../../engine/pins';
import type { Action } from '../../engine/stroke';
import type { GridKind } from '../../engine/topology/topology';
import { EDGE_NAMES, GROUND_NAMES } from './drawing';
import { Badge } from './pinLooks';

/** The tools, each with its key. */
export const TOOLS = [
  { id: 'select', name: 'Select', key: 'v', icon: 'M6 3l12 10h-7l-4 6z' },
  { id: 'block', name: 'Block', key: 'b', icon: 'M4 6h16v12h-16z' },
  { id: 'paint', name: 'Paint', key: 'p', icon: 'M20 4l-9 9M11 13c-3 -1 -5 1 -5 4c0 1 -1 2 -2 2c5 2 9 0 9 -4z' },
  { id: 'erase', name: 'Erase', key: 'e', icon: 'M9 19l-5 -5l9 -9l7 7l-7 7zM8 10l7 7M9 19h11' },
  { id: 'edge', name: 'Doors', key: 'd', icon: 'M6 20v-16h12v16M3 20h18M14.5 12v1' },
  { id: 'room', name: 'Rooms', key: 'r', icon: 'M4 5h16v14h-16zM11 10l2 -1.5v7' },
  { id: 'pin', name: 'Pins', key: 'i', icon: 'M12 21c-4 -5 -6.5 -8 -6.5 -11.5a6.5 6.5 0 0 1 13 0c0 3.5 -2.5 6.5 -6.5 11.5zM12 7v5M9.5 9.5h5' },
  { id: 'way-in', name: 'Way in', key: 'w', icon: 'M12 3v11M7 9.5l5 5l5 -5M4 20h16' },
  { id: 'reroll', name: 'Reroll', key: 'g', icon: 'M5 5h14v14h-14zM9 9v.01M15 9v.01M12 12v.01M9 15v.01M15 15v.01' },
] as const;
export type Tool = (typeof TOOLS)[number]['id'];

/** What the tools are set to, kept as the game master goes from one to another. */
export interface Settings {
  tool: Tool;
  ground: Ground;
  blockGround: Ground;
  walls: boolean;
  asRoom: boolean;
  edge: Edge;
  /** What the room tool does: makes an area a room, or puts cells in the selected room or takes them out of any. */
  rooms: 'area' | 'add' | 'take';
  /** What the pin tool puts down: a new one of a kind, or a copy of one. */
  pin: PinKind | Pin;
  /** What dragging with the reroll tool does to an area: makes it again, or keeps it from being, or lets it be. */
  reroll: 'reroll' | 'keep' | 'free';
}

export const FIRST_SETTINGS: Settings = { tool: 'block', ground: 'floor', blockGround: 'floor', walls: true, asRoom: true, edge: 'door', rooms: 'area', pin: 'encounter', reroll: 'reroll' };

/** What a stroke would do now, or null when dragging moves the map instead, or there's no room to add to. */
export function actionOf(settings: Settings, selected: number): Action | null {
  switch (settings.tool) {
    case 'select':
      return null;
    case 'paint':
      return { tool: 'paint', ground: settings.ground };
    case 'erase':
      return { tool: 'paint', ground: 'solid' };
    case 'block':
      return { tool: 'block', ground: settings.blockGround, walls: settings.walls, room: settings.asRoom };
    case 'edge':
      return { tool: 'edge', edge: settings.edge };
    case 'room':
      if (settings.rooms === 'area') return { tool: 'area' };
      if (settings.rooms === 'take') return { tool: 'assign', room: 0 };
      return selected === 0 ? null : { tool: 'assign', room: selected };
    case 'pin':
      return { tool: 'pin', from: settings.pin };
    case 'way-in':
      return { tool: 'way-in' };
    case 'reroll':
      return settings.reroll === 'reroll' ? { tool: 'reroll' } : { tool: 'lock', locked: settings.reroll === 'keep' };
  }
}

interface ToolbarProps {
  settings: Settings;
  onChange(settings: Settings): void;
  kind: GridKind;
  /** The selected room's number and name, if there is one. */
  room: string | null;
  /** The pin whose doors are being chosen, by its title, which takes the place of the tool's own settings. */
  choosingDoorsFor: string | null;
  onDoorsChosen(): void;
}

/** The tools, and what the one in hand is set to. */
export function Toolbar({ settings, onChange, kind, room, choosingDoorsFor, onDoorsChosen }: ToolbarProps) {
  const set = (change: Partial<Settings>) => onChange({ ...settings, ...change });
  return (
    <div className="toolbar">
      <div className="tools" role="group" aria-label="Tools">
        {TOOLS.map(({ id, name, key, icon }) => (
          <button key={id} type="button" className="tool" aria-pressed={settings.tool === id} title={`${name} (${key.toUpperCase()})`} onClick={() => set({ tool: id })}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon} />
            </svg>
            {name}
          </button>
        ))}
      </div>
      {choosingDoorsFor !== null ? (
        <div className="tool-options">
          <span>Click each door that “{choosingDoorsFor}” opens, or click it again if it doesn’t.</span>
          <button type="button" className="small" onClick={onDoorsChosen}>
            Done
          </button>
        </div>
      ) : (
        <div className="tool-options">
          {settings.tool === 'select' && <span className="hint">Drag to move the map, or a pin to move that. Click a room or a pin to open it.</span>}
          {settings.tool === 'pin' && (
            <>
              {typeof settings.pin !== 'string' && (
                <button type="button" className="kind" aria-pressed="true" title="Stop copying it" onClick={() => typeof settings.pin !== 'string' && set({ pin: settings.pin.kind })}>
                  <Badge kind={settings.pin.kind} icon={settings.pin.icon} />
                  Copies of “{pinTitle(settings.pin)}”
                </button>
              )}
              <span className="kinds" role="group" aria-label="Kind of pin to put down">
                {PIN_KINDS.map((each) => (
                  <button key={each} type="button" aria-pressed={settings.pin === each} title={`Click the map to put ${each === 'way' ? 'stairs' : /^[aei]/.test(each) ? `an ${each}` : each === 'loot' ? 'loot' : `a ${each}`} there`} onClick={() => set({ pin: each })}>
                    <Badge kind={each} />
                    {KIND_NAMES[each]}
                  </button>
                ))}
              </span>
            </>
          )}
          {settings.tool === 'block' && (
            <>
              <GroundChoice label="Ground" value={settings.blockGround} onPick={(blockGround) => set({ blockGround })} />
              <label className="check">
                <input type="checkbox" checked={settings.walls} onChange={(event) => set({ walls: event.target.checked })} />
                <span>Walls</span>
              </label>
              <label className="check">
                <input type="checkbox" checked={settings.asRoom} onChange={(event) => set({ asRoom: event.target.checked })} />
                <span>Make a room</span>
              </label>
              <span className="hint">{kind === 'hex' ? 'Drag from the middle outwards.' : 'Drag from corner to corner.'}</span>
            </>
          )}
          {settings.tool === 'paint' && <GroundChoice label="Ground" value={settings.ground} onPick={(ground) => set({ ground })} />}
          {settings.tool === 'erase' && <span className="hint">Fills cells back in, and clears any doors round them.</span>}
          {settings.tool === 'edge' && (
            <>
              <label>
                Put up{' '}
                <select value={settings.edge} onChange={(event) => set({ edge: event.target.value as Edge })}>
                  {EDGES.map((edge) => (
                    <option key={edge} value={edge}>
                      {EDGE_NAMES[edge]}
                    </option>
                  ))}
                </select>
              </label>
              <span className="hint">Click between two open cells, or drag along. Click again to take it down.</span>
            </>
          )}
          {settings.tool === 'room' && (
            <>
              <label>
                Clicking{' '}
                <select value={settings.rooms} onChange={(event) => set({ rooms: event.target.value as Settings['rooms'] })}>
                  <option value="area">makes an area a room</option>
                  <option value="add">adds cells to a room</option>
                  <option value="take">takes cells out of rooms</option>
                </select>
              </label>
              <span className="hint">
                {settings.rooms === 'area' && 'It fills out to the walls and doors.'}
                {settings.rooms === 'add' && (room ? `Adding to ${room}.` : 'Click a room first, to choose it.')}
                {settings.rooms === 'take' && 'The cells stay open.'}
              </span>
            </>
          )}
          {settings.tool === 'way-in' && <span className="hint">Click where the level’s entered. Rooms are numbered from there. Click it again to take it away.</span>}
          {settings.tool === 'reroll' && (
            <>
              <label>
                Dragging{' '}
                <select value={settings.reroll} onChange={(event) => set({ reroll: event.target.value as Settings['reroll'] })}>
                  <option value="reroll">rerolls an area</option>
                  <option value="keep">locks an area</option>
                  <option value="free">unlocks an area</option>
                </select>
              </label>
              <span className="hint">
                {settings.reroll === 'reroll' && 'With every room it touches. What’s striped is locked, and stays.'}
                {settings.reroll === 'keep' && 'What’s striped is locked: rerolling works round it.'}
                {settings.reroll === 'free' && 'Rerolling can then replace what’s there, and anything written about it.'}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function GroundChoice({ label, value, onPick }: { label: string; value: Ground; onPick(ground: Ground): void }) {
  return (
    <label>
      {label}{' '}
      <select value={value} onChange={(event) => onPick(event.target.value as Ground)}>
        {GROUNDS.map((ground) => (
          <option key={ground} value={ground}>
            {GROUND_NAMES[ground]}
          </option>
        ))}
      </select>
    </label>
  );
}
