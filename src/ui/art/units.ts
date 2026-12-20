import type { HullClass } from '../../domain/hulls.js';
import { rasterise, type Polygon } from '../glyphs.js';
import { blank, trace, type Grid } from '../pixels.js';

/**
 * Each hull class as a shaded pixel sprite, side on and nosed right, for the
 * battle screen. 48×24, one frame for every class.
 *
 * Each ship is drawn as shapes of a material — plating, the power's colour,
 * bare metal, glass, a drive — and shaded in one pass: lit along its top edge,
 * dark along its bottom, so every part reads as a solid lit from above. Details
 * (seams, ports, lights) are laid over the shading flat.
 *
 * Tinted by the owner's colour: the plating is steel leaning toward it, and the
 * accents are the colour itself, so two sides on one stage stay apart.
 */

export const UNIT_W = 48;
export const UNIT_H = 24;

/** Shaded materials. */
type Base = 'plate' | 'super' | 'accent' | 'metal' | 'dark' | 'glass' | 'drive' | 'torp' | 'warhead' | 'dome' | 'rust' | 'teal' | 'ochre';
/** Flat details laid over the shading. */
type Detail = 'seam' | 'window' | 'vent' | 'red' | 'green' | 'ink' | 'gold';

class Drawer {
  readonly base: (Base | null)[][] = Array.from({ length: UNIT_H }, () => Array<Base | null>(UNIT_W).fill(null));
  readonly detail: (Detail | null)[][] = Array.from({ length: UNIT_H }, () => Array<Detail | null>(UNIT_W).fill(null));

  private set(x: number, y: number, k: Base | Detail, layer: 'base' | 'detail'): void {
    if (x < 0 || y < 0 || x >= UNIT_W || y >= UNIT_H) return;
    if (layer === 'base') this.base[y]![x] = k as Base;
    else this.detail[y]![x] = k as Detail;
  }

  poly(points: Polygon, k: Base): this {
    rasterise([points], UNIT_W, UNIT_W, 0.5).forEach((row, y) => row.forEach((on, x) => {
      if (on) this.set(x, y, k, 'base');
    }));
    return this;
  }

  rect(x0: number, y0: number, x1: number, y1: number, k: Base): this {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, k, 'base');
    return this;
  }

  line(points: readonly (readonly [number, number])[], k: Base): this {
    for (const [x, y] of trace(points)) this.set(x, y, k, 'base');
    return this;
  }

  /** A detail, laid only where something is already drawn. */
  mark(x0: number, y0: number, x1: number, y1: number, k: Detail, every = 1): this {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x += every) if (this.base[y]?.[x]) this.set(x, y, k, 'detail');
    }
    return this;
  }
}

/* ------------------------------------------------------------------ */
/* The designs                                                         */
/* ------------------------------------------------------------------ */

