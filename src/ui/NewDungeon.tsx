import { useId, useState } from 'react';
import { LARGEST, LONGEST, newDungeon, SIZES, SMALLEST, type Dungeon } from '../engine/dungeon';
import { generate } from '../engine/generate/generate';
import type { Preset } from '../engine/generate/settings';
import type { GridKind } from '../engine/topology/topology';
import { randomSeed } from '../kit/rng';
import { PRESETS } from '../presets';
import { IconCredit } from './IconCredit';
import { iconMask } from './IconPicker';

const BY_HAND = 'pencil-ruler';
const PICTURES = [...PRESETS.map((preset) => preset.icon), BY_HAND];

const KINDS: readonly { kind: GridKind; name: string; says: string }[] = [
  { kind: 'square', name: 'Squares', says: 'for rooms and passages with straight walls' },
  { kind: 'hex', name: 'Hexes', says: 'for caves and open country' },
];

/** Starting a dungeon: what to generate, if anything, its title, its grid, and how big its first level is. */
export function NewDungeon({ onStart }: { onStart(dungeon: Dungeon): void }) {
  const id = useId();
  const [title, setTitle] = useState('');
  /** What to generate, or null to draw it all by hand. */
  const [preset, setPreset] = useState<Preset | null>(PRESETS[0]);
  const [kind, setKind] = useState<GridKind>('square');
  /** A named size, or 0 for one of the game master's own. */
  const [size, setSize] = useState(SIZES[0].size);
  const [own, setOwn] = useState({ width: '40', height: '25' });
  const [width, height] = size > 0 ? [size, size] : [Number(own.width), Number(own.height)];
  const fits = [width, height].every((each) => Number.isInteger(each) && each >= SMALLEST && each <= LARGEST);
  const cells = kind === 'hex' ? 'hexes' : 'squares';

  return (
    <form
      className="panel"
      onSubmit={(event) => {
        event.preventDefault();
        if (!fits) return;
        const dungeon = newDungeon({ title: title.trim(), kind, width, height });
        const [level] = dungeon.levels;
        onStart(preset ? { ...dungeon, levels: [generate(level, { preset, seed: randomSeed() })] } : dungeon);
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
      <div className="row">
        <label htmlFor={`${id}-size`}>Size</label>
        <select id={`${id}-size`} value={size} onChange={(event) => setSize(Number(event.target.value))}>
          {SIZES.map((each) => (
            <option key={each.size} value={each.size}>
              {each.name}, {each.size} by {each.size}
            </option>
          ))}
          <option value={0}>Your own</option>
        </select>
        {size === 0 && (
          <>
            <input type="number" aria-label="Width" min={SMALLEST} max={LARGEST} value={own.width} onChange={(event) => setOwn({ ...own, width: event.target.value })} />
            by
            <input type="number" aria-label="Height" min={SMALLEST} max={LARGEST} value={own.height} onChange={(event) => setOwn({ ...own, height: event.target.value })} />
          </>
        )}
        <button type="submit" className="primary" disabled={!fits}>
          {preset ? 'Generate' : 'Start drawing'}
        </button>
      </div>
      {!fits && (
        <p className="warning">
          A level is from {SMALLEST} to {LARGEST} {cells} each way.
        </p>
      )}
      <p className="hint">You can change or reroll any of it later, and its size, but not swap between squares and hexes.</p>
      <IconCredit names={PICTURES} />
    </form>
  );
}
