// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newDungeon } from '../engine/dungeon';
import { readDungeon } from '../engine/read';
import { entries, entry, keep } from '../kit/library';
import { App } from './App';
import { fakeIconFetch } from '../test/icons';
import { entryOf } from './editor/saver';

const mill = newDungeon({ title: 'The drowned mill', width: 10 });

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('fetch', fakeIconFetch);
  window.location.hash = '';
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const go = (hash: string) =>
  act(async () => {
    // A link that's just been clicked may have gone there already, and then nothing more would be said.
    if (window.location.hash === hash) return;
    window.location.hash = hash;
    // jsdom says the address has changed a moment later.
    await new Promise((resolve) => window.addEventListener('hashchange', resolve, { once: true }));
  });

describe('App', () => {
  it('starts a dungeon, keeps what’s drawn, and opens it again', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('radio', { name: /Draw it yourself/ }));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'The drowned mill' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start drawing' }));
    const map = await screen.findByRole('group', { name: 'The map' });
    expect(document.title).toMatch(/^The drowned mill · /);

    // Nothing has a size here, so the map's at one pixel to a unit: 40 to a square.
    fireEvent.pointerDown(map, { pointerId: 1, clientX: 60, clientY: 60 });
    fireEvent.pointerMove(map, { pointerId: 1, clientX: 180, clientY: 140 });
    fireEvent.pointerUp(map, { pointerId: 1, clientX: 180, clientY: 140 });
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Wheelhouse' } });

    await go('');
    fireEvent.click(await screen.findByRole('link', { name: 'The drowned mill' }));
    await go(`#d=${(await entries())[0].id}`);
    expect(await screen.findByRole('button', { name: '1. Wheelhouse' })).toBeInTheDocument();
    expect(screen.getByText('Saved in this browser')).toBeInTheDocument();
  });

  it('opens a new dungeon even where it can’t be kept, and says it isn’t', async () => {
    vi.stubGlobal('indexedDB', undefined);
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    expect(await screen.findByRole('group', { name: 'The map' })).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('wouldn’t save the last change');
  });

  it('says when a dungeon isn’t here, or can’t be read, or the address is wrong', async () => {
    await keep({ id: 'from-the-future', title: 'Tower', saved: 1, data: { v: 99 } }, null);
    window.location.hash = '#d=nowhere-at-all';
    render(<App />);
    expect(await screen.findByText(/no dungeon here by that address/)).toBeInTheDocument();
    await go('#d=from-the-future');
    expect(await screen.findByText(/“Tower” can’t be read/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export it as it is' })).toBeInTheDocument();
    await go('#something-else');
    expect(await screen.findByText(/doesn’t open anything here/)).toBeInTheDocument();
  });

  it('stops saving when another tab has, and can keep this one as a copy', async () => {
    await keep(entryOf(mill, 1), null);
    window.location.hash = `#d=${mill.id}`;
    render(<App />);
    const title = await screen.findByLabelText('The dungeon’s title');
    await keep(entryOf({ ...mill, title: 'Theirs' }, 2), 1);
    fireEvent.change(title, { target: { value: 'Mine' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('changed in another tab');
    fireEvent.click(screen.getByRole('button', { name: 'Keep this one as a copy' }));
    await waitFor(() => expect(screen.getByLabelText('The dungeon’s title')).toHaveValue('Mine (copy)'));
    expect((await entries()).map(({ title }) => title).sort()).toEqual(['Mine (copy)', 'Theirs']);
  });

  it('can open the other tab’s instead', async () => {
    await keep(entryOf(mill, 1), null);
    window.location.hash = `#d=${mill.id}`;
    render(<App />);
    const title = await screen.findByLabelText('The dungeon’s title');
    await keep(entryOf({ ...mill, title: 'Theirs' }, 2), 1);
    fireEvent.change(title, { target: { value: 'Mine' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Open the other tab’s' }));
    await waitFor(() => expect(screen.getByLabelText('The dungeon’s title')).toHaveValue('Theirs'));
    expect(readDungeon((await entry(mill.id))!.data)!.title).toBe('Theirs');
  });
});
