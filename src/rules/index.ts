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

let loading: Promise<Supplies> | null = null;

/** Until there are others, every dungeon has D&D's 2014 rules, whichever it names. */
export function supplies(_rules: Rules): Promise<Supplies> {
  loading ??= Promise.all([import('./dnd-2014'), import('../presets/contents')]).then(([{ rules }, { CONTENTS }]) => ({ rules, contents: CONTENTS }));
  // One that failed, as when the connection drops, is tried again next time.
  loading.catch(() => (loading = null));
  return loading;
}
