import { describe, expect, it } from 'vitest';
import { edgeCode, groundCode, newLevel, type Level } from './dungeon';
import { addPin, addRoom, drawBlock, movePin, newPinId, paint, removePin, resize, setEdges, setWayIn, toggleOpens, writeDetails, writePin, writeRoom } from './edit';
import { checkDungeon } from './check';
import { find } from './find';
import { generate, rerollOnly } from './generate/generate';
import { BLANK, isBlank, MOST_PINS, PIN_KINDS, pinAt, pinOf, pinsIn, pinTitle, writtenIn } from './pins';
import { roomPlaces } from './rooms';
import { gridOf } from './topology/grid';
import { GRID_KINDS, type GridKind } from './topology/topology';
import { castle } from '../presets/castle';

/** Three rooms in a row, a door between each and the next, entered from the first. */
function threeRooms(kind: GridKind) {
  const grid = gridOf(newLevel(kind, 14, 8));
  const cells = [2, 5, 8].map((column) => [0, 1, 2].map((along) => grid.cell(column + along, 4)));
  let level = newLevel(kind, 14, 8);
  for (const each of cells) level = addRoom(paint(level, each, 'floor'), each);
  const doors = [4, 7].map((column) => grid.edge(grid.cell(column, 4), Array.from({ length: grid.sides }, (_, side) => side).find((side) => grid.across(grid.cell(column, 4), side) === grid.cell(column + 1, 4))!));
  level = setWayIn(setEdges(level, doors, 'locked-door'), cells[0][0]);
  return { grid, level, cells, doors };
}
const checkLevel = (level: Level) => checkDungeon({ levels: [level] });
const says = (level: Level) => checkLevel(level).map((finding) => finding.says);

