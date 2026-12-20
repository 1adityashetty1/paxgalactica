import type { RimFortune } from '../../domain/events.js';
import { battleshipStencil, escortStencil } from '../glyphs.js';
import { blank, disc, overlay, put, rect, stamp, trace, type Grid, type Scene } from '../pixels.js';
import { worldPixels } from '../worlds.js';
import { OUTCOME_H as H, OUTCOME_W as W } from './outcomes.js';

/**
 * The Rim's random events, one 64×36 scene each. Every scene was approved by
 * eye before it was committed; `tests/art-snapshot.test.ts` pins them pixel for
 * pixel. Hazards and boons come in pairs drawn in one visual language — unrest
 * and volunteers, border incident and envoys of peace — so each reads off the
 * other.
 */

/* ------------------------------------------------------------------ */
/* Palette                                                             */
/* ------------------------------------------------------------------ */

const VOID = '#0b0f14';
const NIGHT = '#0c0f15';
const STAR_DIM = '#2b3440';
const STAR = '#6d7480';

// Ion storm
const LANE = '#2c6b66';
const WORLD = '#8a94a3';
const WORLD_LIT = '#c3cad4';
const STORM_DARK = '#261f47';
const STORM = '#40357a';
const STORM_LIT = '#6f62b8';
const BOLT = '#f2f7ff';
const BOLT_GLOW = '#8fd3ff';

// Derelict
const HULL_DARK = '#353c49';
const HULL = '#586272';
const HULL_LIT = '#808b9b';
const RUST = '#8a4e2c';
const DEAD_WINDOW = '#161c25';
const SCOUT = '#3fb8ad';
const SCOUT_DARK = '#23766f';
const SCOUT_LIT = '#9ff0e7';
const LAMP = '#fdfcf0';
const BEAM = '#161f2a';
const BEAM_LIT = '#22303f';
/** Hull under the searchlight: the same metal, lit. */
const SPOT: Readonly<Record<string, string>> = {
  [HULL_DARK]: '#7f8a99',
  [HULL]: '#b4bfcc',
  [HULL_LIT]: '#e1e7ee',
  [RUST]: '#d08a55',
  [DEAD_WINDOW]: '#3a4350',
};

// The garrison post, shared by unrest and volunteers
const FORT = '#3a4150';
const FORT_DARK = '#272c36';
const FORT_LIT = '#4f5868';
const WINDOW_BAND = '#bcd7e6';
const MAST = '#6b7584';

// Unrest
const HAZE_HIGH = '#1c1519';
const HAZE = '#2c1b17';
const HAZE_LOW = '#3d2318';
const SHUTTER = '#323844';
const BEACON = '#ff4d3d';
const FLOOD = '#fdfcf0';
const FLOOD_GLOW = '#8a8a6a';
const BANNER = '#b3372e';
const BANNER_DARK = '#7a2620';
const CROWD = '#050608';
const FLAME = '#f59e0b';
const FLAME_CORE = '#fde68a';
const FLAME_TIP = '#ea580c';
const HAZE_GLOW = '#8a4a1c';
const FIRE_SKY = '#4d2a1a';
const FIRE_SKY_LOW = '#6a3518';
const TORCH_HAFT = '#3b2416';
/** Firelight on a figure's edge: bright against the high dark sky, dimmer low down. */
const RIM_LIGHT = '#c0641e';
const RIM_LIGHT_LOW = '#7a3a14';

// The border, shared by border incident and envoys of peace
const BORDER = '#4a5260';
const BUOY = '#b3372e';
const BUOY_LIT = '#ff6a5c';
const BUOY_CALM = '#2f8a5a';
const BUOY_CALM_LIT = '#6fe0a0';
const EXHAUST = '#2c6b66';
const COOL = { body: '#4f7fa8', lit: '#86b4d8', dark: '#30536f' } as const;
const WARM = { body: '#a8743f', lit: '#d8a56a', dark: '#6e4a27' } as const;
const SHOT_COOL = '#8fd3ff';
const SHOT_COOL_CORE = '#e8f7ff';
const SHOT_COOL_TRAIL = '#2f5f7a';
const SHOT_WARM = '#f59e0b';
const SHOT_WARM_CORE = '#fde68a';
const SHOT_WARM_TRAIL = '#7a4a12';
const TRUCE = '#f4f1e8';
const TRUCE_SHADE = '#c9c4b4';

