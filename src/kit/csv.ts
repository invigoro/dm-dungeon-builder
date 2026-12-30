/** Reading a table that's been pasted, or saved from a spreadsheet as CSV. */

/** The marks that might part one cell from the next. A tab is what a spreadsheet pastes. */
const BETWEEN = ['\t', ';', ','] as const;

/**
 * The cells of a table, a row at a time. One in quotes can have anything in it, new lines and all, and a
 * pair of quotes there is one. Rows with nothing in them are left out.
 */
export function readCells(text: string, between: (typeof BETWEEN)[number]): string[][] {
  const rows: string[][] = [];
  let [row, cell, quoted] = [[] as string[], '', false];
  const endCell = () => {
    row.push(cell.trim());
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.some((each) => each !== '')) rows.push(row);
    row = [];
  };
  // Some programs start a file with a mark that nobody sees.
  const plain = text.replace(/^\uFEFF/, '');
  for (let at = 0; at < plain.length; at++) {
    const letter = plain[at];
    if (quoted) {
      if (letter !== '"') cell += letter;
      else if (plain[at + 1] === '"') cell += plain[(at += 1)];
      else quoted = false;
    } else if (letter === '"' && cell.trim() === '') [quoted, cell] = [true, ''];
    else if (letter === between) endCell();
    else if (letter === '\n' || letter === '\r') endRow();
    else cell += letter;
  }
  endRow();
  return rows;
}

/** A table with a line of headings at its top: each row's cells, by which heading they're under. */
export type Table<Column extends string> = readonly Readonly<Partial<Record<Column, string>>>[];

/**
 * A table whose first line is headings that are known, or null if it isn't one. `headings` says what each
 * column might be called, in small letters. Whichever mark finds the most of them is what parts the cells.
 */
export function readTableOf<Column extends string>(text: string, headings: Readonly<Record<Column, readonly string[]>>, needed: NoInfer<Column>): Table<Column> | null {
  const names = Object.entries(headings) as [Column, readonly string[]][];
  const columnOf = (cell: string) => {
    const plain = cell.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    return names.find(([, words]) => words.includes(plain))?.[0] ?? null;
  };
  let best: { columns: (Column | null)[]; rows: string[][] } | null = null;
  for (const between of BETWEEN) {
    const [first, ...rows] = readCells(text, between);
    const columns = (first ?? []).map(columnOf);
    const known = new Set(columns.filter((each) => each !== null));
    if (known.has(needed) && known.size > new Set(best?.columns.filter((each) => each !== null)).size) best = { columns, rows };
  }
  if (!best) return null;
  const { columns, rows } = best;
  return rows.map((row) => {
    const cells: Partial<Record<Column, string>> = {};
    // Two columns that mean the same thing are both kept, unless one's empty.
    columns.forEach((column, i) => {
      if (column && row[i]) cells[column] = cells[column] ? `${cells[column]}; ${row[i]}` : row[i];
    });
    return cells;
  });
}
