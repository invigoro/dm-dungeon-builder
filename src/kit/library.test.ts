import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addAll, entries, entry, exportFile, forget, keep, readExport, tableShelf, type Entry } from './library';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

const mill = (saved: number, data: unknown = { rooms: 1 }): Entry => ({ id: 'mill', title: 'The drowned mill', saved, data });
const oldKeep = (saved: number): Entry => ({ id: 'keep', title: 'The old keep', saved, data: { rooms: 9 } });

describe('the library', () => {
  it('keeps things, newest first, and finds them again', async () => {
    expect(await entries()).toEqual([]);
    expect(await keep(mill(1), null)).toBe(true);
    expect(await keep(oldKeep(2), null)).toBe(true);
    expect((await entries()).map(({ id }) => id)).toEqual(['keep', 'mill']);
    expect(await entry('mill')).toEqual(mill(1));
    expect(await entry('tower')).toBeNull();
  });

  it('keeps a change to what it last saw, but never over one it hasn’t seen', async () => {
    await keep(mill(1), null);
    expect(await keep(mill(5, 'mine'), 1)).toBe(true);
    // Another tab, which opened it before that.
    expect(await keep(mill(6, 'theirs'), 1)).toBe(false);
    expect(await keep(mill(6, 'new'), null)).toBe(false);
    expect((await entry('mill'))?.data).toBe('mine');
  });

  it('keeps one again after it’s been removed elsewhere', async () => {
    await keep(mill(1), null);
    await forget('mill');
    expect(await entries()).toEqual([]);
    expect(await keep(mill(2), 1)).toBe(true);
  });

  it('adds a file’s, keeping the newer of any in both', async () => {
    await keep(mill(5, 'here'), null);
    await keep(oldKeep(5), null);
    const older = mill(4, 'file');
    const newer = { ...oldKeep(6), title: 'The older keep' };
    const other: Entry = { id: 'tower', title: 'The tower', saved: 1, data: {} };
    expect(await addAll([older, newer, other])).toBe(2);
    expect((await entries()).map(({ title }) => title)).toEqual(['The older keep', 'The drowned mill', 'The tower']);
    expect((await entry('mill'))?.data).toBe('here');
  });

  it('keeps loot tables apart from dungeons', async () => {
    await keep(mill(1), null);
    await tableShelf.keep(oldKeep(2), null);
    expect((await entries()).map(({ id }) => id)).toEqual(['mill']);
    expect((await tableShelf.entries()).map(({ id }) => id)).toEqual(['keep']);
    await tableShelf.forget('mill');
    expect(await entry('mill')).not.toBeNull();
  });

  it('says so when the browser won’t store anything', async () => {
    vi.stubGlobal('indexedDB', {
      open() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
    await expect(keep(mill(1), null)).rejects.toThrow('Blocked');
    await expect(entries()).rejects.toThrow('Blocked');
  });
});

describe('files', () => {
  it('hold what was exported', () => {
    expect(readExport(exportFile([mill(1), oldKeep(2)]))).toEqual({ dungeons: [mill(1), oldKeep(2)], tables: [], creatures: [], places: [] });
    expect(readExport(exportFile([mill(1)], [oldKeep(2)]))).toEqual({ dungeons: [mill(1)], tables: [oldKeep(2)], creatures: [], places: [] });
    expect(readExport(exportFile([], [], [], [oldKeep(2)]))).toEqual({ dungeons: [], tables: [], creatures: [], places: [oldKeep(2)] });
    // Nothing's said about tables when there are none.
    expect(exportFile([mill(1)])).not.toContain('tables');
  });

  it('are turned away when they aren’t this site’s, and lose anything that isn’t an entry', () => {
    for (const text of ['', '{', 'null', '[]', '{"dungeons":[]}', '{"format":"dungeons","v":2,"dungeons":[]}']) expect(readExport(text)).toBeNull();
    const mixed = JSON.stringify({ format: 'dungeons', v: 1, dungeons: [mill(1), null, { ...mill(1), id: '../x' }, { ...mill(1), saved: 'now' }, { id: 'a' }], tables: 'none' });
    expect(readExport(mixed)).toEqual({ dungeons: [mill(1)], tables: [], creatures: [], places: [] });
  });
});
