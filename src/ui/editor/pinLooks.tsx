/** How each kind of pin looks: its picture here, and its colour in style.css, under its own name. */
import { PIN_KINDS, type Pin, type PinKind } from '../../engine/pins';
import { iconMask } from '../IconPicker';

const KIND_ICONS: Record<PinKind, string> = {
  encounter: 'crossed-swords',
  trap: 'wolf-trap',
  challenge: 'jump-across',
  puzzle: 'puzzle',
  inscription: 'wax-tablet',
  loot: 'locked-chest',
  character: 'cowled',
  feature: 'water-fountain',
  way: 'stairs',
  note: 'quill-ink',
};

/** A pin's picture: its own, or its kind's. */
export const pictureOf = ({ kind, icon }: Pick<Pin, 'kind' | 'icon'>) => icon || KIND_ICONS[kind];
/** Every kind's picture, to credit wherever they're all on show. */
export const KIND_PICTURES: readonly string[] = PIN_KINDS.map((kind) => KIND_ICONS[kind]);

/** A pin as it's drawn on the map, beside its name in a list. */
export function Badge({ kind, icon = '' }: { kind: PinKind; icon?: string }) {
  return (
    <span className={`badge ${kind}`} aria-hidden="true">
      <span className="icon-thumb" style={iconMask(pictureOf({ kind, icon }))} />
    </span>
  );
}
