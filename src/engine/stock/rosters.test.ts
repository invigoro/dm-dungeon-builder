import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../kit/rng';
import { PRESETS } from '../../presets';
import { rules } from '../../rules/dnd-2014';
import { longest } from '../pins';
import { measure } from './encounters';
import { asUsed, MOST_LINES, placesIn, suits } from './lists';
import { BLANK_CREATURE, chanceOf, hardnessIn, ownEncounter, readCreatures, readRoster, tryRoster, type Roster, type RosterRow, type Wanting } from './rosters';

const PARTY = { size: 4, level: 3 };
const row = (name: string, more: Partial<RosterRow> = {}): RosterRow => ({ ...BLANK_CREATURE, name, ...more });
const roster = (...rows: RosterRow[]): Roster => ({ id: 'mine', name: 'Mine', mixed: true, places: [], rows });
const wanting = (more: Partial<Wanting> = {}): Wanting => ({ hard: 'moderate', place: 'cave', kinds: PRESETS, used: new Map(), ...more });
/** What comes up over many tries, by its names. */
function met(from: Roster, more: Partial<Wanting> = {}, times = 600) {
  const counts = new Map<string, number>();
  for (let seed = 0; seed < times; seed++) {
    const names = ownEncounter([from], wanting(more), PARTY, rules, mulberry32(seed))?.creatures.map(({ name }) => name).join() ?? 'nobody';
    counts.set(names, (counts.get(names) ?? 0) + 1);
  }
  return counts;
}
const parts = (rows: readonly RosterRow[]) => rows.map(({ weight, count, name, danger, note }) => [weight, count, name, danger, note].join('|'));

describe('a list of creatures that’s pasted', () => {
  it('needs only a name on each line', () => {
    expect(parts(readCreatures('Marsh wolf\n• The Marrow Gang\n\n  three wolves and their huntsman  '))).toEqual(['||Marsh wolf||', '||The Marrow Gang||', '||three wolves and their huntsman||']);
  });

  it('is read for how many, how dangerous and where they’re from, however that’s said', () => {
    const lines = ['2d4 goblins (CR 1/4)', 'Ogre, CR 2', 'Marsh wolf; low; p. 43', '2-4 wolves', '3 x Bandit, hard', 'Old Marrow (the ferryman)', 'Wight (CR 3, p. 300)', 'Hag, green, p. 12', '3 wolves and 1 huntsman (CR 1/2)', 'Eel\t2\tstings', '1d4+1\tBog imp\thigh\tp. 9'];
    expect(parts(readCreatures(lines.join('\n')))).toEqual([
      '|2d4|goblins|CR 1/4|', '||Ogre|CR 2|', '||Marsh wolf|low|p. 43', '|2-4|wolves||', '|3|Bandit|hard|', '||Old Marrow (the ferryman)||', '||Wight|CR 3|p. 300', '||Hag, green||p. 12',
      '||3 wolves and 1 huntsman (CR 1/2)||', '||Eel|2|stings', '|1d4+1|Bog imp|high|p. 9',
    ]); // prettier-ignore
  });

  it('knows a kind of place when it’s told what there are', () => {
    const [hound, eel] = readCreatures('Clockwork hound; high; castles, dungeon; p. 3\nEel; low; the sea', PRESETS);
    expect([hound.danger, hound.where, hound.note, eel.where, eel.note]).toEqual(['high', 'castles, dungeon', 'p. 3', '', 'the sea']);
  });

  it('can be a table for a d100, if its numbers follow on', () => {
    expect(parts(readCreatures('01-40 2 wolves\n41–99. Ogre\n00 A dragon'))).toEqual(['40|2|wolves||', '59||Ogre||', '||A dragon||']);
    expect(parts(readCreatures('1. Wolf\n2. Bear'))).toEqual(['||Wolf||', '||Bear||']);
    expect(parts(readCreatures('2-4 wolves\n1-2 bears'))).toEqual(['|2-4|wolves||', '|1-2|bears||']);
  });

  it('can be a spreadsheet’s, with headings', () => {
    const csv = 'Monster,CR,How many,Terrain,d100,Page\n"Wolf, dire",1,2d4,"forest, cave",01-10,p. 321\nOgre,2,,,11-20,\n';
    expect(readCreatures(csv)).toEqual([
      { weight: '10', count: '2d4', name: 'Wolf, dire', danger: '1', where: 'forest, cave', note: 'p. 321' },
      { weight: '10', count: '', name: 'Ogre', danger: '2', where: '', note: '' },
    ]);
    // Nothing's longer than there's room for, wherever it's from.
    const [long] = readCreatures(`name;note\n${'x'.repeat(500)};${'y'.repeat(5000)}`);
    expect([long.name.length, long.note.length]).toEqual([longest('name'), longest('note')]);
  });
});

