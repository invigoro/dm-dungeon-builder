import { describe, expect, it } from 'vitest';
import { PRESETS } from '../../presets';
import { CONTENTS } from '../../presets/contents';
import { rules as rules2014 } from '../../rules/dnd-2014';
import { rules as rules2024 } from '../../rules/dnd-2024';
import { rulesFor } from '../../rules/other';
import { newDungeon, newLevel, type Dungeon, type Rules } from '../dungeon';
import { addPin, writeDetails } from '../edit';
import { generate } from '../generate/generate';
import { BLANK_ROW, type LootTable } from '../loot/tables';
import { detailsOf, type Creature, type Item } from '../pins';
import { readDungeon, writeDungeon } from '../read';
import type { Ruleset } from '../rules';
import { changeRules, replace, settle, strays, swap, type Changing, type Replacing } from './changeover';
import { BLANK_CREATURE, type Roster } from './rosters';
import { fill } from './stock';

const SETS: Readonly<Record<Rules, Ruleset>> = { 'dnd-2014': rules2014, 'dnd-2024': rules2024, other: rulesFor('shells') };
const party = { size: 4, level: 3 };
const to = (now: Rules, more: Partial<Changing> = {}): Changing => ({ now: SETS[now], others: [rules2014, rules2024].filter(({ id }) => id !== now), rosters: [], tables: [], ...more });
const replacing = (now: Rules, more: Partial<Replacing> = {}): Replacing => ({ ...to(now), party, own: { creatures: false, loot: false }, place: () => 'dungeon', contents: CONTENTS.dungeon, kinds: PRESETS, seed: 1, ...more });
const all = (dungeon: Dungeon, changing: Changing) => new Set(strays(dungeon, changing).map(({ key }) => key));
/** Changed to other rules, with everything swapped that can be. */
const changed = (dungeon: Dungeon, now: Rules) => {
  const next = changeRules(dungeon, now);
  return swap(next, all(next, to(now)), to(now));
};

const creature = (count: string, name: string, danger = ''): Creature => ({ count, name, danger });
const item = (name: string, worth = '', locked = false): Item => ({ name, worth, locked });
/** A dungeon with these encounters and this loot in it. */
function holding(encounters: readonly (readonly Creature[])[], loot: readonly (readonly Item[])[] = [], rules: Rules = 'dnd-2014'): Dungeon {
  let level = newLevel('square', 20, 20);
  for (const creatures of encounters) level = writeDetails(addPin(level, level.pins.length, 'encounter'), level.pins.length + 1, 'encounter', { creatures });
  for (const items of loot) level = writeDetails(addPin(level, level.pins.length, 'loot'), level.pins.length + 1, 'loot', { items });
  return { ...newDungeon({ rules, party }), levels: [level] };
}
const creaturesIn = ({ levels }: Dungeon) => levels.flatMap(({ pins }) => pins.filter(({ kind }) => kind === 'encounter').map((pin) => detailsOf(pin, 'encounter').creatures.map(({ count, name, danger }) => [count, name, danger].filter(Boolean).join(' ')).join(', ')));
const itemsIn = ({ levels }: Dungeon) => levels.flatMap(({ pins }) => pins.filter(({ kind }) => kind === 'loot').map((pin) => detailsOf(pin, 'loot').items.map(({ name, worth }) => [name, worth].filter(Boolean).join(': ')).join('; ')));

describe('changing a dungeon’s rules', () => {
  it('leaves everything in it alone, and remembers what they were', () => {
    const dungeon = holding([[creature('3', 'goblins', '1/4')]]);
    const next = changeRules(dungeon, 'dnd-2024');
    expect(next).toEqual({ ...dungeon, rules: 'dnd-2024', was: 'dnd-2014' });
    expect(next.levels).toBe(dungeon.levels);
    expect(changeRules(dungeon, 'dnd-2014')).toBe(dungeon);
    // Another game has nothing of its own to leave behind, so it's still what was before that.
    expect([changeRules(next, 'other').was, changeRules(changeRules(next, 'other'), 'dnd-2024').was, changeRules(newDungeon({ rules: 'other' }), 'dnd-2014').was]).toEqual(['dnd-2024', 'dnd-2024', null]);
    expect(readDungeon(JSON.parse(JSON.stringify(writeDungeon(next))))!.was).toBe('dnd-2014');
    expect(settle(next).was).toBeNull();
  });

  it.each(PRESETS.map(({ id }) => id))('goes from one edition to the other and back with nothing lost, for a %s', (preset) => {
    let swapped = 0;
    for (const [from, there] of [['dnd-2014', 'dnd-2024'], ['dnd-2024', 'dnd-2014']] as const) {
      for (const level of [1, 6, 13, 19]) {
        const start = newDungeon({ rules: from, width: 40, party: { size: 4, level } });
        const drawn = generate(start.levels[0], { preset: PRESETS.find(({ id }) => id === preset)!, seed: level });
        const dungeon = { ...start, levels: [fill(drawn, { preset, contents: CONTENTS[preset], rules: SETS[from], party: start.party, tables: [], settings: { encounters: 100, treasure: 100 }, seed: level })] };
        const next = changed(dungeon, there);
        const left = strays(next, to(there));
        // All that's left is what the other edition hasn't got.
        expect(left.filter(({ next }) => next !== null)).toEqual([]);
        const known = new Set(left.map(({ name }) => name));
        for (const pin of next.levels[0].pins) {
          if (pin.kind === 'encounter') for (const { name, danger } of detailsOf(pin, 'encounter').creatures) expect(known.has(SETS[from].monster(name)?.name ?? '') || SETS[there].monster(name)?.danger === danger, name).toBe(true);
        }
        swapped += strays(changeRules(dungeon, there), to(there)).length - left.length;
        const back = changed(next, from);
        expect(back.levels).toEqual(dungeon.levels);
        expect(strays(back, to(from))).toEqual([]);
      }
    }
    expect(swapped).toBeGreaterThan(0);
  });
});

