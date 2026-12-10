import { z } from 'zod';
import {
  BATTLESHIP_EQUIVALENT,
  HULL_CLASSES,
  HULL_SPEC,
  HullClassSchema,
  type HullClass,
  type ShipStack,
  mergeStacks,
  normaliseStack,
  orbitalWeightOf,
  strikeStack,
  subtractStack,
  tonsIn,
  torpedoStrike,
  tonsOfClass,
} from './hulls.js';
import { rollD20 } from './checks.js';

/**
 * The fight in orbit, fought in rounds (`docs/design-2026-12-07-combat.md`).
 *
 * The player's battles use this; everyone else's keep the single exchange in
 * `resolveBattle`. Everything outside the fight in orbit — the sides, the
 * pacts, the torpedo strike, the landing, the officers, the report — is the
 * same code for both, so this module knows nothing about worlds or factions:
 * it takes two sides' stacks, their might and the choices, and hands back what
 * is left and how the fight ended.
 *
 * Pure. Each round has its own seeded d20, so a fought battle replays exactly.
 */

/** Where a class stands in the battle. A wing is the attacker's flanking force. */
export const POSITIONS = ['van', 'line', 'wing', 'reserve'] as const;
export const PositionSchema = z.enum(POSITIONS);
export type Position = (typeof POSITIONS)[number];

/** How the attacker comes in, chosen once, before the first round. */
export const APPROACHES = ['direct', 'flank', 'standoff'] as const;
export const ApproachSchema = z.enum(APPROACHES);
export type Approach = (typeof APPROACHES)[number];

/** How the defender meets it — each the answer to one approach. */
export const ANSWERS = ['hold_line', 'guard_flanks', 'close_range'] as const;
export const AnswerSchema = z.enum(ANSWERS);
export type Answer = (typeof ANSWERS)[number];

/** Which approach each answer is the answer to. */
export const ANSWERS_TO: Record<Answer, Approach> = {
  hold_line: 'direct',
  guard_flanks: 'flank',
  close_range: 'standoff',
};

export const POSTURES = ['press', 'steady', 'pull_back'] as const;
export const PostureSchema = z.enum(POSTURES);
export type Posture = (typeof POSTURES)[number];

/** What a side's fire goes at, beyond the loss order. */
export const FOCI = ['line', 'heavy', 'lift'] as const;
export const FocusSchema = z.enum(FOCI);
export type Focus = (typeof FOCI)[number];

export const RoundOrdersSchema = z.object({
  posture: PostureSchema.default('steady'),
  focus: FocusSchema.default('line'),
  /** Commit the reserve: it fights from this round on. */
  commit: z.boolean().default(false),
  /** Break off this round instead of fighting it. */
  withdraw: z.boolean().default(false),
});
export type RoundOrders = z.infer<typeof RoundOrdersSchema>;
export type RoundOrdersInput = z.input<typeof RoundOrdersSchema>;

/** Which position each class stands in. A class left out stands where `defaultPosition` puts it. */
export const DeploymentSchema = z.partialRecord(HullClassSchema, PositionSchema);
export type Deployment = z.infer<typeof DeploymentSchema>;

/**
 * What the two sides can settle before first blood
 * (`docs/design-2026-12-07-combat.md` §3). Named from the player's side.
 */
export const PARLEY_TERMS = ['fight', 'they_withdraw', 'we_withdraw', 'pay', 'surrender'] as const;
export const ParleyTermSchema = z.enum(PARLEY_TERMS);
export type ParleyTerm = (typeof PARLEY_TERMS)[number];

export const ParleyChoiceSchema = z.object({
  term: ParleyTermSchema,
  /** What the player pays them to leave, for `pay`: at least the offer's price. */
  pay: z.number().int().min(0).optional(),
});
export type ParleyChoice = z.infer<typeof ParleyChoiceSchema>;