describe.each(GRID_KINDS)('pins on %s cells', (kind) => {
  const { grid, level, cells, doors } = threeRooms(kind);
  const [first, second, third] = cells;

  it('go one to a cell, and lock it and its room', () => {
    const free = { ...level, locked: level.locked.map(() => 0) };
    const pinned = addPin(free, second[1], 'trap');
    expect(pinned.pins).toEqual([{ id: 1, kind: 'trap', cell: second[1], icon: '', title: '', readAloud: '', notes: '', more: {}, opens: [] }]);
    expect([...pinned.locked.keys()].filter((cell) => pinned.locked[cell])).toEqual(second);
    expect(addPin(pinned, second[1], 'loot')).toBe(pinned);
    expect(addPin(pinned, -1, 'loot')).toBe(pinned);
    expect(addPin(pinned, grid.cells, 'loot')).toBe(pinned);
    expect(pinAt(pinned, second[1])?.id).toBe(1);
    expect(pinsIn(addPin(pinned, 0, 'note'), 0).map((pin) => pin.kind)).toEqual(['note']);
  });

  it('are written in, moved, copied and removed', () => {
    let next = addPin(level, first[0], 'trap');
    next = writePin(next, 1, { title: 'Swinging blade' });
    next = writeDetails(next, 1, 'trap', { does: '2d10 slashing' });
    expect(writePin(next, 1, { title: 'Swinging blade' })).toBe(next);
    expect(writeDetails(next, 1, 'trap', { does: '2d10 slashing' })).toBe(next);
    expect(writePin(next, 9, { title: 'Nothing' })).toBe(next);
    next = addPin(toggleOpens(next, 1, doors[0]), second[0], pinOf(next, 1)!);
    expect(next.pins[1]).toMatchObject({ id: 2, cell: second[0], title: 'Swinging blade', more: { trap: { does: '2d10 slashing', noticed: '' } }, opens: [] });
    expect(movePin(next, 1, second[0])).toBe(next);
    next = movePin(next, 1, third[2]);
    expect(pinsIn(next, 3).map((pin) => pin.id)).toEqual([1]);
    expect(removePin(next, 1).pins.map((pin) => pin.id)).toEqual([2]);
    expect(newPinId(removePin(next, 1))).toBe(1);
    expect(removePin(next, 9)).toBe(next);
  });

  it('keep what they said as another kind', () => {
    let next = writeDetails(addPin(level, first[0], 'loot'), 1, 'loot', { items: [{ name: 'Silver cup', worth: '25 gp', locked: false }] });
    next = writePin(next, 1, { kind: 'feature' });
    expect(pinTitle(next.pins[0])).toBe('Unnamed feature');
    expect(isBlank(next.pins[0])).toBe(true);
    expect(pinTitle(writePin(next, 1, { kind: 'loot' }).pins[0])).toBe('Silver cup');
  });

  it('stay where they are when their floor’s filled in, and the check says so', () => {
    const next = paint(writePin(addPin(level, third[2], 'loot'), 1, { title: 'Hoard' }), [third[2]], 'solid');
    expect(next.pins).toHaveLength(1);
    expect(says(next)).toEqual(['“Hoard” is in solid rock.']);
  });

  it('go with their cells, and what they open, when the level’s resized', () => {
    const next = resize(toggleOpens(addPin(addPin(level, first[0], 'loot'), third[2], 'note'), 1, doors[0]), 9, 12);
    expect(next.pins).toHaveLength(1);
    expect(gridOf(next).place(next.pins[0].cell)).toEqual([2, 4]);
    expect(next.pins[0].opens.map((edge) => next.edges[edge])).toEqual([edgeCode('locked-door')]);
  });

  it('move a room’s number aside, unless they fill it', () => {
    expect(roomPlaces(level).get(2)?.middle).toBe(second[1]);
    const one = addPin(level, second[1], 'trap');
    expect([second[0], second[2]]).toContain(roomPlaces(one).get(2)?.middle);
    expect(roomPlaces(addPin(addPin(one, second[0], 'trap'), second[2], 'trap')).get(2)?.middle).toBe(second[1]);
  });

  it('open doors, but nothing that isn’t one', () => {
    const keyed = toggleOpens(addPin(level, first[0], 'loot'), 1, doors[0]);
    expect(keyed.pins[0].opens).toEqual([doors[0]]);
    expect(toggleOpens(keyed, 1, doors[0]).pins[0].opens).toEqual([]);
    const walled = setEdges(level, doors, 'wall');
    expect(toggleOpens(addPin(walled, first[0], 'loot'), 1, doors[0]).pins[0].opens).toEqual([]);
  });

  describe('the check', () => {
    const key = (level: Level, cell: number, door: number, title: string) => {
      const next = addPin(level, cell, 'loot');
      return toggleOpens(writePin(next, newPinId(level), { title }), newPinId(level), door);
    };

    it('finds nothing wrong with a sound level, or one that’s empty', () => {
      expect(says(level)).toEqual([]);
      expect(says(newLevel(kind, 10, 10))).toEqual([]);
      expect(says(key(key(level, first[1], doors[0], 'Iron key'), second[1], doors[1], 'Brass key'))).toEqual([]);
    });

    it('finds a key behind its own door, and two that shut each other in', () => {
      expect(says(key(level, second[1], doors[0], 'Iron key'))).toEqual(['“Iron key” is behind the door it opens.']);
      // Each is past the other's door, so neither can be had first.
      const both = key(key(level, third[1], doors[0], 'Iron key'), second[1], doors[1], 'Brass key');
      expect(says(both)).toEqual(['“Iron key” is behind the door it opens.', '“Brass key” is behind a door whose own key can’t be got to.']);
      // A spare key within reach puts both right.
      expect(says(key(both, first[1], doors[0], 'Spare key'))).toEqual([]);
    });

    it('finds rooms and pins that can’t be reached, once for each room', () => {
      const cut = writePin(addPin(setEdges(level, [doors[1]], 'wall'), third[1], 'note'), 1, { title: 'Bones' });
      expect(checkLevel(cut)).toEqual([{ level: cut.id, says: '3. Unnamed room can’t be reached.', about: { what: 'room', id: 3 } }]);
      expect(says(setWayIn(level, -1))).toEqual([expect.stringContaining('no way in')]);
    });

    it('finds what’s been left unwritten', () => {
      let next = level;
      for (const [i, each] of (['trap', 'puzzle', 'inscription', 'way'] as const).entries()) next = addPin(next, [...first, ...second][i], each);
      expect(says(next)).toEqual([
        'The trap in room 1 has nothing written about it.',
        'The puzzle in room 1 has nothing written about it.',
        'The inscription in room 1 has nothing written about it.',
        'The stairs in room 2 have nothing written about them.',
      ]);
      for (const { id } of next.pins) next = writePin(next, id, { notes: 'Later.' });
      expect(checkLevel(next).map(({ about }) => about?.id)).toEqual([2, 3, 4]);
    });

    it('finds a door that’s gone', () => {
      expect(says(setEdges(key(level, first[1], doors[0], 'Iron key'), [doors[0]], 'none'))).toEqual(['“Iron key” opens a door that isn’t there any more.']);
    });
  });

  it('are found by their words, their kind, or their room', () => {
    let next = writeRoom(level, 2, { name: 'Chapel of Saint Élodie', notes: 'A trap is planned.' });
    next = writePin(addPin(next, first[0], 'trap'), 1, { title: 'Swinging blade' });
    next = writeDetails(addPin(next, second[0], 'loot'), 2, 'loot', { items: [{ name: 'Priest’s chalice', worth: '50 gp', locked: false }] });
    next = writePin(addPin(next, 0, 'note'), 3, { title: 'Outside' });
    const found = (text: string, ...kinds: (typeof PIN_KINDS)[number][]) => {
      const { rooms, pins } = find(next, { text, kinds })!;
      return { rooms: [...rooms].sort(), pins: [...pins].sort() };
    };
    expect(find(next, { text: ' ', kinds: [] })).toBeNull();
    expect(found('elodie')).toEqual({ rooms: [2], pins: [2] });
    expect(found("priest's CHALICE")).toEqual({ rooms: [2], pins: [2] });
    expect(found('trap')).toEqual({ rooms: [1, 2], pins: [1, 2] });
    expect(found('', 'trap')).toEqual({ rooms: [1], pins: [1] });
    expect(found('trap', 'trap')).toEqual({ rooms: [1], pins: [1] });
    expect(found('3')).toEqual({ rooms: [3], pins: [] });
    expect(found('outside')).toEqual({ rooms: [], pins: [3] });
    expect(found('blade chalice')).toEqual({ rooms: [], pins: [] });
  });

  it('stay through a reroll where they’re locked, and go where they’ve been let go', () => {
    const drawn = writePin(addPin(drawBlock(newLevel(kind, 24, 24), gridOf(newLevel(kind, 24, 24)).block(200, 200 + 24 * 2 + 2), { ground: 'floor', walls: true, room: true }), 225, 'trap'), 1, { title: 'Blade' });
    const kept = generate(drawn, { preset: castle, seed: 3 });
    expect(kept.pins).toEqual(drawn.pins);
    expect(kept.ground[225]).toBe(groundCode('floor'));
    expect(rerollOnly({ ...kept, locked: kept.locked.map(() => 0) }, { preset: castle, seed: 4 }, 'doors').pins).toEqual(drawn.pins);
    expect(generate({ ...kept, locked: kept.locked.map(() => 0) }, { preset: castle, seed: 4 }).pins).toEqual([]);
  });
});