it('tells one from several by the number, where one word does for both', () => {
  const dungeon = holding([[creature('1', 'Sahuagin', '1/2'), creature('3', 'sahuagin', '1/2'), creature('', 'sahuagin', '1/2')]], []);
  expect(detailsOf(changed(dungeon, 'dnd-2024').levels[0].pins[0], 'encounter').creatures.map(({ name }) => name)).toEqual(['Sahuagin warrior', 'sahuagin warriors', 'sahuagin warrior']);
});

describe('what’s from other rules', () => {
  const dungeon = changeRules(holding([[creature('3', 'goblins', '1/4'), creature('1', 'ogre', '2')], [creature('', 'Goblin'), creature('2', 'orcs', '1/2')], [creature('1', 'Old Marrow')]], [[item('potion of greater healing', 'uncommon, 200 gp'), item('Coins', '30 gp')], [item('feather token', 'rare, 2,000 gp')]]), 'dnd-2024');
  const places = (...pins: number[]) => pins.map((pin) => ({ level: dungeon.levels[0].id, pin }));

  it('is listed once by name, with where it is and what it’s called now', () => {
    expect(strays(dungeon, to('dnd-2024'))).toEqual([
      { key: 'creature goblin', what: 'creature', name: 'goblin', next: 'goblin warrior', rated: '', places: places(1, 2) },
      { key: 'creature orc', what: 'creature', name: 'orc', next: null, rated: '', places: places(2) },
      { key: 'item feather token', what: 'item', name: 'feather token', next: null, rated: '', places: places(5) },
      { key: 'item potion of greater healing', what: 'item', name: 'potion of greater healing', next: 'potion of healing (greater)', rated: '', places: places(4) },
    ]);
  });

  it('is swapped one at a time, everywhere it is, as it was typed', () => {
    const next = swap(dungeon, new Set(['creature goblin']), to('dnd-2024'));
    expect(creaturesIn(next)).toEqual(['3 goblin warriors 1/4, 1 ogre 2', 'Goblin warrior, 2 orcs 1/2', '1 Old Marrow']);
    expect(next.was).toBe('dnd-2014');
    // What isn't touched is the same as ever, so that undo has little to keep.
    expect(next.levels[0].pins.map((pin, i) => pin === dungeon.levels[0].pins[i])).toEqual([false, false, true, true, true]);
    expect(swap(dungeon, new Set(['creature orc', 'creature wolf']), to('dnd-2024'))).toBe(dungeon);
  });

  it('can be how rare something is, unless the game master’s said what it’s worth', () => {
    const potions = changeRules(holding([], [[item('potion of invisibility', 'very rare, 20,000 gp', true)], [item('Potion of invisibility', 'a favour')]]), 'dnd-2024');
    expect(strays(potions, to('dnd-2024'))).toMatchObject([{ name: 'potion of invisibility', next: 'potion of invisibility', rated: 'rare', places: [{ pin: 1 }] }]);
    const next = changed(potions, 'dnd-2024');
    expect(itemsIn(next)).toEqual(['potion of invisibility: rare, 2,000 gp', 'Potion of invisibility: a favour']);
    expect(detailsOf(next.levels[0].pins[0], 'loot').items[0].locked).toBe(true);
  });

  it('isn’t anything on the game master’s own lists that has no other name', () => {
    const rosters: Roster[] = [{ id: 'a', name: 'A', mixed: true, places: [], rows: [{ ...BLANK_CREATURE, name: '3 Orcs and 1 goblin' }] }];
    const tables: LootTable[] = [{ id: 'b', name: 'B', mixed: true, places: [], rows: [{ ...BLANK_ROW, name: 'A feather token, bent' }] }];
    expect(strays(dungeon, to('dnd-2024', { rosters, tables })).map(({ name }) => name)).toEqual(['goblin', 'potion of greater healing']);
    const sorcerers = [{ ...rosters[0], rows: [{ ...BLANK_CREATURE, name: 'sorcerers' }] }];
    expect(strays(dungeon, to('dnd-2024', { rosters: sorcerers })).map(({ name }) => name)).toContain('orc');
  });

  it('is replaced by something like it when there’s nothing by its name', () => {
    const camp = changeRules(holding([[creature('4', 'orcs', '1/2')], [creature('1', 'orc', '1/2'), creature('2', 'Lizardfolk', '1/2')]], [[item('feather token', 'rare, 2,000 gp', true), item('restorative ointment')]]), 'dnd-2024');
    for (let seed = 1; seed <= 30; seed++) {
      const next = replace(camp, all(camp, to('dnd-2024')), replacing('dnd-2024', { seed }));
      expect(next.was).toBeNull();
      const [[orcs], [orc, lizards]] = next.levels[0].pins.slice(0, 2).map((pin) => detailsOf(pin, 'encounter').creatures);
      const [first, second] = [rules2024.monster(orcs.name)!, rules2024.monster(lizards.name)!];
      expect([orcs, orc]).toEqual([creature('4', first.plural, '1/2'), creature('1', first.name, '1/2')]);
      for (const each of [first, second]) expect([each.danger, each.mind]).toEqual(['1/2', 'people']);
      expect(first).not.toBe(second);
      expect(lizards.name).toMatch(/^[A-Z]/);
      const { items } = detailsOf(next.levels[0].pins[2], 'loot');
      expect(items.map(({ name, locked }) => [rules2024.magicItem(name)?.rarity, locked])).toEqual([['rare', true], ['uncommon', false]]);
    }
  });

  it('leaves no picture of what was there', () => {
    const { icon, who } = rules2014.bands.find(({ who }) => who.includes('orc'))!;
    const camp = changeRules(holding([[creature('4', 'orcs', '1/2')], [creature('4', 'orcs', '1/2')]]), 'dnd-2024');
    const pictured = { ...camp, levels: [{ ...camp.levels[0], pins: camp.levels[0].pins.map((pin, i) => ({ ...pin, icon: i === 0 ? icon : 'campfire' })) }] };
    const [first, second] = replace(pictured, new Set(['creature orc']), replacing('dnd-2024')).levels[0].pins;
    const now = detailsOf(first, 'encounter').creatures[0].name;
    expect(who).not.toContain(now);
    expect(rules2024.bands.some((band) => band.icon === first.icon && band.who.includes(rules2024.monster(now)!.name)) || first.icon === '').toBe(true);
    expect(second.icon).toBe('campfire');
  });
});

