import { HIGHEST_LEVEL, LARGEST_PARTY, type Party } from '../engine/rules';

const upTo = (most: number) =>
  Array.from({ length: most }, (_, i) => (
    <option key={i} value={i + 1}>
      {i + 1}
    </option>
  ));

/** Who a dungeon's for: "4 characters of level 3". */
export function PartyFields({ party, onChange }: { party: Party; onChange(party: Party): void }) {
  return (
    <>
      <select aria-label="How many characters" value={party.size} onChange={(event) => onChange({ ...party, size: Number(event.target.value) })}>
        {upTo(LARGEST_PARTY)}
      </select>
      <span>{party.size === 1 ? 'character' : 'characters'} of level</span>
      <select aria-label="Their level" value={party.level} onChange={(event) => onChange({ ...party, level: Number(event.target.value) })}>
        {upTo(HIGHEST_LEVEL)}
      </select>
    </>
  );
}
