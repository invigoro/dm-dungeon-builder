import { describe, expect, it } from 'vitest';
import { mulberry32, randomInt } from '../kit/rng';
import { checkDungeon } from '../engine/check';
import { newLevel, newDungeon, type Level } from '../engine/dungeon';
import { addPin, addRoom, lock, lockPin, movePin, paint, writePin } from '../engine/edit';
import { generate, rerollOnly, rerollRoom } from '../engine/generate/generate';
import { BLANK_ROW, type LootTable } from '../engine/loot/tables';
import { BLANK, detailsOf, isBlank, longest, pinTitle, type Item, type Pin } from '../engine/pins';
import { readDungeon, writeDungeon } from '../engine/read';
import { measure } from '../engine/stock/encounters';
import { anotherItem, canMakeUp, fill, isLoose, makeUpPin, refill, rerollItem, type Stocking } from '../engine/stock/stock';
import { BLANK_CREATURE, type Roster } from '../engine/stock/rosters';
import { gridOf } from '../engine/topology/grid';
import { GRID_KINDS } from '../engine/topology/topology';
import { rules } from '../rules/dnd-2014';
import { rules as rules2024 } from '../rules/dnd-2024';
import { rulesFor } from '../rules/other';
import { PRESETS, presetOf } from '.';
import { CONTENTS } from './contents';

const PARTY = { size: 4, level: 3 };
const stocking = (preset: string, seed: number, more: Partial<Stocking> = {}): Stocking => ({ preset, contents: CONTENTS[preset], rules, party: PARTY, tables: [], settings: {}, seed, ...more });
const made = (kind: 'square' | 'hex', preset: string, seed: number, size = 30) => generate(newLevel(kind, size, size), { preset: presetOf(preset)!, seed });
const kinds = (level: Level, kind: Pin['kind']) => level.pins.filter((pin) => pin.kind === kind);

describe.each(PRESETS.map(({ id }) => id))('a %s, filled', (preset) => {
  it.each(GRID_KINDS)('is sound whatever the seed, in %ss', { timeout: 60_000 }, (kind) => {
    const wrong = new Set<string>();
    for (let seed = 0; seed < 90; seed++) {
      const random = mulberry32(seed);
      const by = seed < 60 ? rules : rules2024;
      const party = { size: 1 + randomInt(random, 10), level: 1 + randomInt(random, 20) };
      const settings = seed % 3 === 0 ? { encounters: randomInt(random, 101), danger: randomInt(random, 101), traps: randomInt(random, 101), treasure: randomInt(random, 101), others: randomInt(random, 101) } : {};
      const bare = made(kind, preset, seed, 8 + (seed % 30));
      const level = fill(bare, stocking(preset, seed, { rules: by, party, settings }));
      const say = (what: string) => wrong.add(`seed ${seed}: ${what}`);

      const before = new Set(checkDungeon({ levels: [bare] }).map(({ says }) => says));
      // An inscription to finish in Stele, and so on, is for the game master. Nothing made up should be a mistake.
      for (const { says } of checkDungeon({ levels: [level] })) if (!before.has(says)) say(says);
      if (new Set(level.pins.map(({ cell }) => cell)).size < level.pins.length || new Set(level.pins.map(({ id }) => id)).size < level.pins.length) say('two pins in one');
      if (level.pins.some(({ cell }) => cell === level.wayIn)) say('something on the way in');
      if (level.locked.some((locked, cell) => locked !== bare.locked[cell]) || level.ground !== bare.ground) say('it changed the map');
      for (const pin of level.pins) {
        if (!isLoose(pin)) say(`${pinTitle(pin)} isn’t loose`);
        if (/[{}]|undefined|null|NaN/.test(JSON.stringify([pin.title, pin.readAloud, pin.notes, Object.values(detailsOf(pin, pin.kind)).map(String)]))) say(`${pinTitle(pin)} has a gap in it`);
      }
      for (const pin of kinds(level, 'encounter')) if (measure(detailsOf(pin, 'encounter').creatures, party, by)?.hard === 'beyond') say(`${pinTitle(pin)} is beyond them`);
      // It's all there when it's opened again, so nothing's too long or malformed.
      const saved = JSON.parse(JSON.stringify(writeDungeon({ ...newDungeon(), levels: [level] })));
      expect(readDungeon(saved)!.levels[0].pins).toEqual(level.pins);
    }
    expect([...wrong].slice(0, 10)).toEqual([]);
  });

  it('comes out the same from the same seed, and otherwise from another', () => {
    const bare = made('square', preset, 1);
    expect(fill(bare, stocking(preset, 5))).toEqual(fill(bare, stocking(preset, 5)));
    expect(fill(bare, stocking(preset, 5)).pins).not.toEqual(fill(bare, stocking(preset, 6)).pins);
  });

  it('has enough in it for an evening, and its best at the end', () => {
    let [encounters, best, repeats, all] = [0, 0, 0, 0];
    for (let seed = 0; seed < 40; seed++) {
      const level = fill(made('square', preset, seed), stocking(preset, seed));
      encounters += kinds(level, 'encounter').length / level.rooms.length;
      const hard = kinds(level, 'encounter').map((pin) => measure(detailsOf(pin, 'encounter').creatures, PARTY, rules)!.hard);
      if (hard.includes('high') && kinds(level, 'loot').length > 0) best++;
      const titles = level.pins.filter(({ kind }) => kind !== 'encounter' && kind !== 'loot').map(({ title }) => title);
      repeats += titles.length - new Set(titles).size;
      all += titles.length;
    }
    expect(encounters / 40).toBeGreaterThan(0.3);
    expect(encounters / 40).toBeLessThan(0.6);
    expect(best).toBe(40);
    expect(repeats / all).toBeLessThan(0.05);
  });
});