describe('from D&D to another game', () => {
  const dungeon = changeRules(holding([[creature('1', 'hobgoblin', '1/2'), creature('4', 'goblins', '1/4'), creature('1', 'Old Marrow')], [creature('2', 'wolves', '1/4')]], [[item('bag of holding', 'uncommon, 400 gp'), item('A silver ring', '20 gp')]]), 'other');
  const rosters: Roster[] = [{ id: 'a', name: 'A', mixed: true, places: [], rows: [{ ...BLANK_CREATURE, name: 'reed men', count: '3', danger: 'moderate', note: 'p. 12' }] }];
  const tables: LootTable[] = [{ id: 'b', name: 'B', mixed: true, places: [], rows: [{ ...BLANK_ROW, name: 'A tooth', worth: '3 shells' }] }];
  const lists = { rosters, tables };

  it('has nothing by any of their names', () => {
    expect(strays(dungeon, to('other', lists)).map(({ name, next }) => [name, next])).toEqual([['goblin', null], ['hobgoblin', null], ['wolf', null], ['bag of holding', null]]);
    // Whichever edition they were from.
    expect(strays({ ...dungeon, levels: holding([[creature('1', 'goblin'), creature('1', 'goblin warrior')]]).levels }, to('other')).map(({ name }) => name)).toEqual(['goblin', 'goblin warrior']);
  });

  it('puts one encounter from the lists in place of all that go', () => {
    const next = replace(dungeon, all(dungeon, to('other', lists)), replacing('other', lists));
    expect(creaturesIn(next)).toEqual(['3 reed men, 1 Old Marrow', '3 reed men']);
    expect(itemsIn(next)).toEqual(['A tooth: 3 shells; A silver ring: 20 gp']);
    expect(next.levels[0].pins[0]).toMatchObject({ notes: 'p. 12', more: { encounter: { hard: 'moderate' } } });
    expect(next.was).toBeNull();
    const one = replace(dungeon, new Set(['creature goblin']), replacing('other', lists));
    expect(creaturesIn(one)).toEqual(['1 hobgoblin 1/2, 3 reed men, 1 Old Marrow', '2 wolves 1/4']);
    expect(one.was).toBe('dnd-2014');
  });

  it('changes nothing when there’s nothing on the lists', () => {
    expect(replace(dungeon, all(dungeon, to('other')), replacing('other'))).toBe(dungeon);
  });
});
