/** Every kind of place there is to generate. To add one, write a file for it and put it in this list. */
import type { Preset } from '../engine/generate/settings';
import { castle } from './castle';
import { cave } from './cave';
import { city } from './city';
import { crypt } from './crypt';
import { docks } from './docks';
import { dungeon } from './dungeon';
import { forest } from './forest';
import { labyrinth } from './labyrinth';
import { mine } from './mine';
import { sewers } from './sewers';
import { ship } from './ship';
import { temple } from './temple';
import { tower } from './tower';
import { underworld } from './underworld';
import { volcano } from './volcano';

export const PRESETS: readonly Preset[] = [dungeon, castle, cave, labyrinth, forest, temple, crypt, city, sewers, mine, docks, ship, tower, volcano, underworld];

/** A preset by its id, or null if there isn't one, as when a newer version of the site made the level. */
export const presetOf = (id: string | undefined): Preset | null => PRESETS.find((preset) => preset.id === id) ?? null;

/** "a cave", "an abandoned city" or "sewers", for the middle of a sentence. */
export const aKindOf = ({ name }: Preset): string => (/s$/.test(name) ? '' : /^[AEIOU]/.test(name) ? 'an ' : 'a ') + name.toLowerCase();
