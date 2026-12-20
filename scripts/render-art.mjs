import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePng } from './png.mjs';
import { OUTCOME_ART_KINDS, RIM_ART_KINDS, outcomePixels, rimEventPixels } from '../dist/ui/outcomeart.js';
import { worldPixels } from '../dist/ui/worlds.js';
import { battleshipStencil, escortStencil } from '../dist/ui/glyphs.js';
import { unitSprite } from '../dist/ui/art/units.js';
import { HULL_CLASSES } from '../dist/domain/hulls.js';
import { WORLD_TYPES } from '../dist/domain/state.js';

/**
 * Every piece of pixel art in the game, as PNGs and one contact sheet, for
 * review by eye — the only test of whether a picture reads.
 *
 *   pnpm -s build && node scripts/render-art.mjs [outDir]
 *
 * Writes `<name>@1x.png` and `<name>@6x.png` for each scene, world and ship
 * stencil, and `index.html` laying them out at feed size and magnified.
 */
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = process.argv[2] ?? join(ROOT, 'dist', 'art');
mkdirSync(OUT, { recursive: true });

const stencil = (rows) => rows.map((row) => [...row].map((ch) => (ch === '.' ? null : ch === 'D' ? '#e8b33a' : ch === 'w' ? '#4b5462' : '#b3bdca')));

const items = [
  ...OUTCOME_ART_KINDS.map((k) => ['outcome', k, outcomePixels(k)]),
  ...RIM_ART_KINDS.map((k) => ['rim', k, rimEventPixels(k)]),
  ...WORLD_TYPES.map((t) => ['world', t, worldPixels(t)]),
  ...[14, 16].map((n) => ['ship', `escort-${n}`, stencil(escortStencil(n))]),
  ['ship', 'battleship-26', stencil(battleshipStencil(26))],
  ...HULL_CLASSES.flatMap((h) => ['#5fafd7', '#d75f5f'].map((c) => ['sprite', `${h}-${c.slice(1)}`, unitSprite(h, c)])),
];

const cards = [];
for (const [group, name, grid] of items) {
  const w = grid[0].length;
  const h = grid.length;
  const file = `${group}-${name}`;
  writeFileSync(join(OUT, `${file}@1x.png`), encodePng(grid, w, h));
  writeFileSync(join(OUT, `${file}@6x.png`), encodePng(grid, w * 6, h * 6));
  const feed = group === 'world' ? 96 : group === 'ship' ? w * 3 : 192;
  cards.push(`<figure><figcaption>${group} · ${name} <small>${w}×${h}</small></figcaption>
<img src="${file}@1x.png" width="${feed}"><img src="${file}@6x.png" width="${w * 6}"></figure>`);
}

writeFileSync(join(OUT, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Pax Galactica art</title>
<style>body{background:#0b0f14;color:#c9d1d9;font:13px system-ui;margin:24px}
figure{display:inline-flex;flex-direction:column;gap:6px;margin:0 24px 28px 0;vertical-align:top}
img{image-rendering:pixelated;border:1px solid #2b3440}small{color:#6d7480}</style>
${cards.join('\n')}`);
console.log(`Wrote ${items.length} pictures to ${OUT}`);