// Shortage
const WALL = '#161b23';
const FLOOR = '#262d38';
const FLOOR_LIT = '#323a46';
const RACK = '#5a6474';
const RACK_DARK = '#3b4350';
const GHOST = '#1f2530';
const CRATE = '#8a6a3a';
const CRATE_DARK = '#5e4626';
const CRATE_LIT = '#a8844c';
const SCREEN_FRAME = '#3a4552';
const SCREEN = '#0d1714';
const SCREEN_GRID = '#16241f';
const PRICE = '#fbbf24';

// Mutiny
const FLEET = { body: '#7d8898', lit: '#b3bdca', dark: '#4b5462' } as const;
const DRIVE_LOYAL = '#2c6b66';
const DRIVE_TURNED = '#b3372e';
const TRAIL = '#3a2a2e';

// Rich seam
const STRATA_A = '#2a2420';
const STRATA_B = '#342b25';
const STRATA_C = '#3e332b';
const SURFACE = '#4a3f35';
const SEAM = '#e8b33a';
const SEAM_LIT = '#ffe08a';
const SEAM_DARK = '#9a6b1c';
const RIG = '#8a94a3';
const RIG_DARK = '#525b69';
const SPARK = '#fffbe8';
const PEBBLE = '#2a221d';
const ORE_MATRIX = '#1c1714';
const CART = '#5d6470';
const CART_LIT = '#8790a0';
const CART_DARK = '#3a3f48';
const WHEEL = '#1e2228';

// Volunteers
const DAWN_HIGH = '#1b2740';
const DAWN = '#2f4466';
const DAWN_LOW = '#7a6a78';
const DAWN_GLOW = '#c98a5a';
const YARD = '#2e2c27';
const YARD_LIT = '#3c3932';
const DOOR_LIT = '#f2cf7a';
const DOOR_GLOW = '#8a6a3a';
const FRIENDLY = '#2c9a8f';
const FRIENDLY_DARK = '#1d6b63';
const LEGS = '#24262c';
const HELMET = '#4b5462';
const KIT = '#4a5a3e';

// Free captains
const BURN = '#e8b33a';
const BURN_TRAIL = '#6a4a1a';

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

const scene = (): Scene => blank(W, H, VOID);

function stars(g: Grid, dim: readonly (readonly [number, number])[], bright: readonly (readonly [number, number])[] = []): void {
  for (const [x, y] of dim) put(g, x, y, STAR_DIM);
  for (const [x, y] of bright) put(g, x, y, STAR);
}

/** An escort stencil with its topmost hull row marked `L`, for a lit dorsal edge. */
function litEscort(n: number): string[] {
  const sprite = escortStencil(n);
  const top = sprite.findIndex((row) => row.includes('#'));
  return sprite.map((row, r) => (r === top ? row.replaceAll('#', 'L') : row));
}

type Livery = { readonly body: string; readonly lit: string; readonly dark: string };

/** An escort in a livery, nosed right, or left when `mirror`. */
function escort(g: Grid, sprite: readonly string[], x: number, y: number, livery: Livery, drive: string, mirror: boolean): void {
  stamp(g, sprite, x, y, { '#': livery.body, L: livery.lit, w: livery.dark, D: drive }, mirror);
}

/** A dashed border down the middle of the frame, buoyed at both ends. */
function border(g: Grid, buoy: string, buoyLit: string): void {
  for (let y = 3; y <= 32; y++) if (y % 4 < 2) put(g, 32, y, BORDER);
  for (const by of [2, 33]) {
    put(g, 32, by - 1, buoy);
    rect(g, 31, by, 33, by, buoy);
    put(g, 32, by + 1, buoy);
    put(g, 32, by, buoyLit);
  }
}

const BORDER_STARS_DIM = [[4, 3], [14, 8], [24, 2], [41, 5], [53, 3], [60, 11], [7, 30], [20, 33], [45, 31], [58, 28]] as const;
const BORDER_STARS = [[10, 26], [50, 9]] as const;

/** The garrison post's block, as unrest and volunteers both draw it. */
function post(g: Grid, top: number, bottom: number, seams: readonly number[], windowY: number): void {
  rect(g, 43, top, 62, bottom, FORT);
  rect(g, 43, top, 62, top, FORT_LIT);
  rect(g, 61, top + 1, 62, bottom, FORT_DARK);
  for (const x of seams) rect(g, x, top + 1, x, bottom, FORT_DARK);
  rect(g, 46, windowY, 59, windowY, WINDOW_BAND);
}

/* ------------------------------------------------------------------ */
/* The scenes                                                          */
/* ------------------------------------------------------------------ */

