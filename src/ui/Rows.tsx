import { useId, useRef, type ReactNode } from 'react';
import { longest, MOST_ROWS } from '../engine/pins';

/** One thing to fill in on every line of a list. */
export interface Column<Row> {
  field: keyof Row & string;
  label: string;
  placeholder: string;
  /** What to say it's for in the lines after the first, if its box can't be told from the ones around it. */
  hint?: string;
  /** Whether it's only a few letters long, or fewer still, or takes a half or a third of a line when they're wrapped. Two that are 'side' go beside each other however wide it is. */
  short?: boolean | 'tiny' | 'half' | 'third' | 'side';
  /** What to suggest as it's typed in. */
  suggest?: readonly string[];
}

interface RowsProps<Row> {
  /** What each line is, for screen readers: "Creature". */
  each: string;
  label: string;
  columns: readonly Column<Row>[];
  rows: readonly Row[];
  blank: Row;
  most?: number;
  /** Whether a line's boxes go under one another, where there's more to them than fits across. */
  wrapped?: boolean;
  /** Makes lines of a list that's pasted in, with room for so many more. */
  read?(text: string, room: number): readonly Row[];
  /** What else can be done with a line that's been filled in. It goes under it, beside its last box. */
  more?(row: Row, line: number): ReactNode;
  onChange(rows: readonly Row[], field: string): void;
}

/** A list written a line at a time. There's always an empty line at its end, and writing in it adds another. */
export function Rows<Row extends object>({ each, label, columns, rows, blank, most = MOST_ROWS, wrapped, read, more, onChange }: RowsProps<Row>) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const shown = rows.length < most ? [...rows, blank] : rows;
  const inputAt = (line: number) => list.current?.querySelectorAll<HTMLElement>('.list-row')[line]?.querySelector('input');
  return (
    <div className="field" role="group" aria-label={label}>
      <span>{label}</span>
      {columns.map(
        ({ field, suggest }) =>
          suggest && (
            <datalist key={field} id={`${id}-${field}`}>
              {suggest.map((each) => (
                <option key={each} value={each} />
              ))}
            </datalist>
          ),
      )}
      <div className="list-rows" ref={list}>
        {shown.map((row, line) => (
          <div className={wrapped ? 'list-row wrapped' : more ? 'list-row roomy' : 'list-row'} key={line}>
            {columns.map(({ field, label: column, placeholder, hint, short, suggest }) => (
              <input
                key={field}
                className={short === true ? 'short' : short || undefined}
                aria-label={`${column}, ${each.toLowerCase()} ${line + 1}`}
                placeholder={line === 0 ? placeholder : (hint ?? '')}
                list={suggest && `${id}-${field}`}
                value={String(row[field])}
                maxLength={longest(field)}
                onChange={(event) => {
                  const next = { ...row, [field]: event.target.value };
                  onChange(line === rows.length ? [...rows, next] : rows.map((other, i) => (i === line ? next : other)), `${line} ${field}`);
                }}
                onPaste={(event) => {
                  const text = event.clipboardData.getData('text/plain');
                  if (!read || !/\S\s*\n\s*\S/.test(text)) return;
                  event.preventDefault();
                  // It goes after this line, or in place of it if there's nothing here yet.
                  const isBlank = columns.every(({ field }) => String(row[field]).trim() === '');
                  onChange([...rows.slice(0, isBlank ? line : line + 1), ...read(text, most - rows.length + (isBlank && line < rows.length ? 1 : 0)), ...rows.slice(line + 1)].slice(0, most), `pasted at ${line} of ${rows.length}`);
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  inputAt(line + 1)?.focus();
                }}
              />
            ))}
            {line < rows.length && more?.(row, line)}
            <button
              type="button"
              className="link-button remove"
              aria-label={`Remove ${each.toLowerCase()} ${line + 1}`}
              title="Remove this line"
              disabled={line === rows.length}
              onClick={() => {
                onChange(
                  rows.filter((_, i) => i !== line),
                  `remove ${line} of ${rows.length}`,
                );
                inputAt(line)?.focus();
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