/** One term as the other side sees it: whether it would accept, and why not. */
export const ParleyOfferSchema = z.object({
  term: ParleyTermSchema,
  open: z.boolean(),
  /** For `pay`: the least it takes. */
  price: z.number().int().min(0).optional(),
  /** Why a closed term is closed, in a sentence. */
  why: z.string().optional(),
});
export type ParleyOffer = z.infer<typeof ParleyOfferSchema>;

/**
 * One side's choices in one battle — what the journal records for the player.
 *
 * Every field is optional: what is missing is filled by `battlePolicy`, which
 * is how an older journal, a bot and a player who left a control alone all
 * reach the same answer.
 */
export const SideChoicesSchema = z.object({
  /** On arrival over a world held by a power at peace with the player: fight, or stand off. */
  approach: z.enum(['attack', 'standoff']).optional(),
  /** What was settled before first blood. Absent: they fight. */
  parley: ParleyChoiceSchema.optional(),
  deployment: DeploymentSchema.optional(),
  /** An approach when attacking, an answer when defending. */
  opening: z.union([ApproachSchema, AnswerSchema]).optional(),
  rounds: z.array(RoundOrdersSchema).default([]),
  /** After the orbit is won: take the world, or hold over it as a guard does. */
  ground: z.enum(['take', 'hold']).optional(),
});
export type SideChoices = z.infer<typeof SideChoicesSchema>;
export type SideChoicesInput = z.input<typeof SideChoicesSchema>;

/** Rounds fought in orbit before both sides settle where they are. */
export const MAX_ROUNDS = 3;
/** Of an engaged side's powered weight, the share it destroys a round. */
export const ROUND_FIRE = 0.25;
/** Of the fire on a side, the share the van takes first while it lasts. */
export const VAN_SHARE = 0.5;
/** What the right answer to an approach is worth, and the wrong one costs. */
export const COUNTER_EDGE = 0.15;
/** Press deals and takes this much more; pulling back, this much less. */
export const POSTURE_SWING = 0.25;
/** Of a side's fire, the share a focus redirects. */
export const FOCUS_DEEP = 0.5;
/** What a focus costs in total fire: aimed fire is slower fire. */
export const FOCUS_COST = 0.9;

/**
 * The roles a class plays here, read off its spec rather than named, so a skin
 * that renames the classes changes nothing:
 *
 * - **armed**: it carries real weight into a fight (a tenth of a line hull's or
 *   more). A side with none of these has lost the orbit.
 * - **screen**: the armed class spent first, which stands in the van.
 * - **strike**: it fires a salvo before the fleets close.
 * - **carrier**: it puts troops down.
 */
const LINE = BATTLESHIP_EQUIVALENT;
export const ARMED: HullClass[] = HULL_CLASSES.filter((h) => HULL_SPEC[h].orbitalWeight >= LINE / 30);
const SCREEN: HullClass = [...ARMED].sort((a, b) => HULL_SPEC[a].lossOrder - HULL_SPEC[b].lossOrder)[0]!;
export const STRIKE: HullClass[] = HULL_CLASSES.filter((h) => torpedoStrike([{ [h]: 1 }]) > 0);
export const CARRIER: HullClass[] = HULL_CLASSES.filter((h) => HULL_SPEC[h].carry > 0);

/**
 * Where a class stands unless told otherwise: the screen in the van, the rest
 * of the armed classes in the line, everything that cannot fight held back.
 */
export function defaultPosition(hull: HullClass): Position {
  if (hull === SCREEN) return 'van';
  return ARMED.includes(hull) ? 'line' : 'reserve';
}

export type Positions = Record<Position, ShipStack>;

const empty = (): Positions => ({ van: {}, line: {}, wing: {}, reserve: {} });

/**
 * A stack split into positions. A defender has no wing, and an attacker that
 * is not flanking fights its wing in the line.
 */
export function deploy(stack: ShipStack, deployment: Deployment | undefined, wing: boolean): Positions {
  const out = empty();
  for (const hull of HULL_CLASSES) {
    const n = stack[hull] ?? 0;
    if (n <= 0) continue;
    let at = deployment?.[hull] ?? defaultPosition(hull);
    if (at === 'wing' && !wing) at = 'line';
    out[at] = mergeStacks(out[at], { [hull]: n });
  }
  return out;
}

