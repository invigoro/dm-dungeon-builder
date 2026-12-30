import { useId, useMemo, type ReactNode } from 'react';
import type { Dungeon, Level, Rules } from '../../engine/dungeon';
import { tallyOf, type Tally } from '../../engine/loot/loot';
import { written } from '../../engine/loot/dice';
import { priced } from '../../engine/loot/money';
import { canRoll } from '../../engine/loot/tables';
import { detailsOf, HARDNESS } from '../../engine/pins';
import type { Party, Ruleset } from '../../engine/rules';
import { measure, type Measure } from '../../engine/stock/encounters';
import { asUsed } from '../../engine/stock/lists';
import { canMeet } from '../../engine/stock/rosters';
import { STOCK_KNOB_NAMES, STOCK_KNOBS, stockSettings, type StockSettings } from '../../engine/stock/settings';
import { isLoose } from '../../engine/stock/stock';
import { listed } from '../../kit/icons';
import { PRESETS } from '../../presets';
import type { Supplies } from '../../rules';
import { CreatureLists } from '../CreatureLists';
import { LootTables } from '../LootTables';
import { PartyFields } from '../PartyFields';
import { rosters as rosterStore } from '../rosters';
import { RulesFields } from '../RulesFields';
import { Credits } from '../Site';
import { Slider } from '../Slider';
import { tables as tableStore } from '../tables';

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
  onRules(rules: Rules): void;
  /** What's left from its old rules, if they've been changed. */
  changeover: ReactNode;
  /** Changes what another game's money is called, or where creatures and loot come from. */
  onUsing(change: Partial<Pick<Dungeon, 'money' | 'own' | 'lists'>>, field: string): void;
  onFill(): void;
  /** Lets go of everything that was made up and has been locked. */
  onUnlock(): void;
}

/** Filling the level with encounters, traps, loot and the rest, and what it comes to. */
export function FillPanel({ dungeon, level, ready, failed, onRetry, stock, onChange, onParty, onRules, changeover, onUsing, onFill, onUnlock }: FillPanelProps) {
  const id = useId();
  const { party } = dungeon;
  const isOther = dungeon.rules === 'other';
  const [loot, creatures] = [tableStore.use(), rosterStore.use()];
  const [tables, rosters] = [asUsed(loot.lists, dungeon.lists), asUsed(creatures.lists, dungeon.lists)];
  /** What's to come only from the game master's lists, when there's nothing in them to use. */
  const missing = [
    (isOther || dungeon.own.creatures) && creatures.keeping !== 'finding' && !rosters.some((roster) => roster.mixed && canMeet(roster)) && 'creatures',
    (isOther || dungeon.own.loot) && loot.keeping !== 'finding' && !tables.some((table) => table.mixed && canRoll(table)) && 'loot',
  ].filter((each) => each !== false);
  const using = { lists: dungeon.lists, onUse: (list: string, used: boolean) => onUsing({ lists: { ...dungeon.lists, [list]: used } }, `lists ${list}`) };
  const now = stockSettings(ready?.contents[stock.preset]?.settings ?? {}, stock.settings);
  const locked = level.pins.filter((pin) => pin.made && pin.locked).length;
  const own = level.pins.filter((pin) => !pin.made && pin.kind !== 'way' && pin.kind !== 'note').length;
  const filled = level.pins.some(isLoose);
  return (
    <section className="side-panel" aria-label="Fill">
      <h2>Fill</h2>
      <RulesFields game={dungeon} onRules={onRules} onMoney={(money) => onUsing({ money }, 'money')} />
      {changeover}
      {!isOther && (
        <div className="row party">
          <span>For</span>
          <PartyFields party={party} onChange={onParty} />
        </div>
      )}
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
      {missing.length > 0 && <p className="hint">None of your lists of {missing.join(' or of ')} is in use here, so where there’d be some is left for you to fill in.</p>}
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
        <summary>Your creatures</summary>
        <div className="side-panel">
          {!isOther && <OnlyOwn what="creatures" dungeon={dungeon} onUsing={onUsing} />}
          <CreatureLists rules={ready?.rules ?? null} party={party} using={using} />
        </div>
      </details>
      <details>
        <summary>Your loot tables</summary>
        <div className="side-panel">
          {!isOther && <OnlyOwn what="loot" dungeon={dungeon} onUsing={onUsing} />}
          <LootTables rules={ready?.rules ?? null} using={using} />
        </div>
      </details>
      <details>
        <summary>Where it’s from</summary>
        <div className="side-panel hint">
          <p>
            {ready?.rules.about}
            {!isOther && ' That adds up experience and no more, so a big group of weak creatures may be harder than it says.'} The rest was written for this site.
          </p>
          {!isOther && <Credits />}
        </div>
      </details>
    </section>
  );
}

/** Whether something's made up only from the game master's own lists. */
function OnlyOwn({ what, dungeon: { own }, onUsing }: { what: keyof Dungeon['own'] } & Pick<FillPanelProps, 'dungeon' | 'onUsing'>) {
  return (
    <label className="check">
      <input type="checkbox" checked={own[what]} onChange={(event) => onUsing({ own: { ...own, [what]: event.target.checked } }, `own ${what}`)} />
      <span>Only from these, with {what === 'creatures' ? 'none' : 'nothing'} of D&D’s</span>
    </label>
  );
}

/** "1,250 gp and 3 magic items (2 uncommon, 1 rare)", or null for nothing at all. */
function sayTally({ worth, magic }: Tally, { rarities, money }: Ruleset): string | null {
  const count = Object.values(magic).reduce((sum, each) => sum + each, 0);
  const each = rarities.flatMap((rarity) => (magic[rarity] ? [`${magic[rarity]} ${rarity}`] : []));
  const parts = [worth > 0 && priced(written(Math.round(worth)), money), count > 0 && `${count} magic ${count === 1 ? 'item' : 'items'} (${count === 1 ? each[0].slice(2) : each.join(', ')})`].filter((part) => part !== false);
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
