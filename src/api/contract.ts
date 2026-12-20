import { z } from 'zod';
import { CAMPAIGN_NAME } from '../engine/names.js';
import { CheatSchema } from '../domain/cheats.js';
import { AssignCommandOp, MergeFleetsOp, RelieveCommandOp, RenameFleetOp, SplitFleetOp } from '../domain/ops.js';
import { ConcessionSchema, RetractionSchema } from '../domain/diplomacy.js';
import { BattleReportSchema, EngagementViewSchema } from '../domain/battle.js';
import { AnswerSchema, ApproachSchema, DeploymentSchema, ParleyChoiceSchema, RoundOrdersSchema } from '../domain/battle-rounds.js';
import { RimEventKindSchema } from '../domain/events.js';
import { CheckOutcomeSchema, FactionStatsSchema, StatNameSchema } from '../domain/checks.js';
import { EpilogueViewSchema } from '../engine/epilogue.js';
import { OrderRumourSchema } from '../domain/intel.js';
import {
  LedgerSchema, WorldStateSchema } from '../domain/state.js';
import { ProviderIdSchema } from '../model/provider-ids.js';

/**
 * The client/server contract, Zod-first.
 *
 * Schemas rather than hand-written interfaces, for the same reason the game
 * state is Zod-first: there is then exactly ONE definition of every message.
 * The server validates real input against it (a browser is untrusted input like
 * any other), the client infers its types from it, and the two cannot drift —
 * a mismatch becomes a type error rather than a runtime surprise in a request
 * body.
 *
 * Domain schemas are imported, never restated. If `WorldState` gains a field,
 * it appears here automatically.
 */

/* ------------------------------------------------------------------ */
/* Shared fragments                                                     */
/* ------------------------------------------------------------------ */

export const OpRejectionSchema = z.object({
  code: z.string(),
  message: z.string(),
  op: z.unknown(),
});

export const CheckResultSchema = z.object({
  stat: StatNameSchema,
  roll: z.number().int(),
  modifier: z.number().int(),
  total: z.number().int(),
  difficulty: z.number().int(),
  outcome: CheckOutcomeSchema,
  margin: z.number().int(),
});



export const BriefingProjectSchema = z.object({
  id: z.string(),
  label: z.string(),
  where: z.string(),
  factionId: z.string(),
  factionName: z.string(),
  color: z.number().int(),
  progress: z.number().int(),
  duration: z.number().int(),
  remaining: z.number().int(),
  completesNextTurn: z.boolean(),
  isMovement: z.boolean(),
});

/**
 * A rival programme known to exist and nothing more — see `domain/intel.ts`.
 * No label, no type and no order id: a rumour names a place worth watching,
 * and shipping the id would let the player interrupt work they cannot see.
 */
export const BriefingRumourSchema = z.object({
  where: z.string(),
  /** `null` for a raid run dark: nobody can say whose it is. */
  factionId: z.string().nullable(),
  factionName: z.string(),
  color: z.number().int(),
  progress: z.number().int(),
  duration: z.number().int(),
  remaining: z.number().int(),
  completesNextTurn: z.boolean(),
  /** What kind of work — only when the player knows its owner well enough. */
  kind: z.string().optional(),
  /** What it will deliver — only when the player knows its owner better still. */
  delivers: z.string().nullable().optional(),
});

/** Rival work the player once saw in full and cannot see now. */
export const BriefingRememberedSchema = z.object({
  where: z.string(),
  factionId: z.string(),
  factionName: z.string(),
  color: z.number().int(),
  label: z.string(),
  kind: z.string(),
  delivers: z.string().nullable(),
  progress: z.number().int(),
  duration: z.number().int(),
  seenTurn: z.number().int(),
  live: z.boolean(),
  dueBy: z.number().int(),
});

/** One of the player's own operatives, and what it can see. */
export const BriefingWatchSchema = z.object({
  /** Which operative, so two on one world with one mission are two rows. */
  id: z.string().default(''),
  /** Who they are — what a player remembers about a network. */
  name: z.string().default(''),
  where: z.string(),
  systemId: z.string(),
  mission: z.string(),
  effect: z.string(),
  successChance: z.number().int(),
  sees: z.array(z.string()),
  /** A recruit with no mission yet. */
  awaiting: z.boolean().default(false),
  /** The turn a travelling operative is at work from; null once there. */
  arrives: z.number().int().nullable().default(null),
});

export const BriefingCompletionSchema = z.object({
  label: z.string(),
  where: z.string(),
  outcome: z.string(),
  factionId: z.string(),
  factionName: z.string(),
  color: z.number().int(),
  mine: z.boolean(),
});

