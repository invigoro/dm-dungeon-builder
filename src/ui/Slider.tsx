import { useId } from 'react';

interface SliderProps {
  name: string;
  /** What its ends mean, for one from 0 to 100. Without them it shows its number. */
  low?: string;
  high?: string;
  min?: number;
  max?: number;
  value: number;
  onChange(value: number): void;
}

/** A setting from one end to the other. */
export function Slider({ name, low, high, min = 0, max = 100, value, onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="slider">
      <label htmlFor={id}>{name}</label>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <span className="hint">{low ? `${low} to ${high}` : value}</span>
    </div>
  );
}