/** ION STORM — a storm cloud with a bolt coming down on a trade lane, which stops beneath it. */
function ionStorm(): Scene {
  const g = scene();
  stars(g, [[3, 4], [11, 2], [55, 3], [60, 9], [5, 16], [58, 19], [17, 31], [48, 32], [62, 30], [2, 33]], [[8, 7], [52, 6], [14, 21], [61, 25]]);

  // The lane, dashed as the map dashes it, cut where the storm sits.
  const LANE_Y = 27;
  for (let x = 10; x <= 54; x++) {
    if (x >= 24 && x <= 40) continue;
    if (x % 4 < 3) put(g, x, LANE_Y, LANE);
  }
  // A world at each end, lit from the upper left.
  for (const wx of [7, 57]) {
    disc(g, wx, LANE_Y, 3, WORLD);
    put(g, wx - 1, LANE_Y - 2, WORLD_LIT);
    put(g, wx - 2, LANE_Y - 1, WORLD_LIT);
  }

  // The cloud: puffs of clearly different sizes with a flat underside, shaded
  // lit on top and dark along the bottom so it reads as a mass.
  const cloud = scene();
  for (const [cx, cy, r] of [[19, 13, 4], [26, 10, 5], [35, 8, 7], [45, 12, 4], [31, 13, 4], [40, 13, 4]] as const) {
    disc(cloud, cx, cy, r, STORM);
  }
  for (let y = 16; y < H; y++) for (let x = 0; x < W; x++) cloud[y]![x] = VOID;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (cloud[y]![x] !== STORM) continue;
      const above = y > 0 ? cloud[y - 1]![x] : VOID;
      const below = y < H - 1 ? cloud[y + 1]![x] : VOID;
      put(g, x, y, above === VOID ? STORM_LIT : below === VOID || y >= 14 ? STORM_DARK : STORM);
    }
  }

  // The bolt, with a glow down its left side so it reads as light.
  for (const [x, y] of trace([[33, 16], [29, 21], [34, 21], [31, 27]])) {
    put(g, x - 1, y, BOLT_GLOW);
    put(g, x, y, BOLT);
    put(g, x + 1, y, BOLT);
  }
  for (const [x, y] of [[28, 27], [34, 27], [29, 26], [33, 26], [31, 28]] as const) put(g, x, y, BOLT_GLOW);
  return g;
}

/**
 * DERELICT — a hulk broken in two, and a scout's searchlight on it. The beam is
 * faint over space and bright where it lands on metal, which is what makes a
 * cone read as light.
 */
function derelict(): Scene {
  const g = scene();
  stars(g, [[4, 3], [15, 6], [27, 2], [45, 4], [59, 7], [62, 16], [3, 20], [52, 30], [30, 33], [60, 33]], [[9, 9], [56, 12], [22, 30]]);

  // The searchlight: a cone from the scout's lamp toward the break amidships.
  const lamp: [number, number] = [14, 28];
  const aim: [number, number] = [31, 17];
  const len = Math.hypot(aim[0] - lamp[0], aim[1] - lamp[1]);
  const dir = [(aim[0] - lamp[0]) / len, (aim[1] - lamp[1]) / len] as const;
  const inBeam = (x: number, y: number): 'core' | 'edge' | null => {
    const px = x - lamp[0];
    const py = y - lamp[1];
    const along = px * dir[0] + py * dir[1];
    if (along < 1 || along > len + 4) return null;
    const perp = Math.abs(px * dir[1] - py * dir[0]);
    if (perp <= 0.4 + along * 0.1) return 'core';
    if (perp <= 0.6 + along * 0.2) return 'edge';
    return null;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const b = inBeam(x, y);
      if (b) put(g, x, y, b === 'core' ? BEAM_LIT : BEAM);
    }
  }

  // The aft half: engine block, hull, a row of dead windows.
  rect(g, 15, 15, 18, 21, HULL_DARK);
  rect(g, 13, 16, 14, 17, HULL_DARK);
  rect(g, 13, 19, 14, 20, HULL_DARK);
  rect(g, 19, 14, 33, 21, HULL);
  rect(g, 19, 14, 33, 14, HULL_LIT);
  rect(g, 19, 21, 33, 21, HULL_DARK);
  for (let x = 21; x <= 31; x += 3) put(g, x, 17, DEAD_WINDOW);
  // Its broken end: jagged, and rust where the metal tore.
  for (const [y, x] of [[14, 34], [15, 35], [16, 34], [17, 35], [18, 36], [19, 35], [20, 34], [21, 33]] as const) {
    rect(g, 33, y, x, y, HULL);
    put(g, x, y, RUST);
  }

  // The bow half, knocked up and away from the break, tapering to a point.
  const bowTop = 11;
  for (const [y, x0, x1] of [
    [bowTop, 40, 49], [bowTop + 1, 39, 52], [bowTop + 2, 40, 54], [bowTop + 3, 39, 55],
    [bowTop + 4, 40, 54], [bowTop + 5, 39, 52], [bowTop + 6, 40, 49],
  ] as const) {
    rect(g, x0, y, x1, y, HULL);
    put(g, x0, y, RUST);
  }
  rect(g, 41, bowTop, 49, bowTop, HULL_LIT);
  rect(g, 41, bowTop + 6, 49, bowTop + 6, HULL_DARK);
  for (let x = 43; x <= 50; x += 3) put(g, x, bowTop + 3, DEAD_WINDOW);

  // Where the light lands, the metal is lit.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const lit = SPOT[g[y]![x]!];
      if (lit && inBeam(x, y)) put(g, x, y, lit);
    }
  }

  // Debris drifting in the gap.
  for (const [x, y] of [[37, 9], [38, 22], [36, 24], [42, 21], [35, 11]] as const) put(g, x, y, HULL_LIT);
  put(g, 39, 8, RUST);

  // The scout, nosed toward the wreck, its lamp lit.
  const [lx, ly] = lamp;
  rect(g, lx - 6, ly, lx - 1, ly, SCOUT);
  rect(g, lx - 5, ly + 1, lx - 2, ly + 1, SCOUT_DARK);
  rect(g, lx - 4, ly - 1, lx - 2, ly - 1, SCOUT_LIT);
  put(g, lx - 7, ly - 1, SCOUT_DARK);
  put(g, lx - 7, ly + 1, SCOUT_DARK);
  put(g, lx, ly, LAMP);
  return g;
}

