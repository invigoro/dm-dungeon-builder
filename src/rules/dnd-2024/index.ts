/** D&D's 2024 rules, as far as they're free to use: the System Reference Document 5.2.1. */
import type { Ruleset } from '../../engine/rules';
import { edition, magicFrom, monstersFrom } from '../dnd';
import { in2024 } from '../renamed';
import { BANDS } from './bands';
import { CREATURES } from './creatures';
import { MAGIC } from './magic';

/** The document itself, open at a page. */
const page = (number: number) => `https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=${number}`;

export const rules: Ruleset = edition({
  id: 'dnd-2024',
  source: 'SRD 5.2.1',
  about: 'Creatures and magic items are from SRD 5.2.1, the 2024 rules, and so are what those items are worth and how hard an encounter is.',
  monsters: monstersFrom(CREATURES, page),
  bands: BANDS,
  magic: magicFrom(MAGIC, page),
  instead: in2024,
});
