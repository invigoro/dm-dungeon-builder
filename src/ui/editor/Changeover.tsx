import { useRef } from 'react';
import type { Dungeon } from '../../engine/dungeon';
import type { Place, Stray } from '../../engine/stock/changeover';
import { RULES_NAMES } from '../../rules/names';

interface ChangeoverProps {
  dungeon: Dungeon;
  /** What's still from other rules. */
  strays: readonly Stray[];
  /** Whether the old rules couldn't be fetched, so there's no telling. */
  failed: boolean;
  onRetry(): void;
  /** Whether there's anything to replace each sort of thing with. */
  can: Readonly<Record<Stray['what'], boolean>>;
  onOpen(place: Place): void;
  /** Each is given the strays' keys. */
  onSwap(keys: ReadonlySet<string>): void;
  onReplace(keys: ReadonlySet<string>): void;
  onLeave(): void;
}

const keysOf = (strays: readonly Stray[]) => new Set(strays.map(({ key }) => key));

/** What's still as a dungeon's old rules had it, to swap for what the new ones call it, or to replace. */
export function Changeover({ dungeon: { rules, levels }, strays, failed, onRetry, can, onOpen, onSwap, onReplace, onLeave }: ChangeoverProps) {
  const group = useRef<HTMLDivElement>(null);
  if (failed) {
    return (
      <p className="warning">
        What’s left from its old rules couldn’t be looked up.{' '}
        <button type="button" className="link-button" onClick={onRetry}>
          Look again
        </button>
      </p>
    );
  }
  if (strays.length === 0) return null;
  const isOther = rules === 'other';
  const [from] = isOther ? ['D&D'] : (['dnd-2014', 'dnd-2024'] as const).filter((each) => each !== rules).map((each) => RULES_NAMES[each]);
  const [renamed, missing] = [strays.filter(({ next }) => next !== null), strays.filter(({ next }) => next === null)];
  const replaceable = missing.filter(({ what }) => can[what]);
  const stuck = (['creature', 'item'] as const).filter((what) => !can[what] && missing.some((stray) => stray.what === what));
  /** Does something to some of them, which takes away the button that was pressed. */
  const act = (act: (keys: ReadonlySet<string>) => void, strays: readonly Stray[]) => {
    act(keysOf(strays));
    group.current?.focus();
  };
  const where = ({ places }: Stray) => (places.length === 1 ? '' : `, in ${places.length} places`) + (levels.length > 1 && new Set(places.map(({ level }) => level)).size > 1 ? ' on several levels' : '');
  /** What's become of one, if there's more to say than that it's not in the new ones. */
  const says = ({ name, next, rated }: Stray) => (next === null ? (isOther ? '' : ' has nothing by its name') : next === name ? ` is ${rated} now` : ` is now ${next}`);
  return (
    <div className="changeover" role="group" aria-label="From the old rules" tabIndex={-1} ref={group}>
      <p>
        Some of what’s in this dungeon is still from {from}. {isOther ? 'It can stay, or make way for what’s on your lists.' : 'The rest can stay as it is.'}
      </p>
      <ul className="strays">
        {[...renamed, ...missing].map((stray) => (
          <li key={stray.key}>
            <span>
              <button type="button" className="link-button inline" title="Open the first place it’s in" onClick={() => onOpen(stray.places[0])}>
                {stray.name}
              </button>
              {says(stray)}
              <span className="hint">{where(stray)}</span>
            </span>
            {stray.next !== null ? (
              <button type="button" aria-label={`Swap ${stray.name}`} onClick={() => act(onSwap, [stray])}>
                Swap
              </button>
            ) : (
              can[stray.what] && (
                <button type="button" aria-label={`Replace ${stray.name}`} title={isOther ? 'Something from your lists' : 'Something else like it'} onClick={() => act(onReplace, [stray])}>
                  Replace
                </button>
              )
            )}
          </li>
        ))}
      </ul>
      <div className="row">
        {renamed.length > 1 && (
          <button type="button" className="primary" onClick={() => act(onSwap, renamed)}>
            Swap all {renamed.length}
          </button>
        )}
        {replaceable.length > 1 && (
          <button type="button" onClick={() => act(onReplace, replaceable)}>
            Replace all {replaceable.length}
          </button>
        )}
        <button type="button" className="link-button" onClick={onLeave}>
          Leave {strays.length === 1 ? 'it' : 'them'} as {strays.length === 1 ? 'it is' : 'they are'}
        </button>
      </div>
      {stuck.length > 0 && <p className="hint">There’s nothing on your lists of {stuck.map((what) => (what === 'creature' ? 'creatures' : 'loot')).join(' or ')} to replace {missing.length === 1 ? 'it' : 'them'} with yet.</p>}
      {isOther && <p className="hint">Prices, traps and tests stay as they were written too. Rerolling what’s in the rooms replaces everything that was made up.</p>}
    </div>
  );
}
