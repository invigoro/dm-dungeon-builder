/** Every kind of place there is to choose: the site's, and the game master's own, which are kept in this browser. */
import { useMemo } from 'react';
import type { Preset, Settings } from '../engine/generate/settings';
import { readOwnPlace, type OwnPlace } from '../engine/ownPlaces';
import { placeShelf } from '../kit/library';
import { aKindOf, PRESETS, presetOf } from '../presets';
import { listStore } from './lists';

export const ownPlaces = listStore<OwnPlace>(placeShelf, readOwnPlace, 'Unnamed place');

export interface Place {
  /** What tells it from the rest. */
  key: string;
  name: string;
  /** What it's like, in a few words. */
  says: string;
  preset: Preset;
  settings: Partial<Settings>;
  stock: OwnPlace['stock'];
  own: OwnPlace | null;
}

const SITES: readonly Place[] = PRESETS.map((preset) => ({ key: preset.id, name: preset.name, says: preset.says, preset, settings: {}, stock: { preset: preset.id, settings: {} }, own: null }));

/** One of the game master's own, or nothing if it's a kind that this version of the site hasn't got. */
export function placeFrom(own: OwnPlace): Place[] {
  const [preset, filled] = [presetOf(own.base), presetOf(own.stock.preset)];
  if (!preset) return [];
  const says = `yours: ${aKindOf(preset)}${filled && filled !== preset ? `, filled like ${aKindOf(filled)}` : ''}`;
  return [{ key: `own ${own.id}`, name: ownPlaces.nameOf(own), says, preset, settings: own.settings, stock: filled ? own.stock : { ...own.stock, preset: preset.id }, own }];
}

/** The site's kinds of place, and then the game master's own. */
export function usePlaces(): readonly Place[] {
  const { lists } = ownPlaces.use();
  return useMemo(() => [...SITES, ...lists.flatMap(placeFrom)], [lists]);
}
