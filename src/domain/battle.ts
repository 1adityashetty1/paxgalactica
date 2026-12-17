import { z } from 'zod';
import { ShipStackSchema } from './hulls.js';
import { AnswerSchema, ApproachSchema, DeploymentSchema, ParleyOfferSchema, ParleyTermSchema, PositionSchema, RoundOrdersSchema } from './battle-rounds.js';

/**
 * A battle, as a record rather than a sentence.
 *
 * `resolveBattle` computes the seeded roll, both might modifiers, the powers
 * the 2:1 break-off test compares, the retreat loss percentage, proportional
 * per-contingent losses, the dug-in garrison value and the assault total — and
 * for the whole life of the project it flattened all of that into one line of
 * prose and threw the rest away. The player saw *"Fleets engage over Kalzir:
 * Meridian loses 24, defenders lose 20."* and had no way to learn which phase
 * decided it, what the roll was, or what was left standing.
 *
 * That got worse the moment war ethics gained mechanical force: a crusading
 * power refusing to break off, a defensive garrison fighting at 1.5x, an
 * opportunist's bonus against a distracted holder and an expansionist's
 * consolidated occupation are all invisible in play. We built mechanics nobody
 * could observe. `doctrinesFired` exists to answer exactly that.
 *
 * ## Built for a combat model that does not exist yet
 *
 * Combat resolves in a single tick today, and whether it should stay that way
 * is deliberately unsettled. So this is shaped as an **engagement made of
 * rounds**, each stamped with the turn it happened on, rather than as a flat
 * record of one exchange. Today an engagement opens and closes in one turn with
 * one or two rounds. If combat later spans turns, rounds append and `status`
 * stays `'ongoing'` — the schema and the renderer do not change. A richer
 * resolver changes the *producer*, not this.
 *
 * Nothing here is stored on `WorldState`. A report is derived from a battle
 * that already happened, it rides out on the turn report, and it is
 * reproducible by replaying the tick that made it — so persisting it would be a
 * second source of truth for something the journal can already regenerate.
 */

/** A battle's phases, in the order they are fought. */
export const BATTLE_PHASES = ['strike', 'orbital', 'ground'] as const;
export type BattlePhase = (typeof BATTLE_PHASES)[number];

export const BATTLE_OUTCOMES = [
  /** Nobody in orbit, nobody on the ground. Walked in. */
  'unopposed',
  /** Outmatched 2:1, the defending fleet scattered to another holding. */
  'defender_broke_off',
  /** Outmatched 2:1 the other way; the coalition fell back down its path. */
  'attacker_driven_off',
  /** Neither side broke: both traded losses proportionally. */
  'exchange',
  /** A defending fleet survived, so no landing was attempted at all. */
  'no_landing',
    /**
     * A holder cleared rivals out of its own orbit. Ship against ship only —
     * the garrison takes no part, because the squatters never held the ground
     * and there is none to take.
     */
    'orbit_cleared',
  /** The attackers won the orbitals and had nothing left to land. */
  'force_spent',
  /** The garrison broke and the world changed hands. */
  'world_taken',
  /** The garrison held and threw the landing back. */
  'landing_thrown_back',
  /**
   * Torpedo boats fired before the fleets closed.
   *
   * The one exchange in the battle that is superadditive: what it destroys is
   * not brought to the trade that follows, so it lowers both sides' losses
   * there as well.
   */
  'torpedo_strike',
  /**
   * The orbitals were won and there was nothing aboard to put ashore.
   *
   * A world is taken by the lift arm, so an all-warship fleet can sterilise a
   * system and take nothing. Distinct from `force_spent`, where there were
   * troops and they were destroyed getting there.
   */
  'no_lift',
] as const;
export type BattleOutcome = (typeof BATTLE_OUTCOMES)[number];

/** One faction's ships in this battle, before and after. */
export const ContingentSchema = z.object({
  factionId: z.string(),
  factionName: z.string(),
  before: z.number().int().min(0),
  after: z.number().int().min(0),
  /**
   * What it was made of, before and after.
   *
   * Two hull counts stopped being the whole story the moment a fleet could be
   * composed: a coalition that arrives with twelve ships and leaves with eight
   * has lost a very different battle depending on whether the four were escorts
   * or the entire lift arm. Optional, so a report from before classes existed
   * still parses; the renderer falls back to the totals.
   */
  stackBefore: ShipStackSchema.default({}),
  stackAfter: ShipStackSchema.default({}),
  /** The fleets it was made of, by name, in a campaign that keeps fleets. */
  fleets: z.array(z.string()).optional(),
});
export type Contingent = z.infer<typeof ContingentSchema>;

/**
 * An officer on the field, and what became of them.
 *
 * A unit of the fleet since item 122, so the order of battle lists them beside
 * the hulls — `fought` is everyone who walked away, whether or not their
 * effect fired, which `commandersFired` already reports.
 */
export const BattleOfficerSchema = z.object({
  id: z.string(),
  name: z.string(),
  factionId: z.string(),
  side: z.enum(['attack', 'defend']),
  fate: z.enum(['fought', 'lost', 'captured']),
});
export type BattleOfficer = z.infer<typeof BattleOfficerSchema>;

