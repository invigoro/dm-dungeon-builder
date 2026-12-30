import { memo, type KeyboardEvent } from 'react';
import { KIND_NAMES, pinTitle, type Pin } from '../../engine/pins';
import { gridOf } from '../../engine/topology/grid';
import type { GridKind } from '../../engine/topology/topology';
import { useIcons } from '../../kit/icons';
import { pictureOf } from './pinLooks';
import { badgeReach } from './view';

interface PinsProps {
  pins: readonly Pin[];
  kind: GridKind;
  width: number;
  height: number;
  /** How large marks on the map are now, as `markSize` has it. */
  size: number;
  /** The pin picked out, or 0. */
  chosen: number;
  /** The pins that are being looked for, or null for all of them. The rest are faint. */
  found: ReadonlySet<number> | null;
  onOpen(id: number): void;
}

/** Every pin on the map. Each is a button, to reach from the keyboard; the map itself sees to the pointer. */
export const Pins = memo(function Pins({ pins, kind, width, height, size, chosen, found, onOpen }: PinsProps) {
  const icons = useIcons(pins.map(pictureOf));
  const grid = gridOf({ kind, width, height });
  const half = badgeReach(size);
  const picture = half * 0.8;
  return (
    <g className="pins">
      {pins.map((pin) => {
        const { x, y } = grid.centre(pin.cell);
        const icon = icons.get(pictureOf(pin));
        const onKeyDown = (event: KeyboardEvent) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          onOpen(pin.id);
        };
        return (
          <g
            key={pin.id}
            className={`pin ${pin.kind}${pin.id === chosen ? ' chosen' : ''}${found && !found.has(pin.id) ? ' faint' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={`${KIND_NAMES[pin.kind]}: ${pinTitle(pin)}`}
            aria-pressed={pin.id === chosen}
            transform={`translate(${x} ${y})`}
            // A click that came from a pointer has been seen to already.
            onClick={(event) => event.detail === 0 && onOpen(pin.id)}
            onKeyDown={onKeyDown}
          >
            <title>{pinTitle(pin)}</title>
            <rect x={-half} y={-half} width={half * 2} height={half * 2} rx={half * 0.35} />
            {icon && <g transform={`translate(${-picture} ${-picture}) scale(${picture / 256})`} dangerouslySetInnerHTML={{ __html: icon.body }} />}
          </g>
        );
      })}
    </g>
  );
});
