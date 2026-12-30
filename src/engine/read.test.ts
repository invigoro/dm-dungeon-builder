import { describe, expect, it } from 'vitest';
import { EDGES, groundCode, newDungeon, NONE, type Dungeon } from './dungeon';
import { addPin, drawBlock, setEdges, withLevel, writeDetails, writePin, writeRoom } from './edit';
import { BLANK, PIN_KINDS } from './pins';
import { packRuns, readDungeon, unpackRuns, writeDungeon } from './read';
import { gridOf } from './topology/grid';
import { GRID_KINDS, type GridKind } from './topology/topology';

/** A dungeon with two rooms and a door between them. */
function example(kind: GridKind): Dungeon {
  const dungeon = newDungeon({ title: 'The drowned mill', kind, width: 14, height: 11 });
  return withLevel(dungeon, dungeon.levels[0].id, (level) => {
    const grid = gridOf(level);
    const room = { ground: 'floor', walls: true, room: true } as const;
    let next = drawBlock(level, grid.block(grid.cell(3, 5), grid.cell(4, 5)), room);
    next = drawBlock(next, grid.block(grid.cell(6, 5), grid.cell(7, 5)), { ...room, ground: 'planks' });
    const wall = next.edges.findIndex((edge) => edge !== NONE);
    return writeRoom(wall < 0 ? next : setEdges(next, [wall], 'secret-door'), 1, { name: 'Wheel room', readAloud: 'Water drips.', notes: 'DC 15 to find.' });
  });
}

/** As it would be after being saved to a file and read again. */
const saved = (dungeon: Dungeon) => JSON.parse(JSON.stringify(writeDungeon(dungeon)));

describe('runs', () => {
  it('pack and unpack', () => {
    expect(packRuns([340, 2, 2, 2, 0, 0])).toBe('340 2*3 0*2');
    expect(unpackRuns('340 2*3 0*2', 6, 341)).toEqual([340, 2, 2, 2, 0, 0]);
    expect(unpackRuns(packRuns(new Uint8Array(10_000)), 10_000, 1)).toHaveLength(10_000);
  });

  it('give null for the wrong count, a value too high, or anything else', () => {
    for (const text of ['0*5', '0*7', '9*6', '0*0 0*6', '0*999999', '-1*6', '0 0  0 0 0 0', '', 'x', null, 6]) expect(unpackRuns(text, 6, 9)).toBeNull();
  });
});

