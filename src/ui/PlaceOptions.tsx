import type { Place } from './ownPlaces';

/** The kinds of place, for a list to choose from: the site's, and then any that are the game master's own. */
export function PlaceOptions({ places }: { places: readonly Place[] }) {
  const option = ({ key, name }: Place) => (
    <option key={key} value={key}>
      {name}
    </option>
  );
  const own = places.filter((place) => place.own);
  return (
    <>
      {places.filter((place) => !place.own).map(option)}
      {own.length > 0 && <optgroup label="Yours">{own.map(option)}</optgroup>}
    </>
  );
}
