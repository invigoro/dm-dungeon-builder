import { useId, useState } from 'react';
import { LONGEST, newDungeon, SIZES, type Dungeon } from '../engine/dungeon';
import { generate } from '../engine/generate/generate';
import { canRoll } from '../engine/loot/tables';
import type { Party } from '../engine/rules';
import { canMeet } from '../engine/stock/rosters';
import { fill } from '../engine/stock/stock';
import type { GridKind } from '../engine/topology/topology';
import { randomSeed } from '../kit/rng';
import { PRESETS } from '../presets';
import { supplies } from '../rules';
import { IconCredit } from './IconCredit';
import { iconMask } from './IconPicker';
import { OwnPlaceFields } from './OwnPlaceFields';
import { usePlaces } from './ownPlaces';
import { PartyFields } from './PartyFields';
import { RulesFields, type Game } from './RulesFields';
import { rosters as rosterStore } from './rosters';
import { SizePicker, type Size } from './SizePicker';
import { tables as tableStore } from './tables';

const BY_HAND = 'pencil-ruler';
const DRAWN = 'drawn';
const PICTURES = [...PRESETS.map((preset) => preset.icon), BY_HAND];

const KINDS: readonly { kind: GridKind; name: string; says: string }[] = [
  { kind: 'square', name: 'Squares', says: 'for rooms and passages with straight walls' },
  { kind: 'hex', name: 'Hexes', says: 'for caves and open country' },
];

interface NewDungeonProps {
  game: Game;
  onGame(game: Game): void;
  party: Party;
  onParty(party: Party): void;
  onStart(dungeon: Dungeon): void;
}

/** Starting a dungeon: what to generate, if anything, its title, its grid, the rules it's for, and how big its first level is. */
export function NewDungeon({ game, onGame, party, onParty, onStart }: NewDungeonProps) {
  const id = useId();
  const [title, setTitle] = useState('');
  const places = usePlaces();
  const [chosen, setChosen] = useState(places[0].key);
  /** What to generate, or nothing to draw it all by hand. */
  const place = places.find(({ key }) => key === chosen);
  const [kind, setKind] = useState<GridKind>('square');
  const [size, setSize] = useState<Size | null>({ width: SIZES[0].size, height: SIZES[0].size });
  const [filling, setFilling] = useState(true);
  const { lists: tables } = tableStore.use();
  const { lists: rosters } = rosterStore.use();
  const isOther = game.rules === 'other';

  async function start(size: Size) {
    const dungeon = newDungeon({ title: title.trim(), kind, ...game, party, ...size });
    if (!place) return onStart(dungeon);
    const { preset, settings, stock } = place;
    const level = generate({ ...dungeon.levels[0], name: place.name }, { preset, settings, seed: randomSeed() });
    // If the rules can't be fetched, it opens with nothing in it, and can be filled there.
    const ready = filling ? await supplies(dungeon.rules, dungeon.money).catch(() => null) : null;
    const contents = ready?.contents[stock.preset];
    const filled = ready && contents ? fill(level, { ...stock, contents, rules: ready.rules, party, tables, rosters, kinds: PRESETS, seed: randomSeed() }) : level;
    onStart({ ...dungeon, levels: [filled] });
  }

  return (
    <form
      className="panel"
      onSubmit={(event) => {
        event.preventDefault();
        if (size) void start(size);
      }}
    >
      <h2>New dungeon</h2>
      <div className="places" role="radiogroup" aria-label="Kind of place">
        {[...places, null].map((each) => (
          <label key={each?.key ?? DRAWN} className="place">
            <input type="radio" name={`${id}-place`} checked={place === (each ?? undefined)} onChange={() => setChosen(each?.key ?? DRAWN)} />
            <span className="icon-thumb" aria-hidden="true" style={iconMask(each?.preset.icon ?? BY_HAND)} />
            <strong>{each?.name ?? 'Draw it yourself'}</strong>
            <span className="hint">{each?.says ?? 'an empty level to dig out by hand'}</span>
          </label>
        ))}
      </div>
      {place?.own && <OwnPlaceFields key={place.key} own={place.own} onRemoved={() => setChosen(places[0].key)} />}
      <div className="field">
        <label htmlFor={`${id}-title`}>Title</label>
        <input id={`${id}-title`} value={title} maxLength={LONGEST.title} placeholder="You can name it later" onChange={(event) => setTitle(event.target.value)} />
      </div>
      <div role="radiogroup" aria-label="Grid">
        {KINDS.map((each) => (
          <label key={each.kind} className="check">
            <input type="radio" name={`${id}-kind`} checked={kind === each.kind} onChange={() => setKind(each.kind)} />
            <span>
              <strong>{each.name}</strong>, {each.says}
            </span>
          </label>
        ))}
      </div>
      <div className="row party">
        {place && (
          <label className="check">
            <input type="checkbox" checked={filling} onChange={(event) => setFilling(event.target.checked)} />
            <span>
              <strong>Fill it</strong> with encounters, traps and loot{!isOther && ','}
            </span>
          </label>
        )}
        {!isOther && (
          <>
            <span>{place ? 'for' : 'For'}</span>
            <PartyFields party={party} onChange={onParty} />
          </>
        )}
      </div>
      <RulesFields game={game} onRules={(rules) => onGame({ ...game, rules })} onMoney={(money) => onGame({ ...game, money })} />
      {isOther && (
        <p className="hint">
          Its creatures and loot come only from your own lists, further down this page.
          {place && filling && !(rosters.some((roster) => roster.mixed && canMeet(roster)) && tables.some((table) => table.mixed && canRoll(table))) && ' Until there are some of each, their places are left for you to fill in.'}
        </p>
      )}
      <SizePicker cells={kind === 'hex' ? 'hexes' : 'squares'} onPick={setSize}>
        <button type="submit" className="primary" disabled={!size}>
          {place ? 'Generate' : 'Start drawing'}
        </button>
      </SizePicker>
      <p className="hint">You can change or reroll any of it later, and its size, but not swap between squares and hexes. More levels can go above and below it.</p>
      <IconCredit names={PICTURES} />
    </form>
  );
}
