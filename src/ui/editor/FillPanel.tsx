import { useId, useMemo } from 'react';
import type { Dungeon, Level } from '../../engine/dungeon';
import { tallyOf, type Tally } from '../../engine/loot/loot';
import { written } from '../../engine/loot/dice';
import { detailsOf, HARDNESS } from '../../engine/pins';
import type { Party, Ruleset } from '../../engine/rules';
import { measure, type Measure } from '../../engine/stock/encounters';
import { STOCK_KNOB_NAMES, STOCK_KNOBS, stockSettings, type StockSettings } from '../../engine/stock/settings';
import { isLoose } from '../../engine/stock/stock';
import { listed } from '../../kit/icons';
import { PRESETS } from '../../presets';
import type { Supplies } from '../../rules';
import { LootTables } from '../LootTables';
import { PartyFields } from '../PartyFields';
import { Credits } from '../Site';
import { Slider } from '../Slider';

/** What the next filling's to be: a preset's contents, by its id, and whatever's been changed about how much of each there is. */
export interface Stock {
  preset: string;
  settings: Partial<StockSettings>;
}

export const HARDNESS_NAMES: Record<Measure['hard'], string> = { low: 'low', moderate: 'moderate', high: 'high', beyond: 'more than high' };

interface FillPanelProps {
  dungeon: Dungeon;
  level: Level;
  ready: Supplies | null;
  failed: boolean;
  onRetry(): void;
  stock: Stock;
  onChange(change: Partial<Stock>): void;
  onParty(party: Party): void;
  onFill(): void;
  /** Lets go of everything that was made up and has been locked. */
  onUnlock(): void;
}

/** Filling the level with encounters, traps, loot and the rest, and what it comes to. */
export function FillPanel({ dungeon, level, ready, failed, onRetry, stock, onChange, onParty, onFill, onUnlock }: FillPanelProps) {
  const id = useId();
  const { party } = dungeon;
  const now = stockSettings(ready?.contents[stock.preset]?.settings ?? {}, stock.settings);
  const locked = level.pins.filter((pin) => pin.made && pin.locked).length;
  const own = level.pins.filter((pin) => !pin.made && pin.kind !== 'way' && pin.kind !== 'note').length;
  const filled = level.pins.some(isLoose);
  return (
    <section className="side-panel" aria-label="Fill">
      <h2>Fill</h2>
      <div className="row party">
        <span>For</span>
        <PartyFields party={party} onChange={onParty} />
      </div>
      {failed ? (
        <p className="warning">
          The creatures and treasure couldn’t be fetched.{' '}
          <button type="button" className="link-button" onClick={onRetry}>
            Try again
          </button>
        </p>
      ) : (
        <div className="row">
          <button type="button" className="primary" disabled={!ready || level.rooms.length === 0} title={level.rooms.length === 0 ? 'Rooms are what’s filled, so make some first' : undefined} onClick={onFill}>
            🎲 {filled ? 'Reroll what’s in the rooms' : 'Fill the rooms'}
          </button>
        </div>
      )}
      {(own > 0 || locked > 0) && (
        <p className="hint">
          Keeps {listed([own > 0 && `${own} ${own === 1 ? 'pin' : 'pins'} of your own`, locked > 0 && `${locked} that you’ve locked`].filter((each) => each !== false))}
          {own > 0 && ', and adds nothing to a room with one of yours in it'}.{' '}
          {locked > 0 && (
            <button type="button" className="link-button" onClick={onUnlock}>
              Unlock what was made up
            </button>
          )}
        </p>
      )}
      {ready && <Sums dungeon={dungeon} level={level} rules={ready.rules} />}
      <details>
        <summary>What it’s filled with</summary>
        <div className="side-panel">
          <div className="row">
            <label htmlFor={`${id}-as`}>Like a</label>
            <select id={`${id}-as`} value={stock.preset} onChange={(event) => onChange({ preset: event.target.value })}>
              {PRESETS.map((each) => (
                <option key={each.id} value={each.id}>
                  {each.name.toLowerCase()}
                </option>
              ))}
            </select>
          </div>
          {STOCK_KNOB_NAMES.map((name) => (
            <Slider key={name} {...STOCK_KNOBS[name]} value={now[name]} onChange={(value) => onChange({ settings: { ...stock.settings, [name]: value } })} />
          ))}
          {Object.keys(stock.settings).length > 0 && (
            <button type="button" className="link-button" onClick={() => onChange({ settings: {} })}>
              Back to the usual
            </button>
          )}
          <p className="hint">These change nothing until you reroll.</p>
        </div>
      </details>
      <details>
        <summary>Your loot tables</summary>
        <LootTables rules={ready?.rules ?? null} />
      </details>
      <details>
        <summary>Where it’s from</summary>
        <div className="side-panel hint">
          <p>
            Creatures and magic items are from SRD 5.1, the 2014 rules. Those say nothing about how hard an encounter is or what magic items are worth, so both are measured by SRD 5.2.1, the 2024 ones. It adds up experience and no more, so a big group of
            weak creatures may be harder than it says. The rest was written for this site.
          </p>
          <Credits />
        </div>
      </details>
    </section>
  );
}

/** "1,250 gp and 3 magic items (2 uncommon, 1 rare)", or null for nothing at all. */
function sayTally({ worth, magic }: Tally, { rarities, money }: Ruleset): string | null {
  const count = Object.values(magic).reduce((sum, each) => sum + each, 0);
  const each = rarities.flatMap((rarity) => (magic[rarity] ? [`${magic[rarity]} ${rarity}`] : []));
  const parts = [worth > 0 && `${written(Math.round(worth))} ${money.unit}`, count > 0 && `${count} magic ${count === 1 ? 'item' : 'items'} (${count === 1 ? each[0].slice(2) : each.join(', ')})`].filter((part) => part !== false);
  return parts.length > 0 ? listed(parts) : null;
}

/** What the level comes to, and the whole dungeon if there's more of it. */
function Sums({ dungeon, level, rules }: { dungeon: Dungeon; level: Level; rules: Ruleset }) {
  const [here, all] = useMemo(() => [sayTally(tallyOf([level], rules), rules), sayTally(tallyOf(dungeon.levels, rules), rules)], [level, dungeon.levels, rules]);
  const fights = useMemo(() => {
    const counts = new Map<Measure['hard'] | 'unknown', number>();
    for (const pin of level.pins) {
      if (pin.kind !== 'encounter') continue;
      const { creatures, hard } = detailsOf(pin, 'encounter');
      const each = HARDNESS.find((known) => known === hard) ?? measure(creatures, dungeon.party, rules)?.hard ?? 'unknown';
      counts.set(each, (counts.get(each) ?? 0) + 1);
    }
    return counts;
  }, [level, dungeon.party, rules]);
  const total = [...fights.values()].reduce((sum, each) => sum + each, 0);
  const hard = ([...HARDNESS, 'beyond'] as const).flatMap((each) => (fights.has(each) ? [`${fights.get(each)} ${HARDNESS_NAMES[each]}`] : []));
  if (total === 0 && !here && !all) return null;
  return (
    <dl className="sums" aria-label="What it comes to">
      {total > 0 && (
        <>
          <dt>{total === 1 ? '1 encounter' : `${total} encounters`}</dt>
          <dd>{hard.join(', ') || 'no telling how hard'}</dd>
        </>
      )}
      <dt>Treasure</dt>
      <dd>{here ?? 'none'}</dd>
      {dungeon.levels.length > 1 && (
        <>
          <dt>On every level</dt>
          <dd>{all ?? 'none'}</dd>
        </>
      )}
    </dl>
  );
}