describe.each(GRID_KINDS)('a saved dungeon of %s cells', (kind) => {
  it('comes back as it was', () => {
    const dungeon = example(kind);
    expect(readDungeon(saved(dungeon))).toEqual(dungeon);
  });

  it('is small, even at the largest size', () => {
    expect(JSON.stringify(writeDungeon(newDungeon({ kind, width: 100 }))).length).toBeLessThan(1000);
  });

  it('is turned away when its map doesn’t add up', () => {
    const changes: ((data: any) => void)[] = [
      (data) => (data.v = 2),
      (data) => (data.id = '../x'),
      (data) => (data.levels = []),
      (data) => (data.levels = 'none'),
      (data) => data.levels.push(data.levels[0]),
      (data) => (data.levels[0].kind = 'triangle'),
      (data) => (data.levels[0].width = 15),
      (data) => (data.levels[0].width = 1e9),
      (data) => (data.levels[0].height = '11'),
      (data) => (data.levels[0].ground = '0*3'),
      (data) => (data.levels[0].grounds = []),
      (data) => (data.levels[0].edges = null),
      (data) => delete data.levels[0].roomAt,
    ];
    for (const change of changes) {
      const data = saved(example(kind));
      change(data);
      expect(readDungeon(data)).toBeNull();
    }
    for (const data of [null, 7, 'dungeon', [], {}]) expect(readDungeon(data)).toBeNull();
  });

  it('puts right what can be, without touching the rest', () => {
    const data = saved(example(kind));
    data.rules = 'dnd-1974';
    data.title = 7;
    data.levels[0].scale = { length: -5 };
    data.levels[0].rooms.push({ id: 1, name: 'Twice' }, { id: 'x' }, null, { id: 9, name: 'n'.repeat(500), extra: true });
    const dungeon = readDungeon(data)!;
    expect(dungeon.rules).toBe('dnd-2014');
    expect(dungeon.title).toBe('');
    expect(dungeon.levels[0].scale).toEqual({ length: 5, unit: 'ft' });
    expect(dungeon.levels[0].rooms.map((room) => [room.id, room.name.length])).toEqual([[1, 10], [2, 0], [9, 100]]);
    expect(dungeon.levels[0].rooms[2]).toEqual({ id: 9, name: 'n'.repeat(100), readAloud: '', notes: '' });
  });

  it('clears rooms and doors from solid ground, and rooms that aren’t listed', () => {
    const data = saved(example(kind));
    const level = data.levels[0];
    const { cells, edges } = gridOf(level);
    level.ground = `0*${cells}`;
    level.edges = `2*${edges}`;
    level.roomAt = `1*${cells}`;
    const bare = readDungeon(data)!.levels[0];
    expect(bare.edges.every((edge) => edge === NONE)).toBe(true);
    expect(bare.roomAt.every((room) => room === 0)).toBe(true);
    level.ground = `1*${cells}`;
    level.roomAt = `7*${cells}`;
    const open = readDungeon(data)!.levels[0];
    expect(open.roomAt.every((room) => room === 0)).toBe(true);
    expect(open.edges.filter((edge) => edge !== NONE).length).toBeGreaterThan(0);
  });

  it('reads grounds and edges by name, whatever order they were saved in', () => {
    const data = saved(example(kind));
    const level = data.levels[0];
    const { cells, edges } = gridOf(level);
    level.grounds = ['lava', 'solid', 'quicksand'];
    level.ground = `0*2 2 1*${cells - 3}`;
    level.onEdges = ['none', 'archway', 'force-field'];
    level.edges = `1 0*${edges / cells - 1} 2 0*${edges - edges / cells - 1}`;
    const read = readDungeon(data)!.levels[0];
    // Ground it doesn't know is floor, and something on an edge it doesn't know is a wall.
    expect([...read.ground.slice(0, 4)]).toEqual([groundCode('lava'), groundCode('lava'), groundCode('floor'), groundCode('solid')]);
    expect([read.edges[0], read.edges[edges / cells]].map((edge) => EDGES[edge])).toEqual(['archway', 'wall']);
  });

  it('keeps what’s locked, the way in, and what a level was generated as', () => {
    const { kind: _, ...rest } = example(kind).levels[0];
    const level = { ...rest, kind, locked: rest.ground.map((__, cell) => cell % 2), wayIn: rest.ground.findIndex((ground) => ground !== 0), recipe: { preset: 'cave', settings: { crowded: 70 } } };
    const dungeon = { ...example(kind), levels: [level] };
    expect(readDungeon(JSON.parse(JSON.stringify(writeDungeon(dungeon))))).toEqual(dungeon);

    const data = saved(dungeon);
    Object.assign(data.levels[0], { wayIn: 1e6, recipe: { preset: '../up', settings: {} } });
    expect(readDungeon(data)!.levels[0]).toMatchObject({ wayIn: -1, recipe: null });
    Object.assign(data.levels[0], { wayIn: level.ground.indexOf(0), recipe: { preset: 'cave', settings: { crowded: 900, colour: 'red' } } });
    expect(readDungeon(data)!.levels[0]).toMatchObject({ wayIn: -1, recipe: { preset: 'cave', settings: { crowded: 100 } } });
    Object.assign(data.levels[0], { locked: '3*4' });
    expect(readDungeon(data)).toBeNull();
  });

  it('keeps pins, with everything in them', () => {
    const dungeon = withLevel(example(kind), example(kind).levels[0].id, (level) => level);
    let [level] = dungeon.levels;
    PIN_KINDS.forEach((each, cell) => (level = addPin(level, cell, each)));
    level = writePin(level, 1, { title: 'Wolves', icon: 'fa:paw', readAloud: 'Growling.', notes: 'They flee at half.' });
    level = writeDetails(level, 1, 'encounter', { creatures: [{ count: '2d4', name: 'wolves', danger: '' }], hard: 'low', doing: 'Asleep.' });
    level = writeDetails(level, 4, 'puzzle', { puzzle: 'maze', maker: 'https://daedalus.invigoro.me/#m=abc', player: 'https://is.gd/abc' });
    level = { ...level, pins: level.pins.map((pin) => (pin.id === 6 ? { ...pin, opens: [4, 9] } : pin)) };
    const pinned = { ...dungeon, levels: [level] };
    expect(readDungeon(saved(pinned))).toEqual(pinned);
    const older = saved(pinned);
    delete older.levels[0].pins;
    expect(readDungeon(older)!.levels[0].pins).toEqual([]);
  });

  it('never trusts a pin', () => {
    const data = saved(example(kind));
    const { cells, edges } = gridOf(data.levels[0]);
    const more = {
      puzzle: { puzzle: 7, maker: 'javascript:alert(1)', player: 'https://daedalus.invigoro.me/" onclick="x' },
      loot: { items: [{ name: 'Cup', worth: 5, extra: true, locked: 'yes' }, null, 'x'], kept: 'k'.repeat(9000), from: '../x' },
      encounter: { creatures: 'wolves', hard: 'impossible', doing: null },
      sword: { sharp: true },
      trap: 7,
    };
    data.levels[0].pins = [
      { id: 1, kind: 'dragon', cell: 3, icon: '../../x', title: 't'.repeat(500), notes: 'Kept.', more, opens: [0, 0, -1, edges, 'x', 5] },
      { id: 1, kind: 'trap', cell: 4 },
      { id: 2, kind: 'trap', cell: 3 },
      { id: 3, kind: 'trap', cell: cells },
      { id: 0, kind: 'trap', cell: 5 },
      { id: 4, kind: 'trap', cell: 6 },
      null,
    ];
    const { pins } = readDungeon(data)!.levels[0];
    expect(pins.map((pin) => [pin.id, pin.kind, pin.cell])).toEqual([[1, 'note', 3], [4, 'trap', 6]]);
    expect(pins[0]).toMatchObject({ icon: '', notes: 'Kept.', opens: [0, 5] });
    expect(pins[0].title).toHaveLength(100);
    expect(pins[0].more).toEqual({
      encounter: { creatures: [], hard: '', doing: '' },
      trap: BLANK.trap,
      puzzle: { puzzle: '', maker: '', player: '' },
      loot: { items: [{ name: 'Cup', worth: '', locked: false }], kept: 'k'.repeat(2000), from: '' },
    });
    data.levels[0].pins = 'none';
    expect(readDungeon(data)!.levels[0].pins).toEqual([]);
  });

  it('keeps who it’s for, what a level was filled as, and which pins were made up', () => {
    const dungeon = { ...example(kind), party: { size: 6, level: 11 } };
    let level = addPin(addPin(addPin(dungeon.levels[0], 1, 'trap'), 2, 'loot'), 3, 'note');
    level = writeDetails(level, 2, 'loot', { items: [{ name: 'Cup', worth: '5 gp', locked: true }], from: 'my-table' });
    level = { ...level, stock: { preset: 'castle', settings: { danger: 80 } }, pins: level.pins.map((pin) => (pin.id === 3 ? pin : { ...pin, made: true as const, ...(pin.id === 2 && { locked: true as const }) })) };
    const filled = { ...dungeon, levels: [level] };
    expect(readDungeon(saved(filled))).toEqual(filled);

    const data = saved(filled);
    data.party = { size: 400, level: '3' };
    data.levels[0].stock = { preset: 'castle', settings: { danger: 900, traps: 'many', luck: 3 } };
    data.levels[0].pins = [{ id: 1, kind: 'trap', cell: 1, made: 'yes', locked: true }, { id: 2, kind: 'loot', cell: 2, made: true, locked: 1 }];
    const read = readDungeon(data)!;
    expect(read.party).toEqual({ size: 4, level: 1 });
    expect(read.levels[0].stock).toEqual({ preset: 'castle', settings: { danger: 100 } });
    expect(read.levels[0].pins.map(({ made, locked }) => [made, locked])).toEqual([[undefined, undefined], [true, undefined]]);
  });

  it('opens one from before there was anything to fill a level with', () => {
    const data = saved(example(kind));
    delete data.party;
    delete data.levels[0].stock;
    data.levels[0].pins = [
      { id: 1, kind: 'encounter', cell: 3, more: { encounter: { creatures: [{ count: '3', name: 'wolves' }], hard: 'low', doing: '' } } },
      { id: 2, kind: 'loot', cell: 4, more: { loot: { items: [{ name: 'Cup', worth: '5 gp' }], kept: '' } } },
    ];
    const read = readDungeon(data)!;
    expect([read.party, read.levels[0].stock]).toEqual([{ size: 4, level: 1 }, null]);
    expect(read.levels[0].pins.map(({ more }) => more)).toEqual([
      { encounter: { creatures: [{ count: '3', name: 'wolves', danger: '' }], hard: 'low', doing: '' } },
      { loot: { items: [{ name: 'Cup', worth: '5 gp', locked: false }], kept: '', from: '' } },
    ]);
  });

  it('locks everything drawn in a level saved before there was anything to generate', () => {
    const data = saved(example(kind));
    for (const field of ['locked', 'wayIn', 'recipe']) delete (data.levels[0] as Record<string, unknown>)[field];
    const [level] = readDungeon(data)!.levels;
    expect([...level.locked]).toEqual([...level.ground].map((ground) => Number(ground !== 0)));
    expect(level).toMatchObject({ wayIn: -1, recipe: null });
  });
});
