import { RIM_FORTUNES, type RimFortune } from '../domain/events.js';
import { defiance, OUTCOME_H, OUTCOME_W, refusal } from './art/outcomes.js';
import { RIM_SCENES } from './art/rim.js';
import { memo, toRuns, type PixelRun, type Scene } from './pixels.js';

/**
 * The game's 64×36 scenes: the two rulings a power's institutions make on its
 * leader's orders (`art/outcomes.ts`) and the Rim's random events
 * (`art/rim.ts`). Each function returns a fresh grid; the run lists a renderer
 * draws are cached.
 */

export { OUTCOME_H, OUTCOME_W };
export type OutcomeRun = PixelRun;

/** The rulings drawn as pixels. `negotiation` keeps its illustration file; the rest are text. */
export const OUTCOME_ART_KINDS = ['refusal', 'defiance'] as const;
export type OutcomeArtKind = (typeof OUTCOME_ART_KINDS)[number];

const SCENES: Readonly<Record<OutcomeArtKind, () => Scene>> = { refusal, defiance };

/** Random events with a scene: every fortune. Notoriety events have none yet. */
export const RIM_ART_KINDS = RIM_FORTUNES;
export type RimArtKind = RimFortune;

export function hasRimArt(kind: string): kind is RimArtKind {
  return (RIM_ART_KINDS as readonly string[]).includes(kind);
}

/** A ruling's scene, as a fresh grid. */
export const outcomePixels = (kind: OutcomeArtKind): Scene => SCENES[kind]();
/** A random event's scene, as a fresh grid. */
export const rimEventPixels = (kind: RimArtKind): Scene => RIM_SCENES[kind]();

export const outcomeRuns = memo((kind: OutcomeArtKind): PixelRun[] => toRuns(outcomePixels(kind)));
export const rimEventRuns = memo((kind: RimArtKind): PixelRun[] => toRuns(rimEventPixels(kind)));
