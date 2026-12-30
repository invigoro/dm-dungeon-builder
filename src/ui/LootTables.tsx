import { priced } from '../engine/loot/money';
import { BLANK_ROW, canRoll, missingFrom, readLoot, rollOn } from '../engine/loot/tables';
import type { Item } from '../engine/pins';
import type { Ruleset } from '../engine/rules';
import { listed } from '../kit/icons';
import { mulberry32, randomSeed } from '../kit/rng';
import { OwnLists, type Using } from './OwnLists';
import { tables } from './tables';

/** "A silver ring (25 gp)". */
const say = ({ name, worth }: Item) => (worth ? `${name} (${worth})` : name);

/** The game master's own loot tables. */
export function LootTables({ rules, using }: { rules: Ruleset | null; using?: Using }) {
  const { lists } = tables.use();
  const money = rules?.money ?? { unit: 'gp' };
  return (
    <OwnLists
      store={tables}
      one="Loot table"
      example="What the drowned leave behind"
      says={`Lists of your own to roll loot on${rules?.bare ? '' : ', alone or mixed into what’s made up'}.`}
      columns={[
        { field: 'name', label: 'What it is', placeholder: 'A silver ring' },
        { field: 'worth', label: 'Worth', placeholder: priced('25', money), hint: 'worth', short: 'half' },
        { field: 'weight', label: 'How often', placeholder: 'often: 1', hint: 'often: 1', short: 'half' },
      ]}
      blank={BLANK_ROW}
      help={
        <>
          Only what it is is needed. A 2 comes up twice as often as a 1. Dice are rolled wherever they are, as in <code>{priced('2d6', money)}</code>, and <code>[Gems]</code> or <code>1d4 [Gems]</code> rolls on your table called Gems.
        </>
      }
      read={rules ? (text) => readLoot(text, rules.money) : undefined}
      wrong={(table) => {
        const missing = missingFrom(table, lists);
        return missing.length > 0 && <p className="warning">There’s no table called {listed(missing)}, so {missing.length === 1 ? 'that line gives' : 'those lines give'} only what’s written.</p>;
      }}
      onTry={rules ? (table) => (canRoll(table) ? rollOn(table, lists, rules.money, mulberry32(randomSeed())).map(say).join('; ') : '') : undefined}
      using={using}
    />
  );
}
