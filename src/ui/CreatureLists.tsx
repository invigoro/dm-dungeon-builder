import type { Creature } from '../engine/pins';
import type { Party, Ruleset } from '../engine/rules';
import { BLANK_CREATURE, readCreatures, tryRoster } from '../engine/stock/rosters';
import { mulberry32, randomSeed } from '../kit/rng';
import { PRESETS } from '../presets';
import { OwnLists, type Using } from './OwnLists';
import { rosters } from './rosters';

/** "3 marsh wolves". */
const say = ({ count, name }: Creature) => `${count} ${name}`.trim();

/** The game master's own creatures and encounters. */
export function CreatureLists({ rules, party, using }: { rules: Ruleset | null; party: Party; using?: Using }) {
  return (
    <OwnLists
      store={rosters}
      one="Creature list"
      example="Who lives in the marsh"
      says={`Creatures of your own, or whole encounters${rules?.bare ? '' : ', to be met beside the ones from D&D or instead of them'}.`}
      columns={[
        { field: 'name', label: 'Who', placeholder: 'Marsh wolf' },
        { field: 'count', label: 'How many', placeholder: 'number', hint: 'number', short: 'third' },
        { field: 'danger', label: 'How dangerous', placeholder: 'danger', hint: 'danger', short: 'third' },
        { field: 'weight', label: 'How often', placeholder: 'often: 1', hint: 'often: 1', short: 'third' },
      ]}
      blank={BLANK_CREATURE}
      help={
        <>
          Only who it is is needed, and it can be a whole encounter, such as <code>3 wolves and 1 huntsman</code>. How dangerous it is can be <code>low</code>, <code>moderate</code> or <code>high</code> for meeting them all
          {rules?.bare ? ', or anything your game says of one' : (
            <>
              , or a challenge rating for one, such as <code>1/4</code>. With a rating and no number, there are as many as suit the party
            </>
          )}
          . A number can be dice, and a 2 for how often comes up twice as often as a 1.
        </>
      }
      read={(text) => readCreatures(text, PRESETS)}
      onTry={
        rules
          ? (roster) => {
              const made = tryRoster(roster, party, rules, mulberry32(randomSeed()));
              return made ? made.creatures.map(say).join(', ') + (made.hard && `, ${made.hard}`) + (made.note && ` (${made.note})`) : '';
            }
          : undefined
      }
      using={using}
    />
  );
}
