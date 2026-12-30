/**
 * Links to Stele, which carves or inks text on to a weathered object. Its own code for them is
 * `src/share.ts`, in Stele. If it changes them, this has to change too, so check there first.
 */
import { pack, unpack } from '../kit/packing';
import { cutTo, fieldsOf, linkIn } from './links';

export const STELE = 'https://stele.invigoro.me/';

/** What it can write on, by the ids its links use. A letter runs on to more sheets, where an inscription shrinks to fit. */
export const MATERIALS: readonly { id: string; name: string; sheet?: true }[] = [
  { id: 'marble', name: 'Marble' },
  { id: 'sandstone', name: 'Sandstone' },
  { id: 'limestone', name: 'Limestone' },
  { id: 'granite', name: 'Granite' },
  { id: 'slate', name: 'Slate' },
  { id: 'clay', name: 'Clay tablet' },
  { id: 'bronze', name: 'Bronze plaque' },
  { id: 'wood', name: 'Wood' },
  { id: 'bark', name: 'Tree bark' },
  { id: 'paper', name: 'Paper', sheet: true },
  { id: 'parchment', name: 'Parchment', sheet: true },
  { id: 'papyrus', name: 'Papyrus', sheet: true },
  { id: 'hide', name: 'Hide' },
];

/** Ways to write, each a typeface there, or a script that brings its own. */
export const LETTERINGS: readonly { id: string; name: string; script?: true }[] = [
  { id: 'cinzel', name: 'Roman capitals' },
  { id: 'marcellus', name: 'Flared capitals' },
  { id: 'uncial-antiqua', name: 'Medieval uncial' },
  { id: 'unifrakturmaguntia', name: 'Blackletter' },
  { id: 'fondamento', name: 'Scribe’s italic' },
  { id: 'im-fell-english', name: 'Early print' },
  { id: 'cedarville-cursive', name: 'Neat hand' },
  { id: 'homemade-apple', name: 'Hurried hand' },
  { id: 'zeyada', name: 'Shaky scrawl' },
  { id: 'rock-salt', name: 'Daubed capitals' },
  { id: 'elder-futhark', name: 'Runes, Elder Futhark', script: true },
  { id: 'younger-futhark', name: 'Runes, Viking', script: true },
  { id: 'futhorc', name: 'Runes, Anglo-Saxon', script: true },
  { id: 'cuneiform', name: 'Cuneiform', script: true },
];
const SCRIPT_FACES: Readonly<Record<string, string>> = { cuneiform: 'noto-sans-cuneiform' };

export interface Inscription {
  words: string;
  /** One of MATERIALS, by its id. */
  material: string;
  /** One of LETTERINGS, by its id, or '' for the material's usual one. */
  lettering: string;
}

/** The most it takes in one inscription. */
const LONGEST = 4000;

/** A link that opens an inscription in Stele, already carved. With no words yet, it opens on the material's own sample. */
export async function steleLink({ words, material, lettering }: Inscription): Promise<string> {
  const { id: medium, sheet } = MATERIALS.find(({ id }) => id === material) ?? MATERIALS[0];
  // Clay's own lettering is cuneiform.
  const { id, script } = LETTERINGS.find(({ id }) => id === (lettering || (medium === 'clay' ? 'cuneiform' : ''))) ?? {};
  const face = script ? { script: id, font: SCRIPT_FACES[id!] ?? 'noto-sans-runic' } : id ? { font: id } : {};
  const text = cutTo(words, LONGEST);
  const block = { id: 'main', kind: 'text', role: 'main', text, ...face, ...(sheet && { flow: true }) };
  return `${STELE}#s=${await pack({ v: 1, medium, ...(text !== '' && { textEdited: true, blocks: [block] }) })}`;
}

/** What a link from Stele holds, or null if some text hasn't got one. Its lettering is '' if it isn't one that's offered here. */
export async function readSteleLink(text: string): Promise<(Inscription & { link: string }) | null> {
  const link = linkIn(text, STELE);
  const [, packed] = link?.match(/#s=([\w-]+)$/) ?? [];
  if (!link || !packed) return null;
  const settings = fieldsOf(await unpack(packed));
  const material = MATERIALS.find(({ id }) => id === settings?.medium)?.id;
  if (!settings || !material) return null;
  const blocks = (Array.isArray(settings.blocks) ? settings.blocks : [])
    .map(fieldsOf)
    .filter((block) => block !== null)
    .filter((block) => block.kind === 'text' && typeof block.text === 'string');
  const main = blocks.find((block) => block.role === 'main') ?? blocks[0];
  const wanted = typeof main?.script === 'string' && main.script !== 'latin' ? main.script : main?.font;
  return {
    link,
    words: blocks
      .map((block) => (block.text as string).trim())
      .join('\n\n')
      .slice(0, LONGEST),
    material,
    lettering: LETTERINGS.find(({ id }) => id === wanted)?.id ?? '',
  };
}
