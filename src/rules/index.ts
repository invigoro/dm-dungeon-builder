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

const contents = () => import('../presets/contents').then(({ CONTENTS }) => CONTENTS);
const SETS: Readonly<Record<Rules, (money: string) => Promise<Ruleset>>> = {
  'dnd-2014': () => import('./dnd-2014').then(({ rules }) => rules),
  'dnd-2024': () => import('./dnd-2024').then(({ rules }) => rules),
  other: (money) => import('./other').then(({ rulesFor }) => rulesFor(money)),
};
const loading = new Map<string, Promise<Supplies>>();

/** The rules, and what goes with them. `money` is what another game calls it. */
export function supplies(rules: Rules, money = ''): Promise<Supplies> {
  const key = rules === 'other' ? `other ${money}` : rules;
  const there = loading.get(key);
  if (there) return there;
  const coming = Promise.all([SETS[rules](money), contents()]).then(([rules, contents]) => ({ rules, contents }));
  // Each letter of another game's money as it's typed would be one more to keep.
  if (loading.size > 20) loading.clear();
  loading.set(key, coming);
  // One that failed, as when the connection drops, is tried again next time.
  coming.catch(() => loading.delete(key));
  return coming;
}
