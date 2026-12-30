import { useId, useState } from 'react';
import { longest } from '../engine/pins';
import type { OwnPlace } from '../engine/ownPlaces';
import { ownPlaces } from './ownPlaces';

/** What one of the game master's own kinds of place is called, and a way to be rid of it. */
export function OwnPlaceFields({ own, onRemoved }: { own: OwnPlace; onRemoved(): void }) {
  const id = useId();
  const [removing, setRemoving] = useState(false);
  return (
    <>
      <div className="field">
        <label htmlFor={`${id}-name`}>What you call it</label>
        <input id={`${id}-name`} value={own.name} maxLength={longest('name')} placeholder="Flooded mine" onChange={(event) => ownPlaces.write({ ...own, name: event.target.value })} />
      </div>
      <div className="row">
        {removing ? (
          <>
            <button
              type="button"
              onClick={() => {
                void ownPlaces.drop(own.id);
                onRemoved();
              }}
            >
              Remove for good
            </button>
            <button type="button" onClick={() => setRemoving(false)}>
              Keep it
            </button>
            <span className="hint">Dungeons that were made with it stay as they are.</span>
          </>
        ) : (
          <button type="button" className="link-button" onClick={() => setRemoving(true)}>
            Remove it from your places
          </button>
        )}
      </div>
    </>
  );
}
