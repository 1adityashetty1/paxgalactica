import { blank, disc, put, rect, trace, type Scene } from '../pixels.js';

/**
 * The two rulings a power's own institutions make, as 64×36 scenes: a refusal
 * stops the order, a defiance lets it go out and charges dissent for it.
 */

export const OUTCOME_W = 64;
export const OUTCOME_H = 36;

const VOID = '#0b0f14';
const DESK_DARK = '#1a212b';
const DESK = '#2b3440';
const DESK_LIT = '#3a4552';
const PAPER = '#cbc4b4';
const PAPER_LIT = '#e4ded1';
const INK = '#2f3640';
const INK_PALE = '#6d7480';
const SEAL = '#b3372e';
const SEAL_DARK = '#7a2620';
const CHART_BG = '#131a23';
const GRID = '#1f2833';
const AXIS = '#48525f';
/** The face on the axis. Warm, so it reads as a mood and not as a datum. */
const MOOD = '#c9a227';

const scene = (): Scene => blank(OUTCOME_W, OUTCOME_H, VOID);

/**
 * REFUSAL — the order, stamped. `submitAction` stages nothing on a refusal: the
 * order existed, was put in front of somebody, and came back marked.
 */
export function refusal(): Scene {
  const g = scene();

  // The desk it is lying on.
  rect(g, 0, 0, OUTCOME_W - 1, OUTCOME_H - 1, DESK_DARK);
  rect(g, 0, 26, OUTCOME_W - 1, OUTCOME_H - 1, DESK);
  rect(g, 0, 26, OUTCOME_W - 1, 26, DESK_LIT);

  // The page, with a shadow under it so it sits on something.
  rect(g, 18, 4, 48, 34, VOID);
  rect(g, 16, 2, 46, 32, PAPER);
  rect(g, 16, 2, 46, 2, PAPER_LIT);
  rect(g, 16, 2, 16, 32, PAPER_LIT);

  // Letterhead: a heavy rule, a title block and a rule across the page.
  rect(g, 20, 6, 38, 8, INK);
  rect(g, 20, 10, 42, 10, INK_PALE);
  rect(g, 16, 12, 46, 12, INK);

  // Body text, with a paragraph break.
  for (const [y, x1] of [[15, 41], [17, 43], [19, 38], [23, 42], [25, 40], [27, 33]] as const) {
    rect(g, 20, y, x1, y, INK_PALE);
  }

  // An unsigned signature line, and the seal.
  rect(g, 20, 29, 27, 30, INK_PALE);
  rect(g, 37, 26, 43, 31, SEAL_DARK);
  rect(g, 38, 27, 42, 30, SEAL);
  rect(g, 39, 28, 41, 29, SEAL_DARK);

  // The stamp: a band driven across the page and off both edges, stepped
  // because a stamp is never put down square. Flat with dark edges — a lighter
  // core makes it read as a rod lying on the page.
  for (let x = 10; x <= 54; x++) {
    const y = 24 - Math.floor((x - 10) * 0.28);
    rect(g, x, y, x, y + 3, SEAL);
    put(g, x, y, SEAL_DARK);
    put(g, x, y + 3, SEAL_DARK);
    // Where the impression skipped, the page (or desk) shows through.
    if (x % 11 === 3) {
      put(g, x, y + 1, x >= 16 && x <= 46 ? PAPER : DESK);
      put(g, x + 1, y + 2, x + 1 >= 16 && x + 1 <= 46 ? PAPER : DESK);
    }
  }
  return g;
}

/**
 * DEFIANCE — a line falling off a chart, under a smile at the top of the axis:
 * what is falling is how the power's own people feel about its leader. No
 * arrowhead; at this size any head reads as a blob, so the line runs off the
 * edge instead.
 */
export function defiance(): Scene {
  const g = scene();
  rect(g, 0, 0, OUTCOME_W - 1, OUTCOME_H - 1, CHART_BG);

  // The face labelling the top of the axis, with a curved mouth.
  const fx = 6;
  const fy = 8;
  disc(g, fx, fy, 4, MOOD, 17);
  put(g, fx - 2, fy - 2, CHART_BG);
  put(g, fx + 2, fy - 2, CHART_BG);
  put(g, fx - 2, fy + 1, CHART_BG);
  rect(g, fx - 1, fy + 2, fx + 1, fy + 2, CHART_BG);
  put(g, fx + 2, fy + 1, CHART_BG);

  // Gridlines, then axes; ticks only below the face.
  for (let y = 5; y <= 29; y += 6) rect(g, 13, y, 61, y, GRID);
  for (let x = 13; x <= 61; x += 9) rect(g, x, 3, x, 31, GRID);
  rect(g, 11, 3, 12, 32, AXIS);
  rect(g, 11, 31, 61, 32, AXIS);
  for (const y of [17, 23, 29]) rect(g, 9, y, 10, y, AXIS);

  // The line, two pixels thick: high at the left, ragged, off the bottom right.
  const points = [[14, 7], [19, 6], [25, 9], [30, 8], [35, 13], [40, 12], [45, 18], [49, 22], [54, 25], [61, 29]] as const;
  for (const [x, y] of trace(points)) rect(g, x, y, x, y + 1, SEAL);
  return g;
}
