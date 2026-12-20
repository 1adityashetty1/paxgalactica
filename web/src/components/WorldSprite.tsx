import type { WorldType } from '../../../src/domain/state.js';
import { worldPixels } from '../../../src/ui/worlds.js';
import { worldTypeLabel } from '../../../src/ui/worldtext.js';
import { PixelArt } from './PixelArt.js';

export { worldTypeLabel };

/** A world's face (`src/ui/worlds.ts`), about `size` CSS pixels across. */
export function WorldSprite({ type, size = 96 }: { type: WorldType; size?: number }) {
  return (
    <PixelArt
      id={`world:${type}`}
      grid={() => worldPixels(type)}
      alt={worldTypeLabel(type)}
      className="world-sprite"
      size={size}
    />
  );
}
