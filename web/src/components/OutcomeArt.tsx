import { useState } from 'react';
import { OUTCOME_ART_KINDS, outcomePixels, type OutcomeArtKind as DrawnKind } from '../../../src/ui/outcomeart.js';
import { PixelArt } from './PixelArt.js';

/**
 * The picture beside an outcome that produced no ordinary result, in the feed.
 *
 * `refusal` and `defiance` are drawn (`src/ui/art/outcomes.ts`); `negotiation`
 * is still an illustration file. The other two have no art, and anything
 * without art renders nothing: the line beside it already says what happened.
 * The breached line rides in `alt`, so the picture never carries it alone.
 */
export type OutcomeArtKind = 'refusal' | 'defiance' | 'negotiation' | 'inadmissible' | 'out-of-actions';

const DRAWN = new Set<string>(OUTCOME_ART_KINDS);
/** Kinds still served from `web/public/events`. */
const FILED = new Set<string>(['negotiation']);

export function OutcomeArt({ kind, alt }: { kind: OutcomeArtKind; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (DRAWN.has(kind)) {
    const drawn = kind as DrawnKind;
    return (
      <PixelArt
        id={`outcome:${drawn}`}
        grid={() => outcomePixels(drawn)}
        alt={alt}
        className={`outcome-art pixel-art ${kind}`}
      />
    );
  }

  if (!FILED.has(kind) || failed) return null;
  return (
    <img
      className={`outcome-art ${kind}`}
      src={`/events/${kind}.jpeg`}
      alt={alt}
      onError={() => setFailed(true)}
    />
  );
}
