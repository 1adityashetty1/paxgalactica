/**
 * A very small painter for the game's pixel art.
 *
 * Pure and DOM-free, so every picture is a value the suite can check: a grid of
 * colours, `null` where nothing is drawn. Components turn a grid into an image
 * (`web/src/components/PixelArt.tsx`); `scripts/render-art.mjs` turns it into a
 * PNG for review.
 */

/** Rows of colours. `null` is transparent. */
export type Grid = (string | null)[][];

/** A horizontal run of one colour, which is what a renderer wants. */
export interface PixelRun {
  x: number;
  y: number;
  width: number;
  colour: string;
}

/** A grid with every cell drawn, which a full-frame scene is. */
export type Scene = string[][];

export function blank(w: number, h: number, fill: string): Scene;
export function blank(w: number, h: number, fill: string | null): Grid;
export function blank(w: number, h: number, fill: string | null): Grid {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}

/** Set one pixel; anything off the grid is ignored. */
export function put(g: Grid, x: number, y: number, c: string): void {
  const row = g[y];
  if (!row || x < 0 || x >= row.length) return;
  row[x] = c;
}

/** Fill the rectangle from (x0, y0) to (x1, y1), both inclusive. */
export function rect(g: Grid, x0: number, y0: number, x1: number, y1: number, c: string): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(g, x, y, c);
}

/**
 * A filled disc. A pixel is in when `dx² + dy² <= limit`; the default,
 * `r² + r`, rounds the edge outward so a small disc is round rather than a
 * diamond.
 */
export function disc(g: Grid, cx: number, cy: number, r: number, c: string, limit = r * r + r): void {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= limit) put(g, x, y, c);
    }
  }
}

/**
 * The pixels along a polyline, segment by segment, every `step`th one. Each
 * segment is sampled at its longer axis, so a line never has gaps; shared
 * corners appear twice, which a caller painting a single colour never notices.
 */
export function trace(points: readonly (readonly [number, number])[], step = 1): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i]!;
    const [x1, y1] = points[i + 1]!;
    const steps = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let st = 0; st <= steps; st += step) {
      out.push([Math.round(x0 + ((x1 - x0) * st) / steps), Math.round(y0 + ((y1 - y0) * st) / steps)]);
    }
  }
  return out;
}

/** Paint a character stencil at (x0, y0), one colour per code; codes not given are skipped. */
export function stamp(
  g: Grid,
  sprite: readonly string[],
  x0: number,
  y0: number,
  colours: Readonly<Record<string, string>>,
  mirror = false,
): void {
  const width = sprite[0]?.length ?? 0;
  sprite.forEach((row, dy) => {
    [...row].forEach((ch, dx) => {
      const c = colours[ch];
      if (c) put(g, mirror ? x0 + (width - 1 - dx) : x0 + dx, y0 + dy, c);
    });
  });
}

/** Copy every drawn pixel of `src` onto `g` at (x0, y0). */
export function overlay(g: Grid, src: Grid, x0: number, y0: number): void {
  src.forEach((row, dy) => row.forEach((c, dx) => {
    if (c) put(g, x0 + dx, y0 + dy, c);
  }));
}

/** A grid as horizontal runs, skipping transparent cells. */
export function toRuns(g: Grid): PixelRun[] {
  const runs: PixelRun[] = [];
  g.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const colour = row[x];
      let width = 1;
      while (x + width < row.length && row[x + width] === colour) width += 1;
      if (colour) runs.push({ x, y, width, colour });
      x += width;
    }
  });
  return runs;
}

/** Cache a pure drawing by key, so a picture is computed once per session. */
export function memo<K, V>(draw: (k: K) => V): (k: K) => V {
  const cache = new Map<K, V>();
  return (k) => {
    let v = cache.get(k);
    if (v === undefined) {
      v = draw(k);
      cache.set(k, v);
    }
    return v;
  };
}
