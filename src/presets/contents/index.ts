/** What each preset's filled with, by its id. It's a good deal of writing, so it's only loaded when a level's to be filled. */
import type { Contents } from '../../engine/stock/contents';
import { castle } from './castle';
import { cave } from './cave';
import { dungeon } from './dungeon';
import { forest } from './forest';
import { labyrinth } from './labyrinth';

export const CONTENTS: Readonly<Record<string, Contents>> = { dungeon, castle, cave, labyrinth, forest };