/** Something the Rim did on its own — see `BriefingEvent` in `engine/briefing.ts`. */
export const BriefingEventSchema = z.object({
  id: z.string(),
  turn: z.number().int(),
  kind: RimEventKindSchema,
  title: z.string(),
  text: z.string(),
  flavour: z.string().nullable(),
  boon: z.boolean(),
  ongoing: z.boolean(),
  untilTurn: z.number().int().nullable(),
  where: z.string().nullable(),
});
export type BriefingEventView = z.infer<typeof BriefingEventSchema>;

export const BriefingWorldSchema = z.object({
  kind: z.enum(['restless', 'leaning', 'joined', 'rose']),
  systemId: z.string(),
  name: z.string(),
  factionId: z.string(),
  mine: z.boolean(),
  text: z.string(),
});

export const BriefingSchema = z.object({
  turn: z.number().int(),
  treasury: z.number().int(),
  ledger: LedgerSchema,
  completed: z.array(BriefingCompletionSchema),
  inProgress: z.array(BriefingProjectSchema),
  observed: z.array(BriefingProjectSchema),
  /** Work you know is happening and cannot identify. */
  rumoured: z.array(BriefingRumourSchema),
  /** Rival work you once saw in full and cannot see now. */
  remembered: z.array(BriefingRememberedSchema).default([]),
  /** Your operatives, and what each of them has to say. */
  watch: z.array(BriefingWatchSchema),
  /** Battles fought this turn, with the arithmetic that decided them. */
  battles: z.array(BattleReportSchema),
  /** What the Rim did on its own, this turn and still in force. */
  events: z.array(BriefingEventSchema).default([]),
  /** Worlds going restless, leaning, joining or rising — see `regard.ts`. */
  worlds: z.array(BriefingWorldSchema).default([]),
  /** What the court is doing to you, standing: estates in or out of favour, seats costing you, people held. */
  court: z.array(z.object({ text: z.string(), tone: z.enum(['good', 'bad', 'info']) })).default([]),
  /** Open ultimatums you made, were made of you, or declared in. */
  ultimatums: z.array(z.object({ text: z.string(), tone: z.enum(['good', 'bad', 'info']) })).default([]),
  /** Work that ended this turn without completing — see `endedLines`. */
  ended: z.array(z.object({ text: z.string(), tone: z.enum(['good', 'bad', 'info']) })).default([]),
  quiet: z.boolean(),
});

/** A declared-but-not-landed action, shown so staging is visible. */
export const StagedItemSchema = z.object({
  index: z.number().int().min(0),
  label: z.string(),
  narrative: z.string(),
  /**
   * Why this declaration can no longer be withdrawn, or null when it can.
   * Discard withdraws an order, never an attempt: once the dice are thrown or
   * the institutions have refused, what it cost is a fact of the turn.
   */
  binding: z.enum(['rolled', 'sent', 'refused', 'charge', 'record', 'attached']).nullable(),
});

export const EffectiveStatsSchema = z.object({
  /**
   * The player's stats as the game will actually roll them — terrain, the
   * senior officer's passive, dissent and every hostile `stat_debuff` already
   * applied.
   *
   * Shipped rather than computed on the client, and that is a consequence of
   * the fog rather than a convenience. `worldAsSeenBy` redacts operatives the
   * player has not caught, so the client can no longer see a rival's debuff —
   * and a client recomputing from the redacted world would draw a number
   * HIGHER than the one the dice are rolled against. This codebase already
   * calls that a lie; the honest version is to hide the cause and keep the
   * effect, which is what being sabotaged without knowing feels like anyway.
   *
   * Only the player's own, because it is derived from the true world: shipping
   * every faction's would hand back through arithmetic exactly what the
   * redaction above took away.
   */
  stats: FactionStatsSchema,
  /** The same power's sheet before any of it, so the panel can show both. */
  base: FactionStatsSchema,
  /**
   * The player's span of control — see `spanOfControl`. Shipped for `stats`'s
   * reason: it reads influence, and a hidden rival debuff on influence would
   * make a client-side figure read wider than the one the tick charges against.
   * Defaulted so a client talking to an older server still parses.
   */
  span: z
    .object({ held: z.number().int(), span: z.number().int(), over: z.number().int() })
    .default({ held: 0, span: 0, over: 0 }),
  /**
   * How much each of the player's warships holds a world down — see
   * `holdingFactor`. Shipped for `stats`'s reason: it reads resolve, and a
   * hidden rival debuff on resolve would make a client-side figure promise
   * more than the tick allows. Defaulted for an older server.
   */
  holding: z.number().default(1),
  /**
   * The player's ledger, for `stats`'s reason. A raid on you is a rumour in
   * your view — run dark, an unowned one — so `routeEarnings` on the redacted
   * world never subtracts it, and a client-side ledger read your route income
   * higher than the tick pays. Computed here from the true world. Optional so a
   * client talking to an older server still parses.
   */
  ledger: LedgerSchema.optional(),
  /**
   * The player's yards: tons a turn (`yardCapacityFor`), tons laid down this
   * turn so far, and tons still waiting in the queue. For `stats`'s reason —
   * capacity reads industry. Defaulted for an older server.
   */
  yards: z
    .object({ capacity: z.number().int(), used: z.number().int(), queued: z.number().int() })
    .default({ capacity: 0, used: 0, queued: 0 }),
});

