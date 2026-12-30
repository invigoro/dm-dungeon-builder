import { describe, expect, it } from 'vitest';
import { checkDungeon } from './check';
import { levelName, newDungeon, newLevel, SOLID, type Dungeon, type Level } from './dungeon';
import { addPin, addRoom, lock, movePin, paint, setEdges, setWayIn, toggleOpens, withLevel, writeDetails, writePin } from './edit';
import { explore } from './explore';
import { find } from './find';
import { wrongWith } from './generate/check';
import { generate, rerollOnly, rerollRoom } from './generate/generate';
import { addLevel, moveLevel, removeLevel, type Adding } from './levels';
import { isWalkable } from './paths';
import { detailsOf, joinOf, pinAt, pinOf, pinTitle, WAYS } from './pins';
import { readDungeon, writeDungeon } from './read';
import { gridOf } from './topology/grid';
import { GRID_KINDS, type GridKind } from './topology/topology';
import { join, leadsFrom, leadTo, looseWays, remake, takePin, unjoin, waysTo } from './ways';
import { mulberry32, randomInt } from '../kit/rng';
import { PRESETS } from '../presets';
import { castle } from '../presets/castle';
import { cave } from '../presets/cave';
import { dungeon as cellars } from '../presets/dungeon';

/** A passage of 9 cells with a room at each end, entered at the first of them. */
function passage(kind: GridKind, name: string): Level {
  const level = newLevel(kind, 12, 5, name);
  const grid = gridOf(level);
  const row = Array.from({ length: 9 }, (_, i) => grid.cell(i, 2));
  return setWayIn(addRoom(addRoom(paint(level, row, 'floor'), row.slice(0, 2)), row.slice(-2)), row[0]);
}
const at = (level: Level, column: number) => gridOf(level).cell(column, 2);
const middleEdge = (level: Level, column: number) => gridOf(level).edge(at(level, column), 0);
const says = (dungeon: Dungeon) => checkDungeon(dungeon).map((finding) => finding.says);
const titles = (dungeon: Dungeon, i: number) => dungeon.levels[i].pins.map((pin) => pinTitle(pin, leadsFrom(dungeon, dungeon.levels[i])));

/** Two of those, one above the other, joined by stairs at the far end of the first and the near end of the second. */
function twoLevels(kind: GridKind): Dungeon {
  const [upper, lower] = [passage(kind, 'Mill'), passage(kind, '')];
  const dungeon = { ...newDungeon(), levels: [addPin(upper, at(upper, 8), 'way'), addPin(lower, at(lower, 0), 'way')] };
  return join(dungeon, { level: upper.id, pin: 1 }, { level: lower.id, pin: 1 });
}

