import { trial } from './fleetlab.js';
import { HULL_SPEC, hullCost, orbitalWeightOf, type HullClass, type ShipStack } from './domain/hulls.js';
import {
  ANSWERS,
  ANSWERS_TO,
  APPROACHES,
  MAX_ROUNDS,
  type Answer,
  type Approach,
  type Deployment,
} from './domain/battle-rounds.js';
import type { MeasuredChoices } from './domain/reducer.js';
import type { WarEthic } from './domain/state.js';

/**
 * What the battle fought in rounds rewards, measured
 * (`docs/design-2026-12-11-classes.md` §7, phase 1).
 *
 * `fleetlab.ts` asks which composition wins the single exchange. This asks the
 * four questions the round battle has to answer before its classes can be
 * redesigned, under whatever the rules are today, so every later phase is
 * compared against a number rather than a memory:
 *
 * 1. **Does each class win its own fight?** Fleets heavy in each class, at
 *    equal credits, against each other.
 * 2. **Does the opening matter?** Every approach against every answer.
 * 3. **Does a reserve ever pay?** Each class held back, committed on seeing a
 *    flank, later, or never, against a blind guess and the right one.
 * 4. **Does the single roll still fight the same battles?** Doctrine's choices
 *    on both sides, rounds against one exchange.
 *
 * Every battle goes through the real reducer, in the arena `fleetlab.ts`
 * builds, with a world behind the holder's to fall back to. Both sides' choices
 * are set through `CombatInput.measure`, which overrides the player and
 * doctrine alike; what a test leaves out, doctrine fills.
 */

/** Lift every attacker carries, outside its budget: enough to land on the garrison below. */
export const LAB_LIFT = 4;
/** A shallow garrison: the questions here are about the orbit. */
export const LAB_GARRISON = 2;
/** Rolls a cell is fought over. Each turn is a different roll and a different doctrine draw. */
export const LAB_TURNS = 60;

/** How a cell of battles came out, from the attacker's side. */
export interface Cell {
  battles: number;
  /** Share of battles in which the attacker took the world. */
  took: number;
  /** Share in which the attacker won the orbit: the defender broke off or was destroyed. */
  orbit: number;
  /** Share in which neither broke and both were still there after the last round. */
  stalemate: number;
  /** Mean share of each side's fighting weight lost. */
  atkLost: number;
  defLost: number;
}

/** Defender's share lost less the attacker's: positive favours the attacker. */
export const margin = (c: Cell): number => c.defLost - c.atkLost;

const weight = (s: ShipStack): number => orbitalWeightOf(s);

/** Fight one pairing over `turns` rolls with the given choices. */
export function cell(
  attacker: ShipStack,
  defender: ShipStack,
  measure: { attack?: MeasuredChoices; defend?: MeasuredChoices },
  opts: { turns?: number; garrison?: number; ethic?: WarEthic } = {},
): Cell {
  const turns = opts.turns ?? LAB_TURNS;
  const aW = weight(attacker);
  const dW = weight(defender);
  const out: Cell = { battles: 0, took: 0, orbit: 0, stalemate: 0, atkLost: 0, defLost: 0 };
  for (let t = 1; t <= turns; t++) {
    const r = trial(attacker, defender, opts.garrison ?? LAB_GARRISON, t, opts.ethic ?? 'profiteer', 'stand', true, {
      measure: { attack: measure.attack ?? {}, defend: measure.defend ?? {} },
      refuge: true,
    });
    out.battles += 1;
    out.took += r.took ? 1 : 0;
    out.orbit += r.contest === 'defender_withdrew' || r.contest === 'defender_destroyed' ? 1 : 0;
    out.stalemate += r.contest === 'stalemate' ? 1 : 0;
    out.atkLost += aW > 0 ? Math.max(0, 1 - r.attackerWeightLeft / aW) : 0;
    out.defLost += dW > 0 ? Math.max(0, 1 - r.defenderWeightLeft / dW) : 0;
  }
  for (const k of ['took', 'orbit', 'stalemate', 'atkLost', 'defLost'] as const) out[k] /= out.battles;
  return out;
}