describe('who’s met', () => {
  it('is as hard as it’s wanted, by what each line says', () => {
    const lines = roster(row('A cough in the dark', { danger: 'low' }), row('The Marrow Gang', { danger: 'medium' }), row('The Marrow King', { danger: 'Deadly' }));
    for (const [hard, name] of [['low', 'A cough in the dark'], ['moderate', 'The Marrow Gang'], ['high', 'The Marrow King']] as const) expect(met(lines, { hard }).get(name)! / 600, hard).toBeGreaterThan(0.75);
    const made = ownEncounter([roster(row('The Marrow King', { danger: 'boss', note: 'p. 9' }))], wanting({ hard: 'low' }), PARTY, rules, mulberry32(1))!;
    expect(made).toMatchObject({ creatures: [{ count: '', name: 'The Marrow King', danger: '' }], hard: 'high', note: 'p. 9', mind: 'anyone' });
    expect(['LOW', ' m ', 'hard', 'CR 5', ''].map(hardnessIn)).toEqual(['low', 'moderate', 'high', null, null]);
  });

  it('comes in as many as suit the party, when there’s only a rating', () => {
    for (const hard of ['low', 'moderate', 'high'] as const) {
      for (let seed = 0; seed < 30; seed++) {
        const { creatures } = ownEncounter([roster(row('Marsh wolf', { danger: 'CR 1/4' }))], wanting({ hard }), PARTY, rules, mulberry32(seed))!;
        expect(measure(creatures, PARTY, rules)?.hard, JSON.stringify(creatures)).toBe(creatures[0].count === '1' ? 'low' : hard);
        expect(creatures[0].name).toBe(creatures[0].count === '1' ? 'Marsh wolf' : 'Marsh wolves');
      }
    }
  });

  it('is what the rules know of it, unless the line says otherwise', () => {
    const one = (each: RosterRow) => ownEncounter([roster(each)], wanting(), PARTY, rules, mulberry32(3))!;
    expect(one(row('wolves', { count: '3' }))).toMatchObject({ creatures: [{ count: '3', name: 'wolves', danger: '1/4' }], mind: 'beast', count: 3 });
    expect(one(row('Wolves', { count: '3', danger: '5' })).creatures[0].danger).toBe('5');
    expect(one(row('3 wolves and 1 huntsman (CR 1/2)')).creatures).toEqual([{ count: '3', name: 'wolves', danger: '1/4' }, { count: '1', name: 'huntsman', danger: '1/2' }]);
    // Dice are rolled, so that it can be measured.
    expect(one(row('wolves', { count: '2d4' })).creatures[0].count).toMatch(/^[2-8]$/);
    // One of them is called what one's called.
    const found = Array.from({ length: 40 }, (_, seed) => ['Smugglers', 'wolves'].map((who) => ownEncounter([roster(row(who, { count: '1d2' }))], wanting(), PARTY, rules, mulberry32(seed))!.creatures[0])).flat();
    expect([...new Set(found.map(({ count, name }) => `${count} ${name}`))].sort()).toEqual(['1 Smuggler', '1 wolf', '2 Smugglers', '2 wolves']);
  });

  it('is found only where it lives', () => {
    const lines = roster(row('Bat', { where: 'Caves' }), row('Stag', { where: 'forest, castle' }), row('Rat'), row('Mermaid', { where: 'the sea' }));
    expect([...met(lines).keys()].sort()).toEqual(['Bat', 'Mermaid', 'Rat']);
    expect([...met(lines, { place: 'forest' }).keys()].sort()).toEqual(['Mermaid', 'Rat', 'Stag']);
    expect(met({ ...lines, places: ['castle'] }).get('nobody')).toBe(600);
    expect(placesIn('Caves, the sea and Labyrinth', PRESETS)).toEqual({ places: ['cave', 'labyrinth'], unknown: ['the sea'] });
    expect(['', 'any', 'cave', 'forest'].map((where) => suits({ where }, wanting()))).toEqual(['any', 'any', 'there', null]);
  });

  it('comes round again only once the rest have', () => {
    const lines = roster(...['A', 'B', 'C', 'D'].map((name) => row(name)));
    const used = new Map(['a', 'b', 'c'].map((name) => [`roster ${name}`, 2]));
    expect(met(lines, { used }).get('D')! / 600).toBeGreaterThan(0.75);
    expect(ownEncounter([roster(row('', { note: 'p. 3' }), row('Never', { weight: '0' }))], wanting(), PARTY, rules, mulberry32(1))).toBeNull();
    expect([0, 1, 4, 100].map((count) => chanceOf([roster(...Array.from({ length: count }, (_, i) => row(`${i}`)))], wanting()))).toEqual([0, 0.3, 0.45, 0.6]);
  });
});

describe('a list that’s kept', () => {
  it('is checked when it’s read', () => {
    const good = { ...roster(row('Wolf', { danger: '1/4' })), places: ['cave'] };
    expect(readRoster(JSON.parse(JSON.stringify(good)))).toEqual(good);
    expect(readRoster({ id: 'x', rows: [{ name: 5, danger: 'x'.repeat(99) }, null, 'wolf'], places: ['cave', 7, '<b>', 'cave'], mixed: 'yes' })).toEqual({ id: 'x', name: '', mixed: false, places: ['cave'], rows: [{ ...BLANK_CREATURE, danger: 'x'.repeat(longest('danger')) }] });
    expect(readRoster({ id: 'x', rows: Array(MOST_LINES + 5).fill({ name: 'Wolf' }) })?.rows).toHaveLength(MOST_LINES);
    expect([null, 'x', {}, { id: '', rows: [] }, { id: 'x' }].map(readRoster)).toEqual([null, null, null, null, null]);
  });

  it('is used in a dungeon as the dungeon says', () => {
    const [mine, other] = [roster(), { ...roster(), id: 'other', mixed: false }];
    expect(asUsed([mine, other], { mine: false, other: true }).map(({ mixed }) => mixed)).toEqual([false, true]);
    expect(asUsed([mine, other], {})[0]).toBe(mine);
  });

  it('can be tried by itself', () => {
    expect(tryRoster(roster(row('Bat', { where: 'forest' })), PARTY, rules, mulberry32(1))?.creatures[0].name).toMatch(/^Bats?$/);
    expect(tryRoster(roster(), PARTY, rules, mulberry32(1))).toBeNull();
  });
});
