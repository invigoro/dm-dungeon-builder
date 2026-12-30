// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newDungeon, newLevel, SOLID, type Dungeon, type Level } from '../../engine/dungeon';
import { addPin, drawBlock, setWayIn, writePin, writeRoom } from '../../engine/edit';
import { wrongWith } from '../../engine/generate/check';
import { detailsOf, joinOf } from '../../engine/pins';
import { readDungeon } from '../../engine/read';
import { gridOf } from '../../engine/topology/grid';
import type { Point } from '../../engine/topology/topology';
import { join } from '../../engine/ways';
import { entry, keep } from '../../kit/library';
import { Editor } from './Editor';
import { entryOf } from './saver';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** A level with one room, entered at its corner. */
function oneRoom(name: string, room: string, width = 14): Level {
  const level = newLevel('square', width, 10, name);
  const { block, cell } = gridOf(level);
  return setWayIn(writeRoom(drawBlock(level, block(cell(2, 3), cell(6, 6)), { ground: 'floor', walls: true, room: true }), 1, { name: room }), cell(2, 3));
}
/** A mill over its cellar, with stairs in a corner of each. */
function mill(joined = true): Dungeon {
  const [upper, lower] = [oneRoom('Mill', 'Wheelhouse'), oneRoom('', 'Grain store')];
  const { cell } = gridOf(upper);
  const dungeon = { ...newDungeon({ title: 'The drowned mill' }), levels: [addPin(upper, cell(6, 6), 'way'), setWayIn(addPin(lower, cell(6, 6), 'way'), cell(6, 6))] };
  return joined ? join(dungeon, { level: upper.id, pin: 1 }, { level: lower.id, pin: 1 }) : dungeon;
}

