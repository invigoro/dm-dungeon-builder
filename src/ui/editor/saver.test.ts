import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { newDungeon } from '../../engine/dungeon';
import { readDungeon } from '../../engine/read';
import { entry, keep } from '../../kit/library';
import { createSaver, entryOf, type Saving } from './saver';

const dungeon = newDungeon({ title: 'The drowned mill', width: 10 });
const titled = (title: string) => ({ ...dungeon, title });

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

describe('saving', () => {
  it('saves only the last of several quick changes, and says so', async () => {
    const said: Saving[] = [];
    const saver = createSaver(null, (saving) => said.push(saving), 10_000);
    for (const title of ['T', 'Th', 'The']) saver.change(titled(title));
    await saver.now();
    expect(said).toEqual(['saving', 'saving', 'saving', 'saved']);
    const kept = (await entry(dungeon.id))!;
    expect(kept.title).toBe('The');
    expect(readDungeon(kept.data)).toEqual(titled('The'));
  });

  it('saves by itself after a moment', async () => {
    const said: Saving[] = [];
    createSaver(null, (saving) => said.push(saving), 1).change(dungeon);
    await vi.waitFor(() => expect(said.at(-1)).toBe('saved'));
  });

  it('saves a change made while it’s saving', async () => {
    const said: Saving[] = [];
    const saver = createSaver(null, (saving) => said.push(saving), 10_000);
    saver.change(titled('One'));
    const first = saver.now();
    saver.change(titled('Two'));
    await first;
    await saver.now();
    expect((await entry(dungeon.id))?.title).toBe('Two');
    expect(said.at(-1)).toBe('saved');
  });

  it('stops, rather than undo what another tab has saved since', async () => {
    await keep(entryOf(titled('First'), 5), null);
    const said: Saving[] = [];
    const saver = createSaver(5, (saving) => said.push(saving), 10_000);
    await keep(entryOf(titled('Theirs'), 6), 5);
    saver.change(titled('Mine'));
    await saver.now();
    expect(said).toEqual(['saving', 'elsewhere']);
    saver.change(titled('Mine again'));
    await saver.now();
    expect(said).toEqual(['saving', 'elsewhere']);
    expect((await entry(dungeon.id))?.title).toBe('Theirs');
  });

  it('says when it can’t, holds on to the change, and saves it once it can', async () => {
    const working = indexedDB;
    vi.stubGlobal('indexedDB', undefined);
    const said: Saving[] = [];
    const saver = createSaver(null, (saving) => said.push(saving), 10_000);
    saver.change(titled('Kept'));
    await saver.now();
    expect(said.at(-1)).toBe('failed');
    vi.stubGlobal('indexedDB', working);
    await saver.now();
    expect(said.at(-1)).toBe('saved');
    expect((await entry(dungeon.id))?.title).toBe('Kept');
  });
});