export function rejoin(p: Positions): ShipStack {
  return normaliseStack(mergeStacks(mergeStacks(p.van, p.line), mergeStacks(p.wing, p.reserve)));
}

const BE = LINE;
const weightOf = (stacks: ShipStack[]): number => stacks.reduce((n, s) => n + orbitalWeightOf(s), 0) / BE;

/** One side of the fight, as the round sees it. */
export interface RoundSide {
  /** Each contingent's positions, by faction. */
  contingents: Map<string, Positions>;
  /** The might modifier the side fights at, officers and doctrine included. */
  mod: number;
  /** False for a side that will not break off: crusading, or a holder on `hold`. */
  mayWithdraw: boolean;
  /** The odds against it at which its policy breaks off. */
  breakAt: number;
}

/** Which positions are firing and being fired on this round. */
function engaged(
  p: Positions,
  round: number,
  committed: boolean,
  wingArrived: boolean,
): ShipStack[] {
  const out = [p.van, p.line];
  if (wingArrived || round >= 2) out.push(p.wing);
  if (committed) out.push(p.reserve);
  return out;
}

export interface FightInput {
  attack: RoundSide;
  defend: RoundSide;
  approach: Approach;
  answer: Answer;
  /** The battle's salt, without a round; each round adds its own. */
  salt: string;
  turn: number;
  /**
   * The orders for a round. Handed the fight so far, so a caller that must
   * stop and ask can say where things stand.
   */
  ordersFor: (side: 'attack' | 'defend', round: number, view: RoundView, soFar: FightSoFar) => RoundOrders;
}

/** What a side can see before it gives a round's orders. */
export interface RoundView {
  round: number;
  /** Battleship-equivalents engaged and in reserve, per side. */
  attackWeight: number;
  defendWeight: number;
  attackReserve: number;
  defendReserve: number;
  attackMod: number;
  defendMod: number;
}

export interface RoundRecord {
  round: number;
  roll: number;
  /** Null on a round that was a withdrawal or a range round. */
  attackFire: number;
  defendFire: number;
  orders: { attack: RoundOrders; defend: RoundOrders };
  /** What happened: an exchange, a range round, or a side breaking off. */
  kind: 'exchange' | 'range' | 'attacker_withdrew' | 'defender_withdrew';
  /** Each contingent's stack before and after this round. */
  before: { attack: Map<string, ShipStack>; defend: Map<string, ShipStack> };
  after: { attack: Map<string, ShipStack>; defend: Map<string, ShipStack> };
}

/** Where a fight stands between rounds. */
export interface FightSoFar {
  rounds: RoundRecord[];
  attack: Map<string, Positions>;
  defend: Map<string, Positions>;
  committed: { attack: boolean; defend: boolean };
}

export type FightEnd =
  | 'attacker_withdrew'
  | 'defender_withdrew'
  | 'attacker_destroyed'
  | 'defender_destroyed'
  | 'stalemate';

export interface FightResult {
  end: FightEnd;
  rounds: RoundRecord[];
  /** What each side has left, positions intact, before any withdrawal is bled. */
  attack: Map<string, Positions>;
  defend: Map<string, Positions>;
  /** Whether each side's reserve was committed by the end: what a withdrawal can leave with. */
  committed: { attack: boolean; defend: boolean };
}

const snapshot = (side: Map<string, Positions>): Map<string, ShipStack> =>
  new Map([...side].map(([id, p]) => [id, rejoin(p)]));

const sideStacks = (side: Map<string, Positions>, pick: (p: Positions) => ShipStack[]): ShipStack[] =>
  [...side.values()].flatMap(pick);

