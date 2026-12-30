import { useId, useState, type ChangeEvent, type ReactNode } from 'react';
import { newId, type Dungeon } from '../engine/dungeon';
import { longest } from '../engine/pins';
import { MOST_LINES, placesIn, type OwnList, type OwnRow } from '../engine/stock/lists';
import { listed } from '../kit/icons';
import { PRESETS } from '../presets';
import type { ListStore } from './lists';
import { Rows, type Column } from './Rows';

/** What one dungeon does with the lists, for where they're shown beside it. */
export interface Using {
  lists: Dungeon['lists'];
  onUse(id: string, used: boolean): void;
}

interface OwnListsProps<Row extends OwnRow> {
  store: ListStore<OwnList<Row>>;
  /** What one's called, and a title that one might have. */
  one: string;
  example: string;
  /** What they're for. */
  says: string;
  /** What each line has, but for where it suits and its note. */
  columns: readonly Column<Row>[];
  blank: Row;
  /** How a line's written. */
  help: ReactNode;
  /** Makes lines of a list that's pasted in, or from a file, once the rules are here. */
  read?(text: string): Row[];
  /** What's wrong with one, if anything is. */
  wrong?(list: OwnList<Row>): ReactNode;
  /** What one gives, in words, or nothing if there's nothing to give. */
  onTry?(list: OwnList<Row>): string;
  using?: Using;
}

/** The game master's own lists, of creatures or of loot: to write, paste, try and throw away. They're the same ones on every page. */
export function OwnLists<Row extends OwnRow>({ store, one, says, using, ...rest }: OwnListsProps<Row>) {
  const { lists, keeping, said } = store.use();
  const [open, setOpen] = useState('');
  const isUsed = ({ id, mixed }: OwnList<Row>) => (using && Object.hasOwn(using.lists, id) ? using.lists[id] : mixed);
  return (
    <div className="own-lists">
      <p className="hint">{says} They’re kept in this browser, and every dungeon can use them.</p>
      {keeping === 'blocked' && <p className="warning">This browser won’t keep them, so they’ll last only until you close the page.</p>}
      {lists.length > 0 && (
        <ul className="room-list" aria-label={`${one}s`}>
          {lists.map((list) => (
            <li key={list.id}>
              <button type="button" aria-expanded={open === list.id} onClick={() => setOpen(open === list.id ? '' : list.id)}>
                {store.nameOf(list)}
                <span className="hint">
                  {' '}
                  · {list.rows.length} {list.rows.length === 1 ? 'line' : 'lines'}
                  {isUsed(list) ? ', in use' : ', not in use'}
                </span>
              </button>
              {open === list.id && <ListEditor {...rest} store={store} one={one} list={list} using={using && { used: isUsed(list), onUse: (used) => using.onUse(list.id, used) }} />}
            </li>
          ))}
        </ul>
      )}
      <div className="row">
        <button
          type="button"
          disabled={keeping === 'finding'}
          onClick={() => {
            const id = newId();
            store.write({ id, name: '', mixed: true, places: [], rows: [] });
            setOpen(id);
          }}
        >
          + {one}
        </button>
      </div>
      <p className="hint" role="status">
        {said}
      </p>
    </div>
  );
}

interface ListEditorProps<Row extends OwnRow> extends Omit<OwnListsProps<Row>, 'says' | 'using'> {
  list: OwnList<Row>;
  using?: { used: boolean; onUse(used: boolean): void };
}