/**
 * UNREST — four figures with torches and fists, silhouetted against a horizon
 * the fires have lit, before the occupier's garrison post.
 */
function unrest(): Scene {
  const g = scene();
  rect(g, 0, 0, W - 1, H - 1, NIGHT);
  for (const [y0, c] of [[12, HAZE_HIGH], [16, HAZE], [20, HAZE_LOW], [24, FIRE_SKY], [28, FIRE_SKY_LOW]] as const) {
    rect(g, 0, y0, W - 1, H - 1, c);
  }
  stars(g, [[5, 3], [17, 6], [30, 2], [38, 8], [61, 5]]);

  // The post: a flat-roofed block with a control tier, lit windows, panel
  // seams and a roll-up shutter.
  post(g, 19, 35, [47, 51, 55, 59], 23);
  rect(g, 48, 12, 59, 18, FORT);
  rect(g, 48, 12, 59, 12, FORT_LIT);
  rect(g, 58, 13, 59, 18, FORT_DARK);
  rect(g, 49, 15, 57, 16, WINDOW_BAND);
  rect(g, 48, 28, 56, 35, FORT_DARK);
  for (let y = 29; y <= 35; y += 2) rect(g, 48, y, 56, y, SHUTTER);
  // The occupier's banner, an antenna with a beacon, and a floodlight.
  rect(g, 50, 3, 50, 11, MAST);
  rect(g, 51, 3, 55, 5, BANNER);
  rect(g, 51, 5, 55, 5, BANNER_DARK);
  rect(g, 58, 7, 58, 11, MAST);
  rect(g, 57, 9, 59, 9, MAST);
  put(g, 58, 6, BEACON);
  rect(g, 43, 17, 44, 18, MAST);
  put(g, 42, 18, FLOOD);
  put(g, 41, 19, FLOOD_GLOW);
  put(g, 42, 19, FLOOD_GLOW);

  // The figures: a round head, a neck, broad shoulders rounded off against the
  // sky, a body to the bottom edge, and a raised torch or fist.
  const sky = g.map((row) => [...row]);
  const torches: [number, number][] = [];
  const person = (x: number, h: number, raised: 'torch' | 'fist' | null) => {
    rect(g, x + 1, h, x + 2, h, CROWD);
    rect(g, x, h + 1, x + 3, h + 2, CROWD);
    rect(g, x + 1, h + 3, x + 2, h + 3, CROWD);
    rect(g, x - 1, h + 4, x + 4, H - 1, CROWD);
    put(g, x - 1, h + 4, sky[h + 4]?.[x - 1] ?? NIGHT);
    put(g, x + 4, h + 4, sky[h + 4]?.[x + 4] ?? NIGHT);
    if (!raised) return;
    rect(g, x + 4, h - 2, x + 5, h + 5, CROWD);
    if (raised === 'fist') {
      rect(g, x + 4, h - 3, x + 6, h - 2, CROWD);
      return;
    }
    rect(g, x + 4, h - 4, x + 5, h - 2, TORCH_HAFT);
    torches.push([x + 4, h - 5]);
  };
  for (const [x, h, raised] of [[3, 19, 'fist'], [11, 17, 'torch'], [20, 20, null], [28, 18, 'torch']] as const) {
    person(x, h, raised);
  }

  // Firelight catching each figure's upper edge, so four people read as four
  // and not as one dark mass against a dark sky.
  const crowd = g.map((row) => row.map((c) => c === CROWD || c === TORCH_HAFT));
  for (let y = 1; y < H; y++) {
    for (let x = 1; x < 40; x++) {
      if (!crowd[y]![x] || g[y]![x] !== CROWD) continue;
      if (!crowd[y - 1]![x]) put(g, x, y, y < 24 ? RIM_LIGHT : RIM_LIGHT_LOW);
    }
  }

  // The flames, last, with their glow.
  for (const [fx, fy] of torches) {
    for (const [dx, dy] of [[-2, -1], [3, -1], [-2, -2], [3, -2], [-1, -4], [2, -4], [0, -5], [1, -5]] as const) {
      put(g, fx + dx, fy + dy, HAZE_GLOW);
    }
    rect(g, fx - 1, fy - 3, fx + 2, fy, FLAME);
    rect(g, fx, fy - 2, fx + 1, fy, FLAME_CORE);
    rect(g, fx, fy - 4, fx + 1, fy - 4, FLAME_TIP);
  }
  return g;
}