export type EffectiveStats = z.infer<typeof EffectiveStatsSchema>;

export const DiscardResultSchema = z.object({
  discarded: z.number().int().min(0),
  /** Declarations left staged because they were already binding. */
  kept: z.number().int().min(0),
});
export type DiscardResult = z.infer<typeof DiscardResultSchema>;

export const ReactionViewSchema = z.object({
  factionId: z.string(),
  factionName: z.string(),
  color: z.number().int(),
  narrative: z.string(),
  /**
   * This power is asking to talk. An invitation the player may take up by
   * opening a channel — never a channel opened on their behalf, because a
   * channel disables the command line and End Turn.
   */
  approach: z
    .object({ opening: z.string(), about: z.string() })
    .nullable()
    .default(null),
  /** What this faction actually did, as applied. Empty when the batch was held back. */
  ops: z.array(z.unknown()).default([]),
  /** Non-null when the whole batch was rejected and nothing in it landed. */
  heldBack: z.number().int().nullable().default(null),
});

export const ChatMessageSchema = z.object({
  /**
   * `record` is not a voice. It is the engine writing down what became of the
   * conversation — used when an accord was refused, so the transcript replayed
   * into a persona says so rather than reading as an agreement that stands.
   */
  speaker: z.enum(['player', 'faction', 'record']),
  text: z.string(),
});

/* ------------------------------------------------------------------ */
/* Responses                                                            */
/* ------------------------------------------------------------------ */

/** Everything the client needs to draw the whole game. */
export const CampaignViewSchema = z.object({
  /**
   * The world **as the player sees it**: `pendingOrders` carries only the work
   * they can actually observe, so everything the client derives from it — the
   * map's in-transit fleets, the orders panel, a system's activity — narrows
   * with it rather than each component having to remember to filter.
   *
   * The server serves a redacted view rather than the campaign's own state.
   * See `domain/intel.ts` for what that costs: a rival's fleet total reads low
   * by whatever it has under way in secret, which is the fog working and must
   * be labelled as partial rather than presented as a count.
   */
  state: WorldStateSchema,
  /**
   * Where `state.eventLog` starts in the player's visible log, and how long
   * that log is in total.
   *
   * The log is the largest thing in a campaign — 61% of a real save's state at
   * turn 12, and growing ~37 entries a turn — and `pushState()` has eight call
   * sites, so shipping it whole re-sent ~220KB of history the client already
   * had, several times a turn. A full read sends everything (`from` 0); a push
   * sends only the tail.
   *
   * An index is a sound cursor because the visible log is **append-only and
   * order-stable**: `visibleTo` is fixed per entry, so entry `i` is always the
   * same entry. The client splices the tail onto what it holds and every
   * consumer still sees a complete log — the wire shrank, not the view.
   */
  eventLogFrom: z.number().int().min(0),
  eventLogTotal: z.number().int().min(0),
  /** Rival work known to exist and not identifiable. Never carries an order id. */
  rumours: z.array(OrderRumourSchema),
  staged: z.array(StagedItemSchema),
  /** What the dice are actually rolled against for the player. See the schema. */
  effective: EffectiveStatsSchema,
  /** Null before the first turn has been ended. */
  briefing: BriefingSchema.nullable(),
  /** Faction id of an open diplomatic channel, if any. */
  openChannel: z.string().nullable(),
  channelHistory: z.array(ChatMessageSchema),
  /**
   * What the other power has written down as conceded in the open channel, and
   * any of the player's own concessions its institutions will not have.
   *
   * On the view rather than only on the reply, because the channel panel draws
   * from state — and because seeing the bargain assemble as it is made is half
   * the reason concessions are recorded per message at all.
   */
  channelConcessions: z.array(ConcessionSchema).default([]),
  channelBlockers: z
    .array(z.object({ concession: z.string(), principle: z.string() }))
    .default([]),
  /**
   * What the other power will give up in this channel, what it already has,
   * and the terms it wrote past that and had struck — see `concessionBudget`.
   */
  channelBudget: z
    .object({ budget: z.number().int(), given: z.number().int(), over: z.array(z.string()) })
    .default({ budget: 0, given: 0, over: [] }),
  /**
   * Actions left this turn, and the allowance. Not part of `WorldState`: this
   * is a pacing rule about the player's turn, not a fact about the galaxy.
   */
  actionPoints: z.object({ left: z.number().int().min(0), perTurn: z.number().int().min(1) }),
  name: z.string(),
  /** Turns this campaign runs for, or null for one with no ending. */
  maxTurns: z.number().int().nullable(),
  /** The one random event a sandbox campaign fires every turn, or null. */
  sandboxEvent: RimEventKindSchema.nullable().default(null),
  /** Set once time has run out. While it is present the campaign is read-only. */
  epilogue: EpilogueViewSchema.nullable(),
  /**
   * A battle of the player's that the turn stopped at, or null. The screen is
   * the battle until it is settled; nothing else may be done meanwhile.
   */
  combat: EngagementViewSchema.nullable().default(null),
  /**
   * What this server process has spent on model calls, and the cap, for the
   * running total in the top bar (docs/architecture.md A.5). Under a pasted key
   * the game spends the player's money, and a total they cannot see is a bill
   * they cannot weigh.
   */
  spend: z
    .object({ usd: z.number().min(0), capUsd: z.number().min(0).nullable() })
    .default({ usd: 0, capUsd: null }),
});
export type CampaignView = z.infer<typeof CampaignViewSchema>;
export { EpilogueViewSchema };
export type { EpilogueView } from '../engine/epilogue.js';

