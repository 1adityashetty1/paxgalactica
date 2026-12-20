import type { BriefingEventView } from '../../../src/api/contract.js';
import { hasRimArt, rimEventPixels } from '../../../src/ui/outcomeart.js';
import { PixelArt } from './PixelArt.js';

/**
 * Something the Rim did on its own (item 124), as a card rather than a line.
 *
 * Surfaced the way a veto is: a veto is not missable because it is a picture in
 * the feed with its sentence under it, not a sentence in the log. An event gets
 * the same treatment — its own card after End Turn, and again in the briefing
 * so it is still there on a resumed campaign.
 *
 * **Two lines, and the plain one always shows.** The flavour line is a model's
 * rewording, attached after the fact and allowed to be absent; the plain line
 * is the reducer's own sentence and is what actually happened. The card reads
 * whole with either, and never shows the flavour without the fact beneath it.
 *
 * **Art only where it has been approved.** A kind without a vetted scene is
 * the text card alone.
 */
export function RimEventCard({
  event,
  compact = false,
}: {
  event: BriefingEventView;
  /** The briefing's version: no art slot, and the plain line alone once it is old news. */
  compact?: boolean;
}) {
  const tone = event.boon ? 'boon' : 'hazard';
  const until =
    event.untilTurn === null
      ? null
      : event.ongoing
        ? `in force through turn ${event.untilTurn}`
        : `until turn ${event.untilTurn}`;
  return (
    <div className={`rim-event ${tone}${compact ? ' compact' : ''}`} role="note">
      {!compact && <RimEventArt kind={event.kind} alt={`${event.title}: ${event.text}`} />}
      <div className="rim-event-head">
        <strong>{event.title}</strong>
        {event.where && <span className="muted"> · {event.where}</span>}
        {until && <span className="muted"> · {until}</span>}
      </div>
      {event.flavour && !(compact && event.ongoing) && (
        <p className="rim-event-flavour">{event.flavour}</p>
      )}
      <p className="rim-event-fact">{event.text}</p>
    </div>
  );
}

/** The event's scene (`src/ui/art/rim.ts`), or nothing for a kind without one. */
function RimEventArt({ kind, alt }: { kind: BriefingEventView['kind']; alt: string }) {
  if (!hasRimArt(kind)) return null;
  return <PixelArt id={`rim:${kind}`} grid={() => rimEventPixels(kind)} alt={alt} className="outcome-art pixel-art rim-art" />;
}