/**
 * BORDER INCIDENT — an escort each side of a buoyed border, cool against warm,
 * trading fire across it. A bolt has a bright head and a fading tail so it says
 * which way it flies.
 */
function borderIncident(): Scene {
  const g = scene();
  stars(g, BORDER_STARS_DIM, BORDER_STARS);
  border(g, BUOY, BUOY_LIT);

  const sprite = litEscort(16);
  escort(g, sprite, 1, 6, COOL, EXHAUST, false);
  escort(g, sprite, 47, 10, WARM, EXHAUST, true);

  const bolt = (head: number, y: number, dir: 1 | -1, core: string, glow: string, trail: string) => {
    put(g, head, y, BOLT);
    put(g, head - dir, y, core);
    put(g, head - 2 * dir, y, glow);
    put(g, head - 3 * dir, y, trail);
    put(g, head - 4 * dir, y, trail);
  };
  bolt(24, 13, 1, SHOT_COOL_CORE, SHOT_COOL, SHOT_COOL_TRAIL);
  bolt(39, 13, 1, SHOT_COOL_CORE, SHOT_COOL, SHOT_COOL_TRAIL);
  bolt(39, 18, -1, SHOT_WARM_CORE, SHOT_WARM, SHOT_WARM_TRAIL);
  bolt(24, 18, -1, SHOT_WARM_CORE, SHOT_WARM, SHOT_WARM_TRAIL);
  return g;
}

/**
 * SHORTAGE — a rack with one crate left and pale marks where the rest stood,
 * beside a price board whose line climbs into its top corner and stays inside
 * the frame.
 */
function shortage(): Scene {
  const g = scene();
  rect(g, 0, 0, W - 1, 28, WALL);
  rect(g, 0, 29, W - 1, H - 1, FLOOR);
  rect(g, 0, 29, W - 1, 29, FLOOR_LIT);

  // The rack: three uprights and three shelves.
  for (const x of [3, 17, 31]) rect(g, x, 4, x + 1, 30, RACK);
  for (const y of [11, 20, 29]) {
    rect(g, 3, y, 32, y, RACK);
    rect(g, 3, y + 1, 32, y + 1, RACK_DARK);
  }
  // Where the crates stood.
  for (const [x0, y0] of [[6, 5], [11, 5], [20, 5], [25, 5], [20, 14], [25, 14], [6, 23], [20, 23], [25, 23]] as const) {
    rect(g, x0, y0, x0 + 3, y0 + 5, GHOST);
  }
  // The one crate left.
  rect(g, 7, 14, 13, 19, CRATE);
  rect(g, 7, 14, 13, 14, CRATE_LIT);
  rect(g, 7, 17, 13, 17, CRATE_DARK);
  rect(g, 10, 14, 10, 19, CRATE_DARK);

  // The price board.
  rect(g, 37, 4, 61, 24, SCREEN_FRAME);
  rect(g, 38, 5, 60, 23, SCREEN);
  for (let x = 41; x <= 59; x += 5) rect(g, x, 5, x, 23, SCREEN_GRID);
  for (let y = 9; y <= 21; y += 4) rect(g, 38, y, 60, y, SCREEN_GRID);
  for (const [x, y] of trace([[39, 21], [43, 20], [46, 21], [49, 17], [52, 15], [55, 10], [58, 6], [60, 4]])) {
    if (y >= 5) rect(g, x, y, x, y + 1, PRICE);
  }
  rect(g, 48, 25, 50, 28, RACK_DARK);
  return g;
}