describe.each(GRID_KINDS)('ways between levels of %ss', (kind) => {
  const dungeon = twoLevels(kind);
  const [upper, lower] = dungeon.levels;
  const stairs = { level: upper.id, pin: 1 };

  it('lead both ways, and say so', () => {
    expect(levelName(dungeon, upper.id)).toBe('Mill');
    expect(levelName(dungeon, lower.id)).toBe('Level 2');
    expect(leadsFrom(dungeon, upper)).toEqual(new Map([[1, { level: lower.id, pin: 1, turn: 'down', says: 'down to Level 2' }]]));
    expect([titles(dungeon, 0), titles(dungeon, 1)]).toEqual([['Stairs down to Level 2'], ['Stairs up to Mill']]);
    const portal = remake(dungeon, stairs, 'portal');
    expect([titles(portal, 0), titles(portal, 1)]).toEqual([['Portal to Level 2'], ['Portal to Mill']]);
    expect(find(lower, { text: 'mill', kinds: [] }, leadsFrom(dungeon, lower))?.pins).toEqual(new Set([1]));
    // Turned the other way up, they lead the other way.
    const turned = moveLevel(dungeon, lower.id, -1);
    expect([titles(turned, 0), titles(turned, 1)]).toEqual([['Stairs down to Mill'], ['Stairs up to Level 1']]);
    expect(moveLevel(dungeon, lower.id, 1)).toBe(dungeon);
  });

  it('carry on what can be reached from one level to the next', () => {
    const explored = explore(dungeon);
    expect(explored.get(upper.id)!.from).toEqual([at(upper, 0)]);
    expect(explored.get(lower.id)!.from).toEqual([at(lower, 0)]);
    expect(says(dungeon)).toEqual([]);
    const walled = withLevel(dungeon, upper.id, (level) => setEdges(level, [middleEdge(level, 4)], 'wall'));
    expect(explore(walled).get(lower.id)!.from).toEqual([]);
    expect(says(walled)).toEqual(['2. Unnamed room can’t be reached.', 'Nothing on this level can be reached, as none of the stairs to it can be.']);
    // A mouth of its own to the lower level, and the far side of the upper can be got to from below.
    const mouth = withLevel(walled, lower.id, (level) => setWayIn(level, at(level, 4)));
    expect(explore(mouth).get(upper.id)!.from).toEqual([at(upper, 0), at(upper, 8)]);
    expect(says(mouth)).toEqual([]);
  });

  it('say when there’s nowhere to start from', () => {
    const shut = { ...dungeon, levels: dungeon.levels.map((level) => setWayIn(level, -1)) };
    expect(says(shut)).toEqual([expect.stringMatching(/^This level has no way in/), expect.stringMatching(/^This level has no way in/)]);
    // Stairs that only lead round to each other have to be started on somewhere.
    const round = withLevel(dungeon, upper.id, (level) => setWayIn(level, at(level, 8)));
    expect(says(round)).toEqual([]);
  });

  it('are made two at once, in the same place or as near as there is to stand', () => {
    const loose = unjoin(dungeon, stairs);
    expect([titles(loose, 0), titles(loose, 1)]).toEqual([['Unnamed stairs'], ['Unnamed stairs']]);
    expect(looseWays(loose, lower).map((pin) => pin.id)).toEqual([1]);
    expect(looseWays(dungeon, lower)).toEqual([]);
    const led = leadTo(loose, stairs, lower.id);
    expect(titles(led, 1)).toEqual(['Unnamed stairs', 'Stairs up to Mill']);
    expect(led.levels[1].pins[1].cell).toBe(at(lower, 8));
    // With something there already, it's beside it.
    const again = leadTo(unjoin(led, stairs), stairs, lower.id);
    expect(again.levels[1].pins[2].cell).toBe(at(lower, 7));
    // Nothing's dug out there yet, so that is.
    const empty = newLevel(kind, 20, 20);
    const dug = leadTo({ ...loose, levels: [...loose.levels, empty] }, stairs, empty.id).levels[2];
    expect([...dug.ground.keys()].filter((cell) => dug.ground[cell] !== SOLID)).toEqual([dug.wayIn]);
    expect(gridOf(dug).place(dug.wayIn)).toEqual([8, 2]);
    expect(dug.pins[0].cell).toBe(dug.wayIn);
  });

  it('take the way in along, when they’re how the level’s entered', () => {
    const moved = movePin(lower, 1, at(lower, 3));
    expect([moved.pins[0].cell, moved.wayIn]).toEqual([at(lower, 3), at(lower, 3)]);
    expect(movePin(upper, 1, at(upper, 3)).wayIn).toBe(upper.wayIn);
    // There's no way in through solid rock, nor by stairs that lead nowhere.
    expect(movePin(lower, 1, 0).wayIn).toBe(lower.wayIn);
    expect(movePin(unjoin(dungeon, stairs).levels[1], 1, at(lower, 3)).wayIn).toBe(lower.wayIn);
  });

  it('are taken away two at once, and one that’s lost its other end says so', () => {
    const without = takePin(dungeon, stairs);
    expect(without.levels.map((level) => level.pins)).toEqual([[], []]);
    // The lower level was entered by them.
    expect(without.levels.map((level) => level.wayIn)).toEqual([at(upper, 0), -1]);
    const half = withLevel(dungeon, lower.id, (level) => writePin(level, 1, { kind: 'note', title: 'Bricked up' }));
    expect(says(half)).toEqual([
      'No stairs join this level to the others.',
      '“Unnamed stairs” leads nowhere, as its other end has gone.',
      'No stairs join this level to the others.',
    ]);
    // It's only a note while it's a note.
    expect(titles(withLevel(half, lower.id, (level) => writePin(level, 1, { kind: 'way', title: '' })), 0)).toEqual(['Stairs down to Level 2']);
    const copied = withLevel(dungeon, upper.id, (level) => addPin(level, at(level, 4), pinOf(level, 1)!));
    expect(titles(copied, 0)).toEqual(['Stairs down to Level 2', 'Unnamed stairs']);
  });

  it('go with a level, or are left leading nowhere', () => {
    expect(waysTo(dungeon, lower.id).map(({ level, pin }) => [level.id, pin.id])).toEqual([[upper.id, 1]]);
    expect(removeLevel(dungeon, lower.id, true).levels).toMatchObject([{ id: upper.id, pins: [] }]);
    expect(says(removeLevel(dungeon, lower.id, false))).toEqual(['“Unnamed stairs” leads nowhere, as its other end has gone.']);
    expect(removeLevel(removeLevel(dungeon, lower.id, true), upper.id, true).levels).toHaveLength(1);
  });

  it('are kept when the dungeon’s saved, two ends to each', () => {
    const saved = JSON.parse(JSON.stringify(writeDungeon(dungeon)));
    expect(readDungeon(saved)).toEqual(dungeon);
    const id = joinOf(upper.pins[0]);
    const crowd = { ...dungeon, levels: dungeon.levels.map((level) => ({ ...level, pins: [...level.pins, { ...level.pins[0], id: 2, cell: 3 }] })) };
    const read = readDungeon(JSON.parse(JSON.stringify(writeDungeon(crowd))))!;
    expect(read.levels.map((level) => level.pins.map(joinOf))).toEqual([[id, id], ['', '']]);
    // From before stairs could lead anywhere but in words, and from who knows where.
    saved.levels[0].pins[0].more.way = { leadsTo: 'the cellars' };
    saved.levels[1].pins[0].more.way = { how: 'escalator', leadsTo: 7, join: 'no good!' };
    const old = readDungeon(saved)!;
    expect(old.levels.map((level) => level.pins[0].more.way)).toEqual([
      { how: 'stairs', leadsTo: 'the cellars', join: '' },
      { how: 'stairs', leadsTo: '', join: '' },
    ]);
  });

  it('can be the only way to a key', () => {
    // The upper level's shut off half way along by a door, whose key's down the stairs beyond it.
    let locked = withLevel(dungeon, upper.id, (level) => setEdges(level, [middleEdge(level, 4)], 'locked-door'));
    locked = withLevel(locked, upper.id, (level) => toggleOpens(writePin(addPin(level, at(level, 6), 'loot'), 2, { title: 'Iron key' }), 2, middleEdge(level, 4)));
    expect(says(locked)).toEqual(['“Iron key” is behind the door it opens.']);
    // Another way round, down one flight and up the other, puts it right.
    const round = withLevel(locked, upper.id, (level) => addPin(level, at(level, 2), 'way'));
    expect(says(leadTo(round, { level: upper.id, pin: 3 }, lower.id))).toEqual([]);
  });
});

