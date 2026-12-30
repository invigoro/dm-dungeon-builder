import { describe, expect, it } from 'vitest';
import { isAlike, ownMatching, readOwnPlace, type OwnPlace } from './ownPlaces';

const flooded: OwnPlace = { id: 'flooded', name: 'Flooded mine', base: 'mine', settings: { rough: 100, ends: 20 }, stock: { preset: 'sewers', settings: { traps: 80 } } };
const haunted: OwnPlace = { id: 'haunted', name: 'Haunted castle', base: 'castle', settings: {}, stock: { preset: 'crypt', settings: {} } };

describe('a place of the game master’s own', () => {
  it('is read back as it was kept', () => {
    for (const own of [flooded, haunted]) expect(readOwnPlace(JSON.parse(JSON.stringify(own)))).toEqual(own);
  });

  it('is read from anything, with what’s wrong left out', () => {
    expect(readOwnPlace({ id: 'a', base: 'cave', name: 'x'.repeat(999), settings: { crowded: 1e9, odd: 'all', other: 1 }, stock: { preset: '../', settings: { traps: -5 } }, more: 1 })).toEqual({
      id: 'a',
      name: 'x'.repeat(readOwnPlace({ id: 'a', base: 'cave', name: 'x'.repeat(999) })!.name.length),
      base: 'cave',
      settings: { crowded: 100 },
      stock: { preset: 'cave', settings: { traps: 0 } },
    });
    for (const bad of [null, 'cave', [], {}, { id: 'a' }, { base: 'cave' }, { id: 'a b', base: 'cave' }, { id: 'a', base: '<b>' }]) expect(readOwnPlace(bad)).toBeNull();
  });

  it('is known by how it’s made, whatever order that’s in', () => {
    const { id: _, name: __, ...making } = flooded;
    expect(isAlike(flooded, { ...making, settings: { ends: 20, rough: 100 } })).toBe(true);
    expect(isAlike(flooded, { ...making, settings: { ends: 20 } })).toBe(false);
    expect(isAlike(flooded, { ...making, stock: { ...making.stock, preset: 'mine' } })).toBe(false);
  });

  it('is told from the site’s own places, and from others with the same settings', () => {
    const other = { ...flooded, id: 'other', stock: { preset: 'mine', settings: {} } };
    const all = [other, haunted, flooded];
    expect(ownMatching(all, flooded)).toBe(flooded);
    // Filled some other way, or not at all, it's still one with those settings.
    expect(ownMatching(all, { ...flooded, stock: { preset: 'cave', settings: {} } })).toBe(other);
    // One that's only filled differently is the site's own when it isn't.
    expect(ownMatching(all, { ...haunted, stock: { preset: 'castle', settings: {} } })).toBeNull();
    expect(ownMatching(all, haunted)).toBe(haunted);
    expect(ownMatching([], flooded)).toBeNull();
  });
});