/**
 * MUTINY — a formation heading right, and two of its own ships in the same
 * colours turned left, drives burning red, dotted trails back to the line.
 */
function mutiny(): Scene {
  const g = scene();
  stars(g, [[3, 3], [14, 7], [25, 2], [52, 31], [60, 22], [40, 33], [22, 14], [58, 4]], [[9, 11], [47, 27]]);

  for (const [x0, y0, x1, y1] of [[25, 25, 37, 21], [17, 31, 35, 24]] as const) {
    for (const [x, y] of trace([[x0, y0], [x1, y1]], 2)) put(g, x, y, TRAIL);
  }

  const sprite = litEscort(14);
  escort(g, sprite, 49, 6, FLEET, DRIVE_LOYAL, false);
  escort(g, sprite, 36, -1, FLEET, DRIVE_LOYAL, false);
  escort(g, sprite, 36, 13, FLEET, DRIVE_LOYAL, false);
  escort(g, sprite, 11, 18, FLEET, DRIVE_TURNED, true);
  escort(g, sprite, 2, 24, FLEET, DRIVE_TURNED, true);
  return g;
}

/**
 * RICH SEAM — the ground cut away under a drilling rig: its shaft runs down into
 * a pocket of gold nuggets, and a cart on the surface is already heaped with
 * ore. The cart says "wealth" before anything else is read; the pocket says
 * where it came from.
 */
function richSeam(): Scene {
  const g = scene();
  const SKY = 12;
  rect(g, 0, 0, W - 1, SKY, NIGHT);
  stars(g, [[3, 2], [12, 6], [34, 1], [44, 3], [60, 2], [58, 9], [8, 10]], [[38, 7]]);

  // Rock: uneven strata, flecked with darker stones so it reads as ground.
  rect(g, 0, SKY + 1, W - 1, SKY + 1, SURFACE);
  for (let x = 0; x < W; x++) {
    const wobble = Math.round(Math.sin(x / 7) * 1.3);
    rect(g, x, SKY + 2, x, 17 + wobble, STRATA_C);
    rect(g, x, 18 + wobble, x, 28 + wobble, STRATA_B);
    rect(g, x, 29 + wobble, x, H - 1, STRATA_A);
  }
  for (const [x, y] of [[4, 14], [11, 20], [36, 15], [44, 21], [52, 17], [58, 26], [6, 31], [48, 32], [30, 33], [40, 28], [60, 13], [2, 24]] as const) {
    rect(g, x, y, x + 1, y, PEBBLE);
  }

  // The pocket: a hollow of dark matrix, crowded with nuggets lit from above.
  const [ox, oy] = [24, 27];
  for (let y = oy - 6; y <= oy + 6; y++) {
    for (let x = ox - 13; x <= ox + 13; x++) {
      const d = ((x - ox) / 13) ** 2 + ((y - oy) / 6) ** 2 + Math.sin(x * 1.3 + y) * 0.08;
      if (d <= 1) put(g, x, y, ORE_MATRIX);
    }
  }
  const nugget = (x: number, y: number, w: number, h: number) => {
    rect(g, x, y, x + w - 1, y + h - 1, SEAM);
    rect(g, x, y, x + w - 2, y, SEAM_LIT);
    put(g, x, y + 1, SEAM_LIT);
    rect(g, x + 1, y + h - 1, x + w - 1, y + h - 1, SEAM_DARK);
    put(g, x + w - 1, y + h - 2, SEAM_DARK);
  };
  for (const [x, y, w, h] of [
    [14, 25, 3, 3], [18, 28, 4, 3], [23, 24, 3, 3], [27, 27, 4, 4], [32, 25, 3, 3], [19, 23, 2, 2],
    [12, 28, 2, 2], [33, 29, 3, 2], [24, 30, 3, 2], [29, 22, 2, 2], [16, 31, 2, 2], [36, 27, 2, 2],
  ] as const) {
    nugget(x, y, w, h);
  }
  // Veins running off it into the rock.
  for (const [x, y] of trace([[11, 26], [6, 23], [1, 22]])) put(g, x, y, SEAM_DARK);
  for (const [x, y] of trace([[37, 29], [45, 31], [52, 30]])) put(g, x, y, SEAM_DARK);
  for (const [x, y] of [[8, 24], [47, 31]] as const) put(g, x, y, SEAM);

  // The rig: a lattice tower over the shaft, on a platform with a lit hut.
  rect(g, 12, SKY, 32, SKY, RIG_DARK);
  // Legs spread from a crown two wide at the top to eleven at the platform.
  const legL = (y: number) => 19 - Math.round(((y - 1) * 4) / (SKY - 1));
  const legR = (y: number) => 21 + Math.round(((y - 1) * 4) / (SKY - 1));
  for (let y = 1; y < SKY; y++) {
    put(g, legL(y), y, RIG);
    put(g, legR(y), y, RIG);
  }
  for (const [y0, y1] of [[2, 5], [5, 8], [8, 11]] as const) {
    for (const [x, y] of trace([[legL(y0), y0], [legR(y1), y1]])) put(g, x, y, RIG_DARK);
    for (const [x, y] of trace([[legR(y0), y0], [legL(y1), y1]])) put(g, x, y, RIG_DARK);
  }
  rect(g, 18, 0, 22, 0, RIG);
  rect(g, 26, SKY - 4, 31, SKY - 1, FORT);
  rect(g, 26, SKY - 4, 31, SKY - 4, FORT_LIT);
  rect(g, 28, SKY - 3, 29, SKY - 2, DOOR_LIT);

  // The shaft and the strike where the bit meets the gold.
  rect(g, 20, SKY + 1, 20, 23, RIG);
  rect(g, 21, SKY + 1, 21, 23, RIG_DARK);
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, -1], [2, -1], [-2, 1], [3, 1], [-2, -2], [3, -2]] as const) {
    put(g, 20 + dx, 23 + dy, dx === 0 || dx === 1 ? SPARK : SEAM_LIT);
  }

  // The cart, on rails, heaped with ore.
  rect(g, 38, SKY, 60, SKY, RIG_DARK);
  for (let x = 39; x <= 59; x += 3) put(g, x, SKY + 1, RIG_DARK);
  const c = SKY - 4;
  rect(g, 44, c, 55, c + 2, CART);
  rect(g, 45, c + 3, 54, c + 3, CART_DARK);
  rect(g, 44, c, 55, c, CART_LIT);
  for (const wx of [46, 52]) rect(g, wx, c + 3, wx + 1, c + 4, WHEEL);
  for (const [x, dy, w] of [[45, -1, 3], [48, -2, 4], [52, -1, 3], [46, -3, 2], [50, -3, 2]] as const) {
    rect(g, x, c + dy, x + w - 1, c + dy, SEAM);
    put(g, x, c + dy, SEAM_LIT);
  }
  put(g, 49, c - 4, SEAM_LIT);
  put(g, 53, c - 2, SEAM_DARK);
  return g;
}

