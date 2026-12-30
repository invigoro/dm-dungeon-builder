import { useId, useState, type ReactNode } from 'react';
import { LARGEST, SIZES, SMALLEST } from '../engine/dungeon';

export interface Size {
  width: number;
  height: number;
}

interface SizePickerProps {
  /** Another level's size, to offer first. */
  same?: Size;
  /** What it's counted in. */
  cells: 'squares' | 'hexes';
  /** The size, whenever it changes, or null while it isn't one a level can be. */
  onPick(size: Size | null): void;
  /** What goes on the end of its line. */
  children?: ReactNode;
}

const SAME = -1;
const OWN = 0;

/** How big a level is: a named size, the size of another, or the game master's own. It starts on the first it offers. */
export function SizePicker({ same, cells, onPick, children }: SizePickerProps) {
  const id = useId();
  const [size, setSize] = useState(same ? SAME : SIZES[0].size);
  const [own, setOwn] = useState({ width: '40', height: '25' });
  const sizeOf = (size: number, own: { width: string; height: string }): Size | null => {
    const picked = size === SAME ? same! : size === OWN ? { width: Number(own.width), height: Number(own.height) } : { width: size, height: size };
    return [picked.width, picked.height].every((each) => Number.isInteger(each) && each >= SMALLEST && each <= LARGEST) ? picked : null;
  };
  const type = (change: Partial<typeof own>) => {
    const next = { ...own, ...change };
    setOwn(next);
    onPick(sizeOf(size, next));
  };
  return (
    <>
      <div className="row">
        <label htmlFor={`${id}-size`}>Size</label>
        <select
          id={`${id}-size`}
          value={size}
          onChange={(event) => {
            const next = Number(event.target.value);
            setSize(next);
            onPick(sizeOf(next, own));
          }}
        >
          {same && (
            <option value={SAME}>
              The same, {same.width} by {same.height}
            </option>
          )}
          {SIZES.map((each) => (
            <option key={each.size} value={each.size}>
              {each.name}, {each.size} by {each.size}
            </option>
          ))}
          <option value={OWN}>Your own</option>
        </select>
        {size === OWN && (
          <>
            <input type="number" aria-label="Width" min={SMALLEST} max={LARGEST} value={own.width} onChange={(event) => type({ width: event.target.value })} />
            by
            <input type="number" aria-label="Height" min={SMALLEST} max={LARGEST} value={own.height} onChange={(event) => type({ height: event.target.value })} />
          </>
        )}
        {children}
      </div>
      {!sizeOf(size, own) && (
        <p className="warning">
          A level is from {SMALLEST} to {LARGEST} {cells} each way.
        </p>
      )}
    </>
  );
}
