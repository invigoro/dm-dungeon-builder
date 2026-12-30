/** How each kind of pin looks: its picture here, and its colour in style.css, under its own name. */
import { detailsOf, PIN_KINDS, type Pin, type PinKind, type WayKind } from '../../engine/pins';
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
const WAY_ICONS: Record<WayKind, string> = { stairs: KIND_ICONS.way, ladder: 'ladder', shaft: 'well', trapdoor: 'floor-hatch', portal: 'magic-portal' };

/** A pin's picture: its own, or its kind's. */
export const pictureOf = (pin: Pin) => pin.icon || (pin.kind === 'way' ? WAY_ICONS[detailsOf(pin, 'way').how] : KIND_ICONS[pin.kind]);
/** Every kind's picture, to credit wherever they're all on show. */
export const KIND_PICTURES: readonly string[] = PIN_KINDS.map((kind) => KIND_ICONS[kind]);

/** A pin as it's drawn on the map, beside its name in a list; or a kind of pin. */
export function Badge({ of }: { of: Pin | PinKind }) {
  const [kind, picture] = typeof of === 'string' ? [of, KIND_ICONS[of]] : [of.kind, pictureOf(of)];
  return (
    <span className={`badge ${kind}`} aria-hidden="true">
      <span className="icon-thumb" style={iconMask(picture)} />
    </span>
  );
}