/**
 * VOLUNTEERS — unrest's counterpart: the same post at dawn, door open and lit,
 * the holder's own banner, and a queue of six people of different heights and
 * faces, the first already in kit.
 */
function volunteers(): Scene {
  const g = scene();
  rect(g, 0, 0, W - 1, 5, DAWN_HIGH);
  rect(g, 0, 6, W - 1, 10, DAWN);
  rect(g, 0, 11, W - 1, 14, DAWN_LOW);
  rect(g, 0, 15, W - 1, 17, DAWN_GLOW);
  rect(g, 0, 18, W - 1, H - 1, YARD);
  rect(g, 0, 18, W - 1, 18, YARD_LIT);

  post(g, 8, 34, [46, 58], 12);
  rect(g, 48, 19, 55, 34, DOOR_LIT);
  rect(g, 47, 35, 56, 35, DOOR_GLOW);
  rect(g, 51, 1, 51, 7, MAST);
  rect(g, 52, 1, 57, 3, FRIENDLY);
  rect(g, 52, 3, 57, 3, FRIENDLY_DARK);

  // A person: hair or helmet, a face, a body, and legs together to one ground line.
  const FEET = 34;
  const person = (x: number, top: number, skin: string, body: string, helmet = false) => {
    rect(g, x, top, x + 2, top, helmet ? HELMET : LEGS);
    rect(g, x, top + 1, x + 2, top + 2, skin);
    if (helmet) put(g, x - 1, top, HELMET);
    rect(g, x - 1, top + 3, x + 3, top + 8, body);
    rect(g, x, top + 9, x, FEET, LEGS);
    rect(g, x + 2, top + 9, x + 2, FEET, LEGS);
  };
  person(50, 22, '#b07a52', KIT, true);
  person(34, 21, '#f1d3b8', '#4f6a8a');
  person(26, 22, '#5e3b26', '#7a5a4a');
  person(18, 20, '#d9a982', '#6b7f5a');
  person(10, 22, '#8a5a3a', '#8a7a5a');
  person(2, 21, '#c49a7a', '#5a5a6a');
  return g;
}