/** Spend `tons` out of a stack, the named class first, then the loss order. */
export function takeFirst(stack: ShipStack, tons: number, first: HullClass): ShipStack {
  let left = normaliseStack(stack);
  let owed = tons;
  const each = HULL_SPEC[first].tonnage;
  const n = Math.min(left[first] ?? 0, Math.ceil(owed / each));
  if (n > 0) {
    left = subtractStack(left, { [first]: n });
    owed -= n * each;
  }
  return owed > 0 ? strikeStack(left, owed).left : left;
}

/**
 * Charge `tons` to the positions of one contingent.
 *
 * The van takes `VAN_SHARE` first while it lasts; the rest falls on the other
 * engaged positions by tonnage. A wing's share of the enemy's fire goes past
 * the van at the reserve, and a focus redirects part of it to the class it
 * names — the lift wherever it stands, or the heaviest hulls.
 */
function charge(
  p: Positions,
  tons: number,
  opts: { round: number; committed: boolean; wingArrived: boolean; toReserve: number; focus: Focus },
): void {
  if (tons <= 0) return;
  let owed = tons;

  // The flanking wing's fire, past the van, at the reserve.
  if (opts.toReserve > 0 && tonsIn(p.reserve) > 0) {
    const t = Math.min(tonsIn(p.reserve), opts.toReserve);
    p.reserve = strikeStack(p.reserve, t).left;
    owed -= t;
  }

  // A focus on the lift reaches transports wherever they stand.
  if (opts.focus === 'lift') {
    const aimed = owed * FOCUS_DEEP;
    let spent = 0;
    for (const at of POSITIONS) {
      for (const hull of CARRIER) {
        const carried = (p[at][hull] ?? 0) * HULL_SPEC[hull].tonnage;
        if (carried <= 0 || spent >= aimed) continue;
        const t = Math.min(carried, aimed - spent);
        p[at] = takeFirst(p[at], t, hull);
        spent += t;
      }
    }
    owed -= spent;
  }

  const fighting: Position[] = ['line'];
  if (opts.wingArrived || opts.round >= 2) fighting.push('wing');
  if (opts.committed) fighting.push('reserve');

  // A focus on the heavy hulls goes past the van.
  const deep = opts.focus === 'heavy' ? FOCUS_DEEP : 0;
  const vanTons = tonsIn(p.van);
  const onVan = deep > 0 ? Math.min(vanTons, owed * VAN_SHARE * (1 - deep)) : Math.min(vanTons, owed * VAN_SHARE);
  if (onVan > 0) {
    p.van = strikeStack(p.van, onVan).left;
    owed -= onVan;
  }
  const total = fighting.reduce((n, at) => n + tonsIn(p[at]), 0);
  if (total > 0 && owed > 0) {
    for (const at of fighting) {
      const share = (owed * tonsIn(p[at])) / total;
      p[at] = strikeStack(p[at], Math.min(share, tonsIn(p[at])), deep).left;
    }
    owed = 0;
  }
  // Whatever the engaged positions could not absorb falls on the van, then the
  // reserve: a side that is all transports behind a broken line is not safe.
  if (owed > 0 && tonsIn(p.van) > 0) {
    const t = Math.min(owed, tonsIn(p.van));
    p.van = strikeStack(p.van, t).left;
    owed -= t;
  }
}

/** Spread a side's tonnage loss over its contingents by what each has engaged. */
function chargeSide(
  side: Map<string, Positions>,
  weightLost: number,
  weight: number,
  opts: { round: number; committed: boolean; wingArrived: boolean; toReserveShare: number; focus: Focus },
): void {
  if (weight <= 0 || weightLost <= 0) return;
  const fraction = Math.min(1, weightLost / weight);
  for (const p of side.values()) {
    const engagedTons = engaged(p, opts.round, opts.committed, opts.wingArrived).reduce((n, s) => n + tonsIn(s), 0);
    const tons = engagedTons * fraction;
    charge(p, tons, {
      round: opts.round,
      committed: opts.committed,
      wingArrived: opts.wingArrived,
      toReserve: tons * opts.toReserveShare,
      focus: opts.focus,
    });
  }
}