async function open(dungeon: Dungeon) {
  await keep(entryOf(dungeon, 1), null);
  const page = render(<Editor dungeon={dungeon} last={1} onOpen={() => {}} onReload={() => {}} />);
  const map = screen.getByRole('group', { name: 'The map' });
  return {
    map,
    tap(level: Level, column: number, row: number, to = [column, row]) {
      const { centre, cell } = gridOf(level);
      const press = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', { x, y }: Point) => fireEvent[type](map, { pointerId: 1, clientX: x, clientY: y });
      press('pointerDown', centre(cell(column, row)));
      press('pointerMove', centre(cell(to[0], to[1])));
      press('pointerUp', centre(cell(to[0], to[1])));
    },
    async saved(): Promise<readonly Level[]> {
      page.unmount();
      await vi.waitFor(async () => expect((await entry(dungeon.id))!.saved).toBeGreaterThan(1));
      return readDungeon((await entry(dungeon.id))!.data)!.levels;
    },
  };
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const write = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const key = (key: string) => fireEvent.keyDown(document.body, { key });
const levels = () => screen.queryByRole<HTMLSelectElement>('combobox', { name: 'Level' });
/** The level that's open, as the list of them has it. */
const here = () => levels()?.selectedOptions[0].textContent;
const pins = (map: HTMLElement) => within(map).queryAllByRole('button').map((pin) => pin.getAttribute('aria-label'));
const openPin = (map: HTMLElement, name: string) => fireEvent.keyDown(within(map).getByRole('button', { name }), { key: 'Enter' });

describe('a dungeon’s levels', () => {
  it('are walked by their stairs', async () => {
    const { map } = await open(mill());
    expect(here()).toBe('1. Mill');
    expect(pins(map)).toEqual(['Stairs: Stairs down to Level 2']);
    openPin(map, 'Stairs: Stairs down to Level 2');
    expect(screen.getByText('Leads down to Level 2, into 1. Grain store')).toBeInTheDocument();
    click('Go down');
    expect(here()).toBe('Level 2');
    expect(screen.getByRole('region', { name: 'Stairs pin' })).toHaveTextContent('In 1. Grain store');
    click('Go up');
    expect(here()).toBe('1. Mill');
  });

  it('are gone between from the map, and from the keyboard', async () => {
    const { map } = await open(mill());
    expect(screen.getByRole('button', { name: 'The level above' })).toBeDisabled();
    click('The level below');
    expect(here()).toBe('Level 2');
    expect(screen.getByRole('button', { name: '1. Grain store' })).toBeInTheDocument();
    expect(pins(map)).toEqual(['Stairs: Stairs up to Mill']);
    key('PageDown');
    key('PageUp');
    expect(here()).toBe('1. Mill');
    fireEvent.change(levels()!, { target: { value: levels()!.options[1].value } });
    expect(here()).toBe('Level 2');
  });

  it('show faintly through one another', async () => {
    const { map } = await open(mill());
    expect(map.querySelector('.behind')).toBeNull();
    write('Show another level faintly', 'below');
    expect(map.querySelectorAll('.behind .stood')).toHaveLength(1);
    // There's nothing below the lowest.
    key('PageDown');
    expect(map.querySelector('.behind')).toBeNull();
    write('Show another level faintly', 'above');
    expect(map.querySelector('.behind')).not.toBeNull();
  });

  it('are named, and put in another order, which turns their stairs round', async () => {
    const { map, saved } = await open(mill());
    write('The level’s name', 'Drowned mill');
    expect(here()).toBe('1. Drowned mill');
    click('Move it down');
    expect(here()).toBe('2. Drowned mill');
    expect(pins(map)).toEqual(['Stairs: Stairs up to Level 1']);
    expect(screen.getByRole('button', { name: 'Move it down' })).toBeDisabled();
    expect((await saved()).map((level) => level.name)).toEqual(['', 'Drowned mill']);
  });

  it('are taken away, with their stairs or without, and come back', async () => {
    const { map, saved } = await open(mill());
    key('PageDown');
    click('Remove it');
    expect(screen.getByRole('group', { name: 'Remove the level' })).toHaveTextContent('Without Level 2, this leads nowhere:Stairs, on Mill');
    click('Keep it');
    click('Remove it');
    click('Remove it and that');
    expect(levels()).toBeNull();
    expect(pins(map)).toEqual([]);
    expect(screen.getByText('Level 2 has gone. Undo brings it back.')).toBeInTheDocument();
    click('Undo');
    expect(pins(map)).toEqual(['Stairs: Stairs down to Level 2']);
    key('PageDown');
    click('Remove it');
    click('Remove only the level');
    expect(pins(map)).toEqual(['Stairs: Unnamed stairs']);
    expect(screen.getByRole('button', { name: '“Unnamed stairs” leads nowhere, as its other end has gone.' })).toBeInTheDocument();
    expect(await saved()).toHaveLength(1);
  });

  it('are gone to by undoing what was done on them, and typing on one isn’t undone with another', async () => {
    await open(mill());
    click('1. Wheelhouse');
    write('Name', 'Wheel room');
    key('PageDown');
    click('1. Grain store');
    write('Name', 'Meal store');
    key('PageUp');
    click('Undo');
    expect(here()).toBe('Level 2');
    expect(screen.getByRole('button', { name: '1. Grain store' })).toBeInTheDocument();
    click('Undo');
    expect(here()).toBe('1. Mill');
    expect(screen.getByRole('button', { name: '1. Wheelhouse' })).toBeInTheDocument();
  });

  it('are searched and checked all together', async () => {
    const dungeon = mill();
    const [upper, lower] = dungeon.levels;
    const note = writePin(addPin(lower, gridOf(lower).cell(4, 4), 'trap'), 2, { title: 'Loose millstone' });
    await open({ ...dungeon, levels: [upper, addPin(note, 0, 'note')] });
    write('Search the rooms and pins', 'millstone');
    expect(screen.getByText(/Nothing’s like that on this level/)).toBeInTheDocument();
    click('Level 2: 1 room and 1 pin');
    expect(here()).toBe('Level 2');
    expect(screen.getByText(/Found 1 room and 1 pin/)).toBeInTheDocument();
    click('Show everything');
    key('PageUp');
    expect(screen.getByText('2 things to look at')).toBeInTheDocument();
    click('“Unnamed note” is in solid rock.');
    expect(here()).toBe('Level 2');
    expect(screen.getByRole('region', { name: 'Note pin' })).toBeInTheDocument();
  });

  it('can be different sizes, and each is drawn on as itself', async () => {
    const dungeon = mill();
    const wide = oneRoom('Yard', 'Gate', 20);
    const { map, tap, saved } = await open({ ...dungeon, levels: [...dungeon.levels, wide] });
    fireEvent.change(levels()!, { target: { value: wide.id } });
    expect(map.querySelector('rect.solid')).toHaveAttribute('width', String(gridOf(wide).extent.width));
    key('p');
    tap(wide, 17, 8);
    const after = await saved();
    expect(after[2].ground[gridOf(wide).cell(17, 8)]).toBe(1);
    expect(after.slice(0, 2)).toEqual(dungeon.levels);
  });
});

describe('adding a level', () => {
  it('generates one below, joined by stairs, and opens it', async () => {
    const { map, saved } = await open({ ...mill(), levels: [oneRoom('Mill', 'Wheelhouse')] });
    expect(levels()).toBeNull();
    click('+ Level');
    write('Kind of place', 'cave');
    write('Joined by', 'shaft');
    click(/Generate it/);
    expect(here()).toBe('2. Cave');
    expect(pins(map)).toEqual(['Stairs: Shaft up to Mill']);
    expect(screen.getByText(/Nothing looks wrong/)).toBeInTheDocument();
    key('PageUp');
    expect(pins(map)).toEqual(['Stairs: Shaft down to Cave']);
    key('PageDown');
    // Rerolled, the way up's still there.
    click(/Reroll the level/);
    expect(pins(map)).toEqual(['Stairs: Shaft up to Mill']);
    const [upper, lower] = await saved();
    expect([lower.width, lower.height, lower.recipe?.preset]).toEqual([14, 10, 'cave']);
    expect(wrongWith(lower)).toEqual([]);
    expect(joinOf(upper.pins[0])).toBe(joinOf(lower.pins[0]));
  });

  it('puts one above to draw, of another size and grid, joined by nothing', async () => {
    const { saved } = await open({ ...mill(), levels: [oneRoom('Mill', 'Wheelhouse')] });
    click('+ Level');
    write('Goes', 'above');
    write('Kind of place', 'drawn');
    write('Grid', 'hex');
    write('Size', '0');
    write('Width', '4');
    expect(screen.getByRole('button', { name: 'Start drawing it' })).toBeDisabled();
    write('Width', '24');
    write('Joined by', '');
    click('Start drawing it');
    expect(here()).toBe('Level 1');
    expect(screen.getByRole('button', { name: 'Block' })).toHaveAttribute('aria-pressed', 'true');
    const [added, there] = await saved();
    expect(added).toMatchObject({ name: '', kind: 'hex', width: 24, height: 25, pins: [], recipe: null });
    expect(added.ground.every((ground) => ground === SOLID)).toBe(true);
    expect(there.name).toBe('Mill');
  });

  it('is taken back by undo, which goes to the level it came from', async () => {
    const { map } = await open({ ...mill(), levels: [oneRoom('Mill', 'Wheelhouse')] });
    click('+ Level');
    click('Never mind');
    expect(screen.queryByRole('form', { name: 'New level' })).not.toBeInTheDocument();
    click('+ Level');
    click(/Generate it/);
    click('Undo');
    expect(levels()).toBeNull();
    expect(screen.getByRole('button', { name: '1. Wheelhouse' })).toBeInTheDocument();
    expect(pins(map)).toEqual([]);
    click('Redo');
    expect(levels()!.options).toHaveLength(2);
  });
});

describe('stairs', () => {
  it('lead to a new pin on another level, or one that’s there, and are unjoined', async () => {
    const { map, saved } = await open(mill(false));
    openPin(map, 'Stairs: Unnamed stairs');
    const leadsTo = () => screen.getByRole<HTMLSelectElement>('combobox', { name: 'Leads to' });
    expect([...leadsTo().options].map((option) => option.textContent)).toEqual([
      'Somewhere there’s no map of',
      'New stairs there, in the same place',
      'Unnamed stairs, in room 1',
      'Below this one…',
      'Above this one…',
    ]);
    write('Kind of way', 'ladder');
    fireEvent.change(leadsTo(), { target: { value: leadsTo().options[2].value } });
    expect(pins(map)).toEqual(['Stairs: Ladder down to Level 2']);
    click('Unjoin');
    write('Where that is', 'the river');
    expect(pins(map)).toEqual(['Stairs: Ladder to the river']);
    fireEvent.change(leadsTo(), { target: { value: leadsTo().options[1].value } });
    click('Go down');
    expect(pins(map)).toEqual(['Stairs: Unnamed ladder', 'Stairs: Ladder up to Mill']);
    write('Kind of way', 'portal');
    click('Go through it');
    expect(screen.getByLabelText('Kind of way')).toHaveValue('portal');
    const [upper, lower] = await saved();
    expect(detailsOf(upper.pins[0], 'way')).toMatchObject({ how: 'portal', leadsTo: 'the river' });
    expect(lower.pins).toHaveLength(2);
  });

  it('lead to a level made for them, which takes its name from where they were said to go', async () => {
    const { map } = await open({ ...mill(), levels: [addPin(oneRoom('Mill', 'Wheelhouse'), 14 * 4 + 5, 'way')] });
    openPin(map, 'Stairs: Unnamed stairs');
    write('Where that is', 'the cellars');
    write('Leads to', 'add below');
    expect(screen.getByLabelText('Name')).toHaveValue('Cellars');
    click('Never mind');
    expect(screen.getByRole('region', { name: 'Stairs pin' })).toBeInTheDocument();
    write('Leads to', 'add below');
    click(/Generate it/);
    expect(here()).toBe('2. Cellars');
    key('PageUp');
    expect(pins(map)).toEqual(['Stairs: Stairs down to Cellars']);
  });

  it('are taken off both levels at once, and it says so', async () => {
    const { map } = await open(mill());
    openPin(map, 'Stairs: Stairs down to Level 2');
    key('Delete');
    expect(screen.getByText('Its other end, on Level 2, went too. Undo brings both back.')).toBeInTheDocument();
    expect(pins(map)).toEqual([]);
    key('PageDown');
    expect(pins(map)).toEqual([]);
    click('Undo');
    expect(pins(map)).toEqual(['Stairs: Stairs up to Mill']);
  });
});