function ListEditor<Row extends OwnRow>({ store, one, example, list, columns, blank, help, read, wrong, onTry, using }: ListEditorProps<Row>) {
  const id = useId();
  const [removing, setRemoving] = useState(false);
  const [tried, setTried] = useState('');
  const [said, setSaid] = useState('');
  const [more, setMore] = useState(() => list.rows.some(({ where, note }) => where !== '' || note !== ''));
  const what = one.split(' ').at(-1)!;
  const unknown = [...new Set(list.rows.flatMap(({ where }) => placesIn(where, PRESETS).unknown))];

  /** Some lines that have come from somewhere, as many as there's room for. */
  function taken(rows: Row[], room: number): Row[] {
    const over = rows.length - room;
    setSaid(over > 0 ? `A ${what} holds ${MOST_LINES} lines, so the last ${over === 1 ? 'one was' : `${over} were`} left out.` : '');
    if (rows.some(({ where, note }) => where !== '' || note !== '')) setMore(true);
    return over > 0 ? rows.slice(0, room) : rows;
  }
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !read) return;
    const rows = read(await file.text());
    if (rows.length === 0) return setSaid('There’s nothing in that file that can be read.');
    // Whatever's been changed since the file was chosen is there still.
    const now = store.now().lists.find((each) => each.id === list.id) ?? list;
    store.write({ ...now, name: now.name.trim() || file.name.replace(/\.\w+$/, '').slice(0, longest('name')), rows: [...now.rows, ...taken(rows, MOST_LINES - now.rows.length)] });
  }

  return (
    <div className="side-panel list-editor" role="group" aria-label={store.nameOf(list)}>
      <div className="field">
        <label htmlFor={`${id}-name`}>The {what}’s name</label>
        <input id={`${id}-name`} value={list.name} maxLength={longest('name')} placeholder={example} onChange={(event) => store.write({ ...list, name: event.target.value })} />
      </div>
      {using && (
        <label className="check">
          <input type="checkbox" checked={using.used} onChange={(event) => using.onUse(event.target.checked)} />
          <span>Use it in this dungeon</span>
        </label>
      )}
      <label className="check">
        <input type="checkbox" checked={list.mixed} onChange={(event) => store.write({ ...list, mixed: event.target.checked })} />
        <span>Use it in {using ? 'every dungeon that doesn’t say otherwise' : 'every dungeon'}</span>
      </label>
      <details>
        <summary>{list.places.length === 0 ? 'Suits anywhere' : `Suits a ${listed(PRESETS.filter((each) => list.places.includes(each.id)).map((each) => each.name.toLowerCase())) || 'kind of place that isn’t here'}`}</summary>
        <div className="places-list" role="group" aria-label="Where it suits">
          {PRESETS.map((each) => (
            <label key={each.id} className="check">
              <input
                type="checkbox"
                checked={list.places.includes(each.id)}
                onChange={(event) => store.write({ ...list, places: event.target.checked ? [...list.places, each.id] : list.places.filter((place) => place !== each.id) })}
              />
              <span>{each.name}</span>
            </label>
          ))}
        </div>
        <p className="hint">With none of them ticked, it’s for anywhere.</p>
      </details>
      <Rows<Row>
        each="Line"
        label="What’s on it"
        columns={[
          ...columns,
          ...(more
            ? ([
                { field: 'where', label: 'Where it suits', placeholder: 'cave, forest', hint: 'where it suits', short: 'side' },
                { field: 'note', label: 'Note', placeholder: 'p. 43', hint: 'note', short: 'side' },
              ] as const)
            : []),
        ]}
        wrapped
        rows={list.rows}
        blank={blank}
        most={MOST_LINES}
        read={read && ((text, room) => taken(read(text), room))}
        onChange={(rows) => store.write({ ...list, rows })}
      />
      <label className="check">
        <input type="checkbox" checked={more} onChange={(event) => setMore(event.target.checked)} />
        <span>Say where each line suits, and add a note to it</span>
      </label>
      <p className="hint">
        {help} Paste a list, one to a line, or cells from a spreadsheet, to add it all at once. With headings such as Name{columns.some(({ field }) => field === 'worth') ? ', Worth' : ', Number, Danger'}, Where and Page, a spreadsheet’s columns can be in any order.
      </p>
      {unknown.length > 0 && (
        <p className="warning">
          There’s no kind of place here called {listed(unknown.slice(0, 5))}, so {unknown.length === 1 ? 'that' : 'those'} won’t count. A line that names no other could come up anywhere.
        </p>
      )}
      {wrong?.(list)}
      <p className="hint" role="status" aria-label="What was read">
        {said}
      </p>
      {tried && (
        <p role="status" aria-label="Rolled">
          {tried}
        </p>
      )}
      <div className="row">
        <button type="button" disabled={!onTry} onClick={() => onTry && setTried(onTry(list) || 'Nothing came up.')}>
          🎲 Try it
        </button>
        <label className={read ? 'button' : 'button disabled'}>
          From a file
          <input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain,text/tab-separated-values" className="hidden-file" disabled={!read} onChange={(event) => void upload(event)} />
        </label>
        {removing ? (
          <>
            <button type="button" onClick={() => void store.drop(list.id)}>
              Remove for good
            </button>
            <button type="button" onClick={() => setRemoving(false)}>
              Keep it
            </button>
          </>
        ) : (
          <button type="button" className="link-button" onClick={() => setRemoving(true)}>
            Remove the {what}
          </button>
        )}
      </div>
    </div>
  );
}
