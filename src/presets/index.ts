/** Every kind of place there is to generate. To add one, write a file for it and put it in this list. */
import type { Preset } from '../engine/generate/settings';
import { castle } from './castle';
import { cave } from './cave';
import { dungeon } from './dungeon';
import { forest } from './forest';
import { labyrinth } from './labyrinth';

export const PRESETS: readonly Preset[] = [dungeon, castle, cave, labyrinth, forest];

/** A preset by its id, or null if there isn't one, as when a newer version of the site made the level. */
export const presetOf = (id: string | undefined): Preset | null => PRESETS.find((preset) => preset.id === id) ?? null;