/**
 * How a battle ended, in two parts: what became of the fight in orbit, and
 * then of the ground. Every exit from `resolveBattle` sets them, so the battle
 * screen and the feed can draw the ending without reading prose.
 */
export const CONTEST_ENDS = [
  /** No fleet stood in the way: only a garrison, or nobody. */
  'uncontested',
  /** Settled at the parley, before first blood. */
  'terms',
  'defender_withdrew',
  /** Nothing left on the defending side that can shoot. */
  'defender_destroyed',
  'attacker_withdrew',
  'attacker_destroyed',
  /** Both still in orbit when the fighting stopped: no landing. */
  'stalemate',
] as const;
export const ContestEndSchema = z.enum(CONTEST_ENDS);
export type ContestEnd = z.infer<typeof ContestEndSchema>;

export const GROUND_ENDS = [
  /** The garrison broke and the world changed hands. */
  'taken',
  /** Given up at the parley: the world changed hands with its garrison. */
  'surrendered',
  /** The garrison held. */
  'thrown_back',
  /** The orbit was won and the attacker chose to hold over the world. */
  'held',
  /** The orbit was won with nobody aboard to land. */
  'no_lift',
  /** The orbit was won with nothing left of the attack. */
  'force_spent',
] as const;
export const GroundEndSchema = z.enum(GROUND_ENDS);

export const BattleEndSchema = z.object({
  contest: ContestEndSchema,
  /** Null where there was no ground to fight for: the attack ended in orbit, or a holder cleared its own. */
  ground: GroundEndSchema.nullable(),
  /** The term settled at the parley; null when they fought. */
  terms: ParleyTermSchema.nullable(),
});
export type BattleEnd = z.infer<typeof BattleEndSchema>;

export const BattleRoundSchema = z.object({
  /** Stamped per round so rounds can span turns without a schema change. */
  turn: z.number().int().min(0),
  phase: z.enum(BATTLE_PHASES),
  outcome: z.enum(BATTLE_OUTCOMES),
  /**
   * The two numbers the break-off test actually compared, rounded for display.
   * Zero on the ground phase, which compares an assault total to a garrison.
   */
  attackPower: z.number().int(),
  defendPower: z.number().int(),
  /** Ground phase only: the assault total against the garrison it faced. */
  assault: z.number().int().default(0),
  garrison: z.number().int().default(0),
  /** What the garrison fought as, after a defensive power's dug-in bonus. */
  garrisonEffective: z.number().int().default(0),
  attackers: z.array(ContingentSchema).default([]),
  defenders: z.array(ContingentSchema).default([]),
  /** The prose this round produced, kept so the log and the panel agree. */
  note: z.string().default(''),
  /** A battle fought in rounds: which round, its own roll, and each side's orders. */
  round: z.number().int().min(1).optional(),
  roll: z.number().int().optional(),
  orders: z.object({ attack: RoundOrdersSchema, defend: RoundOrdersSchema }).optional(),
});
export type BattleRound = z.infer<typeof BattleRoundSchema>;

export const BattleReportSchema = z.object({
  /** `${systemId}:${turn}` — stable and derivable, so it replays identically. */
  id: z.string(),
  systemId: z.string(),
  systemName: z.string(),
  turn: z.number().int().min(0),
  /**
   * The seeded d20 this battle turned on. Shown deliberately: the salt is
   * `combat:${systemId}:${turn}`, so it was always derivable, and the project
   * already writes every ability check to the log so a campaign's luck is
   * auditable. A battle should be no different.
   */
  roll: z.number().int(),
  attackMod: z.number().int(),
  defendMod: z.number().int(),
  /**
   * Which war ethics actually changed this battle, in plain words. Empty when
   * no doctrine altered the outcome — a crusading power that was never asked to
   * retreat does not appear here.
   */
  doctrinesFired: z.array(z.string()).default([]),
  /**
   * What the officers on the field actually changed, same convention as
   * `doctrinesFired`: only the ones that moved something appear.
   *
   * Its own list rather than more strings in that one, because they are
   * different kinds of fact. A doctrine is what a power IS and is true of every
   * battle it fights; a commander is who happened to be aboard this one, and
   * the interesting thing about them is that next turn they might not be.
   */
  commandersFired: z.array(z.string()).default([]),
  /**
   * Who led each side: a fleet's commander, or with none the senior officer
   * present. Absent from reports written before fleets had commanders.
   */
  leaders: z.object({ attack: z.string().nullable(), defend: z.string().nullable() }).optional(),
  /** How a battle fought in rounds was opened, and which side the player commanded. */
  tactics: z
    .object({
      approach: ApproachSchema,
      answer: AnswerSchema,
      commanded: z.enum(['attack', 'defend']).nullable(),
      deployment: z.object({ attack: DeploymentSchema, defend: DeploymentSchema }),
      /** After the orbit is won: take the world, or hold over it. */
      ground: z.enum(['take', 'hold']).optional(),
    })
    .optional(),
  /** Every officer on the field, by side, and whether they came through. */
  officers: z.array(BattleOfficerSchema).default([]),
  holderBefore: z.string().nullable(),
  holderAfter: z.string().nullable(),
  garrisonBefore: z.number().int().min(0),
  garrisonAfter: z.number().int().min(0),
  rounds: z.array(BattleRoundSchema).default([]),
  /** How it ended. Absent from reports written before the battle screen. */
  end: BattleEndSchema.optional(),
  /** The side the player gave its orders, in a battle fought in rounds. */
  commanded: z.enum(['attack', 'defend']).optional(),
  /** `'ongoing'` is unreachable today and is the multi-turn hook. */
  status: z.enum(['resolved', 'ongoing']).default('resolved'),
  /** The whole engagement in one line, as the event log records it. */
  note: z.string().default(''),
});
export type BattleReport = z.infer<typeof BattleReportSchema>;
export type BattleTactics = NonNullable<BattleReport['tactics']>;