describe('what pins say', () => {
  const level = newLevel('square', 10, 10);
  const pin = (kind: (typeof PIN_KINDS)[number]) => addPin(level, 5, kind).pins[0];

  it('gives each a title from what’s in it, when it has none', () => {
    const more = <K extends keyof typeof BLANK>(kind: K, details: Partial<(typeof BLANK)[K]>) => pinTitle(writeDetails(addPin(level, 5, kind), 1, kind, details).pins[0]);
    expect(more('encounter', { creatures: [{ count: '3', name: 'wolves', danger: '' }, { count: '', name: 'their huntsman', danger: '' }, { count: ' ', name: '', danger: '' }] })).toBe('3 wolves, their huntsman');
    expect(more('inscription', { words: 'Speak,\nfriend' })).toBe('“Speak, friend”');
    expect(more('inscription', { words: 'x'.repeat(200) })).toHaveLength(60);
    expect(more('way', { leadsTo: 'the cellars' })).toBe('Stairs to the cellars');
    expect(PIN_KINDS.map((kind) => pinTitle(pin(kind)))).toEqual(expect.arrayContaining(['Unnamed encounter', 'Unnamed stairs', 'Unnamed note']));
  });

  it('counts a link as something, but not as words', () => {
    const linked = writeDetails(addPin(level, 5, 'puzzle'), 1, 'puzzle', { player: 'https://is.gd/abc' }).pins[0];
    expect(isBlank(linked)).toBe(false);
    expect(writtenIn(linked)).toEqual([]);
  });

  it('stops at the most a level can have', () => {
    const large = newLevel('square', 40, 40);
    const full = { ...large, pins: Array.from({ length: MOST_PINS }, (_, i) => ({ ...pin('note'), id: i + 1, cell: i })) };
    expect(addPin(full, MOST_PINS, 'note')).toBe(full);
  });
});