/**
 * A stencil with its hull shaded: in each column the top hull pixel becomes `L`
 * (lit) and, where the hull is three or more deep, the bottom one `K` (shadow),
 * so a flat silhouette reads as a solid lit from above.
 */
function shaded(sprite: readonly string[]): string[] {
  const rows = sprite.map((r) => [...r]);
  for (let x = 0; x < (rows[0]?.length ?? 0); x++) {
    const hull = rows.map((r, y) => (r[x] === '#' ? y : -1)).filter((y) => y >= 0);
    if (hull.length === 0) continue;
    rows[hull[0]!]![x] = 'L';
    if (hull.length >= 3) rows[hull[hull.length - 1]!]![x] = 'K';
  }
  return rows.map((r) => r.join(''));
}

/**
 * FREE CAPTAINS — a battleship and two escorts, each in another navy's paint,
 * burning in toward the System panel's own earthlike world. Three liveries, each
 * with its own accent — a crimson band, a yellow nose, rust wings — say "built
 * for other people" at a glance.
 */
function freeCaptains(): Scene {
  const g = scene();
  stars(g, [[30, 3], [40, 6], [38, 30], [22, 33], [36, 25], [9, 16], [24, 7]], [[41, 11]]);
  overlay(g, worldPixels('earthlike'), 42, 2);

  const trail = (x: number, y: number, len: number) => {
    for (let k = 0; k < len; k += 2) put(g, x - k, y, BURN_TRAIL);
  };
  trail(12, 17, 9);
  trail(12, 18, 9);
  trail(3, 4, 3);
  trail(3, 29, 3);

  // The battleship: gunmetal, a crimson band down its length, a blue battery,
  // lit ports, and a white-hot core in each drive.
  const ship = shaded(battleshipStencil(26)).map((row, y) =>
    [...row].map((ch, x) => {
      if (y === 14 && ch === '#' && x >= 5 && x <= 21) return 'S';
      if (y === 16 && ch === '#' && x >= 6 && x <= 15 && x % 3 === 0) return 'o';
      if (ch === 'D' && x === 1) return 'E';
      return ch;
    }).join(''),
  );
  stamp(g, ship, 12, 4, {
    '#': '#6e7480', L: '#a9b0bb', K: '#434852', S: '#b3372e', o: '#f2cf7a',
    t: '#4a6a9a', g: '#6f8fbf', D: BURN, E: SPARK,
  });

  // Two escorts: olive with a yellow nose, and pale grey with rust wings.
  const escortShaded = shaded(escortStencil(14));
  const nosed = escortShaded.map((row) => {
    const last = Math.max(row.lastIndexOf('#'), row.lastIndexOf('L'), row.lastIndexOf('K'));
    return last < 0 ? row : row.slice(0, last - 1) + 'N' + 'N' + row.slice(last + 1);
  });
  stamp(g, nosed, 3, -2, { '#': '#7a8a52', L: '#a9ba7a', K: '#4c5733', N: '#e8c23a', w: '#46522f', D: BURN });
  stamp(g, escortShaded, 3, 23, { '#': '#9aa3ae', L: '#d4dae1', K: '#5f6773', w: '#a85a2f', D: BURN });
  return g;
}

/**
 * ENVOYS OF PEACE — the border incident's counterpart: the same line and the
 * same two sides, closer, nothing fired, a white flag over each, the buoys green.
 */
function envoysOfPeace(): Scene {
  const g = scene();
  stars(g, BORDER_STARS_DIM, BORDER_STARS);
  border(g, BUOY_CALM, BUOY_CALM_LIT);

  const sprite = litEscort(16);
  escort(g, sprite, 14, 9, COOL, EXHAUST, false);
  escort(g, sprite, 34, 9, WARM, EXHAUST, true);

  const flag = (mastX: number, towardRight: boolean) => {
    rect(g, mastX, 9, mastX, 15, MAST);
    const x0 = towardRight ? mastX + 1 : mastX - 4;
    rect(g, x0, 9, x0 + 3, 11, TRUCE);
    rect(g, x0, 11, x0 + 3, 11, TRUCE_SHADE);
  };
  flag(22, true);
  flag(41, false);
  return g;
}

/**
 * Every fortune has a scene; a new one fails the typecheck until it has one.
 * Notoriety events have none yet and render as a text card.
 */
export const RIM_SCENES: Readonly<Record<RimFortune, () => Scene>> = {
  ion_storm: ionStorm,
  derelict,
  unrest,
  border_incident: borderIncident,
  shortage,
  mutiny,
  rich_seam: richSeam,
  volunteers,
  free_captains: freeCaptains,
  envoys_of_peace: envoysOfPeace,
};
