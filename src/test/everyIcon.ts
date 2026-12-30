/** The names of all the game-icons there are to use, for checking what's written against them. It's worked out as the build does, as tests run before there are any files. */
import icons from '@iconify-json/game-icons/icons.json?raw';
import authors from '../../scripts/icon-authors.json?raw';
import { iconFiles } from '../../scripts/icons.ts';

export const EVERY_ICON: ReadonlySet<string> = new Set(iconFiles(JSON.parse(icons).icons, JSON.parse(authors).folders).files.map(({ name }) => name));
