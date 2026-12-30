/** What each set of rules is called on the page. They're here so that a list of them needn't load them all. */
import type { Rules } from '../engine/dungeon';

export const RULES_NAMES: Readonly<Record<Rules, string>> = {
  'dnd-2014': 'D&D 2014',
  'dnd-2024': 'D&D 2024',
  other: 'Another game',
};

/** What another game's money is called if the game master doesn't say. */
export const USUAL_MONEY = 'coins';
