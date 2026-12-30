import { useId, useState, type ReactNode } from 'react';
import { levelName, LONGEST, MOST_LEVELS, newLevel, roomOf, SOLID, type Dungeon, type Level } from '../../engine/dungeon';
import { freeName, type Adding } from '../../engine/levels';
import { detailsOf, longest, pinOf, pinTitle, WAY_NAMES, WAYS, type Lead, type Pin, type WayKind } from '../../engine/pins';
import type { GridKind } from '../../engine/topology/topology';
import { looseWays, type EndId } from '../../engine/ways';
import { randomSeed } from '../../kit/rng';
import { usePlaces } from '../ownPlaces';
import { PlaceOptions } from '../PlaceOptions';
import { SizePicker, type Size } from '../SizePicker';
import type { Stock } from './FillPanel';
import { roomTitle } from './panels';

/** Which of the levels next to this one shows through it, if either. */
export type Faint = '' | 'above' | 'below';

interface LevelSwitchProps {
  dungeon: Dungeon;
  level: Level;
  onGo(level: Level): void;
  onAdd(): void;
  faint: Faint;
  onFaint(faint: Faint): void;
}

/** Over the map: which level it is, and the way to the others. With only one, it's just a way to add another. */
export function LevelSwitch({ dungeon, level, onGo, onAdd, faint, onFaint }: LevelSwitchProps) {
  const { levels } = dungeon;
  const at = levels.indexOf(level);
  const [above, below] = [levels[at - 1], levels[at + 1]];
  return (
    <div className="levels" role="group" aria-label="Levels">
      {levels.length > 1 && (
        <div className="row">
          <button type="button" aria-label="The level above" title="The level above (Page Up)" disabled={!above} onClick={() => onGo(above)}>
            ▲
          </button>
          <button type="button" aria-label="The level below" title="The level below (Page Down)" disabled={!below} onClick={() => onGo(below)}>
            ▼
          </button>
          <select aria-label="Level" value={level.id} onChange={(event) => onGo(levels.find(({ id }) => id === event.target.value)!)}>
            {levels.map(({ id, name }, i) => (
              <option key={id} value={id}>
                {name.trim() ? `${i + 1}. ${name.trim()}` : levelName(dungeon, id)}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="row small">
        {levels.length > 1 && (
          <select aria-label="Show another level faintly" title="To line up walls and stairs" value={(faint === 'above' && above) || (faint === 'below' && below) ? faint : ''} onChange={(event) => onFaint(event.target.value as Faint)}>
            <option value="">Only this level</option>
            {above && <option value="above">With {levelName(dungeon, above.id)}, above</option>}
            {below && <option value="below">With {levelName(dungeon, below.id)}, below</option>}
          </select>
        )}
        <button
          type="button"
          disabled={levels.length >= MOST_LEVELS}
          title={levels.length >= MOST_LEVELS ? `A dungeon has ${MOST_LEVELS} levels at most` : 'Add a level above or below this one'}
          onClick={onAdd}
        >
          + Level
        </button>
      </div>
    </div>
  );
}

const DRAWN = 'drawn';

interface NewLevelProps {
  dungeon: Dungeon;
  /** The level it goes next to. */
  level: Level;
  /** Where to start with it. */
  where: Adding['where'];
  /** The way on that level that's to lead to it, or 0 for a new one. */
  pin: number;
  /** Adds it, and fills it if it's said what with. */
  onAdd(adding: Adding, stock: Stock | null): void;
  onClose(): void;
}

/** Adding a level: what it is, where it goes, and how it's joined to the one that's open. */
export function NewLevel({ dungeon, level, where: first, pin: pinId, onAdd, onClose }: NewLevelProps) {
  const id = useId();
  const pin = pinOf(level, pinId);
  const [where, setWhere] = useState(first);
  const places = usePlaces();
  const [chosen, setChosen] = useState(places[0].key);
  /** What to generate, or nothing if it's to be drawn. */
  const place = places.find(({ key }) => key === chosen);
  // Stairs that say where they lead have named it already.
  const [name, setName] = useState(pin ? detailsOf(pin, 'way').leadsTo.trim().replace(/^the /i, '').replace(/^./, (letter) => letter.toUpperCase()) : '');
  const [kind, setKind] = useState<GridKind>(level.kind);
  const [size, setSize] = useState<Size | null>({ width: level.width, height: level.height });
  const [way, setWay] = useState<WayKind | ''>(pin ? detailsOf(pin, 'way').how : 'stairs');
  // As the others are.
  const [filling, setFilling] = useState(dungeon.levels.some(({ stock }) => stock !== null));
  const here = levelName(dungeon, level.id);
  const nowhere = level.ground.every((ground) => ground === SOLID);
  return (
    <form
      className="side-panel"
      aria-label="New level"
      onSubmit={(event) => {
        event.preventDefault();
        if (!size) return;
        const called = name.trim() || (place ? freeName(dungeon, place.name) : '');
        onAdd({ beside: level.id, where, level: newLevel(kind, size.width, size.height, called), making: place ? { preset: place.preset, settings: place.settings } : null, way: way || null, pin: pinId, seed: randomSeed() }, place && filling ? place.stock : null);
      }}
    >
      <div className="row">
        <h2>New level</h2>
        <button type="button" className="link-button close" onClick={onClose}>
          Never mind
        </button>
      </div>
      <div className="row">
        <label htmlFor={`${id}-where`}>Goes</label>
        <select id={`${id}-where`} value={where} onChange={(event) => setWhere(event.target.value as Adding['where'])}>
          <option value="below">below {here}</option>
          <option value="above">above {here}</option>
        </select>
      </div>
      <div className="row">
        <label htmlFor={`${id}-place`}>Kind of place</label>
        <select id={`${id}-place`} value={place?.key ?? DRAWN} onChange={(event) => setChosen(event.target.value)}>
          <PlaceOptions places={places} />
          <option value={DRAWN}>Draw it yourself</option>
        </select>
      </div>
      {place && (
        <label className="check">
          <input type="checkbox" checked={filling} onChange={(event) => setFilling(event.target.checked)} />
          <span>Fill it with encounters, traps and loot</span>
        </label>
      )}
      <div className="field">
        <label htmlFor={`${id}-name`}>Name</label>
        <input id={`${id}-name`} value={name} maxLength={LONGEST.name} placeholder={place ? freeName(dungeon, place.name) : 'You can name it later'} onChange={(event) => setName(event.target.value)} />
      </div>
      <div className="row">
        <label htmlFor={`${id}-kind`}>Grid</label>
        <select id={`${id}-kind`} value={kind} onChange={(event) => setKind(event.target.value as GridKind)}>
          <option value="square">Squares</option>
          <option value="hex">Hexes</option>
        </select>
      </div>
      <SizePicker same={level} cells={kind === 'hex' ? 'hexes' : 'squares'} onPick={setSize} />
      <div className="row">
        <label htmlFor={`${id}-way`}>Joined by</label>
        <select id={`${id}-way`} value={way} onChange={(event) => setWay(event.target.value as WayKind | '')}>
          {WAYS.map((each) => (
            <option key={each} value={each}>
              {WAY_NAMES[each]}
            </option>
          ))}
          {!pin && <option value="">Nothing yet</option>}
        </select>
      </div>
      {way !== '' && (
        <p className="hint">
          {nowhere && !pin
            ? `Nothing’s been dug out on ${here} yet, so there’s nowhere to join it from. You can join them later.`
            : `${pin ? `It’s joined by “${pinTitle(pin)}”, and` : 'Each level gets an end of it, and you can move them. It'} comes out in the same place on both levels if there’s somewhere to stand.`}
        </p>
      )}
      <div className="row">
        <button type="submit" className="primary" disabled={!size}>
          {place ? '🎲 Generate it' : 'Start drawing it'}
        </button>
      </div>
    </form>
  );
}

interface WayPartProps {
  dungeon: Dungeon;
  level: Level;
  pin: Pin;
  /** Where it goes, if it's joined to anything. */
  lead: Lead | undefined;
  onRemake(how: WayKind): void;
  onWords(leadsTo: string): void;
  /** Goes to its other end. */
  onFollow(): void;
  onUnjoin(): void;
  /** Joins it to another level by a new pin there. */
  onLeadTo(level: string): void;
  /** Joins it to a way that's there already. */
  onJoin(other: EndId): void;
  /** Starts a new level for it to lead to. */
  onNewLevel(where: Adding['where']): void;
}

/** Where stairs and the like go: to another level, or somewhere that's only in words. */
export function WayPart({ dungeon, level, pin, lead, onRemake, onWords, onFollow, onUnjoin, onLeadTo, onJoin, onNewLevel }: WayPartProps) {
  const id = useId();
  const { how, leadsTo } = detailsOf(pin, 'way');
  const there = lead && dungeon.levels.find((level) => level.id === lead.level);
  const cell = there && pinOf(there, lead.pin)?.cell;
  const room = there && cell !== undefined ? roomOf(there, there.roomAt[cell]) : null;
  const noun = WAY_NAMES[how].toLowerCase();
  return (
    <>
      <div className="row">
        <label htmlFor={`${id}-how`}>Kind of way</label>
        <select id={`${id}-how`} value={how} onChange={(event) => onRemake(event.target.value as WayKind)}>
          {WAYS.map((each) => (
            <option key={each} value={each}>
              {WAY_NAMES[each]}
            </option>
          ))}
        </select>
      </div>
      {lead ? (
        <Leads says={`Leads ${lead.says}${room ? `, into ${roomTitle(room.room, room.number)}` : ''}`}>
          <button type="button" className="primary" onClick={onFollow}>
            {lead.turn === '' ? 'Go through it' : `Go ${lead.turn}`}
          </button>
          <button type="button" title="Both ends stay where they are, and lead nowhere" onClick={onUnjoin}>
            Unjoin
          </button>
        </Leads>
      ) : (
        <>
          <div className="field">
            <label htmlFor={`${id}-to`}>Leads to</label>
            <select
              id={`${id}-to`}
              value=""
              onChange={(event) => {
                const [what, to, end] = event.target.value.split(' ');
                if (what === 'add') onNewLevel(to as Adding['where']);
                else if (what === 'level') onLeadTo(to);
                else if (what === 'way') onJoin({ level: to, pin: Number(end) });
              }}
            >
              <option value="">Somewhere there’s no map of</option>
              {dungeon.levels
                .filter((other) => other !== level)
                .map((other) => (
                  <optgroup key={other.id} label={levelName(dungeon, other.id)}>
                    <option value={`level ${other.id}`}>
                      {how === 'stairs' ? 'New stairs' : `A new ${noun}`} there, in the same place
                    </option>
                    {looseWays(dungeon, other).map((loose) => {
                      const room = roomOf(other, other.roomAt[loose.cell]);
                      return (
                        <option key={loose.id} value={`way ${other.id} ${loose.id}`}>
                          {pinTitle(loose)}
                          {room ? `, in room ${room.number}` : ''}
                        </option>
                      );
                    })}
                  </optgroup>
                ))}
              {dungeon.levels.length < MOST_LEVELS && (
                <optgroup label="A new level">
                  <option value="add below">Below this one…</option>
                  <option value="add above">Above this one…</option>
                </optgroup>
              )}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${id}-words`}>Where that is</label>
            <input id={`${id}-words`} value={leadsTo} maxLength={longest('leadsTo')} placeholder="the cellars" onChange={(event) => onWords(event.target.value)} />
          </div>
        </>
      )}
    </>
  );
}

const Leads = ({ says, children }: { says: string; children: ReactNode }) => (
  <div className="field">
    <span>{says}</span>
    <div className="row">{children}</div>
  </div>
);
