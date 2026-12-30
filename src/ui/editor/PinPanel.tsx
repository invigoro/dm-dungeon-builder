import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { DOORS, edgeCode, roomOf, type Level } from '../../engine/dungeon';
import { written } from '../../engine/loot/dice';
import { worthOf } from '../../engine/loot/loot';
import { priced } from '../../engine/loot/money';
import { canRoll, readLoot, YOUR_ITEMS, type LootTable } from '../../engine/loot/tables';
import { detailsOf, HARDNESS, isBlank, KIND_NAMES, longest, PIN_KINDS, ROWS, type Creature, type Details, type Item, type Pin, type PinKind } from '../../engine/pins';
import { roomSize } from '../../engine/rooms';
import type { Party, Ruleset } from '../../engine/rules';
import { measure } from '../../engine/stock/encounters';
import { canMakeUp } from '../../engine/stock/stock';
import { PUZZLES, type PuzzleLink } from '../../sisters/daedalus';
import { IconPicker } from '../IconPicker';
import { roomTitle } from './panels';
import { Badge } from './pinLooks';
import { Rows } from '../Rows';
import { isYours, keepItem, tables as tableStore } from '../tables';
import { HARDNESS_NAMES } from './FillPanel';
import { InscriptionPart, PuzzlePart } from './Sisters';

/** What a pin of each kind might be called. */
const TITLES: Record<PinKind, string> = {
  encounter: 'Wolves in the straw',
  trap: 'Swinging blade',
  challenge: 'The broken bridge',
  puzzle: 'The four braziers',
  inscription: 'Words over the door',
  loot: 'The miller’s strongbox',
  character: 'Old Marrow, the ferryman',
  feature: 'A cracked bell',
  way: 'Spiral stairs',
  note: 'They can hear the river from here',
};

type Common = Partial<Pick<Pin, 'kind' | 'icon' | 'title' | 'readAloud' | 'notes'>>;

/** What it takes to make up what's in a pin. */
export interface MakingUp {
  rules: Ruleset;
  party: Party;
  /** The game master's loot tables. */
  tables: readonly LootTable[];
  onMakeUp(): void;
  /** Keeps a pin that's been made up, or lets it go. */
  onLock(locked: boolean): void;
  onRerollItem(at: number): void;
  onAnotherItem(): void;
}

interface PinPanelProps {
  level: Level;
  pin: Pin;
  /** Whether it's only just been put there, so its title's what's wanted next. */
  isNew: boolean;
  /** The material inscriptions in this kind of place usually have. */
  material: string;
  /** Null until the rules are here. */
  making: MakingUp | null;
  /** For stairs and the like: where they lead. */
  way: ReactNode;
  /** Whether the doors it opens are being chosen on the map. */
  choosingDoors: boolean;
  onWrite(change: Common, field: string): void;
  onDetails<K extends PinKind>(kind: K, change: Partial<Details[K]>, field: string): void;
  onChooseDoors(choosing: boolean): void;
  onRoom(id: number): void;
  onFind(): void;
  onCopy(): void;
  onRemove(): void;
  onClose(): void;
}