const postureFactor = (p: Posture): number =>
  p === 'press' ? 1 + POSTURE_SWING : p === 'pull_back' ? 1 - POSTURE_SWING : 1;

/** Round salt: the battle's, plus the round. */
export const roundSalt = (salt: string, round: number): string => `${salt}:r${round}`;

/**
 * Fight the orbit in rounds, until a side breaks off, is destroyed, or
 * `MAX_ROUNDS` pass with both still there.
 */
export function fightRounds(input: FightInput): FightResult {
  const { attack, defend, approach, answer } = input;
  const atk = new Map([...attack.contingents].map(([id, p]) => [id, { ...p }]));
  const def = new Map([...defend.contingents].map(([id, p]) => [id, { ...p }]));
  const committed = { attack: false, defend: false };
  const rounds: RoundRecord[] = [];
  const countered = ANSWERS_TO[answer] === approach;

  const weights = () => {
    const r = rounds.length + 1;
    return {
      attackWeight: weightOf(sideStacks(atk, (p) => engaged(p, r, committed.attack, approach !== 'flank'))),
      defendWeight: weightOf(sideStacks(def, (p) => engaged(p, r, committed.defend, true))),
      attackReserve: weightOf(sideStacks(atk, (p) => (committed.attack ? [] : [p.reserve]))),
      defendReserve: weightOf(sideStacks(def, (p) => (committed.defend ? [] : [p.reserve]))),
    };
  };
  // A side with nothing that can shoot has lost the orbit, whatever it still
  // has afloat: transports and listeners do not hold an orbit against guns.
  const armed = (side: Map<string, Positions>) => sideStacks(side, (p) => [rejoin(p)]).some((s) => ARMED.some((h) => (s[h] ?? 0) > 0));

  for (let r = 1; r <= MAX_ROUNDS; r++) {
    if (!armed(def)) return { end: 'defender_destroyed', rounds, attack: atk, defend: def, committed };
    if (!armed(atk)) return { end: 'attacker_destroyed', rounds, attack: atk, defend: def, committed };

    // A side with nothing engaged fights with its reserve: there is nothing
    // left in front of it to hide behind.
    if (weights().attackWeight <= 0) committed.attack = true;
    if (weights().defendWeight <= 0) committed.defend = true;
    const w = weights();
    const view: RoundView = { round: r, ...w, attackMod: attack.mod, defendMod: defend.mod };
    const soFar: FightSoFar = { rounds, attack: atk, defend: def, committed };
    const aOrders = input.ordersFor('attack', r, view, soFar);
    const dOrders = input.ordersFor('defend', r, view, soFar);
    if (aOrders.commit) committed.attack = true;
    if (dOrders.commit) committed.defend = true;

    const before = { attack: snapshot(atk), defend: snapshot(def) };
    const roll = rollD20(input.turn, roundSalt(input.salt, r));
    const record = (kind: RoundRecord['kind'], attackFire: number, defendFire: number): void => {
      rounds.push({
        round: r, roll, attackFire, defendFire, kind,
        orders: { attack: aOrders, defend: dOrders },
        before, after: { attack: snapshot(atk), defend: snapshot(def) },
      });
    };

    // A side that breaks off does so before the round is fought. Both at once
    // is the attacker giving up the attack: the defender was already home.
    if (aOrders.withdraw && attack.mayWithdraw) {
      record('attacker_withdrew', 0, 0);
      return { end: 'attacker_withdrew', rounds, attack: atk, defend: def, committed };
    }
    if (dOrders.withdraw && defend.mayWithdraw) {
      record('defender_withdrew', 0, 0);
      return { end: 'defender_withdrew', rounds, attack: atk, defend: def, committed };
    }

    // A standoff's first round is fought at range: the boats fire again and
    // the lines do not close. Closing the range cancels it.
    if (r === 1 && approach === 'standoff' && !countered) {
      const aBoats = torpedoStrike(sideStacks(atk, (p) => [p.line, p.wing]));
      const dBoats = torpedoStrike(sideStacks(def, (p) => [p.line, p.van]));
      const aTons = sideStacks(def, (p) => [p.van, p.line]).reduce((n, s) => n + tonsIn(s), 0);
      const dTons = sideStacks(atk, (p) => [p.van, p.line, p.wing]).reduce((n, s) => n + tonsIn(s), 0);
      for (const p of def.values()) {
        const t = tonsIn(p.van) + tonsIn(p.line);
        if (aTons > 0 && t > 0) charge(p, (aBoats * t) / aTons, { round: r, committed: false, wingArrived: true, toReserve: 0, focus: 'line' });
      }
      for (const p of atk.values()) {
        const t = tonsIn(p.van) + tonsIn(p.line) + tonsIn(p.wing);
        if (dTons > 0 && t > 0) charge(p, (dBoats * t) / dTons, { round: r, committed: false, wingArrived: true, toReserve: 0, focus: 'line' });
      }
      record('range', aBoats, dBoats);
      continue;
    }

    // A wing arriving on round 2 opens with its boats: a salvo past the screen
    // at the reserve, or, on a guarded flank, into the van like any strike.
    let wingSalvo = 0;
    if (r === 2 && approach === 'flank') {
      wingSalvo = torpedoStrike(sideStacks(atk, (p) => [p.wing]));
      if (wingSalvo > 0) {
        const tons = sideStacks(def, (p) => [rejoin(p)]).reduce((n, st) => n + tonsIn(st), 0);
        for (const p of def.values()) {
          const share = tons > 0 ? (wingSalvo * tonsIn(rejoin(p))) / tons : 0;
          if (share <= 0) continue;
          if (countered) {
            charge(p, share, { round: r, committed: committed.defend, wingArrived: true, toReserve: 0, focus: 'line' });
          } else {
            charge(p, share, { round: r, committed: committed.defend, wingArrived: true, toReserve: share, focus: 'line' });
          }
        }
      }
    }

    const swing = (roll - 10.5) / 22;
    // The right answer to an approach favours the defender; the wrong one, on
    // a direct assault, catches its line spread thin.
    const dEdge = countered && approach === 'direct' && r === 1 ? 1 + COUNTER_EDGE : 1;
    const aEdge = !countered && approach === 'direct' && answer === 'guard_flanks' && r === 1 ? 1 + COUNTER_EDGE : 1;
    const wingPresent = approach === 'flank' && r >= 2;
    const wingWeight = wingPresent ? weightOf(sideStacks(atk, (p) => [p.wing])) : 0;
    const wingEdge = wingPresent && countered ? 1 - COUNTER_EDGE : 1;

    const aBase = w.attackWeight - wingWeight + wingWeight * wingEdge;
    const aFire =
      aBase * (1 + attack.mod / 20) * (1 + swing) * aEdge * postureFactor(aOrders.posture) *
      (aOrders.focus === 'line' ? 1 : FOCUS_COST);
    const dFire =
      w.defendWeight * (1 + defend.mod / 20) * (1 - swing) * dEdge * postureFactor(dOrders.posture) *
      (dOrders.focus === 'line' ? 1 : FOCUS_COST);

    // Each side loses what the other's fire reaches, scaled by how hard it is
    // itself pressing — pressing takes as well as deals.
    const dLost = ROUND_FIRE * aFire * postureFactor(dOrders.posture);
    const aLost = ROUND_FIRE * dFire * postureFactor(aOrders.posture);

    // An uncountered wing sends its share of the fire past the van at the
    // reserve; a guarded flank meets it, and it goes at the line like the rest.
    const toReserveShare = wingPresent && !countered && aBase > 0 ? (wingWeight * wingEdge) / aBase : 0;
    chargeSide(def, dLost, w.defendWeight, {
      round: r, committed: committed.defend, wingArrived: true, toReserveShare, focus: aOrders.focus,
    });
    chargeSide(atk, aLost, w.attackWeight, {
      round: r, committed: committed.attack, wingArrived: approach !== 'flank', toReserveShare: 0, focus: dOrders.focus,
    });
    record('exchange', aFire + wingSalvo, dFire);
  }

  if (!armed(def)) return { end: 'defender_destroyed', rounds, attack: atk, defend: def, committed };
  if (!armed(atk)) return { end: 'attacker_destroyed', rounds, attack: atk, defend: def, committed };
  return { end: 'stalemate', rounds, attack: atk, defend: def, committed };
}

