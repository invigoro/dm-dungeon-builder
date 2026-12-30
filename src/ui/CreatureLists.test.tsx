// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ruleset } from '../engine/rules';
import { BLANK_CREATURE, type Roster } from '../engine/stock/rosters';
import { rosterShelf } from '../kit/library';
import { rules } from '../rules/dnd-2014';
import { rulesFor } from '../rules/other';
import { CreatureLists } from './CreatureLists';
import type { Using } from './OwnLists';
import { rosters } from './rosters';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});
afterEach(async () => {
  cleanup();
  await rosters.save();
  vi.unstubAllGlobals();
  rosters.forget();
});

const marsh: Roster = { id: 'marsh', name: 'Marsh', mixed: true, places: [], rows: [{ ...BLANK_CREATURE, name: 'Reed man' }] };
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const write = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
async function open(using?: Using, by: Ruleset = rules, ...kept: Roster[]) {
  for (const roster of kept) await rosterShelf.keep({ id: roster.id, title: roster.name, saved: 1, data: roster }, null);
  render(<CreatureLists rules={by} party={{ size: 4, level: 3 }} using={using} />);
  await waitFor(() => expect(screen.getByRole('button', { name: '+ Creature list' })).toBeEnabled());
}

describe('creature lists', () => {
  it('need only a name on each line, and can be tried', async () => {
    await open();
    click('+ Creature list');
    write('The list’s name', 'Who’s in the marsh');
    write('Who, line 1', '3 wolves and 1 huntsman');
    click('🎲 Try it');
    expect(screen.getByRole('status', { name: 'Rolled' })).toHaveTextContent('3 wolves, 1 huntsman');
    write('How dangerous, line 1', 'high');
    click('🎲 Try it');
    expect(screen.getByRole('status', { name: 'Rolled' })).toHaveTextContent('3 wolves, 1 huntsman, high');
    await rosters.save();
    expect((await rosterShelf.entries())[0].data).toMatchObject({ name: 'Who’s in the marsh', mixed: true, rows: [{ name: '3 wolves and 1 huntsman', danger: 'high' }] });
  });

  it('take what’s pasted, with where each is found and its note', async () => {
    await open(undefined, rules, marsh);
    click(/^Marsh/);
    expect(screen.queryByLabelText('Note, line 1')).not.toBeInTheDocument();
    const paste = (text: string) => fireEvent.paste(screen.getByLabelText('Who, line 2'), { clipboardData: { getData: () => text } });
    paste('2d4 goblins (CR 1/4)\nBog hag; high; caves; p. 43');
    expect(screen.getByLabelText('How many, line 2')).toHaveValue('2d4');
    expect(screen.getByLabelText('How dangerous, line 3')).toHaveValue('high');
    expect(screen.getByLabelText('Where it suits, line 3')).toHaveValue('caves');
    expect(screen.getByLabelText('Note, line 3')).toHaveValue('p. 43');
  });

  it('are used in one dungeon or in every one', async () => {
    const onUse = vi.fn();
    await open({ lists: { marsh: false }, onUse }, rules, marsh);
    expect(screen.getByRole('button', { name: /^Marsh/ })).toHaveTextContent('1 line, not in use');
    click(/^Marsh/);
    fireEvent.click(screen.getByLabelText('Use it in this dungeon'));
    expect(onUse).toHaveBeenCalledWith('marsh', true);
    fireEvent.click(screen.getByLabelText('Use it in every dungeon that doesn’t say otherwise'));
    await rosters.save();
    expect((await rosterShelf.entry('marsh'))?.data).toMatchObject({ mixed: false });
  });

  it('say nothing of D&D for another game', async () => {
    await open(undefined, rulesFor('crowns'), marsh);
    click(/^Marsh/);
    expect(document.body.textContent).not.toMatch(/D&D|challenge|rating|\bCR\b|\bgp\b/i);
  });
});