const SEEDS = Array.from({ length: 12 }, (_, seed) => seed);
const adding = (dungeon: Dungeon, change: Partial<Adding>): Adding => {
  const from = dungeon.levels.at(-1)!;
  return { beside: from.id, where: 'below', level: newLevel(from.kind, from.width, from.height), making: { preset: cave }, way: 'stairs', pin: 0, seed: 1, ...change };
};
const generated = (kind: GridKind, preset = castle, seed = 1): Dungeon => ({ ...newDungeon(), levels: [generate(newLevel(kind, 30, 30, preset.name), { preset, seed })] });

describe.each(GRID_KINDS)('adding a level of %ss', (kind) => {
  it.each(PRESETS.map((preset) => ({ id: preset.id, preset })))('makes a sound $id, entered by the stairs, that a castle leads down to', ({ preset }) => {
    let inPlace = 0;
    for (const seed of SEEDS) {
      const before = generated(kind, castle, seed);
      const after = addLevel(before, adding(before, { making: { preset }, seed }));
      const [upper, lower] = after.levels;
      expect(wrongWith(lower)).toEqual([]);
      expect(says(after), `seed ${seed}`).toEqual([]);
      expect(lower.pins).toMatchObject([{ kind: 'way', cell: lower.wayIn }]);
      expect(lower.roomAt[lower.wayIn]).toBe(lower.rooms[0].id);
      if (preset.wayIn === 'edge') for (const { name, place } of preset.purposes) if (place === 'first') expect(lower.rooms.map((room) => room.name)).not.toContain(name);
      expect({ ...upper, pins: [] }).toEqual(before.levels[0]);
      expect(lower.locked.every((locked) => locked === 0)).toBe(true);
      expect(isWalkable(upper.ground[upper.pins[0].cell])).toBe(true);
      expect(upper.pins[0].cell).not.toBe(upper.wayIn);
      inPlace += Number(upper.pins[0].cell === lower.pins[0].cell);
    }
    // Two levels nearly always have somewhere that's a room on both.
    expect(inPlace).toBeGreaterThanOrEqual(SEEDS.length - 2);
  });

  it('joins levels of any size, and either grid', () => {
    const random = mulberry32(5);
    const size = () => 5 + randomInt(random, 36);
    for (let seed = 0; seed < 60; seed++) {
      const [above, below] = [0, 1].map(() => PRESETS[randomInt(random, PRESETS.length)]);
      const before: Dungeon = { ...newDungeon(), levels: [generate(newLevel(kind, size(), size()), { preset: above, seed })] };
      const other = GRID_KINDS[randomInt(random, 2)];
      const after = addLevel(before, adding(before, { level: newLevel(other, size(), size()), making: { preset: below }, seed }));
      const [upper, lower] = after.levels;
      const context = `seed ${seed}, ${above.id} over ${below.id}`;
      expect(wrongWith(lower), context).toEqual([]);
      // The smallest can be all one cell, with nowhere for stairs but the way in.
      if (upper.pins.length > 0) expect(says(after), context).toEqual([]);
      else expect(upper.ground.filter(isWalkable).length, context).toBe(1);
    }
  });

  it('goes above or below, by any kind of way, or by none', () => {
    const before = generated(kind);
    for (const way of WAYS) expect(detailsOf(addLevel(before, adding(before, { way })).levels[1].pins[0], 'way').how).toBe(way);
    const above = addLevel(before, adding(before, { where: 'above', making: { preset: castle }, level: newLevel(kind, 24, 40, 'Tower') }));
    expect(above.levels.map((level) => level.name)).toEqual(['Tower', 'Castle']);
    expect([titles(above, 0), titles(above, 1)]).toEqual([['Stairs down to Castle'], ['Stairs up to Tower']]);
    // It's still the castle that's entered from outside, though it's second now.
    expect(explore(above).get(above.levels[1].id)!.from).toEqual([before.levels[0].wayIn]);
    const apart = addLevel(before, adding(before, { way: null }));
    expect(apart.levels.map((level) => level.pins)).toEqual([[], []]);
    expect(says(apart)).toEqual(Array(2).fill('No stairs join this level to the others.'));
  });

  it('comes from stairs that are waiting for one, or is left to be drawn from there', () => {
    const before = generated(kind);
    const [level] = before.levels;
    const cell = level.roomAt.lastIndexOf(level.rooms[2].id);
    const waiting = withLevel(before, level.id, (level) => writeDetails(addPin(level, cell, 'way'), 1, 'way', { leadsTo: 'the cellars' }));
    const empty = addLevel(waiting, adding(waiting, { pin: 1, making: null, way: 'trapdoor' }));
    expect(empty.levels[0].pins).toHaveLength(1);
    expect(detailsOf(empty.levels[0].pins[0], 'way')).toMatchObject({ how: 'trapdoor', leadsTo: 'the cellars' });
    const [, lower] = empty.levels;
    expect(lower.ground.filter((ground) => ground !== SOLID)).toHaveLength(1);
    expect([lower.wayIn, lower.pins[0].cell]).toEqual([cell, cell]);
    // Generating it then keeps the stairs, and comes in by them.
    for (const seed of SEEDS) {
      const made = generate(lower, { preset: cellars, seed });
      expect(wrongWith(made)).toEqual([]);
      expect(made.pins).toMatchObject([{ id: 1, cell: made.wayIn }]);
    }
  });

  it('starts from a level with nothing in it, unjoined, as there’s nowhere to put stairs', () => {
    const before = newDungeon({ kind });
    expect(addLevel(before, adding(before, {})).levels.map((level) => level.pins)).toEqual([[], []]);
  });
});