describe('filling a level', () => {
  const bare = made('square', 'dungeon', 3);
  const level = fill(bare, stocking('dungeon', 3));

  it('remembers what it was filled as', () => {
    expect(level.stock).toEqual({ preset: 'dungeon', settings: {} });
    expect(fill(bare, stocking('cave', 3, { settings: { traps: 10 } })).stock).toEqual({ preset: 'cave', settings: { traps: 10 } });
    expect(fill(bare, stocking('dungeon', 3), new Set([bare.rooms[0].id])).stock).toBeNull();
  });

  it('puts down no more than it’s asked for', () => {
    expect(fill(bare, stocking('dungeon', 1, { settings: { encounters: 0, traps: 0, treasure: 0, others: 0 } })).pins).toEqual([]);
    const only = fill(bare, stocking('dungeon', 1, { settings: { encounters: 0, traps: 100, treasure: 0, others: 0 } }));
    expect(new Set(only.pins.map(({ kind }) => kind))).toEqual(new Set(['trap']));
    const [few, many] = [10, 100].map((encounters) => kinds(fill(bare, stocking('dungeon', 1, { settings: { encounters } })), 'encounter').length);
    expect(many).toBeGreaterThan(few * 2);
    const total = (danger: number) => Array.from({ length: 20 }, (_, seed) => kinds(fill(bare, stocking('dungeon', seed, { settings: { danger } })), 'encounter')).flat().reduce((sum, pin) => sum + measure(detailsOf(pin, 'encounter').creatures, PARTY, rules)!.xp, 0);
    expect(total(100)).toBeGreaterThan(total(0) * 1.8);
  });

  it('replaces what was made up, and nothing else', () => {
    const [encounter, loot] = [kinds(level, 'encounter')[0], kinds(level, 'loot')[0]];
    // One that's changed is the game master's, and one that's locked is kept.
    let kept = writePin(level, encounter.id, { title: 'The Marrow Gang' });
    kept = lockPin(kept, loot.id, true);
    const again = fill(kept, stocking('dungeon', 99));
    expect(again.pins.find(({ id }) => id === encounter.id)).toEqual({ ...encounter, title: 'The Marrow Gang', made: undefined });
    expect(again.pins.find(({ id }) => id === loot.id)).toEqual({ ...loot, locked: true });
    const others = kept.pins.filter(isLoose);
    expect(others.length).toBeGreaterThan(5);
    expect(others.filter((pin) => again.pins.includes(pin))).toEqual([]);
  });

  it('adds nothing to a room that has something of the game master’s own', () => {
    const room = bare.rooms[2];
    const cell = bare.roomAt.indexOf(room.id);
    const mine = addPin(bare, cell, 'puzzle');
    const inRoom = (seed: number, from: Level) => fill(from, stocking('dungeon', seed)).pins.filter((pin) => from.roomAt[pin.cell] === room.id);
    for (let seed = 0; seed < 20; seed++) expect(inRoom(seed, mine)).toEqual(mine.pins);
    // Stairs and notes don't fill a room.
    const stairs = addPin(bare, cell, 'way');
    expect(Array.from({ length: 20 }, (_, seed) => inRoom(seed, stairs).length).some((count) => count > 1)).toBe(true);
  });

  it('can be done to some of its rooms alone', () => {
    const only = new Set(level.rooms.slice(3, 6).map(({ id }) => id));
    const again = fill(level, stocking('dungeon', 50), only);
    const outside = (from: Level) => from.pins.filter((pin) => !only.has(level.roomAt[pin.cell]));
    expect(outside(again)).toEqual(outside(level));
    expect(again.pins.filter((pin) => only.has(level.roomAt[pin.cell]))).not.toEqual(level.pins.filter((pin) => only.has(level.roomAt[pin.cell])));
  });

  it('puts something in a room that’s asked for by itself, and something else than before', () => {
    let [empty, same, all] = [0, 0, 0];
    for (const { id } of level.rooms) {
      for (let seed = 0; seed < 10; seed++) {
        const inRoom = (from: Level) => from.pins.filter((pin) => from.roomAt[pin.cell] === id);
        const [before, after] = [inRoom(level), inRoom(fill(level, stocking('dungeon', seed), new Set([id])))];
        if (after.length === 0) empty++;
        const titles = new Set(before.map(({ title }) => title).filter(Boolean));
        same += after.filter(({ title }) => titles.has(title)).length;
        all += after.length;
      }
    }
    expect(empty).toBe(0);
    expect(same / all).toBeLessThan(0.03);
  });

  it('is done again after a reroll, only where there’s something new', () => {
    const making = { preset: presetOf('dungeon')!, seed: 77 };
    const outside = (from: Level, rooms: readonly number[]) => from.pins.filter((pin) => from.roomAt[pin.cell] !== 0 && !rooms.includes(from.roomAt[pin.cell]));
    for (let seed = 0; seed < 20; seed++) {
      const { id } = level.rooms[seed % level.rooms.length];
      const bared = rerollRoom(level, { ...making, seed }, id);
      const again = refill(level, bared, stocking('dungeon', seed));
      const fresh = again.rooms.filter((room) => !level.rooms.includes(room)).map((room) => room.id);
      expect(outside(again, fresh)).toEqual(outside(bared, fresh));
      expect(again.pins.some((pin) => fresh.includes(again.roomAt[pin.cell]))).toBe(true);

      // Water where there was floor moves what stood there, and what's all new is all filled.
      const flooded = refill(level, rerollOnly(level, { ...making, preset: presetOf('cave')!, seed }, 'doors'), stocking('dungeon', seed));
      expect(checkDungeon({ levels: [flooded] }).filter(({ about }) => about?.what === 'pin')).toEqual([]);
      const all = refill(level, generate(level, { ...making, seed }), stocking('dungeon', seed));
      expect(kinds(all, 'encounter').length).toBeGreaterThan(2);
      expect(new Set(all.pins.map(({ cell }) => cell)).size).toBe(all.pins.length);
    }
    expect(refill(level, level, stocking('dungeon', 1))).toBe(level);
  });

  it('works on a level drawn by hand, with no way in', () => {
    const grid = gridOf(newLevel('hex', 12, 12));
    const cells = [3, 4, 5, 6].flatMap((column) => [3, 4, 5].map((row) => grid.cell(column, row)));
    const drawn = addRoom(paint(newLevel('hex', 12, 12), cells, 'floor'), cells);
    const pins = fill(drawn, stocking('cave', 1)).pins;
    expect(pins.map(({ kind }) => kind)).toEqual(expect.arrayContaining(['encounter', 'loot']));
    expect(fill(newLevel('square', 9, 9), stocking('cave', 1)).pins).toEqual([]);
  });

  it('locks what’s made along with its room, and moving it makes it the game master’s', () => {
    const pin = kinds(level, 'encounter')[0];
    const cells = [...level.roomAt.keys()].filter((cell) => level.roomAt[cell] === level.roomAt[pin.cell]);
    const locked = lock(level, cells, true);
    expect(locked.pins.filter(({ cell }) => cells.includes(cell)).every((each) => each.locked)).toBe(true);
    expect(lock(locked, cells, false).pins).toEqual(level.pins);
    const free = cells.find((cell) => !level.pins.some((each) => each.cell === cell))!;
    const moved = movePin(locked, pin.id, free).pins.find(({ id }) => id === pin.id)!;
    expect([moved.made, moved.locked]).toEqual([undefined, undefined]);
    // So is a copy, even of one that's locked.
    const copy = addPin(locked, free, locked.pins.find(({ id }) => id === pin.id)!).pins.at(-1)!;
    expect([copy.made, copy.locked, copy.more]).toEqual([undefined, undefined, pin.more]);
    // The game master's own are kept anyway, so there's nothing to lock.
    const mine = addPin(bare, free, 'note');
    expect(lockPin(mine, 1, true)).toBe(mine);
  });
});