/**
 * How many messages the player may send in one diplomatic channel.
 *
 * Diplomacy is deliberately unmetered by action points — a channel already
 * blocks the command line and End Turn, which is its own pacing — but
 * "unmetered" turned out to mean "unbounded", and an unbounded channel is a
 * hazard rather than a freedom. Every message re-sends the whole transcript
 * plus the persona (the Legate's voice alone is ~14k characters), so cost per
 * reply climbs with the length of the conversation, and the transcript the
 * extraction pass must read afterwards grows with it.
 *
 * Ten is chosen to sit well clear of any real negotiation: the live ones run
 * three or four exchanges, and the longest deliberately padded test reached
 * seven before it had plainly stopped going anywhere. This is a guard rail for
 * the accident — a player who keeps typing into a conversation that has
 * finished — not a budget anyone should feel.
 *
 * Counted in PLAYER messages, not entries, so it reads the way the player
 * experiences it: the faction's replies are not the player's to ration.
 */
export const MAX_CHANNEL_MESSAGES = 10;

/** Your own faction declining to carry out the order. */
export const RefusalViewSchema = z.object({
  by: z.string(),
  reason: z.string(),
  violated: z.string(),
});

/**
 * What came of a declaration or an accord, in one word — the state machine the
 * five nullable fields below encode, read once on the server by `outcomeKind`
 * so the browser and the counsellor's record cannot read them in different
 * orders, as they did.
 *
 * A declaration: `out_of_actions`, `inadmissible`, `unexpressed` (no mission
 * produces it), `negotiation` (it needs another power and nothing else in it
 * acted), `refused` (a red line), `rolled` (an open part was rolled) or `sent`
 * (covert work and groundwork only, never rolled). An accord: `agreed`,
 * `nothing_agreed` or `refused`. A defied compulsion is not a kind: its ops
 * land, so `defiance` rides on `rolled`, `sent` or `agreed`.
 */
export const OUTCOME_KINDS = [
  'out_of_actions',
  'inadmissible',
  'unexpressed',
  'negotiation',
  'refused',
  'rolled',
  'sent',
  'agreed',
  'nothing_agreed',
] as const;
export const OutcomeKindSchema = z.enum(OUTCOME_KINDS);
export type OutcomeKind = z.infer<typeof OutcomeKindSchema>;

/** The fields `outcomeKind` reads, so the engine's outcome and the wire's both fit. */
export interface OutcomeFields {
  refusal?: unknown;
  negotiation?: unknown;
  inadmissible?: string | null;
  outOfActions?: unknown;
  unexpressed?: boolean;
  check?: unknown;
  staged: number;
}

export function outcomeKind(o: OutcomeFields, via: 'declared' | 'accord'): OutcomeKind {
  if (o.outOfActions) return 'out_of_actions';
  if (o.refusal) return 'refused';
  if (via === 'accord') return o.staged > 0 ? 'agreed' : 'nothing_agreed';
  if (o.inadmissible) return o.unexpressed ? 'unexpressed' : 'inadmissible';
  if (o.negotiation && o.staged === 0) return 'negotiation';
  return o.check ? 'rolled' : 'sent';
}