/** Average cells of equal size. */
export function mean(cells: Cell[]): Cell {
  const out: Cell = { battles: 0, took: 0, orbit: 0, stalemate: 0, atkLost: 0, defLost: 0 };
  for (const c of cells) {
    out.battles += c.battles;
    for (const k of ['took', 'orbit', 'stalemate', 'atkLost', 'defLost'] as const) out[k] += c[k] / cells.length;
  }
  return out;
}

/* --------------------------------------------------------------------------
 * The fleets
 * ------------------------------------------------------------------------ */

/** The three fighting classes, the subject of the redesign. */
export const FIGHTING: HullClass[] = ['battleship', 'escort', 'torpedo_boat'];

/** A fleet spending `budget` in the given shares of the fighting classes, plus lift if asked. */
export function fleet(budget: number, shares: Partial<Record<HullClass, number>>, lift = 0): ShipStack {
  const total = Object.values(shares).reduce((n, v) => n + (v ?? 0), 0);
  const out: ShipStack = {};
  for (const [hull, share] of Object.entries(shares) as [HullClass, number][]) {
    const n = Math.floor((budget * share) / total / hullCost(hull));
    if (n > 0) out[hull] = n;
  }
  if (lift > 0) out.lifter = lift;
  return out;
}

/** A fleet heavy in one class: 70% of the money in it, 15% in each of the others. */
export const HEAVY: Record<string, Partial<Record<HullClass, number>>> = {
  line: { battleship: 0.7, escort: 0.15, torpedo_boat: 0.15 },
  screen: { battleship: 0.15, escort: 0.7, torpedo_boat: 0.15 },
  strike: { battleship: 0.15, escort: 0.15, torpedo_boat: 0.7 },
  balanced: { battleship: 1 / 3, escort: 1 / 3, torpedo_boat: 1 / 3 },
};

export const label = (s: ShipStack): string =>
  (Object.entries(s) as [HullClass, number][])
    .filter(([, n]) => n > 0)
    .sort((a, b) => HULL_SPEC[b[0]].tonnage - HULL_SPEC[a[0]].tonnage || a[0].localeCompare(b[0]))
    .map(([h, n]) => `${h}:${n}`)
    .join(' ');

/* --------------------------------------------------------------------------
 * 1. Does each class win its own fight?
 * ------------------------------------------------------------------------ */

export interface Matchup {
  attacker: string;
  defender: string;
  cell: Cell;
}

/**
 * Every heavy fleet against every other at equal credits, with doctrine's
 * openings. Read along a row: the class the design says a fleet should beat is
 * the one it should hold the orbit against most often.
 */
export function classMatchups(budget = 1800, turns = LAB_TURNS): Matchup[] {
  const out: Matchup[] = [];
  for (const a of Object.keys(HEAVY)) {
    for (const d of Object.keys(HEAVY)) {
      out.push({
        attacker: a,
        defender: d,
        cell: cell(fleet(budget, HEAVY[a]!, LAB_LIFT), fleet(budget, HEAVY[d]!), {}, { turns }),
      });
    }
  }
  return out;
}

/* --------------------------------------------------------------------------
 * 2. Does the opening matter?
 * ------------------------------------------------------------------------ */

export interface OpeningMatrix {
  pairing: string;
  /** By approach, then by answer. */
  cells: Record<Approach, Record<Answer, Cell>>;
  /** By approach: the right answer's margin against the blind average's, for the defender (positive helps it). */
  rightAnswerWorth: Record<Approach, number>;
  /** By approach: the widest gap in margin between two answers. */
  spread: Record<Approach, number>;
}

