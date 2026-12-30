/** What each preset's filled with, by its id. It's a good deal of writing, so it's only loaded when a level's to be filled. */
import type { Contents } from '../../engine/stock/contents';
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

export const CONTENTS: Readonly<Record<string, Contents>> = { dungeon, castle, cave, labyrinth, forest, temple, crypt, city, sewers, mine, docks, ship, tower, volcano, underworld };