/** The selected pin: what it is, and everything about it. */
export function PinPanel({ level, pin, isNew, material, making, way, choosingDoors, onWrite, onDetails, onChooseDoors, onRoom, onFind, onCopy, onRemove, onClose }: PinPanelProps) {
  const id = useId();
  const [picking, setPicking] = useState(false);
  const title = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (isNew) title.current?.focus({ preventScroll: true });
  }, []);
  const room = roomOf(level, level.roomAt[pin.cell]);
  const hasDoors = pin.opens.length > 0 || DOORS.some((door) => level.edges.includes(edgeCode(door)));
  return (
    <section className="side-panel" aria-label={`${KIND_NAMES[pin.kind]} pin`}>
      <div className="row">
        <button type="button" className="badge-button" aria-label="Change its picture" title="Change its picture" aria-expanded={picking} onClick={() => setPicking(!picking)}>
          <Badge of={pin} />
        </button>
        <select aria-label="Kind of pin" value={pin.kind} onChange={(event) => onWrite({ kind: event.target.value as PinKind }, 'kind')}>
          {PIN_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {KIND_NAMES[kind]}
            </option>
          ))}
        </select>
        <button type="button" className="link-button close" onClick={onClose}>
          All rooms
        </button>
      </div>
      {picking && <IconPicker label="Picture for this pin" value={pin.icon || undefined} onPick={(icon) => onWrite({ icon: icon ?? '' }, 'icon')} onClose={() => setPicking(false)} />}
      <p className="hint">
        {room ? (
          <>
            In{' '}
            <button type="button" className="link-button inline" onClick={() => onRoom(room.room.id)}>
              {roomTitle(room.room, room.number)}
            </button>
          </>
        ) : (
          'Not in any room'
        )}
      </p>
      {canMakeUp(pin.kind) && (
        <div className="row">
          {pin.made && (
            <label className="check" title="Rerolling the level, or what’s in it, leaves this alone">
              <input type="checkbox" checked={pin.locked === true} disabled={!making} onChange={(event) => making?.onLock(event.target.checked)} />
              <span>Locked</span>
            </label>
          )}
          <button type="button" disabled={!making || pin.locked} title={pin.locked ? 'Unlock it first' : pin.made || isBlank(pin) ? undefined : 'It takes the place of what’s written here. Undo brings that back'} onClick={making?.onMakeUp}>
            🎲 {pin.made ? 'Reroll it' : isBlank(pin) ? 'Make one up' : 'Make up another'}
          </button>
          {pin.made && !pin.locked && <span className="hint">Changing it keeps it.</span>}
        </div>
      )}
      <div className="field">
        <label htmlFor={`${id}-title`}>Title</label>
        <input id={`${id}-title`} ref={title} value={pin.title} maxLength={longest('title')} placeholder={TITLES[pin.kind]} onChange={(event) => onWrite({ title: event.target.value }, 'title')} />
      </div>
      {pin.kind === 'way' ? way : <KindParts level={level} pin={pin} material={material} making={making} onWrite={onWrite} onDetails={onDetails} />}
      <Words label="Read aloud" value={pin.readAloud} field="readAloud" rows={3} placeholder="What the players see, hear and smell" onChange={(readAloud) => onWrite({ readAloud }, 'readAloud')} />
      <Words label="Notes" value={pin.notes} field="notes" rows={4} placeholder="What only you know" onChange={(notes) => onWrite({ notes }, 'notes')} />
      {hasDoors && (
        <div className="row">
          <span>{pin.opens.length === 0 ? 'Opens no doors' : `Opens ${pin.opens.length} ${pin.opens.length === 1 ? 'door' : 'doors'}`}</span>
          <button type="button" className="small" aria-pressed={choosingDoors} title="With a key, a lever or an answer. The check then sees that it can be got to first" onClick={() => onChooseDoors(!choosingDoors)}>
            {choosingDoors ? 'Done choosing' : 'Choose doors'}
          </button>
        </div>
      )}
      <div className="row">
        <button type="button" onClick={onFind}>
          Show on the map
        </button>
        <button type="button" title="Then click wherever a copy goes" onClick={onCopy}>
          Copy
        </button>
        <button type="button" title="Undo brings it back" onClick={onRemove}>
          Remove
        </button>
      </div>
    </section>
  );
}

interface WordsProps {
  label: string;
  value: string;
  /** Which of a pin's fields it is, for how long it can be. */
  field: string;
  placeholder: string;
  rows?: number;
  onChange(value: string): void;
}