export const PAIRINGS: { name: string; attacker: ShipStack; defender: ShipStack }[] = [
  {
    name: 'balanced vs balanced',
    attacker: fleet(1800, HEAVY.balanced!, LAB_LIFT),
    defender: fleet(1500, HEAVY.balanced!),
  },
  {
    name: 'line vs balanced',
    attacker: fleet(1800, HEAVY.line!, LAB_LIFT),
    defender: fleet(1500, HEAVY.balanced!),
  },
  {
    name: 'strike vs line',
    attacker: fleet(1800, HEAVY.strike!, LAB_LIFT),
    defender: fleet(1500, HEAVY.line!),
  },
];

export function openingMatrix(attacker: ShipStack, defender: ShipStack, pairing: string, turns = LAB_TURNS): OpeningMatrix {
  const cells = {} as Record<Approach, Record<Answer, Cell>>;
  const rightAnswerWorth = {} as Record<Approach, number>;
  const spread = {} as Record<Approach, number>;
  for (const approach of APPROACHES) {
    cells[approach] = {} as Record<Answer, Cell>;
    for (const answer of ANSWERS) {
      cells[approach][answer] = cell(attacker, defender, { attack: { opening: approach }, defend: { opening: answer } }, { turns });
    }
    const margins = ANSWERS.map((a) => -margin(cells[approach][a]));
    const right = ANSWERS.find((a) => ANSWERS_TO[a] === approach)!;
    rightAnswerWorth[approach] = -margin(cells[approach][right]) - margins.reduce((n, m) => n + m, 0) / margins.length;
    spread[approach] = Math.max(...margins) - Math.min(...margins);
  }
  return { pairing, cells, rightAnswerWorth, spread };
}

/* --------------------------------------------------------------------------
 * 3. Does a reserve ever pay?
 * ------------------------------------------------------------------------ */

/**
 * When a reserve is committed. A deployment places a whole class, so a reserve
 * here is every hull of one class.
 *
 * - `react`: on seeing a flank, in round 1; otherwise in round 2.
 * - `late`: in round 2 whatever came.
 * - `never`: held back to the end (a side with nothing else engaged commits it anyway).
 */
export const COMMITS = ['react', 'late', 'never'] as const;
export type Commit = (typeof COMMITS)[number];

function commitRounds(commit: Commit, flankShown: boolean): MeasuredChoices['rounds'] {
  const at = commit === 'never' ? 0 : commit === 'react' && flankShown ? 1 : 2;
  return Array.from({ length: MAX_ROUNDS }, (_, i) => (at > 0 && i + 1 === at ? { commit: true } : {}));
}

export interface ReserveRow {
  side: 'defend' | 'attack';
  /** The class held back, or null for every class engaged. */
  reserve: HullClass | null;
  commit: Commit | null;
  /** For the defender: whether it answered blind (all answers alike) or knew the approach. */
  guess: 'blind' | 'right';
  cell: Cell;
}

/** The defender's fleet and the attacker's, for the reserve test. */
export const RESERVE_DEFENDER: ShipStack = { battleship: 8, escort: 6, torpedo_boat: 6 };
export const RESERVE_ATTACKER: ShipStack = { battleship: 10, escort: 6, torpedo_boat: 6, lifter: LAB_LIFT };

/**
 * The defender holds one class back against an attacker who comes each way a
 * third of the time, answering blind; against it, the defender with every
 * class engaged, blind and with the right answer. Then the same from the
 * attacker's side, against a defender answering each way a third of the time.
 */