export const ActionOutcomeSchema = z.object({
  kind: OutcomeKindSchema,
  narrative: z.string(),
  refusal: RefusalViewSchema.nullable().default(null),
  /**
   * The institutions objected and carried the order out anyway — a compulsion
   * defied rather than a red line crossed. Distinct from `refusal`, where
   * nothing happens at all.
   */
  defiance: RefusalViewSchema.nullable().default(null),
  /**
   * The action needs another power's agreement, so it was not rolled for and
   * nothing was staged. A treaty binds someone who is not the actor, and the
   * only place consent exists in this game is a transcript — so the arbiter
   * points at the channel instead of pricing a roll for someone else's assent.
   */
  negotiation: z
    .object({
      withFactionIds: z.array(z.string()),
      what: z.string(),
      supported: z.boolean(),
      channels: z.string(),
    })
    .nullable()
    .default(null),
  /**
   * The arbiter ruled the action cannot be attempted at all. The world does not
   * permit it — distinct from permitting it and having it fail. Carries the
   * arbiter's reason.
   */
  inadmissible: z.string().nullable().default(null),
  /**
   * The turn's actions are spent. The one non-outcome that is about the
   * player's turn rather than the world, which is why it carries the allowance
   * rather than a reason.
   */
  outOfActions: z.object({ perTurn: z.number().int().min(1) }).nullable().default(null),
  staged: z.number().int(),
  notes: z.array(z.string()),
  rejections: z.array(OpRejectionSchema),
  check: CheckResultSchema.nullable(),
  costUsd: z.number(),
  /**
   * The ops this declaration actually staged, as applied.
   *
   * Returned because the highest-value bug class in this project is a narrative
   * that claims something the ops do not do — a battle resolved in prose, an
   * agent owned by its own victim, a doctrine retirement announced with an empty
   * `retire`. Every one of those was found by reading the on-disk journal,
   * because this response used to carry narrative, check and counts only. They
   * are already in memory; withholding them only made the game harder to test
   * than to play.
   */
  ops: z.array(z.unknown()),
});
export type ActionOutcomeResponse = z.infer<typeof ActionOutcomeSchema>;

export const TurnOutcomeSchema = z.object({
  applied: z.number().int(),
  reactions: z.array(ReactionViewSchema),
  notes: z.array(z.string()),
  rejections: z.array(OpRejectionSchema),
  briefing: BriefingSchema,
  costUsd: z.number(),
  /**
   * The turn stopped at one of the player's battles: time has not passed, and
   * the next call is `POST /api/battle`. Null once the turn has landed. The
   * reactions and notes before the battle come with the stop; the ones after
   * it with the call that finishes the turn.
   */
  combat: EngagementViewSchema.nullable().default(null),
});

/** End the turn. `fight` asks to fight the player's battles on the battle screen. */
export const EndTurnRequestSchema = z.object({ fight: z.boolean().default(false) });

/** One choice in a battle the turn stopped at: whichever its `need` asks for. */
export const BattleOrderRequestSchema = z.object({
  battleId: z.string(),
  approach: z.enum(['attack', 'standoff']).optional(),
  parley: ParleyChoiceSchema.optional(),
  opening: z.union([ApproachSchema, AnswerSchema]).optional(),
  deployment: DeploymentSchema.optional(),
  round: RoundOrdersSchema.optional(),
  ground: z.enum(['take', 'hold']).optional(),
});
export type BattleOrderRequest = z.infer<typeof BattleOrderRequestSchema>;
export type TurnOutcomeResponse = z.infer<typeof TurnOutcomeSchema>;

export const PlayableFactionSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.number().int(),
  doctrine: z.string(),
});

/**
 * What the title screen shows of a save without opening it: whose campaign,
 * how far on, how long, and when it was last written. Read off the journal —
 * the seed entry names the player and the length, and every tick is a turn.
 */
export const SaveSummarySchema = z.object({
  name: z.string(),
  playerFactionId: z.string().nullable(),
  turn: z.number().int().min(0),
  maxTurns: z.number().int().nullable(),
  /** ISO time the save was last written, or null where the store keeps none. */
  savedAt: z.string().nullable(),
  finished: z.boolean(),
});
export type SaveSummary = z.infer<typeof SaveSummarySchema>;

export const FactionListSchema = z.object({
  factions: z.array(PlayableFactionSchema),
  /** Saved campaigns available to resume. */
  saves: z.array(z.string()),
  /** The same saves with whose, how far on and when, newest first. */
  saveDetails: z.array(SaveSummarySchema).default([]),
});

