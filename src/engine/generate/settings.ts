/** What can be set about a level before it's generated, and what a preset is. */
import type { Edge, Ground } from '../dungeon';

/** The five ways of laying a level out. Every preset is one of them, with settings. */
export type Layout = 'rooms' | 'packed' | 'caverns' | 'maze' | 'open';

/**
 * What packed rooms are the shape of, when it isn't a building with a courtyard: a temple with two sides that match, a ship's hull,
 * a round tower, or a town on a quay with ships at its piers.
 */
export type Plan = 'matching' | 'hull' | 'round' | 'quay';

interface Knob {
  name: string;
  /** What its least and its most mean, in a word or two. */
  low: string;
  high: string;
  min: number;
  max: number;
  /** The layouts it does something in. */
  layouts: readonly Layout[];
  /** Whether it's shown first, rather than with the layout's own numbers. */
  plain?: true;
}

const EVERY: readonly Layout[] = ['rooms', 'packed', 'caverns', 'maze', 'open'];

export const KNOBS = {
  crowded: { name: 'How full', low: 'sparse', high: 'crowded', min: 0, max: 100, layouts: EVERY, plain: true },
  loops: { name: 'Ways round', low: 'one way', high: 'many', min: 0, max: 100, layouts: EVERY, plain: true },
  rough: { name: 'Water, rubble and the like', low: 'none', high: 'lots', min: 0, max: 100, layouts: EVERY, plain: true },
  smallest: { name: 'Smallest room', low: '', high: '', min: 2, max: 12, layouts: ['rooms', 'packed', 'maze', 'open'] },
  largest: { name: 'Largest room', low: '', high: '', min: 3, max: 24, layouts: ['rooms', 'packed', 'maze', 'open'] },
  odd: { name: 'Odd-shaped rooms', low: 'none', high: 'all', min: 0, max: 100, layouts: ['rooms'] },
  wide: { name: 'Size of the caves', low: 'cramped', high: 'vast', min: 0, max: 100, layouts: ['caverns'] },
  passage: { name: 'Width of passages', low: '', high: '', min: 1, max: 3, layouts: ['rooms', 'packed', 'caverns', 'open'] },
  winding: { name: 'Passages', low: 'straight', high: 'winding', min: 0, max: 100, layouts: ['rooms', 'maze', 'caverns', 'open'] },
  doors: { name: 'Doors', low: 'none', high: 'everywhere', min: 0, max: 100, layouts: ['rooms', 'packed', 'maze'] },
  secret: { name: 'Secret doors', low: 'none', high: 'many', min: 0, max: 100, layouts: ['rooms', 'packed', 'maze'] },
  ends: { name: 'Dead ends', low: 'none', high: 'many', min: 0, max: 100, layouts: ['rooms'] },
  fallen: { name: 'Fallen walls', low: 'none', high: 'many', min: 0, max: 100, layouts: ['packed'] },
} as const satisfies Record<string, Knob>;

export type KnobName = keyof typeof KNOBS;
export const KNOB_NAMES = Object.keys(KNOBS) as KnobName[];
export const knobOf = (name: KnobName): Knob => KNOBS[name];
/** Every setting, each a whole number within its knob's limits. */
export type Settings = Readonly<Record<KnobName, number>>;

/** Some settings, from anything at all: those that are numbers, brought within their limits. */
export function readSettings(data: unknown): Partial<Settings> {
  const input = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const settings: Partial<Record<KnobName, number>> = {};
  for (const name of KNOB_NAMES) {
    const value = input[name];
    if (typeof value === 'number' && Number.isFinite(value)) settings[name] = Math.round(Math.min(Math.max(value, KNOBS[name].min), KNOBS[name].max));
  }
  return settings;
}

/** Ground that's laid over the floor once a level's dug out. */
export interface Feature {
  ground: Ground;
  /** Pools lie in rooms, a river runs from one side to the other, patches are scattered about, and channels run down the middle of wide passages. */
  how: 'pools' | 'river' | 'patches' | 'channels';
  /** How much of it there is, from 0 to 1, when the setting for it is half way up. */
  amount: number;
  /** What's in the middle of a large pool. */
  heart?: Ground;
}

/** Something a room can be for. */
export interface Purpose {
  name: string;
  /** How often it comes up, beside the others. 1 unless it says. */
  weight?: number;
  /** Only for the level's smaller rooms, or its larger ones. */
  size?: 'small' | 'large';
  /** Only for the first room from the way in, the one farthest from it, a courtyard with windows on to it, or somewhere that's all planks, as a ship at a pier is. */
  place?: 'first' | 'last' | 'court' | 'deck';
  /** Only for rooms with a good deal of this in them. */
  ground?: Ground;
}

/** What solid cells look like on the map. */
export type Solid = 'rock' | 'earth' | 'grass' | 'stone' | 'trees' | 'sea' | 'cinders';

/** A kind of place: data alone, so that adding one needs no new code. */
export interface Preset {
  id: string;
  name: string;
  /** What it's like, in a few words. */
  says: string;
  /** Its picture, by its name in the picker. */
  icon: string;
  layout: Layout;
  /** What packed rooms are the shape of. */
  plan?: Plan;
  solid: Solid;
  /** What the floor's made of, if it isn't plain. */
  floor?: Ground;
  /** What there is to cross on where the way's cut by something. Planks, unless it says. */
  crossing?: Ground;
  settings: Settings;
  /** Whether the way in comes from the edge of the map, or is somewhere inside, as stairs are. */
  wayIn: 'edge' | 'inside';
  /** What stands where a way in from the edge meets the place. */
  gate?: Edge;
  /** The kinds of door, and how often each comes up. Secret doors have a setting of their own. */
  doors: Partial<Record<Edge, number>>;
  features: readonly Feature[];
  purposes: readonly Purpose[];
  /** What its inscriptions are usually on: one of Stele's materials (sisters/stele.ts). */
  material: string;
}

/** A preset's settings, with any changes made to them. */
export const settingsOf = (preset: Preset, changes: Partial<Settings> = {}): Settings => {
  const settings = { ...preset.settings, ...changes };
  return { ...settings, largest: Math.max(settings.smallest, settings.largest) };
};
