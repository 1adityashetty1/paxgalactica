import { unitIcon, unitSprite } from '../../../src/ui/art/units.js';
import type { HullClass } from '../../../src/domain/hulls.js';
import { countUnits } from '../../../src/skin/lexicon.js';
import { PixelArt } from './PixelArt.js';

/**
 * A hull class as its battle-screen sprite, in its power's colours. Nosed
 * right; `facing="left"` mirrors it, so the two lines face each other.
 */
export function UnitSprite({
  kind,
  colour,
  count,
  facing = 'right',
  size = 48,
}: {
  kind: HullClass;
  colour: string;
  count: number;
  facing?: 'left' | 'right';
  size?: number;
}) {
  return (
    <PixelArt
      id={`unit:${kind}:${colour}`}
      grid={() => unitSprite(kind, colour)}
      alt={countUnits(kind, count)}
      size={size}
      className={facing === 'left' ? 'unit-sprite unit-left' : 'unit-sprite'}
    />
  );
}

/**
 * A hull class as a row icon: its sprite averaged down at the screen's own
 * pixel density, so it is drawn one to one.
 *
 * `size` is the row's icon size, the edge of the square the outline glyphs
 * filled. A ship is twice as long as it is high, so it is drawn half again as
 * wide as that square and a little lower than it, which keeps the row height
 * and gives the detail room: at 12 that is 18px wide, 36 screen pixels on a
 * 2x display.
 */
export function UnitIcon({ kind, colour, size = 18, title }: { kind: HullClass; colour: string; size?: number; title?: string }) {
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  const width = Math.max(2, Math.round((size * 1.5 * dpr) / 2) * 2);
  return (
    <PixelArt
      id={`unit-icon:${kind}:${colour}:${width}`}
      grid={() => unitIcon(kind, colour, width)}
      alt={title ?? ''}
      size={width / dpr}
      className="ob-icon unit-icon"
    />
  );
}
