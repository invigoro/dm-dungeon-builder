import type { Level } from '../../engine/dungeon';
import { keptIn } from '../../engine/generate/generate';
import { knobOf, KNOB_NAMES, settingsOf, type KnobName, type Preset, type Settings } from '../../engine/generate/settings';
import { gridOf } from '../../engine/topology/grid';
import { isSame, type OwnPlace } from '../../engine/ownPlaces';
import { PlaceOptions } from '../PlaceOptions';
import { usePlaces, type Place } from '../ownPlaces';
import { Slider } from '../Slider';
import type { Stock } from './FillPanel';
import { KeepPlace } from './KeepPlace';

/** What the next reroll makes: a preset, with whatever's been changed about it. */
export interface Recipe {
  preset: Preset;
  settings: Partial<Settings>;
  /** Which of the game master's own places it is, by its id, or '' for none. It's worked out if it hasn't been said. */
  own?: string;
}

interface GeneratePanelProps {
  level: Level;
  recipe: Recipe;
  /** What it's to be filled with, which a place of the game master's own keeps too. */
  stock: Stock;
  own: OwnPlace | null;
  onChange(recipe: Recipe): void;
  /** Makes it another kind of place altogether. */
  onChoose(place: Place): void;
  onGenerate(): void;
  onRerollOnly(what: 'doors' | 'names'): void;
  onUnlock(): void;
}

/** Generating the level, or all of it that isn't locked. */
export function GeneratePanel({ level, recipe, stock, own, onChange, onChoose, onGenerate, onRerollOnly, onUnlock }: GeneratePanelProps) {
  const { preset, settings } = recipe;
  const now = settingsOf(preset, settings);
  const places = usePlaces();
  const usual = own?.settings ?? {};
  const change = (settings: Partial<Settings>) => onChange({ preset, settings, own: own?.id ?? '' });
  const kept = keptIn(level);
  const { cell } = gridOf(level).topology;
  const cells = (count: number) => `${count} ${kept.rooms > 0 ? 'other ' : ''}${cell === 'hex' ? (count === 1 ? 'hex' : 'hexes') : count === 1 ? 'square' : 'squares'}`;
  const knobs = KNOB_NAMES.filter((name) => knobOf(name).layouts.includes(preset.layout));
  const knob = (name: KnobName) => (
    <Slider key={name} {...knobOf(name)} value={now[name]} onChange={(value) => change({ ...settings, [name]: value })} />
  );
  return (
    <section className="side-panel" aria-label="Generate">
      <h2>Generate</h2>
      <div className="row">
        <select
          aria-label="Kind of place"
          value={own ? `own ${own.id}` : preset.id}
          onChange={(event) => onChoose(places.find(({ key }) => key === event.target.value)!)}
        >
          <PlaceOptions places={places} />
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
          {!isSame(settings, usual) && (
            <button type="button" className="link-button" onClick={() => change(usual)}>
              Back to the usual
            </button>
          )}
          <p className="hint">These change nothing until you reroll.</p>
        </div>
      </details>
      <KeepPlace making={{ base: preset.id, settings, stock }} own={own} onOwn={(own) => onChange({ preset, settings, own })} />
    </section>
  );
}