/* --------------------------------------------------------------------------
 * The other side's choices
 * ------------------------------------------------------------------------ */

/** Weights over the approaches, by war ethic. Normalised where a choice cannot apply. */
const APPROACH_WEIGHTS: Record<string, Record<Approach, number>> = {
  opportunist: { direct: 0.2, flank: 0.6, standoff: 0.2 },
  crusading: { direct: 0.7, flank: 0.2, standoff: 0.1 },
  default: { direct: 0.5, flank: 0.25, standoff: 0.25 },
};
const ANSWER_WEIGHTS: Record<string, Record<Answer, number>> = {
  defensive: { hold_line: 0.3, guard_flanks: 0.5, close_range: 0.2 },
  crusading: { hold_line: 0.4, guard_flanks: 0.1, close_range: 0.5 },
  default: { hold_line: 0.5, guard_flanks: 0.25, close_range: 0.25 },
};

/** A seeded pick from weights, so the other side's opening is a guess and not a tell. */
function pick<T extends string>(weights: Record<T, number>, turn: number, salt: string): T {
  const keys = (Object.keys(weights) as T[]).filter((k) => weights[k] > 0).sort();
  const sum = keys.reduce((n, k) => n + weights[k], 0);
  // Two d20s for 400 values, as the officer draw does.
  const u = ((rollD20(turn, `${salt}:a`) - 1) * 20 + (rollD20(turn, `${salt}:b`) - 1)) / 400;
  let acc = 0;
  for (const k of keys) {
    acc += weights[k] / sum;
    if (u < acc) return k;
  }
  return keys[keys.length - 1]!;
}

