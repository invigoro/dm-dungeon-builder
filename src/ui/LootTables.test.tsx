// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LootTable } from '../engine/loot/tables';
import { tableShelf } from '../kit/library';
import { rules } from '../rules/dnd-2014';
import { LootTables } from './LootTables';
import { findTables, forgetTables, keepItem, saveTables } from './tables';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  forgetTables();
});

const gems: LootTable = { id: 'gems', name: 'Gems', mixed: false, rows: [{ weight: '', name: 'Ruby', worth: '50 gp' }] };
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const write = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const kept = async (id: string) => (await tableShelf.entry(id))?.data as LootTable | undefined;
/** The page, once it's found what's kept. */
async function open(...tables: LootTable[]) {
  for (const table of tables) await tableShelf.keep({ id: table.id, title: table.name, saved: 1, data: table }, null);
  render(<LootTables rules={rules} />);
  await waitFor(() => expect(screen.getByRole('button', { name: '+ Loot table' })).toBeEnabled());
}

describe('loot tables', () => {
  it('are written a line at a time, tried, and kept', async () => {
    await open(gems);
    click('+ Loot table');
    write('The table’s name', 'Hoard');
    write('What it is, line 1', '2 [Gems]');
    write('What it is, line 2', 'A bone flute');
    write('How often, line 2', '0');
    click('🎲 Try it');
    expect(screen.getByRole('status', { name: 'Rolled' })).toHaveTextContent('Ruby (50 gp); Ruby (50 gp)');
    fireEvent.click(screen.getByLabelText('Mix it into random loot'));
    await saveTables();
    const all = (await tableShelf.entries()).map(({ data }) => data as LootTable);
    expect(all.find(({ name }) => name === 'Hoard')).toMatchObject({ mixed: false, rows: [{ weight: '', name: '2 [Gems]', worth: '' }, { weight: '0', name: 'A bone flute', worth: '' }] });
  });

  it('say when they name a table that isn’t there', async () => {
    await open({ ...gems, rows: [{ weight: '', name: '[Rings]', worth: '' }] });
    click(/^Gems/);
    expect(screen.getByText(/no table called Rings/)).toBeInTheDocument();
  });

  it('take a list that’s pasted in', async () => {
    await open(gems);
    click(/^Gems/);
    const paste = (line: number, text: string) => fireEvent.paste(screen.getByLabelText(`What it is, line ${line}`), { clipboardData: { getData: () => text } });
    paste(2, 'Opal, 10 gp\n3 × Quartz (2 gp)\n');
    expect(screen.getByLabelText('How often, line 3')).toHaveValue('3');
    expect(screen.getByLabelText('Worth, line 2')).toHaveValue('10 gp');
    // One in the middle goes after its line, and a single line's pasted as usual.
    paste(1, 'Jade\nOnyx');
    paste(1, 'Only this');
    await saveTables();
    expect((await kept('gems'))?.rows.map(({ name }) => name)).toEqual(['Ruby', 'Jade', 'Onyx', 'Opal', 'Quartz']);
  });

  it('are removed only when it’s asked for twice', async () => {
    await open(gems);
    click(/^Gems/);
    click('Remove the table');
    click('Keep it');
    click('Remove the table');
    click('Remove for good');
    expect(screen.queryByRole('list', { name: 'Loot tables' })).not.toBeInTheDocument();
    await waitFor(async () => expect(await tableShelf.entries()).toEqual([]));
  });

  it('aren’t written over when another tab has changed them', async () => {
    await open(gems);
    click(/^Gems/);
    await tableShelf.keep({ id: 'gems', title: 'Gems', saved: 9, data: { ...gems, name: 'Better gems' } }, 1);
    write('What it is, line 1', 'Garnet');
    await saveTables();
    expect(await screen.findByText(/was changed in another tab/)).toBeInTheDocument();
    expect(screen.getByLabelText('The table’s name')).toHaveValue('Better gems');
    // It carries on from there.
    write('What it is, line 1', 'Garnet');
    await saveTables();
    expect(await kept('gems')).toMatchObject({ name: 'Better gems', rows: [{ name: 'Garnet' }] });
  });

  it('show what’s been changed in another tab when this one’s turned to', async () => {
    await open(gems);
    await tableShelf.keep({ id: 'gems', title: 'Rings', saved: 9, data: { ...gems, name: 'Rings' } }, 1);
    fireEvent(document, new Event('visibilitychange'));
    expect(await screen.findByRole('button', { name: /^Rings/ })).toBeInTheDocument();
  });

  it('have what’s kept from pins in one of their own, each thing once', async () => {
    await open(gems);
    const cup = { name: 'Silver cup', worth: '5 gp', locked: true };
    await keepItem(cup);
    await keepItem(cup);
    await keepItem({ ...cup, name: 'Gold cup' });
    const list = screen.getByRole('list', { name: 'Loot tables' });
    await waitFor(() => expect(within(list).getByRole('button', { name: /^Your items/ })).toHaveTextContent('2 lines, mixed in'));
    await saveTables();
    expect((await kept('your-items'))?.rows).toEqual([{ weight: '', name: 'Silver cup', worth: '5 gp' }, { weight: '', name: 'Gold cup', worth: '5 gp' }]);
  });

  it('say so when the browser won’t keep them, and last as long as the page', async () => {
    vi.stubGlobal('indexedDB', undefined);
    render(<LootTables rules={rules} />);
    expect(await screen.findByText(/won’t keep them/)).toBeInTheDocument();
    click('+ Loot table');
    write('The table’s name', 'Hoard');
    await saveTables();
    await findTables();
    expect(screen.getByLabelText('The table’s name')).toHaveValue('Hoard');
  });
});
