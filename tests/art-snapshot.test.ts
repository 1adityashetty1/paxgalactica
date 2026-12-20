import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OUTCOME_ART_KINDS, RIM_ART_KINDS, outcomePixels, rimEventPixels } from '../src/ui/outcomeart.js';
import { worldPixels } from '../src/ui/worlds.js';
import { BATTLESHIP_GLYPH, ESCORT_GLYPH, rasterise } from '../src/ui/glyphs.js';
import { unitIcon, unitSprite } from '../src/ui/art/units.js';
import { HULL_CLASSES } from '../src/domain/hulls.js';
import { WORLD_TYPES } from '../src/domain/state.js';

/**
 * Every approved picture, pinned pixel for pixel.
 *
 * The art was approved by eye, so a refactor of the code that draws it must
 * not move a single pixel. A scene that is redrawn on purpose is re-recorded
 * with `ART_SNAPSHOT_RECORD=1`, after the redraw has been approved.
 */
const FILE = new URL('./fixtures/art-snapshot.json', import.meta.url);

const hash = (grid: readonly (readonly (string | boolean | null)[])[]): string =>
  createHash('sha256').update(grid.map((row) => row.map((c) => String(c)).join(',')).join('\n')).digest('hex').slice(0, 16);

function current(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of OUTCOME_ART_KINDS) out[`outcome:${k}`] = hash(outcomePixels(k));
  for (const k of RIM_ART_KINDS) out[`rim:${k}`] = hash(rimEventPixels(k));
  for (const t of WORLD_TYPES) out[`world:${t}`] = hash(worldPixels(t));
  for (const size of [14, 16, 18, 26]) {
    out[`glyph:escort:${size}`] = hash(rasterise([ESCORT_GLYPH.hull, ...ESCORT_GLYPH.wings, ESCORT_GLYPH.drive], size));
    out[`glyph:battleship:${size}`] = hash(
      rasterise([BATTLESHIP_GLYPH.hull, BATTLESHIP_GLYPH.turret, BATTLESHIP_GLYPH.gun, BATTLESHIP_GLYPH.drive], size),
    );
  }
  // Ship sprites in a blue and a red, since a blue power's canopies are amber.
  for (const h of HULL_CLASSES) {
    for (const colour of ['#5fafd7', '#d75f5f']) out[`sprite:${h}:${colour}`] = hash(unitSprite(h, colour));
  }
  // Row icons, averaged down at the two sizes a 2x display asks for.
  for (const h of HULL_CLASSES) {
    for (const w of [24, 36]) out[`icon:${h}:${w}`] = hash(unitIcon(h, '#5fafd7', w));
  }
  return out;
}

describe('the approved art', () => {
  it('is unchanged, pixel for pixel', () => {
    const now = current();
    if (process.env.ART_SNAPSHOT_RECORD === '1' || !existsSync(FILE)) {
      writeFileSync(FILE, `${JSON.stringify(now, null, 2)}\n`);
    }
    expect(now).toEqual(JSON.parse(readFileSync(FILE, 'utf8')));
  });
});