/** Did this battle change who holds the world? */
export function changedHands(report: BattleReport): boolean {
  return report.holderBefore !== report.holderAfter;
}

/** Total hulls destroyed on both sides, for a one-line summary. */
export function totalLosses(report: BattleReport): { attackers: number; defenders: number } {
  let attackers = 0;
  let defenders = 0;
  for (const round of report.rounds) {
    for (const c of round.attackers) attackers += Math.max(0, c.before - c.after);
    for (const c of round.defenders) defenders += Math.max(0, c.before - c.after);
  }
  return { attackers, defenders };
}

/**
 * A battle the player commands, stopped at a choice
 * (`docs/design-2026-12-07-combat.md` §5). What the battle screen draws and
 * what the next choice answers. Built where the tick stopped, from the world
 * as it stood there, and thrown away once the choice is made.
 */
export const EngagementContingentSchema = z.object({
  factionId: z.string(),
  factionName: z.string(),
  stack: ShipStackSchema,
  /** By position, once the fight has begun; absent before it is drawn up. */
  positions: z.record(PositionSchema, ShipStackSchema).optional(),
});
export type EngagementContingent = z.infer<typeof EngagementContingentSchema>;

export const EngagementViewSchema = z.object({
  battleId: z.string(),
  /** Where the battle is: a world's id and name. */
  siteId: z.string(),
  siteName: z.string(),
  turn: z.number().int(),
  /** The side the player commands. */
  side: z.enum(['attack', 'defend']),
  need: z.object({ what: z.enum(['approach', 'parley', 'opening', 'round', 'ground']), round: z.number().int().min(0) }),
  /** At the approach: the peace an attack would break, said; null when none. */
  breaks: z.string().nullable().default(null),
  /** At the ground: why the world, taken, would rise; null when it would be held. */
  holdWarning: z.string().nullable().default(null),
  /** The terms on the table at the parley, and which the other side will take. */
  terms: z.array(ParleyOfferSchema).default([]),
  /** Who speaks for the other side: an officer, or the power's leader. */
  speaker: z.string().nullable().default(null),
  /** The power they speak for. */
  speakerFactionId: z.string().nullable().default(null),
  /** What they said. Written by the session, never by the tick; null until then. */
  speech: z.string().nullable().default(null),
  holder: z.string().nullable(),
  garrison: z.number().int().min(0),
  garrisonMax: z.number().int().min(0),
  attackers: z.array(EngagementContingentSchema),
  defenders: z.array(EngagementContingentSchema),
  attackMod: z.number().int(),
  defendMod: z.number().int(),
  /** Both openings, once they are chosen: they are revealed together. */
  approach: ApproachSchema.nullable(),
  answer: AnswerSchema.nullable(),
  /** Whether each side's reserve is in the fight yet. */
  committed: z.object({ attack: z.boolean(), defend: z.boolean() }),
  /** The rounds fought so far, as the report will carry them. */
  rounds: z.array(BattleRoundSchema),
  maxRounds: z.number().int(),
  /** False for a side that will not break off: crusading, or a holder on `hold`. */
  mayWithdraw: z.boolean(),
  /** Troops the attack would put down, for the ground choice. */
  troops: z.number().int().min(0).default(0),
  /** The player's battles already settled this turn: the screen shows how each ended first. */
  settled: z.array(BattleReportSchema).default([]),
});
export type EngagementView = z.infer<typeof EngagementViewSchema>;

/**
 * What the other side says at the parley, in plain words, built from the
 * terms it would take. The line the model's speech is held to, and the one
 * shown when there is no model to write it.
 */
export function plainParley(view: Pick<EngagementView, 'terms'>): string {
  const open = new Set(view.terms.filter((t) => t.open).map((t) => t.term));
  const price = view.terms.find((t) => t.term === 'pay')?.price;
  const lines: string[] = [];
  if (open.has('surrender')) lines.push('Let the garrison go and the place is yours.');
  if (open.has('they_withdraw')) lines.push('Give us the word and we leave the field.');
  else if (open.has('pay') && price !== undefined) lines.push(`Pay ${price} and we leave without a shot.`);
  else lines.push('We will not leave.');
  if (open.has('we_withdraw')) lines.push('Turn back now and nobody need die.');
  else lines.push('Fight, then.');
  return lines.join(' ');
}