describe.each(GRID_KINDS)('rerolling a level of %ss with stairs on it', (kind) => {
  const start = generated(kind);
  const dungeon = addLevel(addLevel(start, adding(start, { making: { preset: cellars } })), adding(start, { beside: start.levels[0].id, way: 'ladder', seed: 5 }));
  const [upper] = dungeon.levels;

  it('never loses them, however it’s rerolled, and moves them somewhere they can be got to', () => {
    expect(upper.pins).toHaveLength(2);
    const making = { preset: castle, seed: 0 };
    for (const seed of SEEDS) {
      const rooms = upper.pins.map((pin) => upper.roomAt[pin.cell]);
      const grid = gridOf(upper);
      for (const again of [
        generate(upper, { ...making, seed }),
        generate(upper, { ...making, preset: cave, seed }),
        generate(upper, { ...making, seed }, grid.block(grid.cell(4, 4), grid.cell(20, 16))),
        rerollRoom(upper, { ...making, seed }, rooms[0]),
        rerollOnly(upper, { ...making, settings: { rough: 100 }, seed }, 'doors'),
      ]) {
        const next = withLevel(dungeon, upper.id, () => again);
        expect(again.pins.map((pin) => pin.id)).toEqual([1, 2]);
        expect(new Set(again.pins.map((pin) => pin.cell)).size).toBe(2);
        expect(says(next), `seed ${seed}`).toEqual([]);
        for (const pin of again.pins) expect(isWalkable(again.ground[pin.cell])).toBe(true);
      }
    }
  });

  it('comes in by the same stairs, unless they’re locked, and then they don’t move', () => {
    const lower = dungeon.levels[2];
    expect(lower.pins[0].cell).toBe(lower.wayIn);
    for (const seed of SEEDS) {
      const again = generate(lower, { preset: cave, seed });
      expect(again.pins[0].cell).toBe(again.wayIn);
      expect(rerollOnly(again, { preset: cave, seed }, 'names').rooms.map((room) => room.name)).not.toContain('Cave mouth');
      const kept = generate(lock(lower, [lower.wayIn], true), { preset: cave, seed });
      expect([kept.wayIn, kept.pins[0].cell]).toEqual([lower.wayIn, lower.wayIn]);
      expect(wrongWith(kept)).toEqual([]);
    }
  });
});

describe('a dungeon with a great many levels', () => {
  it('is explored to the bottom', () => {
    let dungeon = generated('square', cellars);
    for (let seed = 0; seed < 40; seed++) dungeon = addLevel(dungeon, adding(dungeon, { making: { preset: PRESETS[seed % PRESETS.length] }, seed }));
    expect(dungeon.levels).toHaveLength(30);
    expect(says(dungeon)).toEqual([]);
    const cut = withLevel(dungeon, dungeon.levels[3].id, (level) => ({ ...level, pins: level.pins.filter((pin) => pinAt(level, level.wayIn) !== pin) }));
    expect(says(cut)).toHaveLength(1);
  });
});
