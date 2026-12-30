/** D&D's 2014 rules, as far as they're free to use: the System Reference Document 5.1. */
import type { Ruleset } from '../../engine/rules';
import { edition, magicFrom, monstersFrom } from '../dnd';
import { in2014 } from '../renamed';
import { BANDS } from './bands';
import { CREATURES } from './creatures';
import { MAGIC } from './magic';

/** The document itself, open at a page. */
const page = (number: number) => `https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf#page=${number}`;

export const rules: Ruleset = edition({
  id: 'dnd-2014',
  source: 'SRD 5.1',
  about: 'Creatures and magic items are from SRD 5.1, the 2014 rules. Those say nothing about how hard an encounter is or what magic items are worth, so both are measured by SRD 5.2.1, the 2024 ones.',
  monsters: monstersFrom(CREATURES, page),
  bands: BANDS,
  magic: magicFrom(MAGIC, page),
  instead: in2014,
});
