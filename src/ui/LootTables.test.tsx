// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BLANK_ROW, type LootTable } from '../engine/loot/tables';
import { MOST_LINES } from '../engine/stock/lists';
import { tableShelf } from '../kit/library';
import { rules } from '../rules/dnd-2014';
import { LootTables } from './LootTables';
import { keepItem, tables } from './tables';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});
afterEach(async () => {
  cleanup();
  await tables.save();
  vi.unstubAllGlobals();
  tables.forget();
});

const gems: LootTable = { id: 'gems', name: 'Gems', mixed: false, places: [], rows: [{ ...BLANK_ROW, name: 'Ruby', worth: '50 gp' }] };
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
    fireEvent.click(screen.getByLabelText('Use it in every dungeon'));
    await tables.save();
    const all = (await tableShelf.entries()).map(({ data }) => data as LootTable);
    expect(all.find(({ name }) => name === 'Hoard')).toMatchObject({ mixed: false, rows: [{ weight: '', name: '2 [Gems]', worth: '' }, { weight: '0', name: 'A bone flute', worth: '' }] });
  });

  it('come from a spreadsheet’s file, and suit only some kinds of place', async () => {
    await open();
    click('+ Loot table');
    const pick = (text: string, name: string) => fireEvent.change(screen.getByLabelText('From a file'), { target: { files: [new File([text], name)] } });
    pick('Item,Value (gp),Terrain,Page\nRuby,50,cave,p. 3\nPearl,30,the sea,\n', 'Drowned things.csv');
    await waitFor(() => expect(screen.getByLabelText('Worth, line 1')).toHaveValue('50 gp'));
    expect(screen.getByLabelText('The table’s name')).toHaveValue('Drowned things');
    expect(screen.getByLabelText('Where it suits, line 1')).toHaveValue('cave');
    expect(screen.getByText(/no kind of place here called the sea/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Forest'));
    fireEvent.click(screen.getByLabelText('Cave'));
    expect(screen.getByText('Suits a cave and a forest')).toBeInTheDocument();
    await tables.save();
    expect((await tableShelf.entries()).map(({ data }) => data)).toMatchObject([{ places: ['forest', 'cave'], rows: [{ name: 'Ruby', note: 'p. 3' }, { name: 'Pearl', where: 'the sea' }] }]);
    pick(' \n', 'empty.csv');
    expect(await screen.findByText(/nothing in that file/)).toBeInTheDocument();
  });

  it('hold so many lines, and say when there were more', async () => {
    await open(gems);
    click(/^Gems/);
    const text = Array.from({ length: MOST_LINES + 3 }, (_, i) => `Thing ${i}`).join('\n');
    fireEvent.paste(screen.getByLabelText('What it is, line 2'), { clipboardData: { getData: () => text } });
    expect(screen.getByText(/so the last 4 were left out/)).toBeInTheDocument();
    await tables.save();
    expect((await kept('gems'))?.rows).toHaveLength(MOST_LINES);
  });

  it('say when they name a table that isn’t there', async () => {
    await open({ ...gems, rows: [{ ...BLANK_ROW, name: '[Rings]' }] });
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
    await tables.save();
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
    await tables.save();
    expect(await screen.findByText(/was changed in another tab/)).toBeInTheDocument();
    expect(screen.getByLabelText('The table’s name')).toHaveValue('Better gems');
    // It carries on from there.
    write('What it is, line 1', 'Garnet');
    await tables.save();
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
    await waitFor(() => expect(within(list).getByRole('button', { name: /^Your items/ })).toHaveTextContent('2 lines, in use'));
    await tables.save();
    expect((await kept('your-items'))?.rows).toMatchObject([{ name: 'Silver cup', worth: '5 gp' }, { name: 'Gold cup', worth: '5 gp' }]);
  });

  it('say so when the browser won’t keep them, and last as long as the page', async () => {
    vi.stubGlobal('indexedDB', undefined);
    render(<LootTables rules={rules} />);
    expect(await screen.findByText(/won’t keep them/)).toBeInTheDocument();
    click('+ Loot table');
    write('The table’s name', 'Hoard');
    await tables.save();
    await tables.find();
    expect(screen.getByLabelText('The table’s name')).toHaveValue('Hoard');
  });
});