/** The attacker's approach, by its ethic and what it brought. */
export function policyApproach(ethic: string | null, stack: ShipStack, turn: number, salt: string): Approach {
  const w = { ...(APPROACH_WEIGHTS[ethic ?? ''] ?? APPROACH_WEIGHTS.default!) };
  // Standoff without boats is a round of nothing; a flank without a wing to send is a direct assault.
  const strikers = STRIKE.reduce((n, h) => n + (stack[h] ?? 0), 0);
  if (strikers <= 0) w.standoff = 0;
  if (strikers + (stack[SCREEN] ?? 0) <= 0) w.flank = 0;
  return pick(w, turn, `${salt}:approach`);
}

export function policyAnswer(ethic: string | null, turn: number, salt: string): Answer {
  return pick({ ...(ANSWER_WEIGHTS[ethic ?? ''] ?? ANSWER_WEIGHTS.default!) }, turn, `${salt}:answer`);
}

/** Where the policy stands its classes for an approach: boats out on the wing when flanking. */
export function policyDeployment(approach: Approach | null, stack: ShipStack): Deployment {
  if (approach !== 'flank') return {};
  const strikers = STRIKE.filter((h) => (stack[h] ?? 0) > 0);
  const out: Deployment = {};
  for (const h of strikers.length > 0 ? strikers : [SCREEN]) out[h] = 'wing';
  return out;
}

/**
 * A round's orders when nobody gave any: steady, at the line, the reserve held,
 * and a break-off at the odds the side's stance names — the single exchange's
 * rule, asked again each round.
 */
