import { useRef } from 'react';
import { longest, MOST_ROWS } from '../../engine/pins';

/** One thing to fill in on every line of a list. */
export interface Column<Row> {
  field: keyof Row & string;
  label: string;
  placeholder: string;
  /** Whether it's only a few letters long. */
  short?: boolean;
}

interface RowsProps<Row> {
  /** What each line is, for screen readers: "Creature". */
  each: string;
  label: string;
  columns: readonly Column<Row>[];
  rows: readonly Row[];
  blank: Row;
  onChange(rows: readonly Row[], field: string): void;
}

/** A list written a line at a time. There's always an empty line at its end, and writing in it adds another. */
export function Rows<Row extends object>({ each, label, columns, rows, blank, onChange }: RowsProps<Row>) {
  const list = useRef<HTMLDivElement>(null);
  const shown = rows.length < MOST_ROWS ? [...rows, blank] : rows;
  const inputAt = (line: number) => list.current?.querySelectorAll<HTMLElement>('.list-row')[line]?.querySelector('input');
  return (
    <div className="field" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="list-rows" ref={list}>
        {shown.map((row, line) => (
          <div className="list-row" key={line}>
            {columns.map(({ field, label: column, placeholder, short }) => (
              <input
                key={field}
                className={short ? 'short' : undefined}
                aria-label={`${column}, ${each.toLowerCase()} ${line + 1}`}
                placeholder={line === 0 ? placeholder : ''}
                value={String(row[field])}
                maxLength={longest(field)}
                onChange={(event) => {
                  const next = { ...row, [field]: event.target.value };
                  onChange(line === rows.length ? [...rows, next] : rows.map((other, i) => (i === line ? next : other)), `${line} ${field}`);
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  inputAt(line + 1)?.focus();
                }}
              />
            ))}
            <button
              type="button"
              className="link-button"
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
