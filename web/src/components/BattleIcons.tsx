import { HULL_CLASSES, type HullClass, type ShipStack } from '../../../src/domain/hulls.js';
import { countUnits, say } from '../../../src/skin/lexicon.js';
import { NEUTRAL } from '../color.js';
import { UnitIcon } from './UnitSprite.js';
/**
 * Icons for the order of battle.
 *
 * Hull classes are their battle-screen sprites averaged down to row size
 * (`HullIcon`, `UnitIcon`), so a row and the stage show the same ship. They
 * were one-colour SVG outlines first, and five of the seven could not be told
 * apart at 12px once the sprites gave them real shapes; the averaged sprite
 * keeps the lit bay, the containers, the dish and the star.
 *
 * The garrison and the officer's insignia stay inline SVG in `currentColor`.
 * At 13-18px only a silhouette survives, so each is a shape whose outline is
 * already the thing: tracks with road wheels punched through them (holes cut
 * with `evenodd`, so the glyph survives any panel), and a star in a ring.
 */

interface IconProps {
  /** Square edge in px. 18 is the row size; smaller stops being legible. */
  size?: number;
  title?: string;
}

/**
 * A garrison: a tracked gun. Dug-in ground defence, not hulls.
 *
 * A tank rather than the towed field gun first tried, because tracks and a
 * turret survive being 16px across and a barrel-and-wheel does not.
 */
export function GarrisonIcon({ size = 18, title }: IconProps) {
  return (
    <svg
      className="ob-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      {/* Track run with four road wheels punched through it. */}
      <path
        fillRule="evenodd"
        d="M4 15.6 H20 A2.6 2.6 0 0 1 20 20.8 H4 A2.6 2.6 0 0 1 4 15.6 Z
           M3.5 18.2 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 Z
           M7.9 18.2 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 Z
           M12.3 18.2 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 Z
           M16.7 18.2 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 Z"
      />
      {/* Glacis and hull. */}
      <path d="M3.2 15.4 L21 15.4 L19.4 11 L5 11 Z" />
      {/* Turret and main gun. */}
      <rect x="8" y="7.2" width="8.4" height="4" rx="1.2" />
      <rect x="15.8" y="8.4" width="7.8" height="1.8" rx="0.5" />
    </svg>
  );
}

/**
 * A commander: a five-pointed star in a circle.
 *
 * The only glyph here that is not a machine, and deliberately **not a thing** —
 * a notional badge rather than an object. Everything else in this set earns its
 * legibility by being a silhouette of something real, which is the rule the
 * four failed passes above established. That rule is what made the two attempts
 * at drawing a *person* fail: face-on, a cap over a symmetric brim with the
 * badge cut out is unmistakably a **hut with a doorway** at any size worth
 * looking at, and in profile the cap survived at 110px and turned to mush at
 * the 13–18px it is actually used at, because the visor doing all the work is
 * the first thing to go.
 *
 * An insignia escapes the problem instead of solving it. A star in a ring is
 * not a picture of anything, so there is no object for a reader to fail to
 * recognise — it is read as *rank* the way a chevron or a pip is, by
 * convention, and conventions do not blur.
 *
 * The star is drawn as large as the ring allows, with its points touching the
 * ring's inner edge: at row size the gaps between the points are what keep it a
 * star rather than a blob, so the star gets the space and the ring stays thin.
 */
export function CommanderIcon({ size = 18, title }: IconProps) {
  return (
    <svg
      className="ob-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.7" />
      {/* A regular pentagram: outer radius 8.15, inner 0.382 of it. */}
      <path d="M12 3.85 L13.83 9.48 L19.75 9.48 L14.96 12.96 L16.79 18.59 L12 15.11 L7.21 18.59 L9.04 12.96 L4.25 9.48 L10.17 9.48 Z" />
    </svg>
  );
}

/**
 * The same insignia as a group inside an existing SVG, for the map.
 *
 * `CommanderIcon` is its own `<svg>` and cannot sit inside the map's. Drawn in
 * the map's units, and large on purpose — the viewBox is scaled to about 0.4x,
 * so anything under ~15 units is a smudge (the toll ring's lesson).
 */
export function CommanderMark({
  x,
  y,
  size = 16,
  color,
  title,
}: {
  x: number;
  y: number;
  size?: number;
  color: string;
  title: string;
}) {
  const k = size / 24;
  return (
    <g className="officer-mark" transform={`translate(${x - size / 2} ${y - size / 2}) scale(${k})`} color={color}>
      <title>{title}</title>
      <circle cx="12" cy="12" r="10.5" fill="var(--panel, #11151c)" />
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path
        fill="currentColor"
        d="M12 3.85 L13.83 9.48 L19.75 9.48 L14.96 12.96 L16.79 18.59 L12 15.11 L7.21 18.59 L9.04 12.96 L4.25 9.48 L10.17 9.48 Z"
      />
    </g>
  );
}

/**
 * The icon for a hull class: its battle sprite averaged down to row size, in
 * its power's colours (`UnitIcon`). One place, so a new class cannot be missed.
 */
export function HullIcon({ hull, colour, size = 18, title }: IconProps & { hull: HullClass; colour: string }) {
  return <UnitIcon kind={hull} colour={/^#[0-9a-f]{6}$/i.test(colour) ? colour : NEUTRAL} size={size} title={title} />;
}

/**
 * A composed force, as `<glyph> ×N` per class present.
 *
 * One renderer for the order of battle and the fleets panel, because a
 * squadron should read the same wherever it is shown — and because a class
 * added later has exactly one place to appear.
 */
export function StackGlyphs({
  stack,
  colour,
  size = 18,
  fallback,
}: {
  stack: ShipStack;
  /** The owner's colour, as a hex string: the icons are drawn in it. */
  colour: string;
  size?: number;
  /** Total hulls, drawn as battleships when the stack is empty — an old report. */
  fallback?: number;
}) {
  const classes = HULL_CLASSES.filter((h) => (stack[h] ?? 0) > 0);
  if (classes.length === 0) {
    if (!fallback || fallback <= 0) return null;
    return (
      <span className="ob-strength" title={say`${fallback} {units_alt}`}>
        <HullIcon hull="battleship" colour={colour} size={size} />
        <span className="ob-count">×{fallback}</span>
      </span>
    );
  }
  return (
    <>
      {classes.map((hull) => (
        <span
          key={hull}
          className="ob-strength"
          title={countUnits(hull, stack[hull] ?? 0)}
        >
          <HullIcon hull={hull} colour={colour} size={size} />
          <span className="ob-count">×{stack[hull]}</span>
        </span>
      ))}
    </>
  );
}