export const DeleteSaveRequestSchema = z.object({ name: z.string().regex(CAMPAIGN_NAME) });
export const DeleteSaveResultSchema = z.object({ deleted: z.boolean(), saveDetails: z.array(SaveSummarySchema) });

export const ChatReplySchema = z.object({
  reply: z.string(),
  /**
   * Everything the other power has written down as conceded so far in this
   * channel — its own record of the deal, not an inference from the prose.
   *
   * Sent on every reply so the player watches the bargain assemble. That is
   * half the value of recording per message: a term the persona took down too
   * generously is on screen while the conversation is still open, and either
   * party can strike it before it binds.
   */
  concessions: z.array(ConcessionSchema).default([]),
  /** Struck this message, with the in-character reason. */
  retractions: z.array(RetractionSchema).default([]),
  /**
   * Concessions by the PLAYER that its own institutions will not have.
   *
   * Flagged in the turn the line is approached rather than at signature. A red
   * line found at `/endtalk` refuses the whole accord after both sides have
   * agreed, costing a real negotiation for something the player would have
   * steered around had they been told.
   */
  blockers: z
    .array(z.object({ concession: z.string(), principle: z.string() }))
    .default([]),
  costUsd: z.number(),
});
export type ChatReply = z.infer<typeof ChatReplySchema>;

/* ------------------------------------------------------------------ */
/* Settings: who pays for the model calls                               */
/* ------------------------------------------------------------------ */

const KeyStateSchema = z.object({ hint: z.string(), source: z.enum(['stored', 'env']) });
const TierModelsViewSchema = z.object({ reasoning: z.string(), narrative: z.string(), flavor: z.string() });

/**
 * The settings screen's whole world (docs/architecture.md A.5, A.6).
 *
 * **A key goes in and never comes out.** `keys` carries a hint — `sk-or-…4f2a` —
 * and where the key came from, and that is all any route returns. The rule
 * `src/model/` already lives by: the credential is the server's, and the
 * browser is untrusted.
 */
export const SettingsViewSchema = z.object({
  provider: ProviderIdSchema,
  /** `env` when `PAXGALACTICA_PROVIDER` decides it, which the screen cannot override. */
  source: z.enum(['env', 'stored', 'default']),
  ready: z.boolean(),
  detail: z.string(),
  keys: z.object({ anthropic: KeyStateSchema.nullable(), openrouter: KeyStateSchema.nullable() }),
  /** The model each tier uses on each keyed provider, override applied. */
  models: z.object({ anthropic: TierModelsViewSchema, openrouter: TierModelsViewSchema }),
  /** What each tier uses with no override — what an empty field means. */
  defaults: z.object({ anthropic: TierModelsViewSchema, openrouter: TierModelsViewSchema }),
  spendCapUsd: z.number().nullable(),
  /** `env` when `PAXGALACTICA_SPEND_CAP` sets it. */
  capSource: z.enum(['env', 'stored']),
  spentUsd: z.number(),
  /** Stated up front, on the same screen as the key. */
  estimatePerTurnUsd: z.number(),
  /** The outcome of checking the key just pasted, when one was. */
  check: z
    .object({ status: z.enum(['ok', 'rejected', 'unchecked']), detail: z.string() })
    .nullable()
    .default(null),
});
export type SettingsView = z.infer<typeof SettingsViewSchema>;

const ModelOverrideSchema = z
  .string()
  .max(120)
  .regex(/^[\w.:/@-]*$/, 'a model id: letters, digits and . : / @ - only');

/**
 * Any subset of the settings, applied in one go. Empty strings in `models`
 * clear an override; `key: ''` is not a way to clear a key — `clearKey` is,
 * so a blank paste cannot silently delete one.
 */
export const SettingsUpdateSchema = z.object({
  provider: ProviderIdSchema.optional(),
  key: z
    .object({ provider: z.enum(['anthropic', 'openrouter']), key: z.string().min(1).max(400) })
    .optional(),
  clearKey: z.enum(['anthropic', 'openrouter']).optional(),
  spendCapUsd: z.number().min(0).max(10_000).nullable().optional(),
  models: z
    .object({
      provider: z.enum(['anthropic', 'openrouter']),
      reasoning: ModelOverrideSchema.optional(),
      narrative: ModelOverrideSchema.optional(),
      flavor: ModelOverrideSchema.optional(),
    })
    .optional(),
});
export type SettingsUpdate = z.infer<typeof SettingsUpdateSchema>;