const DESIGNS: Readonly<Record<HullClass, (d: Drawer) => void>> = {
  /** A heavy wedge: a bridge tower with a raked windscreen and a mast, a railgun turret, a low railgun forward, a keel, three drives. */
  battleship: (d) => {
    d.rect(1, 8, 5, 16, 'dark');
    d.poly([[47, 13], [38, 11], [22, 8], [8, 7], [5, 8], [5, 17], [8, 18.5], [22, 18.5], [38, 16]], 'plate');
    d.poly([[14, 18], [31, 18], [27, 21], [17, 21]], 'plate');
    d.rect(10, 3, 19, 7, 'super');
    d.rect(12, 1, 16, 2, 'super');
    d.line([[14, 0], [14, 0]], 'metal');
    // The main battery: a gun house on a dark ring, its front sloped, and a
    // railgun — one long plain barrel banded with coils, open at the end.
    d.rect(22, 7, 29, 8, 'dark');
    d.poly([[21, 7.5], [22, 3], [27, 3], [30.5, 5], [30.5, 7.5]], 'metal');
    d.rect(30, 4, 42, 5, 'metal');
    d.mark(32, 4, 40, 5, 'seam', 3);
    // A low railgun mount forward, flush with the deck.
    d.poly([[36.5, 11.4], [37.5, 9.5], [40, 9.5], [41.5, 10.6], [41.5, 11.4]], 'metal');
    d.rect(40, 10, 45, 10, 'metal');
    d.mark(43, 10, 43, 10, 'seam');
    d.rect(7, 14, 40, 15, 'accent');
    for (const y of [9, 12, 15]) d.rect(0, y, 1, y + 1, 'drive');
    d.poly([[13.5, 4], [19.5, 4], [20.5, 6], [14.5, 6]], 'glass');
    d.mark(20, 10, 29, 10, 'window', 3);
    for (const x of [11, 17, 23, 29, 35]) d.mark(x, 9, x, 13, 'seam');
    d.mark(6, 17, 36, 17, 'seam');
    d.mark(27, 4, 27, 6, 'seam').mark(24, 5, 25, 5, 'vent');
    d.mark(14, 0, 14, 0, 'red');
    d.mark(46, 13, 46, 13, 'green');
  },

  /** A dart: swept wings with guns along their leading edges, a canopy forward, one drive. */
  escort: (d) => {
    d.poly([[28, 10], [15, 1], [9, 1.5], [18, 10]], 'accent');
    d.poly([[28, 14], [15, 23], [9, 22.5], [18, 14]], 'accent');
    d.rect(4, 10, 9, 14, 'dark');
    d.poly([[46, 12], [31, 9.5], [11, 9.5], [8, 10.5], [8, 13.5], [11, 14.5], [31, 14.5]], 'plate');
    d.poly([[38, 11.5], [35, 10], [30, 10], [30, 11.5]], 'glass');
    d.rect(14, 1, 21, 1, 'metal');
    d.rect(14, 22, 21, 22, 'metal');
    d.rect(1, 11, 3, 13, 'drive');
    d.rect(12, 12, 28, 12, 'accent');
    d.line([[23, 9], [15, 3]], 'dark');
    d.line([[23, 15], [15, 21]], 'dark');
    d.mark(16, 10, 16, 14, 'seam');
    d.mark(24, 10, 24, 14, 'seam');
    d.mark(8, 2, 8, 2, 'red');
    d.mark(8, 22, 8, 22, 'green');
  },

  /** A lean boat carrying its ordnance where it can be seen: two torpedoes on pylons, warheads forward. */
  torpedo_boat: (d) => {
    d.rect(5, 7, 10, 11, 'dark');
    d.poly([[45, 9], [35, 7], [16, 6.5], [10, 7.5], [10, 11.5], [16, 12.5], [35, 12]], 'plate');
    d.poly([[17, 7], [13, 2.5], [10, 2.5], [12, 7]], 'accent');
    d.poly([[36, 8], [33, 6], [28, 6], [28, 8]], 'glass');
    d.rect(2, 8, 4, 10, 'drive');
    d.rect(12, 10, 36, 10, 'accent');
    // The far torpedo, half hidden, then the near one under it.
    d.rect(19, 13, 20, 13, 'metal').rect(31, 13, 32, 13, 'metal');
    d.rect(17, 14, 39, 15, 'torp');
    d.poly([[40, 13.6], [44, 14.6], [44, 15.4], [40, 16.4]], 'warhead');
    d.rect(17, 17, 18, 17, 'metal').rect(33, 17, 34, 17, 'metal');
    d.rect(13, 18, 38, 20, 'torp');
    d.poly([[39, 17.6], [44, 18.6], [44, 19.4], [39, 20.6]], 'warhead');
    d.rect(11, 17, 13, 17, 'dark').rect(11, 21, 13, 21, 'dark').rect(11, 18, 12, 20, 'dark');
    d.mark(14, 14, 38, 15, 'ink');
    d.mark(36, 9, 42, 9, 'vent', 2);
    d.mark(22, 7, 22, 11, 'seam');
    d.mark(29, 18, 29, 20, 'seam');
    d.mark(22, 18, 22, 20, 'seam');
  },

  /**
   * A troop transport: its bay open and lit, soldiers standing in it, the
   * boarding ramp lowered from the sill, a sloped cockpit forward, struts down.
   */
  lifter: (d) => {
    d.rect(8, 2, 22, 4, 'dark');
    d.rect(4, 2, 7, 4, 'drive');
    d.rect(2, 8, 6, 14, 'dark');
    d.poly([[38, 5], [45, 11], [45, 14.5], [40, 18], [8, 18], [6, 16], [6, 6.5], [9, 5]], 'plate');
    d.poly([[39, 6.5], [44, 11], [40.5, 11], [36.5, 6.5]], 'glass');
    d.rect(0, 9, 1, 13, 'drive');
    d.line([[9, 18], [8, 21]], 'metal').rect(6, 22, 10, 22, 'metal');
    d.line([[38, 18], [39, 21]], 'metal').rect(37, 22, 41, 22, 'metal');
    // The ramp, hinged at the bay's sill and lowered forward.
    d.poly([[13, 15.5], [33, 15.5], [37, 19.5], [17, 19.5]], 'metal');
    d.rect(8, 16, 12, 16, 'accent').rect(34, 16, 39, 16, 'accent');
    // The bay: lit from inside, with the people in it in silhouette.
    d.mark(13, 8, 32, 14, 'window');
    // Each soldier: a head, shoulders, a torso, and two legs apart.
    for (const x of [14, 19, 24, 29]) {
      d.mark(x + 1, 9, x + 2, 10, 'ink');
      d.mark(x, 11, x + 3, 12, 'ink');
      d.mark(x, 13, x, 14, 'ink').mark(x + 3, 13, x + 3, 14, 'ink');
    }
    d.mark(13, 7, 32, 7, 'seam').mark(12, 7, 12, 15, 'seam').mark(33, 7, 33, 15, 'seam');
    // Hazard stripes down the ramp.
    for (let x = 15; x <= 35; x += 3) d.mark(x, 17, x + 1, 18, 'vent');
    d.mark(34, 9, 34, 13, 'seam');
    d.mark(44, 12, 44, 12, 'green');
  },

  /** A freighter: containers stacked two high along a long spine, the bridge aft, one big drive. */
  freighter: (d) => {
    d.rect(2, 14, 6, 18, 'dark');
    d.poly([[46, 15], [42, 19.5], [8, 19.5], [6, 18], [6, 14], [43, 14]], 'plate');
    d.rect(7, 7, 13, 13, 'super');
    d.rect(9, 4, 9, 6, 'metal');
    const boxes: [number, number, Base][] = [
      [15, 10, 'rust'], [20, 10, 'teal'], [25, 10, 'ochre'], [30, 10, 'rust'], [35, 10, 'teal'],
      [18, 6, 'ochre'], [23, 6, 'rust'], [28, 6, 'teal'], [33, 6, 'ochre'],
    ];
    for (const [x, y, k] of boxes) d.rect(x, y, x + 4, y + 3, k);
    d.rect(0, 15, 1, 17, 'drive');
    d.rect(8, 17, 41, 17, 'accent');
    d.mark(8, 9, 12, 9, 'window', 2);
    d.mark(11, 15, 40, 15, 'window', 3);
    for (const [x, y] of boxes) d.mark(x, y, x, y + 3, 'ink');
    d.mark(9, 4, 9, 4, 'red');
  },

  /** A sensor ship: a dish on a gimbal looking forward, a radome aft, a canopy forward, whip antennas fore and aft. */
  listener: (d) => {
    d.rect(8, 13, 12, 17, 'dark');
    d.poly([[45, 15], [36, 13], [18, 12.5], [12, 13.5], [12, 17.5], [18, 18.5], [36, 18]], 'plate');
    // The dish, tilted up and forward: a thick bowl on a pedestal, its feed
    // held out at the focus on one arm.
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const dish: [number, number][] = [];
    for (let a = 45; a <= 225; a += 15) dish.push([24 + 6 * Math.cos(rad(a)), 7.5 + 6 * Math.sin(rad(a))]);
    for (let a = 225; a >= 45; a -= 15) dish.push([25.5 + 4.6 * Math.cos(rad(a)), 6 + 4.6 * Math.sin(rad(a))]);
    d.poly(dish, 'metal');
    d.rect(21, 12, 23, 12, 'dark').rect(22, 11, 22, 11, 'dark');
    d.line([[24, 9], [29, 4]], 'dark');
    d.rect(29, 2, 31, 4, 'metal');
    d.poly([[13, 13.5], [14, 10.5], [16, 9.5], [18, 10.5], [19, 13]], 'dome');
    d.line([[40, 13], [44, 6]], 'metal');
    d.line([[42, 14], [47, 11]], 'metal');
    d.line([[12, 14], [6, 9]], 'metal');
    d.rect(5, 14, 7, 16, 'drive');
    d.rect(14, 16, 38, 16, 'accent');
    d.poly([[39, 13.4], [36, 11], [31, 11], [30, 13]], 'glass');
    d.mark(24, 14, 29, 14, 'window', 2);
    d.mark(22, 13, 22, 17, 'seam');
    d.mark(44, 6, 44, 6, 'red');
    d.mark(6, 9, 6, 9, 'green');
  },

  /**
   * An officer's courier: a small fast cabin under a canopy, a row of cabin
   * windows, and the officer's star on its flank, the same insignia the rows
   * draw for it.
   */
  courier: (d) => {
    d.poly([[20, 8.5], [15, 3], [11, 3], [14, 8.5]], 'accent');
    d.poly([[20, 16], [15, 21], [11, 21], [14, 16]], 'accent');
    d.rect(8, 9, 13, 15, 'dark');
    d.poly([[43, 12.5], [35, 8.5], [20, 8], [13, 9], [13, 16], [20, 17], [35, 16.5]], 'plate');
    d.poly([[37, 9.5], [33, 6], [27, 6], [25, 8.5]], 'glass');
    d.rect(4, 10, 7, 15, 'drive');
    d.rect(14, 15, 36, 15, 'accent');
    d.mark(31, 11, 37, 11, 'window', 2);
    // The star, seven pixels across.
    const star = ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '##...##'];
    star.forEach((row, dy) => [...row].forEach((c, dx) => {
      if (c === '#') d.mark(21 + dx, 8 + dy, 21 + dx, 8 + dy, 'gold');
    }));
    d.mark(18, 9, 18, 15, 'seam');
  },
};