describe('making up one pin', () => {
  const level = fill(made('square', 'dungeon', 3), stocking('dungeon', 3));

  it('changes it and nothing else, to something new', () => {
    for (const pin of level.pins) {
      expect(canMakeUp(pin.kind)).toBe(true);
      const next = makeUpPin(level, pin.id, stocking('dungeon', 8));
      const now = next.pins.find(({ id }) => id === pin.id)!;
      expect({ ...now, icon: '', title: '', readAloud: '', notes: '', more: {} }).toEqual({ ...pin, icon: '', title: '', readAloud: '', notes: '', more: {} });
      expect(now).not.toEqual(pin);
      expect(next.pins.filter((each) => each !== now)).toEqual(level.pins.filter((each) => each !== pin));
    }
  });

  it('fills in one that’s blank, but leaves a puzzle alone', () => {
    const cell = level.ground.findIndex((ground, cell) => ground === 1 && !level.pins.some((pin) => pin.cell === cell));
    for (const kind of ['encounter', 'trap', 'challenge', 'loot', 'character', 'feature', 'inscription'] as const) {
      const pinned = addPin({ ...level, pins: [] }, cell, kind);
      expect(JSON.stringify(makeUpPin(pinned, 1, stocking('dungeon', 8)).pins[0].more[kind] ?? BLANK[kind]).length + makeUpPin(pinned, 1, stocking('dungeon', 8)).pins[0].title.length).toBeGreaterThan(10);
    }
    const puzzle = addPin({ ...level, pins: [] }, cell, 'puzzle');
    expect(makeUpPin(puzzle, 1, stocking('dungeon', 8))).toBe(puzzle);
  });

  it('keeps what’s locked among its loot, and rolls on the table it’s from', () => {
    const table: LootTable = { id: 'mine', name: 'Mine', mixed: false, places: [], rows: [{ ...BLANK_ROW, name: 'A tooth of my own', worth: '3 gp' }] };
    const pin = kinds(level, 'loot')[0];
    const crown: Item = { name: 'The crown of the Marrow King', worth: '500 gp', locked: true };
    const own = { ...level, pins: level.pins.map((each) => (each === pin ? { ...pin, more: { loot: { ...detailsOf(pin, 'loot'), items: [crown, { ...crown, name: 'Dross', locked: false }], from: 'mine' } } } : each)) };
    const next = makeUpPin(own, pin.id, stocking('dungeon', 8, { tables: [table] }), table).pins.find(({ id }) => id === pin.id)!;
    expect(next.title).toBe(pin.title);
    const { items, from } = detailsOf(next, 'loot');
    expect(items[0]).toEqual(crown);
    expect(new Set(items.slice(1).map(({ name }) => name))).toEqual(new Set(['A tooth of my own']));
    expect(from).toBe('mine');
  });

  it('swaps one thing for another, or finds one more', () => {
    const items: Item[] = ['A', 'B', 'C'].map((name) => ({ name, worth: '40 gp', locked: false }));
    const next = rerollItem(items, 1, stocking('dungeon', 8));
    expect(next).toHaveLength(3);
    expect([next[0], next[2]]).toEqual([items[0], items[2]]);
    expect(next[1]).not.toEqual(items[1]);
    const [more] = anotherItem(stocking('dungeon', 8));
    expect(more.name.length).toBeGreaterThan(0);
    expect(more.name.length).toBeLessThanOrEqual(longest('name'));
  });
});

