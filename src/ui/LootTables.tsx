import { useId, useState } from 'react';
import { newId } from '../engine/dungeon';
import { BLANK_ROW, canRoll, missingFrom, MOST_LINES, readLines, rollOn, type LootTable } from '../engine/loot/tables';
import { longest, type Item } from '../engine/pins';
import type { Ruleset } from '../engine/rules';
import { listed } from '../kit/icons';
import { mulberry32, randomSeed } from '../kit/rng';
import { Rows } from './Rows';
import { dropTable, tableName, useTables, writeTable } from './tables';

/** "A silver ring (25 gp)". */
const say = ({ name, worth }: Item) => (worth ? `${name} (${worth})` : name);

/** The game master's own loot tables, to write, try and throw away. They're the same ones on every page. */
export function LootTables({ rules }: { rules: Ruleset | null }) {
  const { tables, keeping, said } = useTables();
  const [open, setOpen] = useState('');
  return (
    <div className="loot-tables">
      <p className="hint">Lists of your own to roll loot on, alone or mixed into what’s made up. They’re kept in this browser, and every dungeon can use them.</p>
      {keeping === 'blocked' && <p className="warning">This browser won’t keep them, so they’ll last only until you close the page.</p>}
      {tables.length > 0 && (
        <ul className="room-list" aria-label="Loot tables">
          {tables.map((table) => (
            <li key={table.id}>
              <button type="button" aria-expanded={open === table.id} onClick={() => setOpen(open === table.id ? '' : table.id)}>
                {tableName(table)}
                <span className="hint">
                  {' '}
                  · {table.rows.length} {table.rows.length === 1 ? 'line' : 'lines'}
                  {table.mixed && ', mixed in'}
                </span>
              </button>
              {open === table.id && <TableEditor table={table} tables={tables} rules={rules} />}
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
            writeTable({ id, name: '', mixed: true, rows: [] });
            setOpen(id);
          }}
        >
          + Loot table
        </button>
      </div>
      <p className="hint" role="status">
        {said}
      </p>
    </div>
  );
}

function TableEditor({ table, tables, rules }: { table: LootTable; tables: readonly LootTable[]; rules: Ruleset | null }) {
  const id = useId();
  const [removing, setRemoving] = useState(false);
  const [rolled, setRolled] = useState('');
  const missing = missingFrom(table, tables);
  return (
    <div className="side-panel table-editor" role="group" aria-label={tableName(table)}>
      <div className="field">
        <label htmlFor={`${id}-name`}>The table’s name</label>
        <input id={`${id}-name`} value={table.name} maxLength={longest('name')} placeholder="What the drowned leave behind" onChange={(event) => writeTable({ ...table, name: event.target.value })} />
      </div>
      <label className="check">
        <input type="checkbox" checked={table.mixed} onChange={(event) => writeTable({ ...table, mixed: event.target.checked })} />
        <span>Mix it into random loot</span>
      </label>
      <Rows
        each="Line"
        label="How often, what it is, and what it’s worth"
        columns={[
          { field: 'weight', label: 'How often', placeholder: '1', short: 'tiny' },
          { field: 'name', label: 'What it is', placeholder: 'A silver ring' },
          { field: 'worth', label: 'Worth', placeholder: '25 gp', short: true },
        ]}
        rows={table.rows}
        blank={BLANK_ROW}
        most={MOST_LINES}
        read={rules ? (text) => readLines(text, rules.money) : undefined}
        onChange={(rows) => writeTable({ ...table, rows })}
      />
      <p className="hint">
        A 2 comes up twice as often as a 1. Dice are rolled wherever they are, as in <code>2d6 gp</code>, and <code>[Gems]</code> or <code>1d4 [Gems]</code> rolls on your table called Gems. Paste a list, one thing to a line, to add it all at once.
      </p>
      {missing.length > 0 && <p className="warning">There’s no table called {listed(missing)}, so {missing.length === 1 ? 'that line gives' : 'those lines give'} only what’s written.</p>}
      {rolled && (
        <p role="status" aria-label="Rolled">
          {rolled}
        </p>
      )}
      <div className="row">
        <button type="button" disabled={!rules || !canRoll(table)} onClick={() => rules && setRolled(rollOn(table, tables, rules.money, mulberry32(randomSeed())).map(say).join('; ') || 'Nothing came up.')}>
          🎲 Try it
        </button>
        {removing ? (
          <>
            <button type="button" onClick={() => void dropTable(table.id)}>
              Remove for good
            </button>
            <button type="button" onClick={() => setRemoving(false)}>
              Keep it
            </button>
          </>
        ) : (
          <button type="button" className="link-button" onClick={() => setRemoving(true)}>
            Remove the table
          </button>
        )}
      </div>
    </div>
  );
}