/* ------------------------------------------------------------------ */
/* Colour                                                              */
/* ------------------------------------------------------------------ */

const hex = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (rgb: readonly number[]): string =>
  `#${rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
/** `a` moved `t` of the way toward `b`. */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [hex(a), hex(b)];
  return toHex(x.map((v, i) => v + (y[i]! - v) * t));
}

const BLACK = '#000000';
const WHITE = '#ffffff';

interface Ramp {
  hi: string;
  lit: string;
  mid: string;
  seam: string;
  dark: string;
}

const ramp = (mid: string): Ramp => ({
  hi: mix(mid, WHITE, 0.55),
  lit: mix(mid, WHITE, 0.28),
  mid,
  seam: mix(mid, BLACK, 0.25),
  dark: mix(mid, BLACK, 0.45),
});

const FIXED: Readonly<Partial<Record<Base, Ramp>>> = {
  metal: ramp('#8a929e'),
  dark: ramp('#4a515c'),
  glass: ramp('#5fa8d3'),
  torp: ramp('#a9b1bc'),
  warhead: ramp('#c0392b'),
  dome: ramp('#c9d1db'),
  rust: ramp('#a0522d'),
  teal: ramp('#2f7f7a'),
  ochre: ramp('#b8902e'),
};
/** Canopy glass for a power whose own colour is blue, where blue glass would vanish into the plating. */
const AMBER_GLASS = ramp('#d39a3a');

/** Whether a colour's hue sits in the blues and cyans. */
function bluish(c: string): boolean {
  const [r, g, b] = hex(c).map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 0.08) return false;
  const h = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
  const deg = (h * 60 + 360) % 360;
  return deg >= 170 && deg <= 260;
}
const DRIVE = { edge: '#a8401c', mid: '#f59e0b', core: '#fff3c4' };
const FLAT: Readonly<Record<Exclude<Detail, 'seam'>, string>> = {
  window: '#f2cf7a',
  vent: '#15181d',
  red: '#ff4d3d',
  green: '#4ade80',
  ink: '#2a2e35',
  gold: '#f2c94c',
};

/* ------------------------------------------------------------------ */
/* Painting                                                            */
/* ------------------------------------------------------------------ */

const drawn = new Map<HullClass, Drawer>();

function design(hull: HullClass): Drawer {
  let d = drawn.get(hull);
  if (!d) {
    d = new Drawer();
    DESIGNS[hull](d);
    drawn.set(hull, d);
  }
  return d;
}

/** Where a pixel sits between the top (0) and bottom (1) of its run of one material, in its column. */
function depth(base: (Base | null)[][], x: number, y: number): number {
  const k = base[y]![x];
  let top = y;
  let bottom = y;
  while (top > 0 && base[top - 1]![x] === k) top -= 1;
  while (bottom < UNIT_H - 1 && base[bottom + 1]![x] === k) bottom += 1;
  return bottom === top ? 0.5 : (y - top) / (bottom - top);
}

/** A sprite of `hull` in the colours of a power whose display colour is `colour`. */
export function unitSprite(hull: HullClass, colour: string): Grid {
  const { base, detail } = design(hull);
  const plate = ramp(mix('#6b7380', colour, 0.4));
  const ramps: Record<Base, Ramp> = {
    ...(FIXED as Record<Base, Ramp>),
    glass: bluish(colour) ? AMBER_GLASS : FIXED.glass!,
    plate,
    super: ramp(mix(plate.mid, WHITE, 0.12)),
    accent: ramp(colour),
  };
  const g = blank(UNIT_W, UNIT_H, null);

  for (let y = 0; y < UNIT_H; y++) {
    for (let x = 0; x < UNIT_W; x++) {
      const k = base[y]![x];
      if (!k) continue;
      const t = depth(base, x, y);
      const topEdge = y === 0 || base[y - 1]![x] !== k;
      if (k === 'drive') {
        g[y]![x] = t < 0.2 || t > 0.8 ? DRIVE.edge : t > 0.34 && t < 0.66 ? DRIVE.core : DRIVE.mid;
        continue;
      }
      const r = ramps[k];
      g[y]![x] = topEdge ? (k === 'glass' ? r.hi : r.lit) : t > 0.75 ? r.dark : r.mid;
      const d = detail[y]![x];
      if (d === 'seam') g[y]![x] = r.seam;
      else if (d) g[y]![x] = FLAT[d];
    }
  }

  // A dark outline round the whole silhouette, so the ship stands off any panel.
  const outline = mix(plate.dark, BLACK, 0.55);
  const filled = g.map((row) => row.map((c) => c !== null));
  for (let y = 0; y < UNIT_H; y++) {
    for (let x = 0; x < UNIT_W; x++) {
      if (filled[y]![x]) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => filled[y + dy!]?.[x + dx!])) g[y]![x] = outline;
    }
  }
  return g;
}

/**
 * The sprite averaged down to `width` pixels wide (and half that high), for the
 * row icons: each pixel is the mean colour of the sprite pixels under it, with
 * their coverage as its alpha, so it sits on any panel.
 *
 * Asked for at the screen's own pixel size (36 for an 18px icon on a 2x
 * display), so the browser draws it one to one and blurs nothing further.
 */
export function unitIcon(hull: HullClass, colour: string, width: number): Grid {
  const sprite = unitSprite(hull, colour);
  const w = Math.max(2, Math.round(width / 2) * 2);
  const h = w / 2;
  const step = UNIT_W / w;
  const N = 6;
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      const sum = [0, 0, 0];
      let filled = 0;
      for (let a = 0; a < N; a++) {
        for (let b = 0; b < N; b++) {
          const c = sprite[Math.floor((y + (a + 0.5) / N) * step)]?.[Math.floor((x + (b + 0.5) / N) * step)];
          if (!c) continue;
          hex(c).forEach((v, i) => (sum[i]! += v));
          filled += 1;
        }
      }
      if (filled === 0) return null;
      const alpha = Math.round((filled / (N * N)) * 255);
      return `${toHex(sum.map((v) => v / filled))}${alpha.toString(16).padStart(2, '0')}`;
    }),
  );
}
