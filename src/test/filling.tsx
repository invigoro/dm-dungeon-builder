/** For page tests of filling: a generated dungeon, the editor with it open, and ways to use that. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { newDungeon, type Dungeon, type Level } from '../engine/dungeon';
import { generate } from '../engine/generate/generate';
import { readDungeon } from '../engine/read';
import { fill } from '../engine/stock/stock';
import { entry, keep } from '../kit/library';
import { presetOf } from '../presets';
import { CONTENTS } from '../presets/contents';
import { rules } from '../rules/dnd-2014';
import { Editor } from '../ui/editor/Editor';
import { entryOf } from '../ui/editor/saver';

const party = { size: 4, level: 3 };
/** A generated level with nothing in it, or filled. */
export function made(filled: boolean, preset = 'dungeon', seed = 4, of: Parameters<typeof newDungeon>[0] = {}): Dungeon {
  const dungeon = newDungeon({ title: 'The old keep', width: 24, party, ...of });
  const level = generate(dungeon.levels[0], { preset: presetOf(preset)!, seed });
  return { ...dungeon, levels: [filled ? fill(level, { preset, contents: CONTENTS[preset], rules, party, tables: [], settings: {}, seed }) : level] };
}
/** The editor, once the rules are here. */
export async function openFilled(dungeon: Dungeon) {
  await keep(entryOf(dungeon, 1), null);
  const page = render(<Editor dungeon={dungeon} last={1} onOpen={() => {}} onReload={() => {}} />);
  await waitFor(() => expect(screen.getByRole('button', { name: /Fill the rooms|Reroll what’s in the rooms/ })).toBeEnabled());
  return {
    async saved(): Promise<Dungeon> {
      page.unmount();
      await vi.waitFor(async () => expect((await entry(dungeon.id))!.saved).toBeGreaterThan(1));
      return readDungeon((await entry(dungeon.id))!.data)!;
    },
  };
}
export const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
export const write = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
export const rooms = () => screen.getByRole('list', { name: 'Rooms' });
export const pinNames = () => [...rooms().querySelectorAll('.pin-item')].map((pin) => pin.getAttribute('aria-label')!);
export const openPin = (kind: string) => fireEvent.click(within(rooms()).getAllByRole('button', { name: new RegExp(`^${kind}: `) })[0]);
export const kinds = (level: Level, kind: string) => level.pins.filter((pin) => pin.kind === kind);