/** Errors are structured, never bare strings, so the client can branch. */
export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.enum([
      'bad_request',
      'not_found',
      'conflict',
      'no_campaign',
      'model_error',
      'not_authenticated',
      'spend_cap',
      'internal',
    ]),
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

/* ------------------------------------------------------------------ */
/* Requests                                                             */
/* ------------------------------------------------------------------ */

export const NewCampaignRequestSchema = z.object({
  factionId: z.string().min(1),
  name: z.string().regex(CAMPAIGN_NAME).default('campaign'),
  /**
   * How many turns the campaign runs before it ends.
   *
   * Bounded at both ends on purpose: below 10 there is not enough time for a
   * multi-turn programme to land, and past 100 the ending stops being a
   * horizon the player can plan against. Omit for a campaign with no ending,
   * which is what every campaign was before this existed.
   */
  maxTurns: z.number().int().min(10).max(100).optional(),
  /**
   * A sandbox for looking at one random event (item 124): only that kind fires,
   * every turn, on a board set up so it can happen to the player.
   */
  sandboxEvent: RimEventKindSchema.optional(),
});

export const ActionRequestSchema = z.object({
  text: z.string().min(1).max(2000),
});

/**
 * A question put to the counsellor, or nothing for what they are worried
 * about. Trimmed and capped: it is the player's own words in the counsellor's
 * prompt, and an answer is held to 560 characters, so a question longer than
 * this would be asking for more than can be said.
 */
export const AdvisorRequestSchema = z.object({
  question: z.string().trim().max(400).optional(),
});

export const TalkRequestSchema = z.object({
  text: z.string().min(1).max(2000),
  /**
   * Kinds of the player's OWN concessions to strike from the record before the
   * other power answers. The player's side of the record is written by the
   * other power's persona, and a persona strikes only what it chooses to: "we
   * withdraw the cession" twice left the cession standing (playtest
   * 2026-10-19, S2). This is the player's hand on their own side.
   */
  strike: z.array(z.string().min(1).max(40)).max(6).default([]),
});

/**
 * One cheat from the in-game menu. The request IS the domain's `CheatSchema` —
 * a fixed set of shapes and values — so the menu cannot ask for anything the
 * reducer has not already enumerated.
 */
export const CheatRequestSchema = CheatSchema;

/** What a cheat did, for the player alone — never pushed into any prompt. */
export const CheatResultSchema = z.object({
  notes: z.array(z.string()),
  rejections: z.array(OpRejectionSchema),
});
export type CheatResult = z.infer<typeof CheatResultSchema>;

/**
 * Organising the player's own fleets — see `fleets.ts`. The op without its
 * `factionId`, which the server fills with the player's. Staged like a free
 * declaration: it costs no action, can be withdrawn, and no rival is told.
 */
export const OrganiseRequestSchema = z.discriminatedUnion('op', [
  RenameFleetOp.omit({ factionId: true }),
  SplitFleetOp.omit({ factionId: true }),
  MergeFleetsOp.omit({ factionId: true }),
  AssignCommandOp.omit({ factionId: true }),
  RelieveCommandOp.omit({ factionId: true }),
]);
export type OrganiseRequest = z.infer<typeof OrganiseRequestSchema>;
export const OrganiseResultSchema = z.object({ notes: z.array(z.string()) });

/** Omit `index` to clear everything; supply it to drop one declaration. */
export const DiscardRequestSchema = z.object({
  index: z.number().int().min(0).optional(),
});

export const ResumeRequestSchema = z.object({
  name: z.string().regex(CAMPAIGN_NAME),
});

/**
 * An uploaded campaign archive, base64 in JSON.
 *
 * Base64 rather than multipart: it keeps every request on this API a single
 * Zod-validated JSON body, and archives are a few KB — a journal is extremely
 * repetitive and gzips hard. The 8 MB cap is far above any real campaign and
 * exists so a stray file cannot be buffered into memory.
 */
export const ImportRequestSchema = z.object({
  archiveBase64: z.string().min(1).max(8 * 1024 * 1024),
  /** Save it under a different name; defaults to the name in the manifest. */
  name: z.string().regex(CAMPAIGN_NAME).optional(),
});

/** What an archive turned out to contain, reported after it is verified. */
export const ImportOutcomeSchema = z.object({
  name: z.string(),
  turn: z.number().int(),
  playerFactionId: z.string(),
  exportedAt: z.string(),
  journalEntries: z.number().int(),
  view: CampaignViewSchema,
});
export type ImportOutcome = z.infer<typeof ImportOutcomeSchema>;

/* ------------------------------------------------------------------ */
/* Server-sent events                                                   */
/* ------------------------------------------------------------------ */

