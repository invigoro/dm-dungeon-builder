import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { rosterShelf } from '../kit/library';
import { rosters } from './rosters';

beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()));
afterEach(() => {
  vi.unstubAllGlobals();
  rosters.forget();
});

const list = (id: string) => ({ id, name: id, mixed: true, places: [], rows: [] });
const names = () => rosters.now().lists.map(({ name }) => name);

it('has what’s written while it’s still being found, and hasn’t what’s removed', async () => {
  await rosterShelf.keep({ id: 'marsh', title: 'marsh', saved: 1, data: list('marsh') }, null);
  await rosters.find();
  // However long the browser takes over it, and wherever in that the change comes.
  for (let turns = 0; turns < 40; turns++) {
    const finding = rosters.find();
    for (let turn = 0; turn < turns; turn++) await Promise.resolve();
    if (turns > 20) await new Promise((resolve) => setTimeout(resolve, turns - 20));
    const id = `moor-${turns}`;
    rosters.write(list(id));
    void rosters.save();
    await finding;
    expect(names(), `${turns}`).toEqual(['marsh', id]);
    const again = rosters.find();
    void rosters.drop(id);
    await again;
    expect(names(), `${turns}`).toEqual(['marsh']);
    // It's gone from the shelf before the next.
    await vi.waitFor(async () => expect(await rosterShelf.entry(id)).toBeNull());
  }
});
