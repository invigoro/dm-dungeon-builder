/** The sets of rules, each loaded only when it's needed, along with what the presets are filled with. */
import type { Rules } from '../engine/dungeon';
import type { Ruleset } from '../engine/rules';
import type { Contents } from '../engine/stock/contents';

/** All it takes to fill a level. */
export interface Supplies {
  rules: Ruleset;
  /** What each preset's filled with, by its id. */
  contents: Readonly<Record<string, Contents>>;
}

const SETS: Readonly<Record<Rules, () => Promise<{ rules: Ruleset }>>> = {
  'dnd-2014': () => import('./dnd-2014'),
  'dnd-2024': () => import('./dnd-2024'),
  other: () => import('./dnd-2014'),
};
const loading = new Map<Rules, Promise<Supplies>>();

export function supplies(rules: Rules): Promise<Supplies> {
  const there = loading.get(rules);
  if (there) return there;
  const coming = Promise.all([SETS[rules](), import('../presets/contents')]).then(([{ rules }, { CONTENTS }]) => ({ rules, contents: CONTENTS }));
  loading.set(rules, coming);
  // One that failed, as when the connection drops, is tried again next time.
  coming.catch(() => loading.delete(rules));
  return coming;
}
