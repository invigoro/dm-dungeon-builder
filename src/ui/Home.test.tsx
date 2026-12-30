// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkDungeon } from '../engine/check';
import { newDungeon, type Dungeon } from '../engine/dungeon';
import { wrongWith } from '../engine/generate/check';
import { detailsOf } from '../engine/pins';
import { entries, exportFile, keep, readExport, tableShelf } from '../kit/library';
import { SITE_NAME } from '../kit/site';
import * as rules from '../rules';
import { rules as rules2024 } from '../rules/dnd-2024';
import { fakeIconFetch } from '../test/icons';
import { entryOf } from './editor/saver';
import { Home } from './Home';
import { tables } from './tables';

const mill = newDungeon({ title: 'The drowned mill', width: 10 });
const barrow = newDungeon({ title: '', kind: 'hex', width: 10 });

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('fetch', fakeIconFetch);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  tables.forget();
});

function open() {
  const onStart = vi.fn<(dungeon: Dungeon) => void>();
  render(<Home onStart={onStart} />);
  return onStart;
}

describe('Home', () => {
  it('names the site, and links to the sibling tools and the source', () => {
    open();
    expect(screen.getByRole('heading', { level: 1, name: SITE_NAME })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Daedalus' })).toHaveAttribute('href', 'https://daedalus.invigoro.me/');
    expect(screen.getByRole('link', { name: 'Stele' })).toHaveAttribute('href', 'https://stele.invigoro.me/');
    expect(screen.getByRole('link', { name: 'Sator' })).toHaveAttribute('href', 'https://sator.invigoro.me/');
    expect(screen.getByRole('link', { name: 'Jabberwock' })).toHaveAttribute('href', 'https://jabberwock.invigoro.me/');
    expect(screen.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute('href', 'https://github.com/invigoro/dm-dungeon-builder');
    // Each document's own statement, word for word.
    const foot = screen.getByRole('contentinfo').textContent;
    expect(foot).toContain('This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.');
    expect(foot).toContain('This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.');
  });
});

describe('a new dungeon', () => {
  /** What's been started, once it's ready. */
  const started = async (onStart: ReturnType<typeof open>) => {
    await waitFor(() => expect(onStart).toHaveBeenCalled());
    return onStart.mock.calls[0][0];
  };

  it('is generated and filled in one click', async () => {
    const onStart = open();
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    const dungeon = await started(onStart);
    const [level] = dungeon.levels;
    expect(level.recipe).toEqual({ preset: 'dungeon', settings: {} });
    expect(wrongWith(level)).toEqual([]);
    expect(level.stock).toEqual({ preset: 'dungeon', settings: {} });
    expect(new Set(level.pins.map(({ kind }) => kind))).toContain('encounter');
    expect(checkDungeon(dungeon)).toEqual([]);
  });

  it('is filled for the party, which is remembered, and can be left empty', async () => {
    const onStart = open();
    fireEvent.change(screen.getByLabelText('How many characters'), { target: { value: '6' } });
    fireEvent.change(screen.getByLabelText('Their level'), { target: { value: '9' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Fill it/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    expect(await started(onStart)).toMatchObject({ party: { size: 6, level: 9 }, levels: [{ pins: [], stock: null }] });
    cleanup();
    open();
    expect(screen.getByLabelText('Their level')).toHaveValue('9');
  });

  it('has whichever edition’s creatures are chosen, which is remembered', async () => {
    const onStart = open();
    fireEvent.change(screen.getByLabelText('Rules'), { target: { value: 'dnd-2024' } });
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    const dungeon = await started(onStart);
    expect(dungeon.rules).toBe('dnd-2024');
    const creatures = dungeon.levels[0].pins.flatMap((pin) => (pin.kind === 'encounter' ? detailsOf(pin, 'encounter').creatures : []));
    expect(creatures.length).toBeGreaterThan(0);
    expect(creatures.filter(({ name }) => !rules2024.monster(name))).toEqual([]);
    cleanup();
    open();
    expect(screen.getByLabelText('Rules')).toHaveValue('dnd-2024');
  });

  it('has the game master’s own loot in it', async () => {
    const table = { id: 'mine', name: 'Mine', mixed: true, rows: [{ weight: '', name: 'A tooth of my own', worth: '3 gp' }] };
    await tableShelf.keep({ id: 'mine', title: 'Mine', saved: 1, data: table }, null);
    const onStart = open();
    await screen.findByRole('button', { name: /^Mine/ });
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: '70' } });
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    expect(JSON.stringify((await started(onStart)).levels[0].pins)).toContain('A tooth of my own');
  });

  it('is still generated when the rules can’t be fetched', async () => {
    vi.spyOn(rules, 'supplies').mockRejectedValue(new Error('offline'));
    const onStart = open();
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    expect(await started(onStart)).toMatchObject({ levels: [{ recipe: { preset: 'dungeon' }, pins: [], stock: null }] });
  });

  it('can be another kind of place, with its pictures’ makers named', async () => {
    const onStart = open();
    expect(await screen.findByText(/Lorc/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Cave/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Hexes/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    expect((await started(onStart)).levels[0]).toMatchObject({ kind: 'hex', recipe: { preset: 'cave' }, stock: { preset: 'cave' } });
  });

  it('can start empty, with a title, a grid and a size', () => {
    const onStart = open();
    fireEvent.click(screen.getByRole('radio', { name: /Draw it yourself/ }));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: ' The drowned mill ' } });
    fireEvent.click(screen.getByRole('radio', { name: /Hexes/ }));
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: '50' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start drawing' }));
    const [[dungeon]] = onStart.mock.calls;
    expect(dungeon.title).toBe('The drowned mill');
    expect(dungeon.levels[0]).toMatchObject({ kind: 'hex', width: 50, height: 50, recipe: null, rooms: [] });
  });

  it('can be a size of its own, within limits', async () => {
    const onStart = open();
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '101' } });
    expect(screen.getByRole('button', { name: 'Generate' })).toBeDisabled();
    expect(screen.getByText(/from 5 to 100 squares each way/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '60' } });
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    expect((await started(onStart)).levels[0]).toMatchObject({ kind: 'square', width: 60, height: 25 });
  });
});