/**
 * Model calls take 5–15 seconds. Without progress the browser looks broken
 * while working perfectly, so the server narrates what it is doing.
 */
export const ServerEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('progress'), label: z.string(), busy: z.boolean() }),
  z.object({ type: z.literal('state'), view: CampaignViewSchema }),
  /**
   * One power's answer, pushed the moment it is written rather than with the
   * other two at the end.
   *
   * End-of-turn is three reaction calls in sequence and was measured at 67s of
   * dead air before anything appeared. The calls are the same length; what
   * changes is that the first answer lands at ~22s instead of ~67s, and the
   * board moves with it.
   */
  z.object({ type: z.literal('reaction'), reaction: ReactionViewSchema }),
  z.object({ type: z.literal('error'), message: z.string() }),
]);
export type ServerEvent = z.infer<typeof ServerEventSchema>;

/* ------------------------------------------------------------------ */
/* The stateless transport                                              */
/* ------------------------------------------------------------------ */

/**
 * What every request but `GET /api/factions` carries.
 *
 * The server holds nothing between requests — it is built to run on Cloud
 * Run, where any request may land on any instance and none of them lasts. So
 * the browser holds the session and sends it each time; the server rebuilds
 * the campaign from it, does the work, and returns the next one. `session` is
 * opaque to the client: it stores and returns it and never reads it.
 *
 * `boot` marks the first read after the page loads, so a server started by
 * `pnpm resume <file>` can hand that campaign over once.
 */
export const RequestEnvelopeSchema = z.object({
  session: z.unknown().nullable().default(null),
  body: z.unknown().default({}),
  boot: z.boolean().optional(),
});
export type RequestEnvelope = z.input<typeof RequestEnvelopeSchema>;

/**
 * The response to an enveloped request: newline-delimited JSON, streamed.
 *
 * Progress, reactions and state pushes arrive while the work runs — these
 * used to travel over a separate SSE connection, which cannot work when that
 * connection and the request may be on different instances. Then `result`,
 * which is the route's ordinary answer and status. Then `session`, always
 * last: it can trail the result by a model call, because a random event's
 * flavour line is written after the turn returns and belongs in the session
 * the browser keeps.
 */
export const StreamLineSchema = z.discriminatedUnion('type', [
  ...ServerEventSchema.options,
  z.object({ type: z.literal('result'), status: z.number().int(), body: z.unknown() }),
  z.object({ type: z.literal('session'), session: z.unknown().nullable() }),
]);
export type StreamLine = z.infer<typeof StreamLineSchema>;

export const STREAM_CONTENT_TYPE = 'application/x-ndjson';

/** A save file, returned as data so the browser can write it to disk. */
export const ExportResultSchema = z.object({
  filename: z.string(),
  archiveBase64: z.string(),
});

/**
 * What the counsellor said, and what it cost.
 *
 * Its own response rather than an `ActionOutcome` with the fields blanked. An
 * advisor stages nothing, rolls nothing and can neither be refused nor ruled
 * inadmissible, so eleven of that shape's twelve fields would be permanently
 * null — and `outOfActions` is the one it genuinely shares, which is why that
 * field is here in the same shape rather than reinvented.
 */
export const AdvisorOutcomeSchema = z.object({
  counsel: z.string(),
  /** Who is speaking, and to whom — the panel says both. */
  speaker: z.string(),
  title: z.string(),
  /** The turn's actions are spent, so nothing was asked and nothing was paid. */
  outOfActions: z.object({ perTurn: z.number().int().min(1) }).nullable().default(null),
  costUsd: z.number(),
});
export type AdvisorOutcomeResponse = z.infer<typeof AdvisorOutcomeSchema>;

/* ------------------------------------------------------------------ */
/* Routes                                                               */
/* ------------------------------------------------------------------ */

/** Single source of truth for paths, so client and server cannot disagree. */
export const ROUTES = {
  campaign: '/api/campaign',
  newCampaign: '/api/campaign/new',
  resume: '/api/campaign/resume',
  exportCampaign: '/api/campaign/export',
  importCampaign: '/api/campaign/import',
  factions: '/api/factions',
  deleteSave: '/api/saves/delete',
  action: '/api/action',
  advisor: '/api/advisor',
  endturn: '/api/endturn',
  battle: '/api/battle',
  discardStaged: '/api/staged/discard',
  cheat: '/api/cheat',
  organise: '/api/fleet',
  talk: (factionId: string) => `/api/talk/${factionId}`,
  endtalk: (factionId: string) => `/api/endtalk/${factionId}`,
  settings: '/api/settings',
} as const;

export const DEFAULT_PORT = 4173;