export function reserveTest(turns = LAB_TURNS): ReserveRow[] {
  const rows: ReserveRow[] = [];
  const defend = (reserve: HullClass | null, commit: Commit | null, guess: 'blind' | 'right'): Cell => {
    const cells: Cell[] = [];
    for (const approach of APPROACHES) {
      const answers = guess === 'right' ? ANSWERS.filter((a) => ANSWERS_TO[a] === approach) : [...ANSWERS];
      for (const answer of answers) {
        const deployment: Deployment = reserve ? { [reserve]: 'reserve' } : {};
        cells.push(
          cell(RESERVE_ATTACKER, RESERVE_DEFENDER, {
            attack: { opening: approach },
            defend: { opening: answer, deployment, rounds: commit ? commitRounds(commit, approach === 'flank') : [] },
          }, { turns }),
        );
      }
    }
    return mean(cells);
  };
  rows.push({ side: 'defend', reserve: null, commit: null, guess: 'blind', cell: defend(null, null, 'blind') });
  rows.push({ side: 'defend', reserve: null, commit: null, guess: 'right', cell: defend(null, null, 'right') });
  for (const reserve of FIGHTING) {
    for (const commit of COMMITS) rows.push({ side: 'defend', reserve, commit, guess: 'blind', cell: defend(reserve, commit, 'blind') });
  }

  const attack = (reserve: HullClass | null, commit: Commit | null): Cell => {
    const cells: Cell[] = [];
    for (const approach of APPROACHES) {
      for (const answer of ANSWERS) {
        const deployment: Deployment | undefined = reserve ? { [reserve]: 'reserve' } : undefined;
        cells.push(
          cell(RESERVE_ATTACKER, RESERVE_DEFENDER, {
            attack: { opening: approach, ...(deployment ? { deployment } : {}), rounds: commit ? commitRounds(commit, false) : [] },
            defend: { opening: answer },
          }, { turns }),
        );
      }
    }
    return mean(cells);
  };
  rows.push({ side: 'attack', reserve: null, commit: null, guess: 'blind', cell: attack(null, null) });
  for (const reserve of FIGHTING) {
    for (const commit of ['late', 'never'] as const) rows.push({ side: 'attack', reserve, commit, guess: 'blind', cell: attack(reserve, commit) });
  }
  return rows;
}

/* --------------------------------------------------------------------------
 * 4. Does the single roll still fight the same battles?
 * ------------------------------------------------------------------------ */

export interface ParityRow {
  label: string;
  once: { took: number; atkLost: number; defLost: number };
  rounds: { took: number; atkLost: number; defLost: number };
}

/**
 * The cases `scripts/calibrate-rounds.mjs` fights, with doctrine's choices on
 * both sides: the same battle fought in one exchange and in rounds.
 */
export function parity(turns = 40): { rows: ParityRow[]; drift: number } {
  const rows: ParityRow[] = [];
  let drift = 0;
  for (const [a, d] of [[6, 12], [8, 12], [10, 10], [12, 10], [15, 10], [20, 10], [30, 10]] as const) {
    for (const screen of [0, 6]) {
      const attacker: ShipStack = { battleship: a, ...(screen ? { escort: screen } : {}), lifter: LAB_LIFT };
      const defender: ShipStack = { battleship: d };
      const aW = weight(attacker);
      const dW = weight(defender);
      const row: ParityRow = {
        label: `${a}bb+${screen}esc vs ${d}bb`,
        once: { took: 0, atkLost: 0, defLost: 0 },
        rounds: { took: 0, atkLost: 0, defLost: 0 },
      };
      for (const [mode, rounded] of [['once', false], ['rounds', true]] as const) {
        for (let t = 1; t <= turns; t++) {
          const r = trial(attacker, defender, 4, t, 'profiteer', 'stand', rounded, { refuge: true });
          row[mode].took += (r.took ? 1 : 0) / turns;
          row[mode].atkLost += Math.max(0, 1 - r.attackerWeightLeft / aW) / turns;
          row[mode].defLost += Math.max(0, 1 - r.defenderWeightLeft / dW) / turns;
        }
      }
      drift +=
        Math.abs(row.once.took - row.rounds.took) +
        Math.abs(row.once.atkLost - row.rounds.atkLost) +
        Math.abs(row.once.defLost - row.rounds.defLost);
      rows.push(row);
    }
  }
  return { rows, drift };
}