describe('the dungeons kept here', () => {
  it('are listed newest first, each with a link to open it', async () => {
    await keep(entryOf(mill, 1), null);
    await keep(entryOf(barrow, 2), null);
    open();
    await screen.findByRole('link', { name: 'The drowned mill' });
    const links = screen.getAllByRole('link').filter((link) => link.getAttribute('href')!.startsWith('#d='));
    expect(links.map((link) => link.textContent)).toEqual(['Untitled dungeon', 'The drowned mill']);
    expect(links[1]).toHaveAttribute('href', `#d=${mill.id}`);
  });

  it('are removed only when it’s asked for twice', async () => {
    await keep(entryOf(mill, 1), null);
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Remove The drowned mill' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(await entries()).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Remove The drowned mill' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove for good' }));
    expect(await screen.findByText('Removed The drowned mill.')).toBeInTheDocument();
    expect(await entries()).toEqual([]);
  });

  it('come from a file, leaving out any that can’t be read', async () => {
    await keep(entryOf(barrow, 5), null);
    open();
    const pick = (text: string) => fireEvent.change(screen.getByLabelText('Import from a file'), { target: { files: [new File([text], 'dungeons.json')] } });
    pick(exportFile([entryOf(mill, 1), entryOf(barrow, 2), { id: 'odd', title: 'Odd', saved: 3, data: { levels: 'none' } }]));
    expect(await screen.findByText('Added 1 dungeon. 1 was already here, and as new. 1 dungeon couldn’t be read.')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'The drowned mill' })).toBeInTheDocument();
    pick('{"puzzles":[]}');
    expect(await screen.findByText('That file doesn’t hold any dungeons from this site.')).toBeInTheDocument();
    expect(await entries()).toHaveLength(2);
  });

  it('go to a file and come from one with the loot tables', async () => {
    const table = { id: 'gems', name: 'Gems', mixed: false, rows: [{ weight: '', name: 'Ruby', worth: '50 gp' }] };
    const files: string[] = [];
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: (blob: Blob) => (void blob.text().then((text) => files.push(text)), 'blob:'), revokeObjectURL: () => {} }));
    open();
    fireEvent.change(screen.getByLabelText('Import from a file'), { target: { files: [new File([exportFile([entryOf(mill, 1)], [{ id: 'gems', title: 'Gems', saved: 2, data: table }, { id: 'odd', title: 'Odd', saved: 2, data: 7 }])], 'dungeons.json')] } });
    expect(await screen.findByText('Added 1 dungeon and 1 loot table.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /^Gems/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Export them all/ }));
    await waitFor(() => expect(files).toHaveLength(1));
    expect(readExport(files[0])).toMatchObject({ dungeons: [{ id: mill.id }], tables: [{ id: 'gems', data: table }] });
  });

  it('all go to a file, though another tab has only just added one', async () => {
    await keep(entryOf(mill, 1), null);
    const files: Blob[] = [];
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: (blob: Blob) => (files.push(blob), 'blob:'), revokeObjectURL: () => {} }));
    open();
    await screen.findByRole('link', { name: 'The drowned mill' });
    await keep(entryOf(barrow, 2), null);
    fireEvent.click(screen.getByRole('button', { name: /Export them all/ }));
    await waitFor(() => expect(files).toHaveLength(1));
    expect(readExport(await files[0].text())!.dungeons.map(({ id }) => id).sort()).toEqual([mill.id, barrow.id].sort());
  });

  it('says so when the browser won’t keep anything', async () => {
    vi.stubGlobal('indexedDB', undefined);
    open();
    await waitFor(() => expect(screen.getByText(/won’t keep anything for this site/)).toBeInTheDocument());
    expect(screen.getByRole('button', { name: /Export them all/ })).toBeDisabled();
  });
});