describe('the game master’s own lists', () => {
  const creatures: Roster = { id: 'mine', name: 'Mine', mixed: true, places: [], rows: [{ ...BLANK_CREATURE, name: 'Old Marrow', danger: 'high', note: 'p. 9' }, { ...BLANK_CREATURE, count: '3', name: 'reed men', danger: 'low' }, { ...BLANK_CREATURE, count: '2d4', name: 'eels', danger: 'moderate' }] };
  const loot: LootTable = { id: 'loot', name: 'Loot', mixed: true, places: [], rows: [{ ...BLANK_ROW, name: 'A tooth of my own', worth: '3 shells' }, { ...BLANK_ROW, name: 'A reed flute' }] };
  const lists = { rosters: [creatures], tables: [loot], kinds: PRESETS };
  const names = (levels: readonly Level[], of: 'encounter' | 'loot') => levels.flatMap((level) => kinds(level, of).flatMap((pin) => (of === 'encounter' ? detailsOf(pin, 'encounter').creatures : detailsOf(pin, 'loot').items).map(({ name }) => name)));
  const filledWith = (more: Partial<Stocking>, times = 12) => Array.from({ length: times }, (_, seed) => fill(made('square', 'dungeon', seed), stocking('dungeon', seed, more)));

  it('are found beside the rules’ own', () => {
    const [who, what] = [names(filledWith(lists), 'encounter'), names(filledWith(lists), 'loot')];
    for (const [all, mine] of [[who, 'Old Marrow'], [what, 'A tooth of my own']] as const) {
      expect(all).toContain(mine);
      expect(all.filter((name) => /Marrow|reed|eels|of my own/.test(name)).length).toBeLessThan(all.length * 0.6);
    }
    const none = { ...lists, rosters: [{ ...creatures, mixed: false }], tables: [{ ...loot, mixed: false }] };
    expect([...names(filledWith(none), 'encounter'), ...names(filledWith(none), 'loot')].filter((name) => /Marrow|reed|eels|of my own/.test(name))).toEqual([]);
  });

  it('can be all there is, as hard as each says', () => {
    const levels = filledWith({ ...lists, own: { creatures: true, loot: true } });
    expect(new Set(names(levels, 'encounter'))).toEqual(new Set(['Old Marrow', 'reed men', 'eels']));
    expect(new Set(names(levels, 'loot'))).toEqual(new Set(['A tooth of my own', 'A reed flute']));
    // The last room has the worst of them, and what's known about it is in its notes.
    const worst = levels.flatMap((level) => level.pins.find((pin) => pin.kind === 'encounter' && detailsOf(pin, 'encounter').hard === 'high') ?? []);
    expect(worst.length).toBeGreaterThanOrEqual(10);
    for (const pin of worst) expect([pin.notes, detailsOf(pin, 'encounter').doing === '']).toEqual(['p. 9', false]);
  });

  it('are everything in another game, which has places left to fill in without them', () => {
    const rules = rulesFor('shells');
    const level = fill(made('square', 'dungeon', 3), stocking('dungeon', 3, { rules, ...lists }));
    expect(new Set([...names([level], 'encounter'), ...names([level], 'loot')])).toEqual(new Set(['Old Marrow', 'reed men', 'eels', 'A tooth of my own', 'A reed flute']));
    expect(JSON.stringify(level.pins)).not.toMatch(/\bDC\b|\dd\d|\bgp\b/);
    const bare = fill(made('square', 'dungeon', 3), stocking('dungeon', 3, { rules }));
    const empty = kinds(bare, 'encounter');
    expect(empty.length).toBeGreaterThan(2);
    expect(empty.every(isBlank)).toBe(true);
    expect(empty.map((pin) => detailsOf(pin, 'encounter').hard)).toContain('high');
    expect(names([bare], 'loot')).toEqual([]);
    // Once there's a list, one that's blank is made up as hard as it says it should be.
    const high = empty.find((pin) => detailsOf(pin, 'encounter').hard === 'high')!;
    const now = makeUpPin(bare, high.id, stocking('dungeon', 5, { rules, ...lists })).pins.find(({ id }) => id === high.id)!;
    expect(detailsOf(now, 'encounter').creatures).toMatchObject([{ name: 'Old Marrow' }]);
  });

  it('take no time to look through, however long they are', () => {
    const long: Roster = { ...creatures, rows: Array.from({ length: 500 }, (_, i) => ({ ...BLANK_CREATURE, name: `Creature ${i}`, danger: i % 2 ? '1/4' : 'low', where: i % 3 ? 'dungeon, cave' : '' })) };
    const start = performance.now();
    fill(made('square', 'dungeon', 1), stocking('dungeon', 1, { ...lists, rosters: [long, { ...long, id: 'b' }, { ...long, id: 'c' }], own: { creatures: true, loot: true } }));
    expect(performance.now() - start).toBeLessThan(1500);
  });
});
