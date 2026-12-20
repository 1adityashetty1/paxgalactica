import { toRuns, type Grid } from '../../../src/ui/pixels.js';

/**
 * A pixel-art grid shown as one image.
 *
 * The grid is painted once onto a canvas at its native size and kept as a PNG
 * data URL per `id`; the browser scales it with `image-rendering: pixelated`.
 * That is one element where a field of SVG rects was hundreds, and it has no
 * hairline seams between rows at fractional zoom.
 *
 * `size`, when given, is the width in CSS pixels, snapped to a whole number of
 * device pixels per art pixel so no row comes out a pixel taller than the next.
 */
interface Painted {
  url: string;
  w: number;
  h: number;
}

const painted = new Map<string, Painted>();

function paint(id: string, grid: () => Grid): Painted | null {
  const hit = painted.get(id);
  if (hit) return hit;
  const g = grid();
  const h = g.length;
  const w = g[0]?.length ?? 0;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx || w === 0 || h === 0) return null;
  for (const r of toRuns(g)) {
    ctx.fillStyle = r.colour;
    ctx.fillRect(r.x, r.y, r.width, 1);
  }
  const out = { url: canvas.toDataURL('image/png'), w, h };
  painted.set(id, out);
  return out;
}

/** The width nearest `size` that is a whole number (at least one) of device pixels per art pixel. */
export function snapWidth(size: number, native: number, dpr: number): number {
  return (Math.max(1, Math.round((size * dpr) / native)) * native) / dpr;
}

export function PixelArt({
  id,
  grid,
  alt,
  className,
  size,
}: {
  /** Cache key: one per distinct picture. */
  id: string;
  /** Called only the first time `id` is drawn. */
  grid: () => Grid;
  alt: string;
  className?: string;
  size?: number;
}) {
  const art = paint(id, grid);
  if (!art) return null;
  const width = size === undefined ? undefined : snapWidth(size, art.w, window.devicePixelRatio || 1);
  return (
    <img
      className={className}
      src={art.url}
      alt={alt}
      width={width}
      height={width === undefined ? undefined : (width * art.h) / art.w}
      draggable={false}
      style={{ imageRendering: 'pixelated' }}
    />
  );
}
