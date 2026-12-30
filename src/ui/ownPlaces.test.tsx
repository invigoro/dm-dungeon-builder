// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Dungeon } from '../engine/dungeon';
import type { OwnPlace } from '../engine/ownPlaces';
import { placeShelf } from '../kit/library';
import { click, made, openFilled, write } from '../test/filling';
import { fakeIconFetch } from '../test/icons';
import { Home } from './Home';
import { ownPlaces } from './ownPlaces';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('fetch', fakeIconFetch);
});
afterEach(async () => {
  cleanup();
  await ownPlaces.save();
  vi.unstubAllGlobals();
  localStorage.clear();
  ownPlaces.forget();
});

const flooded: OwnPlace = { id: 'flooded', name: 'Flooded mine', base: 'mine', settings: { rough: 100 }, stock: { preset: 'sewers', settings: { traps: 80 } } };
const keepOne = (own: OwnPlace = flooded) => placeShelf.keep({ id: own.id, title: own.name, saved: 1, data: own }, null);
const kept = async () => (await placeShelf.entries()).map(({ data }) => data as OwnPlace);
const kind = () => screen.getByLabelText<HTMLSelectElement>('Kind of place');
const chosen = () => kind().selectedOptions[0].textContent;
const slide = (name: string, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } });

describe('on the home page', () => {
  function open() {
    const onStart = vi.fn<(dungeon: Dungeon) => void>();
    render(<Home onStart={onStart} />);
    return onStart;
  }

  it('are generated and filled as they were kept, and named for it', async () => {
    await keepOne();
    const onStart = open();
    fireEvent.click(await screen.findByRole('radio', { name: /^Flooded mine ?yours: a mine, filled like sewers$/ }));
    click('Generate');
    await waitFor(() => expect(onStart).toHaveBeenCalled());
    const [level] = onStart.mock.calls[0][0].levels;
    expect(level).toMatchObject({ name: 'Flooded mine', recipe: { preset: 'mine', settings: { rough: 100 } }, stock: flooded.stock });
    expect(level.pins.length).toBeGreaterThan(0);
  });

  it('can be renamed and removed, and one from a newer version is left out', async () => {
    await keepOne();
    await keepOne({ ...flooded, id: 'moon', name: 'Moon base', base: 'moon' });
    open();
    fireEvent.click(await screen.findByRole('radio', { name: /^Flooded mine/ }));
    expect(screen.queryByRole('radio', { name: /^Moon/ })).toBeNull();
    write('What you call it', 'Drowned workings');
    expect(screen.getByRole('radio', { name: /^Drowned workings/ })).toBeChecked();
    click('Remove it from your places');
    click('Remove for good');
    expect(screen.queryByRole('radio', { name: /^Drowned workings/ })).toBeNull();
    expect(screen.getByRole('radio', { name: /^Dungeon/ })).toBeChecked();
    await waitFor(async () => expect((await kept()).map(({ id }) => id)).toEqual(['moon']));
  });
});

describe('in the editor', () => {
  it('are made from a level’s settings and how it’s filled, and offered from then on', async () => {
    await openFilled(made(true));
    slide('How full', 90);
    write('Like', 'crypt');
    write('What to call it', '  Bone market ');
    click('Add it to your places');
    expect(chosen()).toBe('Bone market');
    await ownPlaces.save();
    expect(await kept()).toEqual([{ id: expect.any(String), name: 'Bone market', base: 'dungeon', settings: { crowded: 90 }, stock: { preset: 'crypt', settings: {} } }]);

    // Anything else is as it always was, and going back brings all of it with it.
    write('Kind of place', 'cave');
    expect(screen.getByLabelText('Like')).toHaveValue('cave');
    const own = within(kind()).getByRole<HTMLOptionElement>('option', { name: 'Bone market' });
    write('Kind of place', own.value);
    expect(screen.getByLabelText('Like')).toHaveValue('crypt');
    expect(screen.getByRole('slider', { name: 'How full' })).toHaveValue('90');
    click(/Reroll the level/);
    expect(chosen()).toBe('Bone market');

    // The same goes for another level.
    click('+ Level');
    write('Kind of place', own.value);
    expect(screen.getByLabelText('Name')).toHaveAttribute('placeholder', 'Bone market');
  });

  it('are known again when a dungeon’s opened', async () => {
    await keepOne();
    const dungeon = made(true, 'mine');
    const [level] = dungeon.levels;
    const { saved } = await openFilled({ ...dungeon, levels: [{ ...level, recipe: { preset: 'mine', settings: { rough: 100 } }, stock: flooded.stock }] });
    await waitFor(() => expect(chosen()).toBe('Flooded mine'));
    click(/Reroll the level/);
    const [again] = (await saved()).levels;
    expect(again).toMatchObject({ recipe: { preset: 'mine', settings: { rough: 100 } }, stock: flooded.stock });
  });

  it('keep changes only when they’re told to, or become another', async () => {
    await keepOne();
    await openFilled(made(true));
    await screen.findByRole('option', { name: 'Flooded mine' });
    write('Kind of place', 'own flooded');
    expect(screen.queryByRole('button', { name: 'Keep the changes' })).toBeNull();
    slide('Dead ends', 5);
    expect(chosen()).toBe('Flooded mine');
    await ownPlaces.save();
    expect(await kept()).toEqual([flooded]);
    click('Keep the changes');
    expect(screen.queryByRole('button', { name: 'Keep the changes' })).toBeNull();
    await ownPlaces.save();
    expect(await kept()).toEqual([{ ...flooded, settings: { rough: 100, ends: 5 } }]);

    slide('Dead ends', 95);
    click('Add it as another');
    expect(chosen()).toBe('Flooded mine, changed');
    // Taking it away leaves the level as it was going to be.
    click('Remove it from your places');
    click('Remove for good');
    expect(chosen()).toBe('Mine');
    expect(screen.getByRole('slider', { name: 'Dead ends' })).toHaveValue('95');
    await waitFor(async () => expect(await kept()).toEqual([{ ...flooded, settings: { rough: 100, ends: 5 } }]));
  });

  it('go back to how they were kept', async () => {
    await keepOne();
    await openFilled(made(true));
    await screen.findByRole('option', { name: 'Flooded mine' });
    write('Kind of place', 'own flooded');
    slide('Water, rubble and the like', 10);
    fireEvent.click(screen.getAllByRole('button', { name: 'Back to the usual' })[0]);
    expect(screen.getByRole('slider', { name: 'Water, rubble and the like' })).toHaveValue('100');
  });
});