function Words({ label, value, field, placeholder, rows = 2, onChange }: WordsProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={rows} value={value} maxLength={longest(field)} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

/** What only this kind of pin has. */
function KindParts({ level, pin, material, making, onWrite, onDetails }: Pick<PinPanelProps, 'level' | 'pin' | 'material' | 'making' | 'onWrite' | 'onDetails'>) {
  const says = making?.rules.says;
  switch (pin.kind) {
    case 'encounter':
      return <EncounterPart details={detailsOf(pin, 'encounter')} making={making} onWrite={(change, field) => onDetails('encounter', change, field)} />;
    case 'trap': {
      const { noticed, setOff, does, disarmed } = detailsOf(pin, 'trap');
      return (
        <>
          <Words label="How it’s noticed" value={noticed} field="noticed" placeholder={says?.noticed ?? ''} onChange={(noticed) => onDetails('trap', { noticed }, 'noticed')} />
          <Words label="What sets it off" value={setOff} field="setOff" placeholder="Opening the far door" onChange={(setOff) => onDetails('trap', { setOff }, 'setOff')} />
          <Words label="What it does" value={does} field="does" placeholder="A blade swings from the ceiling" onChange={(does) => onDetails('trap', { does }, 'does')} />
          <Words label="How it’s disarmed" value={disarmed} field="disarmed" placeholder={says?.disarmed ?? ''} onChange={(disarmed) => onDetails('trap', { disarmed }, 'disarmed')} />
        </>
      );
    }
    case 'challenge': {
      const { stands, ways } = detailsOf(pin, 'challenge');
      return (
        <>
          <Words label="What stands in the way" value={stands} field="stands" placeholder="Twenty feet of black water" onChange={(stands) => onDetails('challenge', { stands }, 'stands')} />
          <Rows
            each="Way"
            label="Ways past it"
            columns={[
              { field: 'dc', label: 'How hard', placeholder: says?.dc ?? '', short: true },
              { field: 'how', label: 'How', placeholder: 'swim, in light armour' },
            ]}
            rows={ways}
            blank={ROWS.ways}
            onChange={(ways, field) => onDetails('challenge', { ways }, `ways ${field}`)}
          />
        </>
      );
    }
    case 'loot':
      return <LootPart details={detailsOf(pin, 'loot')} making={making} onWrite={(change, field) => onDetails('loot', change, field)} />;
    case 'puzzle':
      return (
        <PuzzlePart
          details={detailsOf(pin, 'puzzle')}
          title={pin.title}
          intro={pin.readAloud}
          room={level.kind === 'square' ? roomSize(level, level.roomAt[pin.cell]) : null}
          onWrite={(change, field) => onDetails('puzzle', change, field)}
          onLink={({ side, link, kind, title }: PuzzleLink) => {
            onDetails('puzzle', { [side]: link, ...(PUZZLES.some((each) => each.id === kind) && { puzzle: kind }) }, `pasted ${link}`);
            if (title !== '' && pin.title.trim() === '') onWrite({ title }, `pasted ${link}`);
          }}
        />
      );
    case 'inscription':
      return <InscriptionPart details={detailsOf(pin, 'inscription')} usual={material} onWrite={(change, field) => onDetails('inscription', change, field)} />;
    default:
      return null;
  }
}

interface PartProps<K extends PinKind> {
  details: Details[K];
  making: MakingUp | null;
  onWrite(change: Partial<Details[K]>, field: string): void;
}

/** Fills in what's known about something as its name's typed, unless the game master's said otherwise: `known` says what that is, by name. */
function knowing<Row extends { name: string }, K extends keyof Row>(before: readonly Row[], after: readonly Row[], field: K, known: (name: string) => Row[K] | undefined): readonly Row[] {
  if (after.length < before.length) return after;
  return after.map((row, i) => {
    const [old, value] = [before[i], known(row.name)];
    if (row === old || row.name === old?.name || value === undefined) return row;
    return row[field] === '' || (old && row[field] === known(old.name)) ? { ...row, [field]: value } : row;
  });
}

/** Links to where some things are in the rules, each once. */
function Pages({ things, source }: { things: readonly { name: string; page: string }[]; source: string }) {
  const each = [...new Map(things.map((thing) => [thing.name, thing])).values()];
  if (each.length === 0) return null;
  return (
    <p className="hint">
      In {source}:{' '}
      {each.map(({ name, page }, i) => (
        <span key={name}>
          {i > 0 && ', '}
          <a href={page} target="_blank" rel="noopener">
            {name}
          </a>
        </span>
      ))}
    </p>
  );
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Who's there, how hard they are for the party, and what they're up to. */
function EncounterPart({ details: { creatures, hard, doing }, making, onWrite }: PartProps<'encounter'>) {
  const id = useId();
  const [rules, party] = [making?.rules, making?.party];
  const measured = rules && party ? measure(creatures, party, rules) : null;
  const known = creatures.flatMap(({ name }) => rules?.monster(name) ?? []);
  return (
    <>
      <Rows<Creature>
        each="Creature"
        label="Creatures"
        columns={[
          { field: 'count', label: 'How many', placeholder: '2d4', short: 'tiny' },
          { field: 'name', label: 'Name', placeholder: 'wolves', suggest: rules?.monsters.map(({ name }) => name) },
          { field: 'danger', label: rules?.says.danger.label ?? 'How dangerous', placeholder: rules?.says.danger.placeholder ?? '', short: 'tiny' },
        ]}
        rows={creatures}
        blank={ROWS.creatures}
        onChange={(next, field) => onWrite({ creatures: knowing(creatures, next, 'danger', (name) => rules?.monster(name)?.danger) }, `creatures ${field}`)}
      />
      {rules && <Pages things={known} source={rules.source} />}
      <div className="row">
        <label htmlFor={`${id}-hard`}>How hard</label>
        <select id={`${id}-hard`} value={hard} onChange={(event) => onWrite({ hard: event.target.value }, 'hard')}>
          <option value="">{measured ? `${capital(HARDNESS_NAMES[measured.hard])}, worked out` : 'Not said'}</option>
          {HARDNESS.map((each) => (
            <option key={each} value={each}>
              {capital(each)}
            </option>
          ))}
        </select>
      </div>
      {measured && party ? (
        <p className="hint">
          {written(measured.xp)} XP between {party.size === 1 ? 'one character' : `${party.size} characters`} of level {party.level}
          {hard !== '' && hard !== measured.hard && `, which is ${HARDNESS_NAMES[measured.hard]}`}.
        </p>
      ) : (
        creatures.length > 0 && rules && !rules.bare && <p className="hint">Give each a number and a challenge rating, and this says how hard they are.</p>
      )}
      <Words label="What they’re doing" value={doing} field="doing" placeholder="Asleep, but the straw rustles" onChange={(doing) => onWrite({ doing }, 'doing')} />
    </>
  );
}

/** What's there to find, each thing with ways to keep it or swap it, and where the next comes from. */
function LootPart({ details: { items, kept, from }, making, onWrite }: PartProps<'loot'>) {
  const id = useId();
  const [rules, tables] = [making?.rules, making?.tables ?? []];
  const yours = tables.find((table) => table.id === YOUR_ITEMS)?.rows ?? [];
  const known = items.flatMap(({ name }) => rules?.magicItem(name) ?? []);
  function worth(name: string): string | undefined {
    const mine = yours.find((row) => row.name.trim() !== '' && row.name.trim().toLowerCase() === name.trim().toLowerCase());
    const magic = rules?.magicItem(name);
    return mine?.worth ?? (rules && magic ? worthOf(magic, rules) : undefined);
  }
  return (
    <>
      <Rows<Item>
        each="Item"
        label="What’s in it"
        columns={[
          { field: 'name', label: 'Name', placeholder: 'A silver cup', suggest: rules && [...new Set([...yours.map(({ name }) => name.trim()).filter(Boolean), ...rules.magic.map(({ name }) => name)])] },
          { field: 'worth', label: 'Worth', placeholder: rules ? priced('25', rules.money) : '' },
        ]}
        rows={items}
        blank={ROWS.items}
        read={rules && ((text) => readLoot(text, rules.money).map(({ name, worth }) => ({ name, worth, locked: false })))}
        more={(item, line) => (
          <span className="item-buttons">
            <button type="button" className="small" aria-pressed={item.locked} aria-label={`Lock item ${line + 1}`} title={item.locked ? 'It stays when the rest is rerolled' : 'Keep it when the rest is rerolled'} onClick={() => onWrite({ items: items.map((each) => (each === item ? { ...item, locked: !item.locked } : each)) }, `items lock ${line}`)}>
              {item.locked ? '🔒' : '🔓'}
            </button>
            <button type="button" className="small" disabled={!making || item.locked} aria-label={`Reroll item ${line + 1}`} title="Swap it for something else like it" onClick={() => making?.onRerollItem(line)}>
              🎲
            </button>
            <button type="button" className="small" aria-pressed={isYours(tables, item)} disabled={item.name.trim() === ''} aria-label={`Keep item ${line + 1} in Your items`} title={isYours(tables, item) ? 'It’s in Your items' : 'Keep it in Your items, to turn up again'} onClick={() => void keepItem(item)}>
              ★
            </button>
          </span>
        )}
        onChange={(next, field) => onWrite({ items: knowing(items, next, 'worth', worth) }, `items ${field}`)}
      />
      {rules && <Pages things={known} source={rules.source} />}
      <div className="row">
        <label htmlFor={`${id}-from`}>Rolled on</label>
        <select id={`${id}-from`} value={from} onChange={(event) => onWrite({ from: event.target.value }, 'from')}>
          <option value="">everything</option>
          {tables.map((table) => (
            <option key={table.id} value={table.id} disabled={!canRoll(table)}>
              {tableStore.nameOf(table)}
            </option>
          ))}
          {from !== '' && !tables.some((table) => table.id === from) && <option value={from}>a table that isn’t in this browser</option>}
        </select>
        <button type="button" disabled={!making} onClick={making?.onAnotherItem}>
          🎲 One more
        </button>
      </div>
      <Words label="What guards or hides it" value={kept} field="kept" placeholder="Under the third flagstone" onChange={(kept) => onWrite({ kept }, 'kept')} />
    </>
  );
}
