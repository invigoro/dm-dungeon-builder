import { useId, useState } from 'react';
import { newId } from '../../engine/dungeon';
import { isAlike, type Making, type OwnPlace } from '../../engine/ownPlaces';
import { longest } from '../../engine/pins';
import { OwnPlaceFields } from '../OwnPlaceFields';
import { ownPlaces } from '../ownPlaces';

interface KeepPlaceProps {
  /** What the next reroll makes, and fills it with. */
  making: Making;
  /** Which of the game master's own that is, or was before it was changed. */
  own: OwnPlace | null;
  /** Says which it is from now on, by its id, or '' for none of them. */
  onOwn(id: string): void;
}

/** Keeping how a level's made as a kind of place of the game master's own, and changing one that's been kept. */
export function KeepPlace({ making, own, onOwn }: KeepPlaceProps) {
  const id = useId();
  const [name, setName] = useState('');
  const { keeping } = ownPlaces.use();
  function keep(name: string) {
    const id = newId();
    ownPlaces.write({ id, name: name.slice(0, longest('name')), ...making });
    onOwn(id);
    setName('');
  }
  return (
    <details>
      <summary>{own ? 'A place of your own' : 'Make it a place of your own'}</summary>
      <div className="side-panel">
        {keeping === 'blocked' && <p className="warning">This browser won’t keep it, so it’ll last only until you close the page.</p>}
        {own ? (
          <>
            {!isAlike(own, making) && (
              <>
                <p className="hint">You’ve changed how it’s made since you kept it.</p>
                <div className="row">
                  <button type="button" onClick={() => ownPlaces.write({ ...own, ...making })}>
                    Keep the changes
                  </button>
                  <button type="button" onClick={() => keep(`${own.name.trim() || 'Unnamed place'}, changed`)}>
                    Add it as another
                  </button>
                </div>
              </>
            )}
            <OwnPlaceFields key={own.id} own={own} onRemoved={() => onOwn('')} />
          </>
        ) : (
          <form
            className="field"
            onSubmit={(event) => {
              event.preventDefault();
              if (name.trim()) keep(name.trim());
            }}
          >
            <label htmlFor={`${id}-name`}>What to call it</label>
            <div className="row">
              <input id={`${id}-name`} value={name} maxLength={longest('name')} placeholder="Flooded mine" onChange={(event) => setName(event.target.value)} />
              <button type="submit" disabled={!name.trim()}>
                Add it to your places
              </button>
            </div>
          </form>
        )}
        <p className="hint">
          It has the settings above, and {own ? 'how it’s' : 'how this level’s'} filled: like what, and with how much. You can choose it for any level, or a new dungeon.
        </p>
      </div>
    </details>
  );
}
