import { useEffect, useId, useState } from 'react';
import { LONGEST, newDungeon, SIZES, type Dungeon, type Rules } from '../engine/dungeon';
import { generate } from '../engine/generate/generate';
import type { Preset } from '../engine/generate/settings';
import { readParty, readRules } from '../engine/read';
import { fill } from '../engine/stock/stock';
import type { GridKind } from '../engine/topology/topology';
import { randomSeed } from '../kit/rng';
import { load, store } from '../kit/storage';
import { PRESETS } from '../presets';
import { supplies } from '../rules';
import { RULES_NAMES } from '../rules/names';
import { IconCredit } from './IconCredit';
import { iconMask } from './IconPicker';
import { PartyFields } from './PartyFields';
import { SizePicker, type Size } from './SizePicker';
import { useTables } from './tables';

const BY_HAND = 'pencil-ruler';
const PICTURES = [...PRESETS.map((preset) => preset.icon), BY_HAND];

const KINDS: readonly { kind: GridKind; name: string; says: string }[] = [
  { kind: 'square', name: 'Squares', says: 'for rooms and passages with straight walls' },
  { kind: 'hex', name: 'Hexes', says: 'for caves and open country' },
];

/** Where the party and the rules are remembered, as they're likely to be the same next time. */
const [PARTY, RULES_USED] = ['party', 'rules'];
/** What there is to choose from so far. */
const CHOICES = ['dnd-2014', 'dnd-2024'] as const satisfies readonly Rules[];

/** Starting a dungeon: what to generate, if anything, its title, its grid, and how big its first level is. */
export function NewDungeon({ onStart }: { onStart(dungeon: Dungeon): void }) {
  const id = useId();
  const [title, setTitle] = useState('');
  /** What to generate, or null to draw it all by hand. */
  const [preset, setPreset] = useState<Preset | null>(PRESETS[0]);
  const [kind, setKind] = useState<GridKind>('square');
  const [size, setSize] = useState<Size | null>({ width: SIZES[0].size, height: SIZES[0].size });
  const [filling, setFilling] = useState(true);
  const [party, setParty] = useState(() => readParty(load(PARTY)));
  const [rules, setRules] = useState(() => readRules(load(RULES_USED)));
  const { tables } = useTables();
  useEffect(() => store(PARTY, party), [party]);
  useEffect(() => store(RULES_USED, rules), [rules]);

  async function start(size: Size) {
    const dungeon = newDungeon({ title: title.trim(), kind, rules, party, ...size });
    if (!preset) return onStart(dungeon);
    const level = generate({ ...dungeon.levels[0], name: preset.name }, { preset, seed: randomSeed() });
    // If the rules can't be fetched, it opens with nothing in it, and can be filled there.
    const ready = filling ? await supplies(dungeon.rules).catch(() => null) : null;
    const contents = ready?.contents[preset.id];
    const filled = ready && contents ? fill(level, { preset: preset.id, contents, rules: ready.rules, party, tables, settings: {}, seed: randomSeed() }) : level;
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
        {[...PRESETS, null].map((each) => (
          <label key={each?.id ?? 'blank'} className="place">
            <input type="radio" name={`${id}-place`} checked={preset === each} onChange={() => setPreset(each)} />
            <span className="icon-thumb" aria-hidden="true" style={iconMask(each?.icon ?? BY_HAND)} />
            <strong>{each?.name ?? 'Draw it yourself'}</strong>
            <span className="hint">{each?.says ?? 'an empty level to dig out by hand'}</span>
          </label>
        ))}
      </div>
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
        {preset && (
          <label className="check">
            <input type="checkbox" checked={filling} onChange={(event) => setFilling(event.target.checked)} />
            <span>
              <strong>Fill it</strong> with encounters, traps and loot,
            </span>
          </label>
        )}
        <span>{preset ? 'for' : 'For'}</span>
        <PartyFields party={party} onChange={setParty} />
      </div>
      <div className="row">
        <label htmlFor={`${id}-rules`}>Rules</label>
        <select id={`${id}-rules`} value={rules} onChange={(event) => setRules(event.target.value as Rules)}>
          {CHOICES.map((each) => (
            <option key={each} value={each}>
              {RULES_NAMES[each]}
            </option>
          ))}
        </select>
      </div>
      <SizePicker cells={kind === 'hex' ? 'hexes' : 'squares'} onPick={setSize}>
        <button type="submit" className="primary" disabled={!size}>
          {preset ? 'Generate' : 'Start drawing'}
        </button>
      </SizePicker>
      <p className="hint">You can change or reroll any of it later, and its size, but not swap between squares and hexes. More levels can go above and below it.</p>
      <IconCredit names={PICTURES} />
    </form>
  );
}
