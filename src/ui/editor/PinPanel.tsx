import { useEffect, useId, useRef, useState } from 'react';
import { DOORS, edgeCode, roomOf, type Level } from '../../engine/dungeon';
import { detailsOf, HARDNESS, KIND_NAMES, longest, PIN_KINDS, ROWS, type Details, type Pin, type PinKind } from '../../engine/pins';
import { roomSize } from '../../engine/rooms';
import { PUZZLES, type PuzzleLink } from '../../sisters/daedalus';
import { IconPicker } from '../IconPicker';
import { roomTitle } from './panels';
import { Badge } from './pinLooks';
import { Rows } from './Rows';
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

interface PinPanelProps {
  level: Level;
  pin: Pin;
  /** Whether it's only just been put there, so its title's what's wanted next. */
  isNew: boolean;
  /** The material inscriptions in this kind of place usually have. */
  material: string;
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
export function PinPanel({ level, pin, isNew, material, choosingDoors, onWrite, onDetails, onChooseDoors, onRoom, onFind, onCopy, onRemove, onClose }: PinPanelProps) {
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
          <Badge kind={pin.kind} icon={pin.icon} />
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
      <div className="field">
        <label htmlFor={`${id}-title`}>Title</label>
        <input id={`${id}-title`} ref={title} value={pin.title} maxLength={longest('title')} placeholder={TITLES[pin.kind]} onChange={(event) => onWrite({ title: event.target.value }, 'title')} />
      </div>
      <KindParts level={level} pin={pin} material={material} onWrite={onWrite} onDetails={onDetails} />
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
function KindParts({ level, pin, material, onWrite, onDetails }: Pick<PinPanelProps, 'level' | 'pin' | 'material' | 'onWrite' | 'onDetails'>) {
  const id = useId();
  switch (pin.kind) {
    case 'encounter': {
      const { creatures, hard, doing } = detailsOf(pin, 'encounter');
      return (
        <>
          <Rows
            each="Creature"
            label="Creatures"
            columns={[
              { field: 'count', label: 'How many', placeholder: '2d4', short: true },
              { field: 'name', label: 'Name', placeholder: 'wolves' },
            ]}
            rows={creatures}
            blank={ROWS.creatures}
            onChange={(creatures, field) => onDetails('encounter', { creatures }, `creatures ${field}`)}
          />
          <div className="row">
            <label htmlFor={`${id}-hard`}>How hard</label>
            <select id={`${id}-hard`} value={hard} onChange={(event) => onDetails('encounter', { hard: event.target.value }, 'hard')}>
              <option value="">Not said</option>
              {HARDNESS.map((each) => (
                <option key={each} value={each}>
                  {`${each[0].toUpperCase()}${each.slice(1)}`}
                </option>
              ))}
            </select>
          </div>
          <Words label="What they’re doing" value={doing} field="doing" placeholder="Asleep, but the straw rustles" onChange={(doing) => onDetails('encounter', { doing }, 'doing')} />
        </>
      );
    }
    case 'trap': {
      const { noticed, setOff, does, disarmed } = detailsOf(pin, 'trap');
      return (
        <>
          <Words label="How it’s noticed" value={noticed} field="noticed" placeholder="Scratches across the floor, DC 13" onChange={(noticed) => onDetails('trap', { noticed }, 'noticed')} />
          <Words label="What sets it off" value={setOff} field="setOff" placeholder="Opening the far door" onChange={(setOff) => onDetails('trap', { setOff }, 'setOff')} />
          <Words label="What it does" value={does} field="does" placeholder="A blade swings from the ceiling" onChange={(does) => onDetails('trap', { does }, 'does')} />
          <Words label="How it’s disarmed" value={disarmed} field="disarmed" placeholder="Wedge the slot, DC 12" onChange={(disarmed) => onDetails('trap', { disarmed }, 'disarmed')} />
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
              { field: 'dc', label: 'How hard', placeholder: 'DC 12', short: true },
              { field: 'how', label: 'How', placeholder: 'swim, in light armour' },
            ]}
            rows={ways}
            blank={ROWS.ways}
            onChange={(ways, field) => onDetails('challenge', { ways }, `ways ${field}`)}
          />
        </>
      );
    }
    case 'loot': {
      const { items, kept } = detailsOf(pin, 'loot');
      return (
        <>
          <Rows
            each="Item"
            label="What’s in it"
            columns={[
              { field: 'name', label: 'Name', placeholder: 'A silver cup' },
              { field: 'worth', label: 'Worth', placeholder: '25 gp', short: true },
            ]}
            rows={items}
            blank={ROWS.items}
            onChange={(items, field) => onDetails('loot', { items }, `items ${field}`)}
          />
          <Words label="What guards or hides it" value={kept} field="kept" placeholder="Under the third flagstone" onChange={(kept) => onDetails('loot', { kept }, 'kept')} />
        </>
      );
    }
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
    case 'way': {
      const { leadsTo } = detailsOf(pin, 'way');
      return (
        <div className="field">
          <label htmlFor={`${id}-to`}>Leads to</label>
          <input id={`${id}-to`} value={leadsTo} maxLength={longest('leadsTo')} placeholder="the cellars" onChange={(event) => onDetails('way', { leadsTo: event.target.value }, 'leadsTo')} />
        </div>
      );
    }
    default:
      return null;
  }
}
