import type { Level } from '../../engine/dungeon';
import { keptIn } from '../../engine/generate/generate';
import { knobOf, KNOB_NAMES, settingsOf, type KnobName, type Preset, type Settings } from '../../engine/generate/settings';
import { gridOf } from '../../engine/topology/grid';
import { PRESETS } from '../../presets';
import { Slider } from '../Slider';

/** What the next reroll makes: a preset, with whatever's been changed about it. */
export interface Recipe {
  preset: Preset;
  settings: Partial<Settings>;
}

interface GeneratePanelProps {
  level: Level;
  recipe: Recipe;
  onChange(recipe: Recipe): void;
  onGenerate(): void;
  onRerollOnly(what: 'doors' | 'names'): void;
  onUnlock(): void;
}

/** Generating the level, or all of it that isn't locked. */
export function GeneratePanel({ level, recipe, onChange, onGenerate, onRerollOnly, onUnlock }: GeneratePanelProps) {
  const { preset, settings } = recipe;
  const now = settingsOf(preset, settings);
  const kept = keptIn(level);
  const { cell } = gridOf(level).topology;
  const cells = (count: number) => `${count} ${kept.rooms > 0 ? 'other ' : ''}${cell === 'hex' ? (count === 1 ? 'hex' : 'hexes') : count === 1 ? 'square' : 'squares'}`;
  const knobs = KNOB_NAMES.filter((name) => knobOf(name).layouts.includes(preset.layout));
  const knob = (name: KnobName) => (
    <Slider key={name} {...knobOf(name)} value={now[name]} onChange={(value) => onChange({ preset, settings: { ...settings, [name]: value } })} />
  );
  return (
    <section className="side-panel" aria-label="Generate">
      <h2>Generate</h2>
      <div className="row">
        <select
          aria-label="Kind of place"
          value={preset.id}
          onChange={(event) => onChange({ preset: PRESETS.find((each) => each.id === event.target.value)!, settings: {} })}
        >
          {PRESETS.map((each) => (
            <option key={each.id} value={each.id}>
              {each.name}
            </option>
          ))}
        </select>
        <button type="button" className="primary" onClick={onGenerate}>
          🎲 {level.recipe ? 'Reroll the level' : 'Generate'}
        </button>
      </div>
      {(kept.rooms > 0 || kept.cells > 0) && (
        <p className="hint">
          Keeps {[kept.rooms > 0 && `${kept.rooms} ${kept.rooms === 1 ? 'room' : 'rooms'}`, kept.cells > 0 && cells(kept.cells)].filter(Boolean).join(' and ')}, locked because you
          changed or locked them.{' '}
          <button type="button" className="link-button" title="Rerolling will then replace them, and anything written about them" onClick={onUnlock}>
            Unlock them all
          </button>
        </p>
      )}
      {level.recipe && (
        <div className="row">
          <span className="hint">Only the</span>
          <button type="button" className="small" onClick={() => onRerollOnly('doors')}>
            Doors and ground
          </button>
          <button type="button" className="small" onClick={() => onRerollOnly('names')}>
            Names
          </button>
        </div>
      )}
      <details>
        <summary>Settings</summary>
        <div className="side-panel">
          {knobs.filter((name) => knobOf(name).plain).map(knob)}
          <details>
            <summary>More settings</summary>
            <div className="side-panel">{knobs.filter((name) => !knobOf(name).plain).map(knob)}</div>
          </details>
          {Object.keys(settings).length > 0 && (
            <button type="button" className="link-button" onClick={() => onChange({ preset, settings: {} })}>
              Back to the {preset.name.toLowerCase()}’s own
            </button>
          )}
          <p className="hint">These change nothing until you reroll.</p>
        </div>
      </details>
    </section>
  );
}