export function policyOrders(side: 'attack' | 'defend', self: RoundSide, view: RoundView): RoundOrders {
  const own = side === 'attack' ? view.attackWeight * (1 + view.attackMod / 20) : view.defendWeight * (1 + view.defendMod / 20);
  const enemy = side === 'attack' ? view.defendWeight * (1 + view.defendMod / 20) : view.attackWeight * (1 + view.attackMod / 20);
  const withdraw = self.mayWithdraw && own > 0 && enemy >= own * self.breakAt;
  return { posture: 'steady', focus: 'line', commit: false, withdraw };
}

/* --------------------------------------------------------------------------
 * The parley
 * ------------------------------------------------------------------------ */

/** Of what the other side's fleet is worth, the share it asks to leave without a fight. */
export const PARLEY_PRICE_SHARE = 0.5;
/** Troops must outnumber the dug-in garrison this much before a holder gives its world up. */
export const SURRENDER_MARGIN = 1.5;
/** A holder whose resolve modifier is above this does not give a world up to a fleet in orbit. */
export const SURRENDER_RESOLVE = 2;

export interface ParleyInput {
  /** The side the player commands. */
  side: 'attack' | 'defend';
  /** Powered weight, battleship-equivalents times might: what the break-off test compares. */
  playerPower: number;
  enemyPower: number;
  /** Tons the other side has in the fight, which is what its price is reckoned on. */
  enemySize: number;
  playerMayWithdraw: boolean;
  enemyMayWithdraw: boolean;
  /** The odds against it at which the other side breaks off. */
  enemyBreakAt: number;
  playerPurse: number;
  /** A line of the player's own forbids paying for peace. */
  payForbidden: string | null;
  /** Only when the player attacks a world the other side holds. */
  surrender: null | {
    troops: number;
    garrisonEffective: number;
    holderResolveMod: number;
    holderCrusading: boolean;
  };
  pricePerSize: number;
}

/**
 * Which terms the other side will take, decided in code: the speech is
 * written around this, and the same function settles what the player picks,
 * so what was said and what happens cannot disagree.
 */
export function parleyOffers(p: ParleyInput): ParleyOffer[] {
  const outmatched = p.playerPower >= p.enemyPower * p.enemyBreakAt;
  const price = Math.max(
    1,
    Math.ceil(p.pricePerSize * p.enemySize * PARLEY_PRICE_SHARE * (p.enemyPower / Math.max(1e-9, p.enemyPower + p.playerPower))),
  );
  const offers: ParleyOffer[] = [{ term: 'fight', open: true }];
  offers.push(
    !p.enemyMayWithdraw
      ? { term: 'they_withdraw', open: false, why: 'they will not break off, whatever the odds' }
      : outmatched
        ? { term: 'they_withdraw', open: true }
        : { term: 'they_withdraw', open: false, why: 'they are not outmatched enough to leave for nothing' },
  );
  offers.push(
    p.playerMayWithdraw
      ? { term: 'we_withdraw', open: true }
      : { term: 'we_withdraw', open: false, why: 'your doctrine does not allow a withdrawal' },
  );
  offers.push(
    !p.enemyMayWithdraw
      ? { term: 'pay', open: false, price, why: 'they cannot be bought off' }
      : p.payForbidden
        ? { term: 'pay', open: false, price, why: `your own line forbids it: ${p.payForbidden}` }
        : p.playerPurse < price
          ? { term: 'pay', open: false, price, why: `they want ${price}, and the treasury holds ${p.playerPurse}` }
          : { term: 'pay', open: true, price },
  );
  if (p.side === 'attack' && p.surrender) {
    const s = p.surrender;
    const why = s.holderCrusading
      ? 'they do not give ground up'
      : s.holderResolveMod > SURRENDER_RESOLVE
        ? 'their resolve will not allow it'
        : !outmatched
          ? 'they are not outmatched'
          : s.troops <= s.garrisonEffective * SURRENDER_MARGIN
            ? 'the garrison believes it can hold'
            : null;
    offers.push(why ? { term: 'surrender', open: false, why } : { term: 'surrender', open: true });
  } else {
    offers.push({ term: 'surrender', open: false, why: 'they hold nothing here to give up' });
  }
  return offers;
}
