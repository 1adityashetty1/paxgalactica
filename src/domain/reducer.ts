import { adoptIndex, fleetIdFor, fleetMode, fleetName, fleetsAt, lowestFree, numbersInUse, reindex, resolveFleet, settleCouriers, settleFleets, withFleet, type Fleet, type FleetTag } from './fleets.js';
import {
  FIB_BUCKETS,
  MAX_DURATION,
  accelerationCost,
  applyCategoryFloor,
  CATEGORY_FLOORS,
  dropOneBucket,
  isFibScale,
  toFibBucket,
  type DurationCategory,
  type FibScale,
} from './duration.js';
import {
  COMMITMENT_GOODWILL,
  conflictingCommitment,
  MAX_COMMITMENT_INCOME,
  MAX_COMMITMENT_SHARE,
} from './arbitration.js';
import { BREACH_PRICES, LEGACY_BREACH_PRICES, REGARD_BECAUSE, breachCharges, giftRegard, linesCrossed, type Act, type ActKind, type Breach, type BreachKind, type BreachPrice } from './acts.js';
import type {
  BattleOutcome,
  BattleReport,
  BattleOfficer,
  BattleRound,
  BattleEnd,
  BattleTactics,
  Contingent,
  EngagementContingent,
  EngagementView,
} from './battle.js';
import {
  ANSWERS,
  APPROACHES,
  SideChoicesSchema,
  deploy,
  fightRounds,
  parleyOffers,
  policyAnswer,
  policyApproach,
  policyDeployment,
  policyOrders,
  rejoin,
  type Answer,
  type Approach,
  type ParleyChoice,
  type ParleyOffer,
  type Positions,
  MAX_ROUNDS,
  type RoundOrders,
  type Deployment,
  type RoundRecord,
  type RoundSide,
  type SideChoicesInput,
} from './battle-rounds.js';
import { driftingCompulsions } from './compulsions.js';
import {
  instalment,
  isDebtLive,
  MAX_DEBT_PER_TURN,
  MAX_DEBT_PRINCIPAL,
} from './debt.js';
import { rollD20, statModifier } from './checks.js';
import {
  applyOrderEffect,
  fixtureToRepair,
  commissionCategory,
  describeOrderEffect,
  effectAllowedIn,
  effectsAllowedFor,
  priceOrderEffect,
  trimOrderEffect,
} from './development.js';
import {
  AGENT_COST,
  DOSSIER_KIND,
  MAX_ASSET_DISSENT,
  MAX_ASSET_YIELD,
  MISSION_PROFILE,
  PIRACY_REPUTATION_COST,
  DARK_PROOF_TURNS,
  TRUCE_RECOVERY,
  TRUCE_TREATIES,
  TRUCE_TURNS,
  truceBetween,
  MAX_DISCORD_TOTAL,
  PEACE_TREATIES,
  DEFENCE_PACTS,
  PLEDGE_REACH,
  COALITION_RESENTMENT,
  pactAnswers,
  TREATY_GOODWILL,
  conflictingTreaty,
  isTreatyLive,
  AssetSchema,
  SecretSchema,
  type Secret,
  AgentSchema,
  treatyBetween,
  type Asset,
  type Treaty,
  type VoidCondition,
  AGENT_CAUGHT_PENALTY,
  AGENT_VETERAN_BONUS,
  agentVeterancy,
  MAX_FIXTURES_PER_WORLD,
  atWork,
  AGENT_JUMPS_PER_TURN,
  type Agent,
  COMMODITY_CAP,
  COMMODITY_PER_TURN,
  COMMODITY_VALUE,
  NOTE_ASSET_KIND,
  NOTE_CREDIT,
  NOTE_CREDIT_RENT,
  NOTE_ESCORT_HULLS,
  NOTE_INCOME_SHARE,
  NOTE_TERM_TURNS,
  NOTE_TREATY,
  TreatyTermsSchema,
  TreatySchema,
  fixtureIntegrity,
  isCommodity,
  isNote,
  ObligationSchema,
  DemandSchema,
  OBLIGATION_REST_TURNS,
  OBLIGATION_TERM_TURNS,
  SECRET_DISCOVERY_ROLL,
  SECRET_EXPOSURE_COST,
  SECRET_RESENTMENT,
  ULTIMATUM_RESENTMENT,
  ULTIMATUM_TERM_TURNS,
  ULTIMATUM_YIELD_RATIO,
  demandSide,
  hookedBy,
  isTruceLive,
  type Demand,
  BountySchema,
  BOUNTY_MIN,
  BOUNTY_PER_TON,
  raidBountyDraws,
  BOUNTY_RESENTMENT,
  MAX_COMMISSION_SHARE,
  commissionsAgainst,
  openBountiesOn,
  type Bounty,
  raidLandsOn,
  type TreatyType,
  classFit,
  exposureRiskOf,
  MISSION_EFFECTS,
  DEFAULT_COVERT_EFFECT,
  describeEffect,
  type AgentEffect,
  type MethodProfile,
  MethodSchema,
  RiderSchema,
  RIDER_DISCORD,
  RIDER_INCITE,
  RIDER_SABOTAGE_HULLS,
  type Rider,
  type RiderMission,
  budgetMethod,
  usableGroundwork,
  METHOD_PRICE_STEP,
  METHOD_EASE_STEP,
  GroundworkSchema,
  GROUNDWORK_TURNS,
  MAX_GROUNDWORK,
  BACKFIRE_REPUTATION,
  assetWorthTo,
  KIDNAP_RESENTMENT,
  CLASS_SUCCESS_SHIFT,
  type AgentMission,
} from './diplomacy.js';
import { HEAT_ANSWERED, HEAT_BLACKMAIL, HEAT_CAUGHT, HEAT_DECAY, HEAT_FOR_MISSION, HEAT_PER_RAID, addHeat } from './heat.js';
import { darkRaidSecret, describeSecret, secretLive, secretsAbout, sideStrength } from './leverage.js';
import { ASSET_ARCHETYPES, PAPER_KINDS, PEOPLE_KINDS, archetypeFor, fixtureYieldFor } from './assets.js';
import { CHEAT_ASSET_QUANTITY, CHEAT_ASSET_VALUE, type Cheat } from './cheats.js';
import {
  COMMANDER_COST,
  MAX_ACTIVE_COMMANDERS,
  activeCommanders,
  commanderArchetype,
  commanderAt,
  commanderFor,
  commanderTaken,
  officerTakenAlive,
  ASSASSINATION_KILL_ROLL,
  INTERROGATION_RESENTMENT,
  INTERROGATION_SHARE,
  EXECUTION_RESENTMENT,
  EXECUTION_REPUTATION_COST,
  HEAT_EXECUTION,
  REPATRIATION_GOODWILL,
  TRAFFICKING_REPUTATION_COST,
  TRAFFICKING_RESENTMENT,
  HOSTAGE_VALUE_PER_POINT,
  OFFICER_LEVERAGE,
  OPERATIVE_RANSOM,
  hostageTaken,
  officerRansom,
  commanderLost,
  commanderMight,
  agentName,
  commanderName,
  namesInUse,
  unusedName,
  drawPerson,
  familiesInUse,
  commanderRelief,
  commanderStrike,
  successorArchetype,
  listedOfficers,
  stockOfficerLists,
  veterancyLabel,
  type Commander,
  type CommanderArchetype,
  resolveCommander,
  commanderAssault,
  ListedAgentSchema,
  listedAgentsOf,
  resolvePerson,
  stockAgentLists,
  withNameStock,
} from './command.js';
import { jumpsBetween, jumpsFrom, neighboursOf, positionAlongPath, shortestPath } from './graph.js';
import {
  MAX_LOAN_CREDITS,
  MAX_LOAN_RENT,
  assetOnLoan,
  defaultedBorrowersOf,
  describeOutstanding,
  drawMatching,
  isLoanLive,
  type Lent,
  type Loan,
} from './loan.js';
import { routeEarnings, tollsOn, tradeRoutes } from './trade.js';
import {
  BORDER_INCIDENT_COST,
  ENVOYS_GOODWILL,
  MUTINY_FRACTION,
  MUTINY_MIN_TONS,
  RICH_SEAM_TURNS,
  RimEventSchema,
  SHORTAGE_FACTOR,
  SHORTAGE_TURNS,
  VOLUNTEERS_MAX,
  type RimEvent,
  type RimEventKind,
} from './events.js';
import { clashKey, drawRimEvent, type RimEventPlan } from './pulse.js';
import {
  CREDITS_PER_TON,
  HULL_CLASSES,
  HULL_SPEC,
  LIFTER_CARRY,
  UPKEEP_PER_TON,
  carryOf,
  describeStack,
  drawProportional,
  hullsIn,
  mergeStacks,
  normaliseStack,
  orbitalWeightOf,
  stackCost,
  strikeStack,
  subtractStack,
  tonsOfClass,
  torpedoStrike,
  takeHulls,
  tonsIn,
  trimToTons,
  inLossOrder,
  type HullClass,
  type ShipStack,
} from './hulls.js';
import { accrueIntel, EMISSION_RANGE, isPublicOrderType, recordSightings } from './intel.js';
import {
  RIM_WATCHES_REGARD,
  SECESSION_REGARD,
  accrueRegard,
  envoyRefusal,
  envoyRegard,
  holdAt,
  holdingFactor,
  holdAfterTaking,
  joinsWhom,
  regardFor,
  regardRecorded,
} from './regard.js';
import { INTEL_DIG, INTEL_DIG_BONUS, INTEL_OPERATIVES, INTEL_TRACE_BONUS, intelOn } from './intel-levels.js';
import {
  appoint,
  capitalise as capitaliseEstate,
  courtRecorded,
  inOffice,
  vacatedSeats,
  type InOffice,
  driftFavour,
  emptySeats,
  endMarriage,
  estateById,
  fateWhenBrokenBy,
  findEstate,
  grantsOf,
  heldAs,
  holdNotable,
  inLawsByWorld,
  listedFor,
  marriageOf,
  notableById,
  notablesAct,
  onWorldChangesHands,
  powerOf as notablesPower,
  removeNotable,
  resolveNotable,
  seatNotable,
  seatedAt,
  seatsFor,
  seatsOf,
  settleCourt,
  defaultEstate,
  unmarry,
  whereabouts,
} from './seats.js';
import {
  AFFAIR_FAVOUR,
  AFFAIR_REGARD,
  AFFAIR_RESENTMENT,
  ASSASSINATION_REGARD,
  MARRIAGE_CONSENT_REGARD,
  MAX_GRANTS,
  RESEAT_REGARD,
  REVOKED_FAVOUR,
  SEDUCTION_PROOF_TURNS,
  seatOffice,
  SEDUCTION_REGARD,
  estateOwner,
  type Notable,
} from './estates.js';
import {
  EXTRACTION_ALLOWED,
  OP_PATHS,
  IssueOrderOp,
  orderFor,
  type OpPath,
  EXTRACTION_REFUSAL_REASON,
  OpSchema,
  REDUCER_ONLY_OPS,
  type Op,
  type OpRejection,
} from './ops.js';
import {
  shipsAt,
  presentAt,
  addShipsAt,
  addStackAt,
  hullsAt,
  movesAtOnce,
  setShipsAt,
  setStackAt,
  stackAt,
  takeShipsAt,
  tonsAt,
  fleetTonsOf,
  fleetStackOf,
  commitmentsOf,
  breakOffRatio,
  maxCommitmentIncomeFor,
  refusesToBreakOff,
  effectiveStats,
  fleetBases,
  holdsGround,
  yardCapacityFor,
  yardRoomFor,
  yardQueueTons,
  MAX_QUEUED_HULLS,
  livesOffTheLanes,
  isGuestOf,
  fleetStrengthOf,
  canSubornAt,
  COMPULSION_BREACH_DISSENT,
  COMPULSION_DRIFT_DISSENT,
  DEFENSIVE_GARRISON_BONUS,
  EXPANSIONIST_LIFT_SHARE,
  OPPORTUNIST_MIGHT_BONUS,
  warsFor,
  underDuressFrom,
  WAR_DISPOSITION_THRESHOLD,
  TRUCE_FLOOR,
  spanOfControl,
  SPAN_DISSENT_PER_WORLD,
  DOCTRINE_CHANGE_DISSENT_CEILING,
  DOCTRINE_ETHIC_DISSENT,
  DOCTRINE_TEXT_DISSENT,
  getSystem,
  MAX_NARRATIVE_CREDITS,
  MAX_NARRATIVE_DISPOSITION,
  MAX_TREATY_INCOME_PER_TURN,
  isMovementType,
  ledgerFor,
  systemIncome,
  charterWorth,
  liveAgentsOf,
  maxAgentsFor,
  subornLimit,
  statFixturesAt,
  fixtureSlotRefusal,
  WORLD_TYPE_STAT,
  type EventLogEntry,
  type Ledger,
  type OrderEffect,
  type PendingOrder,
  PendingOrderSchema,
  type StarSystem,
  type WorldState,
} from './state.js';
import { asSentence, count, doneAt, possessive } from './words.js';
import { amount as amountOf, assetKindWord, assetUnit, countUnits, forceWord, meaning, noteTitle, orderWord, rimEventTitle, rimEventWord, say, slugWords, treatyWord, unitWord } from '../skin/lexicon.js';

/** A message with every bare faction id put as that power's name; a quoted id is left as written. */
function namedPowers(state: WorldState, text: string): string {
  let out = text;
  for (const f of state.factions) {
    const esc = f.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out
      .replace(new RegExp(`(?<![\\w"'-])${esc}'s(?![\\w"-])`, 'g'), possessive(f.name))
      .replace(new RegExp(`(?<![\\w"'-])${esc}(?![\\w"'-])`, 'g'), f.name);
  }
  return out;
}

/** "2 crates", "1 crate", "3 people": a count of a thing in its own unit. */
function countOf(n: number, unit: string): string {
  if (n === 1) return `1 ${unit}`;
  if (unit === 'person') return `${n} people`;
  return `${n} ${/s$/.test(unit) ? unit : `${unit}s`}`;
}

/**
 * Where a batch came from, which some guards depend on.
 *
 * `extraction` is the diplomacy pass at `/endtalk`: it is handed a transcript
 * and asked what the two powers actually agreed to, so it is the only
 * model-driven source whose ops carry another faction's consent. `form_treaty`
 * is reachable from it and from nowhere else a model can reach.
 */
/**
 * `cheat` is the in-game cheat menu and nothing else: the only source that may
 * apply a `cheat` op, and a batch carrying nothing but them.
 */
export type OpSource = 'model' | 'engine' | 'extraction' | 'cheat';

/**
 * What being let off a debt is worth to the debtor.
 *
 * Forgiveness has to buy something real, or the Ojjul Nar's refusal to use it
 * is not a sacrifice and the red line costs them nothing to hold.
 */
export const DEBT_FORGIVENESS_GOODWILL = 20;

/** What defaulting costs the debtor in the creditor's eyes, per missed payment. */
export const DEBT_DEFAULT_DISPOSITION_COST = 6;

/** Ground forces rebuilt per turn, toward the system's ceiling. */
export const GARRISON_REGROWTH = 1;

/**
 * Put the officers riding a cancelled or interrupted order back on the board.
 *
 * An order that leaves `pendingOrders` takes its `officers` with it, so without
 * this they are in transit on a voyage that no longer exists — `null` location,
 * no order, commanding nothing anywhere. The same reason the ships are
 * returned: they were never destroyed.
 */
function returnRider(state: WorldState, order: PendingOrder, where: string): void {
  for (const rider of ridersOf(state, order)) rider.atSystemId = where;
}

/** The active officers aboard an order, in the order they were named. */
function ridersOf(state: WorldState, order: PendingOrder): Commander[] {
  return order.officers
    .map((id) => (state.commanders ?? []).find((c) => c.id === id && c.status === 'active'))
    .filter((c): c is Commander => c !== undefined);
}

/** Dissent bled off per quiet turn. Refusals add 8, so defiance compounds. */
export const DISSENT_DECAY = 2;

/**
 * Ceiling on how much of a navy can be laid up in one turn when a faction
 * cannot pay its upkeep, as a fraction of the fleet. Without a cap an
 * overbuilt navy evaporates in a single tick; with it, insolvency is a
 * visible decline the player can react to over several turns.
 */
export const MAX_ATTRITION_FRACTION = 0.15;

/**
 * The most of its own fleet a faction can lose to one declared action.
 *
 * A deliberate scuttling or a costly accident is legitimate narrative; losing
 * the entire navy because a single `might` check came up 3 is the resolution
 * call resolving a battle it does not get to resolve. See
 * `capSelfInflictedLosses`.
 */
export const MAX_SELF_INFLICTED_LOSS_FRACTION = 0.25;

/**
 * Orders that interdict trade rather than build or move anything.
 *
 * These are the only order types that require a fleet already sitting on the
 * target. You cannot blockade a world by decree: the ships have to be there,
 * which also means they can be attacked, which is what stops interdiction
 * being free money. `trade.ts` reads these orders straight off `pendingOrders`.
 */
export const INTERDICTION_TYPES = new Set(['blockade', 'commerce_raiding']);

/**
 * Where the fleet sustaining an interdiction order has to be.
 *
 * A **blockade** sits on the system: you are physically closing the lane, so
 * you must hold the orbitals. A **raid** does not — you lurk one jump out and
 * hit the convoys, which is why an adjacent system counts.
 *
 * The distinction is load-bearing. Requiring raiders to be *in* the target
 * meant they had to defeat its defenders first, which made commerce raiding
 * something only the strong could do to the weak — the precise inversion of
 * what it is for. Drajk's whole doctrine is raiding the rich, and the rich are
 * exactly who it cannot beat in orbit.
 */
export function interdictionStations(
  state: WorldState,
  order: { type: string; targetId: string; factionId: string },
): number {
  const at = shipsAt(state, order.factionId, order.targetId);
  if (order.type === 'blockade') return at;
  const nearby = neighboursOf(state, order.targetId).reduce(
    (n, id) => n + shipsAt(state, order.factionId, id),
    0,
  );
  return at + nearby;
}

/** Disposition lost per turn by the faction whose trade you are strangling. */
export const INTERDICTION_DISPOSITION_COST = 4;

/** Moved to `diplomacy.ts` beside the other reputation costs; re-exported here. */
export { PIRACY_REPUTATION_COST };

/**
 * What the victim's opinion drops by per hull talked out of its service, and
 * what every onlooker's drops by for the act itself.
 *
 * Matches the `defection` agent mission, so the two routes to the same outcome
 * cost the same. Inducing mutiny is a recognised dirty trick: it avoids a
 * battle, and the bill arrives in diplomacy instead.
 */
export const SUBORN_DISPOSITION_COST = 6;
export const SUBORN_REPUTATION_COST = 2;

/**
 * Disposition lost per turn, per payer, by a power levying transit tolls.
 *
 * The extortionist ran away with the balance harness — 302 credits a turn and
 * a treasury nobody could touch — precisely because tolling cost it nothing.
 * Squeezing every cargo that crosses your space is not a neutral act, and the
 * self-correction is the right one thematically: the Combine gets rich, and
 * everyone it taxes gradually decides something should be done about it.
 *
 * Deliberately smaller than raiding or blockading. A toll is a grievance, not
 * an outrage; it accumulates.
 */
export const TOLL_RESENTMENT = 1;

/**
 * What a power loses in standing for taking terms at gunpoint.
 *
 * A lopsided-Vigil playtest put the identical ultimatum to all four powers with
 * 1,020 hulls against 24–39. Three of them conceded — and **the two that
 * conceded most ended the turn better disposed toward the Vigil than before**,
 * because the only thing moving disposition after a negotiation was the
 * extraction pass rewarding a constructive conversation. Nothing anywhere
 * modelled resentment at being coerced, so bullying a neighbour into tribute
 * was rewarded in standing for having been done politely.
 *
 * Charged **per treaty signed under duress**, to the coercer, with the party
 * that signed. Duress is not a judgement the model makes: it is
 * `underDuressFrom` below, hostile ships sitting on your worlds — the same
 * presence test interdiction and suborning already use.
 *
 * Small on purpose, and the reason is `DISSENT_DECAY`'s opposite: disposition
 * has **no decay at all**, so this never fades. A power that habitually extorts
 * its neighbours accumulates a permanent debt of ill will, which is the intended
 * reading — but it means one signature should be a grievance rather than a
 * catastrophe. Deliberately larger than `TOLL_RESENTMENT`, since a fleet in
 * orbit is not a tariff, and well under `PACT_BREAKING_REPUTATION_COST` (10),
 * since signing under pressure is not betrayal.
 */
export const COERCION_RESENTMENT = 6;

export interface ApplyResult {
  state: WorldState;
  rejections: OpRejection[];
  /** Human-readable record of discards, clamps and arrivals. */
  notes: string[];
  /**
   * What the batch did, as acts a faction's lines may forbid (`acts.ts`).
   * Output only: nothing in the world records them. Empty when the batch was
   * held back.
   */
  acts: Act[];
  /** The orders the batch ended, and how. Output only; empty when the batch was held back. */
  ended: OrderEnded[];
}

/**
 * The world state is a JSON document by definition (it is Zod-validated on
 * load and save), so a JSON round-trip is an exact deep clone here. Keeping
 * the reducer pure matters more than the marginal speed of a structural clone.
 */
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/**
 * Copy a world for a batch to work on, sharing the event log's entries.
 *
 * `clone` is `JSON.parse(JSON.stringify(...))`, and on a real campaign the log
 * is **61% of what it copies** — 89KB of a 146KB state at turn 12, growing
 * without bound while everything else stays roughly flat. Deep-copying it on
 * every `applyOps` and every `tickTurn` is pure waste, because the log is the
 * one part of the world a batch can only *add* to: every writer goes through
 * `logEvent`, which pushes, and no code anywhere edits an entry once it exists.
 *
 * So the ARRAY is copied — a push must not reach the caller's world, since
 * `applyOps` never mutates its input — and the entries inside it are shared by
 * reference. That invariant is what makes this safe rather than merely fast,
 * and it is pinned by a test: mutate an entry in the returned state and the
 * input must be unchanged, which fails the moment somebody starts editing a
 * log entry in place instead of appending a new one.
 *
 * Measured at 0.32ms -> 0.53ms per batch across 90 turns before this, so it was
 * never the thing making a long turn slow. It is here because it costs nothing
 * to get right and it stops state size being a single-lever problem.
 */
function cloneState(input: WorldState): WorldState {
  const log = input.eventLog;
  // Hidden from `JSON.stringify` for the duration of the copy rather than
  // deleted and restored: the input must be observably untouched even if the
  // stringify throws, and a temporary own property is cheaper than either a
  // rest-spread of every other field (which would need updating whenever
  // `WorldState` gains one) or a second full traversal.
  const copy = { ...input, eventLog: [] as typeof log };
  const out = JSON.parse(JSON.stringify(copy)) as WorldState;
  out.eventLog = [...log];
  return out;
}

/** Add a stack into a per-faction pool, creating it if this is the first entry. */
function addToPool(pool: Map<string, ShipStack>, id: string, add: ShipStack): void {
  const held = pool.get(id) ?? {};
  for (const [cls, n] of Object.entries(add)) {
    if (n > 0) held[cls as HullClass] = (held[cls as HullClass] ?? 0) + n;
  }
  if (Object.keys(held).length > 0) pool.set(id, held);
}

/** A world's name, or its id when it has none. */
const systemName = (state: WorldState, id: string): string =>
  state.systems.find((x) => x.id === id)?.name ?? id;

/**
 * The operative a `deploy_agent` sends: the one it names, by id or by every
 * word of a name, or — named nobody — the nearest awaiting orders. One already
 * on a mission goes only when named, so a watch is never ended by accident.
 * A string is the reason nobody could be sent.
 */
function chooseOperative(
  state: WorldState,
  ownerId: string,
  query: string | null,
  targetId: string,
  /** Named nobody, one of the mission's class goes first (`MISSION_CLASS`). */
  mission?: AgentMission,
): Agent | string {
  const mine = (state.agents ?? []).filter((a) => a.ownerFactionId === ownerId && !a.exposed);
  if (query !== null) {
    const byId = mine.find((a) => a.id === query);
    if (byId) return byId;
    const words = query.toLowerCase().split(/[^a-z]+/).filter(Boolean);
    const hits = mine.filter((a) => {
      const name = a.name.toLowerCase().split(/[^a-z]+/);
      return words.length > 0 && words.every((w) => name.includes(w));
    });
    if (hits.length === 1) return hits[0]!;
    return hits.length > 1
      ? `More than one of your operatives answers to "${query}"; name one by id.`
      : `No operative of yours answers to "${query}".`;
  }
  const waiting = mine.filter((a) => a.mission === null);
  if (waiting.length === 0) {
    return say`${nameFor(state, ownerId)} has no operative awaiting orders. Recruiting one is an action of its own — recruit_agent, at a {node} you hold — and one already on a mission is re-tasked only by name.`;
  }
  const far = (a: Agent) => (shortestPath(state.systems, a.systemId, targetId)?.length ?? Number.POSITIVE_INFINITY);
  const fits = (a: Agent) => (mission && classFit(a.agentClass, mission) === 1 ? 0 : 1);
  return [...waiting].sort((a, b) => fits(a) - fits(b) || far(a) - far(b) || a.id.localeCompare(b.id))[0]!;
}

const nameFor = (state: WorldState, id: string): string =>
  state.factions.find((f) => f.id === id)?.name ?? id;

/**
 * Whether clamp and rejection entries are scoped to the power they concern —
 * `LegacyRules.privateEngineNotes`. Module-scoped because `logEvent` has forty
 * call sites and no access to the batch's rules; `applyOps` and `tickTurn` set
 * it on entry and restore it on exit, which is safe because the reducer is
 * synchronous.
 */
let scopeEngineNotes = true;

/**
 * Whether a line about one order's life is scoped like the order —
 * `LegacyRules.privateOrderLines`. Module-scoped for `scopeEngineNotes`'s
 * reason: `resolveInterrupt` writes four of these and has no access to the
 * batch's rules.
 */
let scopeOrderLines = true;

/**
 * Who may read a line about one order's life after it began: completed,
 * cancelled, interrupted, extended, hurried, or ended for want of ships.
 *
 * The same audience `issue_order` gives the line that began it — public work is
 * public; anything else is its owner's, and whoever it chose to be seen by. All
 * of these were public, so a raid that was a rumour to its victim for its whole
 * run was named, labelled and located in the log the turn it finished — seen
 * live as a rival Drajk raid's "raid Oridin completed at Oridin" — and a dark
 * raid that lost its ships announced its owner by name. `also` is a power that
 * acted on the order itself, and so already knows what it reached.
 */
function orderAudience(order: PendingOrder, also?: string): string[] | null {
  if (!scopeOrderLines || isPublicOrderType(order.type)) return null;
  return [...new Set([order.factionId, ...order.visibility, ...(also ? [also] : [])])];
}

/**
 * Whether dirty work builds heat — `LegacyRules.heat`, journal version 14.
 * Module-scoped for `scopeEngineNotes`'s reason: heat is charged from a dozen
 * places, two of them helpers (`defaultLoan`, the pact check on an attack)
 * that have no access to the batch's rules.
 */
let runHeat = true;

/** Add heat to a power, when the journal's rules have heat at all. */
function heatUp(state: WorldState, factionId: string | null | undefined, amount: number): void {
  if (!runHeat || !factionId) return;
  addHeat(state.factions.find((f) => f.id === factionId), amount);
}

/**
 * The price table a breach of faith is charged from — `LegacyRules.breachPrices`,
 * journal version 24. Module-scoped for `runHeat`'s reason: breaches are charged
 * from helpers (`defaultLoan`, `breakMarriage`, the pact check on an attack)
 * that have no access to the batch's rules.
 */
let breachTable: Record<BreachKind, BreachPrice> = BREACH_PRICES;
/** `LegacyRules.secretsAreHidden`, scoped the way `breachTable` is: two sites read it. */
let hideSeenSecrets = true;
/** `LegacyRules.operativeRollsReadTheLog`, scoped the way `breachTable` is. */
let saltWithLog = true;

/** The player's recorded battle choices, by battle id, scoped to one `tickTurn`. */
let combatChoices: Record<string, SideChoicesInput> | undefined;
/** Whether a missing player choice stops the tick rather than being filled by doctrine. */
let combatInteractive = false;
/** `CombatInput.measure`, scoped the same way. */
let combatMeasure: CombatInput['measure'];

/** What a battle the player commands still needs from them. */
export interface BattleNeed {
  what: 'approach' | 'parley' | 'opening' | 'round' | 'ground';
  /** The round whose orders are wanted; 0 for the opening and the ground. */
  round: number;
}

/**
 * Thrown out of an interactive `tickTurn` when a battle the player commands
 * needs a choice that was not recorded. The tick is thrown away: it is pure
 * and cheap, so the caller records the choice and runs it again from the same
 * committed world (`docs/design-2026-12-07-combat.md` §5).
 */
export class BattleNeedsOrders extends Error {
  constructor(
    readonly battleId: string,
    readonly systemId: string,
    readonly side: 'attack' | 'defend',
    readonly need: BattleNeed,
    readonly view: EngagementView,
  ) {
    super(`battle ${battleId} needs the player's ${need.what}${need.round > 0 ? ` for round ${need.round}` : ''}`);
    this.name = 'BattleNeedsOrders';
  }
}

/** How a tick fights the player's battles. */
export interface CombatInput {
  /** The player's choices so far, by battle id (`<system>:<turn>`). */
  choices?: Record<string, SideChoicesInput>;
  /** Stop at the first missing choice (`BattleNeedsOrders`) instead of filling it by doctrine. */
  interactive?: boolean;
  /**
   * Both sides' choices in every battle fought in rounds, for measuring
   * (`pnpm fleetlab --rounds`), never for play. Each overrides the player's
   * choice and the side's doctrine alike; what it leaves out is filled as
   * usual. A round's orders are laid over the doctrine's for that round, so a
   * side told only when to commit its reserve still breaks off at its odds.
   */
  measure?: Partial<Record<'attack' | 'defend', MeasuredChoices>>;
}

/** One side's choices for `CombatInput.measure`. */
export interface MeasuredChoices {
  opening?: Approach | Answer;
  deployment?: Deployment;
  rounds?: Partial<RoundOrders>[];
}

/**
 * The last word in the event log, bare of punctuation: what an operative's
 * roll is salted with beside its id (journal version 37). The id alone made an
 * operative's dice a function of the turn and nothing it could not know in
 * advance; the log is whatever this turn has done so far. State, so replay
 * reads the same word.
 */
export function lastLogWord(state: WorldState): string {
  const text = state.eventLog.at(-1)?.text ?? '';
  const word = text.trim().split(/\s+/).at(-1) ?? '';
  return word.replace(/[^\p{L}\p{N}'-]/gu, '');
}

/** An operative's d20: its id, and from journal version 37 the last word in the log. */
function operativeRoll(state: WorldState, kind: string, agentId: string): number {
  return rollD20(state.turn, saltWithLog ? `${kind}:${agentId}:${lastLogWord(state)}` : `${kind}:${agentId}`);
}

/**
 * What the ground stop says when the world, once taken, would not be held
 * down: its garrison deserts by the shortfall each turn, and with none left it
 * rises. Threx was stormed with one troop ashore and rose the same tick, with
 * nothing on the screen to say it would (bughunt 2026-12-09).
 */
function holdWarningFor(state: WorldState, me: string, target: StarSystem, over: ShipStack): string | null {
  const hold = holdAfterTaking(state, me, target, over);
  if (!hold || hold.have >= hold.need) return null;
  const n = (x: number) => (Math.round(x * 10) / 10).toString();
  return say`Taken, ${target.name} would hate you past what this {group} can hold down: it needs ${n(hold.need)} {line_units} over it, and you would have ${n(hold.have)}. Short of that its {defence} deserts each turn, and with none left it rises.`;
}

/** A compulsion defied in battle, charged and told to the power alone. */
function chargeCompulsion(state: WorldState, factionId: string, did: string, principle: string): void {
  const sheet = state.factions.find((f) => f.id === factionId);
  if (!sheet) return;
  const before = sheet.dissent;
  sheet.dissent = Math.min(100, before + COMPULSION_BREACH_DISSENT);
  logEvent(state, 'system', `${sheet.name}: dissent +${sheet.dissent - before} (now ${sheet.dissent}/100) — ${did}: ${principle}`, factionId, [factionId]);
}

/** Why an op cannot come by this path, in words a correction pass can act on. */
function wrongPathReason(op: string, path: OpPath): string {
  if (path === 'reaction' || path === 'bot') {
    if (op === 'lay_groundwork') return 'Groundwork is laid by a leader spending an action on it; a reaction has no actions to spend.';
    if (op === 'create_asset') return 'A prize comes out of an attempt the arbiter ruled on and the dice decided, and a reaction has neither. Take a thing by an operation, or trade for it.';
    if (op === 'set_doctrine') return "A power's doctrine is not rewritten in a reaction.";
  }
  if (op === 'adjust_dissent') return "Dissent is the engine's to charge: a refusal, a defiance, a doctrine change. It is not written by hand.";
  if (op === 'spawn_event') return 'Write a log_narrative instead.';
  return `"${op}" cannot be written by a ${path === 'declared' ? 'declared action' : path}.`;
}

/**
 * Charge a breach of faith: every site that breaks a power's word comes here,
 * and `acts.ts` alone decides what it costs (`docs/design-2026-10-17-acts.md`).
 */
/**
 * The acts a running `applyOps` has committed, and the op it is on. Scoped the
 * way `breachTable` is, and null outside a batch, so the tick records nothing.
 */
let actsOut: Act[] | null = null;
let actOpIndex = -1;

/**
 * How an order left the board: the last state of an order's lifecycle, which
 * was kept only as a line of prose in the log. `completed` ran its course;
 * `cancelled` was recalled by its owner; `interrupted` was stood down by an
 * interruption (its owner's, or a rival's, named in `by`); `aborted` lost the
 * world its yards stood on; `lost` lost the fleet that sustained it.
 */
export type OrderEnding = 'completed' | 'cancelled' | 'interrupted' | 'aborted' | 'lost';

export interface OrderEnded {
  id: string;
  label: string;
  factionId: string;
  where: string;
  reason: OrderEnding;
  /** The power that interrupted it, when not its owner. */
  by?: string;
  /** Work the fog keeps to its owner — see `isPublicOrderType`. */
  covert: boolean;
}

/** The orders ended by a running `applyOps` or `tickTurn`; null outside one. Output only. */
let endedOut: OrderEnded[] | null = null;

function recordEnded(state: WorldState, order: PendingOrder, reason: OrderEnding, by?: string): void {
  if (!endedOut) return;
  endedOut.push({
    id: order.id,
    label: order.label,
    factionId: order.factionId,
    where: systemName(state, order.targetId),
    reason,
    ...(by && by !== order.factionId ? { by } : {}),
    covert: !isPublicOrderType(order.type),
  });
}

/** Record that `actor` did `kind`, toward `toward`, at the op being applied. */
function recordAct(kind: ActKind, actor: string | null | undefined, toward: readonly (string | null | undefined)[]): void {
  if (!actsOut || !actor) return;
  actsOut.push({
    kind,
    actor,
    with: [...new Set(toward.filter((x): x is string => !!x && x !== actor))],
    opIndex: actOpIndex,
  });
}

function chargeBreach(state: WorldState, breach: Breach): void {
  recordAct(breach.kind, breach.breaker, breach.parties);
  const charge = breachCharges(breach, state.factions.map((f) => f.id), breachTable);
  for (const m of charge.regard) moveRegard(state, m.who, m.toward, m.delta);
  if (charge.heat > 0) heatUp(state, breach.breaker, charge.heat);
}

function logEvent(
  state: WorldState,
  kind: EventLogEntry['kind'],
  text: string,
  factionId: string | null = null,
  /** Who may read it. Omit for public — see `EventLogEntrySchema.visibleTo`. */
  visibleTo: string[] | null = null,
): void {
  // **A clamp or a rejection is a note to the power that wrote the order**, and
  // both were public. Measured in a playtest: the Iron Vigil's log carried
  // "[illegal_value] drajk cannot deploy an agent owned by vigil" — Drajk's
  // covert attempt, published to everyone including its target — and the
  // Vigil's own "Fleet sails without a named officer" went to all five powers.
  // `serializeRecentLog` feeds the log into every NPC prompt, so this was the
  // same leak `intel` entries were scoped for, one kind along.
  //
  // Applied here rather than at forty call sites, because the rule is about the
  // KIND: these two describe what the engine did to one power's own batch.
  // Attribution is what makes them scopable, so an entry with no faction named
  // stays public — there is nobody to scope it to.
  const audience =
    scopeEngineNotes && visibleTo === null && factionId !== null && (kind === 'clamp' || kind === 'rejection')
      ? [factionId]
      : visibleTo;
  state.eventLog.push({ turn: state.turn, kind, factionId, text, visibleTo: audience });
}

/**
 * Deterministic order ids. Replay must produce byte-identical state, so ids
 * are derived from the turn plus a per-turn sequence, never from a clock or
 * random source.
 */
function mintOrderId(state: WorldState): string {
  const prefix = `ord-${state.turn}-`;
  // Take one past the highest suffix in use rather than counting orders: a
  // count would collide after a cancellation, and would double-count within a
  // batch because each new order is pushed before the next id is minted.
  let highest = -1;
  for (const order of state.pendingOrders) {
    if (!order.id.startsWith(prefix)) continue;
    const suffix = Number.parseInt(order.id.slice(prefix.length), 10);
    if (Number.isInteger(suffix) && suffix > highest) highest = suffix;
  }
  return `${prefix}${highest + 1}`;
}

/**
 * Deterministic ids for treaties, agents, commitments and debts, on the same
 * scheme as orders.
 *
 * Every id-bearing collection has to be in the pool. Debts were added to world
 * state and not added here, so two debts minted in one turn both came out
 * `debt-0-0` — found by an adversarial playtest that negotiated a debt
 * restructuring, which emitted two `establish_debt` ops in a single extraction
 * batch. The ledger entries were distinct and both ticked correctly, so nothing
 * looked wrong until something tried to address one by id: `forgive_debt` on a
 * duplicated id resolves to whichever the reducer finds first.
 */
function mintId(state: WorldState, prefix: string): string {
  const stem = `${prefix}-${state.turn}-`;
  // EVERY collection that mints an id has to be in this pool, and assets were
  // not: nothing scanned `state.assets`, so every asset created on turn N was
  // `ast-N-0` — two in one batch collided outright, and `find` then returned
  // the wrong one to `transfer_asset` and to `voidsOn: asset_lost`. Caught by a
  // loan test that happened to create two assets at once.
  const pool = [
    ...state.treaties.map((t) => t.id),
    ...state.agents.map((a) => a.id),
    ...(state.listedAgents ?? []).map((a) => a.id),
    ...(state.commitments ?? []).map((c) => c.id),
    ...(state.debts ?? []).map((d) => d.id),
    ...(state.assets ?? []).map((a) => a.id),
    ...(state.loans ?? []).map((l) => l.id),
    ...(state.obligations ?? []).map((o) => o.id),
    ...(state.demands ?? []).map((d) => d.id),
    ...(state.bounties ?? []).map((b) => b.id),
  ];
  let highest = -1;
  for (const id of pool) {
    if (!id.startsWith(stem)) continue;
    const n = Number.parseInt(id.slice(stem.length), 10);
    if (Number.isInteger(n) && n > highest) highest = n;
  }
  return `${stem}${highest + 1}`;
}

/**
 * How much harder it is to stir a power's own people than an occupied world's,
 * in points of resolve on top of the power's **starting** resolve.
 */
export const HOME_GROUND_DEFENCE = 4;

/**
 * What an operative on `host` is contested against: the holder's effective
 * resolve, as for every mission — except incitement on the holder's own home
 * ground, where the people defend with the resolve the power **started** with
 * (its base sheet, which dissent, debuffs and terrain do not touch) plus
 * `HOME_GROUND_DEFENCE`. A power's homeland holds firm whatever its leader's
 * troubles, and holds firmest where the power was founded resolute. 8 on a world
 * nobody holds, as before.
 */
export function counterIntelAt(
  state: WorldState,
  mission: string,
  host: StarSystem,
  holderId: string | null,
): number {
  if (holderId === null) return 8;
  if (mission === 'incitement' && host.homeFactionId === holderId) {
    return (state.factions.find((f) => f.id === holderId)?.stats.resolve ?? 10) + HOME_GROUND_DEFENCE;
  }
  return effectiveStats(state, holderId).resolve;
}

/**
 * An agent's per-turn odds, from the owner's guile against the target's
 * counter-intelligence. Computed in code so a model cannot talk its spy into
 * being better than its faction is.
 */
export function agentSuccessChance(
  guile: number,
  counterIntel: number,
  operations = 0,
  timesCaught = 0,
  /** +1 on a mission of the operative's own class, −1 on another's (`classFit`). */
  fit: -1 | 0 | 1 = 0,
): number {
  return Math.max(
    5,
    Math.min(
      95,
      50 +
        (guile - counterIntel) * 6 +
        AGENT_VETERAN_BONUS[agentVeterancy(operations)]! -
        timesCaught * AGENT_CAUGHT_PENALTY +
        fit * CLASS_SUCCESS_SHIFT,
    ),
  );
}



/**
 * Take `count` hulls off a faction, largest concentration first.
 *
 * Deterministic by construction — ties break on system id — because replay
 * must reproduce which worlds were stripped, not merely how many hulls were
 * lost. Returns how many were actually removed, which is less than asked for
 * when the faction has fewer ships in systems than the caller believed
 * (hulls in transit are untouchable: they are nowhere to be taken from).
 */
function removeShips(
  state: WorldState,
  factionId: string,
  count: number,
  exceptSystemId?: string,
): number {
  let owed = count;
  const bases = [...state.systems]
    .filter((s) => s.id !== exceptSystemId && (hullsAt(s, factionId)) > 0)
    .sort((a, b) => (hullsAt(b, factionId)) - (hullsAt(a, factionId)) || a.id.localeCompare(b.id));
  for (const base of bases) {
    if (owed <= 0) break;
    const here = hullsAt(base, factionId);
    const take = Math.min(here, owed);
    setShipsAt(base, factionId, here - take);
    owed -= take;
  }
  return count - owed;
}

/**
 * The same, but says which ships it drew rather than only how many.
 *
 * A mutual-defence pledge has to arrive as a real squadron: `shipsPledged` is a
 * count, and the hulls it pulls out are whatever the ally had spare, so the
 * composition is discovered rather than chosen.
 */
function drawShips(
  state: WorldState,
  factionId: string,
  count: number,
  exceptSystemId?: string,
): ShipStack {
  let owed = count;
  let drawn: ShipStack = {};
  const bases = [...state.systems]
    .filter((s) => s.id !== exceptSystemId && hullsAt(s, factionId) > 0)
    .sort((a, b) => hullsAt(b, factionId) - hullsAt(a, factionId) || a.id.localeCompare(b.id));
  for (const base of bases) {
    if (owed <= 0) break;
    const take = Math.min(hullsAt(base, factionId), owed);
    drawn = mergeStacks(drawn, takeShipsAt(base, factionId, take));
    owed -= take;
  }
  return drawn;
}

/** The classes a pledge sends, heaviest first: the line, then its screen. */
const PLEDGE_CLASSES: readonly HullClass[] = ['battleship', 'escort', 'torpedo_boat'];

/**
 * The squadron an ally sends to honour a defence pact (journal 19).
 *
 * `drawShips` was the whole of it before, and it got three things wrong at
 * once: it drew in loss order, so a pledge of six sent escorts, freighters,
 * lifters and listeners first; it drew from the ally's largest stacks anywhere
 * on the map, arriving the same turn from across the Rim; and it stripped the
 * ally's own fronts as readily as its rear. A pledge is warships, the line
 * first, from worlds within `PLEDGE_REACH` of the one attacked, nearest first.
 * Never from the world under attack, whose hulls already defend it.
 */
function drawPledge(state: WorldState, ally: string, count: number, target: StarSystem): ShipStack {
  let owed = count;
  let drawn: ShipStack = {};
  const warships = (st: ShipStack): number => PLEDGE_CLASSES.reduce((n, c) => n + (st[c] ?? 0), 0);
  const bases = state.systems
    .filter((s) => s.id !== target.id && warships(stackAt(s, ally)) > 0)
    .map((s) => ({ s, jumps: jumpsBetween(state.systems, s.id, target.id) ?? Infinity }))
    .filter((b) => b.jumps <= PLEDGE_REACH)
    .sort(
      (a, b) =>
        a.jumps - b.jumps ||
        warships(stackAt(b.s, ally)) - warships(stackAt(a.s, ally)) ||
        a.s.id.localeCompare(b.s.id),
    );
  for (const { s } of bases) {
    for (const cls of PLEDGE_CLASSES) {
      if (owed <= 0) break;
      const stack = stackAt(s, ally);
      const take = Math.min(stack[cls] ?? 0, owed);
      if (take <= 0) continue;
      setStackAt(s, ally, subtractStack(stack, { [cls]: take }));
      drawn = mergeStacks(drawn, { [cls]: take });
      owed -= take;
    }
  }
  return drawn;
}

/**
 * Pull an equivalent squadron back out of the borrower's fleet.
 *
 * **These** hulls can never come back: a stack merges into the borrower's the
 * moment it changes flag, and nothing in this game tracks a hull's history.
 * What comes back is their like, class for class, which is the honest reading
 * anyway — a lender who sent four battleships is not made whole by four
 * lifters, and drawing by hull count would have handed back exactly that.
 *
 * Richest world first, so the return is deterministic and replays.
 */
function reclaimHulls(
  state: WorldState,
  borrowerId: string,
  want: ShipStack,
  /** Where the squadron was handed over, which is where it is looked for first. */
  handedOverAt?: string,
): { taken: ShipStack; short: ShipStack } {
  let owed: ShipStack = { ...want };
  let taken: ShipStack = {};
  // The world it was handed over at comes first, then the richest. Without
  // that, a borrower with a bigger fleet elsewhere hands back equivalent hulls
  // from home and leaves the actual squadron squatting in the lender's orbit —
  // satisfied on paper, and a foreign flag over the lender's world forever.
  const bases = [...state.systems]
    .filter((sys) => hullsAt(sys, borrowerId) > 0)
    .sort(
      (a, b) =>
        Number(b.id === handedOverAt) - Number(a.id === handedOverAt) ||
        hullsAt(b, borrowerId) - hullsAt(a, borrowerId) ||
        a.id.localeCompare(b.id),
    );
  for (const base of bases) {
    if (hullsIn(owed) === 0) break;
    const here = stackAt(base, borrowerId);
    const { taken: got } = drawMatching(here, owed);
    if (hullsIn(got) === 0) continue;
    setStackAt(base, borrowerId, subtractStack(here, got));
    taken = mergeStacks(taken, got);
    owed = subtractStack(owed, got);
  }
  return { taken, short: owed };
}

/**
 * The thing did not come back, and the price is the same whichever way.
 *
 * Fires once — `status` is the guard — and is reached from two places that used
 * to be two different events: the borrower saying it is keeping the squadron,
 * and the term running out with nothing to give. Folding them is deliberate and
 * the argument is in `LoanStatus`: a lender does not care why twelve hulls did
 * not come home, and every other obligation here already charges for *unpaid*
 * rather than for *unwilling*.
 *
 * Public, unlike a missed hire payment. A squadron that never sailed home is
 * observable to anybody with eyes on the system, because `system.ships` is not
 * redacted — so onlookers charge `PACT_BREAKING_REPUTATION_COST` the same way
 * they do for tearing up a compact.
 */
function defaultLoan(state: WorldState, loan: Loan, why: string, notes: string[]): void {
  if (loan.status === 'defaulted') return;
  loan.status = 'defaulted';
  chargeBreach(state, {
    kind: 'loan_defaulted',
    breaker: loan.borrowerFactionId,
    parties: [loan.borrowerFactionId, loan.lenderFactionId],
  });
  const note = `${nameFor(state, loan.borrowerFactionId)} does not return ${describeOutstanding(loan)} to ${nameFor(state, loan.lenderFactionId)} — ${why}. ${loan.text}`;
  notes.push(note);
  logEvent(state, 'diplomacy', note, loan.lenderFactionId);
}

/**
 * Hand back as much of a loan as the borrower can currently find.
 *
 * One function for both paths that return anything — the borrower's own
 * `return_loan`, and the tick when the term runs out — because a return that
 * behaved differently depending on who noticed it was due is two mechanics
 * wearing one name.
 *
 * `exempt` is how the batch path tells `billConstruction` and
 * `capSelfInflictedLosses` that hulls changing flag under a signature are
 * neither built nor lost. The tick path passes nothing: neither pass runs there.
 */
function settleReturn(
  state: WorldState,
  loan: Loan,
  notes: string[],
  exempt?: (factionId: string, tons: number) => void,
): string | null {
  const out = loan.outstanding;
  if (out === null) return null;
  const lender = state.factions.find((f) => f.id === loan.lenderFactionId);
  const borrower = state.factions.find((f) => f.id === loan.borrowerFactionId);
  if (!lender || !borrower) return null;

  if (out.kind === 'credits') {
    const paid = Math.max(0, Math.min(out.amount, borrower.credits));
    if (paid > 0) {
      borrower.credits -= paid;
      lender.credits += paid;
    }
    const left = out.amount - paid;
    loan.outstanding = left > 0 ? { kind: 'credits', amount: left } : null;
    return paid > 0 ? say`${paid} {money_units}` : null;
  }

  if (out.kind === 'asset') {
    const asset = (state.assets ?? []).find((a) => a.id === out.assetId);
    // Gone with a world, or gone with a battle. The obligation stands; what it
    // costs is the borrower's standing, every turn it is not made good.
    if (!asset || asset.heldBy !== loan.borrowerFactionId) return null;
    asset.heldBy = loan.lenderFactionId;
    loan.outstanding = null;
    return asset.text;
  }

  const { taken, short } = reclaimHulls(
    state,
    loan.borrowerFactionId,
    out.stack,
    out.atSystemId,
  );
  if (hullsIn(taken) === 0) {
    loan.outstanding = { ...out, stack: short };
    return null;
  }
  // Home is the world it was lent from if the lender still stands there, and
  // otherwise its best holding — the same route a ceded world's garrison takes
  // out, and instant for the same reason: leaving under a signature costs
  // nothing.
  const home =
    state.systems.find(
      (sys) =>
        sys.id === out.atSystemId &&
        (sys.controllerFactionId === loan.lenderFactionId ||
          hullsAt(sys, loan.lenderFactionId) > 0),
    ) ?? fleetBases(state, loan.lenderFactionId)[0];
  if (!home) {
    // Nowhere to send them. Put them back where they were rather than deleting
    // a squadron because its owner has no ground left.
    const anywhere = [...state.systems].find((sys) => hullsAt(sys, loan.borrowerFactionId) > 0);
    if (anywhere) addStackAt(anywhere, loan.borrowerFactionId, taken);
    return null;
  }
  addStackAt(home, loan.lenderFactionId, taken);
  const tons = tonsIn(taken);
  exempt?.(loan.lenderFactionId, tons);
  exempt?.(loan.borrowerFactionId, -tons);
  loan.outstanding = hullsIn(short) > 0 ? { ...out, stack: short } : null;
  return `${describeStack(taken)} to ${home.name}`;
}

/**
 * The single entry point for state change. Pure: the input state is never
 * mutated, and the same (state, ops) always yields the same result.
 *
 * Invalid ops are collected as structured rejections and returned — never
 * silently dropped — so the caller can feed them back to the model on retry.
 */
/**
 * A negotiated handover of systems, applied when a treaty comes into force.
 *
 * `Treaty.terms.territory` existed for the whole life of the project and
 * **nothing read it** — a playtest signed an accord listing four systems, two
 * of which the player did not even hold, and no controller changed. It is now
 * a real cession.
 *
 * The obvious objection is the invariant that control changes *only* when a
 * `fleet_movement` arrives, which is enforced three times over. That rule
 * exists to stop a model talking itself into owning a system across the galaxy,
 * and a cession does not do that: it arrives from a transcript, which is the
 * one place the other party's consent exists — the same argument that makes
 * `form_treaty` extraction-only. Control still never changes from a declared
 * action.
 *
 * What happens to what is standing there is decided by the rule the game
 * already uses for the violent case, minus the blood:
 *
 * - **The garrison transfers intact.** Nobody fought. This is the whole
 *   difference between capitulation and conquest, and it is what makes a ceded
 *   world worth more than a stormed one, where the garrison is destroyed and
 *   the conqueror keeps a fraction.
 * - **The ceder's ships withdraw to their nearest holding, with no losses**,
 *   because there was no battle to escape. A defender that breaks off is moved
 *   instantly by exactly this route and pays 10–35% for the privilege; leaving
 *   under a signature costs nothing.
 * - **If there is nowhere to go they stay in orbit**, an uninvited presence
 *   contesting the income of a world they no longer own, until they leave or
 *   are cleared. The violent path destroys such ships; doing that here would
 *   make cession a trap rather than a bargain.
 *
 * Only what the ceder actually holds moves. Anyone else's ships in the system
 * are untouched and simply become a foreign presence in the new owner's space,
 * which needs no special rule.
 */
/**
 * Whether a void condition has come true, and the sentence explaining it.
 *
 * Returns the reason rather than a boolean so the event log can say *why* a
 * treaty ended — "voided" with no cause is exactly the kind of silent state
 * change this project keeps having to dig out of playtests.
 */
/**
 * Whether `victim` is signing with a fleet on its throat.
 *
 * Hostile ships sitting in systems the victim controls, which is the same
 * presence test interdiction and suborning draw — deliberately mechanical
 * rather than a reading of the transcript, because "were they threatened" is
 * exactly the judgement a model would be talked out of.
 *
 * A guest under `basing_rights` or `mutual_defense` is not coercion: those
 * ships were invited, and `isGuestOf` already knows the difference.
 */
/**
 * Move every bound party's view of every other bound party by `delta`.
 *
 * A commitment binds people to each other, so the standing it creates is
 * mutual and pairwise. A one-party commitment — a standing policy, a charter
 * over your own space — binds nobody else and moves nothing.
 */
/**
 * Pay the standing two powers gain by binding themselves to each other in
 * public. See `TREATY_GOODWILL` for why it is larger than the commitment
 * version, why onlookers get no term, and why it is never taken back.
 *
 * Called where a treaty becomes **active** — at signature, and again where
 * `tickTurn` promotes a ratified one — for the reason `supersedePriorTreaties`
 * and `cedeTerritory` are called at both sites: a deal a council still has to
 * read has not yet done anything, and paying at signature would hand over the
 * goodwill for a treaty that may never come into force.
 */
/**
 * Whether these parties were ALREADY bound by a live treaty of this type.
 *
 * `TREATY_GOODWILL` is paid for binding yourselves to each other, and
 * rewriting paper you already hold is not a new bond — so a renewal pays
 * nothing.
 *
 * Without this the goodwill is a **pump**, and the war-ending case is exactly
 * where a player has every reason to work it: signing the identical ceasefire
 * eight times walks a pair from −50 to +14, because each signature pays +8 and
 * `supersedePriorTreaties` retires the previous one at no cost whatever. Peace
 * by redrafting the same document, at a price of nothing.
 *
 * Read **before** supersession, which is the pass that retires the treaty this
 * question is about, and matched on `type` rather than on footprint: two
 * `trade_accord`s granting different lanes are two legitimate deals and neither
 * supersedes the other, but they are still one relationship, and the second is
 * not a fresh act of binding.
 *
 * Signing a *different* type does pay — a trade accord and a defence pact are
 * two distinct bonds — which bounds the total a pair can ever draw from this at
 * one payment per type, against a negotiation apiece to earn it.
 */
function alreadyBound(state: WorldState, incoming: Treaty): boolean {
  return state.treaties.some(
    (t) =>
      t.id !== incoming.id &&
      t.status === 'active' &&
      t.type === incoming.type &&
      t.parties.length === incoming.parties.length &&
      incoming.parties.every((p) => t.parties.includes(p)),
  );
}

/**
 * What one party's regard for another gains when they bind themselves to it.
 *
 * **The signer's influence decides it** (item 123): `TREATY_GOODWILL` plus the
 * OTHER party's influence modifier, floored at zero. Influence is "diplomacy,
 * treaties, propaganda" and for the whole life of the game touched none of
 * them — the same lines signed the same treaty at influence 5 or 18, because
 * nothing in the diplomacy path is rolled. This is where a persuasive power
 * comes out of the same deal better liked, and it compounds the way standing
 * should: the next conversation starts warmer.
 *
 * Bounded by the modifier's range, −5..+5, so 3..13 against a flat 8, and read
 * off `effectiveStats` so terrain, fixtures, an officer's passive and a rally
 * all reach it. Treaties only: a commitment's goodwill is a refundable deposit
 * — paid on establish and taken back on dissolve — and scaling it by an
 * influence that can change in between would let a power sign high and walk
 * away low, keeping the difference.
 */
export function treatyGoodwillToward(state: WorldState, signer: string, scaled = true): number {
  if (!scaled) return TREATY_GOODWILL;
  return Math.max(0, TREATY_GOODWILL + statModifier(effectiveStats(state, signer).influence));
}

function payTreatyGoodwill(
  state: WorldState,
  treaty: Treaty,
  notes: string[],
  scaled = true,
): void {
  const paid: string[] = [];
  for (const party of treaty.parties) {
    const faction = state.factions.find((f) => f.id === party);
    if (!faction) continue;
    for (const other of treaty.parties) {
      if (other === party) continue;
      if (!state.factions.some((f) => f.id === other)) continue;
      const gain = treatyGoodwillToward(state, other, scaled);
      faction.disposition[other] = Math.max(
        -100,
        Math.min(100, (faction.disposition[other] ?? 0) + gain),
      );
      paid.push(`${nameFor(state, party)} +${gain} toward ${nameFor(state, other)}`);
    }
  }
  // The journal-8 wording is kept for a flat payment, since it is replayed
  // into the event log.
  const note = scaled
    ? `Bound by treaty: ${paid.join('; ')}.`
    : `Bound by treaty: ${treaty.parties.map((p) => nameFor(state, p)).join(' and ')} each gain ${TREATY_GOODWILL} disposition.`;
  notes.push(note);
  logEvent(state, 'diplomacy', note, treaty.parties[0] ?? null, [...treaty.parties]);
}

/**
 * A coalition is hostile to the powers it names, and they know it: each one's
 * regard for each party drops `COALITION_RESENTMENT`, once, where the treaty
 * comes into force. Logged to the target as well as the parties — it is the
 * target that pays attention to who has bound against it.
 */
function resentCoalition(state: WorldState, treaty: Treaty, notes: string[]): void {
  if (treaty.type !== 'coalition') return;
  for (const target of treaty.terms.against ?? []) {
    const faction = state.factions.find((f) => f.id === target);
    if (!faction) continue;
    for (const party of treaty.parties) {
      faction.disposition[party] = Math.max(-100, (faction.disposition[party] ?? 0) - COALITION_RESENTMENT);
    }
    const note = `${nameFor(state, treaty.parties[0]!)} and ${nameFor(state, treaty.parties[1]!)} bind themselves against ${faction.name}: −${COALITION_RESENTMENT} in its regard for each.`;
    notes.push(note);
    logEvent(state, 'diplomacy', note, target, [...treaty.parties, target]);
  }
}

function adjustCommitmentGoodwill(
  state: WorldState,
  factionIds: string[],
  delta: number,
  notes: string[],
): void {
  if (factionIds.length < 2) return;
  for (const id of factionIds) {
    const faction = state.factions.find((f) => f.id === id);
    if (!faction) continue;
    for (const other of factionIds) {
      if (other === id) continue;
      if (!state.factions.some((f) => f.id === other)) continue;
      faction.disposition[other] = Math.max(
        -100,
        Math.min(100, (faction.disposition[other] ?? 0) + delta),
      );
    }
  }
  notes.push(
    delta >= 0
      ? `Bound together: ${factionIds.join(' and ')} each gain ${delta} disposition.`
      : `No longer bound: ${factionIds.join(' and ')} each lose ${-delta} disposition.`,
  );
}

/**
 * Retire the treaty this one replaces.
 *
 * Powers renegotiate constantly and say so — both parties to a live playtest
 * accord used the word "supersedes" out loud — and nothing acted on it. The
 * result was two `tribute` treaties between the same pair, both paying: Arkane
 * believed it paid 40 and paid 65, the Combine believed 55 and paid 95, and the
 * ending duly listed "tribute with Drajk Confederacy" twice.
 *
 * Supersession already existed and was scoped to `incomeShares` — a new grant
 * of the same system to the same faction retired the old one. It never looked
 * at anything else, so every other recurring term stacked.
 *
 * **"One live treaty per (pair, type)" is the tempting rule and it is wrong.**
 * Two `trade_accord`s between the same powers granting *different lanes* are two
 * deals, not a renegotiation, and a test has pinned that since item 26. What
 * cannot coexist is two treaties doing the same recurring thing to the same
 * pair. So the test is on the **footprint**:
 *
 * - a term that flows between the parties as a whole — `incomePerTurn`,
 *   `shipsPledged`, `mutualDefenseTrigger` — there is one such flow, and a
 *   second treaty carrying it is a double-count;
 * - a type that carries no recurring terms at all — `non_aggression`,
 *   `ceasefire`, `basing_rights` — where the treaty *is* the status, so a
 *   second one is a pure duplicate.
 *
 * `incomeShares` is deliberately absent: it is keyed by system and already has
 * its own, narrower supersession. `territory` is a one-time cession and cannot
 * recur.
 *
 * Called where a treaty becomes ACTIVE rather than where it is created: a
 * `pending` treaty must not retire the live one it will replace, or the parties
 * would have nothing in force while a council deliberates.
 */
function pairLevelFootprint(t: Treaty): string[] {
  // A marriage weds two people, not two powers: a second between the same
  // pair is a second marriage, and neither retires the other.
  if (t.type === 'marriage') return [];
  const marks: string[] = [];
  if (Object.values(t.terms.incomePerTurn).some((v) => v !== 0)) marks.push('incomePerTurn');
  if (Object.values(t.terms.shipsPledged).some((v) => v > 0)) marks.push('shipsPledged');
  if (t.terms.mutualDefenseTrigger !== '') marks.push('mutualDefenseTrigger');
  // A treaty with no recurring term and no per-system grant is its own status:
  // a second one of the same type between the same powers says nothing new.
  if (marks.length === 0 && t.terms.incomeShares.length === 0) marks.push('the pact itself');
  return marks;
}

/**
 * Give an ultimatum's issuer what it demanded. Shared by the target's own
 * concession and the deadline, so the two cannot disagree about what giving
 * way means.
 */
function concedeDemand(
  state: WorldState,
  demand: Demand,
  withAssets = true,
  /** Journal version 26: the world comes out of the target's hands, or nothing moves. */
  fromTarget = true,
): string[] {
  const notes: string[] = [];
  const from = demand.fromFactionId;
  const to = demand.toFactionId;
  const term = (type: Treaty['type'], terms: Record<string, unknown>, expires: boolean, summary: string): Treaty => {
    const treaty: Treaty = TreatySchema.parse({
      id: mintId(state, 'tre'),
      type,
      parties: [to, from],
      terms: TreatyTermsSchema.parse(terms),
      signedTurn: state.turn,
      expiresTurn: expires ? state.turn + ULTIMATUM_TERM_TURNS : null,
      effectiveTurn: null,
      status: 'active',
      exclusive: false,
      summary,
    });
    state.treaties.push(treaty);
    return treaty;
  };
  switch (demand.kind) {
    case 'tribute': {
      recordAct('tribute_paid', to, [from]);
      const treaty = term(
        'tribute',
        { incomePerTurn: { [to]: -demand.perTurn, [from]: demand.perTurn } },
        true,
        `tribute of ${demand.perTurn} a turn, exacted by ultimatum`,
      );
      supersedePriorTreaties(state, treaty, notes);
      break;
    }
    case 'cession': {
      // What the target gives up is a world IT holds. `cedeTerritory` moves a
      // named world from whichever party holds it, so a demand the issuer had
      // already settled by force ceded the world back to the target at the
      // deadline (playtest 2026-10-18, A1).
      const held = state.systems.find((x) => x.id === demand.systemId)?.controllerFactionId;
      if (fromTarget && held !== to) {
        notes.push(
          `${nameFor(state, to)} no longer holds ${systemName(state, demand.systemId ?? '')}; there is nothing to give up.`,
        );
        break;
      }
      const treaty = term('cession', { territory: demand.systemId ? [demand.systemId] : [] }, false, say`a {node} given up under ultimatum`);
      notes.push(...cedeTerritory(state, treaty, withAssets));
      break;
    }
    case 'basing_rights':
    case 'trade_accord':
      term(demand.kind, {}, true, `${treatyWord(demand.kind)} conceded under ultimatum`);
      break;
    case 'break_treaty': {
      const t = state.treaties.find((x) => x.id === demand.treatyId);
      if (t && isTreatyLive(t, state.turn) && t.type === 'marriage' && t.parties.includes(to)) {
        notes.push(breakMarriage(state, t, to, 'treaty_conceded'));
      } else if (t && isTreatyLive(t, state.turn)) {
        t.status = 'broken';
        const third = t.parties.find((p) => p !== to);
        if (third) chargeBreach(state, { kind: 'treaty_conceded', breaker: to, parties: [to, third] });
      }
      break;
    }
  }
  demand.status = 'conceded';
  moveRegard(state, to, from, -ULTIMATUM_RESENTMENT);
  const note = `${nameFor(state, to)} gives way to ${possessive(nameFor(state, from))} ultimatum: ${demand.text}`;
  notes.push(note);
  logEvent(state, 'diplomacy', note, to);
  return notes;
}

/**
 * Leave a truce behind a peace signed between two powers at war.
 *
 * `wereAtWar` is read by the caller BEFORE the treaty went live, because a live
 * peace is one of the things `warsFor` reads. Called where a treaty comes into
 * force — at signature and on ratification — the two sites
 * `supersedePriorTreaties` and `cedeTerritory` already share.
 *
 * A second peace between the same pair renews the truce rather than stacking a
 * second one beside it.
 */
function leaveTruce(state: WorldState, treaty: Treaty, wereAtWar: boolean, notes: string[]): void {
  if (!wereAtWar) return;
  if (!(TRUCE_TREATIES as readonly string[]).includes(treaty.type)) return;
  const parties = [...treaty.parties].sort();
  state.truces ??= [];
  for (const prior of state.truces) {
    if (prior.status === 'active' && parties.every((p) => prior.parties.includes(p))) prior.status = 'ended';
  }
  state.truces.push({
    parties,
    treatyId: treaty.id,
    signedTurn: state.turn,
    untilTurn: state.turn + TRUCE_TURNS,
    status: 'active',
  });
  // Public, as a peace is: breaking it is priced with every onlooker, so every
  // onlooker has to be able to know it is there.
  const note = `The war between ${nameFor(state, parties[0]!)} and ${nameFor(state, parties[1]!)} ends in a truce until turn ${state.turn + TRUCE_TURNS}.`;
  notes.push(note);
  logEvent(state, 'diplomacy', note);
}

/**
 * A marriage treaty takes force: the two notables are wed, and the one who
 * came off their power's Lists — the ward — goes to live at the seated
 * spouse's court, held there as an asset: the guarantee the giver keeps faith.
 * Called where every treaty takes force — at signature and on ratification.
 * A spouse already married, gone or moved since it was agreed voids it instead.
 */
function wed(state: WorldState, treaty: Treaty): string[] {
  if (treaty.type !== 'marriage') return [];
  const [a, b] = (treaty.terms.spouses ?? []).map((id) => notableById(state, id));
  const ward = notableById(state, treaty.terms.ward);
  const seated = [a, b].find((n) => n && n.id !== ward?.id);
  if (
    !a || !b || !ward || !seated || a.spouseId || b.spouseId ||
    whereabouts(state, ward) !== 'listed' || seated.systemId === null
  ) {
    treaty.status = 'voided';
    const note = `The marriage in ${treaty.id} cannot be made: one of the two is gone, already wed, or no longer where the match needs them.`;
    logEvent(state, 'diplomacy', note, treaty.parties[0], [...treaty.parties]);
    return [note];
  }
  a.spouseId = b.id;
  b.spouseId = a.id;
  const keeper = notablesPower(seated) ?? treaty.parties.find((p) => p !== notablesPower(ward))!;
  holdNotable(state, ward, keeper, seated.systemId, mintId(state, 'ast'), 'ward');
  const of = (n: typeof a) => estateById(state, n.estateId)?.estate.name;
  const where = state.systems.find((w) => w.id === seated.systemId)?.name ?? 'their seat';
  const notes = [
    `${ward.name}${of(ward) ? ` of ${of(ward)}` : ''} marries ${seated.name}${of(seated) ? ` of ${of(seated)}` : ''}, and goes to live at ${where}, a ward of ${possessive(nameFor(state, keeper))} court.`,
  ];
  for (const note of notes) logEvent(state, 'diplomacy', note, treaty.parties[0]);
  return notes;
}

/**
 * Break a marriage treaty on behalf of `breaker`, at a broken pact's price:
 * the injured party's regard, and the ward's fate by who broke it
 * (`fateWhenBrokenBy`). The breaker's own estate in the match takes it as a
 * grant revoked.
 */
function breakMarriage(
  state: WorldState,
  treaty: Treaty,
  breaker: string,
  kind: Extract<BreachKind, 'marriage_repudiated' | 'treaty_conceded' | 'match_betrayed'>,
): string {
  const other = treaty.parties.find((p) => p !== breaker);
  if (other) chargeBreach(state, { kind, breaker, parties: [breaker, other] });
  for (const id of treaty.terms.spouses ?? []) {
    const n = notableById(state, id);
    if (!n || notablesPower(n) !== breaker) continue;
    const own = estateById(state, n.estateId)?.estate;
    if (own) own.favour = Math.max(-100, own.favour - REVOKED_FAVOUR);
  }
  const note = `${nameFor(state, breaker)} breaks the marriage (${treaty.summary}). ${endMarriage(state, treaty, fateWhenBrokenBy(state, treaty, breaker), 'broken')}`;
  logEvent(state, 'diplomacy', note, breaker);
  return note;
}

/** Whether a notable stands on this world to be reached: seated there, or held there as a ward. */
function standsAt(state: WorldState, notable: Notable, systemId: string): boolean {
  if (notable.systemId === systemId) return true;
  const held = heldAs(state, notable.id);
  return held !== undefined && held.atSystemId === systemId && marriageOf(state, notable.id)?.terms.ward === notable.id;
}

/**
 * What an operative aimed at a notable does on a turn it succeeds, as the line
 * its owner reads. `holder` is the world's holder, `null` on a world nobody
 * holds. See `seats.ts`.
 */
function workOnNotable(
  state: WorldState,
  agent: Agent,
  host: StarSystem,
  mark: Notable | undefined,
  holder: string | null,
): string {
  if (!mark || !standsAt(state, mark, host.id)) {
    return `finds nobody of that name on ${host.name} any more.`;
  }
  // A ward is shamed in their own power's name, not their hosts'.
  const shamed = mark.systemId === null ? notablesPower(mark) : holder;
  switch (agent.mission) {
    case 'assassination': {
      const knife = operativeRoll(state, 'assassinate', agent.id);
      if (knife < ASSASSINATION_KILL_ROLL) return `came close to ${mark.name} on ${host.name} and no closer.`;
      const said = killNotable(state, mark, host, holder);
      logEvent(state, 'narrative', said, holder);
      if (holder !== agent.ownerFactionId) logEvent(state, 'narrative', said, agent.ownerFactionId, [agent.ownerFactionId]);
      return `killed ${mark.name} on ${host.name}.`;
    }
    case 'seduction': {
      if (regardRecorded(state)) {
        const before = regardFor(host, agent.ownerFactionId);
        host.regard = { ...host.regard, [agent.ownerFactionId]: Math.min(100, before + SEDUCTION_REGARD) };
      }
      agent.courted = (agent.courted ?? 0) + 1;
      // Proven once, on the turn the affair has gone on long enough, and only
      // where there is a court to shame: an independent world has no holder.
      if (agent.courted === SEDUCTION_PROOF_TURNS && shamed !== null && shamed !== agent.ownerFactionId) {
        const secret = SecretSchema.parse({
          kind: 'affair',
          subject: shamed,
          ref: agent.id,
          notableId: mark.id,
          filedTurn: state.turn,
        });
        const said = describeSecret(state, secret);
        state.assets.push(
          AssetSchema.parse({
            id: mintId(state, 'ast'),
            kind: DOSSIER_KIND,
            text: `Proof that ${said}`.slice(0, 240),
            heldBy: agent.ownerFactionId,
            quantity: 1,
            unit: 'file',
            divisible: false,
            valuePerUnit: { [shamed]: 150, [agent.ownerFactionId]: 60 },
            atSystemId: null,
            acquiredTurn: state.turn,
            secret,
          }),
        );
        return `has ${mark.name} where it wants them, and the proof of it is filed.`;
      }
      return `keeps company with ${mark.name} on ${host.name}; ${host.name} warms to you.`;
    }
    default:
      return `keeps ${mark.name} working against ${holder ? nameFor(state, holder) : 'nobody'} on ${host.name}.`;
  }
}

/**
 * A notable killed. A power's seat stands empty for its holder to fill off its
 * Lists, and the holder's own world shakes in the confusion; an independent
 * world finds a new voice of its own at once. A marriage dies with them, its
 * ward sent home — nobody broke faith.
 */
function killNotable(state: WorldState, mark: Notable, host: StarSystem, holder: string | null): string {
  const match = marriageOf(state, mark.id);
  const ended = match ? ` ${endMarriage(state, match, 'home', 'voided')}` : '';
  removeNotable(state, mark);
  let refill;
  if (holder === null) {
    refill = seatNotable(state, null, host.id, `killed:${host.id}:${state.turn}`, mark.seat);
  } else if (regardRecorded(state)) {
    host.regard = { ...host.regard, [holder]: Math.max(-100, regardFor(host, holder) - ASSASSINATION_REGARD) };
  }
  return `${mark.name} is killed on ${host.name}.${refill ? ` ${refill.name} takes the seat.` : ' The seat stands empty.'}${ended}`;
}

/**
 * A published affair: the notable's estate shamed, the world they sit thinking
 * less of its holder, and a marriage it betrays voided, the in-laws blaming
 * the court that let it happen. The ward's fate turns on who strayed: a seated
 * spouse's affair sends the ward home; a ward's own leaves them a prisoner of
 * the court they wronged.
 */
function publishAffair(state: WorldState, secret: Secret): string[] {
  const notable = notableById(state, secret.notableId);
  if (!notable) return [];
  const notes: string[] = [];
  const estate = estateById(state, notable.estateId)?.estate;
  if (estate) estate.favour = Math.max(-100, estate.favour - AFFAIR_FAVOUR);
  const world = state.systems.find((w) => w.id === notable.systemId);
  const holder = world?.controllerFactionId ?? null;
  if (world && holder && regardRecorded(state)) {
    world.regard = { ...world.regard, [holder]: Math.max(-100, regardFor(world, holder) - AFFAIR_REGARD) };
  }
  const spouse = notableById(state, notable.spouseId);
  if (spouse) {
    const treaty = marriageOf(state, notable.id);
    const inLaws = notablesPower(spouse);
    if (inLaws && inLaws !== secret.subject) moveRegard(state, inLaws, secret.subject, -AFFAIR_RESENTMENT);
    const note = treaty
      ? endMarriage(state, treaty, treaty.terms.ward === notable.id ? 'prisoner' : 'home', 'voided')
      : `The marriage of ${notable.name} and ${spouse.name} is over.`;
    if (!treaty) unmarry(state, notable);
    notes.push(note);
    logEvent(state, 'diplomacy', note, secret.subject);
  }
  return notes;
}

/**
 * The officers' Lists after a batch or a tick: one of a power's own officers
 * it holds — ransomed, traded or freed with a world — goes back on its Lists,
 * served and so free to appoint again, and every school has someone listed.
 */
function settleOfficerLists(state: WorldState, notes: string[]): void {
  for (const held of [...(state.assets ?? [])]) {
    if (!held.commanderId) continue;
    const them = (state.commanders ?? []).find((c) => c.id === held.commanderId);
    if (!them || them.status !== 'captured' || them.factionId !== held.heldBy) continue;
    state.assets = state.assets.filter((a) => a.id !== held.id);
    them.status = 'listed';
    them.atSystemId = null;
    them.commissioned = true;
    const back = `${them.name} is home, and back on ${possessive(nameFor(state, them.factionId))} Lists — ${them.battles} engagement${them.battles === 1 ? '' : 's'} behind them.`;
    notes.push(back);
    logEvent(state, 'narrative', back, them.factionId, [them.factionId]);
  }
  stockOfficerLists(state);
}

/**
 * What a thief can take on a world: a portable thing the host holds there —
 * never a person (that is a kidnapping), a fixture, a promissory note, a thing
 * on loan or a live marriage's ward. Paper only, when copying.
 */
function stealable(state: WorldState, asset: Asset, holder: string, systemId: string, copy: boolean): boolean {
  return (
    asset.heldBy === holder &&
    asset.atSystemId === systemId &&
    asset.portable &&
    asset.commanderId === null &&
    asset.agentId === null &&
    !asset.notableId &&
    !PEOPLE_KINDS.has(asset.kind) &&
    asset.note === undefined &&
    !assetOnLoan(state.loans ?? [], asset.id) &&
    (!copy || PAPER_KINDS.has(asset.kind))
  );
}

/**
 * A larceny that came off: the named thing, or the one worth most to the
 * thief, taken or copied. The original is carried to the thief's nearest world;
 * a copy is a dossier in the thief's hands, worth half the original to anyone
 * who wanted it, and the original stays. The victim learns something is gone,
 * and not who took it. Returns the operative's report.
 */
function steal(
  state: WorldState,
  agent: Agent,
  effect: Extract<AgentEffect, { kind: 'steal' }>,
  host: StarSystem,
  holder: string,
): string {
  const thief = agent.ownerFactionId;
  const eligible = (state.assets ?? []).filter((a) => stealable(state, a, holder, host.id, effect.copy));
  // Named by id, or by the words the player used for it ("the drawings").
  const words = (effect.assetId ?? '')
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length > 2 && !['the', 'their', 'his', 'her', 'its', 'from', 'and'].includes(w));
  const fits = (a: Asset) => {
    const said = `${a.text} ${a.kind}`.toLowerCase();
    return words.length > 0 && words.every((w) => said.includes(w));
  };
  const named = effect.assetId ? (eligible.find((a) => a.id === effect.assetId) ?? eligible.find(fits)) : undefined;
  if (effect.assetId && !named) {
    return `reached ${host.name} and found nothing there by that description to ${effect.copy ? 'copy' : 'take'}.`;
  }
  const mark =
    named ?? [...eligible].sort((a, b) => assetWorthTo(b, thief) - assetWorthTo(a, thief) || a.id.localeCompare(b.id))[0];
  if (!mark) return `searched ${host.name} and found nothing worth ${effect.copy ? 'copying' : 'carrying off'}.`;
  if (effect.copy) {
    const half: Record<string, number> = {};
    for (const [f, v] of Object.entries(mark.valuePerUnit)) if (f !== holder) half[f] = Math.floor(v / 2);
    state.assets.push(
      AssetSchema.parse({
        id: mintId(state, 'ast'),
        kind: DOSSIER_KIND,
        text: `a copy of ${mark.text}`,
        heldBy: thief,
        quantity: 1,
        unit: 'dossier',
        divisible: false,
        valuePerUnit: half,
        atSystemId: null,
        acquiredTurn: state.turn,
      }),
    );
    logEvent(state, 'narrative', `A copy of ${mark.text} reaches ${nameFor(state, thief)}.`, thief, [thief]);
    return `copied ${mark.text} on ${host.name}; the original is where it was.`;
  }
  const from = mark.heldBy;
  const home = [...state.systems]
    .filter((w) => w.controllerFactionId === thief)
    .map((w) => ({ w, d: shortestPath(state.systems, host.id, w.id)?.length ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => a.d - b.d || a.w.id.localeCompare(b.w.id))[0]?.w;
  mark.heldBy = thief;
  mark.atSystemId = home?.id ?? null;
  const what = `${assetKindWord(mark.kind)} (${mark.text.replace(/[.\s]+$/, '')})`;
  logEvent(state, 'narrative', `Your ${what} is gone from ${host.name}, and nobody can say who took it.`, from, [from]);
  logEvent(state, 'narrative', `The ${what} is taken from ${host.name}${home ? ` and carried to ${home.name}` : ''}.`, thief, [thief]);
  const taken = assetKindWord(mark.kind);
  return `took ${taken} from ${host.name}${home ? ` and carried ${/s$/.test(taken) ? 'them' : 'it'} to ${home.name}` : ''} (${mark.text.replace(/[.\s]+$/, '')}).`;
}

/** The world `faction` holds nearest `from`, where what it takes is carried. */
function nearestHeld(state: WorldState, from: string, faction: string): StarSystem | undefined {
  return [...state.systems]
    .filter((w) => w.controllerFactionId === faction)
    .map((w) => ({ w, d: shortestPath(state.systems, from, w.id)?.length ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => a.d - b.d || a.w.id.localeCompare(b.w.id))[0]?.w;
}

/**
 * A kidnapping that came off: the named notable, still seated here, or the
 * named officer, still standing here, is seized and held on the kidnapper's
 * nearest world — a notable as a `holdNotable` prisoner (their seat empties,
 * which costs their estate), an officer as a captured officer, ransomable like
 * one taken in battle. Their power knows who has them (`KIDNAP_RESENTMENT`). A
 * kidnapped spouse's marriage ends, the ward going home. Returns the report.
 */
function kidnap(state: WorldState, agent: Agent, host: StarSystem): string {
  const taker = agent.ownerFactionId;
  const home = nearestHeld(state, host.id, taker);
  const holdAt = home?.id ?? host.id;
  const resent = (victim: string | null) => {
    if (!victim || victim === taker) return;
    moveRegard(state, victim, taker, -KIDNAP_RESENTMENT);
  };
  if (agent.targetNotableId) {
    const n = notableById(state, agent.targetNotableId);
    if (!n || n.systemId !== host.id) return `came for their mark on ${host.name} and found the seat empty.`;
    const theirs = notablesPower(n);
    const m = marriageOf(state, n.id);
    if (m) endMarriage(state, m, 'home', 'voided');
    holdNotable(state, n, taker, holdAt, mintId(state, 'ast'), 'prisoner');
    resent(theirs);
    const line = `${n.name} is seized on ${host.name} and carried off by ${nameFor(state, taker)}${home ? ` to ${home.name}` : ''}.`;
    logEvent(state, 'narrative', line, taker, theirs ? [taker, theirs] : [taker]);
    return `seized ${n.name} on ${host.name}${home ? ` and carried them to ${home.name}` : ''}.`;
  }
  if (agent.targetCommanderId) {
    const c = (state.commanders ?? []).find((x) => x.id === agent.targetCommanderId);
    if (!c || c.status !== 'active' || c.atSystemId !== host.id) {
      return `came for ${c?.name ?? 'their mark'} on ${host.name}, and they were not there.`;
    }
    c.status = 'captured';
    c.atSystemId = null;
    state.assets.push(
      AssetSchema.parse({
        id: mintId(state, 'ast'),
        kind: 'officer',
        text: `${c.name}, ${nameFor(state, c.factionId)}, taken on ${host.name}`,
        heldBy: taker,
        quantity: 1,
        unit: 'person',
        commanderId: c.id,
        agentId: null,
        divisible: false,
        valuePerUnit: officerRansom(c, state.factions.map((f) => f.id)),
        atSystemId: holdAt,
        portable: true,
        yield: null,
        acquiredTurn: state.turn,
      }),
    );
    resent(c.factionId);
    const line = `${c.name} is seized on ${host.name} and carried off by ${nameFor(state, taker)}.`;
    logEvent(state, 'narrative', line, taker, [taker, c.factionId]);
    return `seized ${c.name} on ${host.name}${home ? ` and carried them to ${home.name}` : ''}.`;
  }
  return `came to ${host.name} with nobody named to take.`;
}

/**
 * Every operative through `AgentSchema`, so its keys are in schema order. A
 * method and groundwork are written onto a live operative after it is made, so
 * the key order a live record has depends on its history, while a replayed one
 * is parsed — and replay compares the two as strings.
 */
function canonicalAgents(state: WorldState): void {
  if ((state.agents ?? []).some((a) => a.method !== undefined || a.groundwork !== undefined || 'method' in a)) {
    state.agents = state.agents.map((a) => AgentSchema.parse(a));
  }
}

/** An estate's grievance for every seat of its emptied since `before`, logged to its own power. */
function chargeVacatedSeats(state: WorldState, before: ReadonlyMap<string, InOffice>, notes: string[]): void {
  for (const line of vacatedSeats(state, before)) {
    notes.push(line.text);
    logEvent(state, 'system', line.text, line.factionId, [line.factionId]);
  }
}

/**
 * The operatives' Lists after a batch or a tick (journal version 22): one of a
 * power's own operatives it holds — ransomed, traded, or freed when a world was
 * retaken — leaves the warehouse and goes back on its Lists with their record,
 * the face the enemy photographed included, and every power has
 * `AGENT_LIST_SIZE` waiting. No slot is needed, because the Lists are not the
 * books: the slot is taken when they are recruited again.
 */
function settleAgentLists(state: WorldState, notes: string[]): void {
  for (const held of [...(state.assets ?? [])]) {
    if (!held.agentId) continue;
    const spy = (state.agents ?? []).find((a) => a.id === held.agentId);
    if (!spy || spy.ownerFactionId !== held.heldBy) continue;
    state.assets = state.assets.filter((a) => a.id !== held.id);
    listAgent(state, spy);
    const back = `${spy.name || 'A returned operative'} is home, and back on ${possessive(nameFor(state, spy.ownerFactionId))} Lists — ${spy.operations} operation${spy.operations === 1 ? '' : 's'} behind them and caught ${spy.timesCaught} time${spy.timesCaught === 1 ? '' : 's'}.`;
    notes.push(back);
    logEvent(state, 'order', back, spy.ownerFactionId, [spy.ownerFactionId]);
  }
  stockAgentLists(state);
}

/** Take an operative off the books and put them on their power's Lists, record and all. */
function listAgent(state: WorldState, spy: Agent): void {
  state.agents = state.agents.filter((a) => a.id !== spy.id);
  (state.listedAgents ??= []).push(
    ListedAgentSchema.parse({
      id: spy.id,
      name: spy.name || spy.cover || spy.id,
      ownerFactionId: spy.ownerFactionId,
      operations: spy.operations,
      timesCaught: spy.timesCaught,
      served: true,
      listedTurn: state.turn,
      agentClass: spy.agentClass,
    }),
  );
}

/**
 * An operative their own power holds — ransomed, traded, or freed when a world
 * was retaken — goes back on its books, awaiting orders, without an action:
 * at the world they were held on if their power holds it, otherwise at its
 * best world. Their record comes with them. Only into a free slot under
 * `maxAgentsFor`: one who does not fit waits in the warehouse until a slot
 * opens, and is looked for again after every batch and every turn. Journal
 * version 20 (`LegacyRules.operativesComeHome`); `recruit_agent` with
 * `fromAssetId` did this by hand before.
 */
function operativesComeHome(state: WorldState): string[] {
  const notes: string[] = [];
  for (const held of [...(state.assets ?? [])]) {
    if (!held.agentId) continue;
    const spy = (state.agents ?? []).find((a) => a.id === held.agentId);
    if (!spy || spy.ownerFactionId !== held.heldBy) continue;
    const owner = spy.ownerFactionId;
    if (liveAgentsOf(state, owner).length >= maxAgentsFor(state, owner)) continue;
    const site =
      state.systems.find((w) => w.id === held.atSystemId && w.controllerFactionId === owner) ??
      [...state.systems]
        .filter((w) => w.controllerFactionId === owner)
        .sort((a, b) => b.strategicValue - a.strategicValue || a.id.localeCompare(b.id))[0];
    if (!site) continue;
    spy.exposed = false;
    spy.systemId = site.id;
    spy.mission = null;
    spy.effect = null;
    spy.targetCommanderId = null;
    delete spy.targetNotableId;
    spy.deployedTurn = state.turn;
    spy.inPlaceFrom = state.turn;
    state.assets = state.assets.filter((a) => a.id !== held.id);
    const back = `${spy.name || 'A returned operative'} is back on ${possessive(nameFor(state, owner))} books at ${site.name}, awaiting orders — ${spy.operations} operation${spy.operations === 1 ? '' : 's'} behind them and caught ${spy.timesCaught} time${spy.timesCaught === 1 ? '' : 's'}.`;
    notes.push(back);
    logEvent(state, 'order', back, owner, [owner]);
  }
  return notes;
}

/**
 * Keep marriage treaties and the bonds they record in step — a backstop, since
 * every way a marriage ends ends it explicitly. A live treaty whose bond is
 * gone is voided and its ward sent home; a treaty that has stopped being live
 * (it lapsed, or something broke it without saying so) ends its bond the same
 * way; and a bond between two powers' notables with no treaty under it ends.
 */
function reconcileMarriages(state: WorldState): string[] {
  const notes: string[] = [];
  for (const t of state.treaties ?? []) {
    if (t.type !== 'marriage') continue;
    const [a, b] = (t.terms.spouses ?? []).map((id) => notableById(state, id));
    const bonded = a !== undefined && b !== undefined && a.spouseId === b.id;
    const live = isTreatyLive(t, state.turn);
    // Ended both ways is ended: whatever became of the ward was decided then.
    if (live === bonded) continue;
    const note = `The marriage in ${t.summary} is over. ${endMarriage(state, t, 'home', live ? 'voided' : undefined)}`;
    notes.push(note);
    logEvent(state, 'diplomacy', note, t.parties[0]);
  }
  for (const n of state.notables ?? []) {
    const spouse = notableById(state, n.spouseId);
    if (!spouse) {
      if (n.spouseId) n.spouseId = null;
      continue;
    }
    const mine = notablesPower(n);
    const theirs = notablesPower(spouse);
    if (mine === null || theirs === null || mine === theirs) continue;
    if (marriageOf(state, n.id)) continue;
    unmarry(state, n);
    const note = `${n.name} and ${spouse.name} are married no longer: the treaty under the match is gone.`;
    notes.push(note);
    logEvent(state, 'diplomacy', note, mine);
  }
  return notes;
}

function supersedePriorTreaties(
  state: WorldState,
  incoming: Treaty,
  notes: string[],
): void {
  const mine = pairLevelFootprint(incoming);
  if (mine.length === 0) return;

  for (const prior of state.treaties) {
    if (prior.id === incoming.id) continue;
    if (prior.status !== 'active') continue;
    if (prior.type !== incoming.type) continue;
    if (prior.parties.length !== incoming.parties.length) continue;
    if (!incoming.parties.every((party) => prior.parties.includes(party))) continue;

    const clash = pairLevelFootprint(prior).filter((m) => mine.includes(m));
    if (clash.length === 0) continue;

    prior.status = 'superseded';
    const note = `Superseded ${prior.id}: the ${treatyWord(prior.type)} between ${prior.parties.map((p) => nameFor(state, p)).join(' and ')} is now set by the new accord, not added to it (${clash.join(', ')}).`;
    notes.push(note);
    logEvent(state, 'diplomacy', note, incoming.parties[0]);
  }
}

function voidConditionMet(state: WorldState, condition: VoidCondition): string | null {
  const name = (id: string): string =>
    state.factions.find((f) => f.id === id)?.name ?? id;

  switch (condition.kind) {
    case 'treaty_with': {
      const bound = (state.treaties ?? []).some(
        (t) =>
          isTreatyLive(t, state.turn) &&
          t.parties.includes(condition.by) &&
          t.parties.includes(condition.target),
      );
      return bound
        ? `${name(condition.by)} is now bound by treaty to ${name(condition.target)}`
        : null;
    }
    case 'attacks': {
      const atWar = warsFor(state, condition.by).includes(condition.target);
      return atWar ? `${name(condition.by)} is at war with ${name(condition.target)}` : null;
    }
    case 'insolvent': {
      // Read from the ledger rather than the treasury: a faction can be sitting
      // on savings while running at a loss, and it is the loss that means the
      // obligation has stopped being funded.
      const net = ledgerFor(state, condition.by).net;
      return net < 0
        ? `${name(condition.by)} is running at a loss (${net} a turn) and can no longer fund it`
        : null;
    }
    case 'world_lost': {
      const held = state.systems.find(
        (sys) => sys.id === condition.target && sys.controllerFactionId === condition.by,
      );
      if (held) return null;
      // A world you signed away is not a world lost.
      //
      // The predicate is pure state — "does this power still hold it" — so it
      // could not tell a conquest from a signature, and the tick cedes
      // territory immediately before it settles contingencies. Measured live:
      // Meridian sold tor-1 to the Vigil for 250 under a `cession` and
      // collected a 300-credit indemnity written against losing it, netting
      // +550 for handing over a world. That is a claim on your own decision.
      //
      // Derived rather than recorded, for the reason `controlHistory` is: a
      // live cession naming this world, signed by the power the condition is
      // written against, IS the proof it changed hands by agreement — so no
      // per-turn set, no schema change, and it holds whether the handover ran
      // at signature or at ratification.
      const sold = state.treaties.some(
        (t) =>
          t.type === 'cession' &&
          t.parties.includes(condition.by) &&
          (t.terms.territory ?? []).includes(condition.target),
      );
      if (sold) return null;
      return `${name(condition.by)} no longer holds ${state.systems.find((sys) => sys.id === condition.target)?.name ?? condition.target}`;
    }
    case 'asset_lost': {
      // What makes a hostage a hostage: the pact holds while the thing is held.
      // `target` is an asset id rather than a faction — the one condition kind
      // where it is not a power, and the field is named for the common case.
      const held = (state.assets ?? []).find(
        (a) => a.id === condition.target && a.heldBy === condition.by,
      );
      return held
        ? null
        : `${name(condition.by)} no longer holds what this was written against`;
    }
  }
}

/**
 * Move a treaty's one-time price when it takes force.
 *
 * Paired with `cedeTerritory` and called from the same two places, because a
 * cession and its price are two halves of one transaction and pricing only one
 * of them is what made a world cost 240 credits.
 *
 * Bounded by what the payer HOLDS rather than by a ceiling. A transfer cannot
 * invent a credit, so the thing that needs guarding is not its size but its
 * conservation — and a payer who agreed to more than it has pays what it has,
 * with the receipts trimmed to match, exactly as `billConstruction` delivers
 * what was paid for rather than rejecting the order.
 */
/**
 * Pay out declared credits to other powers, but only out of what was paid in.
 *
 * The declared path already refuses to DEBIT another treasury; this is the
 * matching rule for crediting one. A fiction shaped "the bench awards Meridian
 * three hundred" is a transfer, and a transfer needs a payer — so the actor's
 * own debits in the same batch fund it, pro-rata when they do not cover it, and
 * nothing past that is applied.
 *
 * `moveConserved` is not reused because its rule is stricter than this one
 * needs: it drops a credit whose batch nets positive, which is right for an
 * accord where both sides' entries are present, and wrong here where the actor
 * legitimately keeps its own capped narrative windfall alongside a payment.
 */
function settleDeclaredCredits(
  state: WorldState,
  owed: Record<string, number>,
  funded: number,
  notes: string[],
): string[] {
  const out: string[] = [];
  const total = Object.values(owed).reduce((n, v) => n + v, 0);
  if (total <= 0) return out;

  const share = funded >= total ? 1 : funded / total;
  for (const [id, amount] of Object.entries(owed)) {
    const paid = Math.floor(amount * share);
    const who = state.factions.find((f) => f.id === id);
    if (who && paid > 0) who.credits += paid;
    if (paid < amount) {
      const note =
        paid === 0
          ? say`${amount} {money_units} for ${nameFor(state, id)} came from nobody's treasury and did not move. Pay it, and it arrives.`
          : `Trimmed a payment to ${nameFor(state, id)} from ${amount} to ${paid}: only ${funded} was actually paid out this declaration.`;
      out.push(note);
      logEvent(state, 'clamp', note, id);
    }
  }
  void notes;
  return out;
}

function settleTreatyPayment(state: WorldState, treaty: Treaty): string[] {
  return moveConserved(state, treaty.terms.payment, treaty.summary, treaty.parties[0]!);
}

/**
 * Move credits between parties who agreed to it, once.
 *
 * The one rule every money mechanism in this game has converged on: a TRANSFER
 * needs no ceiling, because it cannot invent a credit. What needs guarding is
 * its conservation and the payer's ability to fund it, not its size — which is
 * why `terms.payment` is uncapped where narrative money is capped at a few
 * hundred, and why the same is true of a settlement agreed in a channel.
 *
 * - Nobody paying means the entries create value rather than move it, so the
 *   whole term is dropped, exactly as a non-conserving `incomePerTurn` is.
 *   Flipping a party negative would invert a deal both sides agreed to, and
 *   which party to flip is a coin toss.
 * - A payer who agreed to more than it holds pays what it holds, and the
 *   receipts are trimmed pro-rata to match — the same shape as
 *   `billConstruction` delivering what was paid for rather than rejecting.
 */
function moveConserved(
  state: WorldState,
  movement: Record<string, number>,
  label: string,
  logTo: string,
): string[] {
  const notes: string[] = [];
  const entries = Object.entries(movement).filter(([, n]) => n !== 0);
  if (entries.length === 0) return notes;

  const owed = entries.filter(([, n]) => n < 0);
  const due = entries.filter(([, n]) => n > 0);
  if (owed.length === 0 || due.length === 0) return notes;

  let pot = 0;
  for (const [who, amount] of owed) {
    const payer = state.factions.find((f) => f.id === who);
    if (!payer) continue;
    const paid = Math.min(payer.credits, -amount);
    payer.credits -= paid;
    pot += paid;
    if (paid < -amount) {
      notes.push(
        `${payer.name} owed ${-amount} on ${label} and could pay ${paid}; the rest is not in its treasury.`,
      );
    }
  }

  const claimed = due.reduce((n, [, amount]) => n + amount, 0);
  for (const [who, amount] of due) {
    const receiver = state.factions.find((f) => f.id === who);
    if (!receiver) continue;
    const share = Math.floor((pot * amount) / claimed);
    receiver.credits += share;
    notes.push(`${receiver.name} receives ${amountOf('money', share)} under ${label}.`);
  }

  for (const note of notes) logEvent(state, 'diplomacy', note, logTo);
  return notes;
}

/**
 * Move the things a treaty says change hands, once, when it takes force.
 *
 * The third of the one-time settlers, and it is called from the same two places
 * as the other two for the reason stated there: a sale and its price are two
 * halves of one transaction, and calling one without the other is the defect.
 * Written as loose ops the two halves came apart in a live playtest — the money
 * moved and the ore did not.
 *
 * Every guard here already exists somewhere else and is restated rather than
 * reached for, because a term is applied by the reducer while an op is checked
 * at the door:
 *
 * - **Only what a party holds moves.** A treaty naming somebody else's property
 *   is a claim, not a transfer, exactly as `cedeTerritory` treats a world
 *   neither party controls.
 * - **A fixture never moves on its own.** A mine, an exchange or a theatre
 *   changes hands with its world and by no other route, so a term naming one is
 *   dropped with the true thing said: cede the world.
 * - **What is out on loan is not yours to sell.** The borrower IS `heldBy` —
 *   that is what a loan of a thing means — so every guard keyed on the holder
 *   waves them through, and this one has to say it.
 */
/**
 * Apply one cheat from the menu. Deterministic, so a journaled cheat replays
 * exactly; everything it logs is `kind: 'cheat'` and visible to the player
 * alone. It bypasses prices and the arbiter, not the shape of the world: a ship
 * needs somewhere to be, an officer a world of their own power's to report to,
 * a world one fixture, and a power five officers at most.
 */
/**
 * Name a new person — an officer if `archetype` is given, an operative if not —
 * and record their family so no one else in the campaign is given it.
 *
 * Under `uniqueFamilies` the family name is the component that identifies them;
 * see `drawPerson`. A journal from before it draws the way it always did, a
 * full name retried against the ones in use, and `legacyDraw` is that draw.
 */
function namePerson(
  state: WorldState,
  factionId: string,
  salt: string,
  archetype: CommanderArchetype | null,
  uniqueFamilies: boolean,
  legacyDraw: (attempt: number) => string,
  /** False before journal version 19: the first eight given names. */
  tenGivenNames = true,
): string {
  if (!uniqueFamilies) return unusedName(namesInUse(state), legacyDraw);
  const { name, family } = drawPerson({
    factionId,
    turn: state.turn,
    salt: `${salt}:0`,
    archetype,
    taken: familiesInUse(state),
    tenGivenNames,
  });
  (state.familiesUsed ??= []).push(family);
  return name;
}

function applyCheat(
  state: WorldState,
  cheat: Cheat,
  notes: string[],
  refuse: (code: OpRejection['code'], message: string) => void,
  uniqueFamilies = true,
  /** How many fixtures a world carries under this journal's rules. */
  fixturesPerWorld = MAX_FIXTURES_PER_WORLD,
  tenGivenNames = true,
): void {
  const player = state.playerFactionId;
  const log = (text: string, factionId: string | null) => {
    notes.push(text);
    logEvent(state, 'cheat', `[cheat] ${text}`, factionId, [player]);
  };
  const faction = (id: string) => state.factions.find((f) => f.id === id);
  switch (cheat.kind) {
    case 'credits': {
      const f = faction(cheat.factionId);
      if (!f) return refuse('unknown_faction', `No faction "${cheat.factionId}".`);
      f.credits += cheat.amount;
      return log(say`${f.name} gains ${cheat.amount} {money_units}.`, f.id);
    }
    case 'disposition': {
      const f = faction(cheat.factionId);
      const t = faction(cheat.towardFactionId);
      if (!f || !t) return refuse('unknown_faction', 'Both powers must exist.');
      if (f.id === t.id) return refuse('illegal_value', 'A power has no disposition toward itself.');
      const before = f.disposition[t.id] ?? 0;
      f.disposition[t.id] = Math.max(-100, Math.min(100, before + cheat.delta));
      return log(`${possessive(f.name)} regard for ${t.name}: ${before} → ${f.disposition[t.id]}.`, f.id);
    }
    case 'asset': {
      const sys = getSystem(state, cheat.systemId);
      if (!sys) return refuse('unknown_system', say`No {node_alt} "${cheat.systemId}".`);
      const holder = sys.controllerFactionId;
      if (!holder) return refuse('no_presence', `${sys.name} answers to nobody, so there is nobody to hold it.`);
      const shape = archetypeFor(cheat.archetype);
      if (!shape) return refuse('illegal_value', `No asset kind "${cheat.archetype}".`);
      if (shape.fixture) {
        // What stands, not what is being built: a programme landing on a full
        // world is refused when it lands.
        const full = fixtureSlotRefusal(state, sys, shape.kind, { perWorld: fixturesPerWorld, underway: false });
        if (full) return refuse('illegal_value', full);
      }
      const quantity = shape.divisible && !shape.fixture ? CHEAT_ASSET_QUANTITY : 1;
      const asset = AssetSchema.parse({
        id: mintId(state, 'ast'),
        kind: shape.kind,
        text: `${assetKindWord(shape.kind)} at ${sys.name}`,
        heldBy: holder,
        quantity,
        unit: assetUnit(shape.kind),
        divisible: shape.divisible,
        valuePerUnit: shape.fixture
          ? {}
          : Object.fromEntries(state.factions.filter((f) => f.id !== holder).map((f) => [f.id, CHEAT_ASSET_VALUE])),
        speculative: false,
        valueRange: {},
        uses: shape.uses,
        atSystemId: sys.id,
        portable: !shape.fixture,
        yield: shape.fixture ? fixtureYieldFor(shape) : null,
        acquiredTurn: state.turn,
      });
      (state.assets ??= []).push(asset);
      return log(`${quantity} ${assetUnit(shape.kind)}${quantity === 1 ? '' : 's'} of ${shape.kind} placed at ${sys.name}, held by ${nameFor(state, holder)}.`, holder);
    }
    case 'ships': {
      const f = faction(cheat.factionId);
      if (!f) return refuse('unknown_faction', `No faction "${cheat.factionId}".`);
      const sys = getSystem(state, cheat.systemId);
      if (!sys) return refuse('unknown_system', say`No {node_alt} "${cheat.systemId}".`);
      if (sys.controllerFactionId !== f.id && hullsAt(sys, f.id) === 0) {
        return refuse('no_presence', say`${f.name} neither holds ${sys.name} nor has {units_alt} there.`);
      }
      addShipsAt(sys, f.id, cheat.count, cheat.hull);
      return log(`${cheat.count} ${unitWord(cheat.hull)}${cheat.count === 1 ? '' : 's'} join ${f.name} at ${sys.name}.`, f.id);
    }
    case 'officer': {
      const f = faction(cheat.factionId);
      if (!f) return refuse('unknown_faction', `No faction "${cheat.factionId}".`);
      const sys = getSystem(state, cheat.systemId);
      if (!sys || sys.controllerFactionId !== f.id) {
        return refuse('no_presence', say`An officer reports to a {node} their power holds; ${cheat.systemId} is not one of ${f.name}'s.`);
      }
      if (activeCommanders(state.commanders, f.id).length >= MAX_ACTIVE_COMMANDERS) {
        return refuse('illegal_value', `${f.name} already has ${MAX_ACTIVE_COMMANDERS} officers in post.`);
      }
      const salt = `cheat:${f.id}:${state.turn}:${(state.commanders ?? []).length}`;
      const officer: Commander = {
        id: `cmd-${f.id}-${state.turn}-${(state.commanders ?? []).length}`,
        factionId: f.id,
        name: namePerson(state, f.id, salt, cheat.archetype, uniqueFamilies, (n) =>
          commanderName(f.id, state.turn, `${salt}:${n}`, cheat.archetype, tenGivenNames),
          tenGivenNames,
        ),
        archetype: cheat.archetype,
        appointedTurn: state.turn,
        battles: 0,
        status: 'active',
        atSystemId: sys.id,
      };
      (state.commanders ??= []).push(officer);
      return log(`${officer.name} is appointed for ${f.name} at ${sys.name}.`, f.id);
    }
  }
}

/**
 * Move one power's regard for another, clamped. One-directional, unlike
 * `adjustCommitmentGoodwill`: the power whose officer was questioned resents
 * the questioner, and the questioner has no view about it.
 */
/** Unclaimed raiding: the raider's raids, when every one under way is dark. */
function darkRaidOf(state: WorldState, raider: string): PendingOrder | undefined {
  const raids = state.pendingOrders
    .filter((o) => o.type === 'commerce_raiding' && o.factionId === raider && o.progress > 0)
    .sort((a, b) => a.id.localeCompare(b.id));
  return raids.length > 0 && raids.every((o) => o.dark) ? raids[0] : undefined;
}

/** What a victim needs on its own d20 to trace a dark raid, before guile. */
export const DARK_DC = 16;
/** What each listening post of the victim's within range, and a watcher on the raider's ground, adds. */
export const DARK_LISTENER_BONUS = 4;
export const DARK_WATCHER_BONUS = 4;

/**
 * Whether a power the dark raid robbed traces it this turn: its own seeded d20
 * plus its guile against the raider's, helped by each world it keeps listeners
 * on within `EMISSION_RANGE` of the raided world — they hear the raid, not whose
 * it is; a post is a post however many hulls stand there —
 * and by a watcher at work on the raider's own ground.
 */
function unmaskRoll(state: WorldState, order: PendingOrder, victim: string): boolean {
  const listeners = state.systems.filter(
    (s) =>
      (s.ships?.[victim]?.listener ?? 0) > 0 && (jumpsBetween(state.systems, s.id, order.targetId) ?? Infinity) <= EMISSION_RANGE,
  ).length;
  const watcher = (state.agents ?? []).some(
    (a) =>
      a.ownerFactionId === victim &&
      !a.exposed &&
      atWork(a, state.turn) &&
      a.effect.kind === 'intel' &&
      state.systems.find((s) => s.id === a.systemId)?.controllerFactionId === order.factionId,
  );
  const roll =
    rollD20(state.turn, `unmask:${order.id}:${victim}`) +
    statModifier(effectiveStats(state, victim).guile) +
    listeners * DARK_LISTENER_BONUS +
    (watcher ? DARK_WATCHER_BONUS : 0) +
    // Knowing the raider's habits helps the roll, and names nobody until it lands.
    (intelOn(state, victim, order.factionId) >= INTEL_DIG ? INTEL_TRACE_BONUS : 0);
  return roll >= DARK_DC + statModifier(effectiveStats(state, order.factionId).guile);
}

/**
 * A dark raid traced. The victim knows now, and resents it for double what the
 * raid owed it; the raid runs open from here and is charged like any other; and
 * the victim holds proof — a `dark_raid` secret — to publish, which costs the
 * raider double the owed reputation and heat with everyone, or to spend on a
 * hook. Only the two of them learn of it.
 */
function unmaskRaid(state: WorldState, order: PendingOrder, victim: string, notes: string[]): void {
  const owed = order.dark!;
  const raider = order.factionId;
  moveRegard(state, victim, raider, -2 * INTERDICTION_DISPOSITION_COST * owed.turns);
  const secret = darkRaidSecret(state, order.id, raider, owed);
  const where = state.systems.find((s) => s.id === order.targetId)?.name ?? order.targetId;
  state.assets.push(
    AssetSchema.parse({
      id: mintId(state, 'ast'),
      kind: DOSSIER_KIND,
      text: `Proof that the raiders at ${where} are ${nameFor(state, raider)}'s`.slice(0, 240),
      heldBy: victim,
      quantity: 1,
      unit: 'file',
      divisible: false,
      valuePerUnit: { [raider]: 150, [victim]: 60 },
      atSystemId: null,
      acquiredTurn: state.turn,
      secret,
    }),
  );
  delete order.dark;
  const note = `${nameFor(state, victim)} traces the raiders at ${where} to ${nameFor(state, raider)}, and holds the proof.`;
  notes.push(note);
  logEvent(state, 'diplomacy', note, victim, [victim, raider]);
}

/**
 * An operative is taken by the power whose world they were working.
 *
 * **Taken, not merely burned.** An exposed operative used to be a flag and
 * nothing else: the line closed, the person evaporated, and the power that
 * caught them held nothing to show for it. They are a person the world has a
 * record of, exactly as a captured officer is, so they become the same kind of
 * thing — an asset that can be ransomed, traded, ceded or questioned, with no
 * second mechanism for any of it. Worth most to the power that ran them, and
 * something to everybody, for the reason an officer is: what they know is
 * leverage over more than one table.
 *
 * One function for both ways it happens — a botched operation on the tick, and
 * a crackdown the Rim sends a notorious power — so the two cannot drift.
 */
function takeOperative(
  state: WorldState,
  agent: Agent,
  target: WorldState['factions'][number],
  host: StarSystem,
  outrage: number,
): void {
  const owner = state.factions.find((f) => f.id === agent.ownerFactionId);
  agent.exposed = true;
  // A caught face is caught for good. Recorded on the agent rather than on the
  // asset, because it has to survive the round trip: they are ransomed home as
  // an asset and redeployed as an agent, and the mark is the whole reason that
  // second act is a decision.
  agent.timesCaught += 1;
  agent.caughtTurn = state.turn;
  heatUp(state, agent.ownerFactionId, HEAT_CAUGHT);
  // A cover that is blown is blown: whatever they had laid goes with them.
  delete agent.groundwork;
  // How the method plays when it is caught (`MethodProfile.ifCaught`): a
  // deniable one costs no standing, one traced costs what exposure always has,
  // and one that backfires turns what it was building against its author —
  // double with the target, and a public cost with everyone else.
  const caught = agent.method?.profile.ifCaught ?? 0;
  if (caught >= 1) outrage = 0;
  else if (caught <= -1) {
    outrage *= 2;
    for (const f of state.factions) {
      if (f.id === agent.ownerFactionId || f.id === target.id) continue;
      moveRegard(state, f.id, agent.ownerFactionId, -BACKFIRE_REPUTATION);
    }
  }

  const prize: Asset = {
    id: mintId(state, 'ast'),
    kind: 'operative',
    text: `${agent.name || 'An operative'}, ${owner?.name ?? agent.ownerFactionId}'s ${agent.mission ?? 'covert'} agent, taken on ${host.name}`,
    heldBy: target.id,
    quantity: 1,
    unit: 'person',
    commanderId: null,
    agentId: agent.id,
    divisible: false,
    valuePerUnit: Object.fromEntries(
      state.factions.map((f) => [f.id, f.id === agent.ownerFactionId ? OPERATIVE_RANSOM : OFFICER_LEVERAGE]),
    ),
    speculative: false,
    valueRange: {},
    uses: null,
    // Held where they were caught, so a world changing hands takes them with
    // it — the rule every other asset with a location follows.
    atSystemId: host.id,
    portable: true,
    yield: null,
    acquiredTurn: state.turn,
  };
  (state.assets ??= []).push(prize);
  logEvent(
    state,
    'system',
    `${target.name} exposes ${possessive(owner?.name ?? agent.ownerFactionId)} ${agent.mission ?? 'covert'} operative on ${host.name}.`,
    target.id,
  );
  if (owner) {
    target.disposition[owner.id] = Math.max(-100, (target.disposition[owner.id] ?? 0) - outrage);
    // **Discord caught is a scandal with two injured parties.** The forged
    // letters were about somebody, and exposure hands that power the evidence —
    // so the third power resents the forger too.
    if (agent.effect?.kind === 'discord' && outrage > 0) {
      moveRegard(state, agent.effect.towardFactionId, owner.id, -outrage);
      const scandal = `${target.name} exposes ${possessive(owner.name)} hand in forging its quarrel with ${nameFor(state, agent.effect.towardFactionId)}.`;
      logEvent(state, 'diplomacy', scandal, target.id);
    }
  }
}

/**
 * Pay `claimant` up to `amount` out of the open bounties on `target`, oldest
 * first, and never out of one the claimant posted itself — collecting your own
 * bounty would be a withdrawal by another name. Escrow to treasury, so nothing
 * is minted. Returns what was paid.
 */
function claimBounty(state: WorldState, target: string, claimant: string, amount: number): number {
  if (amount <= 0 || claimant === target) return 0;
  const to = state.factions.find((f) => f.id === claimant);
  if (!to) return 0;
  let paid = 0;
  for (const bounty of openBountiesOn(state.bounties, target)) {
    if (bounty.postedBy === claimant) continue;
    const take = Math.min(bounty.pool, amount - paid);
    if (take <= 0) break;
    bounty.pool -= take;
    bounty.paidOut += take;
    if (bounty.pool === 0) bounty.status = 'claimed';
    paid += take;
  }
  to.credits += paid;
  return paid;
}

function moveRegard(state: WorldState, who: string, toward: string, delta: number): void {
  if (who === toward) return;
  const faction = state.factions.find((f) => f.id === who);
  if (!faction || !state.factions.some((f) => f.id === toward)) return;
  faction.disposition[toward] = Math.max(-100, Math.min(100, (faction.disposition[toward] ?? 0) + delta));
}

/**
 * Whose a held person is — `heldBy` is who HAS them. `null` for everything
 * that is not a person, which is every asset but a captured officer or
 * operative.
 */
function personsPower(state: WorldState, asset: Asset): string | null {
  if (asset.commanderId !== null) {
    return (state.commanders ?? []).find((c) => c.id === asset.commanderId)?.factionId ?? null;
  }
  if (asset.agentId !== null) {
    return (state.agents ?? []).find((a) => a.id === asset.agentId)?.ownerFactionId ?? null;
  }
  if (asset.notableId) {
    const notable = notableById(state, asset.notableId);
    return notable ? notablesPower(notable) : null;
  }
  return null;
}

/**
 * Question a person held, and file what they gave up — the one fate
 * `consume_asset` used to carry, now `decide_fate`'s `interrogate`. Returns why
 * it was refused, or null.
 */
function interrogatePerson(
  state: WorldState,
  asset: Asset,
  notes: string[],
  peopleStanding: boolean,
): string | null {
if (asset.commanderId !== null || asset.agentId !== null || asset.notableId) {
  const them = (state.commanders ?? []).find((c) => c.id === asset.commanderId);
  const theirSpy = (state.agents ?? []).find((a) => a.id === asset.agentId);
  const theirNotable = notableById(state, asset.notableId);
  const theirs =
    them?.factionId ?? theirSpy?.ownerFactionId ?? (theirNotable ? notablesPower(theirNotable) ?? undefined : undefined);
  // **Not your own people.** Ransom one home and this would have you
  // question them and file what they gave up — a power selling itself
  // intelligence about its own network, worth credits to the power that
  // already had it. Reachable the moment a round trip existed, and
  // incoherent rather than merely unbalanced.
  if (theirs === asset.heldBy) {
    return `${them?.name ?? theirSpy?.name ?? theirNotable?.name ?? 'That person'} is one of yours. There is nothing to be learned by questioning them.`;
  }
  const spy = theirSpy;
  const who = them?.name || spy?.name || theirNotable?.name || 'the prisoner';
  state.assets = state.assets.filter((a) => a.id !== asset.id);
  // Spent either way: an officer is dead to their power and an
  // operative's line was already closed the day they were caught.
  if (them) them.status = 'lost';
  if (spy) spy.exposed = true;
  // A notable questioned is gone from every seat and every marriage —
  // and a ward questioned is a marriage betrayed by the court that held
  // them, priced as the pact it breaks.
  if (theirNotable) {
    const betrayed = marriageOf(state, theirNotable.id);
    if (betrayed) notes.push(breakMarriage(state, betrayed, asset.heldBy, 'match_betrayed'));
    removeNotable(state, theirNotable);
  }
  const file: Asset = {
    id: mintId(state, 'ast'),
    kind: 'dossier',
    text: `What ${who} gave up under questioning`,
    heldBy: asset.heldBy,
    quantity: 1,
    unit: 'file',
    commanderId: null,
    agentId: null,
    divisible: false,
    valuePerUnit: { [asset.heldBy]: Math.round(INTERROGATION_SHARE * (asset.valuePerUnit[asset.heldBy] ?? OFFICER_LEVERAGE)) },
    speculative: false,
    valueRange: {},
    uses: null,
    // Paper, so it stands on no world — a record of a conversation is
    // not a thing to be seized with a planet.
    atSystemId: null,
    portable: true,
    yield: null,
    acquiredTurn: state.turn,
  };
  (state.assets ??= []).push(file);
  const note = `${nameFor(state, asset.heldBy)} questions ${who} and files what they gave up.`;
  notes.push(note);
  logEvent(state, 'narrative', note, asset.heldBy);
  if (theirs) {
    logEvent(state, 'narrative', note, theirs);
    // Their power hears of it and does not forgive it. Disposition has
    // no decay, so this is a grievance rather than a mood — the price of
    // choosing the file over the ransom.
    if (peopleStanding) moveRegard(state, theirs, asset.heldBy, -INTERROGATION_RESENTMENT);
  }
  return null;
}
  return null;
}

/**
 * The roster person a piece of text names, by a family name the campaign has
 * used, or null. Families are unique per campaign (`familiesUsed`), so a match
 * is that person; the name returned is their record's when it still exists.
 */
function personOnRoster(state: WorldState, text: string): string | null {
  const words = ` ${text.replace(/[^\p{L}\s'-]/gu, ' ').replace(/'s\b/g, '')} `;
  const people: { name: string }[] = [
    ...(state.commanders ?? []),
    ...(state.agents ?? []),
    ...(state.listedAgents ?? []),
    ...(state.notables ?? []),
  ];
  for (const family of familiesInUse(state)) {
    if (!family || !words.includes(` ${family} `)) continue;
    const who = people.find((p) => ` ${p.name} `.includes(` ${family} `));
    return who?.name ?? `Someone of the ${family} family`;
  }
  return null;
}

/** A power named by id, or by any word of its name; the input itself when nothing matches. */
function factionIdFor(state: WorldState, named: string): string {
  if (state.factions.some((f) => f.id === named)) return named;
  const n = named.toLowerCase().replace(/^the\s+/, '').trim();
  const hit = state.factions.find(
    (f) => f.name.toLowerCase() === n || f.name.toLowerCase().split(/\s+/).includes(n) || f.id === n,
  );
  return hit?.id ?? named;
}

/** Why a rider cannot ride on this order, or null. Checked before any price. */
function riderRefusal(
  state: WorldState,
  rider: { mission: RiderMission; target?: string; towardFactionId?: string },
  primary: AgentMission,
  ownerId: string,
  host: StarSystem,
): string | null {
  if (rider.mission === primary) return `A ${primary} cannot ride on a ${primary}; that is the same order twice.`;
  const holder = host.controllerFactionId;
  if (rider.mission === 'discord') {
    const toward = rider.towardFactionId;
    if (!toward || !state.factions.some((f) => f.id === toward)) return 'A discord rider names the power the host is turned against (towardFactionId).';
    if (!holder) return `${host.name} answers to nobody, so there is nobody there to turn against ${nameFor(state, toward)}.`;
    if (toward === ownerId || holder === ownerId) return 'Discord is for a quarrel between two other powers. Your own standing is not it.';
    if (toward === holder) return `${nameFor(state, holder)} cannot be turned against itself.`;
  }
  if (rider.mission === 'incitement' && (!holder || holder === ownerId || !regardRecorded(state))) {
    return `${host.name} is not held by another power with a view of it to stir.`;
  }
  if ((rider.mission === 'sabotage' || rider.mission === 'larceny') && (!holder || holder === ownerId)) {
    return `${host.name} is not held by another power, so there is nobody there to ${rider.mission === 'sabotage' ? 'wreck' : 'rob'}.`;
  }
  return null;
}

/**
 * What became of a rider this turn: landed, refunded, or still riding (null).
 * Lands only when the primary's outcome did — a knife that missed frames
 * nobody — and is refunded when the primary ends without it.
 */
function settleRider(state: WorldState, before: Agent, live: Agent | undefined, cameOff: boolean): string | null {
  const rider = before.rider!;
  const owner = state.factions.find((f) => f.id === before.ownerFactionId);
  const host = state.systems.find((x) => x.id === before.systemId);
  const refund = (why: string): string => {
    if (owner) owner.credits += rider.paid;
    return say`${why} The ${rider.mission} riding on it never came to it; ${rider.paid} {money_units} back.`;
  };
  if (!cameOff) {
    const ended = !live || live.exposed || live.mission === null || live.mission !== before.mission;
    return ended ? refund('The order ended.') : null;
  }
  // Did the primary's outcome land, and not merely the operation?
  let landed = true;
  if (before.mission === 'assassination' && before.targetCommanderId) {
    landed = (state.commanders ?? []).find((c) => c.id === before.targetCommanderId)?.status === 'lost';
  } else if (before.mission === 'assassination' && before.targetNotableId) {
    landed = !notableById(state, before.targetNotableId);
  } else if (before.mission === 'kidnapping') {
    landed = (state.assets ?? []).some(
      (a) =>
        a.heldBy === before.ownerFactionId &&
        ((before.targetNotableId && a.notableId === before.targetNotableId) ||
          (before.targetCommanderId && a.commanderId === before.targetCommanderId)),
    );
  }
  if (!landed || !host || !owner) return refund('The work came off but its mark did not.');
  const holder = host.controllerFactionId;
  let done = '';
  if (rider.mission === 'discord' && holder && rider.towardFactionId) {
    moveRegard(state, holder, rider.towardFactionId, -RIDER_DISCORD);
    done = `and ${nameFor(state, holder)} is turned against ${nameFor(state, rider.towardFactionId)} for it`;
  } else if (rider.mission === 'incitement' && holder && regardRecorded(state)) {
    host.regard = { ...host.regard, [holder]: Math.max(-100, regardFor(host, holder) - RIDER_INCITE) };
    done = `and ${host.name} is stirred against ${nameFor(state, holder)}`;
  } else if (rider.mission === 'sabotage' && holder) {
    const standing = statFixturesAt(state, host.id)
      .filter((a) => a.heldBy === holder && (a.damage ?? 0) < fixtureIntegrity(a))
      .sort((a, b) => a.id.localeCompare(b.id));
    if (standing[0]) {
      standing[0].damage = (standing[0].damage ?? 0) + 1;
      done = `and ${possessive(nameFor(state, holder))} ${assetKindWord(standing[0].kind)} there is damaged`;
    } else {
      const was = hullsAt(host, holder);
      setShipsAt(host, holder, Math.max(0, was - RIDER_SABOTAGE_HULLS));
      done = say`and ${was - hullsAt(host, holder)} of ${possessive(nameFor(state, holder))} {units} there are put out of action`;
    }
  } else if (rider.mission === 'larceny' && holder) {
    done = `and ${steal(state, live ?? before, { kind: 'steal', assetId: rider.target ?? null, copy: false }, host, holder)}`;
  } else {
    return refund('There was nothing there for it.');
  }
  const line = `The ${rider.mission} riding on it lands ${done}`.trim();
  logEvent(state, 'intel', `${line}.`, before.ownerFactionId, [before.ownerFactionId]);
  return `${line}.`;
}

/** Is there a path from one world to another that never leaves `holder`'s worlds? */
function heldPathBetween(state: WorldState, holder: string, fromId: string, toId: string): boolean {
  const held = (id: string) => state.systems.find((x) => x.id === id)?.controllerFactionId === holder;
  if (!held(fromId) || !held(toId)) return false;
  const seen = new Set([fromId]);
  const queue = [fromId];
  while (queue.length > 0) {
    const at = queue.shift()!;
    if (at === toId) return true;
    for (const next of neighboursOf(state, at)) {
      if (!seen.has(next) && held(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

/**
 * What handing a person over does to standing. Read BEFORE `heldBy` moves,
 * since the question is about the power giving them up.
 *
 * Called from both routes a person can change hands by — `transfer_asset` and
 * a treaty's `terms.assets` — because a ransom is most naturally written as a
 * treaty, and a rule on one route alone would make the other the free way to
 * sell somebody. Not from conquest: a prisoner on a world that is stormed is
 * TAKEN, and the fighting already priced it.
 */
function regardForHandover(state: WorldState, asset: Asset, from: string, to: string): void {
  const whose = personsPower(state, asset);
  if (whose === null || whose === from) return;
  if (to === whose) {
    // Home. Worth more than the taking cost: a repatriation is a choice.
    moveRegard(state, whose, from, REPATRIATION_GOODWILL);
    return;
  }
  // Sold on, over their head. Their power resents the seller, and every
  // onlooker marks down a power that deals in people at all — visible to
  // everybody, the same shape as `PACT_BREAKING_REPUTATION_COST`.
  recordAct('person_trafficked', from, [whose, to]);
  moveRegard(state, whose, from, -TRAFFICKING_RESENTMENT);
  for (const f of state.factions) {
    if (f.id === from || f.id === whose || f.id === to) continue;
    moveRegard(state, f.id, from, -TRAFFICKING_REPUTATION_COST);
  }
}

/**
 * The live marriage a held notable is the ward of, if they are one. A ward is
 * surety for the match: the court holds them because the marriage stands, so
 * while it stands they are not the court's to sell, lend or give back by a side
 * door. (Questioning one is allowed: it is the court betraying the match, and
 * `consume_asset` breaks it as such.) Ending the marriage is what decides their fate
 * (`fateWhenBrokenBy`); a transfer that walked around it left the match live
 * with its hostage in a third power's hands, or — sold back to the giver and
 * broken in the same batch — out of the game altogether (playtest 2026-10-15,
 * A1 and A2). Journal version 22 (`LegacyRules.wardsStay`).
 */
function wardBond(state: WorldState, asset: Asset): Treaty | undefined {
  if (!asset.notableId) return undefined;
  const bond = marriageOf(state, asset.notableId);
  return bond && bond.terms.ward === asset.notableId ? bond : undefined;
}

function wardRefusal(state: WorldState, asset: Asset, doing: string): string | null {
  const bond = wardBond(state, asset);
  if (!bond) return null;
  const ward = notableById(state, asset.notableId)?.name ?? asset.text;
  return `${ward} is the ward of a live marriage (${bond.id}), held as surety for it, and cannot be ${doing} while it stands. End the marriage, and what becomes of them is decided by who ended it.`;
}

function settleAssetTerms(state: WorldState, treaty: Treaty, peopleStanding = true, wardsStay = true): string[] {
  const notes: string[] = [];
  for (const term of treaty.terms.assets ?? []) {
    const asset = (state.assets ?? []).find((a) => a.id === term.assetId);
    if (!asset) continue;
    const holder = asset.heldBy;
    if (!treaty.parties.includes(holder)) continue;
    const receiver = treaty.parties.find((party: string) => party !== holder);
    if (!receiver || receiver !== term.toFactionId) continue;

    if (!asset.portable) {
      notes.push(
        say`${asset.kind} cannot be handed over on its own — it stands on the {node} and changes hands with it. Cede the {node}.`,
      );
      continue;
    }
    if (assetOnLoan(state.loans ?? [], asset.id)) {
      notes.push(`${asset.kind} is out on loan and is not ${holder}'s to part with.`);
      continue;
    }
    const ward = wardsStay ? wardRefusal(state, asset, 'handed over') : null;
    if (ward) {
      notes.push(ward);
      continue;
    }

    if (peopleStanding) regardForHandover(state, asset, holder, receiver);
    asset.heldBy = receiver;
    notes.push(`${countOf(asset.quantity, asset.unit)} of ${asset.kind} passes to ${receiver} under ${treaty.summary}.`);
  }
  for (const note of notes) logEvent(state, 'diplomacy', note, treaty.parties[0]!);
  return notes;
}

/**
 * The prose of a record, made to agree with the terms it sits beside.
 *
 * A trim reported only in `notes` dies with the turn, while the sentence it
 * contradicts is replayed into a persona for as long as the arrangement is
 * live — which is how `loan-3-0` came to read "Ten Combine hulls" over a stack
 * of four. Same defect `closeChannel` fixes by appending a `record` line to a
 * transcript, and the same answer.
 *
 * The correction wins the space. `text` is capped by its schema, so a long
 * enough description would push the amendment past the limit and fail the
 * parse on replay — measured, by exactly that. Trimming the DESCRIPTION is
 * right rather than merely convenient: the half being cut is the half that was
 * wrong.
 */
function amendRecord(text: string, corrections: string[], max = 240): string {
  if (corrections.length === 0) return text;
  const note = ` [Corrected at signature: ${corrections.join('; ')}.]`;
  if (note.length >= max) return note.trim().slice(0, max);
  const room = max - note.length;
  const kept = text.length <= room ? text : `${text.slice(0, Math.max(1, room - 1))}…`;
  return `${kept}${note}`;
}

/**
 * Whatever was sitting on a world changes hands with it. This is what makes an
 * asset losable, and it is the difference between a hostage and a note saying
 * somebody has a hostage: hold the world, hold the prisoners — and the fixture
 * built on it, which changes hands with its world and by no other route. An
 * asset with no location — a title, a charter — travels with its holder and is
 * untouched.
 *
 * One helper for every way a world gains a holder — `transfer_control`, a
 * storming in `resolveBattle`, a cession, a world joining a power — because for
 * most of the game's life only the first of those moved anything, so a world
 * stormed or ceded left its fixtures, cargo and prisoners with the power that
 * lost it. A world that passes to nobody (`secede`) moves nothing: there is
 * nobody to hold it, and what stands there stays with its holder, who collects
 * from it only while still standing over the world.
 */
function assetsGoWithWorld(state: WorldState, system: StarSystem, to: string | null): string[] {
  const notes: string[] = [];
  if (to === null) return notes;
  for (const asset of state.assets ?? []) {
    if (asset.atSystemId !== system.id) continue;
    if (asset.heldBy === to) continue;
    const wasHeldBy = asset.heldBy;
    asset.heldBy = to;
    const taken = `${nameFor(state, to)} takes ${countOf(asset.quantity, asset.unit)} with ${system.name}: ${asset.text}`;
    notes.push(taken);
    logEvent(state, 'system', taken, to, [wasHeldBy, to]);
  }
  return notes;
}

/**
 * A held world answers to nobody: the rising becomes its militia, the holder's
 * ships and officers there withdraw to its nearest holding as a ceder's do,
 * and — where worlds keep a regard — it thinks the worse of the power it threw
 * off. One way a world rises, whatever started it: the steady desertion of a
 * world neither content nor held down, or the Rim's unrest. Public.
 */
function secede(state: WorldState, system: StarSystem, why: string): string {
  const holder = system.controllerFactionId;
  if (holder === null) return `${system.name} already answers to nobody.`;
  system.controllerFactionId = null;
  // Its notables stay, and now speak for the world alone.
  const seats = onWorldChangesHands(state, system, holder, 'secession', () => mintId(state, 'ast'));
  system.garrison = Math.min(system.garrisonMax, Math.max(1, Math.ceil(system.garrisonMax / 2)));
  let where = '';
  const refuge = fleetBases(state, holder).find((x) => x.id !== system.id && x.controllerFactionId === holder);
  if (refuge) {
    const leaving = stackAt(system, holder);
    if (hullsIn(leaving) > 0) {
      setShipsAt(system, holder, 0);
      addStackAt(refuge, holder, leaving);
      where = say` ${possessive(nameFor(state, holder))} {units_alt} there withdraw to ${refuge.name}.`;
    }
    for (const officer of state.commanders ?? []) {
      if (officer.factionId === holder && officer.status === 'active' && officer.atSystemId === system.id) {
        officer.atSystemId = refuge.id;
      }
    }
  }
  if (regardRecorded(state)) {
    system.regard = {
      ...system.regard,
      [holder]: Math.max(-100, regardFor(system, holder) - SECESSION_REGARD),
    };
  }
  const note = `${why}, and ${system.name} answers to nobody.${where}${seats ? ` ${seats}` : ''}`;
  logEvent(state, 'system', note, holder);
  return note;
}

function cedeTerritory(state: WorldState, treaty: Treaty, withAssets = true): string[] {
  const notes: string[] = [];
  if (treaty.terms.territory.length === 0) return notes;

  // Two parties, so the receiver is whichever one is not the holder.
  for (const systemId of treaty.terms.territory) {
    const system = state.systems.find((sys) => sys.id === systemId);
    if (!system) continue;
    const ceder = system.controllerFactionId;
    // You can only cede what you hold. A treaty naming a world neither party
    // controls is a claim, not a transfer, and quietly does nothing.
    if (!ceder || !treaty.parties.includes(ceder)) continue;
    const receiver = treaty.parties.find((party: string) => party !== ceder);
    if (!receiver) continue;

    system.controllerFactionId = receiver;
    recordAct('territory_ceded', ceder, [receiver]);
    // A ceded world's notable stays, now a foreign notable to the receiver
    // until it is reseated; an independent world has nobody to cede it.
    const seatNote = onWorldChangesHands(state, system, ceder, 'cession', () => mintId(state, 'ast'));
    if (seatNote) notes.push(seatNote);
    // "A ceded world carries it too": the fixture, the cargo and the prisoners
    // on it go with the signature, as they go with a conquest.
    if (withAssets) notes.push(...assetsGoWithWorld(state, system, receiver));

    const leaving = hullsAt(system, ceder);
    if (leaving > 0) {
      const refuge = fleetBases(state, ceder).find(
        (x) => x.id !== system.id && x.controllerFactionId === ceder,
      );
      if (refuge) {
        // The STACK withdraws, not a hull count. `addShipsAt(refuge, ceder, n)`
        // lands `n` hulls of one default class, so a mixed squadron marched out
        // of a ceded world and arrived as battleships — sixteen hulls of 43
        // tons became sixteen of 64, and `billConstruction` duly charged the
        // ceder 315 credits for shipping it never built. Invisible for as long
        // as every fleet in the seed was a pure battle line.
        const withdrawing = stackAt(system, ceder);
        setShipsAt(system, ceder, 0);
        addStackAt(refuge, ceder, withdrawing);
        notes.push(
          say`${ceder} cedes ${system.name} to ${receiver}; ${leaving} {units_alt} withdraw to ${refuge.name}.`,
        );
      } else {
        notes.push(
          say`${ceder} cedes ${system.name} to ${receiver}, but has nowhere to send its ${leaving} {units_alt}; they remain in {presence} over a {node} they no longer hold.`,
        );
      }
    } else {
      notes.push(`${ceder} cedes ${system.name} to ${receiver}.`);
    }

    logEvent(state, 'diplomacy', notes[notes.length - 1]!, receiver);
  }
  return notes;
}

/** See `applyOps`'s `legacy` parameter. */
export interface LegacyRules {
  /**
   * Cut an unaffordable order's surplus out of the hulls the batch ADDED,
   * rather than out of the faction's richest world in loss order.
   *
   * The old trim could not tell a hull laid down this batch from one in service
   * since turn 0, so an overbuy ate the standing navy. Those campaigns really
   * did lose those hulls. Journal version 4.
   */
  unbuildFromGain?: boolean;
  /**
   * Pay `TREATY_GOODWILL` when a treaty comes into force, and charge
   * `COMMITMENT_BREAKING_COST` when a party walks away from a commitment.
   *
   * One flag for both because they are one change: nothing in the treaty path
   * moved standing upward, and nothing made ending a two-party commitment cost
   * more than it paid. Ten of the saved campaigns were negotiated under the old
   * arithmetic and their dispositions are what the powers in them actually
   * believed. Journal version 5.
   */
  arrangementStanding?: boolean;
  /**
   * Cap what a faction's yards can lay down in one batch, off `industry`.
   *
   * `industry` had no say in construction before this, so a recorded campaign
   * built at whatever rate its credits allowed — and replaying it under the cap
   * would quietly hand back fleets those powers really did put in the water.
   * Journal version 6.
   */
  yardCapacity?: boolean;
  /**
   * Take a hostage on a storming or a successful subversion.
   *
   * A recorded campaign fought those battles and ran those operatives without
   * anybody being seized, so replaying it under this would mint assets that
   * never existed — and an asset is tradeable, so it would not stay cosmetic.
   * Journal version 6, alongside `yardCapacity`: two rules, introduced
   * together, each with its own flag for the reason the others have theirs.
   */
  hostages?: boolean;
  /**
   * Move standing when a captured PERSON is handed home, sold on, or
   * questioned — `REPATRIATION_GOODWILL`, `TRAFFICKING_RESENTMENT`,
   * `TRAFFICKING_REPUTATION_COST`, `INTERROGATION_RESENTMENT`. A recorded
   * campaign did all three at no cost in standing. Journal version 7.
   */
  peopleStanding?: boolean;
  /**
   * `adjust_disposition` must involve the actor, and one narrated act moves an
   * opinion at most `MAX_NARRATIVE_DISPOSITION`. Journal version 7.
   *
   * Both halves move recorded campaigns. The cap trims legitimate large swings
   * in four of them; the actor guard moves two — `creative_0907`, the
   * adversarial run that found the hole, and `classes_playtest`, an ordinary
   * campaign where Meridian's exposure of a Combine agent wrote down the
   * Vigil's regard for the Combine and a treaty later followed from it. The
   * original build of this rule argued the exploit need not be reproduced;
   * the second campaign is history rather than exploit, and replay's job is to
   * reproduce what happened.
   */
  narratedDisposition?: boolean;
  /**
   * Officers are drawn from four schools with `SCHOOL_WEIGHTS`, and the seed
   * DEALS each power its opening school. A recorded campaign drew uniformly
   * from three, and every officer it appointed — name included, since a title
   * is the school — has to come out the same. Journal version 7.
   */
  fourSchools?: boolean;
  /**
   * Six rules from one 8-turn Iron Vigil playtest, each its own flag, all
   * journal version 7. Measured: together they move 21 of the 48 saves.
   *
   * - `privateEngineNotes` — a clamp or rejection is visible only to the power
   *   whose batch it concerns; they were public, and the log feeds every NPC
   *   prompt.
   * - `officerByName` — `issue_order.commanderId` resolves a name through
   *   `resolveCommander`, not only an id.
   * - `interruptNeedsReach` — interrupting a RIVAL's order needs ships at its
   *   origin or target.
   */
  privateEngineNotes?: boolean;
  /**
   * A positive `adjust_credits` to the ACTOR's own treasury needs a payer, like
   * one to anybody else's. Fifteen of the 48 saves credited themselves by
   * narration and replay as they ran. Journal version 7.
   */
  selfCreditNeedsPayer?: boolean;
  /**
   * Every asset placed on a world needs its holder to stand there, not only a
   * fixture or a producer — a crate of prisoners is as much a claim on ground as
   * a mine. Journal version 7.
   */
  spoilsNeedPresence?: boolean;
  officerByName?: boolean;
  interruptNeedsReach?: boolean;
  /**
   * An officer is a unit of the fleet (item 122): an order carries any number
   * of them by name, and they board whenever the whole port sails. Before it,
   * one officer an order, named or not at all. Journal version 8.
   */
  officerUnits?: boolean;
  /**
   * Every person's family name unique for the campaign and never reused,
   * walked rather than redrawn. Before it, a full name redrawn up to 24 times
   * and then repeated. Journal version 8.
   */
  uniqueFamilies?: boolean;
  /**
   * Ten given names a power, which the d20 divides evenly. Before it, eight,
   * and the first four came up half as often again as the rest. Journal
   * version 19.
   */
  tenGivenNames?: boolean;
  /**
   * The standing a treaty pays each party scales with the OTHER party's
   * influence (item 123); before it, a flat `TREATY_GOODWILL` both ways.
   * Journal version 9.
   *
   * The rally that came in with it is NOT pinned: it lives in `effectiveStats`,
   * which takes no legacy rules, and journals written before it were accepted
   * as drifting rather than threading a flag through every caller.
   */
  influentialGoodwill?: boolean;
  /**
   * The Rim moves on its own (item 124): the pulse in `tickTurn`, and the
   * `lastClash` record it reads. False for a journal from before random events
   * existed, whose ticks really did pass without one.
   */
  randomEvents?: boolean;
  /**
   * A `commission_ships` programme is filed under the category its hull
   * wants (item 121, `commissionCategory`): a battleship as capital ship
   * construction, anything lighter out of it. Before it, the model's category
   * stood, and two escorts filed as capital construction took five turns.
   * Journal version 11.
   */
  hullFilesTheOrder?: boolean;
  /**
   * An overbuy's trim cuts a class only as far as the faction actually gained
   * hulls of it, so a hull MOVED in the same batch is not mistaken for one
   * built and scrapped. Before it, a battleship repositioned beside an
   * unaffordable order could be the one cut. Journal version 11.
   */
  movesNotBuilt?: boolean;
  /**
   * A world carries `MAX_FIXTURES_PER_WORLD` stat fixtures, no two of one kind.
   * Before it, one. Journal version 11.
   */
  twoFixtures?: boolean;
  /**
   * Recruiting an operative and sending it on a mission are two acts
   * (`recruit_agent`, then `deploy_agent`), and it travels to get there. Before
   * it, `deploy_agent` recruited and placed in one step, anywhere, at once.
   * Journal version 11.
   */
  operativesTravel?: boolean;
  /**
   * A peace treaty or a cession signed between two powers AT WAR leaves a truce
   * (see `TruceSchema`): it holds them out of war, heals the war toward
   * `TRUCE_FLOOR`, and is dear to break. Before it, a ceasefire that lapsed was
   * simply a war resumed. Journal version 12.
   */
  truces?: boolean;
  /**
   * Worlds held past a power's span of control cost it dissent every turn (see
   * `spanOfControl`). Before it, territory cost only the occupation charge.
   * Journal version 12.
   */
  spanOfControl?: boolean;
  /**
   * Forgiving a debt leaves the debtor owing the creditor a favour (see
   * `ObligationSchema`). Before it, forgiveness bought goodwill and nothing
   * else. Journal version 13.
   */
  obligations?: boolean;
  /**
   * A watcher at work has a chance each turn to dig up one of its host's
   * secrets (see `SecretSchema`). Before it, a watcher saw orders and filed
   * nothing. Journal version 13.
   */
  secrets?: boolean;
  /**
   * Covert work, unlicensed raiding and broken faith build heat, and the Rim
   * answers a notorious power (see `heat.ts`). Before it, nobody ran hot and
   * the pulse drew from the ten fortunes alone. Journal version 14.
   */
  heat?: boolean;
  /**
   * Powers remember what they saw and come to know one another (see
   * `intel.ts`, "Memory, and how well one power knows another"), and a
   * counter-intelligence programme makes a rival's operative on that world
   * likelier to be caught. Before it, sight was a snapshot, nobody's level
   * rose, and counter-intelligence did nothing. Journal version 16.
   */
  intel?: boolean;
  /**
   * A line about a secret order's life after it began — completed, cancelled,
   * interrupted, extended, hurried, or ended for want of ships — is scoped like
   * the line that began it (`orderAudience`). They were public, so a covert
   * programme a rival saw only as a rumour was named in the log the turn it
   * finished. Journal version 17.
   */
  privateOrderLines?: boolean;
  /**
   * Worlds keep a regard for each power (see `regard.ts`): an independent world
   * joins the power it regards best, a held world that is neither content nor
   * held down by its holder's warships rises and secedes, and an envoy can be
   * sent. Before it, a world had no view of anybody and changed hands only by
   * arrival, cession or the Rim's unrest. Journal version 18.
   */
  regard?: boolean;
  /**
   * Estates, seats and notables run — journal version 20. A board with none
   * recorded runs nothing either way; this is for a test that wants a court on
   * the board and none of its turn.
   */
  seats?: boolean;
  /**
   * An operative their own power holds — ransomed, traded or freed with a
   * world — goes back on its books by itself, awaiting orders
   * (`operativesComeHome`). Before journal version 20 it waited in the
   * warehouse for a `recruit_agent` with `fromAssetId`.
   */
  operativesComeHome?: boolean;
  /**
   * Ships change only through intent ops — `build_ships`, `suborn_crews`,
   * `scuttle_ships` and a fleet movement — and `adjust_ships` /
   * `adjust_fleet` are refused from a model-written batch, and a fleet
   * movement one jump between two worlds the mover holds lands in the batch
   * (`movesAtOnce`). Journal version 23; before it a model wrote the
   * arithmetic and the reducer inferred what it meant, and every movement
   * sailed.
   */
  shipIntents?: boolean;
  /**
   * A breach of faith is charged from one table in `acts.ts`, and four of its
   * prices were decided rather than left where they fell: repudiating a treaty
   * costs `REPUDIATION_REPUTATION_COST` with onlookers, the breaker's own regard
   * no longer falls, a commitment's parties are not charged again as
   * onlookers, and walking away from a two-party one carries heat. And
   * `break_treaty` needs the actor to be a party and the treaty to be live.
   * Journal version 24; before it the table is `LEGACY_BREACH_PRICES`.
   */
  breachPrices?: boolean;
  /**
   * A yard programme's hulls count against the berths of the declaration that
   * starts it, as an open build's do. Before journal version 25 a programme
   * bypassed `yardCapacityFor` altogether: twelve hulls each, delivered in the
   * tick outside `billConstruction`, and any number of programmes at once.
   */
  programmeBerths?: boolean;
  /**
   * The playtest of 2026-10-18, one rule each, journal version 26:
   *
   * - `cessionFromTarget` — a world given up under an ultimatum comes out of
   *   the target's hands and no one else's. `cedeTerritory` moves a named world
   *   from whichever party holds it, so an issuer that had already taken the
   *   world it demanded ceded it back at the deadline.
   * - `oneJumpOnce` — a move lands at once only from a world the batch did not
   *   just land on; a chain of one-jump moves crossed three jumps in a turn.
   * - `stealNamesARivalsThing` — a larceny naming an asset that is not a
   *   rival's thing on that world is aimed at what is worth most there, rather
   *   than at nothing.
   * - `secretsAreHidden` — a programme every other power already sees is no
   *   secret, so a watcher files no proof of it.
   * - `fleetsMeetInBattle` — another power's fleet under way cannot be stood
   *   down by an `interrupt_order`; it is met where it arrives.
   * - `counterpartyTolls` — an accord may lift the other party's toll, which
   *   the actor-only guard refused while the payment for it landed.
   * - `honestYardNote` — a build the yards could not take is not reported as
   *   one the treasury could not pay for.
   * - `ledgerAfterArrivals` — the turn's ledger line is read after arriving
   *   fleets land, where it missed every hull that arrived that tick.
   */
  cessionFromTarget?: boolean;
  oneJumpOnce?: boolean;
  /** Standing guard in another power's orbit needs its basing rights or a war (journal version 32). */
  guardNeedsBasing?: boolean;
  /**
   * The player's declared moves sail anywhere: whether a fleet arriving over a
   * world held by a power the player is not at war with attacks is asked on
   * arrival (`BattleRules.approachStop`), not read off the order (journal
   * version 41).
   */
  playerChoosesOnArrival?: boolean;
  /** A letter of marque's stipend runs from the paymaster to the raider (journal version 34). */
  marqueStipendToRaider?: boolean;
  /**
   * A force that is not one whole fleet sails as a fleet of its own, formed
   * from the fleets it draws on, and keeps its identity where it lands
   * (journal version 35). The bots' massing still rejoins the senior fleet.
   */
  adhocForcesAreFleets?: boolean;
  /**
   * One way to build ships (journal version 36). Yard capacity is a cap per
   * turn rather than per declaration, a build lays down what this turn's yards
   * still have room for, and the rest is paid for and waits in the yards'
   * queue, delivered at the run rate. A yard programme is an ordinary build.
   */
  yardQueue?: boolean;
  /**
   * An operative's rolls — its mission, the knife, digging up a secret — are
   * salted with the last word in the event log as well as its id (journal
   * version 37), so the dice turn on what the turn has done so far.
   */
  operativeRollsReadTheLog?: boolean;
  /**
   * An ultimatum running out puts nobody at war with a power it is bound to
   * peace with — a backer that signed a ceasefire with the issuer after
   * declaring for the target stays out (journal version 33).
   */
  peaceHoldsAtDeadline?: boolean;
  stealNamesARivalsThing?: boolean;
  secretsAreHidden?: boolean;
  fleetsMeetInBattle?: boolean;
  counterpartyTolls?: boolean;
  honestYardNote?: boolean;
  ledgerAfterArrivals?: boolean;
  /**
   * A declared income is chartered on a world its power holds, and pays at
   * most a quarter of what that world pays (`docs/design-2026-10-18-code-knows.md`
   * §7). Journal version 28; before it, a declared charter paid its figure from
   * nowhere.
   */
  charterOnWorld?: boolean;
  /**
   * An accord's warmth is priced: it writes `regard` for a listed reason, once
   * a direction, none beside a treaty's goodwill and none when nothing else
   * was agreed, and may no longer narrate `adjust_disposition`
   * (`docs/design-2026-10-18-code-knows.md` §8). Journal version 28.
   */
  pricedWarmth?: boolean;
  /** A declared `move` must name its force. Journal version 29. */
  declaredMovesNameForce?: boolean;
  /** A levy on a world already at its garrison ceiling is left out at no cost. Journal version 30. */
  fullBarracksRefused?: boolean;
  /**
   * Officers come off a power's **Lists** — one of each school always waiting
   * — and only by appointment: no successor is put in post when the last one
   * falls, and one handed home goes back on the Lists. Journal version 20;
   * before it a hire rolled its school and the tick appointed a successor.
   */
  officerLists?: boolean;
  /**
   * What stands on a world — a fixture, cargo, a prisoner — passes to whoever
   * takes it by storming, cession or joining, as it always did by
   * `transfer_control` (`assetsGoWithWorld`). Before it, only that op moved
   * anything, so a world stormed or ceded left its assets with the power that
   * lost it. Journal version 21. Reaches the battle through
   * `BattleRules.assetsGoWithWorld`.
   */
  assetsGoWithWorld?: boolean;
  /**
   * A live marriage's ward cannot be transferred, written into a treaty's
   * asset terms or lent (`wardBond`). Journal version 22; before
   * it a ward could be sold off while the match stood.
   */
  wardsStay?: boolean;
  /**
   * Calling in a favour to back an ultimatum obeys the guards `back_ultimatum`
   * does: a debtor under a strong hook from the target, or at peace with it,
   * cannot be called to side against it. Journal version 22.
   */
  hooksHoldOnCall?: boolean;
  /**
   * A dissent line names its reason, which is often the line a refused order
   * would have crossed, so it is the power's own business. Journal version 22;
   * before it every power read it.
   */
  privateDissent?: boolean;
  /**
   * Operatives come off a power's **Lists** (`ListedAgentSchema`) and only by
   * `recruit_agent`; a recalled one, and one handed home, go back on them with
   * their record. Journal version 22; before it a recruit was a new face drawn
   * on the spot, a recall removed the person, and a returned operative went
   * back on the books by itself (`operativesComeHome`).
   */
  agentLists?: boolean;
  /**
   * A raid charges standing, heat and a log line only for powers it can land
   * on (`raidLandsOn`), and a narrated movement in regard is capped per pair
   * over the whole batch — and an accord that signs a treaty adds no narrated
   * warmth to the pair it binds, since the treaty's goodwill already pays.
   * Journal version 22.
   */
  raidsLandOnly?: boolean;
  narrationCapPerBatch?: boolean;
  /** A batch may give an operative one order; a second is refused. Journal version 22. */
  oneOrderPerOperative?: boolean;
  /**
   * An embezzler carries `income_penalty` and a thief `steal`, whatever the
   * op said (`MISSION_EFFECTS`). Journal version 22.
   */
  missionEffectsHeld?: boolean;
  /**
   * A mission carries the method it was done by, held to the budget, and the
   * groundwork laid for it (`budgetMethod`, `usableGroundwork`). Journal
   * version 22.
   */
  methodsCount?: boolean;
  /**
   * A person has one record. `consume_asset` refuses people — their fate is
   * `decide_fate` — and `create_asset` refuses a person whose family name
   * anyone in the campaign already carries. Journal version 22.
   */
  oneRecordPerPerson?: boolean;
  /**
   * An estate loses `SEAT_VACATED_FAVOUR` when one of its notables leaves a
   * seat on its power's world, for any reason (`vacatedSeats`). Journal
   * version 22.
   */
  seatLossCostsFavour?: boolean;
  /**
   * People are drawn from twenty given names and sixty families
   * (`withNameStock`). Journal version 22; before it ten and thirty.
   */
  widerNames?: boolean;
  /**
   * A sandbox campaign's one event (see `primeRimSandbox`): that kind every
   * turn, with no d20 and no cooldowns. Not a rule the game acquired — a rule
   * of that campaign, read off its journal's seed entry.
   */
  rimSandbox?: RimEventKind;
  /** The battle rules from the same playtest. See `BattleRules`. */
  battleRules?: BattleRules;
}

/**
 * Battle rules added at journal version 7, each a flag so an older journal's
 * battles are fought as they were.
 */
export interface BattleRules {
  /**
   * A fleet with no lift aboard arriving over unaligned ground where only
   * powers it is at peace with stand takes station beside them rather than
   * fighting them. Journal version 29 (playtest 2026-10-19, S4).
   */
  stationBesidePeers?: boolean;
  /**
   * The same over ground nobody holds and nobody stands over: a fleet with no
   * lift aboard takes station. It was resolved as an assault on the militia
   * that could land nobody — a battle report with no enemy, and an engagement
   * on its officer's record. Journal version 32 (bughunt 2026-10-27).
   */
  stationAlone?: boolean;
  /** An officer who sails between your own worlds is placed on arrival rather than stranded. */
  officerHomecoming?: boolean;
  /** An attacker's hulls already parked on the target join its attack. */
  squattersFight?: boolean;
  /** The defender's emergency landing fires only against inbound lift. */
  landingNeedsLift?: boolean;
  /** The exchange charges losses by weight, not rounded up to a whole battleship. */
  exactExchange?: boolean;
  /**
   * An officer is lost when the contingent they fought with is gone, by the
   * battle's own arithmetic, rather than on a roll of 1–4 after any defeat.
   * Journal version 8.
   */
  officersFallWithFleet?: boolean;
  /**
   * A defence pact calls its ally to war with the attacker and sends warships
   * from within reach, once a turn; a coalition answers only the powers it
   * names. Before it, an attack on a holder pulled the ally's pledged hulls
   * from anywhere, in loss order, into every battle, and left the ally at
   * peace with the attacker. Journal version 19.
   */
  callToArms?: boolean;
  /** A world stormed takes what stands on it. Set from `LegacyRules.assetsGoWithWorld`. */
  assetsGoWithWorld?: boolean;
  /**
   * The player's battles are fought in rounds, with their choices
   * (`battle-rounds.ts`). Journal version 40.
   */
  roundedBattles?: boolean;
  /**
   * A player's fleet arriving over a world held by a power it is not at war
   * with, and has no basing rights from, stops to ask whether it attacks or
   * stands off; and a line against conquest closes the landing at the ground
   * stop rather than the order at its declaration. Journal version 41.
   */
  approachStop?: boolean;
  /**
   * A salvo is fired only at a side with something in the orbit to hit. One
   * fired at an empty orbit was reported, "the defenders lose 0" (journal
   * version 42).
   */
  strikeNeedsTarget?: boolean;
  /**
   * In a battle fought in rounds, each side's boats fire one salvo, the round
   * they are engaged, past what is left of the enemy screen then; there is no
   * strike before the fleets close. Journal version 43
   * (`docs/design-2026-12-11-classes.md` §1).
   */
  strikeWhenEngaged?: boolean;
  /**
   * A side that leaves under terms leaves clean (journal version 44): a
   * defender paid or talked off the field lands no transports on its way out,
   * the price paid is the price asked, a defender withdrawing goes to its
   * nearest world rather than its richest, and paying a power one's own
   * compulsions bar accommodating is charged as a defiance.
   */
  termsLeaveClean?: boolean;
}

/**
 * Apply a batch of ops. See `applyOpsUnderRules` for everything it does; this
 * wrapper only sets the module-scoped `scopeEngineNotes` switch for the batch's
 * journal rules and restores it afterwards.
 */
export function applyOps(
  input: WorldState,
  rawOps: unknown[],
  source: OpSource = 'model',
  actor?: string,
  atomic = false,
  legacy: LegacyRules = {},
  /** Which writer this batch came from — see `OP_PATHS`. Omitted, nothing is checked. */
  path?: OpPath,
): ApplyResult {
  const outer = scopeEngineNotes;
  const outerOrders = scopeOrderLines;
  const outerHeat = runHeat;
  const outerBreaches = breachTable;
  const outerSecrets = hideSeenSecrets;
  const outerActs = actsOut;
  const outerActIndex = actOpIndex;
  scopeEngineNotes = legacy.privateEngineNotes ?? true;
  scopeOrderLines = legacy.privateOrderLines ?? true;
  runHeat = legacy.heat ?? true;
  breachTable = (legacy.breachPrices ?? true) ? BREACH_PRICES : LEGACY_BREACH_PRICES;
  hideSeenSecrets = legacy.secretsAreHidden ?? true;
  const acts: Act[] = [];
  actsOut = acts;
  actOpIndex = -1;
  const outerEnded = endedOut;
  const ended: OrderEnded[] = [];
  endedOut = ended;
  try {
    const out = withNameStock(legacy.widerNames ?? true, () =>
      applyOpsUnderRules(adopted(input), rawOps, source, actor, atomic, legacy, path),
    );
    // A batch held back did nothing, so it committed nothing.
    const held = atomic && out.rejections.length > 0;
    return { ...out, acts: held ? [] : acts, ended: held ? [] : ended };
  } finally {
    endedOut = outerEnded;
    scopeEngineNotes = outer;
    scopeOrderLines = outerOrders;
    runHeat = outerHeat;
    breachTable = outerBreaches;
    hideSeenSecrets = outerSecrets;
    actsOut = outerActs;
    actOpIndex = outerActIndex;
  }
}

function applyOpsUnderRules(
  input: WorldState,
  rawOps: unknown[],
  source: OpSource = 'model',
  /**
   * Whose ops these are. Needed because some guards depend on WHO is asking,
   * not merely on whether a model asked — you may move your own ships freely
   * and another power's only where you are present and only as far as guile
   * beats their resolve. Omitted for engine ops and for journals written
   * before the field existed, in which case the guard does not apply and
   * replay reproduces exactly what happened.
   */
  actor?: string,
  /**
   * Apply the batch as one unit: if any op is rejected, none of them land.
   *
   * The reducer treats a batch as a flat list of independent ops, which is
   * right when they are independent — moving ships here and there — and wrong
   * for the common case where they are one action's parts and some of them are
   * only justified by the others. Measured live: a `develop_system` order was
   * rejected for `insufficient_credits`, and its sibling `adjust_credits +120`
   * for "surplus conversion materiel" landed anyway. Free money as a byproduct
   * of a rejected op.
   *
   * Nothing expresses which ops depend on which — the model emits a flat list —
   * so the only dependency unit actually available is the batch, and a batch is
   * one declared action. Treating it as atomic is the honest reading.
   *
   * **Off by default, and deliberately so.** Replay re-runs recorded batches,
   * and a journal written before this existed recorded batches that really did
   * apply partially. Those must replay as they ran; `replay()` passes this
   * according to the journal version. See `JOURNAL_VERSION`.
   */
  atomic = false,
  /**
   * Rules a journal written before them was played WITHOUT.
   *
   * Every field is on by default, because every one of them is the rule now.
   * `replay()` turns them off by journal version, so a recorded campaign
   * rebuilds as the game it was actually played as rather than being re-run
   * under today's arithmetic — see `JOURNAL_VERSION`.
   *
   * An object rather than more positional booleans: `atomic` stays a parameter
   * because live callers set it, but a caller that wants only the newest
   * exemption should not have to restate every older one to reach it, and a
   * third bare `true, false, true` at a call site is unreadable.
   */
  legacy: LegacyRules = {},
  path?: OpPath,
): Omit<ApplyResult, 'acts' | 'ended'> {
  const {
    unbuildFromGain = true,
    arrangementStanding = true,
    yardCapacity = true,
    peopleStanding = true,
    narratedDisposition = true,
    fourSchools = true,
    officerByName = true,
    interruptNeedsReach = true,
    selfCreditNeedsPayer = true,
    spoilsNeedPresence = true,
    officerUnits = true,
    uniqueFamilies = true,
    tenGivenNames = true,
    influentialGoodwill = true,
    hullFilesTheOrder = true,
    movesNotBuilt = true,
    twoFixtures = true,
    operativesTravel = true,
    truces = true,
    obligations: favoursOwed = true,
    operativesComeHome: spiesComeHome = true,
    officerLists = true,
    assetsGoWithWorld: worldTakesAssets = true,
    wardsStay = true,
    hooksHoldOnCall = true,
    privateDissent = true,
    agentLists = true,
    seatLossCostsFavour = true,
    narrationCapPerBatch = true,
    oneOrderPerOperative = true,
    missionEffectsHeld = true,
    methodsCount = true,
    oneRecordPerPerson = true,
    shipIntents = true,
    breachPrices = true,
    programmeBerths = true,
    cessionFromTarget = true,
    oneJumpOnce = true,
    guardNeedsBasing = true,
    playerChoosesOnArrival = true,
    marqueStipendToRaider = true,
    adhocForcesAreFleets = true,
    yardQueue = true,
    stealNamesARivalsThing = true,
    fleetsMeetInBattle = true,
    counterpartyTolls = true,
    honestYardNote = true,
    pricedWarmth = true,
    declaredMovesNameForce = true,
    fullBarracksRefused = true,
  } = legacy;
  /** The player's own declared batch, whose moves are asked on arrival (journal version 41). */
  const declaredByPlayer = playerChoosesOnArrival && path === 'declared' && actor === input.playerFactionId;
  const state = cloneState(input);
  // Worlds a fleet landed on at once this batch, as `faction:system`: a move out
  // of one of them sails, so one-jump moves cannot be chained (`oneJumpOnce`).
  const landedAtOnce = new Set<string>();
  // The batch's path, under a name the movement branch's hyperlane `path` does not shadow.
  const batchPath = path;
  // Who holds office before the batch, so a seat emptied by it is charged.
  const officeBefore = seatLossCostsFavour && courtRecorded(input) ? inOffice(input) : null;
  const rejections: OpRejection[] = [];
  const notes: string[] = [];
  /** Moves in this batch that mean to land, for the lift check at its end. */
  const landings: { factionId: string; targetId: string; label: string; lift: number }[] = [];

  // A rejection has to outlive an atomic rollback. `reject()` writes its entry
  // into the working state, and the rollback returns `cloneState(input)` — so the
  // discard that correctly removes the ops was also removing the only account
  // of why they were removed. Measured on `saves/spy_playtest.json`: six
  // rejections during replay, **zero** `rejection` entries in a 127-entry log,
  // which is why the browser's filter for that kind had never had anything to
  // show. Collected separately so both exits can carry them.
  //
  // Deliberately only `reject()`. `capSelfInflictedLosses` logs under the same
  // kind, but it describes a trim that did not happen when the batch is held
  // back — it is dropped with the state it describes, exactly as its note is.
  const rejectionEvents: EventLogEntry[] = [];

  const reject = (op: unknown, code: OpRejection['code'], raw: string): void => {
    // Powers by name: dozens of these were written with bare ids ("meridian
    // has no ships at …"), and the player reads every one (bughunt 2026-10-28).
    const message = namedPowers(state, raw);
    rejections.push({ op, code, message });
    // Attributed to the actor, which is what lets it be scoped: a rejection
    // names the op that was refused, and a refused `deploy_agent` names the
    // operative, the world and the mission. Engine batches carry no actor and
    // stay public, having nobody to be about.
    // A refused cheat is the player's business alone and never a prompt's —
    // logged under the private `cheat` kind, which no model is ever handed.
    const entry: EventLogEntry =
      source === 'cheat'
        ? { turn: state.turn, kind: 'cheat', factionId: null, text: `[cheat refused] ${message}`, visibleTo: [state.playerFactionId] }
        : {
            turn: state.turn,
            kind: 'rejection',
            factionId: scopeEngineNotes ? (actor ?? null) : null,
            text: `[${code}] ${message}`,
            visibleTo: !scopeEngineNotes || actor === undefined ? null : [actor],
          };
    rejectionEvents.push({ ...entry });
    state.eventLog.push(entry);
  };

  const factionExists = (id: string): boolean => state.factions.some((f) => f.id === id);
  const systemExists = (id: string): boolean => state.systems.some((s) => s.id === id);

  // Hull counts before anything is applied, so new construction can be billed
  // afterwards. Counted per faction across the whole batch rather than per op,
  // which is what makes repositioning free: `adjust_ships -5` here and `+5`
  // there nets to zero and costs nothing, however the ops are ordered.
  /**
   * What this BATCH has already spent against the caps that guard it.
   *
   * `applyOps` prices each op on its own, but a transaction spans several ops —
   * and every one of the three defects this closes is that gap. A suborn is a
   * take and a give; a purchase is a cession and a price; a commission is an
   * order that debits and a narrative charge beside it. Capping per op meant a
   * cap could be multiplied by splitting one action into more ops, and said
   * nothing about the counterpart op standing next to it.
   *
   * `billConstruction` and `capSelfInflictedLosses` already treat the batch as
   * the unit; this is the same move for money and for crews.
   */
  const spentOnNarrative = new Map<string, number>();
  const chargedByNarrative = new Map<string, number>();
  // Narrated movement in regard this batch, per (from>toward) pair, against
  // `MAX_NARRATIVE_DISPOSITION` — and the pairs a treaty in this batch binds,
  // whose goodwill the treaty already pays. See the `adjust_disposition` case.
  const narratedMoved = new Map<string, number>();
  // Operatives sent by this batch: one order each. See `deploy_agent`.
  const sentThisBatch = new Set<string>();
  const treatyPairs = new Set<string>();
  for (const raw of rawOps) {
    const o = raw as { op?: unknown; parties?: unknown } | null;
    if (o?.op === 'form_treaty' && Array.isArray(o.parties) && o.parties.length === 2) {
      treatyPairs.add([...(o.parties as string[])].sort().join('|'));
    }
  }
  // What an accord agreed besides its warmth (§8): an accord that agreed
  // nothing warms nobody, and a direction of regard moves once an accord.
  const agreedBesidesWarmth = rawOps.some((raw) => {
    const o = (raw as { op?: unknown } | null)?.op;
    return typeof o === 'string' && o !== 'regard' && o !== 'adjust_disposition' && o !== 'log_narrative';
  });
  const regardedThisAccord = new Set<string>();
  const subornedThisBatch = new Map<string, number>();
  /**
   * Hulls this batch has already put on the board, by faction and class.
   *
   * `adjust_fleet` commissions and bases at the best holding; `adjust_ships`
   * puts hulls at a named world. A model describing one squadron reaches for
   * both — "lay down six lifters" and "six lifters at Sekkar Gate" — and the
   * reducer counted them as twelve, billed for twelve, while the narrative said
   * six. Neither op is wrong in isolation, which is why nothing caught it.
   *
   * `commissioned` remembers where `adjust_fleet` based them so a later
   * placement can MOVE them rather than mint more; `placed` does the mirror for
   * the other emission order.
   */
  /**
   * A settlement agreed in a channel, held back until the batch is done.
   *
   * An accord that says "we will pay you 450" needs the NPC's treasury debited
   * and the player's credited, and the debit was refused: the guard forbids
   * taking credits out of another power directly, which is right for a DECLARED
   * action and wrong here — extraction is the one pass that has read a
   * transcript, so it is the one place the other party's consent exists. Both
   * sides left a playtest believing 450 credits had moved.
   *
   * Deferred rather than applied in place, because whether an entry is a
   * transfer or an invention is a property of the whole batch: a debit with a
   * matching credit moves money, a credit on its own mints it. `moveConserved`
   * decides that once, and a transfer needs no ceiling because it cannot invent
   * a credit — the same rule `terms.payment` follows.
   */
  const negotiated: Record<string, number> = {};
  /** Declared credits owed to powers other than the actor, and what funds them. */
  const declaredCredits: Record<string, number> = {};
  let declaredPaidOut = 0;
  /**
   * Which classes came off a faction's stacks earlier in this batch.
   *
   * `adjust_ships -N` spends the loss order; `+N` mints the class named, which
   * defaults to `battleship`. So a model writing the obvious pair for a
   * reposition — take six from here, put six down there — does not reposition
   * anything: it scraps six escorts at the origin and commissions six
   * battleships at the destination, and `billConstruction` correctly bills the
   * difference. Billing it correctly does not make it a move. The narrative
   * says the squadron sailed; the fleet that arrives is a different fleet.
   *
   * The same rule the batch already applies to `adjust_fleet` + `adjust_ships`:
   * one squadron described twice is one squadron. An unqualified addition draws
   * from what this declaration has already uprooted, in loss order so the
   * result is deterministic, and only the surplus past that is a genuine build.
   *
   * Keyed by faction, so nothing crosses between powers by accident — and a
   * suborn deliberately DOES cross, recording under the suborner as well: a
   * crew that changes sides brings the hull it was standing on.
   *
   * Scoped to an addition that named no class. An op that says `escort` means
   * escort, and must not be handed back a battleship because one happened to be
   * uprooted first.
   */
  /**
   * Tons that changed flag this batch rather than coming out of a slipway.
   *
   * A suborned crew sails over; it does not occupy a building berth. So it is
   * still BILLED — CLAUDE.md is explicit that a defection is bought and not
   * captured — and it does not count against `yardCapacityFor`. Kept separate
   * from `exempt`, which moves the billing baseline itself and is for hulls
   * that are neither built nor lost.
   */
  const changedFlag = new Map<string, number>();
  /** Berths taken this batch by yard programmes, so open builds get what is left. */
  const programmeTons = new Map<string, number>();
  /**
   * Tons `build_ships` laid down and paid for itself this batch (journal
   * version 36), which `billConstruction` neither bills nor counts again.
   */
  const builtByOrder = new Map<string, number>();
  /** Factions `build_ships` charged, for the duplicate-charge pass. */
  const chargedForHulls = new Set<string>();

  /**
   * One way to build ships (journal version 36). What the yards still have
   * room for this turn is laid down now; the rest is paid for now and waits in
   * the yards' queue, delivered at the run rate each tick (`deliverYardQueues`)
   * and aborted, its outlay lost, if the world is lost first. Trimmed to what the
   * treasury covers, never rejected. A queue needs ground: an orbit is a yard
   * for what fits this turn and no more.
   */
  const layDown = (yard: StarSystem, factionId: string, hull: Exclude<HullClass, 'courier'>, asked: number): void => {
    const faction = state.factions.find((f) => f.id === factionId)!;
    const tons = HULL_SPEC[hull].tonnage;
    const unit = tons * CREDITS_PER_TON;
    const plural = (n: number): string => countUnits(hull, n);
    const affordable = Math.floor(faction.credits / unit);
    let count = Math.min(asked, affordable);
    if (count < asked) {
      const note = say`${faction.name} can pay for ${plural(count)} of the ${asked} ordered (${unit} {money_units} each, ${faction.credits} in hand).`;
      notes.push(note);
      logEvent(state, 'clamp', note, factionId);
    }
    if (count <= 0) return;
    const capacity = yardCapacityFor(state, factionId);
    const now = Math.min(count, Math.floor(yardRoomFor(state, factionId) / tons));
    let later = count - now;
    if (later > 0 && yard.controllerFactionId !== factionId) {
      const note = say`${possessive(faction.name)} {works} over ${yard.name} are an {presence}, not ground it holds: ${plural(now)} laid down this turn, and the other ${later} not begun.`;
      notes.push(note);
      logEvent(state, 'clamp', note, factionId);
      later = 0;
    }
    if (later > MAX_QUEUED_HULLS) {
      const note = say`One order can queue at most ${MAX_QUEUED_HULLS} {units}; ${later - MAX_QUEUED_HULLS} ${unitWord(hull, 2)} were not ordered.`;
      notes.push(note);
      logEvent(state, 'clamp', note, factionId);
      later = MAX_QUEUED_HULLS;
    }
    count = now + later;
    faction.credits -= count * unit;
    chargedForHulls.add(factionId);
    if (now > 0) {
      addShipsAt(yard, factionId, now, hull);
      (state.yardTons ??= {})[factionId] = (state.yardTons[factionId] ?? 0) + now * tons;
      builtByOrder.set(factionId, (builtByOrder.get(factionId) ?? 0) + now * tons);
    }
    let queued = '';
    if (later > 0) {
      const ahead = yardQueueTons(state, factionId);
      const turns = Math.max(1, Math.ceil((ahead + later * tons) / capacity));
      // Through the schema, so the record has the key order a replayed one has.
      state.pendingOrders.push(PendingOrderSchema.parse({
        id: mintOrderId(state),
        factionId,
        type: commissionCategory(hull, 'capital_ship_construction'),
        originId: yard.id,
        targetId: yard.id,
        durationTurns: turns,
        progress: 0,
        interruptible: true,
        officers: [],
        onInterrupt: 'partial',
        visibility: [],
        label: `${plural(later)} at ${yard.name}`,
        durationRationale: say`the {works} lay down ${capacity} {size_units} a turn`,
        path: [],
        force: {},
        onComplete: { kind: 'commission_ships', magnitude: later, hull },
        investedCredits: later * unit,
        queued: true,
      }));
      queued = say`; ${plural(later)} ${later === 1 ? 'waits' : 'wait'} in the {works}' queue, ${later * unit} {money_units} paid, ready in ${turns} turn${turns === 1 ? '' : 's'}`;
    }
    const note = now > 0
      ? say`${faction.name} lays down ${plural(now)} at ${yard.name} for ${now * unit} {money_units}${queued}.`
      : say`${possessive(faction.name)} {works} have no room left this turn for a ${unitWord(hull)} (${yardRoomFor(state, factionId)} of ${capacity} {size_units} free)${queued}.`;
    notes.push(note);
    logEvent(state, 'system', note, factionId);
  };

  const uprooted = new Map<string, ShipStack>();
  const commissioned = new Map<string, { count: number; at: StarSystem }>();
  const placed = new Map<string, number>();
  const hullsBefore = new Map(state.factions.map((f) => [f.id, fleetTonsOf(state, f.id)]));
  // By class, whole navy, so the trim can tell a hull built from a hull moved.
  const navyBefore = new Map(state.factions.map((f) => [f.id, fleetStackOf(state, f.id)]));
  // Per-system counts too, so `capSelfInflictedLosses` can put restored hulls
  // back where they were taken from rather than at the faction's best world.
  // Deep enough to survive the batch: the values are stacks now, so a shallow
  // copy of the record would hand back objects the batch goes on to mutate.
  const shipsBefore = new Map(
    state.systems.map((sys) => [
      sys.id,
      Object.fromEntries(Object.entries(sys.ships).map(([id, st]) => [id, { ...st }])),
    ]),
  );

  /**
   * Move a faction's credits by `requested` — the one money path every op that
   * writes money goes through (`adjust_credits`, `pay`, `spend`), so the
   * conservation rules, the declaration's cap and the duplicate-charge ledger
   * are applied once (intent-ops §2).
   */
  const credit = (raw: unknown, factionId: string, requested: number): void => {
        const f = state.factions.find((x) => x.id === factionId);
        if (!f) {
          reject(raw, 'unknown_faction', `No faction "${factionId}".`);
          return;
        }
        // Taking another power's money is not something a sentence can do. The
        // same shape as the `adjust_fleet` guard: there are mechanisms for this
        // — an `income_penalty` agent, an extortionist's toll, commerce raiding
        // — and all of them cost something. Paying someone is still allowed,
        // because nothing needs protecting from a faction giving money away.
        // An accord may move money BETWEEN the parties, because a transcript is
        // the one place the other side's consent exists. A declared action may
        // not: that is looting a treasury by narration.
        if (source === 'extraction') {
          negotiated[factionId] = (negotiated[factionId] ?? 0) + requested;
          return;
        }
        if (actor !== undefined && factionId !== actor && requested < 0) {
          reject(
            raw,
            'illegal_value',
            say`${actor} cannot take {money_units} out of ${factionId}'s treasury directly. Skim it with an agent on an income_penalty mission, toll it, or raid its {routes}.`,
          );
          return;
        }
        // Narrative money is capped. Every large movement of credits has a
        // mechanism that owns its price and debits the treasury itself, so an
        // `adjust_credits` this big is either duplicating one of those or
        // inventing a sum outright — a failed action once charged 380 for
        // nothing, and a priced 156-credit programme arrived with a freeform
        // 180 riding alongside it.
        //
        // The allowance is the BATCH's, not the op's. Per op it could be
        // multiplied by saying the same thing three times, which is exactly
        // what happened to `subornLimit` below.
        let delta = requested;
        if (actor !== undefined) {
          const used = spentOnNarrative.get(factionId) ?? 0;
          const room = Math.max(0, MAX_NARRATIVE_CREDITS - used);
          if (Math.abs(delta) > room) {
            const trimmed = Math.sign(delta) * room;
            const note =
              room === 0
                ? say`Dropped a ${delta > 0 ? 'windfall' : 'charge'} of ${Math.abs(delta)} {money_units} for ${nameFor(state, factionId)}; this declaration has already moved its ${MAX_NARRATIVE_CREDITS} of narrative money.`
                : say`Trimmed a ${delta > 0 ? 'windfall' : 'charge'} of ${Math.abs(delta)} {money_units} to ${room} for ${nameFor(state, factionId)}; sums past that belong to a mechanic that prices them.`;
            notes.push(note);
            logEvent(state, 'clamp', note, factionId);
            delta = trimmed;
          }
          spentOnNarrative.set(factionId, used + Math.abs(delta));
          if (delta < 0) {
            chargedByNarrative.set(
              factionId,
              (chargedByNarrative.get(factionId) ?? 0) + -delta,
            );
          }
        }
        // A CREDIT TO SOMEBODY ELSE HAS TO COME FROM SOMEWHERE.
        //
        // Taking another power's money by declaration is already refused above.
        // Giving it money was not, and that is the other half of the same hole:
        // a one-sided `adjust_credits meridian +300` was capped and applied, so
        // the cap bounded the SIZE of the invention rather than the fact of it.
        // Measured on an arbitral award — the galaxy ended 320 credits richer
        // and no treasury paid.
        //
        // Deferred rather than dropped here, because whether it is a transfer
        // is a property of the whole batch: the actor may be paying for it two
        // ops later. Funded at settle time out of what the actor actually paid
        // out, and the surplus is minting and is dropped.
        //
        // **A windfall to the actor's OWN treasury needs a payer too**, and
        // exempting it was the whole of the remaining hole. The exemption read
        // "the fiction paying you is a real thing and `MAX_NARRATIVE_CREDITS`
        // bounds it" — but the cap bounds one batch, and a power may declare
        // every turn, so what it bounded was the RATE of invention rather than
        // the fact of it. Measured in a playtest: one 60-crate lot was "sold"
        // back and forth between two NPCs across three turns, crediting the
        // seller each time and debiting no buyer, and the galaxy ended about
        // 600 credits richer on a lot worth at most 480. Twice the lot, out of
        // nowhere, by describing a sale nobody paid for.
        //
        // Selling a thing to a power that never paid is precisely what the
        // asset rules already refuse: *"it becomes credits only when a power
        // actually pays"*. The honest routes are all still open — an accord,
        // where the buyer's consent and its debit exist in the same transcript;
        // a toll; a raid; an `income_penalty` operative. What is closed is the
        // one route with no counterparty at all.
        //
        // Scoped to `model`. An `engine` batch is the reducer's own arithmetic
        // paying out something it already priced, and an `extraction` one has
        // returned above into `negotiated`, which conserves more strictly.
        if (source === 'model' && actor !== undefined && (selfCreditNeedsPayer || factionId !== actor) && delta > 0) {
          declaredCredits[factionId] = (declaredCredits[factionId] ?? 0) + delta;
          return;
        }
        if (source === 'model' && actor !== undefined && factionId === actor && delta < 0) {
          declaredPaidOut += -delta;
        }
        f.credits = Math.max(0, f.credits + delta);
        return;
        };

  let opIndex = -1;
  for (const raw of rawOps) {
    opIndex += 1;
    actOpIndex = opIndex;
    const parsed = OpSchema.safeParse(raw);
    if (!parsed.success) {
      const opName =
        raw && typeof raw === 'object' && 'op' in raw ? String((raw as { op: unknown }).op) : '(none)';
      const known = OpSchema.options.some(
        (o) => o.shape.op.value === opName,
      );
      reject(
        raw,
        known ? 'schema_invalid' : 'unknown_op',
        known
          ? `Op "${opName}" failed validation: ${parsed.error.issues
              .map((i) => `${i.path.join('.') || '(root)'} ${i.message}`)
              .join('; ')}`
          : `Unknown op "${opName}". Valid ops: ${OpSchema.options
              .map((o) => o.shape.op.value)
              .join(', ')}.`,
      );
      continue;
    }

    let op: Op = parsed.data;

    // The cheat menu's op is refused from every other source, and a cheat batch
    // carries nothing else — so the menu cannot smuggle an ordinary op past the
    // arbiter, and nothing a model emits can reach a cheat.
    if ((op.op === 'cheat') !== (source === 'cheat')) {
      reject(
        raw,
        'reducer_only',
        op.op === 'cheat'
          ? 'Cheats come from the cheat menu and nowhere else.'
          : `A cheat batch carries cheats only; "${op.op}" is not one.`,
      );
      continue;
    }

    if (source === 'model' && REDUCER_ONLY_OPS.has(op.op)) {
      reject(
        raw,
        'reducer_only',
        say`"${op.op}" is reducer-only. Control of a {node_alt} changes only when a {group}_movement order actually arrives. Issue a {group}_movement order instead.`,
      );
      continue;
    }

    // An accord may only produce what needs the other party's agreement, or
    // what is purely a record of the conversation. The mirror of
    // `needs_consent`: that rejects a DECLARED op which needs someone else's
    // agreement; this rejects a NEGOTIATED op which needs nobody's, because
    // that is unilateral work the action economy already prices at the moment
    // it is declared.
    //
    // This was one exception — `fleet_movement` — and everything else walked
    // through. Measured live: a channel closed with `actionPoints: {left: 0}`
    // issued a `courier` order and the count stayed at zero, so 13 of the 14
    // order types were reachable free, along with a red-line probe that cost
    // nothing because a refused accord spends no action point either.
    if (source === 'extraction' && !EXTRACTION_ALLOWED.has(op.op)) {
      reject(
        raw,
        'declared_only',
        EXTRACTION_REFUSAL_REASON[op.op] ??
          `"${op.op}" needs nobody's agreement, so it cannot come out of a negotiation. Declare it on your own turn, where it costs an action.`,
      );
      continue;
    }

    // Who may write what. A declared action, a reaction and a bot all arrive as
    // `model`; the path says which, and some acts are bounded only by the
    // arbiter and the roll, which a reaction and a bot do not have.
    if (path !== undefined && !OP_PATHS[op.op].includes(path)) {
      reject(raw, 'wrong_path', wrongPathReason(op.op, path));
      continue;
    }
    // An accord's warmth is `regard` from journal version 28 (§8); narrated
    // `adjust_disposition` stays on the accord path only for older accords.
    if (pricedWarmth && path === 'accord' && op.op === 'adjust_disposition') {
      reject(
        raw,
        'wrong_path',
        'An accord moves regard for a listed reason: write `regard` — `promise_kept` or `deference` for a deal made, `slight`, `insult`, `threat` or `promise_broken` for one gone sour.',
      );
      continue;
    }

    // Work is an order. One conversion (`orderFor`) files it under its
    // category, and the `issue_order` case below does the rest: the floor, the
    // price, the presence it needs, the fog (intent-ops §1).
    if (op.op !== 'issue_order') {
      // One way to build ships (journal version 36): a programme is an
      // ordinary build, and what the yards cannot take this turn queues.
      if (yardQueue && op.op === 'build_ships' && op.programme) op = { ...op, programme: false };
      if (op.op === 'build_ships' && op.programme && op.systemId === undefined) {
        reject(raw, 'illegal_value', say`A yard programme is laid down at a named {node}: give \`systemId\`.`);
        continue;
      }
      // A declared move names what sails (journal version 29). With no force
      // the whole port went, and "the battle line" took its lifters and
      // freighter into the fight (playtest 2026-10-19, B6).
      // A levy on a world whose barracks are full raises nobody: it was taken,
      // charged and reported "already full" two turns later, for the player
      // and for a bot alike (playtest 2026-10-19, loop 2). Left out, at no
      // cost, with the way to raise the ceiling (journal version 30).
      if (fullBarracksRefused && op.op === 'raise_garrison') {
        const levy = op as { systemId: string; factionId: string };
        const where = state.systems.find((x) => x.id === levy.systemId);
        if (where && where.garrison >= where.garrisonMax) {
          const note = `${possessive(where.name)} barracks are already full (${where.garrison}/${where.garrisonMax}): no levy is raised and nothing is spent. Fortify it to raise the ceiling.`;
          notes.push(note);
          logEvent(state, 'clamp', note, actor ?? levy.factionId);
          continue;
        }
      }
      if (declaredMovesNameForce && path === 'declared' && op.op === 'move' && op.force === undefined && op.fleet === undefined) {
        reject(raw, 'illegal_value', say`A declared move names what {moves}: give \`force\` — the classes and counts the player sent, or every {unit} at the origin if they sent everything.`);
        continue;
      }
      const asOrder = orderFor(op);
      if (asOrder) {
        const order = IssueOrderOp.safeParse(asOrder);
        if (!order.success) {
          reject(
            raw,
            'schema_invalid',
            `Op "${op.op}" failed validation: ${order.error.issues.map((i) => `${i.path.join('.') || '(root)'} ${i.message}`).join('; ')}`,
          );
          continue;
        }
        op = order.data;
      }
    }

    // Standing guard is peaceful, and another power's orbit is not ours to keep
    // the peace in. Sent "to take station" over a friend's world it was fought
    // as an attack and lost a battleship (bughunt 2026-10-27). Without basing
    // rights it is refused; at war, holding back the landing is an attack in
    // orbit and goes ahead.
    if (
      guardNeedsBasing &&
      !declaredByPlayer &&
      op.op === 'issue_order' &&
      op.holdLanding &&
      isMovementType(op.type)
    ) {
      const there = getSystem(state, op.targetId);
      const holder = there?.controllerFactionId ?? null;
      if (
        there &&
        holder !== null &&
        holder !== op.factionId &&
        !isGuestOf(state, op.factionId, holder) &&
        !warsFor(state, op.factionId).includes(holder)
      ) {
        reject(
          raw,
          'no_presence',
          say`${there.name} is held by ${nameFor(state, holder)}, and you are not at war: {units_alt} take station in another power's {presence} only with its ${treatyWord('basing_rights')}. Open talks with ${nameFor(state, holder)} for them; {moving} in without is an attack.`,
        );
        continue;
      }
    }
    // A named fleet sails whole from wherever it stands (`fleets.ts`): its
    // world is the origin and its hulls the force, whatever else was written.
    let sailing: FleetTag | null = null;
    let sailingWholePort = false;
    // A move from a world onto itself, where the mover already holds it, is a
    // "hold position" written as a move: as an order it sails a turn and lands
    // where it started. Dropped with a note. Only where the campaign keeps
    // fleets (journal version 31), so an older journal replays as played, and
    // only for a batch a writer sent — a board built by hand is left as built.
    if (path !== undefined && op.op === 'issue_order' && isMovementType(op.type) && op.fleet === undefined && op.originId === op.targetId) {
      const here = getSystem(state, op.originId);
      if (here && fleetMode(here) && here.controllerFactionId === op.factionId) {
        notes.push(say`${nameFor(state, op.factionId)} holds ${here.name} already; {units_alt} staying put need no order.`);
        continue;
      }
    }
    if (op.op === 'issue_order' && op.fleet !== undefined) {
      if (!isMovementType(op.type)) {
        reject(raw, 'illegal_value', say`Only a {group} movement names a {group}.`);
        continue;
      }
      const found = findFleet(state, op.factionId, op.fleet);
      if (typeof found === 'string') {
        reject(raw, 'illegal_value', found);
        continue;
      }
      // Already there, on its own ground: nothing to do. A recall writes this
      // beside the `cancel_order` that has already brought the fleet home, and
      // as an order it would sit a turn doing nothing (bughunt 2026-10-26).
      if (found.system.id === op.targetId && found.system.controllerFactionId === op.factionId) {
        const note = `${fleetName(op.factionId, found.fleet)} is already at ${found.system.name}; no move is needed.`;
        notes.push(note);
        continue;
      }
      // A courier is its officer's passage: sending it sends them, alone.
      if (found.fleet.kind === 'courier' && found.fleet.commanderId) {
        op = { op: 'move_officer', factionId: op.factionId, officer: found.fleet.commanderId, targetId: op.targetId };
      }
    }
    // The fleets a force is drawn from, each taken whole first, when it is not
    // one fleet sailing whole (`adhocForcesAreFleets`).
    let drawnFrom: Fleet[] | null = null;
    if (op.op === 'issue_order' && op.fleet !== undefined) {
      const found = findFleet(state, op.factionId, op.fleet);
      if (typeof found === 'string') continue;
      const whole = Object.fromEntries(HULL_CLASSES.map((h) => [h, found.fleet.stack[h] ?? 0])) as Required<ShipStack>;
      const written = op.force;
      const part =
        adhocForcesAreFleets && path !== undefined && path !== 'bot' && written !== undefined && found.fleet.kind === 'line'
          ? typeof written === 'number'
            ? drawProportional(found.fleet.stack, written)
            : normaliseStack(Object.fromEntries(HULL_CLASSES.map((h) => [h, Math.min(written[h] ?? 0, whole[h])])) as ShipStack)
          : null;
      if (part && hullsIn(part) > 0 && hullsIn(part) < hullsIn(found.fleet.stack)) {
        // A force written smaller than the fleet it names is split off it and
        // sails as a fleet of its own; the rest stays. Drajk's reaction wrote
        // the 1st Pack with four and four, and six and six sailed, leaving
        // Vergesse empty (bughunt 2026-10-29).
        op = { ...op, originId: found.system.id, force: part };
        drawnFrom = [found.fleet];
        notes.push(say`${describeStack(part)} split from ${fleetName(op.factionId, found.fleet)} at ${found.system.name} to {move} as a {group} of its own.`);
      } else {
        op = { ...op, originId: found.system.id, force: whole };
        sailing = { id: found.fleet.id, kind: found.fleet.kind, number: found.fleet.number, name: found.fleet.name, detached: false, commanderId: found.fleet.commanderId };
        sailingWholePort = hullsIn(found.fleet.stack) === hullsAt(found.system, op.factionId);
      }
    }

    switch (op.op) {
      // Organising a power's own fleets — see `fleets.ts`. Nothing moves and
      // nobody else is touched, so the only guards are that the fleets are the
      // actor's and stand where the op says.
      case 'rename_fleet':
      case 'split_fleet':
      case 'merge_fleets':
      case 'assign_command':
      case 'relieve_command': {
        if (actor && actor !== op.factionId) {
          reject(raw, 'illegal_value', say`${actor} cannot organise the {groups} of ${op.factionId}.`);
          break;
        }
        const first = findFleet(state, op.factionId, op.op === 'merge_fleets' ? op.into : op.fleet);
        if (typeof first === 'string') {
          reject(raw, 'illegal_value', first);
          break;
        }
        const { fleet, system } = first;
        const was = fleetName(op.factionId, fleet);
        // A courier is an officer's own passage, raised and stood down with
        // them (`settleCouriers`): it is not split, merged or given another
        // commander. Renaming it is harmless.
        if (fleet.kind === 'courier' && op.op !== 'rename_fleet') {
          reject(raw, 'illegal_value', say`${was} is an officer's own passage, not a {group} to organise; give the officer command of a {group}, or send them on.`);
          break;
        }
        if (op.op === 'relieve_command') {
          const had = (state.commanders ?? []).find((c) => c.id === fleet.commanderId);
          fleet.commanderId = null;
          notes.push(had ? `${had.name} stands down from ${was}, and stays at ${system.name}.` : `${was} had no commander.`);
          break;
        }
        if (op.op === 'assign_command') {
          const officer =
            resolveCommander(state.commanders, op.officer, (c) => c.factionId === op.factionId && c.status === 'active') ??
            (state.commanders ?? []).find((c) => c.id === op.officer);
          if (!officer || officer.factionId !== op.factionId || officer.status !== 'active') {
            reject(raw, 'illegal_value', `No officer of ${nameFor(state, op.factionId)} in post answers to "${op.officer}".`);
            break;
          }
          if (officer.atSystemId !== system.id) {
            const where = officer.atSystemId ? `at ${state.systems.find((x) => x.id === officer.atSystemId)?.name}` : 'under way';
            reject(raw, 'illegal_value', say`${officer.name} is ${where}, not ${system.name}: an officer takes command where the {group} stands.`);
            break;
          }
          // One fleet each: a command held elsewhere is given up for this one.
          for (const x of state.systems) for (const f of x.fleets ?? []) if (f !== fleet && f.commanderId === officer.id) f.commanderId = null;
          const before = (state.commanders ?? []).find((c) => c.id === fleet.commanderId && c.id !== officer.id);
          fleet.commanderId = officer.id;
          notes.push(`${officer.name} takes command of ${was} at ${system.name}${before ? `; ${before.name} stands down and stays` : ''}.`);
          break;
        }
        if (op.op === 'rename_fleet') {
          const name = op.name.trim();
          fleet.name = name === '' ? null : name;
          notes.push(`${was} is now ${fleetName(op.factionId, fleet)}.`);
          break;
        }
        if (op.op === 'split_fleet') {
          const taken = normaliseStack(
            Object.fromEntries(HULL_CLASSES.map((h) => [h, Math.min(op.force[h] ?? 0, fleet.stack[h] ?? 0)])),
          );
          if (hullsIn(taken) === 0 || hullsIn(taken) === hullsIn(fleet.stack)) {
            reject(raw, 'illegal_value', say`A split takes some of ${was}'s {units} and leaves some: ${describeStack(fleet.stack)} stand in it.`);
            break;
          }
          fleet.stack = subtractStack(fleet.stack, taken);
          system.fleets!.push({ id: '', factionId: op.factionId, kind: 'line', number: 0, name: op.name?.trim() || null, stack: taken, commanderId: null });
          notes.push(`${describeStack(taken)} split from ${was} at ${system.name}.`);
          break;
        }
        const folded: string[] = [];
        for (const query of op.from) {
          const other = findFleet(state, op.factionId, query);
          if (typeof other === 'string') {
            reject(raw, 'illegal_value', other);
            continue;
          }
          if (other.fleet === fleet) continue;
          if (other.system !== system) {
            reject(raw, 'illegal_value', say`${fleetName(op.factionId, other.fleet)} is at ${other.system.name}, not ${system.name}: {groups} merge where they both stand.`);
            continue;
          }
          if (other.fleet.kind === 'courier') {
            reject(raw, 'illegal_value', `${fleetName(op.factionId, other.fleet)} is an officer's own passage; give the officer command of ${was} instead.`);
            continue;
          }
          fleet.stack = mergeStacks(fleet.stack, other.fleet.stack);
          other.fleet.stack = {};
          folded.push(fleetName(op.factionId, other.fleet));
        }
        system.fleets = system.fleets!.filter((f) => hullsIn(f.stack) > 0);
        if (folded.length > 0) notes.push(`${folded.join(' and ')} merged into ${was} at ${system.name}.`);
        break;
      }

      case 'move_officer': {
        if (actor && actor !== op.factionId) {
          reject(raw, 'illegal_value', `${actor} cannot send the officers of ${op.factionId}.`);
          break;
        }
        const officer =
          resolveCommander(state.commanders, op.officer, (c) => c.factionId === op.factionId && c.status === 'active') ??
          (state.commanders ?? []).find((c) => c.id === op.officer && c.factionId === op.factionId);
        if (!officer || officer.status !== 'active') {
          reject(raw, 'illegal_value', `No officer of ${nameFor(state, op.factionId)} in post answers to "${op.officer}".`);
          break;
        }
        if (!officer.atSystemId) {
          reject(raw, 'illegal_value', `${officer.name} is already under way.`);
          break;
        }
        const target = getSystem(state, op.targetId);
        if (!target) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.targetId}".`);
          break;
        }
        // Somewhere they can stand: a world their power holds, or where its ships are.
        if (target.controllerFactionId !== op.factionId && hullsAt(target, op.factionId) === 0) {
          reject(raw, 'illegal_value', say`${officer.name} travels alone only to a {node} ${nameFor(state, op.factionId)} holds or has {units_alt} at; ${target.name} is neither. Send them with a {group}.`);
          break;
        }
        const jumps = jumpsBetween(state.systems, officer.atSystemId, target.id);
        if (jumps === null || officer.atSystemId === target.id) {
          reject(raw, 'unreachable_target', `${officer.name} is at ${getSystem(state, officer.atSystemId)?.name}; there is no passage to ${target.name}.`);
          break;
        }
        const from = officer.atSystemId;
        // They sail their courier: a one-unit fleet of nominal weight, met and
        // fought on arrival like any other, and named for who it carries. It
        // keeps the name and number it stood under, where it had one.
        const standing = (getSystem(state, from)?.fleets ?? []).find((f) => f.kind === 'courier' && f.commanderId === officer.id);
        officer.atSystemId = null;
        const number = standing?.number || lowestFree(numbersInUse(state, op.factionId, 'courier'));
        state.pendingOrders.push(
          PendingOrderSchema.parse({
            id: mintOrderId(state),
            factionId: op.factionId,
            type: 'fleet_movement',
            originId: from,
            targetId: target.id,
            durationTurns: jumps,
            progress: 0,
            interruptible: true,
            officers: [officer.id],
            onInterrupt: 'cancel',
            visibility: [],
            label: `${officer.name}: passage to ${target.name}`,
            durationRationale: say`${jumps} {step}(s), travelling alone.`,
            path: shortestPath(state.systems, from, target.id) ?? [],
            force: { courier: 1 },
            fleet: {
              id: fleetIdFor(op.factionId, number, 'courier'),
              kind: 'courier',
              number,
              name: standing?.name ?? `${unitWord('courier')} of ${officer.name}`.slice(0, 60),
              detached: false,
              commanderId: officer.id,
            },
          }),
        );
        const note = `${officer.name} leaves ${getSystem(state, from)?.name} alone for ${target.name}, ${jumps} turn${jumps === 1 ? '' : 's'} away.`;
        notes.push(note);
        logEvent(state, 'order', note, op.factionId);
        break;
      }

      case 'cheat': {
        applyCheat(
          state, op.cheat, notes, (code, message) => reject(raw, code, message), uniqueFamilies,
          twoFixtures ? MAX_FIXTURES_PER_WORLD : 1, tenGivenNames,
        );
        break;
      }

      case 'transfer_control': {
        const sys = state.systems.find((s) => s.id === op.systemId);
        if (!sys) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.systemId}".`);
          break;
        }
        if (op.toFactionId !== null && !factionExists(op.toFactionId)) {
          reject(raw, 'unknown_faction', `No faction "${op.toFactionId}".`);
          break;
        }
        const from = sys.controllerFactionId ?? 'nobody';
        const priorHolder = sys.controllerFactionId;
        sys.controllerFactionId = op.toFactionId;
        const seatNote = onWorldChangesHands(state, sys, priorHolder, 'conquest', () => mintId(state, 'ast'));
        if (seatNote) notes.push(seatNote);
        notes.push(...assetsGoWithWorld(state, sys, op.toFactionId));
        logEvent(
          state,
          'order',
          `${sys.name} passes from ${from} to ${op.toFactionId ?? 'nobody'}. ${op.reason}`.trim(),
          op.toFactionId,
        );
        break;
      }

      case 'adjust_disposition': {
        const f = state.factions.find((x) => x.id === op.factionId);
        if (!f) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        if (!factionExists(op.towardFactionId)) {
          reject(raw, 'unknown_faction', `No faction "${op.towardFactionId}".`);
          break;
        }
        if (op.factionId === op.towardFactionId) {
          reject(raw, 'illegal_value', `A faction cannot hold a disposition toward itself.`);
          break;
        }
        // **You must be one of the two.** Either your opinion of them moved, or
        // theirs of you did — between them 621 of the 625 movements across
        // every saved campaign. The four that were neither are the hole:
        // `actor=ojjul` moving `freeworlds → meridian` and `vigil → meridian`
        // by −15 each in one turn — a power poisoning two others against a
        // third, free and permanent, and strictly better than the `sedition`
        // operative that costs 150 credits, a slot and an exposure roll.
        //
        // Scoped to a live actor, like the ownership guards on `deploy_agent`:
        // an actorless batch is an engine op or a journal written before the
        // guard existed, and those replay as they ran.
        if (narratedDisposition && actor !== undefined && op.factionId !== actor && op.towardFactionId !== actor) {
          reject(
            raw,
            'illegal_value',
            `${nameFor(state, actor)} cannot decide what ${nameFor(state, op.factionId)} thinks of ${nameFor(state, op.towardFactionId)}. Move your own standing, or theirs toward you.`,
          );
          break;
        }
        const before = f.disposition[op.towardFactionId] ?? 0;
        // Bounded like narrative credits: one narrated sentence could swing a
        // relationship four times further than repudiating a treaty does.
        let delta = op.delta;
        // Scoped to a live actor like the guard above: every NARRATED movement
        // carries one (a declaration, a reaction, an accord), and an actorless
        // batch is the engine or a test building a board, which may set a
        // relationship outright.
        if (narratedDisposition && actor !== undefined && Math.abs(delta) > MAX_NARRATIVE_DISPOSITION) {
          delta = Math.sign(delta) * MAX_NARRATIVE_DISPOSITION;
          const trimmed = `Trimmed a ${op.delta} swing in ${possessive(nameFor(state, op.factionId))} regard for ${nameFor(state, op.towardFactionId)} to ${delta}; no single act moves an opinion further.`;
          notes.push(trimmed);
          logEvent(state, 'clamp', trimmed, op.factionId);
        }
        if (narratedDisposition && narrationCapPerBatch && actor !== undefined) {
          const pair = `${op.factionId}>${op.towardFactionId}`;
          // An accord that signs a treaty between these two has paid them its
          // goodwill already; narrating more warmth on top paid twice
          // (playtest 2026-10-15, B11). A cooling still lands.
          if (delta > 0 && source === 'extraction' && treatyPairs.has([op.factionId, op.towardFactionId].sort().join('|'))) {
            const note = `The treaty's own goodwill is what ${nameFor(state, op.factionId)} takes from this accord; the narrated ${delta} more is not added.`;
            notes.push(note);
            logEvent(state, 'clamp', note, op.factionId);
            break;
          }
          // The cap belongs to the batch, as the credits cap does: saying the
          // same warmth twice is not twice the warmth.
          const moved = narratedMoved.get(pair) ?? 0;
          const room = Math.sign(delta) * MAX_NARRATIVE_DISPOSITION - moved;
          const allowed = delta > 0 ? Math.max(0, Math.min(delta, room)) : Math.min(0, Math.max(delta, room));
          if (allowed !== delta) {
            const note = `${possessive(nameFor(state, op.factionId))} regard for ${nameFor(state, op.towardFactionId)} has moved as far as one act moves it; ${delta - allowed} of this is not added.`;
            notes.push(note);
            logEvent(state, 'clamp', note, op.factionId);
            delta = allowed;
          }
          narratedMoved.set(pair, moved + delta);
        }
        const after = Math.max(-100, Math.min(100, before + delta));
        f.disposition[op.towardFactionId] = after;
        break;
      }

      case 'adjust_fleet': {
        // The mechanism, not a model's to write (journal version 23): a model
        // says what it means — build_ships, suborn_crews, scuttle_ships or a
        // fleet movement — and the reducer does the arithmetic. Every batch a
        // model or a bot writes carries an actor; one without is the engine or
        // a test setting a board, and keeps the mechanism.
        if (shipIntents && actor !== undefined && (source === 'model' || source === 'extraction')) {
          reject(
            raw,
            'reducer_only',
            say`${op.op} is the reducer's {unit_alt} arithmetic, not an order. Build {units} with build_{units_alt}, turn a rival's {crews} with suborn_{crews}, strike off your own with scuttle_{units_alt}, and move {units_alt} with a {group}_movement order. Losses in battle are the reducer's, when a {group} arrives.`,
          );
          break;
        }
        if (!factionExists(op.factionId)) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        // Hulls belonging to somebody else are not yours to delete. Taking a
        // rival's ships goes through `adjust_ships` (suborning: presence and a
        // guile-vs-resolve limit) or through combat; there is no path where a
        // narrative call simply erases another power's navy. `adjust_ships`
        // has been guarded this way since the suborn work — `adjust_fleet`
        // was not, and it is the *untargeted* op, which makes it strictly
        // worse: it draws from the victim's largest concentrations galaxy-wide.
        if (actor !== undefined && op.factionId !== actor && op.delta < 0) {
          reject(
            raw,
            'reducer_only',
            say`${actor} cannot destroy ${op.factionId}'s {units_alt} directly. Losses come from combat when a {group}_movement arrives, or from suborning {crews} with adjust_{units_alt}.`,
          );
          break;
        }
        // Ships have to exist somewhere. With no system named, new hulls
        // commission at the faction's most valuable holding and losses are
        // drawn from its largest concentrations — deterministic either way.
        const bases = fleetBases(state, op.factionId);
        if (bases.length === 0) {
          reject(raw, 'illegal_value', say`${op.factionId} holds no {node_alt} to base {units_alt} at.`);
          break;
        }
        // **No ground, no yards** — see `livesOffTheLanes`. `fleetBases` counts
        // a system where a faction merely has ships, which is correct for
        // drawing losses and wrong for building: it let any beaten power go on
        // commissioning hulls in a rival's orbit forever.
        if (op.delta > 0 && !canLayDownHulls(state, op.factionId)) {
          reject(raw, 'no_presence', noYardsMessage(state, op.factionId));
          break;
        }
        if (op.delta >= 0) {
          const home = bases[0]!;
          const key = `${op.factionId}:${op.hull}`;
          // Already on the board from an `adjust_ships` earlier in this batch:
          // this op is the same squadron described the other way round.
          const standing = placed.get(key) ?? 0;
          const counted = Math.min(op.delta, standing);
          if (counted > 0) placed.set(key, standing - counted);
          const fresh = op.delta - counted;
          if (fresh > 0) {
            addShipsAt(home, op.factionId, fresh, op.hull);
            const prior = commissioned.get(key);
            commissioned.set(
              key,
              prior && prior.at === home
                ? { count: prior.count + fresh, at: home }
                : { count: fresh, at: home },
            );
          }
        } else {
          let owed = -op.delta;
          for (const base of [...bases].sort(
            (a, b) => (hullsAt(b, op.factionId)) - (hullsAt(a, op.factionId)) || a.id.localeCompare(b.id),
          )) {
            if (owed <= 0) break;
            const here = hullsAt(base, op.factionId);
            const take = Math.min(here, owed);
            if (take <= 0) continue;
            setShipsAt(base, op.factionId, here - take);
            owed -= take;
          }
        }
        break;
      }

      case 'build_ships': {
        if (!factionExists(op.factionId)) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        if (actor !== undefined && op.factionId !== actor) {
          reject(raw, 'illegal_value', say`${actor} lays down {units} for itself, not for ${op.factionId}.`);
          break;
        }
        // **No ground, no yards** — see `livesOffTheLanes`.
        if (!canLayDownHulls(state, op.factionId)) {
          reject(raw, 'no_presence', noYardsMessage(state, op.factionId));
          break;
        }
        // Where the yards deliver: a world you hold, or one your ships already
        // stand over (a smuggler's yard is its orbit). Never a world you have
        // not reached — a fleet arrives by moving there.
        let yard: StarSystem | undefined;
        if (op.systemId !== undefined) {
          yard = state.systems.find((x) => x.id === op.systemId);
          if (!yard) {
            reject(raw, 'unknown_system', say`No {node_alt} "${op.systemId}".`);
            break;
          }
          if (yard.controllerFactionId !== op.factionId && hullsAt(yard, op.factionId) === 0) {
            reject(
              raw,
              'no_presence',
              say`${nameFor(state, op.factionId)} holds neither ${yard.name} nor any {units_alt} over it; {units} are delivered where its {works} can reach, and a {group} arrives by moving there.`,
            );
            break;
          }
        } else {
          yard = fleetBases(state, op.factionId).find((x) => x.controllerFactionId === op.factionId) ?? fleetBases(state, op.factionId)[0];
          if (!yard) {
            reject(raw, 'illegal_value', say`${op.factionId} holds no {node_alt} to base {units_alt} at.`);
            break;
          }
        }
        if (!yardQueue) {
          // Billed, and held to yard capacity, by `billConstruction` after the
          // batch: what is charged is what actually landed.
          addShipsAt(yard, op.factionId, op.count, op.hull);
          break;
        }
        layDown(yard, op.factionId, op.hull, op.count);
        break;
      }

      case 'scuttle_ships': {
        const host = state.systems.find((x) => x.id === op.systemId);
        if (!host) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.systemId}".`);
          break;
        }
        if (actor !== undefined && op.factionId !== actor) {
          reject(
            raw,
            'illegal_value',
            say`${actor} cannot strike off ${op.factionId}'s {units}. Another power's {units_alt} are lost in battle, when a {group} arrives, or turned with suborn_{crews}.`,
          );
          break;
        }
        const here = stackAt(host, op.factionId);
        if (hullsIn(here) === 0) {
          reject(raw, 'illegal_value', say`${nameFor(state, op.factionId)} has no {units_alt} at ${host.name}.`);
          break;
        }
        // The class named first, then the loss order — the cheapest hulls.
        const named = op.hull ? Math.min(op.count, here[op.hull] ?? 0) : 0;
        if (named > 0) setStackAt(host, op.factionId, subtractStack(here, { [op.hull!]: named }));
        if (op.count > named) takeShipsAt(host, op.factionId, op.count - named);
        // A batch that scuttles more than `MAX_SELF_INFLICTED_LOSS_FRACTION`
        // of a fleet is cut back by `capSelfInflictedLosses` afterwards.
        break;
      }

      case 'suborn_crews': {
        const host = state.systems.find((x) => x.id === op.systemId);
        if (!host) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.systemId}".`);
          break;
        }
        if (!factionExists(op.factionId) || !factionExists(op.fromFactionId)) {
          reject(raw, 'unknown_faction', `No faction "${factionExists(op.factionId) ? op.fromFactionId : op.factionId}".`);
          break;
        }
        const turner = op.factionId;
        const victimId = op.fromFactionId;
        if (actor !== undefined && turner !== actor) {
          reject(raw, 'illegal_value', say`${actor} turns {crews} for itself, not for ${turner}.`);
          break;
        }
        if (turner === victimId) {
          reject(raw, 'illegal_value', say`A power cannot suborn its own {crews}.`);
          break;
        }
        // Presence: ships here or a jump out, or an operative here.
        if (!canSubornAt(state, turner, op.systemId)) {
          reject(
            raw,
            'no_presence',
            say`${nameFor(state, turner)} has no {units_alt} at or next to ${host.name}, and no operative there; a {crew} cannot be talked into changing sides from further off.`,
          );
          break;
        }
        // How many will: the turner's guile against the victim's resolve.
        const limit = subornLimit(state, turner, victimId);
        if (limit <= 0) {
          reject(
            raw,
            'illegal_value',
            say`${possessive(nameFor(state, victimId))} {crews} will not be turned by ${nameFor(state, turner)} — their resolve is beyond its guile.`,
          );
          break;
        }
        // Against what this declaration has already turned, so a ceiling cannot
        // be multiplied by asking class by class.
        const key = `${turner}->${victimId}`;
        const room = Math.max(0, limit - (subornedThisBatch.get(key) ?? 0));
        let want = op.count;
        if (room <= 0) {
          const note = say`${nameFor(state, turner)} has already turned its ${limit} ${nameFor(state, victimId)} {crews} with this declaration; the rest will not be moved.`;
          notes.push(note);
          logEvent(state, 'system', note, turner);
          break;
        }
        if (want > room) {
          const note = say`${nameFor(state, turner)} could only talk ${room} of ${want} ${nameFor(state, victimId)} {units} into changing sides.`;
          notes.push(note);
          logEvent(state, 'system', note, turner);
          want = room;
        }
        // Which of their ships defect is not the suborner's choice: the loss
        // order, cheapest first. They change flag where they stand.
        const before = stackAt(host, victimId);
        takeShipsAt(host, victimId, want);
        const turned = subtractStack(before, stackAt(host, victimId));
        const taken = hullsIn(turned);
        if (taken === 0) {
          reject(raw, 'illegal_value', say`${nameFor(state, victimId)} has no {units_alt} at ${host.name} to turn.`);
          break;
        }
        addStackAt(host, turner, turned);
        subornedThisBatch.set(key, (subornedThisBatch.get(key) ?? 0) + taken);
        // Bought, not captured: billed by the ton after the batch, and occupying
        // no berth — they sail over rather than using anybody's slipway.
        changedFlag.set(turner, (changedFlag.get(turner) ?? 0) + tonsIn(turned));
        // An act of statecraft, priced in standing.
        const victim = state.factions.find((f) => f.id === victimId);
        if (victim) {
          victim.disposition[turner] = Math.max(-100, (victim.disposition[turner] ?? 0) - SUBORN_DISPOSITION_COST * taken);
        }
        for (const witness of state.factions) {
          if (witness.id === turner || witness.id === victimId) continue;
          witness.disposition[turner] = Math.max(-100, (witness.disposition[turner] ?? 0) - SUBORN_REPUTATION_COST);
        }
        const note = say`${nameFor(state, turner)} turns ${taken} ${nameFor(state, victimId)} {unit}${taken === 1 ? '' : 's'} at ${host.name} without a shot fired.`;
        notes.push(note);
        logEvent(state, 'diplomacy', note, turner);
        break;
      }

      case 'adjust_credits': {
        credit(raw, op.factionId, op.delta);
        break;
      }

      // Money moves between two powers: the payer's debit and the payee's
      // credit, through the one money path. On a declaration the payer is the
      // actor; across a table either party may pay, because the transcript is
      // where the payer agreed. Nothing here credits the power paying.
      case 'pay': {
        if (actor !== undefined && source !== 'extraction' && op.factionId !== actor) {
          reject(raw, 'illegal_value', `${nameFor(state, actor)} pays out of its own treasury, not ${nameFor(state, op.factionId)}'s.`);
          break;
        }
        if (op.to === op.factionId) {
          reject(raw, 'illegal_value', 'A power cannot pay itself.');
          break;
        }
        if (!factionExists(op.to)) {
          reject(raw, 'unknown_faction', `No faction "${op.to}".`);
          break;
        }
        credit(raw, op.factionId, -op.amount);
        credit(raw, op.to, op.amount);
        break;
      }

      // An influence check that worked: how `whom` sees the actor moves, by an
      // amount the engine read off the roll (intent-ops §3). A model never
      // sizes it, so one without an amount was not rolled for.
      case 'sway': {
        if (actor !== undefined && op.factionId !== actor) {
          reject(raw, 'illegal_value', `${nameFor(state, actor)} sways others toward itself, not toward ${nameFor(state, op.factionId)}.`);
          break;
        }
        if (!factionExists(op.whom) || op.whom === op.factionId) {
          reject(raw, 'unknown_faction', `No other faction "${op.whom}".`);
          break;
        }
        if (op.amount === undefined) {
          reject(raw, 'illegal_value', 'A sway is sized by an influence check that worked, and this one was not rolled for.');
          break;
        }
        moveRegard(state, op.whom, op.factionId, op.amount);
        break;
      }

      // A reacting power's own view of another, for a reason from a closed
      // list, at the table's price (`REGARD_BECAUSE`).
      case 'regard': {
        // An accord speaks for both parties at the table, so either view may
        // move — the actor's of them, or theirs of the actor (§8).
        const onAccord = pricedWarmth && path === 'accord';
        if (actor !== undefined && op.factionId !== actor && !(onAccord && op.toward === actor)) {
          reject(
            raw,
            'illegal_value',
            onAccord
              ? `${nameFor(state, actor)} cannot decide what ${nameFor(state, op.factionId)} thinks of ${nameFor(state, op.toward)}. Move your own standing, or theirs toward you.`
              : `${nameFor(state, actor)} answers for its own view of others, not ${nameFor(state, op.factionId)}'s.`,
          );
          break;
        }
        if (!factionExists(op.toward) || op.toward === op.factionId) {
          reject(raw, 'unknown_faction', `No other faction "${op.toward}".`);
          break;
        }
        const delta = REGARD_BECAUSE[op.because];
        if (onAccord) {
          // Priced, not narrated (§8). Each left-out case is said, never
          // rejected: the accord's terms are what it is for, and a warmth
          // written twice should not sink them.
          const who = `${possessive(nameFor(state, op.factionId))} regard for ${nameFor(state, op.toward)}`;
          let left: string | null = null;
          if (op.because === 'aid') left = `${who} is not moved by "aid" in an accord: aid is what a gift or a payment buys.`;
          else if (delta > 0 && !agreedBesidesWarmth) left = `${who} is not warmed: the conversation agreed nothing.`;
          else if (delta > 0 && treatyPairs.has([op.factionId, op.toward].sort().join('|')))
            left = `The treaty's own goodwill is what ${who.replace(/'s regard for .*/, '')} takes from this accord; the warmth written beside it is not added.`;
          else if (regardedThisAccord.has(`${op.factionId}>${op.toward}`)) left = `${who} has moved once for this accord; a second reason is not added.`;
          if (left !== null) {
            notes.push(left);
            logEvent(state, 'clamp', left, op.factionId);
            break;
          }
          regardedThisAccord.add(`${op.factionId}>${op.toward}`);
        }
        moveRegard(state, op.factionId, op.toward, delta);
        break;
      }

      // Credits given, which buy the receiver's regard at a published rate.
      case 'gift': {
        if (actor !== undefined && op.factionId !== actor) {
          reject(raw, 'illegal_value', `${nameFor(state, actor)} gives out of its own treasury, not ${nameFor(state, op.factionId)}'s.`);
          break;
        }
        if (!factionExists(op.to) || op.to === op.factionId) {
          reject(raw, 'unknown_faction', `No other faction "${op.to}".`);
          break;
        }
        credit(raw, op.factionId, -op.amount);
        credit(raw, op.to, op.amount);
        moveRegard(state, op.to, op.factionId, giftRegard(Math.min(op.amount, MAX_NARRATIVE_CREDITS)));
        recordAct('gift_given', op.factionId, [op.to]);
        break;
      }

      // Money out of the actor's treasury to nobody on the board: a bribe, a
      // hire, materials. The cost of an attempt.
      case 'spend': {
        if (actor !== undefined && op.factionId !== actor) {
          reject(raw, 'illegal_value', `${nameFor(state, actor)} spends its own money, not ${nameFor(state, op.factionId)}'s.`);
          break;
        }
        credit(raw, op.factionId, -op.amount);
        break;
      }

      case 'adjust_dissent': {
        const f = state.factions.find((x) => x.id === op.factionId);
        if (!f) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        // Dissent is a power's relationship with its OWN institutions, and it
        // is worth `MAX_DISSENT_PENALTY` off every stat at the top — the
        // largest debuff in the game. Unguarded, one batch could set a rival to
        // 100 with no roll, no presence and no cost, which is both the cheapest
        // hostile act available and a straight bypass of the agent route that
        // exists to do exactly this for credits, at risk, under a cap.
        if (actor !== undefined && op.factionId !== actor) {
          reject(
            raw,
            'illegal_value',
            `${actor} cannot move ${op.factionId}'s internal dissent. Turning a rival's institutions against it is an operative's work — deploy an agent on a subversion mission with a stat_debuff effect.`,
          );
          break;
        }
        // Raising your own costs nothing to allow: nothing needs protecting
        // from a faction choosing to be less governable. LOWERING it is the
        // exploit — without this, the same call that earns a refusal can erase
        // the penalty it just earned, and the whole mechanic becomes optional.
        // Standing is repaired by governing in character while `DISSENT_DECAY`
        // does its work, which is the pace the number was tuned for.
        if (actor !== undefined && op.delta < 0) {
          reject(
            raw,
            'illegal_value',
            `Dissent cannot be talked down. It falls ${DISSENT_DECAY} a turn on its own, and only by governing in character; ${f.name} is at ${f.dissent}/100.`,
          );
          break;
        }
        const wasDissent = f.dissent;
        f.dissent = Math.max(0, Math.min(100, f.dissent + op.delta));
        // Dissent movements were not logged at all. Only the drift trigger
        // wrote a line, so a refusal (+8) and a compulsion breach (+15) left no
        // record — a playtest went 25 -> 28 -> 45 -> 69 with the log accounting
        // for +9 of it, for the mechanic this project calls the most successful
        // in the build. A number the engine changes and nobody can audit is the
        // same defect as a check nobody can audit.
        if (f.dissent !== wasDissent) {
          // The reason is often the line a refused order would have crossed,
          // which is nobody else's news (playtest 2026-10-15, B7).
          logEvent(
            state,
            'system',
            `${f.name}: dissent ${wasDissent} -> ${f.dissent}/100 (${op.delta >= 0 ? '+' : ''}${op.delta}). ${asSentence(op.reason)}`.trim(),
            f.id,
            privateDissent ? [f.id] : null,
          );
        }
        break;
      }

      case 'set_doctrine': {
        const f = state.factions.find((x) => x.id === op.factionId);
        if (!f) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        // A power's character is its own. Rewriting a rival's doctrine reaches
        // straight into the persona its diplomacy and reactions are built from,
        // which is the same hazard `deploy_agent` validates its owner against.
        // `actor === undefined` means an engine op or a journal written before
        // this guard, and those replay exactly as they originally ran.
        if (actor !== undefined && op.factionId !== actor) {
          reject(
            raw,
            'illegal_value',
            `${actor} cannot rewrite ${op.factionId}'s doctrine. A power changes its own posture, and pays its own institutions for it.`,
          );
          break;
        }
        if (actor !== undefined && f.dissent >= DOCTRINE_CHANGE_DISSENT_CEILING) {
          reject(
            raw,
            'doctrine_refusal',
            `${f.name} sits at ${f.dissent} dissent. Institutions this far past trusting their leadership will not be redefined by it — govern in character until dissent falls below ${DOCTRINE_CHANGE_DISSENT_CEILING}.`,
          );
          break;
        }

        // Priced per axis actually moved. Restating the same posture in new
        // words costs nothing, so a model cannot farm dissent — or dodge it by
        // splitting one turn across several ops.
        const changed: string[] = [];
        let cost = 0;
        if (op.doctrine !== f.doctrine) {
          cost += DOCTRINE_TEXT_DISSENT;
          changed.push('a new statement of posture');
        }
        if (op.warEthic && op.warEthic !== f.warEthic) {
          changed.push(`war ${f.warEthic} -> ${op.warEthic}`);
          f.warEthic = op.warEthic;
          cost += DOCTRINE_ETHIC_DISSENT;
        }
        if (op.tradeEthic && op.tradeEthic !== f.tradeEthic) {
          changed.push(`trade ${f.tradeEthic} -> ${op.tradeEthic}`);
          f.tradeEthic = op.tradeEthic;
          cost += DOCTRINE_ETHIC_DISSENT;
        }
        f.doctrine = op.doctrine;

        if (actor !== undefined && cost > 0) {
          f.dissent = Math.max(0, Math.min(100, f.dissent + cost));
          const note = `${f.name} changes course (${changed.join('; ')}). Dissent +${cost}, now ${f.dissent}/100.`;
          notes.push(note);
          logEvent(state, 'system', note, f.id);
        }
        break;
      }

      case 'create_asset': {
        // A promissory note is issued by the power that honours it, and every
        // power already holds its own. One minted here would carry no terms and
        // read on a shelf exactly like the real thing.
        if (op.kind === NOTE_ASSET_KIND) {
          reject(
            raw,
            'illegal_value',
            'A promissory note is issued by the power that will honour it, and every power already holds its own. Hand that one over (transfer_asset), or play one you hold (play_note).',
          );
          break;
        }
        // An asset is the OUTCOME OF AN ATTEMPT, never a thing declared into
        // existence. A player who says "I sell Meridian a hundred tons of rare
        // ore" has not made the ore; the arbiter redirects that to an attempt,
        // and `boundPayloadsToOutcome` strips this op when the attempt failed.
        //
        // Refused from an accord because a conversation trades what exists and
        // cannot conjure what does not — the mirror of `transfer_asset`, which
        // is reachable there precisely because it moves something real.
        //
        // ONE exception, and it is not a loosening of that rule but an
        // application of it: a **dossier** is the paper rather than the
        // knowledge, and the knowledge was already the seller's, free, and
        // disclosable in the channel by simply typing it. So nothing is
        // conjured — the conversation supplies the substance and the accord
        // makes the record. See `DOSSIER_KIND`.
        const isDossier = op.kind === DOSSIER_KIND;
        if (source === 'extraction' && !isDossier) {
          reject(
            raw,
            'declared_only',
            `An accord can trade a thing that exists; it cannot bring one into being. Whatever produced this — a sweep, a survey, a seizure — is an action to attempt on your own turn. (The one exception is a "${DOSSIER_KIND}": a file compiled out of what was said here.)`,
          );
          break;
        }
        if (!factionExists(op.heldBy)) {
          reject(raw, 'unknown_faction', `No faction "${op.heldBy}".`);
          break;
        }
        // You cannot survey ore into somebody else's warehouse — except across
        // a table, where the other party said in its own voice that it holds
        // the file and is selling it. That consent is the whole reason
        // extraction exists, and it is the same argument that makes
        // `transfer_asset` reachable there and nowhere else.
        if (actor !== undefined && op.heldBy !== actor && !(source === 'extraction' && isDossier)) {
          reject(
            raw,
            'illegal_value',
            `${actor} cannot put something into ${op.heldBy}'s hands by declaring it. Take it, make it, or trade for it.`,
          );
          break;
        }
        if (op.atSystemId !== null && !state.systems.some((x) => x.id === op.atSystemId)) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.atSystemId}".`);
          break;
        }
        // A fixture with no world is a contradiction, and a yield with no world
        // is worse: an income stream nobody can raid, blockade or conquer. Both
        // of the new fields are ways of saying "this thing is somewhere", so
        // neither means anything without the somewhere.
        // The catalogue fills in what the call did not say, and CORRECTS the two
        // fields whose being wrong quietly breaks a later trade. The model is
        // good at judging that a thing was taken and unreliable at remembering
        // whether that kind of thing splits — the same division of labour as
        // `classifyPrinciple`, where it names the line and code does the lookup.
        //
        // `divisible` and `uses` are forced, because a prisoner haul that will
        // not divide cannot be ransomed in lots and an instrument with no
        // `uses` is exercisable forever, which is the bug this shipped for.
        // Everything else is a default: an open slug stays open, and a survey
        // that brings back something nobody enumerated still works.
        // **One record per person.** A person already on a roster — a notable,
        // an officer, an operative, living or not — is acted on through their
        // record, never minted again as a new asset: a playtest moved a
        // kidnapped notable by questioning him out of play and creating a
        // generic prisoner with his name (2026-10-16). Family names are never
        // reused in a campaign, so one in the text of a single person is that
        // person. An anonymous haul that mentions a name is not a person.
        if (oneRecordPerPerson && PEOPLE_KINDS.has(op.kind) && op.quantity === 1) {
          const named = personOnRoster(state, op.text);
          if (named) {
            reject(
              raw,
              'illegal_value',
              `${named} already has a record in this campaign. Act on that person — take them, hold them, decide their fate — rather than making them again.`,
            );
            break;
          }
        }
        const shape = archetypeFor(op.kind);
        const stated = (field: string): boolean =>
          typeof raw === 'object' && raw !== null && field in (raw as Record<string, unknown>);
        let divisible = op.divisible;
        let uses = op.uses;
        let speculative = op.speculative;
        let portable = op.portable;
        let yielded = op.yield;
        if (shape) {
          if (divisible !== shape.divisible && stated('divisible')) {
            notes.push(
              `A ${op.kind} ${shape.divisible ? 'comes in lots' : 'is one thing'}; recorded that way.`,
            );
          }
          divisible = shape.divisible;
          uses = shape.uses;
          if (!stated('speculative')) speculative = shape.speculative;
          if (shape.fixture) portable = false;
        }

        // **A fixture that moves a stat is built, not declared into being.**
        // It used to arrive here — instant, free, and with no window in which
        // anybody could stop it — which made it the only permanent compounding
        // thing in the game with no price at all. It is a construction
        // programme now: `issue_order` carrying `found_fixture`, paid at issue,
        // held to a category floor, bound to the check it was attempted on and
        // to the ground it stands on. One way in, so one set of rules.
        //
        // Refused on the archetype AND on the yield: a named fixture kind is the
        // obvious route, and a portable thing carrying a stat yield would reach
        // `fixtureBonus` just the same and walk around every guard the
        // programme applies.
        if (shape?.modifies !== undefined || (yielded !== null && yielded.kind === 'stat')) {
          reject(
            raw,
            'illegal_value',
            say`A ${assetKindWord(op.kind)} is raised, not found: issue a construction_infrastructure, industrial_conversion or retooling order carrying onComplete { kind: 'found_fixture', fixtureKind } at a {node} you hold whose ground supports it.`,
          );
          break;
        }

        // A dossier has no location, so it can carry neither of the two fields
        // that need one. Settled here rather than by rejecting, since both are
        // meaningless on a file rather than wrong.
        if (isDossier && (yielded !== null || portable === false)) {
          notes.push(`A ${DOSSIER_KIND} is paper: it stands nowhere and produces nothing.`);
        }
        // Read off the RESOLVED shape rather than the raw op, because the
        // catalogue is what decides that an `exchange` is a fixture. Checking
        // `op.portable` here let a fixture archetype skip both this and the
        // presence guard below and land on ground its owner had never reached.
        if (!isDossier && (portable === false || yielded !== null) && op.atSystemId === null) {
          reject(
            raw,
            'illegal_value',
            portable === false
              ? 'A thing that cannot be moved has to be somewhere. Give it an `atSystemId`, or make it portable.'
              : say`A thing that produces has to produce somewhere — set \`atSystemId\` to the {node} it stands on, so it can be taken.`,
          );
          break;
        }
        // And you can only put a thing where you stand. The same line
        // interdiction, suborning and a works payload draw.
        //
        // **It covered fixtures and producers only, and the hole was the
        // ordinary haul.** `atSystemId` is what makes an asset losable — it
        // says the thing is standing on that world — so it is exactly as much
        // a claim on ground for a crate of prisoners as for a mine. Measured in
        // a playtest: a declaration ordering an attack on Threx created "6 crew
        // who laid down arms" AT Threx on the spot, a turn before the fleet
        // arrived and the landing was fought. Had the landing failed the
        // prisoners would have been held anyway.
        //
        // A fleet under way is in `order.force` and not in `system.ships`, so
        // this is precisely the case it catches: an attacker in transit stands
        // nowhere, and the spoils of a battle are the reducer's to create once
        // the battle has happened. Winning first and recording it afterwards is
        // one extra turn and the whole difference between a prize and a wish.
        const site = op.atSystemId && !isDossier
          ? state.systems.find((x) => x.id === op.atSystemId)!
          : undefined;
        if (
          site &&
          (spoilsNeedPresence || portable === false || yielded !== null) &&
          site.controllerFactionId !== op.heldBy &&
          hullsAt(site, op.heldBy) === 0
        ) {
          reject(
            raw,
            'no_presence',
            say`${nameFor(state, op.heldBy)} neither holds ${site.name} nor has {units_alt} there; a thing that stands on a {node} needs the {node}, or at least a {group} over it.`,
          );
          break;
        }
        // The one part of an asset that is money rather than a claim is the one
        // part that needs a ceiling. Trimmed rather than rejected — the works
        // are still real at a smaller number, the same shape as
        // `MAX_COMMITMENT_INCOME` and `billConstruction`. Only the paying
        // direction: nothing needs protecting from a power agreeing to pay.
        let assetYield = isDossier ? null : yielded;
        if (assetYield?.kind === 'credits' && assetYield.perTurn > MAX_ASSET_YIELD) {
          notes.push(
            `${op.text} would pay ${assetYield.perTurn} a turn; trimmed to ${MAX_ASSET_YIELD}.`,
          );
          assetYield = { ...assetYield, perTurn: MAX_ASSET_YIELD };
        }
        if (assetYield?.kind === 'dissent') {
          const clamped = Math.max(
            -MAX_ASSET_DISSENT,
            Math.min(MAX_ASSET_DISSENT, assetYield.perTurn),
          );
          if (clamped !== assetYield.perTurn) {
            notes.push(
              `${op.text} would move dissent ${assetYield.perTurn} a turn; institutions do not turn that fast — trimmed to ${clamped}.`,
            );
            assetYield = { ...assetYield, perTurn: clamped };
          }
        }
        if (assetYield?.kind === 'asset') {
          assetYield = {
            ...assetYield,
            valuePerUnit: Object.fromEntries(
              Object.entries(assetYield.valuePerUnit).filter(([id]) => factionExists(id)),
            ),
          };
        }
        // EXACTLY ONE of the two value fields survives, so there is never a
        // second opinion about what a thing is worth. Both are trimmed to the
        // powers that exist: a price quoted for a faction nobody has is not a
        // price, it is noise in a document two personas are about to bargain
        // over. A band written backwards is straightened rather than rejected.
        const realFactions = <T>(rec: Record<string, T>): Record<string, T> =>
          Object.fromEntries(Object.entries(rec).filter(([id]) => factionExists(id)));
        const flatValue = speculative ? {} : realFactions(op.valuePerUnit);
        const bandValue = speculative
          ? Object.fromEntries(
              Object.entries(realFactions(op.valueRange)).map(([id, b]) => [
                id,
                { min: Math.min(b.min, b.max), max: Math.max(b.min, b.max) },
              ]),
            )
          : {};

        const asset = {
          id: mintId(state, 'ast'),
          kind: op.kind,
          text: op.text,
          heldBy: op.heldBy,
          quantity: op.quantity,
          unit: shape && !stated('unit') ? assetUnit(shape.kind) : op.unit,
          // A file is one file. Forced rather than trusted, because atomicity
          // is what keeps a dossier simple: no half a file, so no question
          // about how value divides, so no decay model and no lineage.
          divisible: isDossier ? false : divisible,
          valuePerUnit: flatValue,
          speculative,
          valueRange: bandValue,
          uses: isDossier ? null : uses,
          // And a record of a conversation is not standing on a world to be
          // taken with it.
          atSystemId: isDossier ? null : op.atSystemId,
          portable: isDossier ? true : portable,
          yield: assetYield,
          acquiredTurn: state.turn,
          commanderId: null,
          agentId: null,
        };
        state.assets.push(asset);
        const note = `${nameFor(state, op.heldBy)} holds ${op.quantity} ${op.unit}: ${op.text}`;
        notes.push(note);
        // Visible to the holder alone. What you are sitting on is exactly the
        // sort of thing a rival should have to find out.
        logEvent(state, 'system', note, op.heldBy, [op.heldBy]);
        break;
      }

      case 'consume_asset': {
        const asset = state.assets.find((a) => a.id === op.assetId);
        if (!asset) {
          reject(raw, 'unknown_asset', `No asset "${op.assetId}".`);
          break;
        }
        if (actor !== undefined && asset.heldBy !== actor) {
          reject(
            raw,
            'illegal_value',
            `${asset.text} is ${asset.heldBy}'s to spend, not ${actor}'s.`,
          );
          break;
        }
        // A note is called in, not spent: burning one would throw away a
        // favour its issuer can never give again, and spending it is what
        // `play_note` is for.
        if (isNote(asset)) {
          reject(
            raw,
            'illegal_value',
            `${asset.text} is a promissory note: it is played (play_note), not spent.`,
          );
          break;
        }
        // You cannot burn what you have to give back.
        const borrowed = assetOnLoan(state.loans ?? [], asset.id);
        if (borrowed) {
          reject(
            raw,
            'illegal_value',
            `${asset.text} is ${nameFor(state, borrowed.lenderFactionId)}'s, held on loan. Return it or buy it; do not spend it.`,
          );
          break;
        }
        // **Spending a prisoner is interrogating them**, and what it makes is
        // paper. That is the one shape this could take without becoming the
        // operative mechanic at none of its cost: a `dossier` is proof and
        // leverage and grants **no visibility at all**, because the fog is a
        // snapshot rather than a memory and a power that wants to see what a
        // rival is building buys an operative. A prisoner who granted
        // `watchedSystems` would be sight with no upkeep, no cap and nothing to
        // burn.
        //
        // It costs their ransom to do it, which is the decision: what they know
        // is worth having once, and they are worth more alive to the power that
        // wants them back. The file is worth a fraction of the person, and only
        // to the power that took them — nobody else was in the room.
        // A person is not spent. Their fate is a choice of its own
        // (`decide_fate`), so a model that means "move them" cannot write
        // "question them out of play" by reaching for the generic verb — which
        // is how a playtest destroyed a notable (2026-10-16). Journal 22.
        const isPerson = asset.commanderId !== null || asset.agentId !== null || !!asset.notableId;
        // An anonymous, divisible haul of crews is still spent in lots; one
        // person is not.
        if (oneRecordPerPerson && (isPerson || (PEOPLE_KINDS.has(asset.kind) && !asset.divisible))) {
          reject(
            raw,
            'illegal_value',
            `${asset.text} is a person, or people: decide their fate (decide_fate: interrogate, release, execute or relocate) rather than spending them.`,
          );
          break;
        }
        if (isPerson) {
          const refused = interrogatePerson(state, asset, notes, peopleStanding);
          if (refused) reject(raw, 'illegal_value', refused);
          break;
        }

        // An INSTRUMENT is played and ordinary stuff is spent, and which
        // counter moves is a property of the thing rather than of the op — a
        // writ is one writ however many times it is worth playing.
        const instrument = asset.uses !== null;
        const have = instrument ? asset.uses! : asset.quantity;
        const spent = Math.min(op.quantity, have);
        const left = have - spent;
        if (instrument) asset.uses = left === 0 ? 1 : left;
        else asset.quantity = left === 0 ? 1 : left;
        if (left === 0) {
          state.assets = state.assets.filter((a) => a.id !== asset.id);
        }
        // Named by kind, its own sentence beside it: "the last of Sorted hull
        // plate … underwritten. Salvage stock fed …" ran two sentences together.
        const what = `its ${assetKindWord(asset.kind)} (${asset.text.replace(/[.\s]+$/, '')})`;
        const note = left === 0
          ? `${nameFor(state, asset.heldBy)} spends the last of ${what}. ${op.reason}`.trim()
          : `${nameFor(state, asset.heldBy)} spends ${instrument ? `${spent} of its plays` : countOf(spent, asset.unit)} of ${what}; ${left} left. ${op.reason}`.trim();
        notes.push(note);
        logEvent(state, 'system', note, asset.heldBy, [asset.heldBy]);
        break;
      }

      case 'relocate_asset': {
        const asset = state.assets.find((a) => a.id === op.assetId);
        if (!asset) {
          reject(raw, 'unknown_asset', `No asset "${op.assetId}".`);
          break;
        }
        if (actor !== undefined && asset.heldBy !== actor) {
          reject(raw, 'illegal_value', `${asset.text} is held by ${nameFor(state, asset.heldBy)}, not by ${nameFor(state, actor)}.`);
          break;
        }
        const person = asset.commanderId !== null || asset.agentId !== null || !!asset.notableId || PEOPLE_KINDS.has(asset.kind);
        if (person) {
          reject(raw, 'illegal_value', `${asset.text} is a person, or people: move them with decide_fate (relocate).`);
          break;
        }
        if (!asset.portable || asset.atSystemId === null) {
          reject(raw, 'illegal_value', `${asset.text} ${asset.portable ? say`stands on no {node} to be moved from` : say`is part of the {node} it stands on, and goes only with that {node}`}.`);
          break;
        }
        const borrowed = assetOnLoan(state.loans ?? [], asset.id);
        if (borrowed) {
          reject(raw, 'illegal_value', `${asset.text} is ${nameFor(state, borrowed.lenderFactionId)}'s, held on loan.`);
          break;
        }
        const to = state.systems.find((x) => x.id === op.toSystemId);
        if (!to) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.toSystemId}".`);
          break;
        }
        if (!heldPathBetween(state, asset.heldBy, asset.atSystemId, to.id)) {
          reject(
            raw,
            'unreachable_target',
            say`${asset.text} moves only between {nodes} ${nameFor(state, asset.heldBy)} holds, by a road through its own {territory}, and there is none to ${to.name}.`,
          );
          break;
        }
        asset.atSystemId = to.id;
        const note = `${nameFor(state, asset.heldBy)} moves ${asset.text} to ${to.name}.`;
        notes.push(note);
        logEvent(state, 'system', note, asset.heldBy, [asset.heldBy]);
        break;
      }

      case 'decide_fate': {
        // What becomes of a person held, as one named choice. Each fate is
        // priced and checked here, so none of them is a side effect of a verb
        // that meant something else.
        const asset = state.assets.find((a) => a.id === op.assetId);
        if (!asset) {
          reject(raw, 'unknown_asset', `No asset "${op.assetId}".`);
          break;
        }
        if (actor !== undefined && asset.heldBy !== actor) {
          reject(raw, 'illegal_value', `${asset.text} is held by ${nameFor(state, asset.heldBy)}, not by ${nameFor(state, actor)}.`);
          break;
        }
        const recorded = asset.commanderId !== null || asset.agentId !== null || !!asset.notableId;
        if (!recorded && !PEOPLE_KINDS.has(asset.kind)) {
          reject(raw, 'illegal_value', `${asset.text} is not a person. A thing is spent with consume_asset, or moved with relocate_asset.`);
          break;
        }
        const borrowed = assetOnLoan(state.loans ?? [], asset.id);
        if (borrowed) {
          reject(raw, 'illegal_value', `${asset.text} is ${nameFor(state, borrowed.lenderFactionId)}'s, held on loan, and not yours to decide.`);
          break;
        }
        const holder = asset.heldBy;
        const theirs = personsPower(state, asset);
        const who = (() => {
          const c = (state.commanders ?? []).find((x) => x.id === asset.commanderId);
          const a = (state.agents ?? []).find((x) => x.id === asset.agentId);
          return c?.name || a?.name || notableById(state, asset.notableId)?.name || asset.text;
        })();
        if (theirs === holder && op.fate !== 'relocate') {
          reject(raw, 'illegal_value', `${who} is one of yours. Bring them home and they go back on your Lists.`);
          break;
        }

        if (op.fate === 'interrogate') {
          if (recorded) {
            const refused = interrogatePerson(state, asset, notes, peopleStanding);
            if (refused) reject(raw, 'illegal_value', refused);
            break;
          }
          // Somebody with no roster record: the file is worth a share of what
          // the keenest buyer would have paid for them.
          const best = Math.max(0, ...Object.values(asset.valuePerUnit ?? {}));
          state.assets = state.assets.filter((a) => a.id !== asset.id);
          state.assets.push(AssetSchema.parse({
            id: mintId(state, 'ast'),
            kind: DOSSIER_KIND,
            text: `What ${asset.text} gave up under questioning`,
            heldBy: holder,
            quantity: 1,
            unit: 'file',
            divisible: false,
            valuePerUnit: { [holder]: Math.round(INTERROGATION_SHARE * best) },
            atSystemId: null,
            portable: true,
            acquiredTurn: state.turn,
          }));
          const note = `${nameFor(state, holder)} questions ${asset.text} and files what they gave up.`;
          notes.push(note);
          logEvent(state, 'narrative', note, holder, [holder]);
          break;
        }

        if (op.fate === 'release' || op.fate === 'relocate') {
          const ward = wardsStay ? wardRefusal(state, asset, op.fate === 'release' ? 'released' : 'moved') : null;
          if (ward) {
            reject(raw, 'illegal_value', ward);
            break;
          }
        }

        if (op.fate === 'release') {
          if (theirs) {
            // Home: the existing round trip, which puts them back on their own
            // power's Lists and pays the repatriation goodwill.
            if (peopleStanding) regardForHandover(state, asset, holder, theirs);
            asset.heldBy = theirs;
            const note = `${nameFor(state, holder)} releases ${who} to ${nameFor(state, theirs)}.`;
            notes.push(note);
            logEvent(state, 'narrative', note, holder, [holder, theirs]);
          } else {
            state.assets = state.assets.filter((a) => a.id !== asset.id);
            // Named by count and kind, its own sentence beside it: "lets Crews
            // off hulls … held under guard at Arkane Prime. go." (bughunt 2026-10-28).
            const note = `${nameFor(state, holder)} lets ${countOf(asset.quantity, asset.unit)} of ${assetKindWord(asset.kind)} go (${asset.text.replace(/[.\s]+$/, '')}).`;
            notes.push(note);
            logEvent(state, 'narrative', note, holder, [holder]);
          }
          break;
        }

        if (op.fate === 'execute') {
          state.assets = state.assets.filter((a) => a.id !== asset.id);
          const officer = (state.commanders ?? []).find((c) => c.id === asset.commanderId);
          if (officer) officer.status = 'lost';
          if (asset.agentId !== null) state.agents = (state.agents ?? []).filter((a) => a.id !== asset.agentId);
          const notable = notableById(state, asset.notableId);
          if (notable) {
            const betrayed = marriageOf(state, notable.id);
            if (betrayed) notes.push(breakMarriage(state, betrayed, holder, 'match_betrayed'));
            removeNotable(state, notable);
          }
          if (theirs) moveRegard(state, theirs, holder, -EXECUTION_RESENTMENT);
          const onlookers = theirs ? EXECUTION_REPUTATION_COST : Math.ceil(EXECUTION_REPUTATION_COST / 2);
          for (const f of state.factions) {
            if (f.id === holder || f.id === theirs) continue;
            moveRegard(state, f.id, holder, -onlookers);
          }
          heatUp(state, holder, theirs ? HEAT_EXECUTION : Math.ceil(HEAT_EXECUTION / 2));
          const note = `${nameFor(state, holder)} executes ${who}.`;
          notes.push(note);
          logEvent(state, 'narrative', note, holder);
          break;
        }

        // relocate: from one of the holder's worlds to another, through its own space.
        const to = op.toSystemId ? state.systems.find((x) => x.id === op.toSystemId) : undefined;
        if (!to) {
          reject(raw, 'unknown_system', say`Relocating ${who} needs a {node} to take them to (toSystemId).`);
          break;
        }
        if (to.controllerFactionId !== holder) {
          reject(raw, 'illegal_value', say`${to.name} is not ${nameFor(state, holder)}'s. A prisoner is moved only between {nodes} you hold; taking one through anybody else's {territory} is not yet a thing anyone can do.`);
          break;
        }
        const fromId = asset.atSystemId;
        if (!fromId || !heldPathBetween(state, holder, fromId, to.id)) {
          reject(raw, 'unreachable_target', say`There is no road from where ${who} is held to ${to.name} through ${possessive(nameFor(state, holder))} own {territory}.`);
          break;
        }
        asset.atSystemId = to.id;
        {
          const note = `${nameFor(state, holder)} moves ${who} to ${to.name}.`;
          notes.push(note);
          logEvent(state, 'system', note, holder, [holder]);
        }
        break;
      }

      case 'transfer_asset': {
        const asset = state.assets.find((a) => a.id === op.assetId);
        if (!asset) {
          reject(raw, 'unknown_asset', `No asset "${op.assetId}".`);
          break;
        }
        if (!factionExists(op.toFactionId)) {
          reject(raw, 'unknown_faction', `No faction "${op.toFactionId}".`);
          break;
        }
        if (asset.heldBy === op.toFactionId) {
          reject(raw, 'illegal_value', `${op.toFactionId} already holds ${asset.id}.`);
          break;
        }
        // Giving your own away needs nobody. TAKING somebody else's needs them,
        // so it is reachable from an accord and refused from a declaration —
        // the same rule `terms.territory` follows.
        // You cannot sell what you have only borrowed. The borrower IS `heldBy`
        // — that is what a loan of a thing means — so every guard that keys on
        // the holder waves them through, and this is the one question left to
        // ask.
        const lentOut = assetOnLoan(state.loans ?? [], asset.id);
        if (lentOut) {
          reject(
            raw,
            'illegal_value',
            `${asset.text} is ${nameFor(state, lentOut.lenderFactionId)}'s, held on loan. Give it back, or buy it outright from them.`,
          );
          break;
        }
        // A fixture does not change hands on its own. A mine, an exchange, a
        // theatre are the world they stand on, and the instrument for giving
        // one away already exists and is called a cession — which needs no new
        // code, because the transfer-of-control path already moves everything
        // standing on a world.
        if (!asset.portable) {
          reject(
            raw,
            'illegal_value',
            say`${asset.text} does not leave ${asset.atSystemId ? (state.systems.find((x) => x.id === asset.atSystemId)?.name ?? asset.atSystemId) : 'the ground it stands on'}. It changes hands when the {node} does — cede the {node}, or take it.`,
          );
          break;
        }
        const wardHeld = wardsStay ? wardRefusal(state, asset, 'handed over') : null;
        if (wardHeld) {
          reject(raw, 'illegal_value', wardHeld);
          break;
        }
        if (source === 'model' && actor !== undefined && asset.heldBy !== actor) {
          reject(
            raw,
            'needs_consent',
            `${asset.id} is ${asset.heldBy}'s, and they have to agree to part with it. Open a channel with them (/talk), or take it by an act that could take it.`,
          );
          break;
        }
        const from = asset.heldBy;
        if (peopleStanding) regardForHandover(state, asset, from, op.toFactionId);
        asset.heldBy = op.toFactionId;
        const note = `${nameFor(state, from)} hands ${countOf(asset.quantity, asset.unit)} to ${nameFor(state, op.toFactionId)}: ${asset.text} ${op.reason}`.trim();
        notes.push(note);
        logEvent(state, 'diplomacy', note, op.toFactionId, [from, op.toFactionId]);
        break;
      }

      case 'play_note': {
        const asset = state.assets.find((a) => a.id === op.assetId);
        if (!asset) {
          reject(raw, 'unknown_asset', `No asset "${op.assetId}".`);
          break;
        }
        if (!isNote(asset)) {
          reject(raw, 'illegal_value', `${asset.text} is not a promissory note; there is nothing to call in.`);
          break;
        }
        const holder = asset.heldBy;
        const issuer = asset.issuedBy;
        if (actor !== undefined && holder !== actor) {
          reject(raw, 'illegal_value', `${asset.text} is ${possessive(nameFor(state, holder))} to play, not ${actor}'s.`);
          break;
        }
        if (holder === issuer) {
          reject(
            raw,
            'illegal_value',
            `${nameFor(state, issuer)} does not call in its own promise. Give the note to somebody — that is what it is for.`,
          );
          break;
        }
        if (!factionExists(issuer)) {
          reject(raw, 'unknown_faction', `No faction "${issuer}".`);
          break;
        }
        // A favour signed in peace is not one either side owes in war — and a
        // pact that ended a war would be a peace made by paper nobody signed.
        if (warsFor(state, holder).includes(issuer)) {
          reject(
            raw,
            'illegal_value',
            `${nameFor(state, holder)} is at war with ${nameFor(state, issuer)}; a note given in peace is not honoured in war. Make peace first.`,
          );
          break;
        }
        const title = noteTitle(asset.note);
        const type = NOTE_TREATY[asset.note];
        let what: string;
        if (type !== null) {
          // Already in force, by negotiation or by an earlier note: calling
          // this one would supersede something possibly better, so it is
          // refused rather than allowed to replace it.
          if (treatyBetween(state.treaties, state.turn, holder, issuer, [type])) {
            reject(
              raw,
              'illegal_value',
              `${nameFor(state, holder)} and ${nameFor(state, issuer)} already have a ${treatyWord(type)} in force; the note would give nothing it does not.`,
            );
            break;
          }
          // An exclusive arrangement either side holds with somebody else is
          // honoured here exactly as at a signing.
          const bound = conflictingTreaty(state.treaties, state.turn, type, [issuer, holder], false);
          if (bound) {
            reject(
              raw,
              'treaty_conflict',
              `${nameFor(state, bound.parties.find((p) => p === issuer || p === holder)!)} is already bound by an exclusive ${treatyWord(bound.type)} (${bound.id}), so the note cannot be honoured.`,
            );
            break;
          }
          const terms: Record<string, unknown> = {};
          if (asset.note === 'most_favoured') {
            const richest = state.systems
              .filter((x) => x.controllerFactionId === issuer)
              .sort((a, b) => b.strategicValue - a.strategicValue || a.id.localeCompare(b.id))[0];
            if (!richest) {
              reject(raw, 'illegal_value', say`${nameFor(state, issuer)} holds no {node} to share the income of.`);
              break;
            }
            terms.incomeShares = [{ systemId: richest.id, factionId: holder, share: NOTE_INCOME_SHARE }];
          }
          if (asset.note === 'escort') terms.shipsPledged = { [issuer]: NOTE_ESCORT_HULLS };
          const treaty: Treaty = TreatySchema.parse({
            id: mintId(state, 'tre'),
            type,
            parties: [issuer, holder],
            terms: TreatyTermsSchema.parse(terms),
            signedTurn: state.turn,
            expiresTurn: state.turn + NOTE_TERM_TURNS,
            effectiveTurn: null,
            status: 'active',
            exclusive: false,
            summary: `${title}: ${possessive(nameFor(state, issuer))} note, called in by ${nameFor(state, holder)}`,
          });
          state.treaties.push(treaty);
          what = `a ${treatyWord(type)} in force until turn ${treaty.expiresTurn}`;
        } else {
          // A line of credit is a loan of money, and it is the issuer's money:
          // trimmed to what its treasury holds, as every transfer is.
          const lender = state.factions.find((f) => f.id === issuer)!;
          const borrower = state.factions.find((f) => f.id === holder)!;
          const amount = Math.min(NOTE_CREDIT, lender.credits);
          if (amount <= 0) {
            reject(
              raw,
              'insufficient_credits',
              `${lender.name} has nothing in its treasury to advance against its note.`,
            );
            break;
          }
          lender.credits -= amount;
          borrower.credits += amount;
          const lent = { kind: 'credits' as const, amount };
          const loan: Loan = {
            id: mintId(state, 'loan'),
            lenderFactionId: issuer,
            borrowerFactionId: holder,
            lent,
            outstanding: lent,
            rentPerTurn: NOTE_CREDIT_RENT,
            dueTurn: state.turn + NOTE_TERM_TURNS,
            status: 'current',
            missedPayments: 0,
            establishedTurn: state.turn,
            text: say`${possessive(lender.name)} line of {money_unit}, called in by ${borrower.name}.`,
          };
          state.loans.push(loan);
          what = say`an advance of ${amount} {money_units} at ${NOTE_CREDIT_RENT} a turn, due back on turn ${loan.dueTurn}`;
        }
        // **It comes home.** The favour is spent and the issuer may grant it
        // again — which is a choice it makes every time it hands it over.
        asset.heldBy = issuer;
        const note = `${nameFor(state, holder)} calls in ${possessive(nameFor(state, issuer))} note of ${title.toLowerCase()}: ${what}. The note returns to ${nameFor(state, issuer)}. ${op.reason}`.trim();
        notes.push(note);
        logEvent(state, 'diplomacy', note, holder, [holder, issuer]);
        break;
      }

      case 'establish_obligation': {
        // Binds the debtor, so it is agreed in a channel or not at all.
        if (source === 'model') {
          reject(
            raw,
            'needs_consent',
            'An obligation binds the power that owes it, and it has to agree. Open a channel (/talk) and have them say so.',
          );
          break;
        }
        if (!factionExists(op.debtorFactionId) || !factionExists(op.holderFactionId)) {
          reject(raw, 'unknown_faction', `No faction "${!factionExists(op.debtorFactionId) ? op.debtorFactionId : op.holderFactionId}".`);
          break;
        }
        if (op.debtorFactionId === op.holderFactionId) {
          reject(raw, 'illegal_value', 'A power cannot owe itself a favour.');
          break;
        }
        const owed = ObligationSchema.parse({
          id: mintId(state, 'obl'),
          debtorFactionId: op.debtorFactionId,
          holderFactionId: op.holderFactionId,
          strength: 'weak',
          origin: 'accord',
          text: op.text,
          establishedTurn: state.turn,
        });
        (state.obligations ??= []).push(owed);
        const note = `${nameFor(state, op.debtorFactionId)} owes ${nameFor(state, op.holderFactionId)} a favour: ${op.text}`;
        notes.push(note);
        logEvent(state, 'diplomacy', note, op.holderFactionId, [op.debtorFactionId, op.holderFactionId]);
        break;
      }

      case 'call_obligation': {
        const owed = (state.obligations ?? []).find((o) => o.id === op.obligationId);
        if (!owed) {
          reject(raw, 'unknown_obligation', `No obligation "${op.obligationId}".`);
          break;
        }
        const holder = owed.holderFactionId;
        const debtor = owed.debtorFactionId;
        if (actor !== undefined && holder !== actor) {
          reject(raw, 'illegal_value', `That favour is owed to ${nameFor(state, holder)}, and only it can call it in.`);
          break;
        }
        if (owed.status !== 'open') {
          reject(raw, 'illegal_value', `That obligation was already ${owed.status}.`);
          break;
        }
        if (owed.secret && !secretLive(state, owed.secret)) {
          reject(raw, 'illegal_value', `What that hook rested on is over — ${describeSecret(state, owed.secret)} is no longer true — and there is nothing left to threaten with.`);
          break;
        }
        if (owed.restsUntil !== null && state.turn < owed.restsUntil) {
          reject(raw, 'illegal_value', `That hook was used lately and rests until turn ${owed.restsUntil}.`);
          break;
        }
        let what: string;
        if (op.call === 'sign') {
          const type = op.treatyType;
          if (!type) {
            reject(raw, 'illegal_value', 'Name the treaty it must sign: non_aggression, ceasefire or trade_accord.');
            break;
          }
          if (treatyBetween(state.treaties, state.turn, holder, debtor, [type])) {
            reject(raw, 'illegal_value', `A ${treatyWord(type)} already binds them; calling the favour would give nothing.`);
            break;
          }
          if (conflictingTreaty(state.treaties, state.turn, type, [holder, debtor], false)) {
            reject(raw, 'treaty_conflict', `An exclusive ${treatyWord(type)} already binds one of them to somebody else.`);
            break;
          }
          // Read before the treaty exists, for the reason `form_treaty` does: a
          // ceasefire called on a power at war is a peace, and leaves a truce.
          const wereAtWar = warsFor(state, holder).includes(debtor);
          const treaty: Treaty = TreatySchema.parse({
            id: mintId(state, 'tre'),
            type,
            parties: [holder, debtor],
            terms: TreatyTermsSchema.parse({}),
            signedTurn: state.turn,
            expiresTurn: state.turn + OBLIGATION_TERM_TURNS,
            effectiveTurn: null,
            status: 'active',
            exclusive: false,
            summary: `${treatyWord(type)} owed: ${nameFor(state, debtor)} pays a favour to ${nameFor(state, holder)}`,
          });
          state.treaties.push(treaty);
          if (truces) leaveTruce(state, treaty, wereAtWar, notes);
          what = `${nameFor(state, debtor)} signs a ${treatyWord(type)} until turn ${treaty.expiresTurn}`;
        } else {
          const demand = (state.demands ?? []).find((d) => d.id === op.demandId);
          if (!demand || demand.status !== 'open') {
            reject(raw, 'unknown_demand', `No open ultimatum "${op.demandId ?? ''}".`);
            break;
          }
          if (demand.fromFactionId !== holder) {
            reject(raw, 'illegal_value', `A favour buys support for ${possessive(nameFor(state, holder))} own ultimatum, not somebody else's.`);
            break;
          }
          if (debtor === demand.toFactionId) {
            reject(raw, 'illegal_value', `${nameFor(state, debtor)} is the power the ultimatum is aimed at.`);
            break;
          }
          // The guards a debtor declaring for itself meets: a debt of honour
          // to one power does not override a stronger one to the target, nor a
          // peace sworn with it. Before journal version 22 the call walked past
          // both (playtest 2026-10-15, A8).
          if (hooksHoldOnCall && hookedBy(state.obligations, debtor, demand.toFactionId)) {
            reject(raw, 'illegal_value', `${nameFor(state, demand.toFactionId)} holds a hook on ${nameFor(state, debtor)}, which cannot side against it.`);
            break;
          }
          if (
            hooksHoldOnCall &&
            (treatyBetween(state.treaties, state.turn, debtor, demand.toFactionId, PEACE_TREATIES) ||
              truceBetween(state.truces, state.turn, debtor, demand.toFactionId))
          ) {
            reject(raw, 'illegal_value', `${nameFor(state, debtor)} is bound to peace with ${nameFor(state, demand.toFactionId)}.`);
            break;
          }
          demand.backers = [...demand.backers.filter((b) => b.factionId !== debtor), { factionId: debtor, side: 'from' }];
          what = `${nameFor(state, debtor)} declares for ${nameFor(state, holder)} against ${nameFor(state, demand.toFactionId)}`;
        }
        // A weak favour is spent; a strong hook rests and stays.
        if (owed.strength === 'weak') owed.status = 'called';
        else owed.restsUntil = state.turn + OBLIGATION_REST_TURNS;
        const note = `${nameFor(state, holder)} calls in what ${nameFor(state, debtor)} owes it: ${what}. ${asSentence(op.reason)}`.trim();
        notes.push(note);
        logEvent(state, 'diplomacy', note, holder);
        break;
      }

      case 'repudiate_obligation': {
        const owed = (state.obligations ?? []).find((o) => o.id === op.obligationId);
        if (!owed) {
          reject(raw, 'unknown_obligation', `No obligation "${op.obligationId}".`);
          break;
        }
        if (actor !== undefined && owed.debtorFactionId !== actor) {
          reject(raw, 'illegal_value', `Only ${nameFor(state, owed.debtorFactionId)} owes that favour, so only it can walk away from it.`);
          break;
        }
        if (owed.status !== 'open') {
          reject(raw, 'illegal_value', `That obligation was already ${owed.status}.`);
          break;
        }
        owed.status = 'repudiated';
        // Priced like a broken pact, and public, because a debt of honour
        // refused is the same kind of news.
        chargeBreach(state, {
          kind: 'favour_repudiated',
          breaker: owed.debtorFactionId,
          parties: [owed.debtorFactionId, owed.holderFactionId],
        });
        const note = `${nameFor(state, owed.debtorFactionId)} refuses what it owes ${nameFor(state, owed.holderFactionId)}. ${op.reason}`.trim();
        notes.push(note);
        logEvent(state, 'diplomacy', note, owed.debtorFactionId);
        break;
      }

      case 'release_obligation': {
        const owed = (state.obligations ?? []).find((o) => o.id === op.obligationId);
        if (!owed) {
          reject(raw, 'unknown_obligation', `No obligation "${op.obligationId}".`);
          break;
        }
        // The holder lets the debtor off. From an accord the debtor may be the
        // one in the room asking to be let off — the holder's consent is then
        // the counterparty's concession, which grounding checks.
        const mayRelease =
          actor === undefined ||
          owed.holderFactionId === actor ||
          (source === 'extraction' && owed.debtorFactionId === actor);
        if (!mayRelease) {
          reject(raw, 'illegal_value', `That favour is owed to ${nameFor(state, owed.holderFactionId)}, and only it can let ${nameFor(state, owed.debtorFactionId)} off.`);
          break;
        }
        if (owed.status !== 'open') {
          reject(raw, 'illegal_value', `That obligation was already ${owed.status}.`);
          break;
        }
        // No goodwill rides on it. A favour made in one accord and let off in
        // the next would otherwise be a pump; an accord that means the release
        // as a kindness says so with its own disposition.
        owed.status = 'released';
        const note = `${nameFor(state, owed.holderFactionId)} lets ${nameFor(state, owed.debtorFactionId)} off the favour it owed: ${owed.text} ${op.reason}`.trim();
        notes.push(note);
        logEvent(state, 'diplomacy', note, owed.holderFactionId, [owed.holderFactionId, owed.debtorFactionId]);
        break;
      }

      case 'assign_obligation': {
        if (source === 'model') {
          reject(
            raw,
            'needs_consent',
            'A favour is sold to somebody, and the buyer has to agree to take it. Open a channel with them (/talk) and agree the price.',
          );
          break;
        }
        const owed = (state.obligations ?? []).find((o) => o.id === op.obligationId);
        if (!owed) {
          reject(raw, 'unknown_obligation', `No obligation "${op.obligationId}".`);
          break;
        }
        if (!factionExists(op.toHolderFactionId)) {
          reject(raw, 'unknown_faction', `No faction "${op.toHolderFactionId}".`);
          break;
        }
        const from = owed.holderFactionId;
        // The sale is between the two powers in the room, so one of them is the
        // seller and the other the buyer.
        if (actor !== undefined && from !== actor && op.toHolderFactionId !== actor) {
          reject(raw, 'illegal_value', `That favour is ${possessive(nameFor(state, from))} to sell, and this conversation was not with them.`);
          break;
        }
        if (owed.status !== 'open') {
          reject(raw, 'illegal_value', `That obligation was already ${owed.status}.`);
          break;
        }
        if (owed.strength === 'strong') {
          reject(
            raw,
            'illegal_value',
            owed.origin === 'blackmail'
              ? 'A hook bought with a secret cannot be sold: its force is what the holder knows, and the buyer would know nothing. Sell the proof, or let them off.'
              : `That favour is owed to ${nameFor(state, from)} for what it forgave, and to nobody else.`,
          );
          break;
        }
        if (op.toHolderFactionId === owed.debtorFactionId) {
          reject(raw, 'illegal_value', `${nameFor(state, owed.debtorFactionId)} owes this favour; handing it to them would be letting them off — that is release_obligation.`);
          break;
        }
        if (op.toHolderFactionId === from) {
          reject(raw, 'illegal_value', `${nameFor(state, from)} already holds that favour.`);
          break;
        }
        owed.holderFactionId = op.toHolderFactionId;
        const note = `${nameFor(state, from)} sells the favour ${nameFor(state, owed.debtorFactionId)} owes it to ${nameFor(state, op.toHolderFactionId)}: ${owed.text} ${op.reason}`.trim();
        notes.push(note);
        logEvent(state, 'diplomacy', note, op.toHolderFactionId, [from, op.toHolderFactionId, owed.debtorFactionId]);
        break;
      }

      case 'publish_dossier':
      case 'blackmail': {
        const asset = state.assets.find((a) => a.id === op.assetId);
        if (!asset) {
          reject(raw, 'unknown_asset', `No asset "${op.assetId}".`);
          break;
        }
        if (!asset.secret) {
          reject(raw, 'illegal_value', `${asset.text} proves nothing a watcher dug up; it can be sold, not ${op.op === 'blackmail' ? 'used to blackmail' : 'published'}.`);
          break;
        }
        if (actor !== undefined && asset.heldBy !== actor) {
          reject(raw, 'illegal_value', `${asset.text} is ${possessive(nameFor(state, asset.heldBy))} to use.`);
          break;
        }
        const secret = asset.secret;
        if (secret.subject === asset.heldBy) {
          reject(raw, 'illegal_value', 'Nobody blackmails or exposes itself.');
          break;
        }
        if (!secretLive(state, secret)) {
          reject(raw, 'illegal_value', `${asset.text} is old news: what it proves is over, and nobody would care or pay.`);
          break;
        }
        const holder = asset.heldBy;
        const subject = secret.subject;
        const said = describeSecret(state, secret);
        state.assets = state.assets.filter((a) => a.id !== asset.id);
        moveRegard(state, subject, holder, -SECRET_RESENTMENT);
        if (op.op === 'publish_dossier') {
          // Proof of a dark raid carries its own price: double what it owed.
          const scandal = secret.reputation ?? SECRET_EXPOSURE_COST[secret.kind];
          for (const witness of state.factions) {
            if (witness.id === subject || witness.id === holder) continue;
            moveRegard(state, witness.id, subject, -scandal);
          }
          // Published proof is how notoriety is learned: the subject runs as
          // hot as the scandal costs it with each onlooker.
          heatUp(state, subject, secret.heat ?? SECRET_EXPOSURE_COST[secret.kind]);
          // And a raid still running dark is dark no longer.
          if (secret.kind === 'dark_raid') {
            const raid = state.pendingOrders.find((o) => o.id === secret.ref);
            if (raid) delete raid.dark;
          }
          // Published proof does what proof does: the operative is burned and
          // the programme is in the open.
          if (secret.kind === 'covert_operation') {
            const agent = (state.agents ?? []).find((a) => a.id === secret.ref);
            if (agent) agent.exposed = true;
          }
          if (secret.kind === 'secret_programme') {
            const order = state.pendingOrders.find((o) => o.id === secret.ref);
            if (order) order.visibility = [...new Set([...order.visibility, ...state.factions.map((f) => f.id)])];
          }
          // A scandal at the holder's court: the notable's estate is shamed,
          // their world thinks less of its holder, and a marriage it betrays
          // is over — the in-laws blaming the court that let it happen.
          if (secret.kind === 'affair') notes.push(...publishAffair(state, secret));
          const note = `${nameFor(state, holder)} publishes proof that ${said}. ${op.reason}`.trim();
          notes.push(note);
          logEvent(state, 'diplomacy', note, holder);
        } else {
          (state.obligations ??= []).push(
            ObligationSchema.parse({
              id: mintId(state, 'obl'),
              debtorFactionId: subject,
              holderFactionId: holder,
              strength: 'strong',
              origin: 'blackmail',
              text: `${nameFor(state, holder)} holds proof that ${said}, and ${nameFor(state, subject)} knows it.`,
              establishedTurn: state.turn,
              // What the hook rests on, so it lapses when that does.
              secret,
            }),
          );
          heatUp(state, holder, HEAT_BLACKMAIL);
          const note = `${nameFor(state, holder)} lets ${nameFor(state, subject)} know what it holds: ${said}. ${op.reason}`.trim();
          notes.push(note);
          logEvent(state, 'diplomacy', note, holder, [holder, subject]);
        }
        break;
      }

      case 'issue_ultimatum': {
        const from = actor;
        if (from === undefined) {
          reject(raw, 'illegal_value', 'An ultimatum is somebody\'s; this batch names no acting power.');
          break;
        }
        const to = op.targetFactionId;
        if (!factionExists(to) || to === from) {
          reject(raw, 'unknown_faction', `No power "${to}" to make demands of.`);
          break;
        }
        if ((state.demands ?? []).some((d) => d.status === 'open' && d.fromFactionId === from && d.toFactionId === to)) {
          reject(raw, 'illegal_value', `${nameFor(state, from)} already has a demand standing against ${nameFor(state, to)}.`);
          break;
        }
        // A threat of war is not made across a peace you have sworn. Break the
        // pact first, and pay for that, if you mean it.
        if (
          treatyBetween(state.treaties, state.turn, from, to, PEACE_TREATIES) ||
          truceBetween(state.truces, state.turn, from, to)
        ) {
          reject(raw, 'illegal_value', `${nameFor(state, from)} is bound to peace with ${nameFor(state, to)}; an ultimatum would threaten the war it swore off.`);
          break;
        }
        if (op.demand === 'tribute' && !(op.perTurn && op.perTurn <= MAX_TREATY_INCOME_PER_TURN)) {
          reject(raw, 'illegal_value', `A tribute demand names a sum a turn, at most ${MAX_TREATY_INCOME_PER_TURN}.`);
          break;
        }
        if (op.demand === 'cession') {
          const world = state.systems.find((x) => x.id === op.systemId);
          if (!world || world.controllerFactionId !== to) {
            reject(raw, 'illegal_value', say`A cession demand names a {node} ${nameFor(state, to)} holds.`);
            break;
          }
        }
        if (op.demand === 'break_treaty') {
          const t = state.treaties.find((x) => x.id === op.treatyId);
          if (!t || !isTreatyLive(t, state.turn) || !t.parties.includes(to) || t.parties.includes(from)) {
            reject(raw, 'illegal_value', `Name a live treaty ${nameFor(state, to)} holds with a third power.`);
            break;
          }
        }
        const demand = DemandSchema.parse({
          id: mintId(state, 'dem'),
          fromFactionId: from,
          toFactionId: to,
          kind: op.demand,
          perTurn: op.perTurn ?? 0,
          systemId: op.systemId ?? null,
          treatyId: op.treatyId ?? null,
          issuedTurn: state.turn,
          deadlineTurn: state.turn + op.deadlineTurns,
          text: op.text,
        });
        (state.demands ??= []).push(demand);
        const note = `${nameFor(state, from)} issues an ultimatum to ${nameFor(state, to)}, to be answered before turn ${demand.deadlineTurn} begins: ${op.text}`;
        notes.push(note);
        // Public: a threat nobody hears is not a threat.
        logEvent(state, 'diplomacy', note, from);
        break;
      }

      case 'back_ultimatum': {
        const demand = (state.demands ?? []).find((d) => d.id === op.demandId);
        if (!demand || demand.status !== 'open') {
          reject(raw, 'unknown_demand', `No open ultimatum "${op.demandId}".`);
          break;
        }
        const who = actor;
        if (who === undefined || who === demand.fromFactionId || who === demand.toFactionId) {
          reject(raw, 'illegal_value', 'Only a third power can declare for a side.');
          break;
        }
        const against = op.side === 'from' ? demand.toFactionId : demand.fromFactionId;
        // A strong hook stops its debtor siding against the holder.
        if (hookedBy(state.obligations, who, against)) {
          reject(raw, 'illegal_value', `${nameFor(state, against)} holds a hook on ${nameFor(state, who)}, which cannot side against it.`);
          break;
        }
        if (
          treatyBetween(state.treaties, state.turn, who, against, PEACE_TREATIES) ||
          truceBetween(state.truces, state.turn, who, against)
        ) {
          reject(raw, 'illegal_value', `${nameFor(state, who)} is bound to peace with ${nameFor(state, against)}.`);
          break;
        }
        demand.backers = [...demand.backers.filter((b) => b.factionId !== who), { factionId: who, side: op.side }];
        const note = `${nameFor(state, who)} declares for ${nameFor(state, op.side === 'from' ? demand.fromFactionId : demand.toFactionId)} in ${possessive(nameFor(state, demand.fromFactionId))} ultimatum to ${nameFor(state, demand.toFactionId)}.`;
        notes.push(note);
        logEvent(state, 'diplomacy', note, who);
        break;
      }

      case 'concede_ultimatum': {
        const demand = (state.demands ?? []).find((d) => d.id === op.demandId);
        if (!demand || demand.status !== 'open') {
          reject(raw, 'unknown_demand', `No open ultimatum "${op.demandId}".`);
          break;
        }
        // The target gives way, or — in a channel between the two principals —
        // the transcript records that it did.
        const mayConcede =
          actor === undefined ||
          actor === demand.toFactionId ||
          (source === 'extraction' && actor === demand.fromFactionId);
        if (!mayConcede) {
          reject(raw, 'illegal_value', `Only ${nameFor(state, demand.toFactionId)} can give way to a demand made of it.`);
          break;
        }
        notes.push(...concedeDemand(state, demand, worldTakesAssets, cessionFromTarget));
        break;
      }

      case 'withdraw_ultimatum': {
        const demand = (state.demands ?? []).find((d) => d.id === op.demandId);
        if (!demand || demand.status !== 'open') {
          reject(raw, 'unknown_demand', `No open ultimatum "${op.demandId}".`);
          break;
        }
        if (actor !== undefined && actor !== demand.fromFactionId) {
          reject(raw, 'illegal_value', `Only ${nameFor(state, demand.fromFactionId)} can take its own demand back.`);
          break;
        }
        demand.status = 'withdrawn';
        const note = `${nameFor(state, demand.fromFactionId)} withdraws its ultimatum to ${nameFor(state, demand.toFactionId)}.`;
        notes.push(note);
        logEvent(state, 'diplomacy', note, demand.fromFactionId);
        break;
      }

      case 'post_bounty': {
        const poster = actor === undefined ? undefined : state.factions.find((f) => f.id === actor);
        if (!poster) {
          reject(raw, 'illegal_value', 'A bounty is somebody\'s money; this batch names no acting power.');
          break;
        }
        const target = op.targetFactionId;
        if (!factionExists(target) || target === poster.id) {
          reject(raw, 'unknown_faction', `No power "${target}" to put a price on.`);
          break;
        }
        // Escrow, so it is trimmed to what the treasury holds rather than
        // refused: the bounty is real at a smaller figure.
        const credits = Math.min(op.credits, poster.credits);
        if (credits < BOUNTY_MIN) {
          reject(raw, 'insufficient_credits', say`A bounty is ${BOUNTY_MIN} {money_units} at least; ${poster.name} holds ${poster.credits}.`);
          break;
        }
        poster.credits -= credits;
        const standing = (state.bounties ?? []).find(
          (b) => b.status === 'open' && b.postedBy === poster.id && b.targetFactionId === target,
        );
        let note: string;
        if (standing) {
          standing.pool += credits;
          note = `${poster.name} adds ${credits} to its bounty on ${nameFor(state, target)}, now ${standing.pool}.`;
        } else {
          (state.bounties ??= []).push(
            BountySchema.parse({
              id: mintId(state, 'bnt'),
              postedBy: poster.id,
              targetFactionId: target,
              pool: credits,
              postedTurn: state.turn,
            }),
          );
          // Once, on posting: a price on your head is an insult whatever the figure.
          moveRegard(state, target, poster.id, -BOUNTY_RESENTMENT);
          note = say`${poster.name} puts a price of ${credits} on ${nameFor(state, target)}: whoever takes its prizes or destroys its {units} is paid.`;
        }
        if (credits < op.credits) note += ` (${op.credits} was asked; the treasury held ${credits}.)`;
        if (op.reason) note += ` ${asSentence(op.reason)}`;
        notes.push(note);
        // Public: a price nobody hears of is a price nobody earns.
        logEvent(state, 'diplomacy', note, poster.id);
        break;
      }

      case 'withdraw_bounty': {
        const bounty = (state.bounties ?? []).find((b) => b.id === op.bountyId);
        if (!bounty || bounty.status !== 'open') {
          reject(raw, 'unknown_bounty', `No open bounty "${op.bountyId}".`);
          break;
        }
        if (bounty.postedBy === null) {
          reject(raw, 'illegal_value', 'The merchants posted that bounty, and nobody can take it back.');
          break;
        }
        if (actor !== undefined && actor !== bounty.postedBy) {
          reject(raw, 'illegal_value', `Only ${nameFor(state, bounty.postedBy)} can take back the money it put up.`);
          break;
        }
        const poster = state.factions.find((f) => f.id === bounty.postedBy);
        if (poster) poster.credits += bounty.pool;
        const back = bounty.pool;
        bounty.pool = 0;
        bounty.status = 'withdrawn';
        // The grievance stays: disposition has no decay, and the insult was the posting.
        const note = `${nameFor(state, bounty.postedBy)} withdraws its bounty on ${nameFor(state, bounty.targetFactionId)} and takes back ${back}. ${op.reason}`.trim();
        notes.push(note);
        logEvent(state, 'diplomacy', note, bounty.postedBy);
        break;
      }

      case 'split_asset': {
        const asset = state.assets.find((a) => a.id === op.assetId);
        if (!asset) {
          reject(raw, 'unknown_asset', `No asset "${op.assetId}".`);
          break;
        }
        if (actor !== undefined && asset.heldBy !== actor) {
          reject(raw, 'illegal_value', `${asset.id} is ${asset.heldBy}'s to divide, not ${actor}'s.`);
          break;
        }
        // Nor divide it. A borrower who split a borrowed holding would owe back
        // a thing that no longer exists as one thing.
        if (assetOnLoan(state.loans ?? [], asset.id)) {
          reject(
            raw,
            'illegal_value',
            `${asset.text} is held on loan and comes back whole.`,
          );
          break;
        }
        // A mine does not come apart into two mines. Splitting a producer
        // would double what it produces for nothing — the clean answer is that
        // a thing which makes things is one thing, whatever its `quantity`
        // says, and what it makes is the divisible half.
        if (asset.yield !== null) {
          reject(
            raw,
            'illegal_value',
            `${asset.text} is a going concern, not a stock to divide. Split what it produces instead.`,
          );
          break;
        }
        if (!asset.divisible) {
          reject(
            raw,
            'illegal_value',
            `${asset.text} is one thing and does not come apart. Trade it whole or not at all.`,
          );
          break;
        }
        if (op.quantity >= asset.quantity) {
          reject(
            raw,
            'illegal_value',
            `Splitting ${op.quantity} of ${asset.quantity} would leave nothing behind; that is the whole holding, not a lot off it.`,
          );
          break;
        }
        asset.quantity -= op.quantity;
        // Value is stated PER UNIT, so the two lots are worth exactly what the
        // one was. The split conserves because of the shape of the record, not
        // because anything divided carefully.
        state.assets.push({
          ...asset,
          id: mintId(state, 'ast'),
          quantity: op.quantity,
          valuePerUnit: { ...asset.valuePerUnit },
          acquiredTurn: state.turn,
          commanderId: null,
          agentId: null,
        });
        const note = `${nameFor(state, asset.heldBy)} sets aside ${countOf(op.quantity, asset.unit)} of ${asset.text} ${op.reason}`.trim();
        notes.push(note);
        logEvent(state, 'system', note, asset.heldBy, [asset.heldBy]);
        break;
      }

      case 'grant_stipend':
      case 'revoke_stipend': {
        const f = state.factions.find((x) => x.id === op.factionId);
        if (!f) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        // Your own estates only: paying a rival's would be buying its stats.
        if (actor !== undefined && op.factionId !== actor) {
          reject(raw, 'illegal_value', `${actor} does not keep ${op.factionId}'s estates.`);
          break;
        }
        const estate = findEstate(f, op.estate);
        if (!estate) {
          const known = (f.estates ?? []).map((e) => e.name).join(', ') || 'none';
          reject(raw, 'illegal_value', `${f.name} has no estate "${op.estate}". Its estates: ${known}.`);
          break;
        }
        if (op.op === 'grant_stipend') {
          if (grantsOf(state, estate) >= MAX_GRANTS) {
            reject(
              raw,
              'illegal_value',
              `${capitaliseEstate(estate.name)} already hold ${MAX_GRANTS} grants, stipends and marriages together; another buys nothing.`,
            );
            break;
          }
          estate.stipends += 1;
          const note = `${f.name} grants ${estate.name} a stipend (${estate.stipends} now).`;
          notes.push(note);
          logEvent(state, 'diplomacy', note, f.id, [f.id]);
        } else {
          if (estate.stipends === 0) {
            reject(raw, 'illegal_value', `${capitaliseEstate(estate.name)} are paid no stipend to revoke.`);
            break;
          }
          estate.stipends -= 1;
          // An estate notices being cut more than it noticed being paid.
          estate.favour = Math.max(-100, estate.favour - REVOKED_FAVOUR);
          const note = `${f.name} revokes a stipend from ${estate.name}; their favour falls to ${estate.favour}.`;
          notes.push(note);
          logEvent(state, 'diplomacy', note, f.id, [f.id]);
        }
        break;
      }

      case 'seat_estate': {
        const f = state.factions.find((x) => x.id === op.factionId);
        const world = state.systems.find((x) => x.id === op.systemId);
        if (!f) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        if (!world) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.systemId}".`);
          break;
        }
        if (actor !== undefined && op.factionId !== actor) {
          reject(raw, 'illegal_value', say`${actor} does not seat ${op.factionId}'s {nodes}.`);
          break;
        }
        if (world.controllerFactionId !== f.id) {
          reject(raw, 'illegal_value', `${world.name} is not ${possessive(f.name)} to seat.`);
          break;
        }
        // Who goes: a notable named off the Lists, or an estate's first listed.
        const estate = op.estate ? findEstate(f, op.estate) : undefined;
        if (op.estate && !estate) {
          const known = (f.estates ?? []).map((e) => e.name).join(', ') || 'none';
          reject(raw, 'illegal_value', `${f.name} has no estate "${op.estate}". Its estates: ${known}.`);
          break;
        }
        const listed = (n: Notable) =>
          notablesPower(n) === f.id && whereabouts(state, n) === 'listed' && (!estate || n.estateId === estate.id);
        const fresh = op.notable
          ? resolveNotable(state, op.notable, listed)
          : estate
            ? (listedFor(state, estate.id)[0] ?? null)
            : null;
        if (!fresh) {
          reject(
            raw,
            'illegal_value',
            op.notable
              ? `Nobody on ${possessive(f.name)} Lists answers to "${op.notable}"${estate ? ` for ${estate.name}` : ''}; a seat is filled from the Lists.`
              : 'An appointment names a notable on the Lists, or an estate to send its first.',
          );
          break;
        }
        const freshEstate = estateById(state, fresh.estateId)!.estate;
        // Which seat: the office named, else the first empty one, else the
        // seat of whichever estate holds the most seats, so a reseating evens
        // the court rather than tilting it — never a married notable's, whose
        // match stands on their seat.
        const seated = seatedAt(state, world.id);
        const empty = emptySeats(state, world);
        const wanted = op.office === 'chancellor' ? 1 : op.office === 'governor' ? 0 : undefined;
        if (wanted !== undefined && wanted >= seatsFor(world)) {
          reject(raw, 'illegal_value', say`${world.name} is no {hub}, and has no chancellor's seat.`);
          break;
        }
        let seat: number | undefined = wanted ?? empty[0];
        let displaced = seat !== undefined ? seated.find((n) => n.seat === seat) : undefined;
        if (seat === undefined) {
          displaced = [...seated]
            .filter((n) => n.spouseId === null)
            .sort((a, b) =>
              Number(a.estateId === fresh.estateId) - Number(b.estateId === fresh.estateId) ||
              seatsOf(state, b.estateId ?? '') - seatsOf(state, a.estateId ?? '') ||
              a.seat - b.seat,
            )[0];
          seat = displaced?.seat;
        }
        if (seat === undefined || (displaced && displaced.spouseId !== null)) {
          const who = displaced ?? seated[0];
          reject(
            raw,
            'illegal_value',
            `${who?.name ?? 'Whoever sits it'} is married, and their match stands on their seat at ${world.name}; end the marriage first.`,
          );
          break;
        }
        if (displaced) displaced.systemId = null;
        appoint(fresh, world, seat);
        if (displaced && regardRecorded(state)) {
          world.regard = {
            ...world.regard,
            [f.id]: Math.max(-100, regardFor(world, f.id) - RESEAT_REGARD),
          };
        }
        const office = seatOffice(fresh);
        const note = displaced
          ? say`${f.name} gives ${possessive(world.name)} ${office.toLowerCase()}{unit_alt} to ${freshEstate.name}: ${fresh.name} takes it from ${displaced.name} of ${estateById(state, displaced.estateId)?.estate.name ?? 'nobody'}, who goes back on the Lists.`
          : `${f.name} appoints ${fresh.name} of ${freshEstate.name} ${office} of ${world.name}.`;
        notes.push(note);
        logEvent(state, 'system', note, f.id);
        break;
      }

      case 'propose_marriage': {
        const f = state.factions.find((x) => x.id === op.factionId);
        const world = state.systems.find((x) => x.id === op.systemId);
        if (!f) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        if (!world) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.systemId}".`);
          break;
        }
        if (actor !== undefined && op.factionId !== actor) {
          reject(raw, 'illegal_value', `${actor} does not marry off ${op.factionId}'s notables.`);
          break;
        }
        if (world.controllerFactionId !== null) {
          reject(
            raw,
            'illegal_value',
            `${world.name} answers to a power; a marriage there is agreed with that power in a channel, as a marriage treaty.`,
          );
          break;
        }
        const mine = resolveNotable(
          state,
          op.notable,
          (n) => notablesPower(n) === f.id && whereabouts(state, n) === 'listed' && n.spouseId === null,
        );
        if (!mine) {
          reject(raw, 'illegal_value', `Nobody unwed on ${possessive(f.name)} Lists answers to "${op.notable}"; a match abroad is made from the Lists.`);
          break;
        }
        const theirs = seatedAt(state, world.id).find((n) => n.estateId === null && n.spouseId === null);
        if (!theirs) {
          reject(raw, 'illegal_value', `${world.name} has no unwed notable to marry.`);
          break;
        }
        const standing = regardFor(world, f.id);
        if (standing < MARRIAGE_CONSENT_REGARD) {
          reject(
            raw,
            'illegal_value',
            `${world.name} will not have the match: its standing with ${f.name} is ${standing}, and it takes ${MARRIAGE_CONSENT_REGARD}.`,
          );
          break;
        }
        mine.spouseId = theirs.id;
        theirs.spouseId = mine.id;
        mine.livesAt = world.id;
        const estateName = estateById(state, mine.estateId)?.estate.name;
        const note = `${mine.name}${estateName ? ` of ${estateName}` : ''} marries ${theirs.name} of ${world.name} and goes to live there, and ${world.name} counts ${f.name} as kin.`;
        notes.push(note);
        logEvent(state, 'diplomacy', note, f.id);
        break;
      }

      case 'set_toll_policy': {
        const f = state.factions.find((x) => x.id === op.factionId);
        if (!f) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        // Your own customs service only, the same actor-shaped guard
        // `set_stance` and `set_doctrine` carry. Opening a rival's borders for
        // them would be a free strike at their treasury.
        //
        // Except in an accord, where the other party may LIFT its own toll —
        // the commonest thing a toll is traded for. The guard refused it while
        // the payment for it landed (playtest 2026-10-18, C4). Only a lift: an
        // accord adding a target is refused below, and `groundInConcessions`
        // holds a lift to the party that conceded it.
        const theirLift = counterpartyTolls && source === 'extraction';
        if (actor !== undefined && op.factionId !== actor && !theirLift) {
          reject(
            raw,
            'illegal_value',
            say`${actor} does not set ${op.factionId}'s tariffs. Charging or waiving passage through their {territory} is theirs to decide — negotiate it (/talk) if you want it changed.`,
          );
          break;
        }
        const unknown = op.targets.find((id) => !factionExists(id));
        if (unknown) {
          reject(raw, 'unknown_faction', `No faction "${unknown}".`);
          break;
        }
        // An accord may LIFT a toll and may not impose one. Lifting is a
        // concession, and a concession is what a transcript is evidence of;
        // imposing a tariff needs nobody's agreement, so it is unilateral work
        // the action economy already prices at declaration. Without this,
        // opening a channel would be a free way to tax a neighbour — the same
        // hole `declared_only` closes for a fleet movement.
        if (source === 'extraction') {
          const added = op.targets.filter((id) => !f.tollTargets.includes(id));
          if (added.length > 0) {
            reject(
              raw,
              'declared_only',
              say`An accord can open your {routes}, not close them. Charging ${added.join(', ')} for passage is yours to declare on your own turn.`,
            );
            break;
          }
        }
        // Nobody charges themselves for crossing their own space.
        const targets = [...new Set(op.targets.filter((id) => id !== op.factionId))].sort();
        const was = [...f.tollTargets].sort();
        const termed = op.forTurns !== undefined || op.whileTreaty !== undefined;
        if (was.length === targets.length && was.every((id, i) => id === targets[i])) {
          // The same list restated with no term makes a pending lift permanent.
          if (!termed) delete f.tollLifts;
          break;
        }
        f.tollTargets = targets;
        // A lift for a term goes back on when the term is up (journal version
        // 22). Every new policy supersedes what was pending, so a toll lifted
        // for good later is not quietly reimposed by an older term.
        const lifted = was.filter((id) => !targets.includes(id));
        if (termed && lifted.length > 0) {
          f.tollLifts = lifted.map((id) => ({
            factionId: id,
            untilTurn: op.forTurns !== undefined ? state.turn + op.forTurns : null,
            whileTreaty: op.whileTreaty ?? null,
          }));
        } else delete f.tollLifts;
        const nameList = (ids: string[]): string =>
          ids.length === 0 ? 'nobody' : ids.map((id) => nameFor(state, id)).join(', ');
        const note = say`${f.name} charges ${nameList(targets)} for passage through its {territory} (was ${nameList(was)}). ${op.reason}`.trim();
        notes.push(note);
        // Public: a tariff is announced, not discovered. A neighbour that finds
        // out only from its own ledger cannot come and argue about it, and
        // arguing about it is the whole point of the policy being a choice.
        logEvent(state, 'diplomacy', note, op.factionId);
        break;
      }

      case 'set_stance': {
        const f = state.factions.find((x) => x.id === op.factionId);
        if (!f) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        // Your own navy only — the same hazard `set_doctrine` and `deploy_agent`
        // are guarded against. Ordering a rival's fleet to run would be the
        // cheapest hostile act in the game.
        if (actor !== undefined && op.factionId !== actor) {
          reject(
            raw,
            'illegal_value',
            say`${actor} does not command ${op.factionId}'s {groups} and cannot tell them when to break off.`,
          );
          break;
        }
        if (f.stance === op.stance) break;
        const was = f.stance;
        f.stance = op.stance;
        // The whole navy, said so: there is one stance per power, and a note
        // reading as one squadron's orders is how the per-fleet reading arose.
        const said = {
          hold: 'will hold whatever the odds',
          stand: 'will break off only when badly outmatched',
          withdraw: 'will break off the moment they are outmatched, and save themselves',
        }[op.stance];
        const note = say`Every {group} of ${f.name} ${said} (was ${was}).`;
        notes.push(note);
        logEvent(state, 'order', note, op.factionId);
        break;
      }

      case 'issue_order': {
        // The category the order is filed under. The model's, except where a
        // hull decides it — see `commissionCategory`.
        let filedType = op.type;
        if (!factionExists(op.factionId)) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        if (!systemExists(op.originId)) {
          reject(raw, 'unknown_system', say`No origin {node_alt} "${op.originId}".`);
          break;
        }
        if (!systemExists(op.targetId)) {
          reject(raw, 'unknown_system', say`No target {node_alt} "${op.targetId}".`);
          break;
        }
        // Only a raid can run dark: a blockade's ships sit in the orbit they
        // close, and a fleet movement is public by design.
        if (op.dark && op.type !== 'commerce_raiding') {
          reject(raw, 'illegal_value', `Only ${orderWord('commerce_raiding')} can be run dark, not a ${orderWord(op.type)}.`);
          break;
        }

        // A works programme is validated HERE, before anything is mutated, and
        // paid for further down once every other rejection has been ruled out.
        // Charging earlier would take credits for an order that a later check
        // refuses to create; charging later, on completion, would let a faction
        // commission work it could never afford.
        if (op.onComplete) {
          if (isMovementType(op.type)) {
            reject(
              raw,
              'illegal_value',
              say`A ${op.type} order carries {units_alt}, not a works programme; what it delivers is decided by the battle on arrival.`,
            );
            break;
          }
          // You can only build where you stand. Without this, a faction could
          // commission works on a rival's world — priced at the floor, because
          // the marginal income to the *actor* is nothing, while the rival kept
          // the improvement. Presence or ownership, the same line interdiction
          // and suborning draw.
          const site = state.systems.find((sys) => sys.id === op.targetId)!;
          const holds = site.controllerFactionId === op.factionId;
          const present = (hullsAt(site, op.factionId)) > 0;
          // An envoy is not a works programme: it goes to a world of your own,
          // or to one that answers to nobody and that you are in reach of.
          if (op.onComplete.kind === 'court') {
            const refusal = regardRecorded(state)
              ? envoyRefusal(state, site, op.factionId)
              : say`No {node} in this campaign keeps count of who courts it.`;
            if (refusal) {
              reject(raw, 'no_presence', refusal);
              break;
            }
          } else if (!holds && !present) {
            reject(
              raw,
              'no_presence',
              say`${op.factionId} neither holds ${site.name} nor has {units_alt} there; a works programme needs the {node}, or at least a {group} over it.`,
            );
            break;
          }
          // A fixture has three rules of its own, and together they are what
          // makes it self-balancing rather than a free permanent buff.
          if (op.onComplete.kind === 'found_fixture') {
            const shape = archetypeFor(op.onComplete.fixtureKind);
            if (!shape?.fixture || shape.modifies === undefined) {
              reject(
                raw,
                'illegal_value',
                `"${op.onComplete.fixtureKind}" is not a fixture anybody knows how to raise. Name one from the catalogue: ${ASSET_ARCHETYPES.filter((a) => a.modifies !== undefined).map((a) => a.kind).join(', ')}.`,
              );
              break;
            }
            // **Held, not merely orbited.** Presence is enough to fortify or
            // develop, where the improvement is the world's; a fixture is an
            // installation a power runs, and running one on a rival's ground
            // would be an institution that is not yours to staff.
            if (!holds) {
              reject(
                raw,
                'no_presence',
                `${op.factionId} does not hold ${site.name}; a fixture is raised on your own ground.`,
              );
              break;
            }
            // **The ground decides what can stand on it.** This is the
            // mechanism rather than a restriction on it: the number of worlds of
            // a kind a power holds is how far it can raise that attribute, which
            // is visible on the map, different for every faction, and takeable.
            // It is also what stops a fixture papering over a power's weakness —
            // Meridian holds no world that could carry a hospital.
            const ground = WORLD_TYPE_STAT[site.worldType];
            if (!shape.modifies.includes(ground)) {
              reject(
                raw,
                'illegal_value',
                `${site.name} is ${site.worldType} ground and makes ${ground}; a ${assetKindWord(shape.kind)} (${shape.modifies.join(' and ')}) cannot stand there. Raise one that names ${ground}.`,
              );
              break;
            }
            // **A world carries two, no two alike.** Checked against
            // programmes already under way as well as fixtures standing, so two
            // orders cannot race for the same slot and both be paid for.
            const full = fixtureSlotRefusal(state, site, shape.kind, {
              perWorld: twoFixtures ? MAX_FIXTURES_PER_WORLD : 1,
            });
            if (full) {
              reject(raw, 'illegal_value', full);
              break;
            }
          }
          // A repair needs something broken, on ground the power runs — a
          // fixture is an institution a power staffs, so mending one is the
          // holder's work exactly as raising one is.
          if (op.onComplete.kind === 'repair_fixture') {
            if (!holds) {
              reject(
                raw,
                'no_presence',
                `${op.factionId} does not hold ${site.name}; a fixture is repaired by the power that runs it.`,
              );
              break;
            }
            const broken = fixtureToRepair(statFixturesAt(state, site.id), op.onComplete.fixtureKind);
            if (!broken) {
              reject(
                raw,
                'illegal_value',
                op.onComplete.fixtureKind
                  ? `No damaged ${assetKindWord(op.onComplete.fixtureKind)} stands at ${site.name}.`
                  : `Nothing standing at ${site.name} is damaged.`,
              );
              break;
            }
          }
          const category = op.type as DurationCategory;
          if (!effectAllowedIn(op.onComplete.kind, category)) {
            const allowed = effectsAllowedFor(category);
            reject(
              raw,
              'illegal_value',
              allowed.length === 0
                ? `Order type "${category}" cannot deliver "${op.onComplete.kind}", or any other works: its effect belongs in a different op (an agent, a treaty) or is read while it runs.`
                : `Order type "${category}" cannot deliver "${op.onComplete.kind}". It can deliver: ${allowed.join(', ')}.`,
            );
            break;
          }
          // The hull decides the category, so its floor is the hull's (item
          // 121). Said, because the duration the player sees follows from it.
          if (hullFilesTheOrder && op.onComplete.kind === 'commission_ships') {
            const hull = op.onComplete.hull;
            filedType = commissionCategory(hull, category);
            if (filedType !== category) {
              const note =
                hull === 'battleship'
                  ? say`Filed the {line_unit} programme as capital {unit_alt} construction rather than ${orderWord(category)}: a {line_unit} is a capital {unit}, and capital {units} take ${CATEGORY_FLOORS.capital_ship_construction} turns to lay down.`
                  : say`Filed the ${unitWord(hull)} programme as a ${orderWord('refit')} rather than ${orderWord('capital_ship_construction')}: only a {line_unit} is a capital {unit}, and lighter classes come off the slips in ${CATEGORY_FLOORS.refit}.`;
              notes.push(note);
              logEvent(state, 'clamp', note, op.factionId);
            }
          }
        }

        if (INTERDICTION_TYPES.has(op.type)) {
          // Interdiction is done by ships, not by proclamation.
          if (interdictionStations(state, op) <= 0) {
            reject(
              raw,
              'illegal_value',
              op.type === 'blockade'
                ? say`${op.factionId} has no {units_alt} at ${op.targetId}; a blockade must sit on the {node_alt} it closes.`
                : say`${op.factionId} has no {units_alt} at ${op.targetId} or any {node_alt} adjacent to it; a raiding {group_alt} must be within one {step} of the {route} it preys on.`,
            );
            break;
          }
        }

        let duration: number;
        let rationale = op.durationRationale;
        let path: string[] = [];
        let force: ShipStack = {};
        /** The fleet under way, in a campaign that keeps fleets. */
        let departing: FleetTag | undefined;

        if (isMovementType(op.type)) {
          // DETERMINISTIC branch. Whatever the model proposed is discarded.
          const computed = jumpsBetween(state.systems, op.originId, op.targetId);
          if (computed === null) {
            reject(
              raw,
              'unreachable_target',
              say`No {route_alt} route from "${op.originId}" to "${op.targetId}".`,
            );
            break;
          }
          if (op.durationTurns !== undefined && op.durationTurns !== computed) {
            const note = say`Discarded model duration ${op.durationTurns} for movement ${op.originId}->${op.targetId}; recomputed ${computed} from {route_alt} path.`;
            notes.push(note);
            logEvent(state, 'system', note, op.factionId);
          }
          duration = computed;
          path = shortestPath(state.systems, op.originId, op.targetId) ?? [];
          rationale = say`${computed} {step}(s) along the shortest {route_alt} path.`;

          // A movement commits a stated force, drawn from the origin. Sending
          // "the fleet" without saying how much used to commit every ship the
          // faction owned, everywhere.
          //
          // The force is COMPOSED, because the ground phase asks a question a
          // total cannot answer. `op.force` may name classes — the only way to
          // send guns and no transports, or the reverse — and a bare number
          // still means "this many ships", drawn proportionally so the
          // squadron that sails is the squadron that was there.
          const origin = state.systems.find((sys) => sys.id === op.originId)!;
          const inPort = stackAt(origin, op.factionId);
          const available = hullsIn(inPort);
          const wantStack: ShipStack =
            op.force === undefined || typeof op.force === 'number'
              ? inPort
              : normaliseStack(op.force);
          // A courier written into the force is the officer's passage, which
          // is never in port: they sail with the fleet anyway, so it is not a
          // ship that could not sail (bughunt 2026-10-29).
          const asked = typeof op.force === 'number' ? op.force : hullsIn(wantStack) - (wantStack.courier ?? 0);
          force =
            op.force === undefined
              ? normaliseStack(inPort)
              : typeof op.force === 'number'
                ? drawProportional(inPort, op.force)
                : // Named classes are trimmed per class: asking for six lifters
                  // where two are berthed sends the two, and does not make up
                  // the difference out of the battle line.
                  normaliseStack(
                    Object.fromEntries(
                      HULL_CLASSES.map((h) => [h, Math.min(wantStack[h] ?? 0, inPort[h] ?? 0)]),
                    ) as ShipStack,
                  );
          if (hullsIn(force) <= 0) {
            reject(
              raw,
              'illegal_value',
              say`${op.factionId} has no {units_alt} at ${op.originId} to move.`,
            );
            break;
          }
          if (asked > hullsIn(force)) {
            const note = say`Requested ${asked} {units_alt} from ${origin.name} but only ${describeStack(force) || available} could {move}; sending ${describeStack(force)}.`;
            notes.push(note);
            logEvent(state, 'system', note, op.factionId);
          }
          // Everything is a fleet (`adhocForcesAreFleets`): a force that is not
          // one fleet whole is formed from the fleets it draws on — each wholly
          // inside it taken whole, the rest split off — and sails as one. The
          // senior fleet it takes whole lends it its name; otherwise it is a
          // new fleet. Free: organising is not an act. The bots' massing still
          // goes as a detachment and rejoins where it lands.
          const forming =
            adhocForcesAreFleets && fleetMode(origin) && batchPath !== undefined && batchPath !== 'bot' && sailing === null;
          if (forming) {
            const here = fleetsAt(origin, op.factionId).filter((f) => f.kind !== 'courier');
            const inside = (f: Fleet) => HULL_CLASSES.every((h) => (f.stack[h] ?? 0) <= (force[h] ?? 0));
            const whole = drawnFrom ? [] : here.filter((f) => f.kind === 'line' && hullsIn(f.stack) > 0 && inside(f));
            const pool = drawnFrom ?? here;
            // Take each whole fleet, then what is left of the force off the
            // fleets it was drawn from, in proportion.
            let left: ShipStack = force;
            for (const f of [...whole].sort((a, b) => a.number - b.number)) {
              if (!HULL_CLASSES.every((h) => (f.stack[h] ?? 0) <= (left[h] ?? 0))) continue;
              left = subtractStack(left, f.stack);
              f.stack = {};
            }
            for (const h of HULL_CLASSES) {
              let want = left[h] ?? 0;
              if (want <= 0) continue;
              const holders = pool.filter((f) => (f.stack[h] ?? 0) > 0);
              const total = holders.reduce((n, f) => n + (f.stack[h] ?? 0), 0);
              const take = (f: Fleet, n: number) => {
                f.stack = normaliseStack({ ...f.stack, [h]: (f.stack[h] ?? 0) - n });
                want -= n;
              };
              // In proportion, rounded down; then what rounding left, senior first.
              for (const f of holders) take(f, Math.min(want, Math.floor(((f.stack[h] ?? 0) * (left[h] ?? 0)) / total)));
              for (const f of holders) if (want > 0) take(f, Math.min(want, f.stack[h] ?? 0));
            }
            origin.fleets = origin.fleets!.filter((f) => hullsIn(f.stack) > 0 || f.kind === 'courier');
            reindex(origin, op.factionId);
            const lead = [...whole].sort((a, b) => a.number - b.number)[0];
            const number = lead?.number || lowestFree(numbersInUse(state, op.factionId));
            departing = {
              id: lead?.id ?? fleetIdFor(op.factionId, number),
              kind: 'line',
              number,
              name: lead?.name ?? null,
              detached: false,
              commanderId: lead?.commanderId ?? null,
            };
            sailing = departing;
            const merged = whole.filter((f) => f !== lead);
            if (merged.length > 0) {
              notes.push(say`${merged.map((f) => fleetName(op.factionId, f)).join(' and ')} merged into ${fleetName(op.factionId, departing)} to {move}.`);
            }
          } else {
            withFleet(op.factionId, sailing, () =>
              setStackAt(
                origin,
                op.factionId,
                Object.fromEntries(
                  HULL_CLASSES.map((h) => [h, (inPort[h] ?? 0) - (force[h] ?? 0)]),
                ) as ShipStack,
              ),
            );
          }
          // A named fleet keeps its name under way; ships sent without one go
          // as a numbered detachment, which rejoins the senior fleet where it
          // arrives (`fleets.ts`).
          if (fleetMode(origin) && !forming) {
            departing = sailing ?? (() => {
              const number = lowestFree(numbersInUse(state, op.factionId));
              return { id: fleetIdFor(op.factionId, number), kind: 'line' as const, number, name: null, detached: true, commanderId: null };
            })();
          }
        } else {
          // ESTIMATED branch. Model proposes, code clamps.
          if (op.durationTurns === undefined) {
            reject(
              raw,
              'missing_duration',
              // From FIB_BUCKETS, not restated: this text is what the correction
              // pass hands back to the model, and a hardcoded 1..21 outlived the
              // rescale to five turns — inviting an 8 the schema then rejects.
              `Order type "${op.type}" is estimated work and requires durationTurns, one of ${FIB_BUCKETS.join(', ')}.`,
            );
            break;
          }
          const category = filedType as DurationCategory;
          const clamp = applyCategoryFloor(category, op.durationTurns);
          if (clamp.clamped) {
            const note = `Clamped ${category} duration ${clamp.from} -> ${clamp.duration} (category floor ${clamp.floor}).`;
            notes.push(note);
            logEvent(state, 'clamp', note, op.factionId);
          }
          duration = clamp.duration;
        }

        // Pay for the works. Trimmed to the per-kind cap and then to what the
        // treasury can actually cover, on the same trim-don't-reject principle
        // as `billConstruction`: a partly affordable programme is partly
        // delivered, which reads the way a partial check reads. Only a treasury
        // that cannot buy a single unit is refused outright.
        let effect: OrderEffect | undefined;
        let invested = 0;
        // A programme takes berths as an open build does, from the same yards.
        if (op.onComplete?.kind === 'commission_ships' && programmeBerths && yardCapacity) {
          const perHull = HULL_SPEC[op.onComplete.hull].tonnage;
          const left = yardCapacityFor(state, op.factionId) - (programmeTons.get(op.factionId) ?? 0);
          const fits = Math.max(0, Math.floor(left / perHull));
          if (fits === 0) {
            reject(raw, 'illegal_value', say`${possessive(nameFor(state, op.factionId))} {works} have no {capacities} left this turn for a ${unitWord(op.onComplete.hull)} programme.`);
            break;
          }
          if (op.onComplete.magnitude > fits) {
            const note = say`${possessive(nameFor(state, op.factionId))} {works} have {capacities} for ${fits} ${unitWord(op.onComplete.hull)}(s) this turn; the programme lays down ${fits} of ${op.onComplete.magnitude}.`;
            notes.push(note);
            logEvent(state, 'clamp', note, op.factionId);
            op.onComplete = { ...op.onComplete, magnitude: fits };
          }
        }
        if (op.onComplete) {
          const treasury = state.factions.find((f) => f.id === op.factionId)!;
          const site = getSystem(state, op.targetId)!;
          const trim = trimOrderEffect(
            state,
            site,
            op.factionId,
            op.onComplete,
            treasury.credits,
          );
          if (!trim) {
            // The ORDER still goes out; only the payload is dropped. Exactly
            // the rule `boundPayloadsToOutcome` applies when the check failed —
            // "the order itself is never dropped, only its payload" — and it
            // was inconsistent here: the same situation was answered two ways
            // depending on *why* the payload could not be delivered, and the
            // affordability branch threw the whole order away.
            //
            // Quote the price. A development that crosses into hub status can
            // cost several turns of income, and "you cannot afford it" is only
            // actionable if the player is told what it would have taken.
            const asked = priceOrderEffect(state, site, op.factionId, op.onComplete);
            const note = say`${op.onComplete.kind} at ${site.name} would cost ${asked} {money_units} and ${op.factionId} has ${treasury.credits}; the order goes out with nothing commissioned.`;
            notes.push(note);
            logEvent(state, 'clamp', note, op.factionId);
          } else {
            effect = trim.effect;
            invested = trim.cost;
            treasury.credits -= invested;
            if (effect.kind === 'commission_ships' && programmeBerths) {
              programmeTons.set(
                op.factionId,
                (programmeTons.get(op.factionId) ?? 0) + effect.magnitude * HULL_SPEC[effect.hull].tonnage,
              );
            }
            if (trim.from !== undefined) {
              const why =
                trim.reason === 'cap'
                  ? 'that is the most one programme can deliver'
                  : 'that is all the treasury could cover';
              const trimNote = `Trimmed ${op.onComplete.kind} from ${trim.from} to ${effect.magnitude}; ${why}.`;
              notes.push(trimNote);
              logEvent(state, 'clamp', trimNote, op.factionId);
            }
          }
        }

        // Officers sailing with this fleet. Three guards on a NAMED officer,
        // because a model asked for one will eventually invent one: they must be
        // this faction's, alive, and standing at the origin — a commander cannot
        // join a squadron they are nowhere near. One who fails is left behind
        // with a note rather than rejecting the whole order: the fleet still
        // sails, it simply sails without them.
        //
        // **Resolved by NAME, not only by id**, the same lookup the knife uses,
        // and scoped to this power's own roster so a name that could only mean
        // a rival's officer resolves to nobody rather than to them. A playtest
        // produced `"Marcia Galba"` three turns running, and an id-only match
        // dropped every one while the narrative said they were aboard.
        //
        // **And an officer is a unit of the fleet (item 122)**, so when the
        // WHOLE port sails — no `force` given — everyone standing there sails
        // with it, exactly as every hull does. Otherwise a fleet ordered out
        // entire left its commander standing on an empty quay. A partial force
        // takes only the officers it names. Before this, one officer an order
        // and only by name.
        const riding: string[] = [];
        const asked = officerUnits ? op.officers : op.officers.slice(0, 1);
        for (const query of asked) {
          const named =
            (officerByName
              ? resolveCommander(state.commanders, query, (c) => c.factionId === op.factionId)
              : undefined) ?? (state.commanders ?? []).find((c) => c.id === query);
          if (named && riding.includes(named.id)) continue;
          const ok =
            named &&
            named.factionId === op.factionId &&
            named.status === 'active' &&
            named.atSystemId === op.originId &&
            isMovementType(op.type);
          if (ok) {
            riding.push(named.id);
            named.atSystemId = null;
          } else {
            const why = !named
              ? 'no such officer'
              : named.factionId !== op.factionId
                ? 'that officer serves another power'
                : named.status !== 'active'
                  ? 'that officer is lost'
                  : !isMovementType(op.type)
                    ? say`only a {group} movement carries an officer`
                    : `${named.name} is not at ${nameFor(state, op.originId)}`;
            // The journal-7 wording is kept exactly, since it is replayed into
            // the event log; the current one names the person and the WORLD —
            // the old note ran a system id through a faction lookup and printed
            // "is not at ark-3".
            const worldName = (id: string | null): string =>
              id === null ? 'under way' : `at ${state.systems.find((x) => x.id === id)?.name ?? id}`;
            const note = !officerUnits
              ? say`{Group} {moves} without a named officer: ${why}.`
              : !named
                ? say`{Group} {moves} without "${query}": no officer of ${nameFor(state, op.factionId)} answers to that name.`
                : say`{Group} {moves} without ${named.name}: ${
                    named.factionId !== op.factionId || named.status !== 'active' || !isMovementType(op.type)
                      ? why
                      : `they are ${worldName(named.atSystemId)}, not ${worldName(op.originId).slice(3)}`
                  }.`;
            notes.push(note);
            logEvent(state, 'clamp', note, op.factionId);
          }
        }
        if (officerUnits && isMovementType(op.type) && (op.force === undefined || sailingWholePort)) {
          for (const c of activeCommanders(state.commanders, op.factionId)) {
            if (c.atSystemId !== op.originId || riding.includes(c.id)) continue;
            riding.push(c.id);
            c.atSystemId = null;
          }
        }
        // A fleet's commander sails with it; anyone else aboard rides as a
        // passenger. A commander who does not sail — not standing at the
        // origin — leaves it uncommanded under way.
        if (departing && sailing?.commanderId) {
          const chief = (state.commanders ?? []).find((c) => c.id === sailing!.commanderId);
          if (chief && chief.status === 'active' && chief.atSystemId === op.originId && !riding.includes(chief.id)) {
            riding.push(chief.id);
            chief.atSystemId = null;
          }
        }
        if (departing) departing = { ...departing, commanderId: departing.commanderId && riding.includes(departing.commanderId) ? departing.commanderId : null };

        // One jump between two worlds this power holds, with no rival's ships
        // over the target, is a shuffle inside its own territory: it lands in
        // the batch, where the rest of the turn sees it. Anything else sails
        // and is resolved on arrival — an attack, a voyage, a sweep of a
        // squatter. One move intent, and the reducer decides which it is, so
        // the model never has to pick a mechanism and cannot pick the wrong one.
        // Once a batch: hulls that landed at once on a world do not jump on from
        // it in the same batch, or a chain of one-jump moves crosses the map in
        // a turn (playtest 2026-10-18, B2). The second leg sails.
        const chained = oneJumpOnce && landedAtOnce.has(`${op.factionId}:${op.originId}`);
        if (
          shipIntents &&
          !chained &&
          isMovementType(op.type) &&
          movesAtOnce(state, op.factionId, op.originId, op.targetId)
        ) {
          const dest = getSystem(state, op.targetId)!;
          withFleet(op.factionId, departing, () => addStackAt(dest, op.factionId, force));
          landedAtOnce.add(`${op.factionId}:${dest.id}`);
          for (const c of state.commanders ?? []) {
            if (riding.includes(c.id)) c.atSystemId = dest.id;
          }
          const aboard = riding.length > 0
            ? `, ${riding.map((id) => (state.commanders ?? []).find((c) => c.id === id)?.name ?? id).join(' and ')} with them`
            : '';
          const note = `${nameFor(state, op.factionId)} moves ${describeStack(force)} from ${getSystem(state, op.originId)!.name} to ${dest.name}${aboard}.`;
          notes.push(note);
          logEvent(state, 'order', note, op.factionId);
          break;
        }

        // Unlabelled work says what it is and where, so two of a kind under way
        // are two rows a player can tell apart: two envoys were both "political
        // maneuver", with nothing in the Orders tab to say where either went.
        const targetName = getSystem(state, op.targetId)?.name ?? op.targetId;
        const plainLabel =
          effect?.kind === 'court'
            ? `envoy to ${targetName}`
            : `${orderWord(filedType)} ${isMovementType(op.type) ? 'to' : 'at'} ${targetName}`;
        const order: PendingOrder = {
          id: mintOrderId(state),
          factionId: op.factionId,
          type: filedType,
          originId: op.originId,
          targetId: op.targetId,
          durationTurns: duration,
          progress: 0,
          interruptible: op.interruptible,
          officers: riding,
          onInterrupt: op.onInterrupt,
          visibility: [...new Set(op.visibility.filter(factionExists))],
          // A fleet's name goes on its voyage, so every reader of the label —
          // the briefing, the log, the map — says which fleet it is.
          // Unless the label already says which fleet it is.
          label: departing && !departing.detached && !(op.label ?? '').toLowerCase().includes(fleetName(op.factionId, departing).toLowerCase())
            ? `${fleetName(op.factionId, departing)}: ${op.label || plainLabel}`
            : op.label || plainLabel,
          durationRationale: rationale,
          path,
          force,
          onComplete: effect,
          investedCredits: invested,
          ...(op.dark ? { dark: { turns: 0, heat: 0 } } : {}),
          ...(departing ? { fleet: departing } : {}),
          ...(op.holdLanding && isMovementType(op.type) ? { holdLanding: true as const } : {}),
        };
        state.pendingOrders.push(order);
        {
          // What the order does to another power, for the lines that forbid it.
          const holder = getSystem(state, op.targetId)?.controllerFactionId ?? null;
          const other = holder && holder !== op.factionId ? holder : null;
          if (isMovementType(op.type) && other && !isGuestOf(state, op.factionId, other)) {
            const named = op.breaks ? state.treaties.find((t) => t.id === op.breaks && t.parties.includes(other)) : undefined;
            const bound =
              named !== undefined ||
              treatyBetween(state.treaties, state.turn, op.factionId, other, PEACE_TREATIES) !== undefined ||
              truceBetween(state.truces, state.turn, op.factionId, other) !== undefined;
            if (bound) recordAct('pact_attack_ordered', op.factionId, [other]);
          }
          // Troops sent at a world the mover does not hold, a guest's excepted:
          // conquest of a rival's world or of one that answers to nobody.
          // The player's own declared move is read where its troops would go
          // down instead (journal version 41, `BattleRules.approachStop`).
          if (
            isMovementType(op.type) &&
            holder !== op.factionId &&
            !isGuestOf(state, op.factionId, holder) &&
            (force.lifter ?? 0) > 0 &&
            !op.holdLanding &&
            !declaredByPlayer
          ) {
            recordAct('invasion_launched', op.factionId, [other]);
          }
          // A landing with nothing to land with. "Land troops on Ithaal" from
          // a squadron of battleships was rolled, narrated as shuttles going in,
          // and took station — with nothing saying why (bughunt 2026-10-28).
          // Said at the end of the batch, when every move in it is known: a
          // battle line and its lifter are often sent as two moves.
          if (
            isMovementType(op.type) &&
            holder !== op.factionId &&
            !isGuestOf(state, op.factionId, holder) &&
            !op.holdLanding &&
            (getSystem(state, op.targetId)?.garrison ?? 0) > 0
          ) {
            landings.push({ factionId: op.factionId, targetId: op.targetId, label: order.label, lift: force.lifter ?? 0 });
          }
          if (op.type === 'blockade') recordAct('blockade_ordered', op.factionId, [other]);
          if (op.type === 'commerce_raiding') recordAct('raid_ordered', op.factionId, [other]);
          // A raid takes nothing from a power it cannot land on, and the
          // order was accepted without a word: a raider sent at its own
          // paymaster's world spent the action learning nothing (bughunt
          // 2026-10-28). Only other powers' cargo through the world is taken.
          if (op.type === 'commerce_raiding' && other && !raidLandsOn(state.treaties, state.turn, op.factionId, other)) {
            notes.push(
              say`${possessive(nameFor(state, other))} own shipping is not ${possessive(nameFor(state, op.factionId))} to take — a letter of marque, protection or a trade accord stands between them — so the raid at ${getSystem(state, op.targetId)?.name ?? op.targetId} takes only other powers' {goods} through it.`,
            );
          }
        }
        const delivers = effect
          ? say`, to deliver ${describeOrderEffect(effect)} for ${invested} {money_units}`
          : '';
        // Secret work is logged for the people who can see it and nobody else.
        // This line named the label, duration, target, payload and price of an
        // order the fog had just redacted out of `pendingOrders` — so the
        // redaction was decorative for anyone who read the log.
        logEvent(
          state,
          'order',
          `${nameFor(state, op.factionId)} begins ${order.label} (${duration} turn${duration === 1 ? '' : 's'}) at ${getSystem(state, op.targetId)?.name ?? op.targetId}${delivers}.`,
          op.factionId,
          isPublicOrderType(order.type) ? null : [op.factionId, ...order.visibility],
        );
        break;
      }

      case 'recruit_commander': {
        if (actor && op.factionId !== actor) {
          reject(raw, 'illegal_value', 'A power appoints only its own officers.');
          break;
        }
        const faction = state.factions.find((f) => f.id === op.factionId);
        if (!faction) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        const post = getSystem(state, op.systemId);
        if (!post || post.controllerFactionId !== op.factionId) {
          reject(
            raw,
            'no_presence',
            say`An officer reports to a {node} you hold; ${op.systemId} is not one.`,
          );
          break;
        }
        if (activeCommanders(state.commanders, op.factionId).length >= MAX_ACTIVE_COMMANDERS) {
          reject(
            raw,
            'illegal_value',
            `${faction.name} already has ${MAX_ACTIVE_COMMANDERS} officers in post.`,
          );
          break;
        }

        // Bringing one home: they are already a person the world knows about, so
        // the asset is spent and the record they built is restored intact. That
        // is the point of the pointer — a copy would have made the roster and
        // the warehouse disagree about the same woman.
        if (op.fromAssetId !== null) {
          const held = (state.assets ?? []).find((a) => a.id === op.fromAssetId);
          if (!held || held.commanderId === null) {
            reject(raw, 'illegal_value', `Asset "${op.fromAssetId}" is not a captured officer.`);
            break;
          }
          if (held.heldBy !== op.factionId) {
            reject(raw, 'no_presence', 'You are not holding that officer.');
            break;
          }
          const them = (state.commanders ?? []).find((c) => c.id === held.commanderId);
          if (!them || them.status !== 'captured') {
            reject(raw, 'illegal_value', 'That officer is not in anybody’s hands.');
            break;
          }
          // Only your own come back. Turning somebody else's admiral is a far
          // larger idea, and nothing here should make it look built.
          if (them.factionId !== op.factionId) {
            reject(
              raw,
              'illegal_value',
              `${them.name} serves ${nameFor(state, them.factionId)}; releasing their is not appointing them.`,
            );
            break;
          }
          them.status = 'active';
          them.atSystemId = post.id;
          state.assets = (state.assets ?? []).filter((a) => a.id !== held.id);
          const back = `${them.name} is restored to post at ${post.name}, ${them.battles} engagement${them.battles === 1 ? '' : 's'} behind them.`;
          notes.push(back);
          logEvent(state, 'narrative', back, op.factionId);
          break;
        }

        // **Off the Lists** (journal version 20): the officer named, or the
        // first listed of the school named. One who has served goes back in
        // post for nothing; a new one costs what an appointment always has.
        if (officerLists) {
          const listed = listedOfficers(state.commanders, op.factionId);
          const pick = op.officer
            ? resolveCommander(listed, op.officer, (c) => !op.school || c.archetype === op.school)
            : op.school
              ? (listed.find((c) => c.archetype === op.school) ?? null)
              : null;
          if (!pick) {
            reject(
              raw,
              'illegal_value',
              op.officer || op.school
                ? `Nobody on ${possessive(faction.name)} Lists answers to ${op.officer ? `"${op.officer}"` : `the ${op.school} school`}. Listed: ${listed.map((c) => c.name).join(', ') || 'nobody'}.`
                : 'An appointment names an officer off the Lists, or a school — lineofbattle, gunnery, convoy or assault — to send its first.',
            );
            break;
          }
          const price = pick.commissioned ? 0 : COMMANDER_COST;
          if (faction.credits < price) {
            reject(
              raw,
              'insufficient_credits',
              `Appointing an officer costs ${COMMANDER_COST}; ${faction.name} holds ${faction.credits}.`,
            );
            break;
          }
          faction.credits -= price;
          pick.status = 'active';
          pick.atSystemId = post.id;
          pick.appointedTurn = state.turn;
          pick.commissioned = true;
          const note = `${faction.name} appoints ${pick.name} at ${post.name}${price === 0 ? `, back in post with ${pick.battles} engagement${pick.battles === 1 ? '' : 's'} behind them` : ''}.`;
          notes.push(note);
          logEvent(state, 'narrative', note, op.factionId);
          break;
        }

        if (faction.credits < COMMANDER_COST) {
          reject(
            raw,
            'insufficient_credits',
            `Appointing an officer costs ${COMMANDER_COST}; ${faction.name} holds ${faction.credits}.`,
          );
          break;
        }
        faction.credits -= COMMANDER_COST;
        const salt = `recruit:${op.factionId}:${state.turn}:${(state.commanders ?? []).length}`;
        // A fresh appointment ROLLS a school, where a successor inherits one:
        // hiring is where a power changes what it is good at, and inheritance is
        // where an institution carries on. If hiring inherited too, a power
        // would be locked to its opening archetype for the whole campaign.
        const school = commanderArchetype(op.factionId, state.turn, salt, fourSchools);
        const hired: Commander = {
          id: `cmd-${op.factionId}-${state.turn}-${(state.commanders ?? []).length}`,
          factionId: op.factionId,
          name: namePerson(state, op.factionId, salt, school, uniqueFamilies, (n) =>
            commanderName(op.factionId, state.turn, `${salt}:${n}`, school, tenGivenNames),
            tenGivenNames,
          ),
          archetype: school,
          appointedTurn: state.turn,
          battles: 0,
          status: 'active',
          atSystemId: post.id,
        };
        (state.commanders ??= []).push(hired);
        const note = `${faction.name} commissions ${hired.name} at ${post.name}.`;
        notes.push(note);
        logEvent(state, 'narrative', note, op.factionId);
        break;
      }

      case 'cancel_order': {
        const idx = state.pendingOrders.findIndex((o) => o.id === op.orderId);
        if (idx === -1) {
          reject(raw, 'unknown_order', `No pending order "${op.orderId}".`);
          break;
        }
        const [removed] = state.pendingOrders.splice(idx, 1);
        recordEnded(state, removed!, 'cancelled');
        // Recalling a movement brings its ships home. Splicing the order out
        // without this quietly destroyed the fleet it was carrying.
        if (isMovementType(removed!.type) && hullsIn(removed!.force) > 0) {
          const home = state.systems.find((sys) => sys.id === removed!.originId);
          if (home) {
            withFleet(removed!.factionId, removed!.fleet, () => addStackAt(home, removed!.factionId, removed!.force));
          }
        }
        // And the officer aboard it, for the same reason and with the same
        // failure if it is forgotten: the order carries them, so splicing it out
        // leaves their in transit on a voyage that no longer exists.
        returnRider(state, removed!, removed!.originId);
        // Recalling your own order is orderly, so the works return what they
        // have not yet cut into — the same principle that brings a recalled
        // fleet's ships home rather than destroying them. An *interruption* is
        // different: `onInterrupt: 'cancel'` means the work was lost, not
        // stood down, so nothing comes back there.
        let recovered = 0;
        if (removed!.investedCredits > 0) {
          const left = Math.max(0, removed!.durationTurns - removed!.progress);
          // A queue's outlay is already only what it has not laid down.
          recovered = removed!.queued
            ? removed!.investedCredits
            : Math.round(removed!.investedCredits * (left / removed!.durationTurns));
          const owner = state.factions.find((f) => f.id === removed!.factionId);
          if (owner) owner.credits += recovered;
        }
        const returned = recovered > 0 ? say` ${recovered} {money_units} recovered from the works.` : '';
        logEvent(
          state,
          'order',
          `${removed!.label} cancelled.${returned} ${op.reason}`.trim(),
          removed!.factionId,
          orderAudience(removed!),
        );
        break;
      }

      case 'interrupt_order': {
        const order = state.pendingOrders.find((o) => o.id === op.orderId);
        if (!order) {
          reject(raw, 'unknown_order', `No pending order "${op.orderId}".`);
          break;
        }
        if (!order.interruptible) {
          reject(
            raw,
            'not_interruptible',
            `Order "${op.orderId}" (${order.label}) is flagged not interruptible.`,
          );
          break;
        }
        // **Interrupting somebody else's programme takes being there.** The op
        // checked the order existed and was interruptible and nothing else, so
        // a declared action reached across the galaxy and stood down a rival's
        // works — measured in a playtest, where an invasion's resolution
        // suspended the Combine's fortification at Oridin before the fleet had
        // arrived, and the reducer even refunded the Combine its 60 credits.
        // Worse, `COVERT_CATEGORIES` means some of those orders are rumours to
        // the actor: it could cancel a programme it is not allowed to see.
        //
        // The same presence line interdiction, suborning and a works payload
        // already draw — ships at the origin or the target. Your OWN order
        // needs nothing, which is what `cancel_order` is for; this is the path
        // for reaching into a rival's, and reaching needs a hand.
        const mine = actor === undefined || order.factionId === actor;
        // A fleet under way is met where it arrives, and the battle decides
        // what becomes of it. An order cannot stand somebody else's down: a
        // critical success wrote `interrupt_order` on a rival's relief fleet
        // and sent eight battleships home with no shot fired (playtest
        // 2026-10-18, D3).
        if (fleetsMeetInBattle && !mine && isMovementType(order.type)) {
          reject(
            raw,
            'illegal_value',
            say`${possessive(nameFor(state, order.factionId))} {group} under way is not stood down by an order; it is met where it arrives.`,
          );
          break;
        }
        const standsAt = (systemId: string): boolean => {
          const sys = getSystem(state, systemId);
          return sys !== undefined && hullsAt(sys, actor!) > 0;
        };
        const reach = !interruptNeedsReach || mine || standsAt(order.originId) || standsAt(order.targetId);
        if (!reach) {
          reject(
            raw,
            'no_presence',
            say`${nameFor(state, actor!)} has no {units_alt} at ${[...new Set([order.originId, order.targetId])].map((id) => systemName(state, id)).join(' or ')} to interrupt "${order.label}" with — reaching into somebody else's programme takes being there.`,
          );
          break;
        }
        const outcome = resolveInterrupt(state, order, op.reason, mine ? undefined : actor);
        notes.push(outcome);
        break;
      }

      case 'extend_order': {
        const order = state.pendingOrders.find((o) => o.id === op.orderId);
        if (!order) {
          reject(raw, 'unknown_order', `No pending order "${op.orderId}".`);
          break;
        }
        if (isMovementType(order.type)) {
          reject(
            raw,
            'illegal_value',
            say`Movement durations are computed from the {route_alt} graph and cannot be extended.`,
          );
          break;
        }
        if (order.queued) {
          reject(raw, 'illegal_value', say`The {works}' queue is laid down at their run rate and cannot be extended; more industry is what speeds it.`);
          break;
        }
        // Clamped to the documented ceiling. This was a bare `+=`, so an order
        // could be extended without limit — a playtest inherited one at 10
        // turns against `MAX_DURATION` 5 and "Nothing takes longer than 5
        // turns", and an unbounded `remaining` was the multiplier on the
        // interrupt-refund exploit.
        const wanted = order.durationTurns + op.additionalTurns;
        order.durationTurns = Math.min(wanted, MAX_DURATION);
        if (wanted > order.durationTurns) {
          const trim = `${order.label} cannot run past ${MAX_DURATION} turns; extended to ${order.durationTurns} rather than ${wanted}.`;
          notes.push(trim);
          logEvent(state, 'clamp', trim, order.factionId);
        }
        logEvent(
          state,
          'order',
          `${order.label} extended by ${op.additionalTurns} to ${order.durationTurns} turns. ${op.reason}`.trim(),
          order.factionId,
          orderAudience(order),
        );
        break;
      }

      case 'accelerate_order': {
        const order = state.pendingOrders.find((o) => o.id === op.orderId);
        if (!order) {
          reject(raw, 'unknown_order', `No pending order "${op.orderId}".`);
          break;
        }
        if (isMovementType(order.type)) {
          reject(
            raw,
            'illegal_value',
            say`Movement cannot be accelerated; a {step} takes a turn regardless of spending.`,
          );
          break;
        }
        if (order.queued) {
          reject(raw, 'illegal_value', say`The {works}' queue is laid down at their run rate and cannot be accelerated; more industry is what speeds it.`);
          break;
        }
        const faction = state.factions.find((f) => f.id === order.factionId);
        if (!faction) {
          reject(raw, 'unknown_faction', `No faction "${order.factionId}".`);
          break;
        }
        const current: FibScale = isFibScale(order.durationTurns)
          ? order.durationTurns
          : toFibBucket(order.durationTurns);
        if (current === 1) {
          reject(raw, 'illegal_value', `"${order.label}" is already at the 1-turn minimum.`);
          break;
        }
        const cost = accelerationCost(current);
        if (faction.credits < cost) {
          reject(
            raw,
            'insufficient_credits',
            say`${faction.name} needs ${cost} {money_units} to accelerate "${order.label}" but holds ${faction.credits}.`,
          );
          break;
        }
        const next = dropOneBucket(current);
        faction.credits -= cost;
        order.durationTurns = Math.max(next, order.progress + 1);
        logEvent(
          state,
          'order',
          say`${faction.name} spends ${cost} {money_units}: ${order.label} ${current} -> ${order.durationTurns} turns.`,
          faction.id,
          orderAudience(order),
        );
        break;
      }

      case 'form_treaty': {
        // A treaty binds a power other than the actor, and consent is a thing
        // only a conversation can establish. Measured live: "sign a mutual
        // defence pact with the Iron Vigil" was priced as an influence check at
        // DC 17 against a power at -45 disposition, and a good roll would have
        // bound them to it — pledged hulls, income and all — without the Vigil
        // ever being asked. The op is absent from `ModelOpSchema` for that
        // reason; this is the reducer saying the same thing, so a journal or a
        // hand-written batch cannot route around it either.
        if (source === 'model') {
          reject(
            raw,
            'needs_consent',
            'A treaty cannot be declared into existence: the other party has to agree to it. Open a channel with them (/talk) and negotiate — the ops are emitted from what is actually agreed there.',
          );
          break;
        }
        const unknown = op.parties.find((id) => !factionExists(id));
        if (unknown) {
          reject(raw, 'unknown_faction', `No faction "${unknown}".`);
          break;
        }
        if (op.parties[0] === op.parties[1]) {
          reject(raw, 'illegal_value', 'A treaty needs two distinct parties.');
          break;
        }
        const badSystem = [
          ...op.terms.territory,
          ...op.terms.incomeShares.map((c) => c.systemId),
        ].find((id) => !systemExists(id));
        if (badSystem) {
          reject(raw, 'unknown_system', say`No {node_alt} "${badSystem}" in treaty terms.`);
          break;
        }
        // Goods flow under an accord about lanes, and only between the two
        // powers that signed it. See `COMMODITY_PER_TURN`.
        if (op.terms.commodities.length > 0) {
          if (op.treatyType !== 'trade_accord') {
            reject(
              raw,
              'illegal_value',
              say`Goods flow under a trade_accord, not a ${op.treatyType}. Record the flow on the accord that opens the {routes}.`,
            );
            break;
          }
          const stranger = op.terms.commodities.find((id) => !op.parties.includes(id));
          if (stranger) {
            reject(
              raw,
              'illegal_value',
              `${stranger} did not sign this accord, so it cannot be made to send its goods under it.`,
            );
            break;
          }
        }
        // A coalition is against somebody, named; a mutual defence pact is
        // against anyone. `against` is what tells them apart, so it is required
        // on the one and refused on everything else.
        const against = op.terms.against ?? [];
        if (op.treatyType === 'coalition') {
          if (against.length === 0) {
            reject(
              raw,
              'illegal_value',
              'A coalition names the powers it is against in terms.against. A pact against anyone is a mutual_defense.',
            );
            break;
          }
          const bad = against.find((id) => !factionExists(id) || op.parties.includes(id));
          if (bad) {
            reject(raw, 'illegal_value', `A coalition is against powers outside it; "${bad}" is not one.`);
            break;
          }
        } else if (against.length > 0) {
          reject(
            raw,
            'illegal_value',
            `Only a coalition names whom it is against, not a ${op.treatyType}. Record a pact against named powers as a coalition.`,
          );
          break;
        }
        // The worlds a defence pact answers for: a party's own, on a pact.
        const defends = op.terms.defends ?? [];
        if (defends.length > 0) {
          if (!(DEFENCE_PACTS as readonly string[]).includes(op.treatyType)) {
            reject(raw, 'illegal_value', say`Only a defence pact or a coalition names the {nodes} it defends, not a ${op.treatyType}.`);
            break;
          }
          const bad = defends.find((id) => !op.parties.includes(getSystem(state, id)?.controllerFactionId ?? ''));
          if (bad) {
            reject(raw, 'illegal_value', say`A pact defends the parties' own {nodes}; ${getSystem(state, bad)?.name ?? `"${bad}"`} is not one.`);
            break;
          }
        }
        // A marriage names the two it weds, one of each party, both unwed: one
        // seated, and one off the other party's Lists who goes to live at the
        // seated spouse's court as its ward. Names resolve here, so the treaty
        // records ids, and the ward is whichever came off the Lists.
        const spouses = op.terms.spouses ?? [];
        if (op.treatyType === 'marriage') {
          if (spouses.length !== 2) {
            reject(raw, 'illegal_value', 'A marriage names one notable of each party in terms.spouses.');
            break;
          }
          const eligible = (party: string) => (n: Notable) =>
            notablesPower(n) === party && n.spouseId === null && (n.systemId !== null || whereabouts(state, n) === 'listed');
          const wed = op.parties.map(
            (party) => spouses.map((q) => resolveNotable(state, q, eligible(party))).find((n) => n !== null) ?? null,
          );
          const missing = op.parties.find((_, i) => wed[i] === null);
          if (missing !== undefined) {
            reject(raw, 'illegal_value', `terms.spouses names no unwed notable of ${nameFor(state, missing)}'s, seated or on its Lists.`);
            break;
          }
          const seatedOnes = wed.filter((n) => n!.systemId !== null);
          if (seatedOnes.length !== 1) {
            reject(
              raw,
              'illegal_value',
              seatedOnes.length === 2
                ? 'A marriage takes one seated notable and one off the other party’s Lists, who goes to live at the seated one’s court; both of these sit seats.'
                : 'A marriage takes one seated notable and one off the other party’s Lists; neither of these sits a seat.',
            );
            break;
          }
          op.terms.spouses = wed.map((n) => n!.id);
          const giver = wed.find((n) => n!.systemId === null)!;
          if (op.terms.ward && resolveNotable(state, op.terms.ward, (n) => n.id === giver.id) === null) {
            reject(raw, 'illegal_value', `The ward is the spouse who comes off the Lists — ${giver.name}.`);
            break;
          }
          op.terms.ward = giver.id;
        } else if (spouses.length > 0 || op.terms.ward) {
          reject(raw, 'illegal_value', `Only a marriage names spouses or a ward, not a ${op.treatyType}.`);
          break;
        }
        // A per-turn flow is the one treaty term that compounds, and it was
        // unbounded — which made it strictly the better way to move money out
        // of a negotiation than the capped one-off `adjust_credits`. Trimmed
        // rather than rejected: the arrangement is still real at a smaller
        // number, the same shape as `MAX_COMMITMENT_INCOME`.
        // The raider's ledger: protection and a letter of marque are terms of
        // a commercial deal, so they ride on a `contract`, which already carries
        // the fee. See `CommissionSchema`.
        const protection = op.terms.protection ?? [];
        const commission = op.terms.commission;
        if ((protection.length > 0 || commission) && op.treatyType !== 'contract') {
          reject(
            raw,
            'illegal_value',
            `Protection and a letter of marque are terms of a contract, not a ${op.treatyType}. Record the deal as a contract carrying its fee.`,
          );
          break;
        }
        const unprotected = protection.find((id) => !op.parties.includes(id));
        if (unprotected) {
          reject(raw, 'illegal_value', `${unprotected} did not sign this contract, so it cannot be protected under it.`);
          break;
        }
        if (commission) {
          if (!op.parties.includes(commission.raider)) {
            reject(raw, 'illegal_value', `${commission.raider} did not sign this contract, so it cannot be commissioned under it.`);
            break;
          }
          const bad = commission.against.find((id) => !factionExists(id) || op.parties.includes(id));
          if (bad) {
            reject(raw, 'illegal_value', `A letter of marque names powers outside the contract to raid; "${bad}" is not one.`);
            break;
          }
          // The paymaster pays the raider. A marque written with the raider
          // paying its paymaster a stipend landed from a persona that had the
          // direction backwards (bughunt 2026-10-28). Journal version 34.
          const paymaster = op.parties.find((p) => p !== commission.raider);
          if (marqueStipendToRaider && (op.terms.incomePerTurn?.[commission.raider] ?? 0) < 0 && paymaster) {
            reject(
              raw,
              'illegal_value',
              `In a letter of marque ${nameFor(state, paymaster)} pays ${nameFor(state, commission.raider)}: the stipend runs to the raider, never from it.`,
            );
            break;
          }
        }
        const terms = {
          ...op.terms,
          incomePerTurn: { ...op.terms.incomePerTurn },
          ...(commission && commission.share > MAX_COMMISSION_SHARE
            ? { commission: { ...commission, share: MAX_COMMISSION_SHARE } }
            : {}),
        };
        if (commission && commission.share > MAX_COMMISSION_SHARE) {
          const note = `Trimmed a letter of marque's share of ${commission.share}% to ${MAX_COMMISSION_SHARE}%.`;
          notes.push(note);
          logEvent(state, 'clamp', note, commission.raider);
        }
        for (const [who, amount] of Object.entries(terms.incomePerTurn)) {
          const bounded = Math.max(
            -MAX_TREATY_INCOME_PER_TURN,
            Math.min(MAX_TREATY_INCOME_PER_TURN, amount),
          );
          if (bounded !== amount) {
            terms.incomePerTurn[who] = bounded;
            const note = `Trimmed a treaty flow of ${amount} to ${bounded} per turn for ${who} (ceiling ${MAX_TREATY_INCOME_PER_TURN}).`;
            notes.push(note);
            logEvent(state, 'clamp', note, who);
          }
        }

        // A treaty flow is a TRANSFER, and it has to conserve.
        //
        // Nothing required the entries to sum to zero, so a negotiated "joint
        // venture that pays both houses" landed as `{drajk: 30, meridian: 20}`
        // — both positive, from nowhere. A playtest closed four of them and
        // conjured 480 credits a turn galaxy-wide, roughly a sixth of the
        // economy, at a cost of zero action points because diplomacy is
        // unmetered. No NPC ever objected: in fiction the arrangement is
        // Pareto-improving, so all four counterparties negotiated the number
        // *upward*.
        //
        // **Both parties profiting is a legitimate deal — it just is not this
        // field.** The game has three income mechanisms and this one was
        // silently absorbing all three, while being the most generous:
        //
        // - a joint venture that pays both sides is an `establish_commitment`,
        //   whose `incomePerTurn` is deliberately ONE scalar every bound
        //   faction reads the same way, bounded at `MAX_COMMITMENT_INCOME` and
        //   again by an influence-derived per-faction ceiling — precisely
        //   because a commitment is the easiest place in the game for a model
        //   to invent revenue;
        // - a share of one world's take is `incomeShares`, conserved by that
        //   system's own worth;
        // - a transfer is this, and it exists at all *because* a commitment
        //   cannot be directional. `MAX_TREATY_INCOME_PER_TURN` is literally
        //   `MAX_DEBT_PER_TURN`: the ceiling was inherited from debt service.
        //
        // The direction is never guessed. If nothing is being paid, the term
        // creates value and belongs in a commitment, so it is dropped and the
        // treaty stands without it — flipping a party negative would invert a
        // deal both sides agreed to, and which party to flip is a coin toss.
        const flows = Object.entries(terms.incomePerTurn);
        const paid = flows.reduce((n, [, v]) => n + Math.min(0, v), 0);
        const received = flows.reduce((n, [, v]) => n + Math.max(0, v), 0);
        if (received > -paid) {
          if (paid === 0) {
            terms.incomePerTurn = {};
            const note = `A treaty flow paying ${received} per turn with nobody paying it is an arrangement, not a transfer; the treaty stands without it. Record it with establish_commitment, which prices what an arrangement is worth.`;
            notes.push(note);
            logEvent(state, 'clamp', note, op.parties[0]);
          } else {
            // Something IS being paid, so the deal has a direction; the
            // receipts are simply larger than it. Trim them to what is
            // actually leaving a treasury, largest first so the order is
            // deterministic.
            let over = received + paid;
            for (const [who] of flows
              .filter(([, v]) => v > 0)
              .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
              if (over <= 0) break;
              const cut = Math.min(over, terms.incomePerTurn[who]!);
              terms.incomePerTurn[who]! -= cut;
              over -= cut;
              if (terms.incomePerTurn[who] === 0) delete terms.incomePerTurn[who];
            }
            const note = `Trimmed a treaty's receipts to the ${-paid} per turn actually being paid; a transfer cannot pay out more than it takes in.`;
            notes.push(note);
            logEvent(state, 'clamp', note, op.parties[0]);
          }
        }

        // Renegotiating a charter added a second treaty and left the first
        // live, so the same system paid the same faction twice and the share
        // ratcheted upward every time it was renegotiated — while the op's own
        // summary said "superseding the prior arrangement". Nothing superseded
        // anything, and the counterparty was never asked whether the old one
        // ended. A new grant of the same system to the same faction, between
        // the same parties, now retires the older grant explicitly.
        for (const share of terms.incomeShares) {
          for (const prior of state.treaties) {
            if (prior.status !== 'active') continue;
            if (prior.parties.length !== op.parties.length) continue;
            if (!op.parties.every((party) => prior.parties.includes(party))) continue;
            if (
              !prior.terms.incomeShares.some(
                (s) => s.systemId === share.systemId && s.factionId === share.factionId,
              )
            ) {
              continue;
            }
            prior.status = 'superseded';
            const note = `Superseded ${prior.id}: ${share.factionId}'s share of ${share.systemId} is now set by the new accord.`;
            notes.push(note);
            logEvent(state, 'diplomacy', note, share.factionId);
          }
        }

        // A treaty whose void condition is ALREADY true is not a treaty.
        //
        // `voidConditionMet` had one caller, in `tickTurn`, so such a deal was
        // recorded `active`, announced, shown in the panel, and killed on the
        // next tick — having paid nothing and been believed by both parties.
        // Measured live: a 15/turn toll voided on the tick it was signed
        // because its `attacks` condition already held at signature, and the
        // counterparty's next reaction described it as an arrangement it was
        // honouring.
        //
        // Refused rather than recorded-and-voided, because a silently void
        // treaty IS the phantom-belief problem. Under atomic batching this
        // fails the accord and the correction pass is told exactly why, so the
        // deal gets re-expressed without the impossible clause instead of
        // evaporating.
        const alreadyVoid = terms.voidsOn
          .map((condition) => voidConditionMet(state, condition))
          .find((why): why is string => why !== null);
        if (alreadyVoid !== undefined) {
          reject(
            raw,
            'already_void',
            `That treaty voids the moment it is signed: ${alreadyVoid}. Drop the condition or settle what triggers it first.`,
          );
          break;
        }

        // CROSS-PARTNER EXCLUSIVITY. Supersession is pair-level, so until this
        // existed the treaty system could not say "I am already bound to
        // somebody else" — which is why every arrangement needing to say it was
        // filed as a `Commitment`, where it is private and was free to walk
        // away from. See `conflictingTreaty` for why this is a field rather
        // than a `voidsOn` condition, and why the same pair supersedes while a
        // different partner is refused.
        const bound = conflictingTreaty(
          state.treaties,
          state.turn,
          op.treatyType,
          op.parties,
          op.exclusive,
        );
        if (bound) {
          const blocked = bound.parties.find((id) => op.parties.includes(id))!;
          const third = bound.parties.find((id) => id !== blocked) ?? 'another power';
          reject(
            raw,
            'treaty_conflict',
            `${nameFor(state, blocked)} is already bound by an exclusive ${treatyWord(bound.type)} with ${nameFor(state, third)} (${bound.id}). That has to be dissolved before another can be entered.`,
          );
          break;
        }

        // A deal agreed subject to ratification is recorded now and inert until
        // its effective turn. `isTreatyLive` gates on `status === 'active'`, so
        // `pending` costs nothing anywhere else.
        const effectiveTurn =
          op.ratifyTurns === undefined ? null : state.turn + op.ratifyTurns;
        const pending = effectiveTurn !== null && effectiveTurn > state.turn;

        // Read BEFORE the treaty exists, since a live peace is one of the
        // things `warsFor` reads — a ceasefire signed between powers at war
        // would otherwise find them already at peace.
        const wereAtWar = warsFor(state, op.parties[0]!).includes(op.parties[1]!);
        // Through the schema, so a live treaty writes its keys in the order a
        // replayed one does — `verifyReplay` and the parity test compare strings.
        const treaty = TreatySchema.parse({
          id: mintId(state, 'tre'),
          type: op.treatyType,
          parties: [...op.parties],
          terms,
          signedTurn: state.turn,
          expiresTurn: op.durationTurns === undefined ? null : state.turn + op.durationTurns,
          effectiveTurn,
          status: (pending ? 'pending' : 'active') as
            | 'active'
            | 'expired'
            | 'broken'
            | 'superseded'
            | 'pending',
          exclusive: op.exclusive,
          summary: op.summary || `${treatyWord(op.treatyType)} between ${op.parties.map((p) => nameFor(state, p)).join(' and ')}`,
        });
        state.treaties.push(treaty);
        // What each party did by signing it, for the lines that forbid it.
        for (const [p, q] of [op.parties, [...op.parties].reverse()] as [string, string][]) {
          recordAct('treaty_signed', p, [q]);
          if ((PEACE_TREATIES as readonly string[]).includes(treaty.type)) recordAct('peace_signed', p, [q]);
          if ((DEFENCE_PACTS as readonly string[]).includes(treaty.type)) recordAct('alliance_signed', p, [q]);
          if (treaty.type === 'marriage') recordAct('marriage_signed', p, [q]);
          if (treaty.type === 'basing_rights') recordAct('basing_granted', p, [q]);
          if (treaty.type === 'tribute' && (treaty.terms.incomePerTurn?.[p] ?? 0) < 0) recordAct('tribute_paid', p, [q]);
          if ((treaty.terms.protection ?? []).includes(p) && treaty.type === 'contract') recordAct('protection_accepted', p, [q]);
          if ((DEFENCE_PACTS as readonly string[]).includes(treaty.type) && (treaty.terms.shipsPledged?.[p] ?? 0) > 0) {
            recordAct('defence_pledged', p, [q]);
          }
        }
        // One live treaty per (pair, type). A pending one supersedes nothing
        // yet — it does so when it is promoted in `tickTurn`, or the parties
        // would have nothing in force while the council deliberates.
        if (!pending) {
          // Read BEFORE supersession, which is what retires the treaty this
          // question is about.
          const renewal = alreadyBound(state, treaty);
          supersedePriorTreaties(state, treaty, notes);
          if (arrangementStanding && !renewal) payTreatyGoodwill(state, treaty, notes, influentialGoodwill);
          if (!renewal) resentCoalition(state, treaty, notes);
          if (truces) leaveTruce(state, treaty, wereAtWar, notes);
        }
        logEvent(
          state,
          'diplomacy',
          pending
            ? `Treaty agreed, pending ratification on turn ${effectiveTurn}: ${treaty.summary}.`
            : `Treaty signed: ${treaty.summary}.`,
          op.parties[0]!,
          // The parties, and nobody else. `treatiesFor` has always scoped the
          // treaty LIST this way; the log entry announcing the same treaty was
          // public, so the scoping was decorative.
          [...op.parties],
        );
        // Signing with a fleet on your throat costs the power holding the fleet.
        // Charged here rather than left to the extraction pass, which was the
        // only thing moving disposition after a negotiation and rewarded a
        // constructive conversation — so the two powers that conceded most to
        // an ultimatum ended up BETTER disposed toward the power extorting them.
        for (const party of op.parties) {
          const other = op.parties.find((p: string) => p !== party);
          if (!other) continue;
          const worlds = underDuressFrom(state, party, other);
          if (worlds <= 0) continue;
          const victim = state.factions.find((f) => f.id === other);
          if (!victim) continue;
          victim.disposition[party] = Math.max(
            -100,
            Math.min(100, (victim.disposition[party] ?? 0) - COERCION_RESENTMENT),
          );
          const note = say`${nameFor(state, other)} signs with ${possessive(nameFor(state, party))} {units_alt} over ${worlds} of its {nodes}: −${COERCION_RESENTMENT} disposition toward ${nameFor(state, party)}.`;
          notes.push(note);
          logEvent(state, 'diplomacy', note, other);
        }

        // A CESSION IS ITS OWN INSTRUMENT, and three guards follow from that.
        //
        // A playtest moved three worlds — one of them the map's greatest
        // junction — inside a `basing_rights` treaty, which grants the right to
        // ENTER without it being an attack and is the exact opposite of a
        // handover. The counterparty's own words in that transcript were
        // "Oridin, no ... garrison standing, no world changes hands", and two of
        // the three systems were never asked for at all.
        //
        // Consent is the part code cannot verify — `form_treaty` is
        // extraction-only because "a transcript is the only place the other
        // party's consent exists", which is true and is NOT the same as the
        // transcript containing consent. What code can insist on is that a
        // cession looks like a cession.
        if (treaty.terms.territory.length > 0) {
          if (op.treatyType !== 'cession') {
            reject(
              raw,
              'illegal_value',
              say`{Nodes} change hands under a \`cession\`, not under a ${op.treatyType}. If ${op.parties.join(' and ')} agreed a handover, record it as one; if they agreed access or trade, it moves no borders.`,
            );
            break;
          }
          // A cession is permanent — `cedeTerritory` is a one-time event and
          // nothing gives the land back when a treaty lapses — so riding one on
          // an instrument that expires promises a return that will never come.
          if (op.durationTurns !== undefined && op.durationTurns !== null) {
            reject(
              raw,
              'illegal_value',
              'A cession does not expire: land changes hands once, and taking it back is a fresh act. Drop the duration, or agree something that is not a handover.',
            );
            break;
          }
          // The actor cannot simply write worlds to itself. A power giving its
          // OWN land away needs no protecting from itself, but acquiring
          // someone else's has to look like a bargain rather than a
          // declaration: a price, or land going back the other way. It does not
          // prove consent and is not claimed to — it makes the bare land-grab,
          // which is what was actually measured, unreachable.
          // Scoped to worlds held by the OTHER PARTY — "I am taking yours" —
          // which is the grab that was measured. A world held by somebody who
          // never signed is neither party's to move, and `cedeTerritory`
          // already ignores it; rejecting there would turn a documented no-op
          // into an error for an accord that is merely sloppy.
          const acquiring = treaty.terms.territory.filter((sysId) => {
            const owner = state.systems.find((x) => x.id === sysId)?.controllerFactionId;
            return (
              owner !== undefined &&
              owner !== null &&
              owner !== actor &&
              op.parties.includes(owner)
            );
          });
          // Paid in credits, or in things handed to the power giving the world
          // up — a cession built from the record carries what the buyer gave
          // as its consideration, whatever it was (design 2026-10-18 §3).
          const paid =
            Object.values(treaty.terms.payment ?? {}).some((n) => (n ?? 0) < 0) ||
            (treaty.terms.assets ?? []).some((a) => op.parties.includes(a.toFactionId) && a.toFactionId !== actor);
          if (actor !== undefined && acquiring.length > 0 && !paid) {
            reject(
              raw,
              'illegal_value',
              say`${acquiring.join(', ')} belongs to somebody else, and nothing in this accord is being given for it. A {node} bought is a {node} paid for — put the price in \`terms.payment\`.`,
            );
            break;
          }
        }

        // A treaty that is live on signature cedes now; a pending one cedes when
        // it comes into force, in `tickTurn`. A cession is a one-time event
        // rather than a term that applies while the treaty is live, so it is
        // NOT undone if the treaty later lapses or is broken — land changes
        // hands once, and taking it back is a fresh act.
        if (!pending) {
          notes.push(...cedeTerritory(state, treaty, worldTakesAssets));
          notes.push(...settleAssetTerms(state, treaty, peopleStanding, wardsStay));
          notes.push(...settleTreatyPayment(state, treaty));
          notes.push(...wed(state, treaty));
        }
        break;
      }

      case 'break_treaty': {
        const treaty = state.treaties.find((t) => t.id === op.treatyId);
        if (!treaty) {
          reject(raw, 'unknown_treaty', `No treaty "${op.treatyId}".`);
          break;
        }
        // Who breaks it: the actor, or — from an accord — the other party,
        // ending a treaty of its own it agreed to end across the table.
        if (op.factionId !== undefined && actor !== undefined && op.factionId !== actor && source !== 'extraction') {
          reject(raw, 'illegal_value', `${nameFor(state, actor)} cannot break a treaty on ${possessive(nameFor(state, op.factionId))} behalf.`);
          break;
        }
        const breaker = op.factionId ?? actor;
        // A treaty is broken by a power bound by it, and only while it stands.
        // Before version 24 neither was asked: any power could declare two
        // others' pact void and leave them 25 colder toward each other, for
        // nothing, and breaking a dead treaty charged again.
        if (breachPrices && breaker !== undefined) {
          if (!treaty.parties.includes(breaker)) {
            reject(
              raw,
              'illegal_value',
              `${nameFor(state, breaker)} is not bound by "${treaty.summary}", so it is not ${possessive(nameFor(state, breaker))} to break. Setting two other powers against each other is an operative's work — a discord mission.`,
            );
            break;
          }
          if (treaty.status !== 'pending' && !isTreatyLive(treaty, state.turn)) {
            reject(raw, 'already_void', `"${treaty.summary}" is no longer in force (${treaty.status}).`);
            break;
          }
        }
        // A marriage carries a ward, whose fate turns on who broke it.
        if (treaty.type === 'marriage' && isTreatyLive(treaty, state.turn) && breaker !== undefined && treaty.parties.includes(breaker)) {
          notes.push(breakMarriage(state, treaty, breaker, 'marriage_repudiated'));
          break;
        }
        treaty.status = 'broken';
        // Tearing up your word is public and costly — see `acts.ts`. A treaty
        // broken by no party (the engine) charges each side's view of the other.
        chargeBreach(state, {
          kind: 'treaty_repudiated',
          breaker: breaker !== undefined && treaty.parties.includes(breaker) ? breaker : null,
          parties: treaty.parties,
        });
        logEvent(state, 'diplomacy', `Treaty broken: ${treaty.summary}. ${op.reason}`.trim());
        // Said, as every other act in a batch is: an accord that ended a
        // letter of marque landed with no line saying so.
        notes.push(`Treaty broken${breaker !== undefined ? ` by ${nameFor(state, breaker)}` : ''}: ${treaty.summary}.`);
        // A marriage broken by nobody's hand — an engine batch — ends with its
        // ward sent home.
        if (treaty.type === 'marriage') notes.push(endMarriage(state, treaty, 'home'));
        break;
      }

      case 'deploy_agent': {
        // Whose operative it is, resolved once. The field is optional because
        // it has exactly one right answer and was the game's largest single
        // source of rejected ops when the model had to supply it — see
        // `DeployAgentOp.ownerFactionId`. A batch that omits it is deploying
        // for whoever is acting, which is the only thing it could have meant.
        const ownerId = op.ownerFactionId ?? actor;
        if (ownerId === undefined) {
          reject(
            raw,
            'illegal_value',
            'An operative needs an owner, and this batch names no acting faction to infer one from.',
          );
          break;
        }
        if (!factionExists(ownerId)) {
          reject(raw, 'unknown_faction', `No faction "${ownerId}".`);
          break;
        }
        // A mission whose effect IS its meaning carries that effect: an
        // embezzler skims, a thief steals. Anything else is replaced with the
        // mission's default and said (playtest 2026-10-16: `theft` written as a
        // watcher three times in three, so no theft ever took a credit). And
        // `steal` belongs to larceny alone. Journal version 22
        // (`LegacyRules.missionEffectsHeld`).
        {
          const allowed = MISSION_EFFECTS[op.mission];
          const misfit = allowed ? !allowed.includes(op.effect.kind) : op.effect.kind === 'steal';
          if (misfit && missionEffectsHeld) {
            const was = op.effect.kind;
            op.effect = DEFAULT_COVERT_EFFECT[op.mission];
            notes.push(`A ${op.mission} operative carries ${describeEffect(op.effect)}, not ${was.replace(/_/g, ' ')}.`);
          }
        }
        // A thief is sent at a rival's thing on the world it is sent to. A name
        // that is the id of something else — the thief's own, or a thing on
        // another world — was carried to the tick and found nothing (playtest
        // 2026-10-18, D1, where it named the sender's own dossier). Dropped
        // here, so the thief takes what is worth most on that world instead.
        const theft = op.effect;
        if (stealNamesARivalsThing && theft.kind === 'steal' && theft.assetId) {
          const named = (state.assets ?? []).find((a) => a.id === theft.assetId);
          const sender = op.ownerFactionId ?? actor;
          if (named && (named.heldBy === sender || named.atSystemId !== op.systemId)) {
            notes.push(
              `${named.text} is ${named.heldBy === sender ? 'already yours' : `not at ${systemName(state, op.systemId)}`}; the thief will take whatever is worth most there.`,
            );
            op.effect = { ...theft, assetId: null };
          }
        }
        // You may only run your own operatives. Reproduced three times in
        // playtests: on a hostile mission the resolution call anchored
        // `ownerFactionId` to the faction being harmed rather than the one
        // acting, producing e.g. a Vigil agent sabotaging Vigil. The tick loop
        // skips any agent whose owner is its own target, so such an agent is
        // silently inert forever — no rejection, no warning, and invisible in
        // the UI. Rejecting is strictly better than accepting a dead operative.
        // Only when it was SUPPLIED and disagrees. Omitting it can no longer
        // be wrong; stating it wrongly still is, and journals written before
        // the field went optional carry it — replay has to reach the same
        // verdicts it reached then.
        if (op.ownerFactionId !== undefined && actor !== undefined && op.ownerFactionId !== actor) {
          reject(
            raw,
            'illegal_value',
            `${actor} cannot deploy an agent owned by ${op.ownerFactionId}. Set ownerFactionId to the acting faction — an operative owned by its own target can never act.`,
          );
          break;
        }
        // A hostile effect on your OWN world does nothing and can never do
        // anything: `ledgerFor` skips an operative whose owner holds the host,
        // `effectiveStats` reads a debuff against its target, and the tick
        // reports "nothing to report" forever. Measured: a forged-evidence
        // action put one of its two operatives on the actor's own capital, and
        // 80 credits plus one of a small number of agent slots died there
        // permanently.
        //
        // Rejected rather than trimmed, because there is no smaller version of
        // it — the posting is either somewhere it can act or it is nowhere.
        // `intel` and `counter_intelligence` are exempt: watching your own
        // space is what counter-intelligence IS.
        //
        // Scoped to a live actor, like the ownership guard above it: an
        // actorless batch is an engine op or a journal written before the guard
        // existed, and those replay exactly as they ran.
        const hostileHere =
          actor !== undefined &&
          op.effect.kind !== 'intel' &&
          state.systems.find((x) => x.id === op.systemId)?.controllerFactionId ===
            ownerId;
        if (hostileHere) {
          reject(
            raw,
            'illegal_value',
            `A ${op.effect.kind.replace(/_/g, ' ')} operative on ${op.systemId}, which ${ownerId} already holds, has nobody to work against. Post them somewhere a rival is.`,
          );
          break;
        }
        const host = state.systems.find((x) => x.id === op.systemId);
        if (!host) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.systemId}".`);
          break;
        }
        const owner = state.factions.find((f) => f.id === ownerId)!;
        const target = host.controllerFactionId
          ? state.factions.find((f) => f.id === host.controllerFactionId)
          : undefined;

        // **Aimed at a notable** — see `seats.ts`. A seduction must name one; a
        // subversion that names one turns them; an assassination may. They
        // must sit the world the operative is sent to, and not be your own —
        // or, for a seduction, be a ward living there. Nobody on the Lists is
        // anybody's mark.
        // Resolved before any price is taken, so a refused aim costs nothing.
        let notableMark: string | undefined;
        const notableEffects = op.effect.kind === 'turn_notable' || op.effect.kind === 'seduce';
        if (op.targetNotable || op.mission === 'seduction' || notableEffects) {
          const aimable =
            op.mission === 'seduction' ||
            op.mission === 'subversion' ||
            op.mission === 'assassination' ||
            op.mission === 'kidnapping';
          const mark =
            aimable && op.targetNotable
              ? resolveNotable(
                  state,
                  op.targetNotable,
                  (n) =>
                    notablesPower(n) !== ownerId &&
                    (n.systemId === op.systemId ||
                      (op.mission === 'seduction' && standsAt(state, n, op.systemId) && heldAs(state, n.id)?.heldBy !== ownerId)),
                )
              : null;
          if (mark) {
            notableMark = mark.id;
            if (op.mission === 'seduction') op.effect = { kind: 'seduce' };
            if (op.mission === 'subversion') op.effect = { kind: 'turn_notable' };
          } else if (op.mission === 'seduction' || notableEffects) {
            reject(
              raw,
              'illegal_value',
              op.targetNotable
                ? `No notable answering to "${op.targetNotable}" sits ${host.name} for anyone but you.`
                : `A ${op.mission} of a notable names them in targetNotable, and they must sit ${host.name}.`,
            );
            break;
          } else if (op.targetNotable && op.mission !== 'kidnapping') {
            notes.push(
              `No notable answering to "${op.targetNotable}" sits ${host.name}, so the ${op.mission} is aimed at ${target ? target.name : host.name} instead.`,
            );
          }
        }

        // A `crew_defection` operative is worthless against a power whose
        // resolve outmatches your guile: `subornLimit` returns 0, so the agent
        // would roll faithfully every turn and be arithmetically incapable of
        // ever turning a single hull. Rejected rather than accepted-and-inert,
        // because the player has no way to see that from the agent panel — a
        // playtest produced exactly this (Drajk guile 14 vs Arkane resolve 19)
        // and the operative sat there doing nothing for the rest of the run.
        if (op.effect.kind === 'crew_defection' && target) {
          if (subornLimit(state, ownerId, target.id) <= 0) {
            reject(
              raw,
              'illegal_value',
              say`${possessive(target.name)} {crews} will not be suborned by ${owner.name} — their resolve is beyond its guile, so a defection network there could never turn a single {unit}. Choose another effect.`,
            );
            break;
          }
        }

        // A covert service is a standing commitment, not a free action: there
        // is a price to place an operative, a per-turn cost to run one, and a
        // ceiling on how many a faction can handle at once. All three were
        // missing, which made an unbounded spy network strictly dominant.
        //
        // Since version 11 the ceiling is met at recruitment, where the
        // operative is created; sending one already on the books adds nobody.
        //
        // **Scoped to a live actor**, like the ownership guard above: every
        // source in play — a declaration, a reaction, a bot — has one, and an
        // actorless batch is the engine or a fixture building a board, which
        // places an operative in one step as it always did.
        const travels = operativesTravel && actor !== undefined;
        const cap = maxAgentsFor(state, ownerId);
        const running = liveAgentsOf(state, ownerId).length;
        if (!travels && running >= cap) {
          reject(
            raw,
            'illegal_value',
            `${owner.name} is already running ${running} operatives, its limit at guile ${effectiveStats(state, ownerId).guile}. Recall one before placing another.`,
          );
          break;
        }

        // **Discord names a quarrel you are not in**, and all three of these are
        // the same rule said three ways: the buyer must be outside it. Without
        // them the mission is `adjust_disposition` with extra steps, and the
        // free route was closed precisely because a power deciding what two
        // others think of each other is the exploit. Checked before the price
        // is taken, so a refused forgery costs nothing.
        // A third power may be named as a model writes it — "Drajk", "the
        // Confederacy" — and is resolved here, for a discord and for a rider.
        if (op.effect.kind === 'discord') {
          op.effect = { ...op.effect, towardFactionId: factionIdFor(state, op.effect.towardFactionId) };
        }
        if (op.rider?.towardFactionId) {
          op.rider = { ...op.rider, towardFactionId: factionIdFor(state, op.rider.towardFactionId) };
        }
        if (op.effect.kind === 'discord') {
          const hostWorld = state.systems.find((x) => x.id === op.systemId);
          const whose = hostWorld?.controllerFactionId ?? null;
          const toward = op.effect.towardFactionId;
          if (!factionExists(toward)) {
            reject(raw, 'unknown_faction', `No faction "${toward}" to turn them against.`);
            break;
          }
          if (whose === null) {
            reject(
              raw,
              'no_presence',
              `${op.systemId} answers to nobody, so there is nobody there to turn against ${nameFor(state, toward)}.`,
            );
            break;
          }
          if (toward === ownerId || whose === ownerId) {
            reject(raw, 'illegal_value', 'Discord is for a quarrel between two other powers. Your own standing is not it.');
            break;
          }
          if (toward === whose) {
            reject(raw, 'illegal_value', `${nameFor(state, whose)} cannot be turned against itself.`);
            break;
          }
        }

        // **Incitement works on a world another power holds**, in a campaign
        // whose worlds keep a view — its home ground included, where it is
        // harder (`counterIntelAt`). Checked before the price is taken, so a
        // refused posting costs nothing.
        if (op.effect.kind === 'incite') {
          const hostWorld = state.systems.find((x) => x.id === op.systemId);
          const whose = hostWorld?.controllerFactionId ?? null;
          if (!regardRecorded(state)) {
            reject(raw, 'illegal_value', say`No {node} in this campaign keeps count of who rules it, so there is nothing to stir.`);
            break;
          }
          if (whose === null || whose === ownerId) {
            reject(
              raw,
              'illegal_value',
              say`${hostWorld?.name ?? op.systemId} is not held by another power; incitement turns a {node} against whoever holds it.`,
            );
            break;
          }
        }

        // Aimed at a person, when it is an assassination naming one — see the
        // note where an operative is created below. Shared by both paths.
        const aimKnife = (): string | null => {
          if ((op.mission !== 'assassination' && op.mission !== 'kidnapping') || op.targetCommanderId === null) return null;
          const mark = resolveCommander(
            state.commanders,
            op.targetCommanderId,
            (c) => c.status === 'active' && c.factionId !== ownerId,
          );
          if (mark) return mark.id;
          notes.push(
            `No officer answering to "${op.targetCommanderId}" could be identified, so the operation is aimed at ${target ? target.name : host.name} rather than at a person.`,
          );
          return null;
        };

        // A kidnapping is aimed at a person or at nobody: a notable seated
        // here, or an officer by name. Checked before any price is taken.
        if (op.mission === 'kidnapping' && !notableMark) {
          const name = op.targetCommanderId ?? op.targetNotable ?? null;
          const officer = name
            ? resolveCommander(state.commanders, name, (c) => c.status === 'active' && c.factionId !== ownerId)
            : null;
          if (!officer) {
            reject(
              raw,
              'illegal_value',
              name
                ? `Nobody answering to "${name}" sits ${host.name} or commands for anyone but you. A kidnapping names the person: a notable in their seat there, or an officer.`
                : 'A kidnapping names the person: a notable in their seat there, or an officer, in targetNotable or targetCommanderId.',
            );
            break;
          }
          op.targetCommanderId = officer.name;
        }

        // **Sending somebody already on the books** (version 11). Recruiting
        // is its own act, so this op creates nobody: it picks an operative —
        // named, or the nearest awaiting orders — and sets them travelling.
        // Three jumps a turn, and at work from the turn they arrive, so an
        // operative raised at home cannot act on the far side of the Rim the
        // turn it is sent.
        if (travels) {
          if (op.fromAssetId !== null) {
            reject(
              raw,
              'illegal_value',
              'A ransomed operative comes back onto the books with recruit_agent first; sending them out is an order of its own.',
            );
            break;
          }
          const spy = chooseOperative(state, ownerId, op.agent, op.systemId, op.mission);
          if (typeof spy === 'string') {
            reject(raw, op.agent === null ? 'illegal_value' : 'unknown_agent', spy);
            break;
          }
          // One operative, one order a declaration. A second send in the same
          // batch charged both fees and silently replaced the first mission
          // (playtest 2026-10-16). Journal version 22 (`oneOrderPerOperative`).
          if (oneOrderPerOperative && sentThisBatch.has(spy.id)) {
            reject(raw, 'illegal_value', `${spy.name || 'That operative'} has already been given an order in this declaration; one operative takes one order at a time.`);
            break;
          }
          sentThisBatch.add(spy.id);
          const road = shortestPath(state.systems, spy.systemId, op.systemId);
          if (!road) {
            reject(raw, 'unreachable_target', `${spy.name || 'The operative'} has no way from ${systemName(state, spy.systemId)} to ${host.name}.`);
            break;
          }
          const knifeId =
            (op.mission === 'assassination' || op.mission === 'kidnapping') && !notableMark ? aimKnife() : null;
          // How it is done: the method the player described, held to the budget,
          // and any groundwork this operative laid here for it, which an action
          // point already paid for and so sits outside the budget. See
          // `docs/design-2026-10-16-operations.md`.
          let profile: MethodProfile | null = null;
          if (op.method && methodsCount) {
            const held = budgetMethod(op.method.profile);
            profile = held.profile;
            if (held.clipped.length > 0) {
              notes.push(`"${op.method.text}" asks more than it gives; ${held.clipped.join(', ')} ${held.clipped.length === 1 ? 'is' : 'are'} held back to keep it within what a method can buy.`);
            }
          }
          const aimedAt = [
            notableMark ?? null,
            knifeId,
            op.effect.kind === 'steal' ? op.effect.assetId : null,
            op.effect.kind === 'discord' ? op.effect.towardFactionId : null,
            host.controllerFactionId,
          ];
          const ground = methodsCount ? usableGroundwork(spy, op.systemId, aimedAt, state.turn) : [];
          if (ground.length > 0) {
            profile ??= { preparation: 0, ease: 0, noise: 0, ifCaught: 0 };
            for (const g of ground) profile[g.axis] += 1;
          }
          const price = Math.max(0, Math.round(AGENT_COST[op.mission] * (1 - (profile?.preparation ?? 0) * METHOD_PRICE_STEP)));
          // A second outcome on the same order, priced at its own mission and
          // refunded if it never fires. Checked before anything is taken.
          let rider: Rider | undefined;
          if (op.rider) {
            const why = riderRefusal(state, op.rider, op.mission, ownerId, host);
            if (why) {
              reject(raw, 'illegal_value', why);
              break;
            }
            rider = RiderSchema.parse({ ...op.rider, paid: AGENT_COST[op.rider.mission] });
          }
          const bill = price + (rider?.paid ?? 0);
          if (owner.credits < bill) {
            reject(
              raw,
              'insufficient_credits',
              say`Sending a ${op.mission} operative${rider ? ` with a ${rider.mission} rider` : ''} costs ${bill} {money_units}; ${owner.name} holds ${owner.credits}.`,
            );
            break;
          }
          owner.credits -= bill;
          // Every mission sent is talked about somewhere, the loud ones most.
          heatUp(state, owner.id, HEAT_FOR_MISSION[op.mission] ?? 0);
          const jumps = road.length - 1;
          const turns = Math.ceil(jumps / AGENT_JUMPS_PER_TURN);
          const from = systemName(state, spy.systemId);
          // Groundwork is spent when used, and lost on any other world.
          if (spy.groundwork) {
            const used = new Set(ground.map((g) => g.id));
            spy.groundwork = spy.groundwork.filter((g) => !used.has(g.id) && g.systemId === op.systemId);
            if (spy.groundwork.length === 0) delete spy.groundwork;
          }
          spy.systemId = op.systemId;
          spy.mission = op.mission;
          spy.effect = op.effect;
          if (op.cover) spy.cover = op.cover;
          if (rider) spy.rider = rider;
          else delete spy.rider;
          spy.deployedTurn = state.turn;
          spy.inPlaceFrom = state.turn + turns;
          spy.targetCommanderId = knifeId;
          if (notableMark) spy.targetNotableId = notableMark;
          else delete spy.targetNotableId;
          delete spy.courted;
          spy.successChance = agentSuccessChance(
            effectiveStats(state, ownerId).guile,
            counterIntelAt(state, op.mission, host, target?.id ?? null),
            spy.operations,
            spy.timesCaught,
            classFit(spy.agentClass, op.mission),
          );
          if (profile) {
            spy.successChance = Math.max(5, Math.min(95, spy.successChance + profile.ease * METHOD_EASE_STEP));
            spy.method = MethodSchema.parse({
              text: op.method?.text ?? ground.map((g) => g.text).join('; '),
              profile,
            });
          } else delete spy.method;
          if (ground.length > 0) {
            notes.push(`${spy.name || 'The operative'} draws on what was laid: ${ground.map((g) => `${g.text} (${g.axis})`).join('; ')}.`);
          }
          const when =
            turns === 0
              ? 'already there'
              : say`${jumps} {step}${jumps === 1 ? '' : 's'}, at work from turn ${spy.inPlaceFrom}`;
          // "leaves Shalka for Shalka … already there" (bughunt 2026-10-28).
          const where = from === host.name ? `goes to work at ${host.name}` : `leaves ${from} for ${host.name}`;
          const sent = say`${spy.name || 'An operative'} ${where} on ${op.mission}${rider ? `, with ${rider.mission} riding on it` : ''}, for ${bill} {money_units} — ${when}.`;
          notes.push(sent);
          logEvent(state, 'order', sent, ownerId, [ownerId]);
          break;
        }

        const price = AGENT_COST[op.mission];
        if (owner.credits < price) {
          reject(
            raw,
            'insufficient_credits',
            say`Placing a ${op.mission} operative costs ${price} {money_units}; ${owner.name} holds ${owner.credits}.`,
          );
          break;
        }
        owner.credits -= price;
        heatUp(state, owner.id, HEAT_FOR_MISSION[op.mission] ?? 0);

        // Putting a ransomed operative back in the field. Resolved after the
        // ordinary guards, so a redeployment is held to the same rules about
        // whose operative it is and where they may be posted — a returning
        // agent is an agent.
        if (op.fromAssetId !== null) {
          const held = (state.assets ?? []).find((a) => a.id === op.fromAssetId);
          if (!held || held.agentId === null) {
            reject(raw, 'illegal_value', `Asset "${op.fromAssetId}" is not a captured operative.`);
            break;
          }
          if (held.heldBy !== ownerId) {
            reject(raw, 'no_presence', 'You are not holding that operative.');
            break;
          }
          const spy = (state.agents ?? []).find((a) => a.id === held.agentId);
          if (!spy) {
            reject(raw, 'unknown_agent', 'That operative is no longer on the books.');
            break;
          }
          // Only your own go back out. Running somebody else's caught agent is
          // turning them, which is the larger idea `recruit_commander` refuses
          // for officers and refuses here for the same reason.
          if (spy.ownerFactionId !== ownerId) {
            reject(
              raw,
              'illegal_value',
              `That operative answers to ${nameFor(state, spy.ownerFactionId)}; releasing them is not running them.`,
            );
            break;
          }
          if (liveAgentsOf(state, ownerId).length >= maxAgentsFor(state, ownerId)) {
            reject(raw, 'illegal_value', `${nameFor(state, ownerId)} is at its operative ceiling.`);
            break;
          }
          // **Off the exposed list**, which is the whole of redeployment: a
          // face the enemy caught is not a person who has stopped existing.
          // The record comes with them and so does the mark — `timesCaught`
          // never decays, so the second ransom is worth much less than the
          // first and the third is worth nothing.
          spy.exposed = false;
          spy.systemId = op.systemId;
          spy.mission = op.mission;
          spy.effect = op.effect;
          spy.cover = op.cover;
          spy.deployedTurn = state.turn;
          spy.successChance = agentSuccessChance(
            effectiveStats(state, ownerId).guile,
            counterIntelAt(state, op.mission, host, host.controllerFactionId),
            spy.operations,
            spy.timesCaught,
            classFit(spy.agentClass, op.mission),
          );
          state.assets = (state.assets ?? []).filter((a) => a.id !== held.id);
          const back = `${spy.name || 'A returned operative'} goes back out on ${host.name}, ${spy.operations} operation${spy.operations === 1 ? '' : 's'} behind them and a face ${possessive(nameFor(state, held.heldBy === ownerId ? ownerId : held.heldBy))} rivals have seen ${spy.timesCaught} time${spy.timesCaught === 1 ? '' : 's'}.`;
          notes.push(back);
          logEvent(state, 'narrative', back, ownerId);
          break;
        }

        const who = namePerson(state, ownerId, `agent:${op.systemId}:${state.agents.length}`, null, uniqueFamilies, (n) =>
          agentName(ownerId, state.turn, `agent:${op.systemId}:${state.agents.length}:${n}`, tenGivenNames),
          tenGivenNames,
        );
        // **The model names the person; code does the lookup.** `Commander.name`
        // carries the title — "Iron Marshal Marcia Galba" — and a player writes
        // "Marcia Galba", "M. Galba" or "Marshal Galba". Passing the raw string
        // through as an id meant every one of those named nobody: the attempt
        // was admissible, priced, rolled, and then the officer went on
        // commanding battles. Same division of labour as `classifyPrinciple`.
        //
        // Scoped to officers who are **not the actor's own**, because the knife
        // is pointed outward and a query that could only mean one of your own
        // people is a query that has misfired. Unresolvable is **dropped with a
        // note** rather than rejected, the same shape as a fleet naming an
        // officer it cannot carry: the operative still goes out, they simply go
        // out against the power rather than against a name.
        const knife = notableMark ? null : aimKnife();
        state.agents.push({
          id: mintId(state, 'agt'),
          name: who,
          ownerFactionId: ownerId,
          systemId: op.systemId,
          mission: op.mission,
          effect: op.effect,
          // Computed here, never chosen by a model: guile against the target's
          // counter-intelligence, which is its resolve.
          //
          // **Effective stats on both sides, which they were not.** This read
          // `owner.stats` and `target.stats` — the BASE sheet — while
          // `subornLimit` two functions away reads `effectiveStats` for the
          // same contest between the same two numbers. So terrain, dissent, a
          // rival's `stat_debuff` and an officer's passive all reached one and
          // none of them reached the other: a power whose institutions had
          // stopped following it recruited spies exactly as well as one at
          // peace, and a `lineofbattle` officer made their power harder to suborn
          // and no harder to infiltrate. Exactly the defect `effectiveStats`
          // was introduced to fix for the d20, left behind in the one other
          // place two stats are compared.
          successChance: agentSuccessChance(
            effectiveStats(state, ownerId).guile,
            counterIntelAt(state, op.mission, host, target?.id ?? null),
          ),
          deployedTurn: state.turn,
          // The old path: placed and at work at once, wherever it was put.
          inPlaceFrom: state.turn,
          exposed: false,
          operations: 0,
          timesCaught: 0,
          cover: op.cover,
          // Only an assassination can be aimed at a person; every other mission
          // works against a power. Silently dropped rather than rejected, the
          // same shape as a fleet naming an officer it cannot carry.
          targetCommanderId: op.mission === 'assassination' ? knife : null,
          ...(notableMark ? { targetNotableId: notableMark } : {}),
        });
        logEvent(
          state,
          'order',
          say`${owner.name} places an agent on ${host.name} (${op.mission}) for ${price} {money_units}.`,
          ownerId,
          // A covert placement is the acting power's business alone. This told
          // the world's holder that a rival operative had just arrived on it,
          // with the mission and the price — the one thing an operative exists
          // not to announce.
          [ownerId],
        );
        break;
      }

      case 'recruit_agent': {
        // **Recruiting is its own act** (version 11): somebody signs on at a
        // world the power holds and waits for orders. No mission and no price
        // — the mission is what is priced, by `deploy_agent` — but a slot under
        // `maxAgentsFor` and `AGENT_UPKEEP` from today.
        const ownerId = op.factionId ?? actor;
        if (ownerId === undefined || !factionExists(ownerId)) {
          reject(raw, 'unknown_faction', 'A recruit needs a power to sign on with.');
          break;
        }
        if (op.factionId !== undefined && actor !== undefined && op.factionId !== actor) {
          reject(raw, 'illegal_value', `${actor} cannot recruit an operative for ${op.factionId}.`);
          break;
        }
        const site = getSystem(state, op.systemId);
        if (!site) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.systemId}".`);
          break;
        }
        if (site.controllerFactionId !== ownerId) {
          reject(
            raw,
            'no_presence',
            `${nameFor(state, ownerId)} does not hold ${site.name}. An operative is recruited at home and sent from there.`,
          );
          break;
        }
        const running = liveAgentsOf(state, ownerId).length;
        if (running >= maxAgentsFor(state, ownerId)) {
          reject(
            raw,
            'illegal_value',
            `${nameFor(state, ownerId)} is already running ${running} operatives, its limit at guile ${effectiveStats(state, ownerId).guile}. Recall one before recruiting another.`,
          );
          break;
        }
        if (agentLists) {
          // Off the Lists, and only off them: the operative named, or the first
          // listed. A ransomed one is already back on the Lists by itself.
          if (op.fromAssetId !== null) {
            reject(raw, 'illegal_value', 'A ransomed operative comes home onto your Lists by themselves. Recruit them from there by name.');
            break;
          }
          const waiting = listedAgentsOf(state.listedAgents, ownerId);
          const chosen = op.agent
            ? resolvePerson(waiting, op.agent)
            : op.agentClass
              ? (waiting.find((a) => a.agentClass === op.agentClass) ?? null)
              : (waiting[0] ?? null);
          if (!chosen) {
            reject(
              raw,
              'illegal_value',
              op.agent
                ? `Nobody called "${op.agent}" is waiting on ${possessive(nameFor(state, ownerId))} Lists. Waiting: ${waiting.map((a) => a.name).join(', ') || 'nobody'}.`
                : `Nobody is waiting on ${possessive(nameFor(state, ownerId))} Lists.`,
            );
            break;
          }
          state.listedAgents = state.listedAgents.filter((a) => a.id !== chosen.id);
          state.agents.push(
            AgentSchema.parse({
              // A fresh id per stint, through `mintId` as every recruit's always was:
              // an operative's rolls are seeded on it, and a Lists id would reseed
              // every recruit's dice and move the board for no reason in the rules.
              id: mintId(state, 'agt'),
              name: chosen.name,
              ownerFactionId: ownerId,
              systemId: site.id,
              mission: null,
              effect: null,
              successChance: 0,
              deployedTurn: state.turn,
              inPlaceFrom: state.turn,
              exposed: false,
              operations: chosen.operations,
              timesCaught: chosen.timesCaught,
              cover: op.cover,
              targetCommanderId: null,
              agentClass: chosen.agentClass,
            }),
          );
          const record = chosen.served
            ? `, ${chosen.operations} operation${chosen.operations === 1 ? '' : 's'} behind them and caught ${chosen.timesCaught} time${chosen.timesCaught === 1 ? '' : 's'}`
            : '';
          const signed = `${chosen.name} comes off ${possessive(nameFor(state, ownerId))} Lists at ${site.name}${record}, awaiting orders.`;
          notes.push(signed);
          logEvent(state, 'order', signed, ownerId, [ownerId]);
          break;
        }
        if (op.fromAssetId !== null) {
          // A ransomed face back on the books — see `DeployAgentOp.fromAssetId`
          // before version 11, which put them straight back in the field.
          const held = (state.assets ?? []).find((a) => a.id === op.fromAssetId);
          const spy = held?.agentId ? (state.agents ?? []).find((a) => a.id === held.agentId) : undefined;
          if (!held || !spy) {
            reject(raw, 'illegal_value', `Asset "${op.fromAssetId}" is not a captured operative.`);
            break;
          }
          if (held.heldBy !== ownerId || spy.ownerFactionId !== ownerId) {
            reject(raw, 'illegal_value', 'Only your own people, held by you, come back onto your books.');
            break;
          }
          spy.exposed = false;
          spy.systemId = site.id;
          spy.mission = null;
          spy.effect = null;
          spy.targetCommanderId = null;
          spy.deployedTurn = state.turn;
          spy.inPlaceFrom = state.turn;
          state.assets = state.assets.filter((a) => a.id !== held.id);
          const back = `${spy.name || 'A returned operative'} is back on ${possessive(nameFor(state, ownerId))} books at ${site.name}, ${spy.operations} operation${spy.operations === 1 ? '' : 's'} behind them and caught ${spy.timesCaught} time${spy.timesCaught === 1 ? '' : 's'}.`;
          notes.push(back);
          logEvent(state, 'order', back, ownerId, [ownerId]);
          break;
        }
        const who = namePerson(state, ownerId, `agent:${site.id}:${state.agents.length}`, null, uniqueFamilies, (n) =>
          agentName(ownerId, state.turn, `agent:${site.id}:${state.agents.length}:${n}`, tenGivenNames),
          tenGivenNames,
        );
        // Through the schema, for the reason a fixture is: replay compares
        // `JSON.stringify`, and a literal puts `name` second where a record
        // that has round-tripped a save puts it eighth — the same operative in
        // a different order, which nothing in the failure would explain.
        state.agents.push(
          AgentSchema.parse({
            id: mintId(state, 'agt'),
            name: who,
            ownerFactionId: ownerId,
            systemId: site.id,
            mission: null,
            effect: null,
            successChance: 0,
            deployedTurn: state.turn,
            inPlaceFrom: state.turn,
            exposed: false,
            operations: 0,
            timesCaught: 0,
            cover: op.cover,
            targetCommanderId: null,
          }),
        );
        const signed = `${who} signs on with ${nameFor(state, ownerId)} at ${site.name}, awaiting orders.`;
        notes.push(signed);
        logEvent(state, 'order', signed, ownerId, [ownerId]);
        break;
      }

      case 'lay_groundwork': {
        // Preparation for a later act, recorded on the operative. See
        // `GroundworkSchema` and docs/design-2026-10-16-operations.md.
        const ownerId = actor;
        if (ownerId === undefined || !factionExists(ownerId)) {
          reject(raw, 'illegal_value', 'Groundwork is laid by an operative of the acting power, and this batch names none.');
          break;
        }
        const host = getSystem(state, op.systemId);
        if (!host) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.systemId}".`);
          break;
        }
        if (host.controllerFactionId === ownerId) {
          reject(raw, 'illegal_value', `${host.name} is ${possessive(nameFor(state, ownerId))} own; there is nobody there to get into position against.`);
          break;
        }
        const spy = chooseOperative(state, ownerId, op.agent, op.systemId);
        if (typeof spy === 'string') {
          reject(raw, op.agent === null ? 'illegal_value' : 'unknown_agent', spy);
          break;
        }
        if (sentThisBatch.has(spy.id)) {
          reject(raw, 'illegal_value', `${spy.name || 'That operative'} has already been given an order in this declaration; one operative takes one order at a time.`);
          break;
        }
        sentThisBatch.add(spy.id);
        const road = shortestPath(state.systems, spy.systemId, op.systemId);
        if (!road) {
          reject(raw, 'unreachable_target', `${spy.name || 'The operative'} has no way from ${systemName(state, spy.systemId)} to ${host.name}.`);
          break;
        }
        // What it is aimed at, resolved to an id now so a later mission can be
        // matched against it exactly: a notable seated there, an officer, a
        // thing held there, or a power.
        let aim: string | null = null;
        if (op.target) {
          const words = op.target.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && w !== 'the');
          const notable = resolveNotable(state, op.target, (n) => n.systemId === host.id);
          const officer = notable ? null : resolveCommander(state.commanders, op.target, (c) => c.status === 'active' && c.factionId !== ownerId);
          const thing = notable || officer ? undefined : (state.assets ?? []).find(
            (a) => a.atSystemId === host.id && (a.id === op.target || (words.length > 0 && words.every((w) => `${a.text} ${a.kind}`.toLowerCase().includes(w)))),
          );
          const power = notable || officer || thing ? undefined : state.factions.find((f) => f.id === op.target || f.name.toLowerCase() === op.target!.toLowerCase());
          aim = notable?.id ?? officer?.id ?? thing?.id ?? power?.id ?? null;
          if (aim === null) notes.push(`Nothing answering to "${op.target}" is on ${host.name}, so the groundwork helps anything there.`);
        }
        const turns = Math.ceil((road.length - 1) / AGENT_JUMPS_PER_TURN);
        const madeTurn = state.turn + turns;
        const laid = GroundworkSchema.parse({
          id: `gw-${spy.id}-${state.turn}`,
          text: op.text,
          systemId: host.id,
          target: aim,
          axis: op.axis,
          madeTurn,
          staleTurn: madeTurn + 1 + GROUNDWORK_TURNS,
        });
        // The operative stands down from anything else and goes there; what
        // they had laid on other worlds is lost, and the oldest piece here
        // gives way past `MAX_GROUNDWORK`.
        Object.assign(spy, { mission: null, effect: null, method: undefined });
        spy.systemId = host.id;
        spy.inPlaceFrom = madeTurn;
        spy.groundwork = [...(spy.groundwork ?? []).filter((g) => g.systemId === host.id), laid].slice(-MAX_GROUNDWORK);
        const line = `${spy.name || 'An operative'} gets into position on ${host.name}: ${op.text}. It will tell from turn ${madeTurn + 1}.`;
        notes.push(line);
        logEvent(state, 'order', line, ownerId, [ownerId]);
        break;
      }

      case 'recall_agent': {
        const idx = state.agents.findIndex((a) => a.id === op.agentId);
        if (idx === -1) {
          reject(raw, 'unknown_agent', `No agent "${op.agentId}".`);
          break;
        }
        if (agentLists) {
          const spy = state.agents[idx]!;
          if (actor !== undefined && spy.ownerFactionId !== actor) {
            reject(raw, 'illegal_value', `${spy.name || 'That operative'} is not yours to recall.`);
            break;
          }
          if ((state.assets ?? []).some((a) => a.agentId === spy.id)) {
            reject(raw, 'illegal_value', `${spy.name || 'That operative'} is a prisoner. Ransom them home, and they come back on your Lists.`);
            break;
          }
          const from = state.systems.find((w) => w.id === spy.systemId)?.name ?? spy.systemId;
          listAgent(state, spy);
          const back = `${spy.name || 'An operative'} is withdrawn from ${from} and back on ${possessive(nameFor(state, spy.ownerFactionId))} Lists. ${op.reason}`.trim();
          notes.push(back);
          logEvent(state, 'order', back, spy.ownerFactionId, [spy.ownerFactionId]);
          break;
        }
        const [gone] = state.agents.splice(idx, 1);
        logEvent(
      state,
      'order',
      `Agent withdrawn from ${gone!.systemId}. ${op.reason}`.trim(),
      gone!.ownerFactionId,
      [gone!.ownerFactionId],
    );
        break;
      }

      case 'adjust_ships': {
        // The mechanism, not a model's to write (journal version 23): a model
        // says what it means — build_ships, suborn_crews, scuttle_ships or a
        // fleet movement — and the reducer does the arithmetic. Every batch a
        // model or a bot writes carries an actor; one without is the engine or
        // a test setting a board, and keeps the mechanism.
        if (shipIntents && actor !== undefined && (source === 'model' || source === 'extraction')) {
          reject(
            raw,
            'reducer_only',
            say`${op.op} is the reducer's {unit_alt} arithmetic, not an order. Build {units} with build_{units_alt}, turn a rival's {crews} with suborn_{crews}, strike off your own with scuttle_{units_alt}, and move {units_alt} with a {group}_movement order. Losses in battle are the reducer's, when a {group} arrives.`,
          );
          break;
        }
        const host = state.systems.find((x) => x.id === op.systemId);
        if (!host) {
          reject(raw, 'unknown_system', say`No {node_alt} "${op.systemId}".`);
          break;
        }
        if (!factionExists(op.factionId)) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }

        // Taking hulls off a power that is not you is SUBORNING them, and it
        // needs two things the unguarded op did not ask for: that you are
        // actually there, and that your guile beats their resolve. Playtesting
        // produced a legitimate one-corvette defection on a natural 20 — and
        // the same op shape would have moved thirty hulls across the galaxy.
        let delta = op.delta;
        // Placing your OWN new hulls at a named world is the second way to mint
        // a ship, and it was unguarded — so the territory rule on `adjust_fleet`
        // would have been one sentence away from being routed around.
        // Suborning (taking somebody else's) is a transfer, not a build, and is
        // checked by `canSubornAt` below.
        if (
          delta > 0 &&
          (actor === undefined || op.factionId === actor) &&
          !canLayDownHulls(state, op.factionId)
        ) {
          reject(raw, 'no_presence', noYardsMessage(state, op.factionId));
          break;
        }
        if (actor !== undefined && op.factionId !== actor && delta < 0) {
          if (!canSubornAt(state, actor, op.systemId)) {
            reject(
              raw,
              'no_presence',
              say`${actor} has no {units_alt} at or next to ${op.systemId}, and no agent there; a {crew} cannot be talked into changing sides from further off.`,
            );
            break;
          }
          const limit = subornLimit(state, actor, op.factionId);
          if (limit <= 0) {
            reject(
              raw,
              'illegal_value',
              say`${op.factionId}'s {crews} will not be suborned by ${actor} — their resolve is beyond its guile.`,
            );
            break;
          }
          // Against what this DECLARATION has already turned, not against this
          // op. The cap used to sit inside the op, so one action asking for
          // three recruitments by hull class was trimmed correctly three times
          // and still took five crews against a ceiling of two.
          const already = subornedThisBatch.get(`${actor}->${op.factionId}`) ?? 0;
          const room = Math.max(0, limit - already);
          if (room <= 0) {
            const note = say`${nameFor(state, actor)} has already turned its ${limit} ${nameFor(state, op.factionId)} {crews} with this declaration; the rest will not be moved.`;
            notes.push(note);
            logEvent(state, 'system', note, actor);
            break;
          }
          if (-delta > room) {
            const note = say`${nameFor(state, actor)} could only talk ${room} of ${-delta} ${nameFor(state, op.factionId)} {units} into changing sides.`;
            notes.push(note);
            logEvent(state, 'system', note, actor);
            delta = -room;
          }
        }

        const taken = Math.min(-delta, hullsAt(host, op.factionId));
        if (actor !== undefined && op.factionId !== actor && taken > 0) {
          const key = `${actor}->${op.factionId}`;
          subornedThisBatch.set(key, (subornedThisBatch.get(key) ?? 0) + taken);
        }
        // Placement needs presence, exactly as removal does. `canSubornAt`
        // gated `delta < 0` against another power's ships and nothing gated a
        // POSITIVE delta at all — so hulls could be set down at any system on
        // the map, a rival's capital included, for the price of the tonnage,
        // with no movement order, no turn elapsed and no battle.
        //
        // Found through suborning: six hulls asked for, `subornLimit` correctly
        // trimmed the victim's loss to one, and all six were delivered — the
        // surplus reclassified as ordinary construction and placed inside the
        // Combine's capital past sixteen battleships and twenty-seven escorts.
        // But the hole is wider than suborning and this is the general form.
        //
        // `transfer_control` is reducer-only precisely so a model cannot talk
        // itself into owning a distant system. This is the fleet-shaped hole
        // beside that guard: your yards deliver where you already are.
        //
        // Exempt when this batch has just turned crews here: a suborn is a
        // removal from the victim and an addition to the suborner AT THE SAME
        // SYSTEM, and the whole point of `canSubornAt` is that it reaches one
        // jump out. Those hulls change sides where they already are, so
        // requiring the suborner to be present would undo the adjacency clause
        // that makes suborning something you do to a power you have NOT already
        // beaten in orbit.
        if (delta > 0 && actor !== undefined && op.factionId === actor) {
          const there = state.systems.find((x) => x.id === op.systemId);
          const ours = there?.controllerFactionId === actor;
          const defected = hullsIn(uprooted.get(actor) ?? {}) > 0;
          if (!ours && !defected && hullsAt(there!, actor) === 0) {
            reject(
              raw,
              'no_presence',
              say`${actor} holds neither ${op.systemId} nor any {units_alt} over it; {units} are delivered where its {works} can reach, and a {group} arrives by moving there.`,
            );
            break;
          }
        }
        if (delta > 0) {
          // One squadron, described twice. An `adjust_fleet` earlier in this
          // batch already laid these down and based them at the best holding;
          // this op says where they are meant to sit, so they MOVE rather than
          // being minted again. Anything past what was commissioned is a
          // genuine addition and is billed as one.
          const key = `${op.factionId}:${op.hull}`;
          const built = commissioned.get(key);
          if (built !== undefined && built.count > 0) {
            // Lifted from where they were based and set down here — and the
            // removal is unconditional, because the two systems are very often
            // the SAME one: `adjust_fleet` bases at the faction's best holding,
            // which is exactly the world a model then names. Skipping the
            // removal in that case left the squadron counted twice, which was
            // the whole defect in its own fix.
            const relocate = Math.min(delta, built.count);
            const there = stackAt(built.at, op.factionId)[op.hull] ?? 0;
            const movable = Math.min(relocate, there);
            if (movable > 0) {
              setStackAt(
                built.at,
                op.factionId,
                subtractStack(stackAt(built.at, op.factionId), { [op.hull]: movable }),
              );
            }
            built.count -= relocate;
          }
          placed.set(key, (placed.get(key) ?? 0) + delta);

          // What this declaration already pulled up, put back down as itself.
          // Read off the RAW op rather than the parsed one: `hull` carries a
          // `.default('battleship')`, so the parsed value cannot tell "the
          // model asked for battleships" from "the model said nothing", and
          // only the second may be reinterpreted.
          const named = typeof (raw as { hull?: unknown })?.hull === 'string';
          let remaining = delta;
          if (!named) {
            const pool = uprooted.get(op.factionId);
            if (pool !== undefined) {
              // Loss order, so the classes come back in a fixed sequence and
              // the same batch replays identically. Cheapest first is also the
              // right guess about which hulls a bare number meant: it is the
              // order the removal itself spent.
              for (const cls of inLossOrder(pool)) {
                if (remaining <= 0) break;
                const take = Math.min(remaining, pool[cls] ?? 0);
                if (take <= 0) continue;
                addShipsAt(host, op.factionId, take, cls);
                pool[cls] = (pool[cls] ?? 0) - take;
                if (pool[cls] === 0) delete pool[cls];
                remaining -= take;
              }
            }
          }
          // The surplus is a real addition, and is billed as one.
          if (remaining > 0) addShipsAt(host, op.factionId, remaining, op.hull);
        } else if (taken > 0) {
          // Moving your OWN ships, you say which. A crew changing sides is not
          // a choice you get to make, so a suborn spends the loss order — the
          // cheapest hulls, the ones with least invested in them.
          const own = op.factionId === actor;
          const here = stackAt(host, op.factionId);
          const fromClass = own ? Math.min(taken, here[op.hull] ?? 0) : 0;
          const namedStack: ShipStack = fromClass > 0 ? { [op.hull]: fromClass } : {};
          setStackAt(host, op.factionId, subtractStack(here, namedStack));
          if (taken > fromClass) takeShipsAt(host, op.factionId, taken - fromClass);
          // Diffed rather than assumed: `takeShipsAt` spends the loss order and
          // stops at what is actually there, so the only honest account of what
          // came off is the difference between the stack before and after.
          const removed = subtractStack(here, stackAt(host, op.factionId));
          addToPool(uprooted, op.factionId, removed);
          // A crew that changes sides brings its hull with it, so the suborner
          // may set down what it turned rather than a battleship of the same
          // count. Without this, turning three escorts delivered three
          // battleships — paid for at battleship rates, so not free, but not
          // what was turned either, and the opposite of what CLAUDE.md has
          // always said about pricing a defection by class.
          if (actor !== undefined && op.factionId !== actor) {
            addToPool(uprooted, actor, removed);
            changedFlag.set(actor, (changedFlag.get(actor) ?? 0) + tonsIn(removed));
          }
        }

        // Suborning is an act of statecraft, not of war: no battle is fought,
        // and the price is paid in standing. Without this it was the only
        // hostile act in the game that cost nothing at all — you could strip a
        // rival's crews and remain on good terms with everyone.
        if (actor !== undefined && op.factionId !== actor && taken > 0) {
          const victim = state.factions.find((f) => f.id === op.factionId);
          if (victim) {
            victim.disposition[actor] = Math.max(
              -100,
              (victim.disposition[actor] ?? 0) - SUBORN_DISPOSITION_COST * taken,
            );
          }
          for (const witness of state.factions) {
            if (witness.id === actor || witness.id === op.factionId) continue;
            witness.disposition[actor] = Math.max(
              -100,
              (witness.disposition[actor] ?? 0) - SUBORN_REPUTATION_COST,
            );
          }
          const note = say`${nameFor(state, actor)} turns ${taken} ${nameFor(state, op.factionId)} {unit}${taken === 1 ? '' : 's'} at ${host.name} without a shot fired.`;
          notes.push(note);
          logEvent(state, 'diplomacy', note, actor);
        }
        break;
      }

      case 'establish_commitment': {
        // A declared commitment carries the mechanism the arbiter named before
        // the roll (intent-ops §5): an income, or a record and nothing more. An
        // income the ruling named must be written; one it did not is left out,
        // because an income nobody ruled is a model choosing its own revenue.
        // A share or a contingency binds two parties, which a declaration
        // cannot, so neither survives one. Absent on an accord's commitment,
        // which is held to its consent instead.
        if (op.mechanism !== undefined) {
          if (op.mechanism === 'income' && op.incomePerTurn === 0) {
            reject(raw, 'illegal_value', `The arbiter ruled that "${op.kind}" pays every turn: write its \`incomePerTurn\`, or it is a record and nothing more.`);
            break;
          }
          const unruled: string[] = [];
          if (op.mechanism !== 'income' && op.incomePerTurn !== 0) {
            unruled.push(`an income of ${op.incomePerTurn}`);
            op.incomePerTurn = 0;
          }
          if (op.share !== undefined) {
            unruled.push('a share');
            op.share = undefined;
          }
          if (op.contingencies.length > 0) {
            unruled.push('its contingencies');
            op.contingencies = [];
          }
          if (unruled.length > 0) {
            const note = `"${op.kind}" was ruled ${op.mechanism === 'record' ? 'a record' : 'an income'}, so it is written without ${unruled.join(' or ')}.`;
            notes.push(note);
            logEvent(state, 'clamp', note, op.factionIds[0] ?? null);
          }
        }
        // A commitment can bind another power exactly the way a treaty does —
        // a dynastic marriage or a charter naming a partner is not something
        // one side can declare into the other's ledger, and "a good roll is
        // not agreement" applies here as much as it does to `form_treaty`.
        // Gated on the actor rather than unconditionally on `source ===
        // 'model'`: this op has been declarable directly since before consent
        // was enforced anywhere, and existing journals contain exactly that,
        // written with no actor recorded. `actor === undefined` is precisely
        // "an engine op, or a journal from before the actor field existed" —
        // see the note on `applyOps` — so those replay exactly as they did. A
        // commitment naming only the actor (a unilateral policy, a charter
        // over one's own space) needs nobody's consent and stays declarable.
        if (
          source === 'model' &&
          actor !== undefined &&
          op.factionIds.some((id) => id !== actor)
        ) {
          reject(
            raw,
            'needs_consent',
            'A commitment binding another power cannot be declared into existence: they have to agree to it. Open a channel with them (/talk) and negotiate — the ops are emitted from what is actually agreed there.',
          );
          break;
        }
        const unknown = op.factionIds.find((id) => !factionExists(id));
        if (unknown) {
          reject(raw, 'unknown_faction', `No faction "${unknown}".`);
          break;
        }
        // A declared income pays from a world (§7, journal version 28): the
        // world named, if its power holds it, or else its richest. A thing
        // that pays must sit somewhere it can be taken, and a ruling was the
        // last thing in the game that minted a standing income from nowhere.
        let charteredOn: string | undefined;
        if ((legacy.charterOnWorld ?? true) && op.mechanism === 'income' && op.incomePerTurn > 0) {
          const holder = actor ?? op.factionIds[0]!;
          const held = state.systems.filter((x) => x.controllerFactionId === holder);
          if (op.systemId !== undefined) {
            const named = state.systems.find((x) => x.id === op.systemId);
            if (!named) {
              reject(raw, 'unknown_system', say`No {node_alt} "${op.systemId}".`);
              break;
            }
            if (named.controllerFactionId !== holder) {
              reject(raw, 'no_presence', say`A charter pays from a {node} its power holds, and ${named.name} is not ${nameFor(state, holder)}'s.`);
              break;
            }
            charteredOn = named.id;
          } else {
            const richest = held
              .map((x) => ({ id: x.id, name: x.name, take: systemIncome(state, x).shares[holder] ?? 0 }))
              .sort((a, b) => b.take - a.take || a.id.localeCompare(b.id))[0];
            if (!richest) {
              reject(raw, 'no_presence', say`A charter pays from a {node}, and ${nameFor(state, holder)} holds none.`);
              break;
            }
            charteredOn = richest.id;
            notes.push(say`${slugWords(op.kind)} is chartered on ${richest.name}, ${possessive(nameFor(state, holder))} richest {node}.`);
          }
        }
        // The arbitrator rules that a marriage is exclusive; THIS is what
        // stops a second one. Trusting the arbitrator to remember turn 3 on
        // turn 4 is exactly the kind of consistency a prompt cannot be relied
        // on for, and the whole reason commitments are world state.
        const clash = conflictingCommitment(state.commitments, op.kind, op.factionIds);
        if (clash) {
          reject(
            raw,
            'commitment_conflict',
            `Already bound: ${clash.text} (turn ${clash.establishedTurn}). A faction may hold only one ${slugWords(op.kind)} at a time; dissolve that one first.`,
          );
          break;
        }
        // An arrangement may be worth money, within a bound. Trimmed rather
        // than rejected: the arrangement itself is still real at a smaller
        // number, so refusing the whole thing over its price would throw away
        // the part the arbiter actually ruled on.
        const asked = op.incomePerTurn;
        const yieldPerTurn = Math.max(
          -MAX_COMMITMENT_INCOME,
          Math.min(MAX_COMMITMENT_INCOME, asked),
        );
        if (yieldPerTurn !== asked) {
          const note = `Trimmed ${op.kind} yield from ${asked} to ${yieldPerTurn} per turn (ceiling ${MAX_COMMITMENT_INCOME}).`;
          notes.push(note);
          logEvent(state, 'clamp', note, op.factionIds[0] ?? null);
        }
        // A second, tighter ceiling applies when the money is READ, and it is
        // the one that actually decides what an arrangement is worth: `ledgerFor`
        // caps a faction's total commitment earnings by `maxCommitmentIncomeFor`
        // every turn, so it produces no note by construction and cannot.
        // Measured: the Combine agreed to 60 a turn, this trimmed it to 25, and
        // `ledgerFor` paid 10 — a sixth of what was negotiated, on every turn of
        // the campaign, with neither party ever told. Reported so a player can
        // see the deal they actually struck rather than the one they discussed.
        //
        // Said at signature rather than enforced here, because the ceiling is
        // derived from `influence` and influence moves: dissent and a hostile
        // `stat_debuff` both reach it, so freezing it into the record would be
        // wrong the turn after. The arrangement is real at what it says; what
        // it PAYS is what the reader decides.
        //
        // Gross earnings, as `commitmentIncomeFor` caps them: a cost a faction
        // has agreed to pay does not make room under its ceiling. Once said: a
        // second block answered the same question in other words, off the NET
        // figure, and every capped signature was reported twice (item 116).
        for (const bound of op.factionIds) {
          const ceiling = maxCommitmentIncomeFor(state, bound);
          const drawn = commitmentsOf(state, bound).reduce(
            (n, c) => n + Math.max(0, c.incomePerTurn ?? 0),
            0,
          );
          if (yieldPerTurn > 0 && drawn + yieldPerTurn > ceiling) {
            const capped = `${nameFor(state, bound)} can draw at most ${ceiling} a turn from standing arrangements in total (its influence sets that), so this one is worth ${Math.max(0, ceiling - drawn)} to it rather than ${yieldPerTurn}.`;
            notes.push(capped);
            logEvent(state, 'clamp', capped, bound);
          }
        }
        // A proportional term. Both parties must be bound by the arrangement:
        // a commitment cannot reach into the take of a power that never signed
        // it, which is the same thing `needs_consent` says about binding one at
        // all. Rejected rather than trimmed, unlike the percentage, because
        // there is no smaller version of "and the Vigil pays for it" that is
        // still the deal that was struck.
        let share = op.share;
        if (share !== undefined) {
          const outside = [share.from, share.to].find((id) => !op.factionIds.includes(id));
          if (outside !== undefined) {
            reject(
              raw,
              'illegal_value',
              `A share can only move between the parties bound by the commitment; ${outside} is not one of them (${op.factionIds.join(', ')}).`,
            );
            break;
          }
          if (share.from === share.to) {
            reject(raw, 'illegal_value', 'A share of a power\'s own take, paid to itself, moves nothing.');
            break;
          }
          const pct = Math.min(share.percent, MAX_COMMITMENT_SHARE);
          if (pct !== share.percent) {
            const note = `Trimmed the ${op.kind} share from ${share.percent}% to ${pct}% of ${possessive(nameFor(state, share.from))} ${share.of} (ceiling ${MAX_COMMITMENT_SHARE}%).`;
            notes.push(note);
            logEvent(state, 'clamp', note, share.to);
          }
          share = { ...share, percent: pct };
        }
        state.commitments.push({
          id: mintId(state, 'com'),
          kind: op.kind,
          factionIds: [...op.factionIds],
          text: op.text,
          exclusive: op.exclusive,
          incomePerTurn: yieldPerTurn,
          ...(share === undefined ? {} : { share }),
          // Bound to the parties, like everything else here: a contingency can
          // only move what the powers who signed it have agreed to move.
          contingencies: op.contingencies
            .filter(
              (c) => op.factionIds.includes(c.from) && op.factionIds.includes(c.to),
            )
            // Collateral has to be something that can actually be handed over.
            // A fixture cannot: it changes hands with its world and nothing
            // else, so a bond written against a mine would have teleported it
            // out of the ground on settlement. Dropped with a note rather than
            // failing the whole commitment, and the note says the true thing —
            // the world already carries the mine, so pledge the world.
            .filter((c) => {
              if (!c.assetId) return true;
              const pledged = (state.assets ?? []).find((a) => a.id === c.assetId);
              if (!pledged) return true;
              // Borrowed property is not collateral either, and for a sharper
              // reason than a fixture: it is somebody else's, and pledging it
              // would let a borrower forfeit a lender's squadron to a third
              // power.
              const onLoan = assetOnLoan(state.loans ?? [], pledged.id);
              if (onLoan) {
                notes.push(
                  `${pledged.text} cannot be pledged: it is ${nameFor(state, onLoan.lenderFactionId)}'s, held on loan.`,
                );
                return false;
              }
              if (pledged.portable) return true;
              notes.push(
                say`${pledged.text} cannot be pledged: it changes hands only with ${
                  state.systems.find((x) => x.id === pledged.atSystemId)?.name ?? say`its {node}`
                }. Pledge the {node}, or pledge {money_units}.`,
              );
              return false;
            })
            .map((c) => ({ ...c, firedTurn: null })),
          establishedTurn: state.turn,
          status: 'active',
          ...(charteredOn === undefined ? {} : { atSystemId: charteredOn }),
        });
        if (charteredOn !== undefined) {
          const world = state.systems.find((x) => x.id === charteredOn)!;
          const holder = actor ?? op.factionIds[0]!;
          const pays = charterWorth(state, state.commitments[state.commitments.length - 1]!, holder);
          if (pays < yieldPerTurn) {
            notes.push(
              say`A charter on ${world.name} pays at most a quarter of what the {node} pays, so ${slugWords(op.kind)} is worth ${pays} a turn rather than ${yieldPerTurn} — and nothing if ${world.name} is lost.`,
            );
          }
        }
        // Binding yourself to another power is worth something in standing even
        // when no money moves. Without this a commitment with no `incomePerTurn`
        // was entirely inert, and a playtest closed five accords that each
        // produced exactly that — a war subsidy, a share of prizes and a
        // standing intelligence duty, all decoration. The record is the useful
        // part; this is what makes the record bite.
        //
        // Between the parties only: a commitment is not public business the way
        // a treaty is, so onlookers have no view.
        adjustCommitmentGoodwill(state, op.factionIds, COMMITMENT_GOODWILL, notes);
        // CLAUDE.md already states the rule this entry was breaking: "unlike a
        // treaty, a commitment is not public business, so onlookers have no
        // view" — which is why `COMMITMENT_GOODWILL` moves disposition only
        // between the bound parties. The log said otherwise to everyone.
        logEvent(state, 'diplomacy', op.text, op.factionIds[0] ?? null, [...op.factionIds]);
        break;
      }

      case 'dissolve_commitment': {
        const found = state.commitments.find((c) => c.id === op.commitmentId);
        if (!found) {
          reject(raw, 'unknown_commitment', `No commitment "${op.commitmentId}".`);
          break;
        }
        found.status = 'dissolved';
        // Walking away takes the goodwill back, which is what makes a
        // commitment cost something to have made.
        adjustCommitmentGoodwill(state, found.factionIds, -COMMITMENT_GOODWILL, notes);

        // AND WALKING AWAY HAS TO COST MORE THAN IT PAID. The multi-party case
        // was patched first: a playtest repudiated a compact sworn to four
        // powers one turn earlier, in all three of its clauses, and paid
        // nothing at all with anybody, because a `Commitment` is not a `Treaty`
        // and `PACT_BREAKING_REPUTATION_COST` never applied.
        //
        // The two-party case is the same hole and the argument that left it
        // open was wrong. It read: "the goodwill swing above is already the
        // whole price of ending a private understanding between two." But that
        // swing is a REFUND — `+COMMITMENT_GOODWILL` on establish and
        // `-COMMITMENT_GOODWILL` here — so the two net to **zero**, and since
        // disposition has no decay this was the only reversible disposition
        // movement in the game. A power could swear a dynastic marriage, an
        // exclusive charter or a standing intelligence duty and repudiate it the
        // next turn at no net standing loss whatever, while the same bargain
        // written as a treaty costs 25 with the party and a permanent reputation
        // hit with every onlooker.
        //
        // So the injured party charges it, at `COMMITMENT_BREAKING_COST`. Two
        // parties is the commonest shape a commitment has, and the one the whole
        // mechanism was built for.
        //
        // **Onlookers only when more than two were bound**, which is the
        // distinction that survives: a commitment is not public business, so a
        // private understanding between two is nobody else's to have an opinion
        // about — but an arrangement sworn to four powers is, and three of them
        // just watched it torn up.
        if (actor !== undefined && found.factionIds.length >= 2 && found.factionIds.includes(actor)) {
          // The pairwise charge is the new half, so it is the half the legacy
          // exemption turns off. The onlooker cost below predates it and those
          // journals DID pay it — gating both together would have changed ten
          // recorded campaigns in the other direction, which is the mistake the
          // exemption exists to avoid.
          chargeBreach(state, {
            kind: 'commitment_walked',
            breaker: actor,
            parties: found.factionIds,
            chargeInjured: arrangementStanding,
          });
          if (arrangementStanding) {
            const felt = `${nameFor(state, actor)} walks away from an arrangement it swore: −${breachTable.commitment_walked.injured} with ${found.factionIds.filter((id) => id !== actor).map((id) => nameFor(state, id)).join(' and ')}.`;
            notes.push(felt);
            logEvent(state, 'diplomacy', felt, actor, [...found.factionIds]);
          }

          if (found.factionIds.length > 2) {
            const seen = `${nameFor(state, actor)} tears up an arrangement it swore to ${found.factionIds.length - 1} other powers; everyone notices.`;
            notes.push(seen);
            logEvent(state, 'diplomacy', seen, actor);
          }
        }
        logEvent(state, 'diplomacy', `Ended: ${found.text}. ${op.reason}`.trim());
        break;
      }

      case 'establish_debt': {
        // The same rule as `form_treaty`: nobody becomes a debtor because
        // somebody else declared it. Lending is negotiated, so the op is
        // reachable from the extraction pass and nowhere else a model reaches.
        if (source === 'model') {
          reject(
            raw,
            'needs_consent',
            'A debt cannot be declared into existence: the debtor has to agree to owe it. Open a channel with them (/talk) and negotiate the terms.',
          );
          break;
        }
        const missing = [op.creditorFactionId, op.debtorFactionId].find((id) => !factionExists(id));
        if (missing) {
          reject(raw, 'unknown_faction', `No faction "${missing}".`);
          break;
        }
        if (op.creditorFactionId === op.debtorFactionId) {
          reject(raw, 'illegal_value', 'A power cannot owe itself.');
          break;
        }

        // Trimmed rather than rejected, the same shape as `billConstruction`
        // and `trimOrderEffect`: the arrangement is still real at a smaller
        // number, and a rejection costs a correction round trip.
        const principal = Math.min(op.principal, MAX_DEBT_PRINCIPAL);
        const perTurn = Math.min(op.perTurn, MAX_DEBT_PER_TURN, principal);
        if (principal < op.principal || perTurn < op.perTurn) {
          const note = `Debt trimmed to ${principal} at ${perTurn} a turn (asked ${op.principal} at ${op.perTurn}).`;
          notes.push(note);
          logEvent(state, 'clamp', note, op.creditorFactionId);
        }

        // A loan MOVES THE MONEY. This recorded the obligation and transferred
        // nothing, which made a negotiated advance impossible to express
        // honestly: the debtor's `adjust_credits +N` is legal, the creditor's
        // `-N` is refused by design ("you cannot take credits out of another
        // faction's treasury"), and extraction runs as the borrower — so the
        // only expressible half was the credit to self. Measured live on a
        // real campaign: `TOTAL +240` with no counterparty debit, principal
        // conjured out of nothing.
        //
        // Trimmed to what the creditor actually holds, exactly as `settle_debt`
        // trims to what the debtor holds. A lender who cannot fund the whole
        // advance lends what it has, and the paper is written for that.
        const creditorFaction = state.factions.find((f) => f.id === op.creditorFactionId);
        const debtorFaction = state.factions.find((f) => f.id === op.debtorFactionId);
        const advanced = Math.min(principal, creditorFaction?.credits ?? 0);
        if (advanced <= 0) {
          reject(
            raw,
            'insufficient_credits',
            `${op.creditorFactionId} has nothing to lend. A debt is an advance of real money, not a promise recorded.`,
          );
          break;
        }
        if (advanced < principal) {
          const note = `${creditorFaction?.name ?? op.creditorFactionId} could only advance ${advanced} of the ${principal} agreed; the paper is written for what was actually paid over.`;
          notes.push(note);
          logEvent(state, 'clamp', note, op.creditorFactionId);
        }
        if (creditorFaction) creditorFaction.credits -= advanced;
        if (debtorFaction) debtorFaction.credits += advanced;

        state.debts.push({
          id: mintId(state, 'debt'),
          creditorFactionId: op.creditorFactionId,
          debtorFactionId: op.debtorFactionId,
          principal: advanced,
          balance: advanced,
          perTurn: Math.min(perTurn, advanced),
          status: 'current',
          missedPayments: 0,
          establishedTurn: state.turn,
          text: op.text,
        });
        logEvent(
          state,
          'diplomacy',
          `Debt recorded: ${op.text} (${advanced} advanced).`,
          op.creditorFactionId,
          // A loan is between a lender and a borrower. Publishing it told every
          // rival exactly who was leveraged and by how much — which is the one
          // fact the Combine's whole doctrine is built on knowing and others
          // not.
          [op.creditorFactionId, op.debtorFactionId],
        );
        break;
      }

      case 'establish_loan': {
        // Lending under terms binds the BORROWER — to feed it, to pay the rent,
        // to give it back — so it is negotiated, exactly as `establish_debt`
        // and `form_treaty` are. The lender's half needs nobody; the
        // arrangement is not the gift.
        if (source === 'model') {
          reject(
            raw,
            'needs_consent',
            'A loan cannot be declared into existence: the borrower has to agree to hold it, pay for it and give it back. Open a channel with them (/talk) and settle the terms.',
          );
          break;
        }
        const missingParty = [op.lenderFactionId, op.borrowerFactionId].find(
          (id) => !factionExists(id),
        );
        if (missingParty) {
          reject(raw, 'unknown_faction', `No faction "${missingParty}".`);
          break;
        }
        if (op.lenderFactionId === op.borrowerFactionId) {
          reject(raw, 'illegal_value', 'A power cannot borrow from itself.');
          break;
        }

        // Corrections the paper has to carry, not merely the turn's notes.
        //
        // A trimmed loan stored the model's prose verbatim, so `loan-3-0` read
        // "Ten Combine hulls sail under Meridian colours" over a `lent.stack`
        // of four battleships. The reducer trimmed correctly; the sentence did
        // not follow, and the sentence is what the personas replay. A note in
        // `notes` dies with the turn — this is the same defect `closeChannel`
        // fixes by appending a `record` line to a transcript when a term was
        // trimmed, and it wants the same answer.
        const corrections: string[] = [];

        const rent = Math.min(op.rentPerTurn, MAX_LOAN_RENT);
        if (rent < op.rentPerTurn) {
          const trimmed = `Hire trimmed to ${rent} a turn (asked ${op.rentPerTurn}).`;
          notes.push(trimmed);
          corrections.push(`the hire is ${rent} a turn, not ${op.rentPerTurn}`);
          logEvent(state, 'clamp', trimmed, op.lenderFactionId);
        }

        const asked = op.lent;
        let lentOut: Lent;
        if (asked.kind === 'credits') {
          const lenderFaction = state.factions.find((f) => f.id === op.lenderFactionId)!;
          const borrowerFaction = state.factions.find((f) => f.id === op.borrowerFactionId)!;
          // Trimmed to `MAX_LOAN_CREDITS` and then to what the lender actually
          // has, exactly as `establish_debt` is: a lender who cannot fund the
          // whole advance lends what it holds, and the paper is written for it.
          const amount = Math.max(
            0,
            Math.min(asked.amount, MAX_LOAN_CREDITS, lenderFaction.credits),
          );
          if (amount === 0) {
            reject(
              raw,
              'insufficient_credits',
              `${lenderFaction.name} has nothing to advance.`,
            );
            break;
          }
          lenderFaction.credits -= amount;
          borrowerFaction.credits += amount;
          lentOut = { kind: 'credits', amount };
        } else if (asked.kind === 'asset') {
          const asset = (state.assets ?? []).find((a) => a.id === asked.assetId);
          if (!asset) {
            reject(raw, 'unknown_asset', `No asset "${asked.assetId}".`);
            break;
          }
          if (asset.heldBy !== op.lenderFactionId) {
            reject(
              raw,
              'illegal_value',
              `${asset.text} is ${asset.heldBy}'s to lend, not ${op.lenderFactionId}'s.`,
            );
            break;
          }
          // A fixture changes hands with its world and by no other route, so
          // there is no version of lending one that is not a cession.
          if (!asset.portable) {
            reject(
              raw,
              'illegal_value',
              say`${asset.text} does not leave the ground it stands on, so it cannot be lent. Cede the {node} for a term, or lend something that travels.`,
            );
            break;
          }
          const wardLent = wardsStay ? wardRefusal(state, asset, 'lent') : null;
          if (wardLent) {
            reject(raw, 'illegal_value', wardLent);
            break;
          }
          if (assetOnLoan(state.loans ?? [], asset.id)) {
            reject(raw, 'illegal_value', `${asset.text} is already out on loan.`);
            break;
          }
          asset.heldBy = op.borrowerFactionId;
          lentOut = { kind: 'asset', assetId: asset.id };
        } else {
          const from = state.systems.find((sys) => sys.id === asked.atSystemId);
          if (!from) {
            reject(raw, 'unknown_system', say`No {node_alt} "${asked.atSystemId}".`);
            break;
          }
          // Trimmed to what is actually standing there. The board is a better
          // bound than a constant, and it is the reason a hull loan needs no
          // ceiling of its own.
          const have = stackAt(from, op.lenderFactionId);
          const { taken } = drawMatching(have, asked.stack);
          if (hullsIn(taken) === 0) {
            reject(
              raw,
              'no_presence',
              say`${nameFor(state, op.lenderFactionId)} has no such {units_alt} at ${from.name} to lend.`,
            );
            break;
          }
          if (hullsIn(taken) < hullsIn(asked.stack)) {
            const trimmed = `Only ${describeStack(taken)} were at ${from.name}; the hire is written for those.`;
            notes.push(trimmed);
            corrections.push(`what actually changed flag was ${describeStack(taken)}, not ${describeStack(asked.stack)}`);
            logEvent(state, 'clamp', trimmed, op.lenderFactionId);
          }
          setStackAt(from, op.lenderFactionId, subtractStack(have, taken));
          addStackAt(from, op.borrowerFactionId, taken);
          // Hulls that changed flag under a signature are neither built nor
          // lost. Without both halves of this the borrower is billed the full
          // purchase price for a squadron it is renting, and the lender's own
          // fleet vanishing reads to `capSelfInflictedLosses` as a scuttling it
          // should undo — which would put the squadron back and leave two.
          const movedTons = tonsIn(taken);
          hullsBefore.set(
            op.borrowerFactionId,
            (hullsBefore.get(op.borrowerFactionId) ?? 0) + movedTons,
          );
          hullsBefore.set(
            op.lenderFactionId,
            (hullsBefore.get(op.lenderFactionId) ?? 0) - movedTons,
          );
          lentOut = { kind: 'hulls', stack: taken, atSystemId: from.id };
        }

        const loan: Loan = {
          id: mintId(state, 'loan'),
          lenderFactionId: op.lenderFactionId,
          borrowerFactionId: op.borrowerFactionId,
          lent: lentOut,
          outstanding: lentOut,
          rentPerTurn: rent,
          dueTurn: op.termTurns === null ? null : state.turn + op.termTurns,
          status: 'current',
          missedPayments: 0,
          establishedTurn: state.turn,
          // The prose, made to agree with the terms it sits beside. A record
          // that argues with itself is worse than one with no prose at all:
          // both halves reach the personas, and only one of them is true.
          text: amendRecord(op.text, corrections),
        };
        state.loans.push(loan);
        // Hulls change flag where they stand, which is the lender's world and
        // not wherever the deal said they were wanted: a hire "delivered at
        // Corvid" flipped at Shalka and the note said Corvid (bughunt
        // 2026-10-28). Said, so the borrower knows to sail them.
        const handedAt =
          lentOut.kind === 'hulls'
            ? say` They change flag at ${state.systems.find((x) => x.id === (lentOut as { atSystemId: string }).atSystemId)?.name ?? say`the lender’s {node}`}, and ${nameFor(state, op.borrowerFactionId)} {moves} them from there.`
            : '';
        const note = `${nameFor(state, op.lenderFactionId)} lends ${nameFor(state, op.borrowerFactionId)} ${describeOutstanding(loan)}${rent > 0 ? ` at ${rent} a turn` : ' for nothing'}${loan.dueTurn === null ? '' : `, back by turn ${loan.dueTurn}`}.${handedAt} ${op.text}`;
        notes.push(note);
        logEvent(state, 'diplomacy', note, op.lenderFactionId, [
          op.lenderFactionId,
          op.borrowerFactionId,
        ]);
        break;
      }

      case 'return_loan': {
        const loan = state.loans.find((l) => l.id === op.loanId);
        if (!loan) {
          reject(raw, 'unknown_loan', `No loan "${op.loanId}".`);
          break;
        }
        // The borrower's act. A lender cannot reach into another power's fleet
        // and take its ships home; recalling early is a conversation, or a
        // contingency written at signature.
        if (actor !== undefined && loan.borrowerFactionId !== actor) {
          reject(
            raw,
            'illegal_value',
            `Only ${loan.borrowerFactionId} can hand that back. Ask for it (/talk), or write the recall into the terms.`,
          );
          break;
        }
        if (!isLoanLive(loan)) {
          reject(raw, 'illegal_value', `That loan is already ${loan.status}.`);
          break;
        }
        const moved = settleReturn(state, loan, notes, (id, tons) => {
          hullsBefore.set(id, (hullsBefore.get(id) ?? 0) + tons);
        });
        // Making it good clears the STATUS and never the standing: disposition
        // has no decay, so a power that once kept somebody's squadron is
        // remembered for it whatever it hands back afterwards.
        if (loan.outstanding === null) loan.status = 'returned';
        const note =
          moved === null
            ? `${nameFor(state, loan.borrowerFactionId)} has nothing to hand back to ${nameFor(state, loan.lenderFactionId)}: ${describeOutstanding(loan)} still outstanding. ${op.reason}`.trim()
            : `${nameFor(state, loan.borrowerFactionId)} returns ${moved} to ${nameFor(state, loan.lenderFactionId)}${loan.outstanding === null ? '' : `, ${describeOutstanding(loan)} still owing`}. ${op.reason}`.trim();
        notes.push(note);
        logEvent(state, 'diplomacy', note, loan.borrowerFactionId, [
          loan.lenderFactionId,
          loan.borrowerFactionId,
        ]);
        break;
      }

      case 'repudiate_loan': {
        const loan = state.loans.find((l) => l.id === op.loanId);
        if (!loan) {
          reject(raw, 'unknown_loan', `No loan "${op.loanId}".`);
          break;
        }
        // The borrower's act, and only the borrower's — a lender cannot declare
        // that its own property has been stolen.
        if (actor !== undefined && loan.borrowerFactionId !== actor) {
          reject(
            raw,
            'illegal_value',
            `Only ${loan.borrowerFactionId} can keep what it is holding. ${loan.lenderFactionId} can stop asking for it (forgive_loan), or go and take it.`,
          );
          break;
        }
        if (!isLoanLive(loan)) {
          reject(raw, 'illegal_value', `That loan is already ${loan.status}.`);
          break;
        }
        defaultLoan(state, loan, `${nameFor(state, loan.borrowerFactionId)} keeps it. ${op.reason}`.trim(), notes);
        break;
      }

      case 'forgive_loan': {
        const loan = state.loans.find((l) => l.id === op.loanId);
        if (!loan) {
          reject(raw, 'unknown_loan', `No loan "${op.loanId}".`);
          break;
        }
        // The lender's, and only the lender's — the same actor-shaped hazard
        // `forgive_debt` is guarded against, and the sharper one here, since a
        // borrower forgiving its own loan would simply be keeping the squadron.
        if (actor !== undefined && loan.lenderFactionId !== actor) {
          reject(
            raw,
            'illegal_value',
            `Only ${loan.lenderFactionId} can make a gift of what it lent. A borrower does not write off what it is holding.`,
          );
          break;
        }
        if (!isLoanLive(loan)) {
          reject(raw, 'illegal_value', `That loan is already ${loan.status}.`);
          break;
        }
        const kept = describeOutstanding(loan);
        loan.status = 'forgiven';
        loan.outstanding = null;
        const borrowerFaction = state.factions.find((f) => f.id === loan.borrowerFactionId);
        if (borrowerFaction) {
          borrowerFaction.disposition[loan.lenderFactionId] = Math.max(
            -100,
            Math.min(
              100,
              (borrowerFaction.disposition[loan.lenderFactionId] ?? 0) + DEBT_FORGIVENESS_GOODWILL,
            ),
          );
        }
        const note = `${nameFor(state, loan.lenderFactionId)} makes ${nameFor(state, loan.borrowerFactionId)} a gift of ${kept}. ${op.reason}`.trim();
        notes.push(note);
        logEvent(state, 'diplomacy', note, loan.lenderFactionId, [
          loan.lenderFactionId,
          loan.borrowerFactionId,
        ]);
        break;
      }

      case 'forgive_debt': {
        const debt = state.debts.find((d) => d.id === op.debtId);
        if (!debt) {
          reject(raw, 'unknown_debt', `No debt "${op.debtId}".`);
          break;
        }
        // Only the creditor may write it off. Without this a debtor could
        // cancel what it owes by declaring it — the cheapest possible exploit,
        // and the same actor-shaped hazard `deploy_agent` and `set_doctrine`
        // are both guarded against.
        if (actor !== undefined && debt.creditorFactionId !== actor) {
          reject(
            raw,
            'illegal_value',
            `Only ${debt.creditorFactionId} can forgive what is owed to it. A debtor does not write off its own debt.`,
          );
          break;
        }
        if (!isDebtLive(debt)) {
          reject(raw, 'illegal_value', `That debt is already ${debt.status}.`);
          break;
        }
        debt.status = 'forgiven';
        recordAct('debt_forgiven', debt.creditorFactionId, [debt.debtorFactionId]);
        const debtor = state.factions.find((f) => f.id === debt.debtorFactionId);
        // Being let off a debt is worth something to the debtor, which is what
        // makes forgiveness a real instrument rather than pure loss — and what
        // makes the Combine's refusal to use it a genuine sacrifice.
        if (debtor) {
          debtor.disposition[debt.creditorFactionId] = Math.max(
            -100,
            Math.min(100, (debtor.disposition[debt.creditorFactionId] ?? 0) + DEBT_FORGIVENESS_GOODWILL),
          );
        }
        logEvent(
          state,
          'diplomacy',
          `${debt.creditorFactionId} writes off ${debt.balance} owed by ${debt.debtorFactionId}. ${op.reason}`.trim(),
          debt.creditorFactionId,
          [debt.creditorFactionId, debt.debtorFactionId],
        );
        // And the debtor owes the power that let it off — Victoria's loan
        // route, and what makes forgiveness an instrument rather than only a
        // kindness. Weak: one favour, spent when called.
        if (favoursOwed) {
          (state.obligations ??= []).push(
            ObligationSchema.parse({
              id: mintId(state, 'obl'),
              debtorFactionId: debt.debtorFactionId,
              holderFactionId: debt.creditorFactionId,
              strength: 'weak',
              origin: 'forgiven_debt',
              text: `${nameFor(state, debt.debtorFactionId)} owes ${nameFor(state, debt.creditorFactionId)} for a debt of ${debt.balance} written off.`,
              establishedTurn: state.turn,
            }),
          );
        }
        break;
      }

      /**
       * Move an existing debt to a new creditor.
       *
       * Extraction-only, like `establish_debt` and for the same reason: the
       * outgoing creditor has to agree to sell. What this closes is that
       * agreeing to *assign* paper could previously only be written as a new
       * debt, which minted a second copy and retired nothing — three debts
       * standing where there had been one, and a debtor owing more than twice
       * what it originally borrowed purely because the paper changed hands.
       */
      case 'assign_debt': {
        if (source === 'model') {
          reject(
            raw,
            'needs_consent',
            'A debt cannot be reassigned by declaration: the creditor holding it has to agree to part with it. Open a channel with them (/talk) and negotiate the sale.',
          );
          break;
        }
        const debt = state.debts.find((d) => d.id === op.debtId);
        if (!debt) {
          reject(raw, 'unknown_debt', `No debt "${op.debtId}".`);
          break;
        }
        if (!factionExists(op.toCreditorFactionId)) {
          reject(raw, 'unknown_faction', `No faction "${op.toCreditorFactionId}".`);
          break;
        }
        if (!isDebtLive(debt)) {
          reject(raw, 'illegal_value', `That debt is already ${debt.status}.`);
          break;
        }
        // Nobody ends up owing money to themselves.
        if (op.toCreditorFactionId === debt.debtorFactionId) {
          reject(
            raw,
            'illegal_value',
            `${debt.debtorFactionId} owes this debt; assigning it to them would be settling it, not selling it.`,
          );
          break;
        }
        const from = debt.creditorFactionId;
        if (from === op.toCreditorFactionId) {
          reject(raw, 'illegal_value', `${from} already holds that debt.`);
          break;
        }
        debt.creditorFactionId = op.toCreditorFactionId;
        // Named, and said: raw ids in the log and no note at all, so a debt
        // sold across the table landed in silence (bughunt 2026-10-28).
        const sold = `${nameFor(state, from)} assigns the ${debt.balance} ${nameFor(state, debt.debtorFactionId)} owes it to ${nameFor(state, op.toCreditorFactionId)}.`;
        notes.push(sold);
        logEvent(
          state,
          'diplomacy',
          `${sold} ${op.reason}`.trim(),
          op.toCreditorFactionId,
          [from, op.toCreditorFactionId, debt.debtorFactionId],
        );
        break;
      }

      /**
       * Pay a debt down, in part or in full.
       *
       * An ordinary op, because prepaying what you owe needs nobody's
       * permission — and safe to leave open precisely because the money really
       * moves: the debtor pays exactly what comes off the balance, bounded by
       * what it actually holds, so this cannot wish a debt away. Without it,
       * paying a debt off early produced a narrative saying the column was shut
       * and a balance that was still there next turn.
       */
      case 'restructure_debt': {
        // New terms need the other party to grant them, so this is negotiated
        // like `form_treaty` and `establish_debt`. The schema says so and the
        // reducer says so, since a hand-written batch parses against the full
        // vocabulary rather than the model's.
        if (source === 'model') {
          reject(
            raw,
            'needs_consent',
            'Terms cannot be rewritten by declaring them: the other party to the debt has to agree. Open a channel with them (/talk) and settle it there.',
          );
          break;
        }
        const debt = state.debts.find((d) => d.id === op.debtId);
        if (!debt) {
          reject(raw, 'unknown_debt', `No debt "${op.debtId}".`);
          break;
        }
        if (!isDebtLive(debt)) {
          reject(raw, 'illegal_value', `That debt is already ${debt.status}.`);
          break;
        }
        // Either party may agree new terms — the creditor grants them, the
        // debtor asks for them — but a stranger cannot rewrite someone else's
        // paper. Same actor-shaped hazard `forgive_debt` is guarded against.
        if (
          actor !== undefined &&
          actor !== debt.creditorFactionId &&
          actor !== debt.debtorFactionId
        ) {
          reject(
            raw,
            'illegal_value',
            `${actor} is not a party to ${debt.id}. Only the creditor and the debtor can reschedule it.`,
          );
          break;
        }

        const wasPerTurn = debt.perTurn;
        const wasStatus = debt.status;
        // The balance is deliberately untouched: a restructure changes the
        // TERMS of what is owed, never the amount. Writing part of it off is
        // `forgive_debt` and paying it down is `settle_debt`, and both move
        // real money. Rebuilding the debt through forgive+establish is what
        // minted principal and paid goodwill for a forgiveness that forgave
        // nothing.
        debt.perTurn = Math.min(op.perTurn, MAX_DEBT_PER_TURN, debt.balance);
        if (op.text !== undefined) debt.text = op.text;
        if (op.clearsArrears) {
          debt.missedPayments = 0;
          if (debt.status === 'delinquent') debt.status = 'current';
        }

        const note = `${debt.id} rescheduled: ${wasPerTurn} -> ${debt.perTurn} a turn on an unchanged balance of ${debt.balance}${
          wasStatus === 'delinquent' && debt.status === 'current' ? ', arrears cleared' : ''
        }. ${op.reason}`.trim();
        notes.push(note);
        logEvent(state, 'diplomacy', note, debt.creditorFactionId);
        break;
      }

      case 'settle_debt': {
        const debt = state.debts.find((d) => d.id === op.debtId);
        if (!debt) {
          reject(raw, 'unknown_debt', `No debt "${op.debtId}".`);
          break;
        }
        // The debtor settles. A creditor writing it off is `forgive_debt`, and
        // it is a different act with a different price.
        if (actor !== undefined && debt.debtorFactionId !== actor) {
          reject(
            raw,
            'illegal_value',
            `Only ${debt.debtorFactionId} can pay this debt down. A creditor clearing it is forgive_debt.`,
          );
          break;
        }
        if (!isDebtLive(debt)) {
          reject(raw, 'illegal_value', `That debt is already ${debt.status}.`);
          break;
        }
        const debtor = state.factions.find((f) => f.id === debt.debtorFactionId);
        const creditor = state.factions.find((f) => f.id === debt.creditorFactionId);
        if (!debtor) {
          reject(raw, 'unknown_faction', `No faction "${debt.debtorFactionId}".`);
          break;
        }
        // Trimmed rather than rejected, the same shape as `billConstruction`:
        // you cannot pay more than you owe, nor more than you have, and a
        // part-payment is a real payment.
        const paid = Math.min(op.amount, debt.balance, debtor.credits);
        if (paid <= 0) {
          const note = say`${debtor.name} cannot pay anything toward ${debt.id}: it holds ${debtor.credits} {money_units}.`;
          notes.push(note);
          logEvent(state, 'clamp', note, debtor.id);
          break;
        }
        if (paid !== op.amount) {
          const note = `Trimmed a payment of ${op.amount} to ${paid} against ${debt.id}: balance ${debt.balance}, treasury ${debtor.credits}.`;
          notes.push(note);
          logEvent(state, 'clamp', note, debtor.id);
        }
        debtor.credits = Math.max(0, debtor.credits - paid);
        if (creditor) creditor.credits += paid;
        debt.balance -= paid;
        if (debt.balance <= 0) {
          debt.balance = 0;
          debt.status = 'settled';
        } else if (debt.status === 'delinquent') {
          // Paying against arrears brings you back into good standing; the
          // per-turn service check decides afresh next tick.
          debt.status = 'current';
          debt.missedPayments = 0;
        }
        // Named, and said: it was logged with raw ids and reached no note, so
        // paying off a debt in full landed in silence (bughunt 2026-10-28).
        const settled = `${nameFor(state, debt.debtorFactionId)} pays ${nameFor(state, debt.creditorFactionId)} ${paid} against its debt; ${
          debt.status === 'settled' ? 'it is settled' : `${debt.balance} remains`
        }.`;
        notes.push(settled);
        logEvent(state, 'diplomacy', `${settled} ${op.reason}`.trim(), debt.debtorFactionId, [debt.creditorFactionId, debt.debtorFactionId]);
        break;
      }

      case 'spawn_event': {
        if (op.factionId !== null && !factionExists(op.factionId)) {
          reject(raw, 'unknown_faction', `No faction "${op.factionId}".`);
          break;
        }
        logEvent(state, 'system', op.text, op.factionId);
        break;
      }

      case 'log_ruling': {
        // Guarded here as well as by absence from `ModelOpSchema`, the same
        // belt-and-braces `transfer_control` gets — a hand-written batch parses
        // against the full vocabulary, so the schema alone does not refuse it.
        if (source !== 'engine') {
          reject(
            raw,
            'reducer_only',
            'A ruling is the engine\'s account of a judgement, not something the judgement writes about itself.',
          );
          break;
        }
        // The engine's account of a model's judgement, written whether or not
        // the judgement cost anything. A ruling that charged nothing is the row
        // that makes drift measurable — it is the one nothing else records.
        const summary =
          op.kind === null
            ? `named "${op.named[0] ?? '(nothing)'}" — matched no line on the sheet`
            : `${op.kind.replace('_', ' ')}: "${op.matched ?? op.named[0] ?? ''}"`;
        const verdict =
          op.relevant === null ? 'relevance not checked' : op.relevant ? 'relevant' : 'not relevant';
        logEvent(
          state,
          'arbiter',
          `[${op.via}] "${op.action}" — ${summary} · ${verdict} · ${slugWords(op.outcome)}`,
          actor ?? null,
          // The player's own institutions ruling on the player's own act. A
          // rival has no business reading it, and `serializeRecentLog` would
          // otherwise hand every NPC a transcript of what the player was told
          // they may not do.
          actor === undefined ? null : [actor],
        );
        break;
      }

      case 'log_narrative': {
        // An extraction narrative is one conversation's account of itself, and
        // it was written PUBLIC — so a negotiation's whole substance went into
        // a log that `serializeRecentLog` feeds to every NPC prompt. Measured
        // live: after a world was sold to Meridian in a private channel, the
        // Vigil opened the next conversation quoting the price ("eight hundred
        // credits"), the terms, and two asks that had been raised and withdrawn
        // and never agreed to at all.
        //
        // `serializeStanding` already scopes the treaty list with
        // `treatiesFor(viewerId)`; the log one block earlier in the same prompt
        // published it in prose. That closes off the entire betrayal layer,
        // which is the thing the diplomacy architecture exists for.
        //
        // Scoped to the actor rather than to both parties, because the op does
        // not name a counterparty and the counterparty has a better memory
        // already: transcripts are replayed into its persona, which is how an
        // NPC remembers a conversation it was actually in.
        logEvent(
          state,
          'narrative',
          op.text,
          null,
          (source === 'extraction' || op.private) && actor !== undefined ? [actor] : null,
        );
        break;
      }
    }
  }

  // A cheat is free by definition: none of the batch passes that bill, trim or
  // restore hulls apply, or ten battleships from the menu would be charged for.
  if (source !== 'cheat') {
  capSelfInflictedLosses(state, actor, hullsBefore, shipsBefore, notes);
  // Before the yards bill, so a settlement received this batch can pay for
  // what the same accord commissioned.
  notes.push(...moveConserved(state, negotiated, 'the terms agreed', actor ?? 'engine'));
  // A landing with nothing to land with, in the whole batch. "Land troops on
  // Ithaal" from a squadron of battleships was rolled, narrated as shuttles
  // going in, and took station with nothing saying why (bughunt 2026-10-28).
  // Once a world: two fleets sent at one world said it twice, each through a
  // label already carrying its fleet's name (bughunt 2026-10-29).
  const landless = new Set<string>();
  for (const l of landings) {
    // The player's moves only: an NPC's reaction landing nobody is its own affair.
    if (l.factionId !== state.playerFactionId || landless.has(l.targetId)) continue;
    if (l.lift > 0 || landings.some((m) => m !== l && m.factionId === l.factionId && m.targetId === l.targetId && m.lift > 0)) continue;
    landless.add(l.targetId);
    notes.push(say`No {lift_units} {move} to ${getSystem(state, l.targetId)?.name ?? l.targetId}: the {group} can win the {presence} there, but nobody lands.`);
  }
  notes.push(...settleDeclaredCredits(state, declaredCredits, declaredPaidOut, notes));
  const pricedByYards = new Set<string>(chargedForHulls);
  billConstruction(
    state, hullsBefore, shipsBefore, unbuildFromGain, yardCapacity, changedFlag, notes, pricedByYards,
    movesNotBuilt ? navyBefore : undefined,
    programmeTons,
    honestYardNote,
    yardQueue ? builtByOrder : undefined,
  );
  refundDuplicateCharges(state, chargedByNarrative, pricedByYards, notes);
  }
  // The court ends every batch in a legal shape: people come home to the Lists
  // and every estate has someone listed. See `seats.ts`.
  settleCourt(state);
  // Fleets end every batch numbered and in order, each under a commander who
  // is really there. See `fleets.ts`.
  disembarkCouriers(state);
  settleCommand(state);
  settleCouriers(state);
  settleFleets(state);
  if (officeBefore) chargeVacatedSeats(state, officeBefore, notes);
  canonicalAgents(state);
  if (agentLists) settleAgentLists(state, notes);
  else if (spiesComeHome) notes.push(...operativesComeHome(state));
  if (officerLists) settleOfficerLists(state, notes);

  // Nothing lands unless everything does. The notes are dropped with the state
  // they describe — a trim note for an op that was discarded would be telling
  // the player about work that did not happen — but the rejections are what
  // the correction pass reads, so they are kept and one note says plainly that
  // the batch was held back.
  //
  // The rejection log entries are carried across the rollback rather than
  // rebuilt: they are the record of why the batch was held back, and rolling
  // that back with it left the player with a summary and no itemisation.
  if (atomic && rejections.length > 0) {
    const rolledBack = cloneState(input);
    rolledBack.eventLog.push(...rejectionEvents);
    return {
      state: rolledBack,
      rejections,
      notes: [
        `Nothing in this batch was applied: ${rejections.length} of ${rawOps.length} ops were rejected, and an action lands whole or not at all.`,
      ],
    };
  }

  return { state, rejections, notes };
}

/**
 * Stop a single declared action from wiping out the acting faction's own navy.
 *
 * Real combat losses never come through here — `resolveBattle` mutates state
 * directly during `tickTurn`, so this cap cannot blunt an honest defeat. What
 * it catches is a resolution call narrating a battle it was never supposed to
 * resolve and emitting ops to match: five separate playtest reproductions had
 * a bad `might` roll delete 88–100% of the acting fleet, with no
 * `fleet_movement` order anywhere and the enemy untouched.
 *
 * A faction can still lose hulls to a story beat — scuttling, an accident, a
 * disaster — but not its whole fleet in one declaration. Trimmed rather than
 * rejected, on the same principle as `billConstruction`: the batch's other
 * work stands, and the excess is handed back with a note.
 */
function capSelfInflictedLosses(
  state: WorldState,
  actor: string | undefined,
  before: Map<string, number>,
  /** Per-system ship counts as they stood before the batch. */
  shipsBefore: Map<string, Record<string, ShipStack>>,
  notes: string[],
): void {
  if (actor === undefined) return; // engine ops, and journals predating the actor field
  const faction = state.factions.find((f) => f.id === actor);
  if (!faction) return;

  // In TONS, the same currency the batch was billed in, so a declaration that
  // scuttles lifters and one that scuttles battleships are held to the same
  // limit by displacement rather than by headcount.
  const had = before.get(actor) ?? 0;
  const lost = had - fleetTonsOf(state, actor);
  if (lost <= 0) return;

  const allowed = Math.max(1, Math.floor(had * MAX_SELF_INFLICTED_LOSS_FRACTION));
  if (lost <= allowed) return;

  const restored = lost - allowed;
  // Put them back WHERE THEY WERE TAKEN FROM. This restored at `fleetBases[0]`,
  // which sorts by `strategicValue` — so a declaration that drew hulls from a
  // backwater handed them back at the faction's best world. Measured: an
  // `adjust_fleet -4` moved 3 hulls two jumps from Hollow Star to Vergesse,
  // instantly, with no `fleet_movement`, no transit and no interception. A
  // scuttling was a free strategic redeployment, and the note even claimed the
  // survivors "remain at Vergesse" when they had never been there.
  const drawnFrom = state.systems
    .map((sys) => ({
      sys,
      // The exact ships that went, so what comes back is what was taken and
      // not an equivalent tonnage of battleships.
      missing: subtractStack(shipsBefore.get(sys.id)?.[actor] ?? {}, stackAt(sys, actor)),
      had: tonsIn(shipsBefore.get(sys.id)?.[actor]),
      now: tonsAt(sys, actor),
    }))
    .filter((x) => x.had > x.now)
    .sort((a, b) => b.had - a.had || a.sys.id.localeCompare(b.sys.id));

  let owed = restored;
  for (const { sys, missing } of drawnFrom) {
    if (owed <= 0) break;
    // Cheapest hulls first, so the cap restores the smallest ships it can and
    // a partial restoration does not hand back the flagship.
    const { taken } = trimToTons(missing, Math.max(0, tonsIn(missing) - owed));
    if (hullsIn(taken) === 0) continue;
    addStackAt(sys, actor, taken);
    owed -= tonsIn(taken);
  }
  // Nothing identifiable was drawn from (an abstract `adjust_fleet` against a
  // faction with no recorded losses): fall back to a holding rather than
  // losing the hulls entirely.
  const bases = fleetBases(state, actor);
  if (owed > 0) {
    if (bases.length === 0) return;
    addShipsAt(bases[0]!, actor, Math.ceil(owed / HULL_SPEC.battleship.tonnage));
  }

  const where =
    drawnFrom.length > 0 ? drawnFrom.map((d) => d.sys.name).join(', ') : (bases[0]?.name ?? 'their stations');
  const note = say`${faction.name} cannot lose ${lost} {size_units} of shipping to a single declaration; ${restored} {size_units} were never at risk and remain at ${where}. Battle losses are resolved when a {group} arrives, not when an order is given.`;
  notes.push(note);
  logEvent(state, 'rejection', note, actor);
}

/**
 * Give back a narrative charge that stood beside the mechanism which already
 * priced the same thing.
 *
 * The cap's own comment names both cases — *"an `adjust_credits` this big is
 * either duplicating one of those or inventing a sum outright"* — and then
 * trimmed and applied it regardless, which answers only the second. Measured
 * twice in one campaign: 1,440 paid for 1,200 credits of hulls, and 3,870 paid
 * for 3,630. Trimming an invented sum is right; charging a trimmed duplicate on
 * top of a real price is a second bill for one purchase.
 *
 * A duplicate can only be recognised after the mechanisms have run, so this is
 * a post-pass rather than a test inside the op — the same reason
 * `billConstruction` is one. Only charges are refunded: a windfall beside a
 * purchase is not the duplicate case.
 */
function refundDuplicateCharges(
  state: WorldState,
  chargedByNarrative: Map<string, number>,
  priced: Set<string>,
  notes: string[],
): void {
  for (const [id, amount] of chargedByNarrative) {
    if (amount <= 0 || !priced.has(id)) continue;
    const faction = state.factions.find((f) => f.id === id);
    if (!faction) continue;
    faction.credits += amount;
    const note = say`Refunded ${amount} narrative {money_units} to ${faction.name}; the {works} had already billed this declaration and a price is charged once.`;
    notes.push(note);
    logEvent(state, 'clamp', note, id);
  }
}

/**
 * Take somebody who matters, and hold them where they were taken.
 *
 * **The two events that produce one are a storming and a subversion**, which is
 * the whole of it — a hostage was in the catalogue with no mechanism behind it,
 * reachable only by a model narrating one into being. Both callers already roll
 * a seeded d20 for something else, and this reads the top of that same roll
 * rather than taking a new one, so a campaign replays exactly.
 *
 * The two are the same act from either side of the wall: a conqueror finds the
 * ruling house in the residence it just took, and an operative lifts somebody
 * out of it without an army. Worth a great deal to the power they were taken
 * from and `OFFICER_LEVERAGE` to everybody else — the same asymmetry
 * `officerRansom` draws, and the reason a hostage is worth trading rather than
 * worth keeping.
 *
 * Held **at the world**, so it travels with the ground: retake the world and
 * you have your people back, which is what makes a hostage worth guarding and
 * a garrison worth leaving. It is the rule every located asset follows.
 */
function takeHostage(
  state: WorldState,
  captor: string,
  from: string,
  where: StarSystem,
  how: string,
): void {
  const worth = Math.max(
    OFFICER_LEVERAGE,
    where.strategicValue * HOSTAGE_VALUE_PER_POINT,
  );
  const valuePerUnit: Record<string, number> = {};
  for (const f of state.factions) {
    if (f.id === captor) continue;
    valuePerUnit[f.id] = f.id === from ? worth : OFFICER_LEVERAGE;
  }
  (state.assets ??= []).push({
    id: mintId(state, 'ast'),
    kind: 'hostage',
    text: `A figure of consequence from ${possessive(nameFor(state, from))} house on ${where.name}, ${how}`,
    heldBy: captor,
    quantity: 1,
    unit: 'person',
    commanderId: null,
    agentId: null,
    divisible: false,
    valuePerUnit,
    speculative: false,
    valueRange: {},
    uses: null,
    atSystemId: where.id,
    portable: true,
    yield: null,
    acquiredTurn: state.turn,
  } as Asset);
  const note = `${nameFor(state, captor)} takes a hostage of consequence from ${nameFor(state, from)} on ${where.name}.`;
  logEvent(state, 'narrative', note, captor, [captor, from]);
}

/**
 * Whether this power may commission new hulls at all.
 *
 * Ground of its own, or a doctrine that does not need any. See
 * `livesOffTheLanes` for why the exception is keyed on the ethic rather than on
 * the faction holding it.
 */
function canLayDownHulls(state: WorldState, factionId: string): boolean {
  if (holdsGround(state, factionId)) return true;
  const faction = state.factions.find((f) => f.id === factionId);
  return faction !== undefined && livesOffTheLanes(faction);
}

/** Said the same way from both minting paths, so a player learns one rule. */
function noYardsMessage(state: WorldState, factionId: string): string {
  return say`${nameFor(state, factionId)} holds no {node}, and only a power that lives off the {routes} can build without one. Its {works} were lost with its last {node_alt}; take ground before laying down {units}.`;
}

/**
 * Bill every faction for the hulls it gained this batch, and deliver only what
 * it could pay for.
 *
 * This is the hard cap on "build a thousand ships". The model may emit any
 * `adjust_fleet` it likes; the yards deliver `credits / CREDITS_PER_TON` of it and
 * the rest never existed. Trimming the surplus rather than rejecting the op
 * keeps a partly-affordable order partly fulfilled, which is both the more
 * useful outcome and the one that matches how a partial check reads.
 *
 * Losses are never refunded — a scrapped hull returns nothing — so a faction
 * cannot cycle ships through the yards for money.
 *
 * ## The surplus comes off the GAIN, never off the fleet
 *
 * Comparing whole-faction tonnage is right for deciding **how much** was built
 * — it is what keeps repositioning free. It is the wrong thing to cut, and for
 * a long time this cut it anyway: the trim went through `removeTons`, which
 * spends the faction's richest world in loss order and cannot tell a hull laid
 * down this batch from one that has been in service since turn 0. So an order
 * bigger than the treasury **ate the existing navy**. Measured on the seed:
 * `adjust_fleet +1000` as Arkane on 1,100 credits left battleships up from 16
 * to 39 and took the escorts from 26 to 18, the lifter and the listener to
 * zero — three of the 73 tons paid for never arrived, and two hulls the order
 * never named were scrapped to pay for hulls it did.
 *
 * The gain is knowable exactly: `applyOps` already snapshots every system's
 * stacks, so the positive per-class differences ARE the new hulls. Cutting
 * heaviest-first out of those leaves everything that was already standing
 * untouched, and is deterministic on (tonnage, class, system id).
 *
 * The bill then follows the delivery rather than leading it. A whole hull is
 * the smallest thing that can be un-built, so the cut overshoots by up to three
 * tons, and a faction must not be charged for tonnage that was never laid down;
 * what is charged is what actually landed, capped by what the treasury could
 * have afforded. Tonnage already in transit is out of reach either way — it
 * cannot be un-built — so that much of a shortfall stands, as it always did.
 */
function billConstruction(
  state: WorldState,
  before: Map<string, number>,
  shipsBefore: Map<string, Record<string, ShipStack>>,
  /** False only for a journal written before the gain-scoped trim. */
  fromGain: boolean,
  /** False only for a journal written before `industry` reached the yards. */
  capped: boolean,
  /** Tons that changed flag rather than being laid down — billed, not built. */
  changedFlag: Map<string, number>,
  notes: string[],
  /** Factions this pass actually debited, so a duplicate charge can be found. */
  charged: Set<string> = new Set(),
  /**
   * Each faction's navy by class before the batch. When given, the trim cuts
   * a class no further than the faction gained of it; absent only for a
   * journal written before that rule.
   */
  navyBefore?: Map<string, ShipStack>,
  /** Berths a yard programme took this batch, which an open build cannot have too. */
  programmeTons: Map<string, number> = new Map(),
  /** Journal version 26: tonnage the yards could not take is not reported as unaffordable. */
  honestNote = true,
  /**
   * Journal version 36: tons `build_ships` already laid down and paid for, so
   * not billed again, and yard capacity read per turn from `state.yardTons`.
   * Absent for an older journal.
   */
  builtByOrder?: Map<string, number>,
): void {
  for (const faction of state.factions) {
    // Billed in TONS, so a class costs what it displaces and nothing has to
    // agree separately about the price of an escort. Comparing the whole
    // faction's tonnage before and after is what keeps repositioning free.
    const gained =
      fleetTonsOf(state, faction.id) - (before.get(faction.id) ?? 0) - (builtByOrder?.get(faction.id) ?? 0);
    if (gained <= 0) continue;

    const affordable = Math.floor(faction.credits / CREDITS_PER_TON);

    // **The yards can only lay down so much at once.** Applied beside the
    // affordability trim, in the same place and the same shape, because both
    // answer "how much of this order actually arrives" — one in credits, one
    // in berths. A defection is billed but does not occupy a berth, so what
    // the yards are asked for is the gain minus whatever merely changed flag.
    const swapped = changedFlag.get(faction.id) ?? 0;
    const laidDown = Math.max(0, gained - swapped);
    const berths = !capped
      ? Number.POSITIVE_INFINITY
      : builtByOrder
        ? yardRoomFor(state, faction.id)
        : Math.max(0, yardCapacityFor(state, faction.id) - (programmeTons.get(faction.id) ?? 0));
    const overYard = Math.max(0, laidDown - berths);
    const deliverable = gained - overYard;
    if (overYard > 0) {
      const note = say`${possessive(faction.name)} {works} can lay down ${berths} {size_units} at a time (industry ${effectiveStats(state, faction.id).industry}); ${overYard} of ${laidDown} {size_units} ordered were not begun.`;
      notes.push(note);
      logEvent(state, 'clamp', note, faction.id);
    }

    const shortfall = deliverable - Math.min(deliverable, affordable);
    if (!fromGain) {
      // The rule as it stood when these journals were written: charge what was
      // affordable and take the surplus out of the fleet at large.
      const built = Math.min(gained, affordable);
      faction.credits -= built * CREDITS_PER_TON;
      if (built > 0) charged.add(faction.id);
      if (shortfall > 0) {
        const trimmedLegacy = removeTons(state, faction.id, shortfall);
        const note = say`${faction.name} could only pay for ${built} of ${gained} new {size_units} (${CREDITS_PER_TON} {money_units} each); ${trimmedLegacy} {size_units} were never laid down.`;
        notes.push(note);
        logEvent(state, 'system', note, faction.id);
      } else if (built > 0) {
        const note = say`${faction.name} commissions ${built} {size_units} of shipping for ${built * CREDITS_PER_TON} {money_units}.`;
        notes.push(note);
        logEvent(state, 'system', note, faction.id);
      }
      continue;
    }
    const cut = overYard + shortfall;
    const trimmed =
      cut > 0 ? unbuild(state, faction.id, shipsBefore, cut, navyBefore?.get(faction.id)) : 0;

    // What the yards actually handed over, which is the only thing a faction
    // may be billed for. Capped by affordability, because the part of a
    // shortfall that could not be reached is tonnage already under way.
    const delivered = Math.min(gained - trimmed, affordable);
    faction.credits -= delivered * CREDITS_PER_TON;
    if (delivered > 0) charged.add(faction.id);
    if (builtByOrder && delivered > swapped) {
      (state.yardTons ??= {})[faction.id] = (state.yardTons[faction.id] ?? 0) + delivered - swapped;
    }

    // When the yards were the limit and the treasury was not, the yard note
    // above has said so; this one is the bill. It read "could only pay for 28
    // of 56" with 3,100 credits in hand (playtest 2026-10-18, B11).
    if (honestNote && shortfall === 0 && delivered > 0) {
      const note = say`${faction.name} commissions ${delivered} {size_units} of shipping for ${delivered * CREDITS_PER_TON} {money_units}.`;
      notes.push(note);
      logEvent(state, 'system', note, faction.id);
    } else if (trimmed > 0 || shortfall > 0) {
      const note = say`${faction.name} could only pay for ${delivered} of ${gained} new {size_units} (${CREDITS_PER_TON} {money_units} each); ${trimmed} {size_units} were never laid down.`;
      notes.push(note);
      logEvent(state, 'system', note, faction.id);
    } else if (delivered > 0) {
      const note = say`${faction.name} commissions ${delivered} {size_units} of shipping for ${delivered * CREDITS_PER_TON} {money_units}.`;
      notes.push(note);
      logEvent(state, 'system', note, faction.id);
    }
  }
}

/**
 * Cut `tons` out of what a faction GAINED this batch, heaviest class first.
 *
 * The counterpart of `removeTons` for the one caller that is refusing a
 * delivery rather than settling a bill against a standing fleet: only hulls
 * that are in a system now and were not there before the batch are reachable,
 * so nothing already in service can be spent paying for something else.
 *
 * Returns the tons actually removed, which may exceed `tons` by up to a hull:
 * a ship is the smallest thing that can be un-built. The caller bills what is
 * left rather than what it asked for, so an overshoot is a smaller bill and
 * never an uncharged windfall.
 */
function unbuild(
  state: WorldState,
  factionId: string,
  shipsBefore: Map<string, Record<string, ShipStack>>,
  tons: number,
  /**
   * The faction's navy by class before the batch. A per-world increase is not
   * a new hull when the batch also moved one there: a battleship repositioned
   * from Vergesse to Threx reads as +1 at Threx, and an overbuy in the same
   * batch cut it — a hull in service since turn 0, scrapped to pay for one the
   * yards never laid down. Found by a bot that masses and buys in one batch,
   * which is every bot. So each class is cut no further than the faction as a
   * whole gained of it; a move nets to nothing and cannot be cut.
   */
  navyBefore?: ShipStack,
): number {
  const navyNow = navyBefore ? fleetStackOf(state, factionId) : undefined;
  const room: Partial<Record<HullClass, number>> = {};
  if (navyBefore && navyNow) {
    for (const hull of HULL_CLASSES) {
      room[hull] = Math.max(0, (navyNow[hull] ?? 0) - (navyBefore[hull] ?? 0));
    }
  }
  const gains: { system: StarSystem; hull: HullClass; count: number }[] = [];
  for (const system of state.systems) {
    const was = shipsBefore.get(system.id)?.[factionId] ?? {};
    const now = stackAt(system, factionId);
    for (const hull of HULL_CLASSES) {
      const n = (now[hull] ?? 0) - (was[hull] ?? 0);
      if (n > 0) gains.push({ system, hull, count: n });
    }
  }
  // Heaviest first, so the fewest hulls are refused; ties broken on names so
  // replay walks the same order on every machine.
  gains.sort(
    (a, b) =>
      HULL_SPEC[b.hull].tonnage - HULL_SPEC[a.hull].tonnage ||
      a.hull.localeCompare(b.hull) ||
      a.system.id.localeCompare(b.system.id),
  );

  let owed = tons;
  let removed = 0;
  for (const gain of gains) {
    if (owed <= 0) break;
    const each = HULL_SPEC[gain.hull].tonnage;
    const n = Math.min(gain.count, Math.ceil(owed / each), room[gain.hull] ?? Number.POSITIVE_INFINITY);
    if (n <= 0) continue;
    if (room[gain.hull] !== undefined) room[gain.hull] = room[gain.hull]! - n;
    const stack = { ...stackAt(gain.system, factionId) };
    const left = (stack[gain.hull] ?? 0) - n;
    if (left > 0) stack[gain.hull] = left;
    else delete stack[gain.hull];
    setStackAt(gain.system, factionId, stack);
    owed -= n * each;
    removed += n * each;
  }
  return removed;
}

/**
 * Cut `tons` of shipping out of a faction, richest system first.
 *
 * The tonnage counterpart of `removeShips`, for the two callers that are
 * settling a bill rather than destroying particular ships: unpaid construction
 * and unpaid upkeep. Deterministic ordering, so replay holds.
 */
function removeTons(
  state: WorldState,
  factionId: string,
  tons: number,
  exceptSystemId?: string,
): number {
  let owed = tons;
  const bases = [...state.systems]
    .filter((s) => s.id !== exceptSystemId && tonsAt(s, factionId) > 0)
    .sort((a, b) => tonsAt(b, factionId) - tonsAt(a, factionId) || a.id.localeCompare(b.id));
  for (const base of bases) {
    if (owed <= 0) break;
    const here = tonsAt(base, factionId);
    const { taken, left } = trimToTons(stackAt(base, factionId), Math.max(0, here - owed));
    if (hullsIn(taken) === 0) continue;
    setStackAt(base, factionId, left);
    owed -= here - tonsIn(left);
  }
  return tons - Math.max(0, owed);
}

/**
 * Interruption semantics, per the order's own onInterrupt policy:
 *   cancel  - the work is lost entirely
 *   partial - the work stops but banks what it achieved (a fleet halts where
 *             it is; estimated work refunds the unspent portion)
 *   persist - the interruption is weathered and the order continues
 */
function resolveInterrupt(state: WorldState, order: PendingOrder, reason: string, by?: string): string {
  const audience = orderAudience(order, by);
  const faction = state.factions.find((f) => f.id === order.factionId);

  if (order.onInterrupt === 'persist') {
    const note = `${order.label} weathered an interruption and continues (${order.progress}/${order.durationTurns}). ${reason}`.trim();
    logEvent(state, 'order', note, order.factionId, audience);
    return note;
  }

  const idx = state.pendingOrders.findIndex((o) => o.id === order.id);
  if (idx !== -1) state.pendingOrders.splice(idx, 1);
  recordEnded(state, order, 'interrupted', by);

  if (order.onInterrupt === 'cancel') {
    // Cancelled movement still returns its ships — they were never destroyed.
    if (isMovementType(order.type) && hullsIn(order.force) > 0) {
      const home = state.systems.find((s) => s.id === order.originId);
      if (home) withFleet(order.factionId, order.fleet, () => addStackAt(home, order.factionId, order.force));
    }
    // They were never destroyed either, and an officer left in transit on an
    // order that no longer exists is an officer nowhere.
    returnRider(state, order, order.originId);
    // `cancel` means the work is lost entirely, so money sunk into the works is
    // sunk. Said out loud rather than deducted silently: a player who abandons a
    // shipyard should be told what it cost them.
    const sunk = order.investedCredits > 0 ? say` ${order.investedCredits} {money_units} sunk with it.` : '';
    const note = `${order.label} broken off; all progress lost.${sunk} ${reason}`.trim();
    logEvent(state, 'order', note, order.factionId, audience);
    return note;
  }

  // partial
  if (isMovementType(order.type)) {
    const halted = positionAlongPath(order.path, order.progress) ?? order.originId;
    const sys = state.systems.find((s) => s.id === halted);
    // The ships are real and have to come back onto the board somewhere.
    if (sys && hullsIn(order.force) > 0) {
      withFleet(order.factionId, order.fleet, () => addStackAt(sys, order.factionId, order.force));
    }
    returnRider(state, order, sys?.id ?? order.originId);
    const note = say`${order.label} halted mid-transit at ${sys?.name ?? halted} with ${hullsIn(order.force)} {units_alt}. ${reason}`.trim();
    logEvent(state, 'order', note, order.factionId, audience);
    return note;
  }

  const remaining = Math.max(0, order.durationTurns - order.progress);
  // Banked work is kept and unspent work is refunded, pro-rata of what was
  // actually committed: the yards return the materials they never cut into.
  //
  // There used to be a flat `remaining * 20` on top of that, and it made
  // **issue-then-interrupt unconditionally profitable**. At `progress: 0` the
  // pro-rata half already returns 100% of the outlay, so the flat part was pure
  // profit — measured at +100 on a 120-credit programme, and unbounded once
  // `extend_order` (which had no ceiling) inflated `remaining`. A refund that
  // can exceed the outlay is not a refund.
  const refund =
    order.investedCredits <= 0
      ? 0
      : order.queued
        ? order.investedCredits
        : Math.round(order.investedCredits * (remaining / order.durationTurns));
  if (faction) faction.credits += refund;
  const note = say`${order.label} suspended at ${order.progress}/${order.durationTurns}; ${refund} {money_units} recovered. ${reason}`.trim();
  logEvent(state, 'order', note, order.factionId, audience);
  return note;
}

/**
 * The yards' queue (journal version 36): each power's queued hulls are laid
 * down at its yards' run rate, oldest order first, and a new turn's capacity is
 * the queue's before anything declared in it. An order whose world its power no
 * longer holds is aborted, and what was paid for the undelivered part is lost
 * with the world. Each order still waiting is re-timed against what is ahead of
 * it, so its turns left read true.
 */
function deliverYardQueues(state: WorldState, report: TurnReport): string[] {
  const notes: string[] = [];
  const queues = state.pendingOrders.filter((o) => o.queued && o.onComplete?.kind === 'commission_ships');
  delete state.yardTons;
  if (queues.length === 0) return notes;
  const done = new Set<string>();
  for (const faction of [...state.factions].sort((a, b) => a.id.localeCompare(b.id))) {
    const mine = queues.filter((o) => o.factionId === faction.id);
    if (mine.length === 0) continue;
    const capacity = yardCapacityFor(state, faction.id);
    let used = 0;
    let ahead = 0;
    for (const order of mine) {
      const effect = order.onComplete!;
      const hull = effect.hull;
      const tons = HULL_SPEC[hull].tonnage;
      const unit = tons * CREDITS_PER_TON;
      const site = getSystem(state, order.targetId);
      if (!site || site.controllerFactionId !== faction.id) {
        // Nothing comes back: the materials were on the slips the world was
        // lost with. That is the risk of queueing on ground you might not keep.
        const note = say`${order.label}: aborted, the {node} is lost and its {works} with it, and the ${order.investedCredits} {money_units} paid for the {units} not yet laid down with them.`;
        notes.push(note);
        logEvent(state, 'order', note, faction.id, [faction.id]);
        report.completed.push({ label: order.label, factionId: faction.id, where: site?.name ?? order.targetId, outcome: note, covert: true });
        recordEnded(state, order, 'aborted');
        done.add(order.id);
        continue;
      }
      const n = Math.min(effect.magnitude, Math.floor((capacity - used) / tons));
      if (n > 0) {
        addShipsAt(site, faction.id, n, hull);
        used += n * tons;
        order.investedCredits = Math.max(0, order.investedCredits - n * unit);
        order.onComplete = { ...effect, magnitude: effect.magnitude - n };
      }
      const left = order.onComplete!.magnitude;
      if (left === 0) {
        const note = `${order.label}: the last laid down.`;
        notes.push(note);
        logEvent(state, 'order', note, faction.id, [faction.id]);
        report.completed.push({ label: order.label, factionId: faction.id, where: site.name, outcome: note, covert: true });
        done.add(order.id);
        continue;
      }
      if (n > 0) {
        logEvent(state, 'order', `${order.label}: ${n} laid down, ${left} to come.`, faction.id, [faction.id]);
      }
      ahead += left * tons;
      order.durationTurns = order.progress + Math.max(1, Math.ceil(ahead / capacity));
    }
    if (used > 0) (state.yardTons ??= {})[faction.id] = used;
  }
  state.pendingOrders = state.pendingOrders.filter((o) => !done.has(o.id));
  return notes;
}

/** Everything the turn produced, structured so the UI never has to re-derive it. */
export interface TurnReport {
  /**
   * Every order that left the board since the last tick and how — set by
   * `tickTurn` for its own, and by `Campaign.tick` with what the turn's
   * batches ended before it. Absent on a report built by hand.
   */
  ended?: OrderEnded[];
  /**
   * What finished this turn. `covert` marks work in a category the fog keeps
   * to its owner (see `isPublicOrderType`): a reader showing completions to
   * anybody else leaves it out.
   */
  completed: { label: string; factionId: string; where: string; outcome: string; covert?: boolean }[];
  /** Player-visible work still running, with how much is left. */
  advanced: {
    id: string;
    label: string;
    factionId: string;
    progress: number;
    duration: number;
    remaining: number;
    where: string;
    isMovement: boolean;
  }[];
  ledger: Ledger;
  arrivals: string[];
  /**
   * Structured battle reports for everything that fought this turn.
   *
   * `arrivals` keeps the prose for the log; this is the same engagements with
   * the arithmetic still attached, so the UI can show which phase decided a
   * battle and which doctrines changed it.
   */
  battles: BattleReport[];
  /**
   * What the Rim did on its own this turn — at most one, and every one, not
   * only those the player may see. Scoping is the reader's job, by the event's
   * own `visibleTo`, the rule the event log follows.
   */
  events: RimEvent[];
  /**
   * What worlds did on their own this turn, where they keep a regard (see
   * `regard.ts`): those that joined a power, those that rose and now answer to
   * nobody, and those held neither by consent nor by force, losing garrison.
   * Absent on a campaign whose worlds keep no regard.
   */
  worlds?: {
    joined: { systemId: string; factionId: string }[];
    rose: { systemId: string; factionId: string }[];
    restless: { systemId: string; factionId: string; garrison: number; need: number; have: number }[];
  };
}

export interface TickResult extends Omit<ApplyResult, 'acts' | 'ended'> {
  report: TurnReport;
}

/**
 * Advance time by one turn: collect income, tick every pending order, resolve
 * everything that completes. This is the only place `transfer_control`
 * originates.
 */
/** Advance one turn. Sets `scopeEngineNotes` for the journal's rules; see `applyOps`. */
export function tickTurn(input: WorldState, legacy: LegacyRules = {}, combat: CombatInput = {}): TickResult {
  const outerChoices = combatChoices;
  const outerInteractive = combatInteractive;
  const outerMeasure = combatMeasure;
  combatChoices = combat.choices;
  combatInteractive = combat.interactive ?? false;
  combatMeasure = combat.measure;
  const outer = scopeEngineNotes;
  const outerOrders = scopeOrderLines;
  const outerHeat = runHeat;
  const outerBreaches = breachTable;
  const outerSecrets = hideSeenSecrets;
  const outerSalt = saltWithLog;
  scopeEngineNotes = legacy.privateEngineNotes ?? true;
  scopeOrderLines = legacy.privateOrderLines ?? true;
  runHeat = legacy.heat ?? true;
  breachTable = (legacy.breachPrices ?? true) ? BREACH_PRICES : LEGACY_BREACH_PRICES;
  hideSeenSecrets = legacy.secretsAreHidden ?? true;
  saltWithLog = legacy.operativeRollsReadTheLog ?? true;
  const outerActs = actsOut;
  actsOut = null;
  const outerEnded = endedOut;
  const ended: OrderEnded[] = [];
  endedOut = ended;
  try {
    return withNameStock(legacy.widerNames ?? true, () => {
      const out = tickTurnUnderRules(adopted(input), legacy);
      disembarkCouriers(out.state);
      settleCommand(out.state);
      settleCouriers(out.state);
      settleFleets(out.state);
      out.report.ended = ended;
      return out;
    });
  } finally {
    combatChoices = outerChoices;
    combatInteractive = outerInteractive;
    combatMeasure = outerMeasure;
    endedOut = outerEnded;
    actsOut = outerActs;
    scopeEngineNotes = outer;
    scopeOrderLines = outerOrders;
    runHeat = outerHeat;
    breachTable = outerBreaches;
    hideSeenSecrets = outerSecrets;
    saltWithLog = outerSalt;
  }
}

function tickTurnUnderRules(input: WorldState, legacy: LegacyRules): TickResult {
  const {
    wardsStay = true,
    agentLists = true,
    seatLossCostsFavour = true,
    raidsLandOnly = true,
    arrangementStanding = true,
    hostages = true,
    peopleStanding = true,
    fourSchools = true,
    uniqueFamilies = true,
    tenGivenNames = true,
    influentialGoodwill = true,
    randomEvents = true,
    rimSandbox,
    twoFixtures = true,
    truces = true,
    spanOfControl: governingSpan = true,
    secrets: diggingSecrets = true,
    intel: knowing = true,
    regard: worldsHaveViews = true,
    seats: hasCourt = true,
    operativesComeHome: spiesComeHome = true,
    officerLists = true,
    assetsGoWithWorld: worldTakesAssets = true,
    battleRules = {},
  } = legacy;
  const state = cloneState(input);
  // Who holds office before the turn, so a seat emptied by it is charged.
  const officeBefore = seatLossCostsFavour && hasCourt && courtRecorded(input) ? inOffice(input) : null;
  const notes: string[] = [];
  // Who was still at large when the turn began, so the operatives taken during
  // it can be counted toward what their captors now know of their masters.
  const atLargeAtStart = new Set((state.agents ?? []).filter((a) => !a.exposed).map((a) => a.id));

  state.turn += 1;

  /* --- The fallen are replaced ----------------------------------------- */
  // A power without an officer is a power the mechanic has stopped applying to,
  // so losing one has to be a setback rather than a permanent removal — and a
  // replacement has to be an ordinary appointment, not a resurrection: the new
  // officer is a different person, with a new name, a new archetype and no
  // battles behind them.
  //
  // Seeded from the turn, so a replayed campaign appoints the same successor.
  // The dead stay on the roster: a faction's history of commanders is worth
  // more than the two bytes of removing them, and `commanderFor` already
  // filters on `status`.
  // Since journal version 20 nobody is put in post but by appointment: a power
  // whose last officer fell fights without one until it appoints off its Lists.
  for (const faction of officerLists ? [] : state.factions) {
    if (commanderFor(state.commanders, faction.id)) continue;
    const salt = `replace:${faction.id}:${state.turn}`;
    // The school is settled BEFORE the name, because the title is part of the
    // name and names the school — a successor of the same school wears the same
    // title, which is what makes the continuity of the institution legible
    // while the person is plainly somebody new.
    const school = successorArchetype(state.commanders, faction.id, state.turn, salt, fourSchools);
    // The successor inherits the SPECIALITY and none of the record. Re-rolling
    // the archetype made a defeat a free lottery ticket — a power whose fleet
    // had no use for the officer it was dealt was better off losing them — so
    // the one live consequence of the death mechanic ran backwards. What a
    // defeat costs is the `battles`, which cannot be bought back at any price.
    const appointed: Commander = {
      id: `cmd-${faction.id}-${state.turn}`,
      factionId: faction.id,
      name: namePerson(state, faction.id, salt, school, uniqueFamilies, (n) =>
        commanderName(faction.id, state.turn, `${salt}:${n}`, school, tenGivenNames),
        tenGivenNames,
      ),
      archetype: school,
      appointedTurn: state.turn,
      battles: 0,
      status: 'active',
      // A successor reports to the power's best world, the same ordering
      // `fleetBases` uses. A power with nothing left to stand on gets an
      // officer with nowhere to be, which is honest: they command no battle
      // until there is somewhere to command it from.
      atSystemId: fleetBases(state, faction.id)[0]?.id ?? null,
    };
    (state.commanders ??= []).push(appointed);
    const note = say`${nameFor(state, faction.id)} gives the {group} to ${appointed.name}.`;
    notes.push(note);
    logEvent(state, 'narrative', note, faction.id);
  }

  /* --- Income, for every power, before anything is spent --------------- */
  // Applied here rather than by any model, so a campaign's economy is
  // arithmetic the journal reproduces exactly.
  // Settled once for the galaxy rather than once per faction. `routeEarnings`
  // is a pure function of the board and every faction's ledger reads the same
  // settlement, so computing it five times was five identical passes over every
  // trade route on the map — 1.5ms of a 4.0ms tick.
  //
  // Taken before the loop deliberately: incomes are paid from one settlement of
  // the lanes, so a power collecting early cannot change what a power collecting
  // later is owed. That was already true, since the loop only writes `credits`
  // and `routeEarnings` does not read them — but it was true by luck rather
  // than by construction, and now it is by construction.
  const settlement = routeEarnings(state);
  for (const faction of state.factions) {
    const ledger = ledgerFor(state, faction.id, settlement);
    const balance = faction.credits + ledger.net;
    faction.credits = Math.max(0, balance);

    // A navy you cannot pay for does not simply sit there. Credits used to
    // floor at zero and nothing else happened, which made upkeep no constraint
    // at all: a fleet of a thousand was sustainable on an empty treasury
    // forever. Unpaid crews are stood down instead, enough to close the gap
    // but capped so insolvency is a decline rather than a collapse.
    if (balance < 0) {
      // In tons, because upkeep is charged in tons: laying up a lifter has to
      // close three credits of the gap and an escort two, not one apiece.
      const gap = -balance;
      const tons = fleetTonsOf(state, faction.id);
      const wanted = Math.ceil(gap / UPKEEP_PER_TON);
      const cap = Math.max(1, Math.floor(tons * MAX_ATTRITION_FRACTION));
      const laidUp = removeTons(state, faction.id, Math.min(wanted, cap));
      if (laidUp > 0) {
        const note = say`${faction.name} cannot meet its upkeep and lays up ${laidUp} {size_units} of shipping.`;
        notes.push(note);
        logEvent(state, 'system', note, faction.id);
      }
    }
  }
  /* --- Debts are serviced ---------------------------------------------- */
  // After income, so a debtor pays out of this turn's revenue, and as an
  // explicit transfer rather than a ledger rate. The rate version is what a
  // commitment does and it cannot work here: `credits` floors at zero, so a
  // broke debtor would "pay" money it never had and the creditor would receive
  // it. Moving exactly what is there keeps the two sides conserved and lets a
  // shortfall be recorded as a default instead of conjured.
  for (const debt of state.debts) {
    if (!isDebtLive(debt)) continue;
    const debtor = state.factions.find((f) => f.id === debt.debtorFactionId);
    const creditor = state.factions.find((f) => f.id === debt.creditorFactionId);
    if (!debtor || !creditor) continue;

    const { paid, due, missed } = instalment(debt, debtor.credits);
    debtor.credits -= paid;
    creditor.credits += paid;
    debt.balance -= paid;

    if (missed) {
      debt.status = 'delinquent';
      debt.missedPayments += 1;
      // A default is a grievance, and it compounds: the creditor thinks worse
      // of them every turn the debt goes unserviced.
      creditor.disposition[debt.debtorFactionId] = Math.max(
        -100,
        Math.min(
          100,
          (creditor.disposition[debt.debtorFactionId] ?? 0) - DEBT_DEFAULT_DISPOSITION_COST,
        ),
      );
      const note = `${debtor.name} misses ${due - paid} of ${due} owed to ${creditor.name} (${debt.balance} outstanding).`;
      notes.push(note);
      logEvent(state, 'diplomacy', note, debt.creditorFactionId);
    } else if (debt.balance === 0) {
      debt.status = 'settled';
      const note = `${debtor.name} settles its debt to ${creditor.name} in full.`;
      notes.push(note);
      logEvent(state, 'diplomacy', note, debt.debtorFactionId);
    } else {
      // Paying again after a default clears the *status*, so pressure can be
      // relieved — but never `missedPayments`, which is what the relationship
      // remembers.
      debt.status = 'current';
    }
  }

  /* --- Loans: rent, and the day the term runs out ----------------------- */
  // Beside the debts and sharing their default machinery, because the half of a
  // debt that generalises is exactly this: arrears that catching up never
  // erases, and a creditor whose patience runs out on its own. What does not
  // generalise is the balance — a debt's depletes through its flow, and a
  // loan's principal comes back whole while the flow runs the other way.
  for (const loan of state.loans ?? []) {
    if (!isLoanLive(loan)) continue;
    const lender = state.factions.find((f) => f.id === loan.lenderFactionId);
    const borrower = state.factions.find((f) => f.id === loan.borrowerFactionId);
    if (!lender || !borrower) continue;

    // The hire fee. Moved as a transfer against what the borrower can actually
    // find rather than accrued as a rate, for the reason `serviceDebts` is: a
    // treasury floors at zero, so a rate would have a broke borrower "pay" money
    // it never had and the lender receive it.
    if (loan.rentPerTurn > 0) {
      const paid = Math.max(0, Math.min(loan.rentPerTurn, borrower.credits));
      borrower.credits -= paid;
      lender.credits += paid;
      if (paid < loan.rentPerTurn) {
        loan.missedPayments += 1;
        // Behind on the fee is a lesser thing than not giving the thing back,
        // and a PRIVATE one: a missed payment is not observable to anybody who
        // is not owed it, so onlookers charge nothing. It still bleeds with the
        // lender at an unpaid debt's rate, which it did not before — a hire fee
        // you could simply decline to pay cost a status flag and a counter.
        if (loan.status !== 'defaulted') loan.status = 'delinquent';
        lender.disposition[loan.borrowerFactionId] = Math.max(
          -100,
          (lender.disposition[loan.borrowerFactionId] ?? 0) - DEBT_DEFAULT_DISPOSITION_COST,
        );
        const note = `${borrower.name} misses ${loan.rentPerTurn - paid} of ${loan.rentPerTurn} due on ${loan.text}`;
        notes.push(note);
        logEvent(state, 'diplomacy', note, loan.lenderFactionId, [
          loan.lenderFactionId,
          loan.borrowerFactionId,
        ]);
      } else if (loan.status === 'delinquent') {
        // Catching up clears the STATUS and never the arrears, exactly as a
        // debt's does. It cannot clear a `defaulted`, which is about the thing
        // and not about the fee.
        loan.status = 'current';
      }
    }

    // Already in default: the tick does NOT reach into the borrower's fleet
    // again. It seized once, on the day the term ran out, and a squadron that
    // did not come home then is being kept — taking it back automatically would
    // undo a repudiation on the very next tick and make the op pointless.
    // Handing it over afterwards is `return_loan`, a deliberate act, which is
    // the right shape once the relationship is the thing that broke.
    //
    // The bleed continues for as long as it is out, whatever the term said, so
    // a lender's patience runs out on its own.
    if (loan.status === 'defaulted') {
      lender.disposition[loan.borrowerFactionId] = Math.max(
        -100,
        (lender.disposition[loan.borrowerFactionId] ?? 0) - DEBT_DEFAULT_DISPOSITION_COST,
      );
      continue;
    }

    if (loan.dueTurn === null || state.turn < loan.dueTurn) continue;

    // The term is up, and the cooperative path is automatic: crews sail home
    // and nobody spends an action point handing back what is not theirs.
    const moved = settleReturn(state, loan, notes);
    if (loan.outstanding === null) {
      loan.status = 'returned';
      const note = `${borrower.name} returns ${moved ?? 'what was owed'} to ${lender.name}. ${loan.text}`;
      notes.push(note);
      logEvent(state, 'diplomacy', note, loan.lenderFactionId, [
        loan.lenderFactionId,
        loan.borrowerFactionId,
      ]);
      continue;
    }

    // Something is still out, and there is ONE outcome however it was reached —
    // see `LoanStatus`. The one-time hits fire here; the bleed starts next turn.
    defaultLoan(
      state,
      loan,
      moved ? 'only part of it came back' : 'the term ran out and nothing came back',
      notes,
    );
  }

  /* --- The raider's ledger: bounties, letters of marque, heat ---------- */
  // Read off the same settlement income was just paid from, so a prize, the
  // bounty it earns, the bonus a commission pays on it and the heat it runs are
  // one fact read four ways and cannot disagree. See `BountySchema` and
  // `CommissionSchema`.
  {
    // Notoriety fades first, more slowly than dissent, so a turn's prizes and
    // captures are felt in full the turn they happen.
    for (const faction of state.factions) heatUp(state, faction.id, -HEAT_DECAY);
    const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
    for (const raider of [...state.factions].sort(byId)) {
      const takings = settlement.raidedFrom[raider.id] ?? {};
      for (const victim of Object.keys(takings).sort()) {
        const taken = takings[victim]!;
        if (taken <= 0) continue;
        // A raid no commission licenses is piracy, and piracy is notorious —
        // unless nobody knows whose it is, when the heat is owed instead.
        if (commissionsAgainst(state.treaties, state.turn, raider.id, victim).length === 0) {
          const dark = darkRaidOf(state, raider.id);
          if (dark) dark.dark!.heat += HEAT_PER_RAID;
          else heatUp(state, raider.id, HEAT_PER_RAID);
        }
      }
    }
    // Prizes from a bountied power were paid in income above, as the ledger's
    // `bounties` line; here the escrow is drawn down by exactly those draws.
    const paidFor = new Map<string, number>();
    for (const draw of raidBountyDraws(state.bounties, settlement.raidedFrom)) {
      const bounty = state.bounties.find((b) => b.id === draw.bountyId)!;
      bounty.pool -= draw.amount;
      bounty.paidOut += draw.amount;
      if (bounty.pool === 0) bounty.status = 'claimed';
      const key = `${draw.claimant}|${draw.target}`;
      paidFor.set(key, (paidFor.get(key) ?? 0) + draw.amount);
    }
    for (const [key, paid] of paidFor) {
      const [claimant, target] = key.split('|') as [string, string];
      const note = `${nameFor(state, claimant)} collects ${paid} of the bounty on ${nameFor(state, target)} for the prizes it took.`;
      notes.push(note);
      // A raider running dark is paid quietly: a public payout would name it.
      logEvent(state, 'diplomacy', note, claimant, darkRaidOf(state, claimant) ? [claimant] : null);
    }

    // Running dark: each raid that took prizes this turn has run one more turn
    // unseen, and every power it robbed gets a chance to trace it.
    for (const order of state.pendingOrders.filter((o) => o.dark && o.progress > 0).sort(byId)) {
      order.dark!.turns += 1;
      const robbed = Object.keys(settlement.raidedFrom[order.factionId] ?? {})
        .filter((v) => (settlement.raidedFrom[order.factionId]![v] ?? 0) > 0)
        .sort();
      for (const victim of robbed) {
        if (unmaskRoll(state, order, victim)) {
          unmaskRaid(state, order, victim, notes);
          break;
        }
      }
    }
    // A letter of marque pays its bonus out of the commissioner's treasury,
    // trimmed to what it holds — a transfer, so a broke commissioner pays what
    // it has and the shortfall is said.
    for (const treaty of [...state.treaties].sort(byId)) {
      const letter = treaty.terms.commission;
      if (treaty.type !== 'contract' || !letter || !isTreatyLive(treaty, state.turn)) continue;
      const commissioner = state.factions.find((f) => treaty.parties.includes(f.id) && f.id !== letter.raider);
      const raider = state.factions.find((f) => f.id === letter.raider);
      if (!commissioner || !raider || letter.share <= 0) continue;
      const taken = letter.against.reduce((n, e) => n + (settlement.raidedFrom[raider.id]?.[e] ?? 0), 0);
      const due = Math.floor((taken * letter.share) / 100);
      if (due <= 0) continue;
      const paid = Math.min(due, commissioner.credits);
      commissioner.credits -= paid;
      raider.credits += paid;
      const note = `${commissioner.name} pays ${raider.name} ${paid} on its letter of marque${paid < due ? ` of the ${due} due` : ''}.`;
      notes.push(note);
      logEvent(state, 'diplomacy', note, commissioner.id, [...treaty.parties]);
    }
  }

  /* --- Dissent cools ---------------------------------------------------- */
  // Institutions forgive slowly. A single refusal fades in a few turns; a
  // leader who keeps overruling their own people accumulates faster than this
  // can drain, and every stat suffers for it.
  for (const faction of state.factions) {
    if (faction.dissent > 0) faction.dissent = Math.max(0, faction.dissent - DISSENT_DECAY);
  }

  /* --- Things that do something ---------------------------------------- */
  // A mine, an exchange, a theatre. The `credits` yield is deliberately absent
  // here: it is read in `ledgerFor` as `assetYield`, because a flow that
  // mutated the treasury every tick would compound instead of recurring — the
  // same split that puts `income_penalty` in the ledger and `hull_damage` in
  // the tick. Dissent and production accumulate on their own clock, so they
  // belong here.
  //
  // A yield pays only while its holder still stands over the world. Otherwise
  // an abandoned mine would pay forever to a power with nothing there, and the
  // "an asset that produces must sit somewhere it can be taken" rule would buy
  // exactly nothing: taking the ground has to be the answer to it.
  for (const asset of state.assets ?? []) {
    if (asset.yield === null) continue;
    const where = state.systems.find((x) => x.id === asset.atSystemId);
    if (!where) continue;
    const worked =
      where.controllerFactionId === asset.heldBy || hullsAt(where, asset.heldBy) > 0;
    if (!worked) {
      const idle = `${asset.text} stands idle at ${where.name}: ${nameFor(state, asset.heldBy)} has nobody there.`;
      notes.push(idle);
      logEvent(state, 'system', idle, asset.heldBy, [asset.heldBy]);
      continue;
    }
    if (asset.yield.kind === 'dissent') {
      const holder = state.factions.find((f) => f.id === asset.heldBy);
      if (!holder) continue;
      const before = holder.dissent;
      holder.dissent = Math.max(0, Math.min(100, before + asset.yield.perTurn));
      if (holder.dissent === before) continue;
      const moved = holder.dissent - before;
      const note = `${asset.text}: dissent ${moved > 0 ? '+' : '−'}${Math.abs(moved)} (now ${holder.dissent}/100).`;
      notes.push(note);
      logEvent(state, 'system', note, asset.heldBy, [asset.heldBy]);
      continue;
    }
    if (asset.yield.kind === 'asset') {
      const made = asset.yield;
      // Merged into an existing holding rather than minted as a row a turn.
      // Thirty turns of a mine is one growing stockpile; thirty piles of ore is
      // a state document nobody can read and a negotiation nobody can price.
      const stock = (state.assets ?? []).find(
        (a) =>
          a.heldBy === asset.heldBy &&
          a.atSystemId === asset.atSystemId &&
          a.kind === made.assetKind &&
          a.yield === null,
      );
      if (stock) {
        stock.quantity = Math.min(100000, stock.quantity + made.perTurn);
      } else {
        state.assets.push({
          id: mintId(state, 'ast'),
          kind: made.assetKind,
          text: made.text,
          heldBy: asset.heldBy,
          quantity: made.perTurn,
          unit: made.unit,
          divisible: true,
          valuePerUnit: { ...made.valuePerUnit },
          // What comes out of the ground has been seen and counted, so its
          // worth is settled even when the seam's was not.
          speculative: false,
          valueRange: {},
          uses: null,
          atSystemId: asset.atSystemId,
          // What a mine makes can be shipped; the mine cannot.
          portable: true,
          yield: null,
          acquiredTurn: state.turn,
          commanderId: null,
          agentId: null,
        });
      }
      const note = `${asset.text} yields ${made.perTurn} ${made.unit} at ${where.name}.`;
      notes.push(note);
      logEvent(state, 'system', note, asset.heldBy, [asset.heldBy]);
    }
  }

  /* --- Goods: made at home, carried by accord, sold abroad ------------- */
  // See `COMMODITY_PER_TURN`. Three steps in one place, in this order, so a
  // turn's production can travel and sell in the same tick.
  //
  // Made at the power's best world, into one stock that tops out at the cap —
  // a power that never trades simply stops making more. A power that holds no
  // ground makes nothing: there is nowhere to make it.
  for (const faction of state.factions) {
    const goods = faction.commodity;
    if (!goods) continue;
    const home = state.systems
      .filter((x) => x.controllerFactionId === faction.id)
      .sort((a, b) => b.strategicValue - a.strategicValue || a.id.localeCompare(b.id))[0];
    if (!home) continue;
    const stock = (state.assets ?? []).find(
      (a) => isCommodity(a) && a.issuedBy === faction.id && a.heldBy === faction.id,
    );
    if (stock) {
      stock.quantity = Math.min(COMMODITY_CAP, stock.quantity + COMMODITY_PER_TURN);
      continue;
    }
    (state.assets ??= []).push(
      AssetSchema.parse({
        id: mintId(state, 'ast'),
        kind: goods.kind,
        text: goods.text,
        heldBy: faction.id,
        quantity: COMMODITY_PER_TURN,
        unit: goods.unit,
        divisible: true,
        valuePerUnit: Object.fromEntries(
          state.factions.map((f) => [f.id, f.id === faction.id ? 0 : COMMODITY_VALUE]),
        ),
        atSystemId: home.id,
        acquiredTurn: state.turn,
        issuedBy: faction.id,
      }),
    );
  }
  // Carried: an accord naming a party's goods sends that party's whole stock to
  // the other, every turn the accord holds.
  for (const treaty of state.treaties) {
    if (!isTreatyLive(treaty, state.turn) || treaty.type !== 'trade_accord') continue;
    for (const maker of treaty.terms.commodities ?? []) {
      const other = treaty.parties.find((p) => p !== maker);
      if (!other) continue;
      const stock = (state.assets ?? []).find(
        (a) => isCommodity(a) && a.issuedBy === maker && a.heldBy === maker,
      );
      if (!stock) continue;
      stock.heldBy = other;
    }
  }
  // Sold: goods held by anybody but their maker go to market and are gone —
  // however they came to be held, handed over, carried by accord, or taken with
  // a world. One place pays, so no path can pay twice or not at all.
  for (const asset of [...(state.assets ?? [])]) {
    if (!isCommodity(asset) || asset.heldBy === asset.issuedBy) continue;
    const buyer = state.factions.find((f) => f.id === asset.heldBy);
    if (!buyer) continue;
    const earned = asset.quantity * (asset.valuePerUnit[buyer.id] ?? COMMODITY_VALUE);
    buyer.credits += earned;
    state.assets = state.assets.filter((a) => a.id !== asset.id);
    const note = say`${buyer.name} sells ${countOf(asset.quantity, asset.unit)} of ${possessive(nameFor(state, asset.issuedBy!))} ${assetKindWord(asset.kind)} at market for ${earned} {money_units}.`;
    if (buyer.id === state.playerFactionId || asset.issuedBy === state.playerFactionId) notes.push(note);
    logEvent(state, 'system', note, buyer.id, [buyer.id, asset.issuedBy!]);
  }

  /* --- Compulsions ignored --------------------------------------------- */
  // The other half of governing in character. A refusal catches a leader
  // ordering their faction to betray itself; nothing caught one who simply
  // never acts, because a refusal needs an action to refuse. Four compulsions
  // in the seed promised consequences for exactly that and had none.
  //
  // Read here, before the orders phase consumes `pendingOrders`, so a faction
  // whose fleet lands this very turn still counts as having one under way —
  // the forgiving direction, and the correct one.
  //
  // This runs for EVERY faction, which makes it the first thing in the game
  // that holds an NPC to its own character: refusals only ever reached the
  // player, since reactions have no refusal channel.
  for (const faction of state.factions) {
    const drifting = driftingCompulsions(state, faction.id);
    if (drifting.length === 0) continue;
    const before = faction.dissent;
    faction.dissent = Math.min(100, before + drifting.length * COMPULSION_DRIFT_DISSENT);
    const added = faction.dissent - before;
    if (added === 0) continue;
    const note = `${faction.name}: dissent +${added} (now ${faction.dissent}/100) — ${drifting
      .map((d) => d.why)
      .join('; ')}.`;
    logEvent(state, 'system', note, faction.id);
    if (faction.id === state.playerFactionId) notes.push(note);
  }

  /* --- Ground held past a span of control ------------------------------ */
  // The other half of what holding territory costs: `OCCUPATION_COST` charges
  // for whose it was, this for how much of it there is. See `spanOfControl`.
  // After the compulsions, so a turn's drift and its overreach are read
  // against the same decay.
  if (governingSpan) {
    for (const faction of state.factions) {
      const { held, span, over } = spanOfControl(state, faction.id);
      if (over <= 0) continue;
      const before = faction.dissent;
      faction.dissent = Math.min(100, before + over * SPAN_DISSENT_PER_WORLD);
      const added = faction.dissent - before;
      if (added === 0) continue;
      const note = say`${faction.name} holds ${held} {nodes} against a span of ${span}: dissent +${added} (now ${faction.dissent}/100).`;
      logEvent(state, 'system', note, faction.id);
      if (faction.id === state.playerFactionId) notes.push(note);
    }
  }

  /* --- Ratified treaties come into force ------------------------------- */
  // Before expiry, so a treaty cannot lapse in the same tick it becomes live.
  for (const treaty of state.treaties) {
    if (treaty.status !== 'pending' || treaty.effectiveTurn === null) continue;
    if (state.turn < treaty.effectiveTurn) continue;
    // Before it goes live, for the reason the signature path reads it first.
    const wereAtWar = warsFor(state, treaty.parties[0]!).includes(treaty.parties[1]!);
    treaty.status = 'active';
    // It replaces its predecessor now, not at signature — see
    // `supersedePriorTreaties`.
    const renewal = alreadyBound(state, treaty);
    supersedePriorTreaties(state, treaty, notes);
    // A ratified treaty pays its goodwill here rather than at signature, the
    // same rule `supersedePriorTreaties` and `cedeTerritory` follow at both
    // sites. The legacy flag has to reach the tick for that reason: ten saved
    // campaigns contain `ratifyTurns`, so gating only the signature path would
    // have left half the change live during replay.
    if (arrangementStanding && !renewal) payTreatyGoodwill(state, treaty, notes, influentialGoodwill);
    if (!renewal) resentCoalition(state, treaty, notes);
    if (truces) leaveTruce(state, treaty, wereAtWar, notes);
    logEvent(state, 'diplomacy', `Treaty ratified and now in force: ${treaty.summary}.`);
    notes.push(`Ratified: ${treaty.summary}`);
    // A cession takes effect with the rest of the terms, not at signature, so a
    // council that has to consent delays the handover too.
    //
    // And its PRICE moves with it. `settleTreatyPayment` was called at the
    // signature path only, so any deal an NPC gated on ratification handed the
    // land over for nothing — measured live: Threx sold for 800 with
    // `ratifyTurns: 1`, the log recorded the cession, and the 800 never moved.
    //
    // `cedeTerritory`'s own doc comment already named the invariant this
    // breaks: the cession and its price are two halves of one transaction, and
    // "pricing only one of them is what made a world cost 240 credits". The
    // two calls belong together at BOTH sites, which is the whole reason that
    // comment says "the same two places".
    notes.push(...cedeTerritory(state, treaty, worldTakesAssets));
    notes.push(...settleAssetTerms(state, treaty, peopleStanding, wardsStay));
    notes.push(...settleTreatyPayment(state, treaty));
    notes.push(...wed(state, treaty));
  }

  /* --- Contingencies pay out when the thing they were written against happens --- */
  // "If X happens, Y pays Z". Settled here, before void conditions and before
  // income, for the same reason those are: a claim that came due this turn is
  // due whether or not the arrangement carrying it survives the turn.
  //
  // Fires ONCE. A contingency that paid every turn its condition held would be
  // a recurring flow, which is `incomePerTurn` and already exists — `firedTurn`
  // is what makes this a claim rather than a subscription.
  for (const commitment of state.commitments ?? []) {
    if (commitment.status !== 'active') continue;
    for (const c of commitment.contingencies ?? []) {
      if (c.firedTurn !== null) continue;
      const why = voidConditionMet(state, c.trigger);
      if (!why) continue;
      c.firedTurn = state.turn;

      const payer = state.factions.find((f) => f.id === c.from);
      const payee = state.factions.find((f) => f.id === c.to);
      // Conserved, and trimmed to what the payer actually holds — the rule
      // every money mechanism here has converged on. A transfer cannot invent a
      // credit, so what needs guarding is its conservation and the payer's
      // ability to fund it, never its size.
      const paid = payer && payee ? Math.min(c.credits, payer.credits) : 0;
      if (payer && payee && paid > 0) {
        payer.credits -= paid;
        payee.credits += paid;
      }

      // And the other half, which is why assets were built first: collateral
      // forfeited, a bond surrendered, prisoners handed over when a world falls.
      const asset = c.assetId ? (state.assets ?? []).find((a) => a.id === c.assetId) : undefined;
      const moved = asset !== undefined && asset.heldBy === c.from;
      if (asset && moved) asset.heldBy = c.to;

      const parts = [
        paid > 0 ? say`${paid} {money_units}` : null,
        moved ? `${asset!.quantity} ${asset!.unit}` : null,
      ].filter((x): x is string => x !== null);
      const shortfall =
        paid < c.credits
          ? ` ${nameFor(state, c.from)} could only find ${paid} of the ${c.credits} agreed.`
          : '';
      const note = parts.length
        ? `${c.text} — ${why}. ${nameFor(state, c.from)} pays ${nameFor(state, c.to)} ${parts.join(' and ')}.${shortfall}`
        : `${c.text} — ${why}, and nothing was there to pay it with.`;
      notes.push(note);
      logEvent(state, 'diplomacy', note, c.to, [c.from, c.to]);
    }
  }

  /* --- Void conditions fire before anything is paid out ---------------- */
  // Before expiry and before income, so a treaty that has voided does not pay
  // out one last time on its way off the board.
  for (const treaty of state.treaties) {
    if (treaty.status !== 'active') continue;
    for (const condition of treaty.terms.voidsOn) {
      const why = voidConditionMet(state, condition);
      if (!why) continue;
      treaty.status = 'voided';
      const note = `Treaty voided: ${treaty.summary || treaty.id} — ${why}.`;
      logEvent(state, 'diplomacy', note, condition.by);
      notes.push(note);
      break;
    }
  }

  /* --- Treaties lapse before anything is paid out ---------------------- */
  for (const treaty of state.treaties) {
    if (treaty.status !== 'active' || treaty.expiresTurn === null) continue;
    if (state.turn >= treaty.expiresTurn) {
      treaty.status = 'expired';
      logEvent(state, 'diplomacy', `Treaty lapsed: ${treaty.summary}.`);
    }
  }

  /* --- A toll lifted for a term goes back on --------------------------- */
  // After treaties lapse, so a lift agreed "while the accord holds" ends on the
  // turn the accord does. Before income, so the toll is charged that turn.
  for (const f of state.factions) {
    if (!f.tollLifts || f.tollLifts.length === 0) continue;
    const keep: NonNullable<typeof f.tollLifts> = [];
    for (const lift of f.tollLifts) {
      const timeUp = lift.untilTurn !== null && state.turn >= lift.untilTurn;
      const treatyGone =
        lift.whileTreaty !== null &&
        !treatyBetween(state.treaties, state.turn, f.id, lift.factionId, [lift.whileTreaty as TreatyType]);
      if (!timeUp && !treatyGone) {
        keep.push(lift);
        continue;
      }
      if (!f.tollTargets.includes(lift.factionId)) f.tollTargets = [...f.tollTargets, lift.factionId].sort();
      const why = treatyGone ? `the ${treatyWord(lift.whileTreaty!)} it was lifted for is over` : 'the term it was lifted for has run';
      const note = `${f.name} charges ${nameFor(state, lift.factionId)} for passage again: ${why}.`;
      notes.push(note);
      logEvent(state, 'diplomacy', note, f.id);
    }
    if (keep.length > 0) f.tollLifts = keep;
    else delete f.tollLifts;
  }

  /* --- Truces heal the war they ended, and run out ---------------------- */
  // Toward `TRUCE_FLOOR` and no further, so a truce lifts a shallow war out of
  // war and leaves a deep one still at war when it ends — and above the floor
  // it moves nothing at all. Disposition has no decay anywhere else; this is
  // the one place a peace is allowed to repair what the war did.
  for (const truce of state.truces ?? []) {
    if (truce.status !== 'active') continue;
    if (state.turn >= truce.untilTurn) {
      truce.status = 'ended';
      const [a, b] = truce.parties as [string, string];
      const still = warsFor(state, a).includes(b);
      const note = `The truce between ${nameFor(state, a)} and ${nameFor(state, b)} runs out${still ? ', and the war it held off is not over' : ''}.`;
      notes.push(note);
      logEvent(state, 'diplomacy', note);
      continue;
    }
    for (const [from, toward] of [truce.parties, [...truce.parties].reverse()] as [string, string][]) {
      const f = state.factions.find((x) => x.id === from);
      if (!f) continue;
      const now = f.disposition[toward] ?? 0;
      if (now >= TRUCE_FLOOR) continue;
      f.disposition[toward] = Math.min(TRUCE_FLOOR, now + TRUCE_RECOVERY);
    }
  }

  /* --- Ultimatums come due -------------------------------------------- */
  // Conceded or war. A power the bots run gives way by arithmetic when the
  // issuer's side outguns its own by `ULTIMATUM_YIELD_RATIO`; the player gives
  // way by declaring it before now. Nothing else answers a demand for them.
  for (const demand of state.demands ?? []) {
    if (demand.status !== 'open' || state.turn < demand.deadlineTurn) continue;
    const fromSide = demandSide(demand, 'from');
    const toSide = demandSide(demand, 'to');
    const yields =
      demand.toFactionId !== state.playerFactionId &&
      sideStrength(state, fromSide) >= ULTIMATUM_YIELD_RATIO * sideStrength(state, toSide);
    if (yields) {
      notes.push(...concedeDemand(state, demand, worldTakesAssets, legacy.cessionFromTarget ?? true));
      continue;
    }
    demand.status = 'war';
    // A pair bound to peace is not put at war by somebody else's deadline: a
    // backer that signed a ceasefire with the other side since declaring was
    // dragged across it (bughunt 2026-10-28).
    const peaceHolds = legacy.peaceHoldsAtDeadline ?? true;
    const bound = (a: string, b: string) =>
      peaceHolds &&
      (treatyBetween(state.treaties, state.turn, a, b, PEACE_TREATIES) || truceBetween(state.truces, state.turn, a, b));
    const atWar = new Set<string>();
    for (const a of fromSide) {
      for (const b of toSide) {
        if (a === b || bound(a, b)) continue;
        atWar.add(a).add(b);
        for (const [x, y] of [[a, b], [b, a]] as [string, string][]) {
          const f = state.factions.find((q) => q.id === x);
          if (f && (f.disposition[y] ?? 0) > WAR_DISPOSITION_THRESHOLD) f.disposition[y] = WAR_DISPOSITION_THRESHOLD;
        }
      }
    }
    const joined = peaceHolds
      ? [...fromSide.slice(1), ...toSide.slice(1)].filter((id) => atWar.has(id))
      : [...fromSide.slice(1), ...toSide.slice(1)];
    const note = `${nameFor(state, demand.toFactionId)} lets ${possessive(nameFor(state, demand.fromFactionId))} ultimatum run out. It is war${
      joined.length > 0 ? `, and ${joined.map((id) => nameFor(state, id)).join(' and ')} ${peaceHolds && joined.length === 1 ? 'is' : 'are'} in it` : ''
    }.`;
    notes.push(note);
    logEvent(state, 'diplomacy', note, demand.fromFactionId);
  }

  /* --- Interdiction: blockades and commerce raiding -------------------- */
  // These orders are sustained by a fleet on station, so they end the moment
  // that fleet does. Checked BEFORE income is not an option — income was
  // already paid above using the orders as they stood at the start of the
  // turn, which is the same "the world you acted on is the world you saw"
  // rule the staging model follows everywhere else.
  for (const order of [...state.pendingOrders]) {
    if (!INTERDICTION_TYPES.has(order.type)) continue;
    const target = state.systems.find((sys) => sys.id === order.targetId);
    const onStation = interdictionStations(state, order);

    if (onStation <= 0) {
      const idx = state.pendingOrders.findIndex((o) => o.id === order.id);
      if (idx !== -1) state.pendingOrders.splice(idx, 1);
      recordEnded(state, order, 'lost');
      const note = say`${nameFor(state, order.factionId)} no longer has {units_alt} ${order.type === 'blockade' ? 'at' : 'within reach of'} ${target?.name ?? order.targetId}; ${order.label} ends.`;
      notes.push(note);
      logEvent(state, 'order', note, order.factionId, orderAudience(order));
      continue;
    }
    if (order.progress <= 0 || !target) continue;

    // A raid run dark costs nothing while nobody can say whose it is — the
    // ledger block above keeps the tally — and its line names nobody.
    if (order.dark) {
      if (target.controllerFactionId && target.controllerFactionId !== order.factionId) {
        logEvent(state, 'order', `Raiders take shipping at ${target.name}, and nobody can say whose they are.`);
      }
      continue;
    }

    // Strangling someone's commerce is an act of war conducted without a
    // battle, so it has to cost what a battle would cost diplomatically.
    const victims = new Set<string>();
    if (target.controllerFactionId && target.controllerFactionId !== order.factionId) {
      victims.add(target.controllerFactionId);
    }
    // A raid takes nothing from a power it cannot land on — a trade-accord
    // partner, one it protects, one that commissioned it — so it costs nothing
    // with them and says nothing about raiding them (playtest 2026-10-15, B15).
    // The income side always read `raidLandsOn`; this did not. Journal version
    // 22 (`LegacyRules.raidsLandOnly`).
    if (order.type === 'commerce_raiding' && raidsLandOnly) {
      for (const v of [...victims]) if (!raidLandsOn(state.treaties, state.turn, order.factionId, v)) victims.delete(v);
    }
    if (order.type === 'blockade') {
      for (const route of tradeRoutes(state)) {
        if (!route.paths.some((p) => p.includes(target.id))) continue;
        for (const end of route.endpoints) {
          const holder = state.systems.find((x) => x.id === end)?.controllerFactionId;
          if (holder && holder !== order.factionId) victims.add(holder);
        }
      }
    }
    for (const victim of victims) {
      const f = state.factions.find((x) => x.id === victim);
      if (!f) continue;
      f.disposition[order.factionId] = Math.max(
        -100,
        (f.disposition[order.factionId] ?? 0) - INTERDICTION_DISPOSITION_COST,
      );
    }

    // Turning pirate is a reputational act, not merely a bilateral one —
    // unless piracy is what everyone already expects of you.
    const raider = state.factions.find((x) => x.id === order.factionId);
    if (order.type === 'commerce_raiding' && raider && raider.tradeEthic !== 'smuggler') {
      // A power that commissioned this raid does not hold it against the raider.
      const licensors = new Set(
        [...victims].flatMap((v) =>
          commissionsAgainst(state.treaties, state.turn, order.factionId, v).flatMap((t) => t.parties),
        ),
      );
      for (const witness of state.factions) {
        if (witness.id === order.factionId || victims.has(witness.id)) continue;
        if (licensors.has(witness.id)) continue;
        witness.disposition[order.factionId] = Math.max(
          -100,
          (witness.disposition[order.factionId] ?? 0) - PIRACY_REPUTATION_COST,
        );
      }
    }
    if (victims.size > 0) {
      logEvent(
        state,
        'order',
        `${nameFor(state, order.factionId)} continues to ${order.type === 'blockade' ? 'blockade' : 'raid shipping at'} ${target.name}.`,
        order.factionId,
      );
    }
  }

  /* --- Tolls breed resentment ------------------------------------------ */
  // Levied in `trade.ts` as arithmetic; resented here, because a toll the
  // payers never notice is a toll with no politics attached to it.
  //
  // Charged to the powers who actually PAID, which it was not before. The old
  // loop bled every faction with any route income at all toward every faction
  // collecting a toll — near enough while one extortionist was the only power
  // that could charge, and badly wrong the moment tolling became a policy any
  // power can adopt: five tollers would have had all twenty pairs bleeding
  // every turn, and disposition has no decay, so the galaxy would floor out and
  // never recover. A power resents whoever charged it, and nobody else.
  {
    const earnings = routeEarnings(state);
    for (const payer of state.factions) {
      if ((earnings.tollsPaid[payer.id] ?? 0) <= 0) continue;
      for (const collector of state.factions) {
        if (collector.id === payer.id) continue;
        if ((earnings.tolls[collector.id] ?? 0) <= 0) continue;
        // Did THIS collector charge THIS payer? `tollsPaid` says a toll was
        // paid and `tolls` says one was collected; only the policy says by
        // whom to whom.
        if (!tollsOn(state, collector.id, payer.id)) continue;
        payer.disposition[collector.id] = Math.max(
          -100,
          (payer.disposition[collector.id] ?? 0) - TOLL_RESENTMENT,
        );
      }
    }
  }

  /* --- Agents act ------------------------------------------------------ */
  // Resolved with the same seeded d20 as everything else, so a campaign's
  // covert war replays exactly.
  //
  // The MISSION decides risk and persistence; the EFFECT decides what happens.
  // Keeping them separate is what lets a quiet surveillance post and a
  // one-shot decapitation share the same machinery without behaving alike.
  const spentAgents: string[] = [];
  // Riders, as they stood before anybody acted, and whose primary came off this
  // turn — so a rider lands once its primary does, and is refunded when the
  // primary ends without it (see `RiderSchema`).
  const riding = new Map(
    state.agents.filter((a) => a.rider && !a.exposed).map((a) => [a.id, JSON.parse(JSON.stringify(a)) as Agent]),
  );
  const cameOff = new Set<string>();

  /**
   * What each operative did this turn, so that none of them can be silent.
   *
   * An agent used to report only when it destroyed something. `intel` had no
   * branch at all, and `income_penalty` / `stat_debuff` are read where they are
   * used rather than applied here, so three of five effects produced no output
   * whatsoever — measured live as four surveillance operatives running seven
   * turns and generating not one line. You could not tell a working agent from
   * a broken one, which is exactly how the `intel` effect stayed unreachable
   * for the life of the project without anyone noticing.
   *
   * Every branch below writes an entry, and anything that did not is reported
   * as having nothing to report. "Nothing to report" is the load-bearing case:
   * it is what makes an idle operative visibly idle instead of invisibly
   * broken.
   */
  const watchNotes = new Map<string, string>();
  // What each was sent to do, read before a one-attempt mission resets it to
  // awaiting orders: the report was headed "[null · Shalka]" (bughunt 2026-10-28).
  const missionBefore = new Map(state.agents.map((a) => [a.id, a.mission] as const));

  for (const agent of state.agents) {
    if (agent.exposed) {
      watchNotes.set(agent.id, 'is burned and out of contact.');
      continue;
    }
    const host = state.systems.find((sys) => sys.id === agent.systemId);
    // A recruit awaiting orders, or one still on the road, does nothing yet —
    // and says so, for the reason every branch below reports: an idle
    // operative should read as idle, not as broken.
    if (!atWork(agent, state.turn)) {
      watchNotes.set(
        agent.id,
        agent.mission === null
          ? `waits on ${host?.name ?? agent.systemId} for orders.`
          : `is on the way to ${host?.name ?? agent.systemId}, there by turn ${agent.inPlaceFrom}.`,
      );
      continue;
    }
    const target = host?.controllerFactionId
      ? state.factions.find((f) => f.id === host.controllerFactionId)
      : undefined;
    // A notable is a mark on a world nobody holds, too: an independent world's
    // notable can be courted or killed.
    const notableMark = agent.targetNotableId ? notableById(state, agent.targetNotableId) : undefined;
    if (host && !target && agent.targetNotableId) {
      const roll = operativeRoll(state, 'agent', agent.id);
      const profile = MISSION_PROFILE[agent.mission];
      if (profile.oneShot) spentAgents.push(agent.id);
      if (roll * 5 > agent.successChance) {
        watchNotes.set(agent.id, `attempted ${agent.mission} on ${host.name} and it came to nothing.`);
        if (roll >= 21 - exposureRiskOf(agent, agent.mission)) {
          // No power holds the world to take them; its people turn them out,
          // and a knife caught is a grievance the Rim remembers.
          agent.exposed = true;
          agent.caughtTurn = state.turn;
          if (agent.mission === 'assassination' && regardRecorded(state)) {
            host.regard = {
              ...host.regard,
              [agent.ownerFactionId]: Math.max(-100, regardFor(host, agent.ownerFactionId) - RIM_WATCHES_REGARD),
            };
          }
          watchNotes.set(agent.id, say`was found out on ${host.name} and turned off the {node}.`);
        }
        else if (agent.mission === 'kidnapping') Object.assign(agent, { mission: null, effect: null, method: undefined });
        continue;
      }
      agent.operations += 1;
      cameOff.add(agent.id);
      if (agent.effect.kind === 'kidnap') {
        watchNotes.set(agent.id, kidnap(state, agent, host));
        Object.assign(agent, { mission: null, effect: null, method: undefined });
        continue;
      }
      watchNotes.set(agent.id, workOnNotable(state, agent, host, notableMark, null));
      continue;
    }
    if (!host || !target || target.id === agent.ownerFactionId) {
      watchNotes.set(
        agent.id,
        host === undefined
          ? 'has lost its posting.'
          : target === undefined
            ? `sits on ${host.name}, which answers to nobody. Nothing to work against.`
            : `sits on ${host.name}, which is already ours. Nothing to report.`,
      );
      continue;
    }

    const profile = MISSION_PROFILE[agent.mission];
    const owner = state.factions.find((f) => f.id === agent.ownerFactionId);
    const roll = operativeRoll(state, 'agent', agent.id);
    const succeeded = roll * 5 <= agent.successChance;

    // A one-shot mission is spent whether or not it worked.
    if (profile.oneShot) spentAgents.push(agent.id);

    if (!succeeded) {
      // A botched operation risks the operative, and how much depends on the
      // mission: a watcher is rarely caught, an assassin usually is.
      //
      // Exposure is tested on the TOP of the die, not the bottom. It used to
      // read `roll <= profile.exposureRisk`, which looks right and fires almost
      // never: a roll succeeds when `roll * 5 <= successChance`, so rolls
      // `1..floor(successChance / 5)` are exactly the ones that never reach
      // this branch — and they are exactly the rolls the risk test was looking
      // for. `successChance` floors at 5, so a *surveillance* operative (risk 1)
      // could not be exposed at any stat pairing in the game, and only an
      // assassin below 44% was ever really at risk. Measured before the change:
      // 80 operatives, five owner/target pairings, 40 turns each — zero
      // exposures. Nobody noticed because a burned agent is a non-event; you
      // observe nothing rather than something visibly wrong.
      //
      // Reading the same risk off the high end keeps the intent ("a botched
      // operation risks the operative") and makes the documented ladder real:
      // 1 in 20 for a watcher through 9 in 20 for an assassin. Competence still
      // protects — an operative good enough to succeed on all but a natural 20
      // is only ever exposed on that 20 — which is the right shape, and bounded
      // at 5% rather than at nothing.
      watchNotes.set(agent.id, `attempted ${agent.mission} on ${host.name} and it came to nothing.`);
      // Known well, an operative is caught one in twenty more often; and a
      // counter-intelligence programme running on this world is a sweep,
      // which is what that category finally does.
      const hunted = knowing
        ? (intelOn(state, target.id, agent.ownerFactionId) >= INTEL_OPERATIVES ? 1 : 0) +
          (state.pendingOrders.some(
            (o) => o.type === 'counter_intelligence' && o.factionId === target.id && o.targetId === host.id,
          )
            ? 1
            : 0)
        : 0;
      if (roll >= 21 - exposureRiskOf(agent, agent.mission) - hunted) {
        agent.exposed = true;
        watchNotes.set(agent.id, `was taken on ${host.name}. That line is closed.`);
        // Taken, not merely burned — see `takeOperative`.
        takeOperative(state, agent, target, host, profile.oneShot ? 40 : 20);
      } else if (agent.mission === 'larceny' || agent.mission === 'kidnapping') {
        // One attempt: a thief or a kidnapper who comes away empty and unseen
        // is free again.
        Object.assign(agent, { mission: null, effect: null, method: undefined });
      }
      continue;
    }

    // The operation came off, so it goes on their record — counted here rather
    // than per posting, because a watcher who sits for ten turns has learned
    // ten turns' worth and a saboteur caught on its second attempt has not.
    agent.operations += 1;
    cameOff.add(agent.id);

    if (agent.effect.kind === 'kidnap') {
      watchNotes.set(agent.id, kidnap(state, agent, host));
      Object.assign(agent, { mission: null, effect: null, method: undefined });
      continue;
    }

    // Aimed at a notable: a turning, a seduction or the knife. See `seats.ts`.
    if (agent.targetNotableId) {
      watchNotes.set(agent.id, workOnNotable(state, agent, host, notableMark, target.id));
      // A decapitation is not deniable for long, a notable's no more than an
      // officer's: relations collapse even when the operative gets out.
      if (profile.oneShot && owner) {
        target.disposition[owner.id] = Math.max(-100, (target.disposition[owner.id] ?? 0) - 35);
        logEvent(state, 'diplomacy', `${target.name} lays the killing at ${possessive(owner.name)} door.`, target.id);
      }
      continue;
    }

    // An assassination aimed at a PERSON, resolved before the effect — the
    // effect still lands, because an operation that got close enough to try is
    // an operation that did some damage whether or not the knife found them.
    //
    // The officer must be standing at this operative's system. That is the
    // whole counterplay: an officer who has sailed is one the knife does not
    // find, so the location model defends their rather than a new stat.
    if (agent.mission === 'assassination' && agent.targetCommanderId !== null) {
      const mark = (state.commanders ?? []).find(
        (c) =>
          c.id === agent.targetCommanderId &&
          c.status === 'active' &&
          c.atSystemId === agent.systemId,
      );
      if (!mark) {
        watchNotes.set(agent.id, `reached ${host.name} and found the post empty.`);
      } else {
        // A roll of its OWN, which is forced rather than careless: the success
        // test above reads the bottom of the d20 and this reads the top, so one
        // roll cannot carry both.
        const knife = operativeRoll(state, 'assassinate', agent.id);
        if (knife >= ASSASSINATION_KILL_ROLL) {
          mark.status = 'lost';
          mark.atSystemId = null;
          const done = `${mark.name} is killed on ${host.name}.`;
          watchNotes.set(agent.id, `killed ${mark.name} on ${host.name}.`);
          logEvent(state, 'narrative', done, mark.factionId);
          logEvent(state, 'narrative', done, agent.ownerFactionId);
        } else {
          watchNotes.set(agent.id, `came close to ${mark.name} on ${host.name} and no closer.`);
        }
      }
    }

    if (agent.effect.kind === 'steal') {
      watchNotes.set(agent.id, steal(state, agent, agent.effect, host, target.id));
      // One attempt, then back awaiting orders on that world, win or lose.
      Object.assign(agent, { mission: null, effect: null, method: undefined });
      continue;
    }

    if (agent.effect.kind === 'discord') {
      // The host's regard for a third power, and never the owner's own standing
      // with anybody — the operative is working on somebody else's quarrel.
      const spent = agent.discordMoved ?? 0;
      const moved = Math.min(agent.effect.perTurn * profile.effectMultiplier, Math.max(0, MAX_DISCORD_TOTAL - spent));
      if (moved <= 0) {
        // Spent, and said so: an operative that has stopped earning is one to
        // recall, and "nothing to report" is the load-bearing case.
        watchNotes.set(agent.id, `has said all there is to say against ${nameFor(state, agent.effect.towardFactionId)} on ${host.name}.`);
      } else {
        agent.discordMoved = spent + moved;
        moveRegard(state, target.id, agent.effect.towardFactionId, -moved);
        watchNotes.set(
          agent.id,
          `turns ${target.name} a little further against ${nameFor(state, agent.effect.towardFactionId)} (${agent.discordMoved} of ${MAX_DISCORD_TOTAL} spent).`,
        );
        logEvent(
          state,
          'intel',
          `Your operative on ${host.name} sets ${target.name} against ${nameFor(state, agent.effect.towardFactionId)}, ${moved} at a time.`,
          agent.ownerFactionId,
          [agent.ownerFactionId],
        );
      }
      continue;
    }

    if (agent.effect.kind === 'incite') {
      // The world's regard for the power holding it. On that power's home
      // ground the operative was contested against its founding resolve and
      // more (`counterIntelAt`), so it succeeds less often. See `regard.ts`.
      if (!regardRecorded(state)) {
        watchNotes.set(agent.id, `finds nobody on ${host.name} keeping count of who rules them.`);
      } else {
        const before = regardFor(host, target.id);
        const after = Math.max(-100, before - agent.effect.perTurn * profile.effectMultiplier);
        host.regard = { ...host.regard, [target.id]: after };
        watchNotes.set(agent.id, `stirs ${host.name} against ${target.name} (its standing there ${before} -> ${after}).`);
        logEvent(
          state,
          'system',
          `Agitators on ${host.name} stir its people against ${target.name}.`,
          target.id,
          // The holder knows its world is being stirred; it does not know by
          // whom. `intel` is where the owner reads the attribution.
          [target.id, agent.ownerFactionId],
        );
      }
      continue;
    }

    if (agent.effect.kind === 'crew_defection') {
      // Hulls change sides rather than being destroyed. The operative asks for
      // `perTurn`; what it gets is the stat contest — guile against resolve —
      // so a model cannot request a squadron and be handed one. A power with
      // resolve beyond the suborner's guile yields nothing, ever.
      const limit = subornLimit(state, agent.ownerFactionId, target.id);
      const wanted = Math.min(agent.effect.perTurn * profile.effectMultiplier, limit);
      const available = hullsAt(host, target.id);
      const turned = Math.min(wanted, available);

      if (turned > 0) {
        // Which hulls change sides is the loss order: a bought crew is the
        // cheapest one that can be bought, not the flagship.
        const crews = takeShipsAt(host, target.id, turned);
        addStackAt(host, agent.ownerFactionId, crews);

        // Bought, not conquered: crews that change sides still have to be
        // paid for, at the same price the yards charge for the same tonnage.
        // Otherwise a defection network is a free shipyard pointed at your
        // rival — and priced per ton, so turning three escorts is not the same
        // bill as turning three battleships.
        const price = stackCost(crews);
        const buyer = state.factions.find((f) => f.id === agent.ownerFactionId);
        if (buyer) buyer.credits = Math.max(0, buyer.credits - price);

        watchNotes.set(
          agent.id,
          say`turned ${describeStack(crews)} of ${possessive(target.name)} at ${host.name}, bought at ${price} {money_units}.`,
        );
        logEvent(
          state,
          'system',
          say`${turned} ${target.name} {unit}${turned === 1 ? '' : 's'} at ${host.name} change${turned === 1 ? 's' : ''} sides to ${owner?.name ?? agent.ownerFactionId}.`,
          target.id,
        );
        // Losing crews to a rival is a humiliation, not merely a loss.
        target.disposition[agent.ownerFactionId] = Math.max(
          -100,
          (target.disposition[agent.ownerFactionId] ?? 0) - 6 * turned,
        );
      } else if (limit <= 0) {
        watchNotes.set(
          agent.id,
          say`finds no takers among ${possessive(target.name)} {crews} on ${host.name}; they will not be bought.`,
        );
        logEvent(
          state,
          'system',
          say`${owner?.name ?? agent.ownerFactionId}'s approaches to ${possessive(target.name)} {crews} on ${host.name} find no takers.`,
          agent.ownerFactionId,
        );
      } else {
        watchNotes.set(agent.id, say`found no ${target.name} {crews} left at ${host.name} to approach.`);
      }
      continue;
    }

    // **A subversion can come away with a person.** The operative's counterpart
    // to a storming: the same act from the other side of the wall, lifting
    // somebody out of a ruling house without an army. Read off the operative's
    // own roll rather than a new one, so a campaign replays exactly — and only
    // on a success, because a mission that failed placed nothing, which is the
    // rule `routeCovertAction` and `boundPayloadsToOutcome` both draw.
    //
    // Scoped to `subversion` alone. It is the mission whose whole business is
    // turning people, where `theft` takes money and `sabotage` breaks things —
    // and a hostage from every mission kind would make the rarest asset in the
    // catalogue the commonest thing on the board.
    if (hostages && succeeded && agent.mission === 'subversion' && hostageTaken(roll)) {
      takeHostage(state, agent.ownerFactionId, target.id, host, 'lifted out by an operative');
      watchNotes.set(
        agent.id,
        `has somebody of consequence out of ${possessive(target.name)} house on ${host.name}, and holds them.`,
      );
    }

    if (agent.effect.kind === 'sedition') {
      // Bounded by the same ceiling a leader's own refusals are, so a spy
      // network cannot do to a rival what the rival could not do to itself.
      const before = target.dissent;
      target.dissent = Math.min(100, before + agent.effect.perTurn * profile.effectMultiplier);
      const gained = target.dissent - before;
      watchNotes.set(
        agent.id,
        gained > 0
          ? `is turning ${possessive(target.name)} own people against it (+${gained} dissent, now ${target.dissent}).`
          : `finds ${possessive(target.name)} institutions already past listening to anyone.`,
      );
      if (gained > 0) {
        logEvent(
          state,
          'system',
          `Sedition in ${target.name}: its own institutions are ${target.dissent}/100 out of patience.`,
          target.id,
          // The victim knows its own house is restive; it does not know who is
          // doing it. `intel` is where the owner reads the attribution.
          [target.id, agent.ownerFactionId],
        );
      }
      continue;
    }

    if (agent.effect.kind === 'hull_damage') {
      const damage = agent.effect.perTurn * profile.effectMultiplier;
      // Sabotage destroys hulls where the operative is, not somewhere abstract.
      const before = hullsAt(host, target.id);
      const left = Math.max(0, before - damage);
      setShipsAt(host, target.id, left);
      const lost = before - left;
      watchNotes.set(
        agent.id,
        lost > 0
          ? say`destroyed ${lost} of ${possessive(target.name)} {unit}${lost === 1 ? '' : 's'} at ${host.name}.`
          : `found nothing of ${possessive(target.name)} left at ${host.name} to strike.`,
      );
      if (lost > 0) {
        logEvent(
          state,
          'system',
          profile.oneShot
            ? `${owner?.name ?? agent.ownerFactionId} decapitates the command on ${host.name}: ${target.name} loses ${count(lost, forceWord('unit'), forceWord('unit', 2))}.`
            : `Sabotage on ${host.name}: ${target.name} loses ${count(lost, forceWord('unit'), forceWord('unit', 2))}.`,
          target.id,
        );
      }
    }

    if (agent.effect.kind === 'fixture_damage') {
      // The host's best working fixture — the one whose loss costs most —
      // ties broken on id so replay strikes the same building.
      const hits = agent.effect.perTurn * profile.effectMultiplier;
      const standing = statFixturesAt(state, host.id)
        .filter((a) => a.heldBy === target.id && (a.damage ?? 0) < fixtureIntegrity(a))
        .sort(
          (a, b) =>
            fixtureIntegrity(b) - (b.damage ?? 0) - (fixtureIntegrity(a) - (a.damage ?? 0)) ||
            a.id.localeCompare(b.id),
        );
      const struck = standing[0];
      if (!struck) {
        watchNotes.set(agent.id, `found nothing of ${possessive(target.name)} standing on ${host.name} worth wrecking.`);
      } else {
        const whole = fixtureIntegrity(struck);
        struck.damage = Math.min(whole, (struck.damage ?? 0) + hits);
        const label = assetKindWord(struck.kind);
        watchNotes.set(
          agent.id,
          `wrecked part of ${possessive(target.name)} ${label} on ${host.name} (now ${whole - struck.damage} of ${whole}).`,
        );
        // Public, as a burning foundry is: the building stands on a surface
        // everybody can see, and its damage is drawn on the System panel.
        logEvent(
          state,
          'system',
          `Sabotage on ${host.name}: ${possessive(target.name)} ${label} is damaged (${whole - struck.damage} of ${whole} working).`,
          target.id,
        );
      }
    }

    // A successful decapitation is not deniable for long. Relations collapse
    // even when the operative gets out.
    if (profile.oneShot && owner) {
      target.disposition[owner.id] = Math.max(-100, (target.disposition[owner.id] ?? 0) - 35);
      logEvent(
        state,
        'diplomacy',
        `${target.name} lays the killing at ${possessive(owner.name)} door.`,
        target.id,
      );
    }
    // income_penalty and stat_debuff are applied where they are read
    // (ledgerFor and effectiveStats), so they cannot double-apply here. They
    // still report, because "applied elsewhere" was being heard as "produces
    // nothing" — a theft draining 15 a turn was exactly as silent as a
    // surveillance post that did nothing at all.
    if (agent.effect.kind === 'income_penalty') {
      watchNotes.set(
        agent.id,
        `is skimming ${agent.effect.perTurn} a turn out of ${possessive(target.name)} accounts at ${host.name}.`,
      );
    } else if (agent.effect.kind === 'stat_debuff') {
      watchNotes.set(
        agent.id,
        `is costing ${target.name} ${agent.effect.magnitude} ${agent.effect.stat} for as long as it is in place.`,
      );
    } else if (agent.effect.kind === 'intel') {
      // What the watcher can actually see: work at this world that is not its
      // own master's. This is the output the effect never had — the reason a
      // player could run four watchers for seven turns and read nothing.
      const seen = state.pendingOrders.filter(
        (o) =>
          o.factionId !== agent.ownerFactionId &&
          (o.originId === agent.systemId || o.targetId === agent.systemId),
      );
      watchNotes.set(
        agent.id,
        seen.length === 0
          ? `reports nothing moving at ${host.name}.`
          : `reports from ${host.name}: ${seen
              .map((o) => {
                const who = state.factions.find((f) => f.id === o.factionId)?.name ?? o.factionId;
                return `${who} — ${o.label || o.type} (${o.progress}/${o.durationTurns})`;
              })
              .join('; ')}.`,
      );
      // **A watcher digs.** On its own roll, one secret its host is keeping —
      // typed from state, never invented — filed as proof the owner can
      // publish or spend on a hook. Never one the owner already holds proof
      // of. See `SecretSchema`.
      const digAt =
        SECRET_DISCOVERY_ROLL - (intelOn(state, agent.ownerFactionId, target.id) >= INTEL_DIG ? INTEL_DIG_BONUS : 0);
      if (diggingSecrets && operativeRoll(state, 'secret', agent.id) >= digAt) {
        // Nor one it already holds a hook on: proof of the same thing twice
        // would be published while the hook still rested on it.
        const filed = new Set([
          ...state.assets
            .filter((a) => a.heldBy === agent.ownerFactionId && a.secret)
            .map((a) => `${a.secret!.kind}:${a.secret!.ref}`),
          ...(state.obligations ?? [])
            .filter((o) => o.holderFactionId === agent.ownerFactionId && o.status === 'open' && o.secret)
            .map((o) => `${o.secret!.kind}:${o.secret!.ref}`),
        ]);
        const found = secretsAbout(state, target.id, hideSeenSecrets).find(
          (x) => !filed.has(`${x.kind}:${x.ref}`) && !(x.kind === 'covert_operation' && x.ref === agent.id),
        );
        if (found) {
          const said = describeSecret(state, found);
          state.assets.push(
            AssetSchema.parse({
              id: mintId(state, 'ast'),
              kind: DOSSIER_KIND,
              text: `Proof that ${said}`.slice(0, 240),
              heldBy: agent.ownerFactionId,
              quantity: 1,
              unit: 'file',
              divisible: false,
              // Worth most to the power it would hurt, which is what makes it
              // something to sell back as well as something to use.
              valuePerUnit: { [target.id]: 150, [agent.ownerFactionId]: 60 },
              atSystemId: null,
              acquiredTurn: state.turn,
              secret: found,
            }),
          );
          watchNotes.set(agent.id, `${watchNotes.get(agent.id)} And it has found something: ${said}. The proof is filed.`);
        }
      }
    }
  }

  // One line per operative, and ONLY for the player's own.
  //
  // A watch report is private intelligence, and the event log is shipped to the
  // browser whole — so logging every faction's reports would hand the player a
  // transcript of what four rival spy networks can see, which is the exact
  // opposite of the fog the same tick is enforcing. NPC operatives still work;
  // their product reaches their own prompt block through `ordersVisibleTo` and
  // has no business in the player's record.
  //
  for (const [id, before] of riding) {
    const live = state.agents.find((a) => a.id === id);
    const note = settleRider(state, before, live, cameOff.has(id));
    if (note) {
      if (live) delete live.rider;
      watchNotes.set(id, `${watchNotes.get(id) ?? ''} ${note}`.trim());
    }
  }

  // Written before `spentAgents` is filtered, so a one-shot mission still
  // reports the strike it was spent on.
  for (const agent of state.agents) {
    if (agent.ownerFactionId !== state.playerFactionId) continue;
    const note = watchNotes.get(agent.id) ?? 'has nothing to report.';
    const where = state.systems.find((sys) => sys.id === agent.systemId)?.name ?? agent.systemId;
    const sentOn = agent.mission ?? missionBefore.get(agent.id) ?? 'awaiting orders';
    // A one-attempt mission's outcome is news, and it reached the log alone: a
    // governor kidnapped, a thing stolen, said nowhere the turn it happened.
    if (watchNotes.has(agent.id) && agent.mission === null && missionBefore.get(agent.id)) {
      notes.push(`${agent.name || 'Your operative'} (${sentOn}, ${where}) ${note}`);
    }
    logEvent(
      state,
      'intel',
      `[${sentOn} · ${where}] Your operative ${note}`,
      agent.ownerFactionId,
      // SCOPED, and it was not. The fourth argument is attribution; `visibleTo`
      // is the fifth and defaults to null, which is public — so every operative
      // report the player's network filed was shipped in the log to every NPC
      // prompt through `serializeRecentLog`. Measured live: Meridian's prompt
      // received "[theft · Sekkar Gate] Your operative is skimming 8 a turn out
      // of Meridian Trade Authority's accounts" and burned the operative that
      // same tick.
      //
      // The guard that existed — `if (agent.ownerFactionId !== playerFactionId)
      // continue` — is a guard on WHO WRITES, which is exactly what CLAUDE.md's
      // sentence describes and is not the same thing as who reads. And the test
      // hand-built an entry with `visibleTo` already set and checked the
      // reader, so nothing anywhere asserted the producer set it: a test that
      // pins the mechanism while nothing pins that the mechanism is reached.
      [agent.ownerFactionId],
    );
  }

  // Spent operatives leave the board; they were never a standing asset.
  if (spentAgents.length > 0) {
    state.agents = state.agents.filter((a) => !spentAgents.includes(a.id));
  }

  /* --- Orders ---------------------------------------------------------- */
  const survivors: PendingOrder[] = [];
  const completed: PendingOrder[] = [];

  for (const order of state.pendingOrders) {
    const next = { ...order, progress: order.progress + 1 };
    // The yards' queue ends when its last hull is laid down, not on a count of
    // turns: `deliverYardQueues` below decides.
    if (next.progress >= next.durationTurns && !next.queued) completed.push(next);
    else survivors.push(next);
  }
  state.pendingOrders = survivors;
  for (const order of completed) recordEnded(state, order, 'completed');

  // Computed HERE, not partway up this function, which is where it used to sit.
  // A tick pays income, resolves orders, fights battles, moves territory, fires
  // agents and collects tolls — all of it after the old snapshot was taken — so
  // the briefing reported a ledger describing a world that no longer existed by
  // the time the player read it. Seen live as two consecutive turns reporting
  // byte-identical `{gross, upkeep, net}` across a tick that changed treaties.
  //
  // Safe to move because this value only ever fed the report and the turn log:
  // income is paid from a per-faction `ledgerFor` inside the payment loop above,
  // never from this one.
  const playerLedger = ledgerFor(state, state.playerFactionId);

  const report: TurnReport = {
    completed: [],
    advanced: [],
    ledger: playerLedger,
    arrivals: [],
    battles: [],
    events: [],
  };

  const nameOf = (id: string): string => state.systems.find((s) => s.id === id)?.name ?? id;

  // Systems that saw a landing or a battle this turn. Their garrisons sat out
  // the regrowth below regardless of who ended up holding them.
  const contested = new Set<string>();

  // Everything landing on the same world this turn fights ONE battle, so two
  // powers hitting the same system are co-belligerents rather than a queue of
  // separate duels against each other's leftovers.
  const landings = new Map<string, PendingOrder[]>();
  for (const order of completed) {
    if (!isMovementType(order.type)) continue;
    contested.add(order.targetId);
    const list = landings.get(order.targetId) ?? [];
    list.push(order);
    landings.set(order.targetId, list);
  }

  // A defence pact's hulls answer once a turn, however many of its member's
  // worlds are attacked in it.
  const pactsAnswered = new Set<string>();
  for (const [systemId, orders] of landings) {
    let fought: ReturnType<typeof resolveBattle>;
    try {
      fought = resolveBattle(
        state, systemId, orders, hostages, { ...battleRules, assetsGoWithWorld: worldTakesAssets }, pactsAnswered,
      );
    } catch (err) {
      // The screen shows how each of the player's battles ended before the
      // next one's parley, so a stop carries the ones already settled.
      if (err instanceof BattleNeedsOrders) err.view.settled = report.battles.filter((b) => b.commanded);
      throw err;
    }
    const { note: outcome, report: battle } = fought;
    notes.push(outcome);
    report.arrivals.push(outcome);
    if (battle) report.battles.push(battle);
    for (const order of orders) {
      report.completed.push({
        label: order.label,
        factionId: order.factionId,
        where: nameOf(systemId),
        outcome,
      });
    }
  }

  // Works that answer a world's want, for its regard below.
  const landedWorks: { systemId: string; factionId: string; kind: 'develop_system' | 'fortify' }[] = [];
  const envoys: PendingOrder[] = [];
  const keepsRegard = worldsHaveViews && regardRecorded(state);
  for (const order of completed) {
    if (isMovementType(order.type)) {
      // handled above, per system
    } else if (order.onComplete?.kind === 'court') {
      // An envoy arrives, and is heard once the turn's drift is done — below,
      // with the rest of what moves a world's regard — so what it is worth is
      // what the world thinks at the end of the turn.
      envoys.push(order);
    } else {
      // A completed programme is where multi-turn work finally touches the
      // world. Without a payload the order really does just finish — correct for
      // a courier run or a decree, whose effects landed elsewhere.
      const target = order.onComplete ? getSystem(state, order.targetId) : undefined;
      let note = `${doneAt(order.label, nameOf(order.targetId))}.`;
      if (order.onComplete && target) {
        const outcome = applyOrderEffect(
          target,
          order.factionId,
          order.onComplete,
          order.label,
          statFixturesAt(state, target.id),
        );
        note = outcome.note;
        if (
          outcome.delivered &&
          (order.onComplete.kind === 'develop_system' || order.onComplete.kind === 'fortify')
        ) {
          landedWorks.push({ systemId: target.id, factionId: order.factionId, kind: order.onComplete.kind });
        }
        if (outcome.fixture) {
          // The slot is re-checked here, not only at issue: a world taken
          // mid-build may already carry its new holder's fixtures — two, or
          // one of the same kind. The money is sunk either way — a programme that
          // finishes on ground somebody else has built on is a programme that
          // built nothing, which is the risk of building where you might lose.
          const occupant = twoFixtures ? undefined : statFixturesAt(state, target.id)[0];
          const full = twoFixtures
            ? fixtureSlotRefusal(state, target, outcome.fixture.kind, { underway: false })
            : null;
          if (occupant) {
            note = say`${doneAt(order.label, target.name)}, but a ${assetKindWord(occupant.kind)} already stands there and a {node} carries one.`;
          } else if (full) {
            note = `${doneAt(order.label, target.name)}, but raised nothing: ${full}`;
          } else {
            // Through the schema, not a spread: replay compares
            // `JSON.stringify`, which preserves key order, and a record built
            // by spreading puts `id` last where one that has round-tripped a
            // save puts it first — the same bytes in a different order, and
            // `verifyReplay` fails with nothing to read off the failure.
            (state.assets ??= []).push(
              AssetSchema.parse({
                ...outcome.fixture,
                id: mintId(state, 'ast'),
                acquiredTurn: state.turn,
              }),
            );
          }
        }
      }
      logEvent(state, 'order', note, order.factionId, orderAudience(order));
      notes.push(note);
      report.completed.push({
        label: order.label,
        factionId: order.factionId,
        where: nameOf(order.targetId),
        outcome: note,
        covert: !isPublicOrderType(order.type),
      });
    }
  }

  /* --- Blackmail lapses with the secret it rests on --------------------- */
  // After the agents and the orders, which are what burn an operative and
  // finish a programme, so a hook does not outlive the turn its secret ended.
  for (const owed of state.obligations ?? []) {
    if (owed.status !== 'open' || !owed.secret || secretLive(state, owed.secret)) continue;
    owed.status = 'lapsed';
    const note = `${possessive(nameFor(state, owed.holderFactionId))} hold over ${nameFor(state, owed.debtorFactionId)} lapses: what it knew is no longer worth knowing.`;
    notes.push(note);
    logEvent(state, 'diplomacy', note, owed.holderFactionId, [owed.holderFactionId, owed.debtorFactionId]);
  }

  /* --- What each world thinks of each power, and what it does about it -- */
  // After the battles and the works, so a world taken this turn reads its
  // grievance at once and a programme that landed counts. See `regard.ts`.
  const restless = new Set<string>();
  if (keepsRegard) {
    const worlds: NonNullable<TurnReport['worlds']> = { joined: [], rose: [], restless: [] };
    report.worlds = worlds;
    accrueRegard(state, {
      battles: report.battles,
      landed: landedWorks,
      kin: hasCourt && courtRecorded(state) ? inLawsByWorld(state) : undefined,
    });
    // Envoys are heard after the drift. Their worth reads the sender's
    // influence off the whole board, which is why they land here rather than
    // in `applyOrderEffect`.
    for (const order of envoys) {
      const target = getSystem(state, order.targetId);
      if (!target) continue;
      let note = `${doneAt(order.label, target.name)}, and nobody there was listening.`;
      if (!envoyRefusal(state, target, order.factionId)) {
        const before = regardFor(target, order.factionId);
        const after = Math.min(100, before + envoyRegard(state, order.factionId, order.onComplete!.magnitude));
        target.regard = { ...target.regard, [order.factionId]: after };
        note = `${possessive(nameFor(state, order.factionId))} envoy is heard at ${target.name}: its standing there ${before} -> ${after}.`;
      }
      logEvent(state, 'order', note, order.factionId, [order.factionId]);
      notes.push(note);
      report.completed.push({ label: order.label, factionId: order.factionId, where: target.name, outcome: note, covert: true });
    }
    const factor = new Map(state.factions.map((f) => [f.id, holdingFactor(state, f.id)]));
    // A world neither content nor held down rises: its garrison deserts by the
    // shortfall, and with no garrison left it answers to nobody.
    for (const system of state.systems) {
      const hold = holdAt(state, system, factor.get(system.controllerFactionId ?? ''));
      if (!hold || hold.shortfall <= 0) continue;
      restless.add(system.id);
      const deserted = Math.min(system.garrison, Math.max(1, Math.ceil(hold.shortfall)));
      system.garrison -= deserted;
      worlds.restless.push({
        systemId: system.id, factionId: hold.holder, garrison: system.garrison,
        need: Math.round(hold.need * 10) / 10, have: Math.round(hold.have * 10) / 10,
      });
      if (system.garrison > 0) {
        const note = say`${system.name} is restless under ${nameFor(state, hold.holder)}: ${deserted} of its garrison desert, ${system.garrison} left. It wants ${hold.need.toFixed(1)} {line_unit}-equivalents over it and has ${hold.have.toFixed(1)}, or a better opinion of its holder (${hold.regard}).`;
        notes.push(note);
        logEvent(state, 'system', note, hold.holder, [hold.holder]);
      } else {
        const note = secede(state, system, `${system.name} rises against ${nameFor(state, hold.holder)}: its last troops desert`);
        notes.push(note);
        worlds.rose.push({ systemId: system.id, factionId: hold.holder });
      }
    }
    // An independent world that thinks well enough of one power joins it.
    const ids = state.factions.map((f) => f.id);
    for (const system of state.systems) {
      const joiner = joinsWhom(system, ids);
      if (!joiner) continue;
      system.controllerFactionId = joiner;
      worlds.joined.push({ systemId: system.id, factionId: joiner });
      const seats = onWorldChangesHands(state, system, null, 'joining', () => mintId(state, 'ast'));
      if (worldTakesAssets) notes.push(...assetsGoWithWorld(state, system, joiner));
      const note = `${system.name} joins ${nameFor(state, joiner)} of its own accord, garrison and all.${seats ? ` ${seats}` : ''}`;
      notes.push(note);
      logEvent(state, 'system', note, joiner);
    }
  }

  if (agentLists) settleAgentLists(state, notes);
  else if (spiesComeHome) notes.push(...operativesComeHome(state));
  if (officerLists) settleOfficerLists(state, notes);

  /* --- The court: what the seated do, and how the estates take it ------ */
  // After the worlds have moved, so a world that joined this turn already has
  // its notable seated for its new holder. See `seats.ts`.
  if (hasCourt && courtRecorded(state)) {
    notes.push(...reconcileMarriages(state));
    settleCourt(state);
    const acted = notablesAct(state);
    for (const line of acted.lines) {
      notes.push(line.text);
      logEvent(state, 'system', line.text, line.factionId, line.visibleTo);
    }
    // A bitter estate lets go a world that is not content: the rising that
    // already exists, for one more reason.
    for (const { world, notable } of acted.letGo) {
      const holder = world.controllerFactionId;
      if (holder === null) continue;
      const estate = estateById(state, notable.estateId)?.estate.name ?? 'its estate';
      const note = secede(state, world, `${notable.name} of ${estate} will not hold ${world.name} for ${nameFor(state, holder)}`);
      notes.push(note);
      report.worlds?.rose.push({ systemId: world.id, factionId: holder });
    }
    for (const line of driftFavour(state)) {
      notes.push(line.text);
      logEvent(state, 'system', line.text, line.factionId, line.visibleTo);
    }
  }

  if (!keepsRegard) {
    for (const order of envoys) {
      const note = `${doneAt(order.label, nameOf(order.targetId))}, and nobody there was listening.`;
      logEvent(state, 'order', note, order.factionId, [order.factionId]);
      notes.push(note);
      report.completed.push({ label: order.label, factionId: order.factionId, where: nameOf(order.targetId), outcome: note, covert: true });
    }
  }

  /* --- The yards lay down what is queued ------------------------------- */
  // After the battles and the risings, so a world lost this turn takes its
  // queue with it. A new turn's yards start empty, and the queue has them first.
  notes.push(...deliverYardQueues(state, report));

  /* --- Garrisons regrow, last, and only where it is quiet -------------- */
  // Levies are raised between fights, not during one. A world regrows only if
  // nothing hostile is sitting in its orbit and nothing landed on it this turn
  // — otherwise a besieged garrison would rebuild faster than it was being
  // ground down, and a world stormed this turn would have grown first. Nor
  // does a restless one: its people are deserting, not enlisting.
  for (const system of state.systems) {
    const holder = system.controllerFactionId;
    if (holder === null) continue;
    if (contested.has(system.id) || restless.has(system.id)) continue;
    const besieged = presentAt(system).some(([id, n]) => id !== holder && n > 0);
    if (besieged) continue;
    if (system.garrison < system.garrisonMax) {
      system.garrison = Math.min(system.garrisonMax, system.garrison + GARRISON_REGROWTH);
    }
  }

  /* --- Bounties pay for hulls destroyed -------------------------------- */
  // Every ton of a bountied power's shipping lost in a battle pays a hull's own
  // price out of the pool, split among the powers on the other side by the
  // tonnage each brought. Read off the battle reports, which carry every
  // contingent's stack before and after each round.
  for (const battle of report.battles) {
    const side = new Map<string, 'attack' | 'defend'>();
    const lost = new Map<string, number>();
    const brought = new Map<string, number>();
    for (const round of battle.rounds) {
      for (const [which, list] of [
        ['attack', round.attackers],
        ['defend', round.defenders],
      ] as const) {
        for (const c of list) {
          side.set(c.factionId, which);
          const before = tonsIn(c.stackBefore);
          lost.set(c.factionId, (lost.get(c.factionId) ?? 0) + Math.max(0, before - tonsIn(c.stackAfter)));
          brought.set(c.factionId, Math.max(brought.get(c.factionId) ?? 0, before));
        }
      }
    }
    for (const [target, tons] of [...lost.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      if (tons <= 0 || openBountiesOn(state.bounties, target).length === 0) continue;
      const opponents = [...side.entries()]
        .filter(([id, which]) => which !== side.get(target) && (brought.get(id) ?? 0) > 0)
        .map(([id]) => id)
        .sort();
      const total = opponents.reduce((n, id) => n + brought.get(id)!, 0);
      for (const claimant of opponents) {
        const share = Math.floor((tons * BOUNTY_PER_TON * brought.get(claimant)!) / total);
        const paid = claimBounty(state, target, claimant, share);
        if (paid <= 0) continue;
        const note = say`${nameFor(state, claimant)} collects ${paid} of the bounty on ${nameFor(state, target)} for {units} destroyed at ${battle.systemName}.`;
        notes.push(note);
        logEvent(state, 'diplomacy', note, claimant);
      }
    }
  }

  /* --- The Rim moves on its own ---------------------------------------- */
  // Last, so an event reads the board the turn actually left — a garrison
  // after it regrew, a fleet after it landed — and so nothing later in the tick
  // can undo what it did before the player has seen it. See `pulse.ts` for
  // what may happen and how it is chosen; this is only where it is done.
  if (randomEvents) {
    // Who fought whom, for the one event that needs a war to have gone quiet.
    // Every attacker against every defender and against the world's holder,
    // since a landing on a held world is a clash with its holder whether or
    // not the holder had a ship in orbit.
    for (const battle of report.battles) {
      const attackers = new Set(battle.rounds.flatMap((r) => r.attackers.map((c) => c.factionId)));
      const defenders = new Set(battle.rounds.flatMap((r) => r.defenders.map((c) => c.factionId)));
      if (battle.holderBefore) defenders.add(battle.holderBefore);
      for (const a of attackers) {
        for (const d of defenders) {
          if (a !== d) (state.lastClash ??= {})[clashKey(a, d)] = state.turn;
        }
      }
    }
    const plan = drawRimEvent(state, rimSandbox);
    if (plan) report.events.push(applyRimEvent(state, plan));
  }

  for (const order of state.pendingOrders) {
    report.advanced.push({
      id: order.id,
      label: order.label,
      factionId: order.factionId,
      progress: order.progress,
      duration: order.durationTurns,
      remaining: order.durationTurns - order.progress,
      where: nameOf(order.targetId),
      isMovement: isMovementType(order.type),
    });
  }

  // Read again now that arrivals have landed. Taken above, it was after the
  // arriving orders left `pendingOrders` and before their hulls landed, so the
  // ledger missed every ship that arrived this tick: the briefing read 120 to
  // upkeep against a navy of 238 tons (playtest 2026-10-18).
  if (legacy.ledgerAfterArrivals ?? true) report.ledger = ledgerFor(state, state.playerFactionId);
  logEvent(
    state,
    'system',
    say`Turn ${state.turn}: ${report.ledger.gross} {money_units} from ${report.ledger.systems} {nodes_alt}, ${report.ledger.upkeep} to upkeep.`,
    state.playerFactionId,
  );


  /* --- What each power learned this turn, and remembers ---------------- */
  // Last, so a sighting is of the board the turn actually left, and a level
  // counts the battles fought and the people taken in it. See `intel.ts`.
  if (knowing) {
    const battles: [string, string][] = [];
    for (const battle of report.battles) {
      const attackers = new Set(battle.rounds.flatMap((r) => r.attackers.map((c) => c.factionId)));
      const defenders = new Set(battle.rounds.flatMap((r) => r.defenders.map((c) => c.factionId)));
      if (battle.holderBefore) defenders.add(battle.holderBefore);
      for (const a of attackers) for (const d of defenders) if (a !== d) battles.push([a, d]);
    }
    const taken: [string, string][] = [];
    for (const agent of state.agents ?? []) {
      if (!agent.exposed || !atLargeAtStart.has(agent.id)) continue;
      const captor = state.assets.find((a) => a.agentId === agent.id)?.heldBy;
      if (captor && captor !== agent.ownerFactionId) taken.push([captor, agent.ownerFactionId]);
    }
    accrueIntel(state, { battles, taken });
    recordSightings(state);
  }

  // Last, so every way the turn emptied a seat — a battle, a cession, a
  // rising, a knife — is in what it reads.
  if (officeBefore) chargeVacatedSeats(state, officeBefore, notes);
  // Groundwork goes stale; then every operative back into schema key order.
  for (const a of state.agents ?? []) {
    if (!a.groundwork) continue;
    a.groundwork = a.groundwork.filter((g) => g.staleTurn > state.turn);
    if (a.groundwork.length === 0) delete a.groundwork;
  }
  canonicalAgents(state);
  return { state, rejections: [], notes, report };
}

/**
 * Carry out one random event (item 124), and write down what it did.
 *
 * Every effect is a mechanic the game already has, applied without the order
 * or the op that would normally carry it — a storm is a blockade, a mutiny is
 * the insolvency path, volunteers are `raise_garrison` — so no event is a rule
 * of its own that nothing else agrees with. The plain line written here is
 * complete on its own; a model may later dress it for the player, and nothing
 * reads what the model wrote.
 */
/**
 * The same, on a copy of the world. The tick calls `applyRimEvent` in place;
 * this is the seam a test or a tool uses to make one particular event happen.
 */
export function resolveRimEvent(
  input: WorldState,
  plan: RimEventPlan,
): { state: WorldState; event: RimEvent } {
  const state = cloneState(input);
  const event = applyRimEvent(state, plan);
  return { state, event };
}

function applyRimEvent(state: WorldState, plan: RimEventPlan): RimEvent {
  const turn = state.turn;
  const world = (id: string) => state.systems.find((s) => s.id === id)!;
  const who = (id: string) => nameFor(state, id);
  // "Arkane Free Worlds' ships", not "Worlds's" — a plural name takes the
  // apostrophe alone.
  const whose = (id: string) => {
    const name = who(id);
    return name.endsWith('s') ? `${name}'` : `${name}'s`;
  };
  let text: string;
  let factionIds: string[] = [];
  let systemId: string | null = null;
  let assetKind: string | null = null;
  let untilTurn: number | null = null;
  // Most of these are a power's own affairs; the three that are weather, a
  // quarrel in open space and a market are everybody's.
  let publicEvent = false;

  switch (plan.kind) {
    case 'ion_storm': {
      const s = world(plan.systemId);
      systemId = s.id;
      // In force through the next `turns` incomes: the pulse runs at the end
      // of the tick, so the first income it can close is the next one.
      untilTurn = turn + plan.turns;
      publicEvent = true;
      text = say`An ${rimEventWord('ion_storm')} settles over ${s.name}: every {route} through it is closed for ${plan.turns} turn${plan.turns === 1 ? '' : 's'}, and only smugglers will run it.`;
      break;
    }

    case 'derelict': {
      const s = world(plan.systemId);
      const finder = plan.factionId;
      factionIds = [finder];
      systemId = s.id;
      const others = state.factions.filter((f) => f.id !== finder).map((f) => f.id);
      // Modest next to the seeded cargo (400–500 to the best buyer): a find is
      // a windfall to bargain with, not a fortune.
      const shape =
        plan.find === 'salvage'
          ? {
              kind: 'salvage',
              text: meaning('finds', 'salvage', { world: s.name }),
              quantity: 40,
              unit: assetUnit('salvage'),
              divisible: true,
              valuePerUnit: Object.fromEntries([...others.map((id) => [id, 3]), [finder, 2]]),
              speculative: false,
              valueRange: {},
            }
          : plan.find === 'blueprints'
            ? {
                kind: 'blueprints',
                text: meaning('finds', 'blueprints', { world: s.name }),
                quantity: 1,
                unit: assetUnit('blueprints'),
                divisible: false,
                valuePerUnit: {},
                speculative: true,
                valueRange: Object.fromEntries([
                  ...others.map((id) => [id, { min: 80, max: 300 }]),
                  [finder, { min: 40, max: 150 }],
                ]),
              }
            : {
                kind: 'prisoners',
                text: meaning('finds', 'prisoners', { whose: whose(plan.crewOf ?? finder), world: s.name }),
                quantity: 10,
                unit: assetUnit('prisoners'),
                divisible: true,
                // Worth most to the power that lost them, the same claim
                // `prisoners` makes everywhere else.
                valuePerUnit: Object.fromEntries(
                  others.map((id) => [id, id === plan.crewOf ? 15 : 2]),
                ),
                speculative: false,
                valueRange: {},
              };
      const find = AssetSchema.parse({
        id: mintId(state, 'ast'),
        ...shape,
        heldBy: finder,
        uses: null,
        // Where it was found, so whoever takes that world later takes it too.
        atSystemId: s.id,
        portable: true,
        yield: null,
        acquiredTurn: turn,
        commanderId: null,
        agentId: null,
      });
      (state.assets ??= []).push(find);
      text = say`${whose(finder)} {units_alt} over ${s.name} find a ${rimEventWord('derelict')} and board it: ${find.text.charAt(0).toLowerCase()}${find.text.slice(1)}.`;
      break;
    }

    case 'unrest': {
      const s = world(plan.systemId);
      const holder = plan.factionId;
      factionIds = [holder];
      systemId = s.id;
      const lost = Math.min(s.garrison, Math.max(2, Math.ceil(s.garrison / 2)));
      s.garrison -= lost;
      text =
        lost > 0
          ? `${rimEventTitle('unrest')} on ${s.name}: the rising costs ${who(holder)} ${lost} of its garrison.`
          : `${rimEventTitle('unrest')} on ${s.name}, where ${who(holder)} has no garrison left to lose.`;
      // **A world with nobody left to hold it slips.** The third way control
      // changes after an arrival and a cession, and like both it is the
      // reducer's alone: no model can ask for it. Not while the holder has a
      // ship in orbit, since a fleet overhead is holding it. The rising becomes
      // the world's militia, because "unaligned is not undefended" — a world
      // left at no garrison at all would be a free pickup for the next fleet
      // past.
      if (s.garrison === 0 && hullsAt(s, holder) === 0) {
        if (regardRecorded(state)) {
          // The same rising the tick's desertion ends in — see `secede`.
          secede(state, s, `With nobody left to hold it, ${s.name} throws off ${who(holder)}`);
          text += ` With nobody left to hold it, ${s.name} throws off ${who(holder)} and answers to nobody.`;
        } else {
          s.controllerFactionId = null;
          s.garrison = Math.min(s.garrisonMax, Math.max(1, lost));
          text += ` With nobody left to hold it, ${s.name} throws off ${who(holder)} and answers to nobody.`;
        }
      }
      break;
    }

    case 'border_incident': {
      const [a, b] = plan.factionIds;
      const s = world(plan.systemId);
      factionIds = [a, b];
      systemId = s.id;
      publicEvent = true;
      moveRegard(state, a, b, -BORDER_INCIDENT_COST);
      moveRegard(state, b, a, -BORDER_INCIDENT_COST);
      text = say`A ${rimEventWord('border_incident')} near ${s.name}: ${who(a)} and ${who(b)} {units_alt} trade fire nobody ordered, and each thinks worse of the other.`;
      break;
    }

    case 'shortage': {
      assetKind = plan.assetKind;
      // Read, not written — see `shortageFactor`. In force this turn and the
      // two after it, which are the turns anybody can bargain in.
      untilTurn = turn + SHORTAGE_TURNS - 1;
      publicEvent = true;
      // "50% more", not "half as much again": the second is correct and reads
      // as a cut, which is the opposite of what a shortage does to a price.
      text = say`A ${rimEventWord('shortage')} of ${assetKindWord(plan.assetKind)} runs through {map}: buyers will pay ${Math.round((SHORTAGE_FACTOR - 1) * 100)}% more for it for ${SHORTAGE_TURNS} turns.`;
      break;
    }

    case 'mutiny': {
      const f = plan.factionId;
      factionIds = [f];
      // Through the insolvency attrition path, and under its cap: a mutiny is
      // a squadron walking off, not a navy.
      const fleet = fleetTonsOf(state, f);
      const want = Math.max(MUTINY_MIN_TONS, Math.ceil(fleet * MUTINY_FRACTION));
      const cap = Math.max(1, Math.floor(fleet * MAX_ATTRITION_FRACTION));
      const gone = removeTons(state, f, Math.min(want, cap));
      text = say`${rimEventTitle('mutiny')} in ${whose(f)} {group}: {crews} who have stopped believing their orders take ${gone} {size_units} of shipping and go.`;
      break;
    }

    case 'rich_seam': {
      const s = world(plan.systemId);
      const f = plan.factionId;
      factionIds = [f];
      systemId = s.id;
      // **The one event that mints money**, and why it is bounded by the
      // world's own income rather than a figure: a multiple of what a world
      // already pays is a lot of a harvest, not an invention.
      const windfall = (systemIncome(state, s).shares[f] ?? 0) * RICH_SEAM_TURNS;
      const faction = state.factions.find((x) => x.id === f);
      if (faction) faction.credits += windfall;
      text = say`A ${rimEventWord('rich_seam')} is struck on ${s.name}: ${who(f)} banks ${windfall} {money_units}, ${RICH_SEAM_TURNS} turns of what the {node} pays.`;
      break;
    }

    case 'volunteers': {
      const s = world(plan.systemId);
      const f = plan.factionId;
      factionIds = [f];
      systemId = s.id;
      const raised = Math.max(0, Math.min(VOLUNTEERS_MAX, s.garrisonMax - s.garrison));
      s.garrison += raised;
      text = `${rimEventTitle('volunteers')} come forward on ${s.name}: ${whose(f)} garrison rises by ${raised}, to ${s.garrison} of ${s.garrisonMax}.`;
      break;
    }

    case 'free_captains': {
      const s = world(plan.systemId);
      const f = plan.factionId;
      factionIds = [f];
      systemId = s.id;
      // Eight tons, unbilled — `billConstruction` belongs to `applyOps` and the
      // tick never runs it. Upkeep is charged from the next income like any
      // other hull, so the gift has a running cost.
      const squadron: ShipStack = { battleship: 1, escort: 2 };
      addStackAt(s, f, squadron);
      // The total is stated, not left to be added up: a flavour line says
      // "three hulls" as naturally as it says anything, and the number guard
      // refuses any figure the plain line lacks, so without it this was the
      // one event that almost always lost its flavour line.
      text = say`${rimEventTitle('free_captains')} sign on with ${who(f)} at ${s.name}: ${hullsIn(squadron)} {units} (${describeStack(squadron)}) join the {group}, asking nothing but a flag to fly.`;
      break;
    }

    case 'envoys_of_peace': {
      const [a, b] = plan.factionIds;
      factionIds = [a, b];
      moveRegard(state, a, b, ENVOYS_GOODWILL);
      moveRegard(state, b, a, ENVOYS_GOODWILL);
      text = `Envoys pass between ${who(a)} and ${who(b)}, at war and without a battle for ${plan.quietFor} turns: each thinks a little better of the other.`;
      break;
    }

    // --- Notoriety: the Rim answering a power's heat. Each sheds
    // `HEAT_ANSWERED` from its subject below, once it has landed.
    case 'crackdown': {
      const s = world(plan.systemId);
      const f = plan.factionId;
      factionIds = [f];
      systemId = s.id;
      const agent = state.agents.find((a) => a.id === plan.agentId)!;
      const captor = state.factions.find((x) => x.id === plan.byFactionId)!;
      // The same capture a botched operation ends in, so a crackdown's prisoner
      // is ransomed, traded or questioned like any other.
      takeOperative(state, agent, captor, s, 20);
      text = `${who(plan.byFactionId)} cracks down on foreign agents at ${s.name}, and ${agent.name || 'an operative'}, working there for ${who(f)}, is taken.`;
      break;
    }

    case 'bounty_posted': {
      const f = plan.factionId;
      factionIds = [f];
      publicEvent = true;
      // The one bounty nobody put up: the merchants', minted, sized off what
      // the notorious power earns, and withdrawable by nobody.
      (state.bounties ??= []).push(
        BountySchema.parse({
          id: mintId(state, 'bnt'),
          postedBy: null,
          targetFactionId: f,
          pool: plan.pool,
          postedTurn: turn,
          note: `posted by merchants of ${who(plan.byFactionId)}`,
        }),
      );
      text = say`Merchants of ${who(plan.byFactionId)} put a price of ${plan.pool} on ${who(f)}: prizes taken from it, and its {units} destroyed, will be paid for.`;
      break;
    }

    case 'turned_contact': {
      const s = world(plan.systemId);
      const f = plan.factionId;
      const to = plan.byFactionId;
      factionIds = [f];
      systemId = s.id;
      const agent = state.agents.find((a) => a.id === plan.agentId)!;
      const name = agent.name || 'An operative';
      // Over to the power they were working against, awaiting its orders, at
      // the world they were turned on — which that power holds.
      agent.ownerFactionId = to;
      agent.mission = null;
      agent.effect = null;
      agent.targetCommanderId = null;
      agent.inPlaceFrom = turn;
      agent.deployedTurn = turn;
      // And a turned contact talks: one thing the old masters are hiding,
      // filed as proof, if there is anything left to tell.
      const filed = new Set([
        ...state.assets.filter((a) => a.heldBy === to && a.secret).map((a) => `${a.secret!.kind}:${a.secret!.ref}`),
        ...(state.obligations ?? [])
          .filter((o) => o.holderFactionId === to && o.status === 'open' && o.secret)
          .map((o) => `${o.secret!.kind}:${o.secret!.ref}`),
      ]);
      const told = secretsAbout(state, f, hideSeenSecrets).find((x) => !filed.has(`${x.kind}:${x.ref}`));
      if (told) {
        state.assets.push(
          AssetSchema.parse({
            id: mintId(state, 'ast'),
            kind: DOSSIER_KIND,
            text: `Proof that ${describeSecret(state, told)}`.slice(0, 240),
            heldBy: to,
            quantity: 1,
            unit: 'file',
            divisible: false,
            valuePerUnit: { [f]: 150, [to]: 60 },
            atSystemId: null,
            acquiredTurn: turn,
            secret: told,
          }),
        );
      }
      text = `${name}, ${whose(f)} contact at ${s.name}, goes over to ${who(to)}${told ? ', and talks' : ''}.`;
      break;
    }

    case 'show_of_force': {
      const s = world(plan.systemId);
      const f = plan.factionId;
      const by = plan.byFactionId;
      factionIds = [f];
      systemId = s.id;
      publicEvent = true;
      // Brought up from its other worlds, richest first, never more than half
      // of any one — a reposition of its own hulls, so nothing is minted and
      // nothing is billed.
      let wanted = plan.tons;
      let moved: ShipStack = {};
      const sources = state.systems
        .filter((x) => x.id !== s.id && x.controllerFactionId === by && tonsAt(x, by) > 0)
        .sort((a, b) => tonsAt(b, by) - tonsAt(a, by) || a.id.localeCompare(b.id));
      for (const from of sources) {
        if (wanted <= 0) break;
        const here = stackAt(from, by);
        const give = Math.min(wanted, Math.floor(tonsIn(here) / 2));
        if (give <= 0) continue;
        const { taken, left } = trimToTons(here, tonsIn(here) - give);
        if (hullsIn(taken) === 0) continue;
        setStackAt(from, by, left);
        moved = mergeStacks(moved, taken);
        wanted -= tonsIn(taken);
      }
      addStackAt(s, by, moved);
      text = say`${who(by)} brings ${tonsIn(moved)} {size_units} (${describeStack(moved)}) up to ${s.name}, on ${whose(f)} border: a warning nobody mistakes.`;
      break;
    }
  }

  // The Rim has answered: a notorious power cools by what it just paid.
  if (
    plan.kind === 'crackdown' ||
    plan.kind === 'bounty_posted' ||
    plan.kind === 'turned_contact' ||
    plan.kind === 'show_of_force'
  ) {
    heatUp(state, plan.factionId, -HEAT_ANSWERED);
  }

  // A power's own affairs reach that power and whoever could see the world it
  // happened on — whoever holds it or has a ship there — by the rule the rest
  // of the fog follows.
  const visibleTo = publicEvent
    ? null
    : [
        ...new Set([
          ...factionIds,
          ...(systemId === null
            ? []
            : (() => {
                const s = world(systemId);
                return [
                  ...(s.controllerFactionId ? [s.controllerFactionId] : []),
                  ...Object.keys(s.ships).filter((id) => hullsAt(s, id) > 0),
                ];
              })()),
        ]),
      ].sort();

  const event = RimEventSchema.parse({
    id: `rim-${turn}`,
    turn,
    kind: plan.kind,
    factionIds,
    systemId,
    assetKind,
    untilTurn,
    text,
    visibleTo,
  });
  (state.rimEvents ??= []).push(event);
  logEvent(state, 'rim', text, factionIds[0] ?? null, visibleTo);
  return event;
}

/**
 * A movement order has arrived. This — and only this — can change who controls
 * a system.
 *
 * Resolution is deterministic (no RNG) so that a campaign replays identically:
 * the arriving faction's fleet is measured against the garrison in place.
 */
/**
 * Combat for one system, once per turn, with coalitions on both sides.
 *
 *   1. FLEET BATTLE — everything the attacking coalition landed against every
 *      other ship in the system. Either side may break off; ships that run
 *      survive at a cost. Nothing touches the ground while defenders hold
 *      orbit.
 *   2. GROUND ASSAULT — only once the defending ships are destroyed or gone.
 *      Garrisons are dug-in ground forces and cannot retreat, so this is
 *      fought to a decision.
 *
 * Sides are decided by a deliberately safe default: **anyone already in the
 * system who is not landing an attack defends it.** There is no alliance model
 * to consult, so an uncommitted third party is treated as protecting the
 * status quo rather than as a bystander to be walked past.
 *
 * Reinforcements are not an attack: ships arriving for the system's current
 * controller join the defence.
 *
 * Deterministic throughout — one seeded d20 per system per turn.
 */
interface BattleOutcomeResult {
  note: string;
  /** Null when nothing was fought — a reinforcement, or a missing system. */
  report: BattleReport | null;
}

/**
 * `state` with its fleets brought into line with a `ships` index written
 * directly (`adoptIndex`). The input itself is never touched; a world that
 * needs nothing is returned as it was.
 */
function adopted(state: WorldState): WorldState {
  if (!state.systems.some((s) => s.fleets !== undefined)) return state;
  const copy = { ...state, systems: state.systems.map((s) => (s.fleets ? { ...s, ships: { ...s.ships }, fleets: s.fleets.map((f) => ({ ...f, stack: { ...f.stack } })) } : s)) };
  adoptIndex(copy);
  return copy;
}

/**
 * Every fleet's command made true: its commander is an active officer of its
 * power standing at its world — or, under way, aboard its voyage — and commands
 * no other fleet. Anything else is cleared, so a commander killed, captured,
 * left behind or sailed off alone stops commanding without anybody having to
 * say so. Worlds in id order then voyages, so the first fleet keeps a commander
 * two claim.
 */
function settleCommand(state: WorldState): void {
  const commanding = new Set<string>();
  const officer = (id: string) => (state.commanders ?? []).find((c) => c.id === id);
  for (const system of [...state.systems].sort((a, b) => a.id.localeCompare(b.id))) {
    // A courier's command is its officer's own, kept by `settleCouriers`.
    for (const f of (system.fleets ?? []).filter((x) => x.kind !== 'courier')) {
      if (!f.commanderId) continue;
      const c = officer(f.commanderId);
      const holds = c && c.status === 'active' && c.factionId === f.factionId && c.atSystemId === system.id && !commanding.has(c.id);
      if (holds) commanding.add(c.id);
      else f.commanderId = null;
    }
  }
  for (const o of state.pendingOrders) {
    if (!o.fleet?.commanderId) continue;
    const c = officer(o.fleet.commanderId);
    const holds = c && c.status === 'active' && o.officers.includes(c.id) && !commanding.has(c.id);
    if (holds) commanding.add(c.id);
    else o.fleet = { ...o.fleet, commanderId: null };
  }
}

/**
 * A courier is never in the `ships` index. Where a world keeps fleets the
 * accessors set a landed one aside and `settleCouriers` raises the officer's
 * own again; on a world that keeps none — a campaign from before fleets — the
 * landed hull is struck from the index here. Nothing is billed or refunded for
 * it, since it was never the navy's (`navyTons`).
 */
function disembarkCouriers(state: WorldState): void {
  for (const system of state.systems) {
    if (fleetMode(system)) continue;
    for (const factionId of Object.keys(system.ships)) {
      const stack = stackAt(system, factionId);
      if ((stack.courier ?? 0) > 0) setStackAt(system, factionId, { ...stack, courier: 0 });
    }
  }
}

/** One fleet's part in a contingent: who it is, and what it brought. */
interface FleetShare {
  tag: FleetTag | undefined;
  stack: ShipStack;
}

/** The fleets a power has standing at a world, as shares of its contingent there. */
function standingShares(system: StarSystem, factionId: string): FleetShare[] {
  // A courier holds no orbit and is in no contingent; its officer stands with the rest.
  return fleetsAt(system, factionId)
    .filter((f) => f.kind !== 'courier')
    .map((f) => ({
      tag: f.number > 0 ? { id: f.id, kind: f.kind, number: f.number, name: f.name, detached: false, commanderId: f.commanderId } : undefined,
      stack: f.stack,
    }));
}

/**
 * Put `survivors` down at `system`, back into the fleets that brought them:
 * each class divided by what each fleet brought of it (largest remainder, ties
 * to the first), and each share landed under that fleet's name. With no
 * shares — a campaign without fleets — it is one plain add.
 */
function landAs(system: StarSystem, factionId: string, survivors: ShipStack, shares: FleetShare[]): void {
  if (shares.length === 0 || !fleetMode(system)) {
    addStackAt(system, factionId, survivors);
    return;
  }
  const parts: ShipStack[] = shares.map(() => ({}));
  for (const hull of HULL_CLASSES) {
    const want = survivors[hull] ?? 0;
    if (want === 0) continue;
    const brought = shares.map((s) => s.stack[hull] ?? 0);
    const total = brought.reduce((a, b) => a + b, 0);
    if (total === 0) {
      parts[0]![hull] = (parts[0]![hull] ?? 0) + want;
      continue;
    }
    const exact = brought.map((b) => (b * want) / total);
    const got = exact.map(Math.floor);
    let spare = want - got.reduce((a, b) => a + b, 0);
    for (const { i } of exact.map((e, i) => ({ i, frac: e - Math.floor(e) })).sort((a, b) => b.frac - a.frac || a.i - b.i)) {
      if (spare <= 0) break;
      got[i]! += 1;
      spare -= 1;
    }
    got.forEach((n, i) => {
      if (n > 0) parts[i]![hull] = n;
    });
  }
  shares.forEach((share, i) => {
    if (hullsIn(parts[i]) > 0) withFleet(factionId, share.tag, () => addStackAt(system, factionId, parts[i]!));
  });
}

/** One of a power's fleets, by id, number or name — or why none answers. */

function findFleet(state: WorldState, factionId: string, query: string): { fleet: Fleet; system: StarSystem } | string {
  const standing = state.systems.flatMap((system) => fleetsAt(system, factionId).map((fleet) => ({ fleet, system })));
  const found = resolveFleet(standing.map((x) => x.fleet), query);
  if (found) return standing.find((x) => x.fleet === found)!;
  const under = state.pendingOrders.find(
    (o) => o.factionId === factionId && o.fleet && resolveFleet([{ ...o.fleet, factionId }], query),
  );
  if (under) {
    const where = state.systems.find((x) => x.id === under.targetId)?.name ?? under.targetId;
    return `${fleetName(factionId, under.fleet!)} is under way to ${where} and cannot be ordered again until it arrives.`;
  }
  const list = standing.map((x) => `${fleetName(factionId, x.fleet)} at ${x.system.name}`).join('; ');
  return say`No {group} of ${nameFor(state, factionId)} answers to "${query}". Its {groups}: ${list || 'none'}.`;
}

function resolveBattle(
  state: WorldState,
  systemId: string,
  orders: PendingOrder[],
  /** False only for a journal written before a storming could seize anybody. */
  takesHostages = true,
  rules: BattleRules = {},
  /** Pacts whose hulls have already answered a call this tick — once a turn each. */
  answered: Set<string> = new Set(),
): BattleOutcomeResult {
  const {
    officerHomecoming = true,
    squattersFight = true,
    landingNeedsLift = true,
    exactExchange = true,
    officersFallWithFleet = true,
    callToArms = true,
    assetsGoWithWorld: worldTakesAssets = true,
    stationBesidePeers = true,
    stationAlone = true,
    roundedBattles = true,
    approachStop = true,
    strikeNeedsTarget = true,
    strikeWhenEngaged = true,
    termsLeaveClean = true,
  } = rules;
  const target = state.systems.find((s) => s.id === systemId);
  if (!target) {
    return {
      note: say`A {disembarking} on ${systemId} could not be resolved (missing {node_alt}).`,
      report: null,
    };
  }

  const holder = target.controllerFactionId;
  const nameOf = (id: string): string => state.factions.find((f) => f.id === id)?.name ?? id;

  // Everything below mutates `target`, so the "before" picture is taken now.
  const garrisonBefore = target.garrison;
  const rounds: BattleRound[] = [];
  const doctrinesFired: string[] = [];
  const commandersFired: string[] = [];
  let roll = 0;
  let attackModOut = 0;
  let defendModOut = 0;

  // Attackers are in transit, not in `target.ships`, so their "before" is the
  // force they committed — reading the system would report a fleet of zero
  // attacking. Snapshots advance per round, so each round shows its own delta
  // rather than the cumulative one.
  let attackSnapshot = new Map<string, ShipStack>();
  let defendSnapshot = new Map<string, ShipStack>();

  /**
   * Officers who were on the field, and which of them lost.
   *
   * Filled by `resolveBattle` as the engagement settles, and applied once in
   * `finish` — so a commander is counted exactly once however the battle ends,
   * including the early exits that never reach the exchange.
   */
  const onField: {
    officer: Commander;
    side: 'attack' | 'defend';
    /** Where they stand when this is over. Retreat branches overwrite it. */
    lands: string | null;
  }[] = [];
  let beatenSide: 'attack' | 'defend' | null = null;
  /**
   * Whether an officer's contingent got clear, for the ones whose side broke
   * off or withdrew. Everyone else's fate is read off the board at `finish`.
   */
  const escapedWith = new Map<string, boolean>();
  /** Who led each side, once the sides are drawn up; null where nobody did. */
  let leaders: { attack: string | null; defend: string | null } | null = null;
  /** How a battle fought in rounds was opened, for the report. */
  let tactics: BattleTactics | null = null;
  /** How it ended, set at every exit (`BattleEnd`). */
  const endState: BattleEnd = { contest: 'uncontested', ground: null, terms: null };
  /** Which side the player commanded, once that is known; read when the report is written. */
  let commandedOf = (): 'attack' | 'defend' | null => null;
  /** Allies whose hulls answered the player's call to arms: theirs to command. */
  const sworn = new Set<string>();

  /** Close the engagement: snapshot the result and hand back both forms. */
  const finish = (note: string): BattleOutcomeResult => {
    const fielded: BattleOfficer[] = [];
    for (const { officer, side, lands } of onField) {
      const live = (state.commanders ?? []).find((c) => c.id === officer.id);
      if (!live || live.status !== 'active') continue;
      live.battles += 1;
      // They came off the order and onto the board. Done before the fall is
      // decided so a survivor is standing somewhere and a casualty is cleared.
      live.atSystemId = lands;
      // **An officer is a unit of the fleet, last in its loss order (item
      // 122)** — the flagship — so they fall exactly when nothing they fought
      // with is left: every hull of theirs destroyed, or a withdrawal that got
      // nothing clear. An officer standing on a world their power holds when it
      // is over is ashore — a defender with the garrison that held, an attacker
      // with the troops that took it — and does not fall with the ships.
      //
      // Before this an officer was lost on a DEFEAT, on the battle's own roll
      // of 1–4: a fifth of defeats, whatever the fleet around them suffered.
      // Over a hundred bot turns that was no officer lost at all, and it could
      // also take one whose fleet had come through intact while sparing one
      // whose fleet was annihilated on a side that "won".
      const falls = officersFallWithFleet
        ? !(escapedWith.get(live.id) ??
            (hullsAt(target, live.factionId) > 0 || target.controllerFactionId === live.factionId))
        : side === beatenSide && commanderLost(roll);
      let fate: BattleOfficer['fate'] = 'fought';
      if (falls) {
        live.atSystemId = null;
        // Taken alive, if there is anybody to take them. A capture needs a
        // CAPTOR — the other side — so a fleet driven off by an unaligned
        // world's militia is killed instead: ground with no flag over it does
        // not run a prison.
        const captor = side === 'attack' ? (holder ?? largestDefender) : largestAttacker;
        const takenAlive = officersFallWithFleet
          ? officerTakenAlive(state.turn, live.id, target.id)
          : commanderTaken(roll);
        if (takenAlive && captor && captor !== live.factionId) {
          live.status = 'captured';
          const held: Asset = {
            id: mintId(state, 'ast'),
            kind: 'officer',
            text: `${live.name}, ${nameOf(live.factionId)}, taken over ${target.name}`,
            heldBy: captor,
            quantity: 1,
            unit: 'person',
            commanderId: live.id,
            agentId: null,
            divisible: false,
            valuePerUnit: officerRansom(live, state.factions.map((f) => f.id)),
            speculative: false,
            valueRange: {},
            uses: null,
            // They are held where they were taken, so a world changing hands takes
            // their with it — the rule every other asset with a location follows,
            // and the thing that makes a prisoner worth guarding.
            atSystemId: target.id,
            portable: true,
            yield: null,
            acquiredTurn: state.turn,
          };
          (state.assets ??= []).push(held);
          const taken = `${live.name} is taken alive over ${target.name} and held by ${nameOf(captor)}.`;
          commandersFired.push(taken);
          logEvent(state, 'narrative', taken, live.factionId);
          logEvent(state, 'narrative', taken, captor);
          fate = 'captured';
        } else {
          live.status = 'lost';
          const gone = say`${live.name} is lost with the ${nameOf(live.factionId)} {group} over ${target.name}.`;
          commandersFired.push(gone);
          logEvent(state, 'narrative', gone, live.factionId);
          fate = 'lost';
        }
      }
      fielded.push({ id: live.id, name: live.name, factionId: live.factionId, side, fate });
    }
    return {
    note,
    report: {
      id: `${systemId}:${state.turn}`,
      systemId,
      systemName: target.name,
      turn: state.turn,
      roll,
      attackMod: attackModOut,
      defendMod: defendModOut,
      doctrinesFired,
      commandersFired,
      officers: fielded,
      ...(leaders ? { leaders } : {}),
      ...(tactics ? { tactics } : {}),
      ...(commandedOf() ? { commanded: commandedOf()! } : {}),
      end: { ...endState },
      holderBefore: holder,
      holderAfter: target.controllerFactionId,
      garrisonBefore,
      garrisonAfter: target.garrison,
      rounds,
      status: 'resolved',
      note,
    },
    };
  };

  // Ships arriving, per faction — composed, because the ground phase asks what
  // is aboard and not merely how much.
  const arriving = new Map<string, ShipStack>();
  for (const o of orders) arriving.set(o.factionId, mergeStacks(arriving.get(o.factionId), o.force));
  // Powers whose every fleet here was sent to stand guard (`MoveOp.land: false`):
  // they land nobody, whatever lift is aboard.
  const holding = new Set(
    [...arriving.keys()].filter((id) => orders.filter((o) => o.factionId === id).every((o) => o.holdLanding === true)),
  );

  // Whose fleets a faction's contingent was made of — each arriving voyage, and
  // any squadron already in the orbit that joins it — so what survives lands
  // back in the fleets it came from (`fleets.ts`).
  const contributors = new Map<string, FleetShare[]>();
  for (const o of orders) {
    const list = contributors.get(o.factionId) ?? [];
    list.push({ tag: o.fleet, stack: o.force });
    contributors.set(o.factionId, list);
  }
  const land = (factionId: string, stack: ShipStack): void => {
    if (hullsIn(stack) > 0) landAs(target, factionId, stack, contributors.get(factionId) ?? []);
  };

  // The holder reinforcing itself is not an invasion — and neither is an ally
  // arriving where a `basing_rights` treaty says it may. Without that second
  // case a fleet could not be stationed in friendly space at all: any movement
  // into a partner's system was resolved as an attack on them, which made the
  // treaty type unusable rather than merely inert.
  // Over ground nobody holds, a fleet carrying no troops cannot be taking the
  // world, and the powers already there are not its enemies: it stands guard
  // beside them. "Protect Sennex, not take it" was fought as an assault on
  // Arkane, a power on good terms with the sender, and both squadrons died
  // (playtest 2026-10-19, S4). At war with anybody present, or with lift
  // aboard, it is an arrival like any other.
  const atPeace = (a: string, b: string): boolean => {
    const fa = state.factions.find((f) => f.id === a);
    const fb = state.factions.find((f) => f.id === b);
    return (fa?.disposition[b] ?? 0) > WAR_DISPOSITION_THRESHOLD && (fb?.disposition[a] ?? 0) > WAR_DISPOSITION_THRESHOLD;
  };
  // A fleet sent to stand guard takes station over ground nobody holds whether
  // or not anybody else is there, and whatever lift it carries.
  const stations = (id: string): boolean =>
    stationBesidePeers &&
    holder === null &&
    (holding.has(id) ||
      ((arriving.get(id)?.lifter ?? 0) === 0 &&
        // Alone, only over a militia: a world with nobody in orbit and nobody
        // on the ground is walked into, as it always was.
        ((stationAlone && target.garrison > 0) || presentAt(target).some(([other, n]) => n > 0 && other !== id)))) &&
    presentAt(target).every(([other, n]) => n === 0 || other === id || atPeace(id, other)) &&
    [...arriving.keys()].every((other) => other === id || atPeace(id, other));
  const guest = (id: string): boolean =>
    stations(id) ||
    (holder !== null &&
      id !== holder &&
      treatyBetween(state.treaties, state.turn, id, holder, ['basing_rights']) !== undefined);

  /**
   * Rivals sitting in orbit over a world they do not hold.
   *
   * Presence is deliberately meaningful — parked ships take a share of the
   * world's income, blockade its lanes and suborn its crews — and there was no
   * way to answer it. Battles resolve only on a `fleet_movement` ARRIVAL, and a
   * holder arriving at its own world was always read as reinforcing, so one
   * enemy hull on your best world was a permanent, unanswerable tax. Measured
   * live: the Vigil held a hull over Vergesse for five turns and nothing in the
   * rules could remove it.
   */
  const squatters = presentAt(target).filter(
    ([id, n]) => n > 0 && id !== holder && !guest(id),
  );

  /**
   * A holder arriving where a rival is squatting is clearing its own orbit.
   *
   * Purely ship against ship: the garrison takes no part and grants no bonus,
   * because the squatters do not hold the ground and there is no ground to
   * take — the holder already has it. So the engagement stops after the
   * orbital phase whichever way it goes.
   */
  const sweep =
    holder !== null &&
    hullsIn(arriving.get(holder)) > 0 &&
    squatters.length > 0 &&
    [...arriving.keys()].every((id) => id === holder || guest(id));

  const attackers: [string, ShipStack][] = sweep
    ? [[holder!, arriving.get(holder!)!]]
    : [...arriving.entries()].filter(([id]) => id !== holder && !guest(id));
  /* ---------- The approach: does the player's fleet attack? ---------- */
  //
  // Journal version 41. Whether a fleet sent over a world held by a power the
  // player is not at war with means to fight was read off the order — its
  // lifters, and whether the words said "without landing" — and refused or
  // fought on that reading. It is asked here instead, on arrival and before
  // anything is fired or any pact is broken: attack, or stand off. A fleet that
  // stands off stays in the orbit, free to sail on, and fires on nobody.
  const me = state.playerFactionId;
  let stoodOff: string | null = null;
  const mineArriving = attackers.find(([id]) => id === me);
  if (approachStop && !sweep && holder !== null && holder !== me && mineArriving && !warsFor(state, me).includes(holder)) {
    const pact = treatyBetween(state.treaties, state.turn, me, holder, PEACE_TREATIES);
    const truce = truceBetween(state.truces, state.turn, me, holder);
    const breaks = truce
      ? `Attacking breaks your truce with ${nameOf(holder)}.`
      : pact
        ? `Attacking breaks your ${treatyWord(pact.type)} with ${nameOf(holder)}.`
        : null;
    const recordedApproach = combatChoices?.[`${systemId}:${state.turn}`];
    const given = recordedApproach ? SideChoicesSchema.parse(recordedApproach).approach : undefined;
    const sentToGuard = orders.filter((o) => o.factionId === me).every((o) => o.holdLanding === true);
    let answer = given;
    if (answer === undefined && combatInteractive) {
      const contingent = (id: string, stack: ShipStack): EngagementContingent => ({ factionId: id, factionName: nameOf(id), stack });
      throw new BattleNeedsOrders(`${systemId}:${state.turn}`, systemId, 'attack', { what: 'approach', round: 0 }, {
        battleId: `${systemId}:${state.turn}`,
        siteId: systemId,
        siteName: target.name,
        turn: state.turn,
        side: 'attack',
        need: { what: 'approach', round: 0 },
        terms: [],
        speaker: null,
        speakerFactionId: null,
        speech: null,
        breaks,
        holdWarning: null,
        holder,
        garrison: target.garrison,
        garrisonMax: target.garrisonMax,
        attackers: attackers.map(([id, st]) => contingent(id, st)),
        defenders: presentAt(target).filter(([id, n]) => n > 0 && !attackers.some(([a]) => a === id)).map(([id]) => contingent(id, stackAt(target, id))),
        attackMod: 0,
        defendMod: 0,
        approach: null,
        answer: null,
        committed: { attack: false, defend: false },
        rounds: [],
        maxRounds: MAX_ROUNDS,
        mayWithdraw: true,
        troops: sentToGuard ? 0 : carryOf(mineArriving[1]),
        settled: [],
      });
    }
    // Unasked, a fleet sent to stand guard stands off, and any other attacks:
    // what the order said is all there is to go on.
    answer ??= sentToGuard ? 'standoff' : 'attack';
    if (answer === 'standoff') {
      stoodOff = me;
      attackers.splice(attackers.indexOf(mineArriving), 1);
      land(me, mineArriving[1]);
      for (const o of orders) if (o.factionId === me) for (const c of ridersOf(state, o)) c.atSystemId = systemId;
      if (attackers.length > 0) logEvent(state, 'order', `${nameOf(me)} stands off over ${target.name} and fires on nobody.`, me);
    }
  }

  /**
   * The player's line against conquest, if they have one, read where troops
   * would go down rather than where the order was given (journal version 41).
   * A red line keeps their troops aboard; a compulsion lets them land, at its
   * price.
   */
  const conquestLine =
    approachStop && attackers.some(([id]) => id === me)
      ? linesCrossed(state.factions, [{ kind: 'invasion_launched', actor: me, with: holder ? [holder] : [], opIndex: -1 }], [me])[0]
      : undefined;
  if (conquestLine?.kind === 'red_line' && (arriving.get(me)?.lifter ?? 0) > 0 && !holding.has(me)) {
    holding.add(me);
    logEvent(state, 'order', `${nameOf(me)} keeps its troops aboard over ${target.name}: ${conquestLine.principle}`, me, [me]);
  }

  const guests = [...arriving.entries()].filter(([id]) => guest(id));
  // In a sweep the holder's arriving hulls are the attacking force, so they
  // must not also be landed before the fight.
  if (!sweep) for (const [id, n] of arriving) if (id === holder) land(id, n);
  for (const [id, n] of guests) land(id, n);

  if (attackers.length === 0) {
    const who = [...arriving.keys()].map(nameOf).join(' and ');
    const note = stoodOff
      ? `${nameOf(stoodOff)} stands off over ${target.name} and fires on nobody.`
      : guests.length > 0 && holder !== null
        ? `${guests.map(([id]) => nameOf(id)).join(' and ')} puts in at ${target.name} under ${treatyWord('basing_rights')}.`
        : guests.length > 0
          ? `${guests.map(([id]) => nameOf(id)).join(' and ')} ${guests.length > 1 ? 'take' : 'takes'} station over ${target.name}${
              presentAt(target).some(([id, n]) => n > 0 && !guests.some(([g]) => g === id))
                ? say` beside the {units_alt} already there`
                : guests.some(([, st]) => (st.lifter ?? 0) > 0)
                  ? ', and lands nobody'
                  : ''
            }.`
          : `${who} reinforces ${target.name}.`;
    // **The officers who sailed get off the ship.** This is the third exit found
    // to strand one, after the unopposed walk-in and `cancel_order`, and it is
    // the commonest of the three: moving a fleet between your OWN worlds takes
    // this path every time. The order leaves `pendingOrders` on arrival, so an
    // officer not placed here is at no system and on no voyage, permanently —
    // measured in a playtest, where a Brigadier was lost on turn 5 by sailing
    // home and every later invasion went out under nobody.
    //
    // Placed WITHOUT `finish`, which is the distinction: `finish` counts a
    // battle and rolls for death, and nothing was fought here.
    for (const o of officerHomecoming ? orders : []) {
      for (const rider of ridersOf(state, o)) rider.atSystemId = systemId;
    }
    logEvent(state, 'order', note, holder);
    // Not a battle. Reporting one would put a "no losses" card in the panel
    // every time a fleet moved between friendly worlds.
    return { note, report: null };
  }

  const attackerIds = new Set(attackers.map(([id]) => id));

  // **What an attacker already had in the orbit joins its attack.** It joined
  // neither side: `defenders` excludes anyone attacking, and the attacking
  // force was the ARRIVING hulls alone — so a squadron already parked on the
  // target sat the battle out, took no losses, and went on contesting the
  // world's income afterwards. Measured in a playtest: the Vigil came home to
  // Vantic to clear it, Meridian reinforced on the same tick, and Meridian's
  // parked six battleships and an escort were in neither line while the Vigil
  // lost thirteen hulls to the newcomers.
  //
  // Worse than an oversight, it was a shield: sending one more fleet at a world
  // you are already squatting on made the squatters unkillable for that turn,
  // which is the exact tax `sweep` exists to let a holder answer.
  //
  // Taken OUT of the system as they join, exactly as arriving hulls are outside
  // it until they win — otherwise the same ships are counted twice, once in the
  // line and once as presence.
  for (const entry of squattersFight ? attackers : []) {
    const alreadyThere = stackAt(target, entry[0]);
    if (hullsIn(alreadyThere) === 0) continue;
    contributors.set(entry[0], [...(contributors.get(entry[0]) ?? []), ...standingShares(target, entry[0])]);
    entry[1] = mergeStacks(entry[1], alreadyThere);
    setStackAt(target, entry[0], {});
  }

  const coalition = attackers.map(([id]) => nameOf(id)).join(' and ');
  // A coalition of two takes the plural verb; a count of one takes the singular noun.
  const verb = (one: string, more: string) => (attackers.length > 1 ? more : one);
  const ships = (n: number) => say`${n} {unit_alt}${n === 1 ? '' : 's'}`;
  /** One side of one round: what it had at the round's start, and what it has now. */
  /** Each side's fleets by name, for the report — filled as the sides are drawn up. */
  const fleetNames = new Map<string, string[]>();
  for (const [id, shares] of contributors) {
    // A detachment is ships sent without a fleet named: it is said as what it
    // is, not by the number it carries until it rejoins a fleet.
    const named = shares.filter((x) => x.tag).map((x) => (x.tag!.detached ? 'a detachment' : fleetName(id, x.tag!)));
    if (named.length > 0) fleetNames.set(id, [...new Set(named)]);
  }
  const sideOf = (now: Map<string, ShipStack>, was: Map<string, ShipStack>): Contingent[] =>
    [...now.entries()].map(([id, stack]) => {
      const before = was.get(id) ?? stack;
      const fleets = fleetNames.get(id);
      return {
        factionId: id,
        factionName: nameOf(id),
        before: hullsIn(before),
        after: hullsIn(stack),
        stackBefore: before,
        stackAfter: stack,
        ...(fleets ? { fleets } : {}),
      };
    });
  attackSnapshot = new Map(attackers);
  const attackShare = new Map(attackers);
  /** Hulls the coalition still has. What a player counts. */
  const attackHulls = (): number =>
    [...attackShare.values()].reduce((n, st) => n + hullsIn(st), 0);

  /* --- Pacts broken by this attack ------------------------------------- */
  // Attacking someone you have sworn peace with voids the pact, costs the
  // injured party's opinion, and costs your standing with everyone watching.
  // Who is being attacked: normally the holder, but in a sweep it is the powers
  // squatting in the holder's own orbit. Sweeping a partner you have sworn
  // peace with breaks that peace exactly as any other attack does.
  const pactVictims: string[] = sweep
    ? squatters.map(([id]) => id)
    : holder === null
      ? []
      : [holder];

  for (const attackerId of attackerIds) {
    for (const victimId of pactVictims) {
    if (victimId === attackerId) continue;
    // Every marriage between them ends with the attack, the ward's fate turning
    // on which side the attacker gave: a hostage is for exactly this. Priced
    // below with the pact, as one act.
    for (const m of state.treaties) {
      if (m.type !== 'marriage' || !isTreatyLive(m, state.turn)) continue;
      if (!m.parties.includes(attackerId) || !m.parties.includes(victimId)) continue;
      logEvent(state, 'diplomacy', endMarriage(state, m, fateWhenBrokenBy(state, m, attackerId), 'broken'), attackerId);
      if (!treatyBetween(state.treaties, state.turn, attackerId, victimId, PEACE_TREATIES)) {
        // The marriage was their only peace; price its breaking here.
        chargeBreach(state, { kind: 'attack_on_inlaws', breaker: attackerId, parties: [attackerId, victimId] });
      }
    }
    const pact = treatyBetween(state.treaties, state.turn, attackerId, victimId, PEACE_TREATIES);
    // An attack across a truce breaks it, and that is the dearer of the two:
    // one act, one price — twice what onlookers charge for a broken pact.
    const truce = truceBetween(state.truces, state.turn, attackerId, victimId);
    if (!pact && !truce) continue;

    if (pact) pact.status = 'broken';
    if (truce) truce.status = 'broken';
    // A truce is the dearer word to break, in heat as in reputation.
    chargeBreach(state, {
      kind: truce ? 'attack_across_truce' : 'attack_under_pact',
      breaker: attackerId,
      parties: [attackerId, victimId],
    });
    logEvent(
      state,
      'diplomacy',
      truce
        ? `${nameOf(attackerId)} breaks its truce with ${nameOf(victimId)} by attacking ${target.name}, ${truce.untilTurn - state.turn} turn(s) before it ran out. The whole Rim notes it, and will not forget it.`
        : `${nameOf(attackerId)} breaks its ${pact!.type.replace('_', ' ')} with ${nameOf(victimId)} by attacking ${target.name}. The whole Rim notes it.`,
      attackerId,
    );
    }
  }

  // Safe default: everyone else present is a defender — but a fleet that
  // stood off came to fight nobody, and is not drawn into somebody else's attack.
  const defenders: [string, ShipStack][] = presentAt(target)
    .filter(([id, n]) => !attackerIds.has(id) && id !== stoodOff && n > 0)
    .map(([id]) => [id, stackAt(target, id)]);
  for (const [id] of defenders) {
    const named = fleetsAt(target, id).filter((f) => f.number > 0).map((f) => fleetName(id, f));
    if (named.length > 0) fleetNames.set(id, named);
  }

  /* --- Defence pacts: the ally answers ---------------------------------- */
  // `shipsPledged` was a dead field: a treaty could promise a squadron and
  // nothing ever arrived. Pledged ships are drawn and fight here — which is the
  // whole point of the promise.
  if (holder !== null && callToArms && !attackerIds.has(holder)) {
    // A pact answers an attack ON its member, so a holder sweeping its own
    // orbit calls nobody — its allies would otherwise be drawn in to defend
    // the squatters against it.
    for (const treaty of state.treaties) {
      if (!isTreatyLive(treaty, state.turn)) continue;
      if (!(DEFENCE_PACTS as readonly string[]).includes(treaty.type)) continue;
      if (!treaty.parties.includes(holder)) continue;
      // A pact limited to named worlds answers an attack on those alone.
      if ((treaty.terms.defends ?? []).length > 0 && !treaty.terms.defends!.includes(target.id)) continue;
      const ally = treaty.parties.find((p) => p !== holder);
      if (!ally || attackerIds.has(ally)) continue;
      const allyFaction = state.factions.find((f) => f.id === ally);
      if (!allyFaction) continue;
      const pactName = treaty.type === 'coalition' ? 'coalition' : 'mutual defence pact';

      // Whom it answers: the attackers the pact covers — anyone for a mutual
      // defence pact, the named powers for a coalition — less any the ally is
      // itself at peace or under truce with. That exception is also how a
      // coalition breaks up: a member that makes a separate peace stops being
      // called against the power it made it with.
      const enemies = [...attackerIds]
        .filter((a) => pactAnswers(treaty, a))
        .filter(
          (a) =>
            !treatyBetween(state.treaties, state.turn, ally, a, PEACE_TREATIES) &&
            !truceBetween(state.truces, state.turn, ally, a),
        )
        .sort();
      if (enemies.length === 0) continue;

      // The call to arms. The pact obliged the ally to answer, and answering
      // a war is being in it: its regard for each attacker goes to war where
      // it was warmer, the move the ultimatum deadline makes. Before this the
      // ally's hulls fought the battle and the ally was at peace with the
      // attacker the turn after.
      const called = enemies.filter((a) => (allyFaction.disposition[a] ?? 0) > WAR_DISPOSITION_THRESHOLD);
      for (const a of called) allyFaction.disposition[a] = WAR_DISPOSITION_THRESHOLD;
      if (called.length > 0) {
        logEvent(
          state,
          'diplomacy',
          `${nameOf(ally)} answers its ${pactName} with ${nameOf(holder)}: the attack on ${target.name} puts it at war with ${called.map(nameOf).join(' and ')}.`,
          ally,
        );
      }

      // Hulls once a turn: a pledge is a squadron, not a squadron per world.
      const pledged = treaty.terms.shipsPledged?.[ally] ?? 0;
      if (pledged <= 0 || answered.has(treaty.id)) continue;
      answered.add(treaty.id);
      const sent = drawPledge(state, ally, pledged, target);
      if (hullsIn(sent) <= 0) continue;
      if (holder === state.playerFactionId) sworn.add(ally);
      addStackAt(target, ally, sent);
      const existing = defenders.find(([id]) => id === ally);
      if (existing) existing[1] = mergeStacks(existing[1], sent);
      else defenders.push([ally, sent]);
      logEvent(
        state,
        'diplomacy',
        say`${nameOf(ally)} honours its ${pactName} and commits ${hullsIn(sent)} {fighters} to ${target.name}.`,
        ally,
      );
    }
  } else if (holder !== null && !callToArms) {
    for (const treaty of state.treaties) {
      if (treaty.status !== 'active' || treaty.type !== 'mutual_defense') continue;
      if (!treaty.parties.includes(holder)) continue;

      const ally = treaty.parties.find((p) => p !== holder);
      if (!ally || attackerIds.has(ally)) continue;

      const pledged = treaty.terms.shipsPledged?.[ally] ?? 0;
      if (pledged <= 0) continue;

      // Never drawn from the system under attack: those hulls are already
      // counted among the defenders.
      const sent = drawShips(state, ally, pledged, target.id);
      if (hullsIn(sent) <= 0) continue;
      addStackAt(target, ally, sent);
      const existing = defenders.find(([id]) => id === ally);
      if (existing) existing[1] = mergeStacks(existing[1], sent);
      else defenders.push([ally, sent]);

      logEvent(
        state,
        'diplomacy',
        say`${nameOf(ally)} honours its mutual defence pact and commits ${hullsIn(sent)} {units_alt} to ${target.name}.`,
        ally,
      );
    }
  }

  /**
   * The two currencies the orbitals are settled in.
   *
   * **Weight decides who wins; tonnage decides how much burns.** A lifter has
   * no weight at all, so counting losses in weight would make it unhittable and
   * a fleet that packed transports behind its line would carry them through any
   * battle free. Weight is stated in battleship-equivalents so the exchange is
   * the arithmetic it has always been: a galaxy of nothing but battleships
   * fights exactly as it did before classes existed.
   */
  const BE = HULL_SPEC.battleship.orbitalWeight;
  const weightOfSide = (side: Iterable<ShipStack>): number =>
    [...side].reduce((n, st) => n + orbitalWeightOf(st), 0) / BE;

  let defenceForce = defenders.reduce((sum, [, st]) => sum + hullsIn(st), 0);
  defendSnapshot = new Map(defenders);

  // Registered BEFORE the first exit, which is what this being up here is for:
  // `resolveBattle` returns from ten places and the unopposed walk-in is
  // above all of them, so an officer who took an empty world was never put on
  // the board at all — left in transit, at no system, on a voyage that had
  // already ended. Every path out now goes through `finish` with the officers
  // already known.
  //
  // **Presence, not possession.** An officer commands the battle they are at, and
  // no other — before they had a location they commanded every engagement them
  // power fought, simultaneously, wherever they were. An attacker's officer is
  // the one who SAILED: they ride `order.commanderId`, exactly as their ships
  // ride `order.force`. A defender's is whoever is standing on the world.
  //
  // **As units of the fleet (item 122)** that reads more carefully. An officer
  // aboard a fleet that arrived WITHOUT attacking — a holder reinforcing, a
  // guest under basing rights — has put in and defends with everyone ashore;
  // they used to be counted on the attacking side, where a withdrawal could
  // kill them for a retreat their own power never made. An attacker's officer
  // already standing in the orbit fights with the squadron parked there, which
  // joins the attack. And every officer of a defending power standing on the
  // world is on the field, not only the first one found.
  if (officersFallWithFleet) {
    for (const o of orders) {
      if (attackerIds.has(o.factionId)) continue;
      for (const c of ridersOf(state, o)) c.atSystemId = systemId;
    }
  }
  const standingHere = (c: Commander): boolean => c.status === 'active' && c.atSystemId === systemId;
  const riders = officersFallWithFleet
    ? [
        ...orders.filter((o) => attackerIds.has(o.factionId)).flatMap((o) => ridersOf(state, o)),
        ...(squattersFight
          ? (state.commanders ?? []).filter((c) => standingHere(c) && attackerIds.has(c.factionId))
          : []),
      ]
    : orders.flatMap((o) => ridersOf(state, o));
  const defendersPresent = officersFallWithFleet
    ? (state.commanders ?? []).filter(
        (c) =>
          standingHere(c) &&
          !attackerIds.has(c.factionId) &&
          (c.factionId === holder || defenders.some(([id]) => id === c.factionId)),
      )
    : defenders
        .map(([id]) => commanderAt(state.commanders, id, systemId))
        .filter((c): c is Commander => c !== undefined);

  // Being present is what risks you; commanding is what helps. So every officer
  // on the field takes the death roll if their side is broken, while only the
  // largest contingent's applies their effects — the same rule doctrine follows,
  // so a one-ship junior partner's officer does not run the coalition.
  for (const officer of riders) onField.push({ officer, side: 'attack', lands: systemId });
  for (const officer of defendersPresent) {
    onField.push({ officer, side: 'defend', lands: systemId });
  }

  // Genuinely undefended: nobody in orbit AND nobody on the ground. An
  // unaligned world is NOT automatically this — the seed gives neutral worlds
  // garrisons of 2–5, and skipping the ground phase for them made every
  // neutral in the galaxy a free pickup whose militia you then inherited
  // intact. Unaligned means nobody speaks for it, not that nobody defends it.
  if (holder === null && defenceForce === 0 && target.garrison <= 0 && attackers.every(([id]) => conquestLine?.kind === 'red_line' && id === me && holding.has(me))) {
    // Only a power keeping its troops aboard by its own line came: it takes station.
    for (const [id, st] of attackers) land(id, st);
    for (const officer of riders) officer.atSystemId = systemId;
    const note = `${coalition} ${verb('takes', 'take')} station over ${target.name}, and lands nobody.`;
    logEvent(state, 'order', note, me);
    return { note, report: null };
  }
  if (holder === null && defenceForce === 0 && target.garrison <= 0) {
    for (const [id, st] of attackers) land(id, st);
    const takers = conquestLine?.kind === 'red_line' ? new Map([...attackShare].filter(([id]) => id !== me)) : attackShare;
    const owner = strongestBy(takers, tonsIn);
    target.controllerFactionId = owner;
    const seatNote = onWorldChangesHands(state, target, holder, 'conquest', () => mintId(state, 'ast'));
    if (seatNote) logEvent(state, 'system', seatNote, owner);
    if (worldTakesAssets) assetsGoWithWorld(state, target, owner);
    const note = `${coalition} ${verb('occupies', 'occupy')} ${target.name} unopposed; ${nameOf(owner)} takes possession.`;
    logEvent(state, 'order', note, owner);
    rounds.push({
      turn: state.turn, phase: 'ground', outcome: 'unopposed',
      attackPower: 0, defendPower: 0, assault: 0, garrison: 0, garrisonEffective: 0,
      attackers: sideOf(attackShare, attackSnapshot),
      defenders: [], note,
    });
    endState.ground = 'taken';
    return finish(note);
  }

  // Who is fighting is part of the seed, not just where and when.
  //
  // The salt was `combat:${systemId}:${turn}` — neither fleet, neither faction,
  // nor the order — so a world had a fixed lucky turn: Kalzir on turn 6 rolled a
  // 20 whoever arrived and whatever they brought. That is noticeable over a long
  // campaign with no arithmetic at all, because the same world keeps producing
  // the same kind of battle, and it makes the roll a property of the calendar
  // rather than of the engagement.
  //
  // Sorted, so it stays a function of who is present and never of the order the
  // orders happened to arrive in, and replay reproduces it exactly.
  const combatants = [...new Set([...attackerIds, ...defenders.map(([id]) => id)])].sort();
  roll = rollD20(state.turn, `combat:${systemId}:${state.turn}:${combatants.join(',')}`);
  const bestMod = (ids: string[]): number =>
    ids.length === 0
      ? 0
      : Math.max(...ids.map((id) => statModifier(effectiveStats(state, id).might)));
  let attackMod = bestMod([...attackerIds]);
  let defendMod = bestMod(defenders.map(([id]) => id));
  /** Points off a withdrawal, per side. Filled in by a `convoy` officer. */
  const convoyRelief: { attack: number; defend: number } = { attack: 0, defend: 0 };
  /** Extra weight on the opening salvo, per side. Filled in by `gunnery`. */
  const strikeBonus: { attack: number; defend: number } = { attack: 0, defend: 0 };
  /** Who to credit if that side ends up running. Reported on first use. */
  const convoyOfficer: { attack?: Commander; defend?: Commander } = {};

  // --- War ethics -------------------------------------------------------
  // Whose doctrine applies in a coalition is a real question: `bestMod` takes
  // the best modifier on each side, but a doctrine is not a stat and cannot be
  // borrowed. It is read off the LARGEST contingent, so a one-ship junior
  // partner cannot decide that nobody is allowed to retreat.
  const ethicOfFaction = (id: string | null): string | null =>
    id === null ? null : (state.factions.find((f) => f.id === id)?.warEthic ?? null);
  const largestAttacker =
    [...attackShare.entries()].sort(
      (a, b) => tonsIn(b[1]) - tonsIn(a[1]) || a[0].localeCompare(b[0]),
    )[0]?.[0] ?? null;
  const attackEthic = ethicOfFaction(largestAttacker);
  const holderEthic = ethicOfFaction(holder);

  // An opportunist avoids fair fights and is rewarded for picking unfair ones:
  // a world already stripped of its garrison, or a holder whose attention is on
  // somebody else entirely. Against a whole and undistracted defender it gets
  // nothing, which is what stops this being a flat buff.
  if (attackEthic === 'opportunist') {
    const weakened = target.garrisonMax > 0 && target.garrison * 2 < target.garrisonMax;
    const distracted =
      holder !== null && warsFor(state, holder).some((id) => !attackerIds.has(id));
    if (weakened || distracted) {
      attackMod += OPPORTUNIST_MIGHT_BONUS;
      doctrinesFired.push(
        `opportunist: +${OPPORTUNIST_MIGHT_BONUS} might for ${nameOf(largestAttacker!)} against a ${weakened ? 'weakened' : 'distracted'} ${holder ? nameOf(holder) : 'holder'}`,
      );
    }
  }
  // --- Officers ---------------------------------------------------------
  // Read off the LARGEST contingent, exactly as doctrine is, and for the same
  // reason: a one-ship junior partner's commander does not run the coalition.
  // Doctrine picks who it is (`commanderFor` is seniority by battles fought),
  // because a commander the player has to assign is a commander the four NPCs
  // never get — and a battle between two rivals looking like arithmetic is the
  // thing this was built to fix.
  const largestDefender =
    [...defenders]
      .sort((a, b) => tonsIn(b[1]) - tonsIn(a[1]) || a[0].localeCompare(b[0]))[0]?.[0] ??
    holder;
  // Seniority decides which of a power's officers commands, the same rule
  // `commanderFor` uses. Unreachable while a power holds one officer — and it
  // is exactly what recruitment makes reachable, at which point picking by
  // array order would make "who commanded" depend on the order the fleets were
  // issued in. A tie-break that costs nothing now is a bug that does not
  // happen later.
  const senior = (a: Commander, b: Commander): number =>
    b.battles - a.battles || a.id.localeCompare(b.id);
  // **A fleet's commander leads.** Where the campaign keeps fleets, the side is
  // led by the commander of its largest commanded fleet on the field; with none
  // assigned, by seniority as before — so a power that never assigns a
  // commander fights exactly as it always did.
  const leadOf = (shares: FleetShare[], pool: Commander[]): Commander | undefined => {
    for (const share of [...shares].sort((a, b) => tonsIn(b.stack) - tonsIn(a.stack))) {
      const lead = share.tag?.commanderId ? pool.find((c) => c.id === share.tag!.commanderId) : undefined;
      if (lead) return lead;
    }
    return undefined;
  };
  const attackOfficer =
    leadOf(largestAttacker ? (contributors.get(largestAttacker) ?? []) : [], riders) ??
    riders.filter((c) => c.factionId === largestAttacker).sort(senior)[0];
  const defendOfficer =
    leadOf(largestDefender ? standingShares(target, largestDefender) : [], defendersPresent) ??
    defendersPresent.filter((c) => c.factionId === largestDefender).sort(senior)[0];
  if (state.systems.some((x) => x.fleets !== undefined)) {
    leaders = { attack: attackOfficer?.name ?? null, defend: defendOfficer?.name ?? null };
  }
  // `c.battles` is the record they brought TO this engagement — `finish`
  // increments it afterwards — so an officer fights their tenth battle at the
  // standing nine wins earned them, and reads as a veteran from the eleventh.
  const officerNote = (c: Commander, what: string): void => {
    commandersFired.push(`${c.name} (${nameOf(c.factionId)}, ${veterancyLabel(c.battles)}): ${what}`);
  };
  if (attackOfficer?.archetype === 'lineofbattle') {
    const might = commanderMight(attackOfficer);
    attackMod += might;
    officerNote(attackOfficer, `+${might} might in the exchange`);
  }
  if (defendOfficer?.archetype === 'lineofbattle') {
    const might = commanderMight(defendOfficer);
    defendMod += might;
    officerNote(defendOfficer, `+${might} might in the exchange`);
  }
  defendModOut = defendMod;

  attackModOut = attackMod;

  // A retreating force loses 10–35% getting clear; bad luck costs more — and a
  // `convoy` officer is the only thing in the game that touches this number. A
  // screen changes WHICH hulls are spent getting clear, not how many; a stance
  // changes whether you run at all.
  let retreatLossPct = 10 + ((21 - roll) % 6) * 5;
  for (const [side, officer] of [
    ['attack', attackOfficer],
    ['defend', defendOfficer],
  ] as const) {
    if (officer?.archetype !== 'convoy') continue;
    // The relief is armed now, because `bleed` needs it, and REPORTED only if
    // somebody actually runs — `commandersFired` follows `doctrinesFired`'s
    // convention that a thing which changed nothing does not appear, and a
    // convoy officer in a battle nobody lost changed nothing.
    convoyRelief[side] = commanderRelief(officer);
    convoyOfficer[side] = officer;
  }
  for (const [side, officer] of [
    ['attack', attackOfficer],
    ['defend', defendOfficer],
  ] as const) {
    if (officer?.archetype !== 'gunnery') continue;
    // Only worth recording when there is a salvo to make heavier.
    const boats = side === 'attack'
      ? [...attackShare.values()]
      : defenders.map(([, st]) => st);
    if (torpedoStrike(boats) <= 0) continue;
    strikeBonus[side] = commanderStrike(officer);
    officerNote(officer, say`+${Math.round(strikeBonus[side] * 100)}% on the opening {volley}`);
  }
  /**
   * What survives a withdrawal, spending the loss order.
   *
   * In TONS, like every other loss, so a fleet of many cheap hulls does not
   * escape more lightly than the same displacement of heavy ones. A pure
   * battleship fleet bleeds exactly the hulls it always did, since its tons and
   * its hulls are the same fraction.
   *
   * **This is where a screen actually earns its keep.** The exchange band
   * destroys half a fleet or more, which no realistic escort force absorbs, but
   * a withdrawal costs 10–35% — and that a screen can cover outright, which is
   * what brings a convoy home from a battle it should not have fought.
   */
  const bleed = (stack: ShipStack, side: 'attack' | 'defend'): ShipStack => {
    const officer = convoyOfficer[side];
    if (officer) {
      officerNote(officer, `-${convoyRelief[side]}% off a withdrawal`);
      delete convoyOfficer[side];
    }
    // Floored at 5%: a withdrawal under fire is never free, however good the
    // officer running it. A relief that could reach zero would make a `convoy`
    // commander a way to retreat at no cost at all, which is the shape of thing
    // `extend_order` had to be clamped for.
    const pct = Math.max(5, retreatLossPct - convoyRelief[side]);
    return strikeStack(stack, (tonsIn(stack) * pct) / 100).left;
  };
  const notes: string[] = [];

  /**
   * The defenders break off, each to its own nearest holding. `escapeOf` is
   * what gets clear of a contingent: the single exchange bleeds the whole
   * stack, the rounds leave an uncommitted reserve intact.
   */
  const defendersFlee = (escapeOf: (id: string, present: ShipStack) => ShipStack): number => {
    let lost = 0;
    for (const [id, present] of defenders) {
      const escaped = escapeOf(id, present);
      lost += hullsIn(present) - hullsIn(escaped);
      const theirFleets = standingShares(target, id);
      setStackAt(target, id, {});
      // Its nearest world, richest first among equals (journal version 44).
      // It was the richest world anywhere, so a fleet breaking off, or paid
      // off unfought, crossed the map in one tick (bughunt 2026-12-13).
      const refuge = termsLeaveClean
        ? (() => {
            const jumps = jumpsFrom(state.systems, target.id);
            return state.systems
              .filter((x) => x.id !== target.id && x.controllerFactionId === id && jumps.has(x.id))
              .sort(
                (a, b) =>
                  jumps.get(a.id)! - jumps.get(b.id)! || b.strategicValue - a.strategicValue || a.id.localeCompare(b.id),
              )[0];
          })()
        : fleetBases(state, id).find((x) => x.id !== target.id && x.controllerFactionId === id);
      if (refuge && hullsIn(escaped) > 0) landAs(refuge, id, escaped, theirFleets);
      // They leave with their own contingent. With nowhere to run they stay in
      // orbit over a world they no longer holds, which is exactly what the
      // ships that had no refuge do.
      for (const entry of onField) {
        if (entry.side === 'defend' && entry.officer.factionId === id) {
          entry.lands = refuge?.id ?? target.id;
          escapedWith.set(entry.officer.id, refuge !== undefined && hullsIn(escaped) > 0);
        }
      }
    }
    return lost;
  };
  /** The coalition withdraws, each contingent back down its own path. */
  const attackersFallBack = (escapeOf: (order: PendingOrder) => { from: ShipStack; escaped: ShipStack }): number => {
    let lost = 0;
    for (const order of orders) {
      if (!attackerIds.has(order.factionId)) continue;
      const { from, escaped } = escapeOf(order);
      lost += hullsIn(from) - hullsIn(escaped);
      const fallback = order.path[Math.max(0, order.path.length - 2)] ?? order.originId;
      const refuge = state.systems.find((x) => x.id === fallback);
      if (refuge && hullsIn(escaped) > 0) {
        withFleet(order.factionId, order.fleet, () => addStackAt(refuge, order.factionId, escaped));
      }
      // An officer falls back down the path their own fleet took, not the
      // coalition's — one shared refuge would land them all on one world.
      for (const entry of onField) {
        if (entry.side === 'attack' && order.officers.includes(entry.officer.id)) {
          entry.lands = refuge?.id ?? order.originId;
          escapedWith.set(entry.officer.id, refuge !== undefined && hullsIn(escaped) > 0);
        }
      }
    }
    return lost;
  };

  /* ---------- The player's battles are fought in rounds ---------- */
  //
  // Journal version 40 (`docs/design-2026-12-07-combat.md`). Everything above
  // and below the fight in orbit is shared; only the orbital step differs, so
  // the two cannot drift on officers, pacts, the landing or the report.
  const player = state.playerFactionId;
  const playerSide: 'attack' | 'defend' | null = !roundedBattles
    ? null
    : attackerIds.has(player)
      ? 'attack'
      : defenders.some(([id]) => id === player)
        ? 'defend'
        : null;
  const battleId = `${systemId}:${state.turn}`;
  /**
   * Whether the player gives a side its orders: theirs is the largest
   * contingent, or their officer leads it, or every other contingent on it is
   * sworn to them by treaty. Otherwise an ally runs the side by its doctrine.
   */
  const commands = (side: 'attack' | 'defend'): boolean => {
    if (side !== playerSide) return false;
    const ids = side === 'attack' ? [...attackShare.keys()] : defenders.map(([id]) => id);
    const largest = side === 'attack' ? largestAttacker : largestDefender;
    const lead = side === 'attack' ? attackOfficer : defendOfficer;
    return largest === player || lead?.factionId === player || ids.every((id) => id === player || sworn.has(id));
  };
  commandedOf = () => (playerSide !== null && commands(playerSide) ? playerSide : null);
  const recorded = combatChoices?.[battleId];
  const chosen = recorded ? SideChoicesSchema.parse(recorded) : undefined;
  /** The player's choice where they command the side; the side's doctrine otherwise. */
  const decide = <T,>(
    side: 'attack' | 'defend',
    given: T | undefined,
    need: BattleNeed,
    fallback: () => T,
    view: (need: BattleNeed) => EngagementView,
  ): T => {
    if (!commands(side)) return fallback();
    if (given !== undefined) return given;
    if (combatInteractive) throw new BattleNeedsOrders(battleId, systemId, side, need, view(need));
    return fallback();
  };
  /** Where the battle stands, for the screen that asks the player's next choice. */
  const engagementView = (
    need: BattleNeed,
    at: {
      attack: Map<string, ShipStack | Positions>;
      defend: Map<string, ShipStack | Positions>;
      approach?: Approach;
      answer?: Answer;
      committed?: { attack: boolean; defend: boolean };
      fought?: BattleRound[];
      troops?: number;
      terms?: ParleyOffer[];
      speaker?: string | null;
      speakerFactionId?: string | null;
      holdWarning?: string | null;
    },
  ): EngagementView => {
    const contingents = (m: Map<string, ShipStack | Positions>): EngagementContingent[] =>
      [...m].map(([id, v]) => {
        const positioned = 'van' in v && 'reserve' in v && typeof v.van === 'object';
        const stack = positioned ? rejoin(v as Positions) : (v as ShipStack);
        return {
          factionId: id,
          factionName: nameOf(id),
          stack,
          ...(positioned ? { positions: v as Positions } : {}),
        };
      });
    const side = playerSide!;
    return {
      battleId,
      siteId: systemId,
      siteName: target.name,
      turn: state.turn,
      side,
      need,
      terms: at.terms ?? [],
      speaker: at.speaker ?? null,
      speakerFactionId: at.speakerFactionId ?? null,
      speech: null,
      breaks: null,
      holdWarning: at.holdWarning ?? null,
      holder,
      garrison: target.garrison,
      garrisonMax: target.garrisonMax,
      attackers: contingents(at.attack),
      defenders: contingents(at.defend),
      attackMod,
      defendMod,
      approach: at.approach ?? null,
      answer: at.answer ?? null,
      committed: at.committed ?? { attack: false, defend: false },
      rounds: at.fought ?? [],
      maxRounds: MAX_ROUNDS,
      mayWithdraw:
        side === 'attack'
          ? attackEthic !== 'crusading'
          : !(holderEthic === 'crusading' || (holder !== null && refusesToBreakOff(state, holder))),
      // Troops aboard the attack, at every stop: it read 0 until the ground
      // stop while lifters were in the orbit (bughunt 2026-12-13).
      troops:
        at.troops ??
        contingents(at.attack).reduce((n, c) => n + (holding.has(c.factionId) ? 0 : carryOf(c.stack)), 0),
      settled: [],
    };
  };

  /* ---------- The parley, before first blood ---------- */
  //
  // The other side speaks once, before anything is fired
  // (`docs/design-2026-12-07-combat.md` §3). Which terms it would take is
  // decided here, in code (`parleyOffers`); the speech is written around that
  // afterwards, so what is said and what happens cannot disagree.
  let parleySettled = false;
  if (
    playerSide !== null &&
    defenceForce > 0 &&
    weightOfSide(defenders.map(([, st]) => st)) > 0 &&
    weightOfSide(attackShare.values()) > 0
  ) {
    const enemySide = playerSide === 'attack' ? 'defend' : 'attack';
    const attackPowered = weightOfSide(attackShare.values()) * (1 + attackMod / 20);
    const defendPowered = weightOfSide(defenders.map(([, st]) => st)) * (1 + defendMod / 20);
    const enemyLeader = enemySide === 'attack' ? largestAttacker : largestDefender;
    const enemyOfficer = enemySide === 'attack' ? attackOfficer : defendOfficer;
    const enemyFaction = state.factions.find((f) => f.id === enemyLeader);
    const speaker = enemyOfficer?.name ?? (enemyFaction ? `${enemyFaction.title} of ${enemyFaction.name}` : null);
    // Paying an attacker to leave is tribute: a defender pays to be left
    // alone. Paying a defender out of its own orbit is not. (`paid_for_peace`
    // names the power that takes the money, so it is never the payer's line:
    // the Vigil's "will not accept payment to stand down" closed its own offer
    // to pay Meridian out of Torrek Anchorage, bughunt 2026-12-09.)
    const tributeLine =
      enemyLeader && playerSide === 'defend'
        ? linesCrossed(state.factions, [{ kind: 'tribute_paid', actor: player, with: [enemyLeader], opIndex: -1 }], [player])[0]
        : undefined;
    // A compulsion that bars any accommodation with the payee: the Vigil's
    // "no accommodation with pirates, smugglers or the Nars" was free to pay
    // Drajk off the field (journal version 44; bughunt 2026-12-13).
    const barred =
      termsLeaveClean && enemyLeader
        ? state.factions
            .find((f) => f.id === player)
            ?.compulsions.find((c) => c.barsPeaceWith?.includes(enemyLeader))
        : undefined;
    const payLine: { kind: 'red_line' | 'compulsion'; principle: string } | undefined =
      tributeLine ?? (barred ? { kind: 'compulsion', principle: barred.text } : undefined);
    const defenderStandsFast = holderEthic === 'crusading' || (holder !== null && refusesToBreakOff(state, holder));
    const surrenderTroops = [...attackShare.entries()].reduce((n, [id, st]) => n + (holding.has(id) ? 0 : carryOf(st)), 0);
    const offers = parleyOffers({
      side: playerSide,
      playerPower: playerSide === 'attack' ? attackPowered : defendPowered,
      enemyPower: playerSide === 'attack' ? defendPowered : attackPowered,
      enemySize:
        enemySide === 'attack'
          ? [...attackShare.values()].reduce((n, st) => n + tonsIn(st), 0)
          : defenders.reduce((n, [, st]) => n + tonsIn(st), 0),
      playerMayWithdraw: playerSide === 'attack' ? attackEthic !== 'crusading' : !defenderStandsFast,
      enemyMayWithdraw: enemySide === 'attack' ? attackEthic !== 'crusading' : !defenderStandsFast,
      enemyBreakAt: enemySide === 'defend' && holder !== null ? breakOffRatio(state, holder) : 2,
      playerPurse: state.factions.find((f) => f.id === player)?.credits ?? 0,
      payForbidden: payLine?.kind === 'red_line' ? payLine.principle : null,
      payCosts: payLine?.kind === 'compulsion' ? payLine.principle : null,
      surrender:
        playerSide === 'attack' && holder !== null && holder !== player && defenders.some(([id]) => id === holder)
          ? {
              troops: surrenderTroops * (1 + attackMod / 20),
              garrisonEffective:
                holderEthic === 'defensive' ? Math.round(target.garrison * DEFENSIVE_GARRISON_BONUS) : target.garrison,
              holderResolveMod: statModifier(effectiveStats(state, holder).resolve),
              holderCrusading: holderEthic === 'crusading',
            }
          : null,
      pricePerSize: CREDITS_PER_TON,
    });
    const settled = decide<ParleyChoice>(
      playerSide,
      chosen?.parley,
      { what: 'parley', round: 0 },
      () => ({ term: 'fight' }),
      (need) =>
        engagementView(need, {
          attack: new Map(attackShare),
          defend: new Map(defenders.map(([id]) => [id, stackAt(target, id)])),
          terms: offers,
          speaker,
          speakerFactionId: enemyLeader,
        }),
    );
    const offer = offers.find((o) => o.term === settled.term);
    // The price asked, and no more: a larger figure named was logged as paid
    // and was a gift to an enemy past every price (journal version 44).
    const paid =
      settled.term !== 'pay' ? 0 : termsLeaveClean ? (offer?.price ?? 0) : Math.max(settled.pay ?? 0, offer?.price ?? 0);
    let moved = paid;
    if (offer?.open && settled.term !== 'fight') {
      parleySettled = true;
      endState.contest = 'terms';
      endState.terms = settled.term;
      const enemyName = enemyLeader ? nameOf(enemyLeader) : 'the other side';
      const playerName = nameOf(player);
      if (settled.term === 'pay' && enemyLeader) {
        const payer = state.factions.find((f) => f.id === player)!;
        const payee = state.factions.find((f) => f.id === enemyLeader)!;
        const amount = Math.min(paid, payer.credits);
        payer.credits -= amount;
        payee.credits += amount;
        if (termsLeaveClean) moved = amount;
        if (payLine?.kind === 'compulsion') chargeCompulsion(state, player, `paid ${enemyName} to leave the field`, payLine.principle);
      }
      // Who leaves the field. Nobody has fired, so nobody is bled.
      const enemyLeaves = settled.term === 'they_withdraw' || settled.term === 'pay' || settled.term === 'surrender';
      const leaving: 'attack' | 'defend' = enemyLeaves ? enemySide : playerSide;
      const said =
        settled.term === 'pay'
          ? `${playerName} pays ${enemyName} ${moved} to leave the field over ${target.name} before a shot is fired.`
          : settled.term === 'surrender'
            ? say`${enemyName} gives ${target.name} up to ${playerName} before a shot is fired; its garrison of ${target.garrison} stands down and its {groups} withdraw.`
            : leaving === 'attack'
              ? `${coalition} ${verb('stands', 'stand')} off ${target.name} and ${verb('withdraws', 'withdraw')} without a fight.`
              : `${defenders.map(([id]) => nameOf(id)).join(' and ')} ${defenders.length > 1 ? 'withdraw' : 'withdraws'} from over ${target.name} without a fight.`;
      notes.push(said);
      if (leaving === 'defend') {
        defendersFlee((_id, present) => present);
        defenceForce = 0;
        defendSnapshot = new Map();
      } else {
        const firstOrder = new Map<string, string>();
        for (const o of orders) if (attackerIds.has(o.factionId) && !firstOrder.has(o.factionId)) firstOrder.set(o.factionId, o.id);
        attackersFallBack((order) =>
          firstOrder.get(order.factionId) === order.id
            ? { from: attackShare.get(order.factionId) ?? {}, escaped: attackShare.get(order.factionId) ?? {} }
            : { from: {}, escaped: {} },
        );
        for (const [id] of attackShare) attackShare.set(id, {});
        logEvent(state, 'order', said, attackers[0]![0]);
        return finish(said);
      }
      if (settled.term === 'surrender') {
        // A cession under the guns: the garrison changes sides intact, as a
        // signed cession's does, and the coalition takes station overhead.
        const owner = largestAttacker!;
        target.controllerFactionId = owner;
        const seatNote = onWorldChangesHands(state, target, holder, 'cession', () => mintId(state, 'ast'));
        if (seatNote) logEvent(state, 'system', seatNote, owner);
        if (worldTakesAssets) assetsGoWithWorld(state, target, owner);
        for (const [id, st] of attackShare) land(id, st);
        endState.ground = 'surrendered';
        logEvent(state, 'order', said, owner);
        return finish(said);
      }
    }
  }

  /* ---------- Phase 0: the torpedo strike ---------- */
  //
  // Boats fire before the fleets close, and this is the whole of what they do:
  // they carry no weight into the exchange at all. Both sides fire at once, so
  // a defender's boats are an ambush and not merely a slower version of the
  // attacker's.
  //
  // **This is the one effect in the battle that is superadditive**, and it is
  // why a mixed fleet can be worth more than the sum of its hulls. Damage dealt
  // here lowers what the enemy brings to the exchange, so it lowers your losses
  // there as well — where an extra battleship only ever adds its own weight.
  // No reweighting of the classes could have produced that: combat weight is a
  // sum, so weight-per-credit of any mix is a weighted average of the per-class
  // figures and can never beat the best single class.
  const strikeOn = (
    firing: ShipStack[],
    targetSide: ShipStack[],
    side: 'attack' | 'defend',
  ): { tons: number; deep: number } => ({
    // A `gunnery` officer multiplies the salvo rather than adding to it, so they
    // is worth exactly as much as the boats they have — worth a great deal to
    // Drajk, who build them, and worth nothing to a power that brought none.
    // An additive bonus would have conjured a salvo out of a fleet with no
    // torpedo boats in it at all.
    tons: torpedoStrike(firing) * (1 + strikeBonus[side]),
    deep: pastScreen(firing, targetSide),
  });

  // In a battle fought in rounds the boats fire inside the rounds, the round
  // they are engaged (journal version 43).
  if (!parleySettled && !(strikeWhenEngaged && playerSide !== null)) {
    const attackerStacks = [...attackShare.values()];
    const defenderStacks = defenders.map(([, st]) => st);
    // Nothing fires at a side with nothing in the orbit (journal version 42).
    const present = (side: ShipStack[]) => !strikeNeedsTarget || side.some((st) => tonsIn(st) > 0);
    const onDefenders = strikeOn(present(defenderStacks) ? attackerStacks : [], defenderStacks, 'attack');
    const onAttackers = strikeOn(present(attackerStacks) ? defenderStacks : [], attackerStacks, 'defend');

    if (onDefenders.tons > 0 || onAttackers.tons > 0) {
      const beforeAtk = attackHulls();
      const beforeDef = defenders.reduce((n, [id]) => n + hullsAt(target, id), 0);

      // Simultaneous: both salvos are computed against the fleets as they
      // stood, so neither side's losses reduce the fire it was already under.
      if (onDefenders.tons > 0) {
        const total = defenderStacks.reduce((n, st) => n + tonsIn(st), 0);
        for (const [id, present] of defenders) {
          if (total <= 0) break;
          const share = (onDefenders.tons * tonsIn(present)) / total;
          setStackAt(target, id, strikeStack(present, share, onDefenders.deep).left);
        }
      }
      if (onAttackers.tons > 0) {
        const total = attackerStacks.reduce((n, st) => n + tonsIn(st), 0);
        for (const [id, st] of attackShare) {
          if (total <= 0) break;
          const share = (onAttackers.tons * tonsIn(st)) / total;
          attackShare.set(id, strikeStack(st, share, onAttackers.deep).left);
        }
      }

      defenceForce = defenders.reduce((n, [id]) => n + hullsAt(target, id), 0);
      for (const [i, entry] of defenders.entries()) {
        defenders[i] = [entry[0], stackAt(target, entry[0])];
      }
      const struck = say`{Munitions} run in ahead of the {groups} over ${target.name}: ${coalition} ${verb('loses', 'lose')} ${ships(beforeAtk - attackHulls())}, the defenders lose ${beforeDef - defenceForce}.`;
      notes.push(struck);
      rounds.push({
        turn: state.turn, phase: 'strike', outcome: 'torpedo_strike',
        attackPower: Math.round(onDefenders.tons), defendPower: Math.round(onAttackers.tons),
        assault: 0, garrison: 0, garrisonEffective: 0,
        attackers: sideOf(attackShare, attackSnapshot),
        defenders: sideOf(new Map(defenders), defendSnapshot),
        note: struck,
      });
      attackSnapshot = new Map(attackShare);
      defendSnapshot = new Map(defenders);
      // A defence the salvo sinks whole was met and destroyed, though nothing
      // is left for the exchange to fight (bughunt 2026-12-08: it read as
      // uncontested, "no fleet stood in the way").
      if (beforeDef > 0 && defenceForce === 0) endState.contest = 'defender_destroyed';
    }
  }

  /* ---------- Phase 0.5: the lift phase ---------- */
  //
  // A defender's transports put their troops on the ground and are spent doing
  // it. No choice, and deliberately: a power that has brought lift to a world
  // it holds has already decided what the lift is for, and asking again would
  // be a decision with one sensible answer.
  //
  // It happens HERE, after the strike and before the exchange, because that is
  // the only window where the answer is neither free nor unreachable. Later —
  // once the orbit is lost — the transports are already dead. Earlier is the
  // same thing. And counting them at the strike while letting them survive is
  // the version that can be farmed: a defender that breaks off at two to one
  // keeps its transports, so the same six troops would "land" in every battle
  // it ever fought, forever, and the attacker would pay real lift for each of
  // them. Spending the hulls here is what closes that.
  //
  // The HOLDER's lift only. Troops from a third party's transports would be a
  // free transfer of ground forces into somebody else's garrison.
  //
  // The garrison may exceed `garrisonMax`, and that is the point: a world of
  // seven with four transports committed reads **11/7**. `GARRISON_REGROWTH`
  // only fires below the ceiling, so the excess is spent once and never grows
  // back — an emergency deployment, not a permanent fortification.
  //
  // **And only against a landing that could actually happen.** It fired on any
  // arrival, so an attacker with no transports aboard — a fleet that can
  // sterilise the orbit and take nothing — handed the defender a permanent
  // fortress for free. Measured in a playtest: an attack carrying no lift at
  // all put 60 troops into a world whose ceiling is 9, the attacker broke off,
  // and Vergesse still read **69 of 9** four turns later. The window this
  // paragraph describes is "the transports are about to be irrelevant either
  // way", and with nothing coming ashore there is no window and no decision.
  const inboundLift = [...attackShare.entries()].reduce((n, [id, st]) => n + (holding.has(id) ? 0 : (st.lifter ?? 0)), 0);
  // Not by a defender that has just left the field under terms: its
  // transports went with it (journal version 44). They landed as well, so a
  // defender paid to leave put 36 troops on a world of 9 and kept the hulls.
  if (holder !== null && (inboundLift > 0 || !landingNeedsLift) && !(termsLeaveClean && parleySettled)) {
    const held = defenders.find(([id]) => id === holder);
    const committed = held?.[1].lifter ?? 0;
    if (committed > 0) {
      const troops = committed * LIFTER_CARRY;
      target.garrison += troops;
      setStackAt(target, holder, subtractStack(stackAt(target, holder), { lifter: committed }));
      for (const entry of defenders) {
        if (entry[0] === holder) entry[1] = stackAt(target, holder);
      }
      defenceForce = defenders.reduce((n, [id]) => n + hullsAt(target, id), 0);
      const put = `${nameOf(holder)} puts ${troops} troop${troops === 1 ? '' : 's'} down from ${committed} transport${committed === 1 ? '' : 's'} over ${target.name}; the garrison stands at ${target.garrison} of ${target.garrisonMax}.`;
      notes.push(put);
      logEvent(state, 'order', put, holder);
      defendSnapshot = new Map(defenders);
    }
  }


  /* ---------- Phase 1: fleet battle ---------- */
  const attackWeight = weightOfSide(attackShare.values());
  const defendWeight = weightOfSide(defenders.map(([, st]) => st));

  /**
   * A fleet that cannot shoot cannot deny the orbitals, and cannot cover its
   * own withdrawal either.
   *
   * Without this a pure-lift squadron squatting in orbit had `defendWeight` 0,
   * which every branch below reads as "nothing to fight" — so a convoy nobody
   * could remove would block a landing forever. It is a walkover that destroys
   * them, not a no-op. Symmetric, so an invasion that arrives as transports
   * only is annihilated the same way.
   */
  if (defenceForce > 0 && defendWeight === 0 && attackWeight > 0) {
    let lost = 0;
    for (const [id, st] of defenders) {
      lost += hullsIn(st);
      setStackAt(target, id, {});
    }
    const swept = say`${defenders.map(([id]) => nameOf(id)).join(' and ')} has nothing over ${target.name} that can fight; ${lost} unarmed {units_alt} are destroyed where they lie.`;
    notes.push(swept);
    rounds.push({
      turn: state.turn, phase: 'orbital', outcome: 'defender_broke_off',
      attackPower: Math.round(attackWeight), defendPower: 0,
      assault: 0, garrison: 0, garrisonEffective: 0,
      attackers: sideOf(attackShare, attackSnapshot),
      defenders: sideOf(new Map(defenders.map(([id]) => [id, {}])), defendSnapshot),
      note: swept,
    });
    attackSnapshot = new Map(attackShare);
    defendSnapshot = new Map();
    endState.contest = 'defender_destroyed';
    defenceForce = 0;
  } else if (defenceForce > 0 && attackWeight === 0 && defendWeight > 0) {
    let lost = 0;
    for (const [id, st] of attackShare) {
      lost += hullsIn(st);
      attackShare.set(id, {});
    }
    const note = say`${coalition} ${verb('arrives', 'arrive')} over ${target.name} with nothing that can fight; ${lost} unarmed {unit_alt}${lost === 1 ? ' is' : 's are'} destroyed by its defenders.`;
    logEvent(state, 'order', note, attackers[0]![0]);
    rounds.push({
      turn: state.turn, phase: 'orbital', outcome: 'attacker_driven_off',
      attackPower: 0, defendPower: Math.round(defendWeight),
      assault: 0, garrison: 0, garrisonEffective: 0,
      attackers: sideOf(attackShare, attackSnapshot),
      defenders: sideOf(new Map(defenders), defendSnapshot),
      note,
    });
    endState.contest = 'attacker_destroyed';
    return finish(note);
  } else if (defenceForce > 0 && defendWeight > 0 && playerSide !== null) {
    const salt = `combat:${systemId}:${state.turn}:${combatants.join(',')}`;
    const attackStack = [...attackShare.values()].reduce((a, b) => mergeStacks(a, b), {} as ShipStack);
    const defendEthic = ethicOfFaction(largestDefender);
    const opening = chosen?.opening;
    const drawnUp = (need: BattleNeed): EngagementView =>
      engagementView(need, {
        attack: new Map(attackShare),
        defend: new Map(defenders.map(([id]) => [id, stackAt(target, id)])),
        // The salvo, if one ran in: its losses are on the board already.
        fought: [...rounds],
      });
    const measuredOpening = (side: 'attack' | 'defend', list: readonly string[]) => {
      const o = combatMeasure?.[side]?.opening;
      return o !== undefined && list.includes(o) ? o : undefined;
    };
    const approach = (measuredOpening('attack', APPROACHES) as Approach | undefined) ?? decide<Approach>(
      'attack',
      opening && (APPROACHES as readonly string[]).includes(opening) ? (opening as Approach) : undefined,
      { what: 'opening', round: 0 },
      () => policyApproach(attackEthic, attackStack, state.turn, salt),
      drawnUp,
    );
    const answer = (measuredOpening('defend', ANSWERS) as Answer | undefined) ?? decide<Answer>(
      'defend',
      opening && (ANSWERS as readonly string[]).includes(opening) ? (opening as Answer) : undefined,
      { what: 'opening', round: 0 },
      () => policyAnswer(defendEthic, state.turn, salt),
      drawnUp,
    );
    const aDeploy = combatMeasure?.attack
      ? (combatMeasure.attack.deployment ?? policyDeployment(approach, attackStack))
      : commands('attack') ? (chosen?.deployment ?? {}) : policyDeployment(approach, attackStack);
    const dDeploy = combatMeasure?.defend
      ? (combatMeasure.defend.deployment ?? {})
      : commands('defend') ? (chosen?.deployment ?? {}) : {};
    const defenderStands = holderEthic === 'crusading' || (holder !== null && refusesToBreakOff(state, holder));
    const attackSide: RoundSide = {
      contingents: new Map([...attackShare].map(([id, st]) => [id, deploy(st, aDeploy, approach === 'flank')])),
      mod: attackMod,
      mayWithdraw: attackEthic !== 'crusading',
      breakAt: 2,
      strikeBonus: strikeBonus.attack,
    };
    const defendSide: RoundSide = {
      contingents: new Map(defenders.map(([id]) => [id, deploy(stackAt(target, id), dDeploy, false)])),
      mod: defendMod,
      mayWithdraw: !defenderStands,
      breakAt: holder === null ? 2 : breakOffRatio(state, holder),
      strikeBonus: strikeBonus.defend,
    };
    tactics = {
      approach,
      answer,
      commanded: commands('attack') ? 'attack' : commands('defend') ? 'defend' : null,
      deployment: { attack: aDeploy, defend: dDeploy },
    };
    const hullsOf = (m: Map<string, ShipStack>): number => [...m.values()].reduce((n, st) => n + hullsIn(st), 0);
    /** A round as the report carries it, and the line it reads as. */
    const asReported = (rec: RoundRecord): BattleRound => {
      const aLost = hullsOf(rec.before.attack) - hullsOf(rec.after.attack);
      const dLost = hullsOf(rec.before.defend) - hullsOf(rec.after.defend);
      const said =
        rec.kind === 'range'
          ? (rec.attackFire > 0 && rec.defendFire > 0
              ? say`Round ${rec.round} over ${target.name}, at range: {munitions} on both sides; ${coalition} ${verb('loses', 'lose')} ${ships(aLost)}, the defenders lose ${dLost}.`
              : rec.attackFire > 0
                ? say`Round ${rec.round} over ${target.name}, at range: only the attack has {munitions} to fire; the defenders lose ${dLost}.`
                : rec.defendFire > 0
                  ? say`Round ${rec.round} over ${target.name}, at range: only the defence has {munitions} to fire; ${coalition} ${verb('loses', 'lose')} ${ships(aLost)}.`
                  : say`Round ${rec.round} over ${target.name}, at range: neither side has {munitions} to fire, and the lines do not close.`)
          : rec.kind === 'exchange'
            ? rec.strike
              ? say`Round ${rec.round} over ${target.name}, {munitions} running in first: ${coalition} ${verb('loses', 'lose')} ${ships(aLost)}, the defenders lose ${dLost}.`
              : say`Round ${rec.round} over ${target.name}: ${coalition} ${verb('loses', 'lose')} ${ships(aLost)}, the defenders lose ${dLost}.`
            : '';
      return {
        turn: state.turn,
        phase: rec.kind === 'range' ? 'strike' : 'orbital',
        outcome:
          rec.kind === 'range' ? 'torpedo_strike'
          : rec.kind === 'attacker_withdrew' ? 'attacker_driven_off'
          : rec.kind === 'defender_withdrew' ? 'defender_broke_off'
          : 'exchange',
        attackPower: Math.round(rec.attackFire),
        defendPower: Math.round(rec.defendFire),
        assault: 0, garrison: 0, garrisonEffective: 0,
        attackers: sideOf(rec.after.attack, rec.before.attack),
        defenders: sideOf(rec.after.defend, rec.before.defend),
        note: said,
        round: rec.round,
        roll: rec.roll,
        orders: rec.orders,
      };
    };
    const fought = fightRounds({
      attack: attackSide,
      defend: defendSide,
      approach,
      answer,
      salt,
      turn: state.turn,
      strikeWhenEngaged,
      ordersFor: (side, r, view, soFar) => {
        const policy = () => policyOrders(side, side === 'attack' ? attackSide : defendSide, view);
        const measured = combatMeasure?.[side];
        if (measured) return { ...policy(), ...(measured.rounds?.[r - 1] ?? {}) };
        return decide<RoundOrders>(
          side,
          chosen?.rounds[r - 1],
          { what: 'round', round: r },
          () => policyOrders(side, side === 'attack' ? attackSide : defendSide, view),
          (need) =>
            engagementView(need, {
              attack: soFar.attack,
              defend: soFar.defend,
              approach,
              answer,
              committed: soFar.committed,
              fought: [...rounds, ...soFar.rounds.map(asReported)],
            }),
        );
      },
    });
    for (const rec of fought.rounds) {
      const reported = asReported(rec);
      if (reported.note) notes.push(reported.note);
      rounds.push(reported);
    }

    // What is left goes back on the board, positions folded away.
    for (const [id, p] of fought.attack) attackShare.set(id, rejoin(p));
    for (const [i, [id]] of defenders.entries()) {
      const p = fought.defend.get(id);
      if (!p) continue;
      setStackAt(target, id, rejoin(p));
      defenders[i] = [id, stackAt(target, id)];
    }
    defenceForce = defenders.reduce((n, [id]) => n + hullsAt(target, id), 0);
    attackSnapshot = new Map(attackShare);
    defendSnapshot = new Map(defenders);

    // A withdrawal is bled on the last round's roll, and an uncommitted
    // reserve was never in the fight: it leaves whole.
    const last = fought.rounds[fought.rounds.length - 1];
    if (last) retreatLossPct = 10 + ((21 - last.roll) % 6) * 5;
    const escapeFrom = (p: Positions, committed: boolean, side: 'attack' | 'defend'): ShipStack => {
      const fighting = mergeStacks(mergeStacks(p.van, p.line), mergeStacks(p.wing, committed ? p.reserve : {}));
      return mergeStacks(bleed(fighting, side), committed ? {} : p.reserve);
    };

    /**
     * What broke off, written onto the last round: the bleed of a withdrawal
     * is taken after the round is recorded, and a round that read "lost 0"
     * beside a line saying two were lost getting clear is a report at odds
     * with itself.
     */
    const escapedOnLastRound = (side: 'attackers' | 'defenders', left: Map<string, ShipStack>): void => {
      const rec = rounds[rounds.length - 1];
      if (!rec || rec.round === undefined) return;
      for (const c of rec[side]) {
        const st = left.get(c.factionId);
        if (!st) continue;
        c.stackAfter = normaliseStack(st);
        c.after = hullsIn(st);
      }
    };

    if (fought.end === 'defender_withdrew') {
      endState.contest = 'defender_withdrew';
      const fled = new Map<string, ShipStack>();
      const lost = defendersFlee((id, present) => {
        const p = fought.defend.get(id);
        const out = p ? escapeFrom(p, fought.committed.defend, 'defend') : bleed(present, 'defend');
        fled.set(id, out);
        return out;
      });
      escapedOnLastRound('defenders', fled);
      beatenSide = 'defend';
      const broke = say`${defenders.map(([id]) => nameOf(id)).join(' and ')} ${defenders.length > 1 ? 'break' : 'breaks'} off over ${target.name}, losing ${lost} {unit_alt}${lost === 1 ? '' : 's'}.`;
      notes.push(broke);
      if (rounds.length > 0) rounds[rounds.length - 1]!.note = broke;
      defenceForce = 0;
    } else if (fought.end === 'defender_destroyed') {
      endState.contest = 'defender_destroyed';
      // Nothing left that can shoot: what is still afloat is destroyed where it lies.
      for (const [id] of defenders) setStackAt(target, id, {});
      defenceForce = 0;
      beatenSide = 'defend';
    } else if (fought.end === 'attacker_withdrew' || fought.end === 'attacker_destroyed') {
      endState.contest = fought.end;
      beatenSide = 'attack';
      // One survivor stack a power, down the path of its first voyage here.
      const firstOrder = new Map<string, string>();
      for (const o of orders) if (attackerIds.has(o.factionId) && !firstOrder.has(o.factionId)) firstOrder.set(o.factionId, o.id);
      const fellBack = new Map<string, ShipStack>();
      const lost = attackersFallBack((order) => {
        if (firstOrder.get(order.factionId) !== order.id) return { from: {}, escaped: {} };
        const p = fought.attack.get(order.factionId);
        // What was left after the rounds: their losses are in the rounds' own lines.
        const from = attackShare.get(order.factionId) ?? {};
        const escaped = !p || fought.end === 'attacker_destroyed' ? {} : escapeFrom(p, fought.committed.attack, 'attack');
        fellBack.set(order.factionId, escaped);
        return { from, escaped };
      });
      escapedOnLastRound('attackers', fellBack);
      for (const [id] of attackShare) attackShare.set(id, {});
      const note =
        fought.end === 'attacker_destroyed'
          ? say`${coalition}'s attack on ${target.name} is destroyed in {presence}${lost === 1 ? `; its last ${ships(1).replace(/^1 /, '')}, with nothing left to fight, is lost` : lost > 1 ? `; the last ${ships(lost)}, with nothing left to fight, are lost` : ''}.`
          : `${coalition}'s attack on ${target.name} breaks off, losing ${ships(lost)}.`;
      logEvent(state, 'order', `${notes.join(' ')} ${note}`.trim(), attackers[0]![0]);
      if (rounds.length > 0) rounds[rounds.length - 1]!.note = note;
      return finish(`${notes.join(' ')} ${note}`.trim());
    }
    // A stalemate leaves both in orbit: the check below finds the defenders
    // still armed and no landing is attempted.
  } else if (defenceForce > 0 && defendWeight > 0) {
    const swing = (roll - 10.5) / 22;
    const attackPower = attackWeight * (1 + attackMod / 20) * (1 + swing);
    const defendPower = defendWeight * (1 + defendMod / 20) * (1 - swing);

    // A crusading power does not break off, in either direction. It wins
    // engagements it should have fled and loses fleets it should have saved —
    // the Iron Vigil fighting for the mandate rather than for the arithmetic.
    // A holder's STANCE is its second objective: `hold` never breaks off and
    // risks the fleet to keep the world, `withdraw` leaves the moment it is
    // outmatched and keeps the fleet instead. `crusading` overrides both — that
    // doctrine has never been allowed to retreat and is not allowed to order it.
    const defenderStands = holderEthic === 'crusading' || (holder !== null && refusesToBreakOff(state, holder));
    const breakAt = holder === null ? 2 : breakOffRatio(state, holder);
    const attackerStands = attackEthic === 'crusading';

    const orbital = (outcome: BattleOutcome, note: string): void => {
      rounds.push({
        turn: state.turn, phase: 'orbital', outcome,
        attackPower: Math.round(attackPower), defendPower: Math.round(defendPower),
        assault: 0, garrison: 0, garrisonEffective: 0,
        attackers: sideOf(attackShare, attackSnapshot),
        defenders: sideOf(
          new Map(defenders.map(([id]) => [id, stackAt(target, id)])),
          defendSnapshot,
        ),
        note,
      });
      attackSnapshot = new Map(attackShare);
      defendSnapshot = new Map(defenders.map(([id]) => [id, stackAt(target, id)]));
    };
    // Only reported when it CHANGED the outcome: a crusading power that was
    // never asked to retreat did not do anything worth telling the player.
    if (defenderStands && attackPower >= defendPower * breakAt) {
      doctrinesFired.push(
        `crusading: ${nameOf(holder!)} was outmatched 2:1 and did not break off`,
      );
    }
    if (attackerStands && attackPower * 2 <= defendPower) {
      doctrinesFired.push(
        `crusading: ${nameOf(largestAttacker!)} was outmatched 2:1 and pressed the attack anyway`,
      );
    }

    if (attackPower >= defendPower * breakAt && !defenderStands) {
      const lost = defendersFlee((_id, present) => bleed(present, 'defend'));
      beatenSide = 'defend';
      const broke =
        defenders.length > 1
          ? say`${defenders.map(([id]) => nameOf(id)).join(' and ')} break off over ${target.name}, losing ${lost} {unit_alt}${lost === 1 ? '' : 's'} between them.`
          : say`${nameOf(defenders[0]![0])} breaks off over ${target.name}, losing ${lost} {unit_alt}${lost === 1 ? '' : 's'}.`;
      notes.push(broke);
      endState.contest = 'defender_withdrew';
      orbital('defender_broke_off', broke);
      defenceForce = 0;
    } else if (attackPower * 2 <= defendPower && !attackerStands) {
      // The coalition withdraws, each contingent back down its own path.
      beatenSide = 'attack';
      const lost = attackersFallBack((order) => ({ from: order.force, escaped: bleed(order.force, 'attack') }));
      for (const [id] of attackShare) attackShare.set(id, {});
      const note = `${coalition}'s attack on ${target.name} is driven off by its defenders, losing ${ships(lost)}.`;
      logEvent(state, 'order', note, attackers[0]![0]);
      endState.contest = 'attacker_withdrew';
      orbital('attacker_driven_off', note);
      return finish(note);
    } else {
      // Both sides trade around the WEAKER side's raw weight, and the roll
      // tilts which of them comes off better. Settled in
      // battleship-equivalents and then charged to each contingent as a
      // fraction of the TONNAGE it brought — which is what makes a transport
      // die alongside the line that was covering it rather than sailing
      // through the battle untouched because it has no guns.
      //
      // **The roll used to reach the defender backwards.** The exchange was
      // `min(attackPower, defendPower)`, so whichever side was weaker had its
      // own swing already baked into the figure, and dividing by that side's
      // own modifier cancelled the modifier but not the swing:
      //
      //     defenceLeft = defendWeight - defendWeight x (1 - swing)
      //                 = defendWeight x swing
      //
      // — so a natural 20 left a defender that could not break off with 42% of
      // its fleet intact and a natural 1 annihilated it. Measured live against
      // the same crusading Vigil at the same odds: roll 20 left seven
      // battleships holding the orbitals and the landing was called off; roll
      // 10 destroyed them outright. The good roll was the worse outcome, and it
      // bit hardest against `crusading` — the one doctrine that never escapes
      // this branch by breaking off.
      //
      // The swing is applied ONCE now, to a base neither side's modifier has
      // touched, in the same direction for both: it takes losses off the
      // attacker and adds them to the defender. Might then divides each side's
      // own losses, so it is counted once as well.
      const base = Math.min(attackWeight, defendWeight);
      const tilt = base * swing;
      // **Not rounded up.** `Math.ceil` here charged a whole
      // battleship-equivalent for any defence at all, however small — and the
      // classes that cannot fight carry a nominal weight precisely so that they
      // are something rather than nothing. Measured: a lone **listener**, an
      // unarmed hull of 0.01 weight, destroyed three escorts out of a ten-hull
      // fleet, and a lone escort destroyed exactly the same three, because both
      // ceil to 1. A playtest hit it through `crusading`, which never escapes
      // this branch by breaking off, but the arithmetic was never about the
      // doctrine.
      //
      // These are WEIGHTS, not hulls: the two lines below turn them into a
      // fraction of each contingent's tonnage, so a fractional loss is exactly
      // as expressible as a whole one and the rounding bought nothing. What it
      // cost was proportionality — the property this whole exchange is built
      // on, and the reason a defence of nothing should cost nothing.
      // A journal from before this was fought with the rounding, and replays so.
      const charge = exactExchange ? (x: number) => x : Math.ceil;
      const attackLeft = Math.max(0, attackWeight - charge((base - tilt) / (1 + attackMod / 20)));
      const defenceLeft = Math.max(0, defendWeight - charge((base + tilt) / (1 + defendMod / 20)));
      const hullsBeforeExchange = attackHulls();
      const defendHullsBefore = defenceForce;

      // No redirection here: the boats already fired, in the strike phase, and
      // carry nothing into the line. The exchange is the battle line's alone.
      for (const [id, st] of attackShare) {
        const lost = tonsIn(st) * (1 - attackLeft / attackWeight);
        attackShare.set(id, strikeStack(st, lost).left);
      }
      for (const [id, present] of defenders) {
        const lost = tonsIn(present) * (1 - defenceLeft / defendWeight);
        setStackAt(target, id, strikeStack(present, lost).left);
      }
      defenceForce = defenders.reduce((sum, [id]) => sum + hullsAt(target, id), 0);

      const engaged = say`{Groups} engage over ${target.name}: ${coalition} ${verb('loses', 'lose')} ${ships(hullsBeforeExchange - attackHulls())}, the defenders lose ${defendHullsBefore - defenceForce}.`;
      notes.push(engaged);
      // Recorded after the redistribution, so the per-contingent numbers are
      // the ones that actually landed on the board.
      endState.contest = 'defender_destroyed';
      orbital('exchange', engaged);
    }
  }

  // Denial is a question of guns, not of hulls: a surviving fleet that cannot
  // shoot has already been dealt with above, and one that can stops a landing.
  if (weightOfSide(defenders.map(([id]) => stackAt(target, id))) > 0) {
    for (const [id, st] of attackShare) land(id, st);
    const note = say`${notes.join(' ')} The defenders still hold the orbitals of ${target.name}; no {disembarking} is attempted.`.trim();
    logEvent(state, 'order', note, attackers[0]![0]);
    endState.contest = 'stalemate';
    if (rounds.length > 0) rounds[rounds.length - 1]!.outcome = 'no_landing';
    return finish(note);
  }

  if (attackHulls() <= 0) {
    const note = `${notes.join(' ')} ${coalition}'s force is spent over ${target.name}.`.trim();
    logEvent(state, 'order', note, attackers[0]![0]);
    endState.ground = 'force_spent';
    if (rounds.length > 0) rounds[rounds.length - 1]!.outcome = 'force_spent';
    return finish(note);
  }

  // A sweep ends here whichever way it went. There is no ground phase: the
  // holder already holds the ground, the garrison took no part, and there is
  // nothing to take. Surviving hulls put in over the world they came to clear.
  if (sweep) {
    for (const [id, st] of attackShare) land(id, st);
    const cleared = `${notes.join(' ')} ${nameOf(holder!)} clears the orbitals of ${target.name}.`.trim();
    logEvent(state, 'order', cleared, holder);
    if (rounds.length > 0) rounds[rounds.length - 1]!.outcome = 'orbit_cleared';
    return finish(cleared);
  }

  // The player's landing, where they command the attack: put the troops
  // down, or hold the orbit as a fleet sent to stand guard does.
  if (playerSide === 'attack') {
    const lift = [...attackShare.entries()].reduce((n, [id, st]) => n + (holding.has(id) ? 0 : (st.lifter ?? 0)), 0);
    if (lift > 0) {
      const ground = decide<'take' | 'hold'>(
        'attack',
        chosen?.ground,
        { what: 'ground', round: 0 },
        () => 'take',
        (need) =>
          engagementView(need, {
            attack: new Map(attackShare),
            defend: new Map(defenders.map(([id]) => [id, stackAt(target, id)])),
            approach: tactics?.approach,
            answer: tactics?.answer,
            fought: [...rounds],
            troops: [...attackShare.entries()].reduce((n, [id, st]) => n + (holding.has(id) ? 0 : carryOf(st)), 0),
            holdWarning: holdWarningFor(state, player, target, attackShare.get(player) ?? {}),
          }),
      );
      if (ground === 'hold') for (const id of attackShare.keys()) holding.add(id);
      if (tactics) tactics.ground = ground;
    }
  }
  // A compulsion against conquest lets the troops go down, and charges for it.
  if (conquestLine?.kind === 'compulsion' && !holding.has(me) && (attackShare.get(me)?.lifter ?? 0) > 0) {
    chargeCompulsion(state, me, say`put troops down on ${target.name}`, conquestLine.principle);
  }

  /* ---------- Phase 2: ground assault ---------- */
  const garrison = target.garrison;
  // A defensive power's ground is dug in: its garrison fights as though it were
  // half again its size, and costs the attacker accordingly. "Make occupation
  // cost more than it is worth" is the Arkane doctrine written as arithmetic.
  // Only the real garrison is ever destroyed — the bonus buys resistance, not
  // extra troops to kill.
  const dugIn =
    holderEthic === 'defensive' ? Math.round(garrison * DEFENSIVE_GARRISON_BONUS) : garrison;
  if (dugIn !== garrison) {
    doctrinesFired.push(
      `defensive: ${possessive(nameOf(holder!))} garrison of ${garrison} fought as ${dugIn}`,
    );
  }
  /**
   * A world is taken by the troops the lift arm puts on it.
   *
   * `attackForce` used to be every hull in the coalition, so a fleet of pure
   * warships stormed a planet by flying at it. Ground combat now counts what is
   * actually aboard, which is what gives conquest a dedicated cost and lets an
   * all-gun fleet win the orbitals and take nothing.
   */
  // A power sent to stand guard keeps its lift aboard.
  const liftersIn = (): number =>
    [...attackShare.entries()].reduce((n, [id, st]) => n + (holding.has(id) ? 0 : (st.lifter ?? 0)), 0);
  const troops = [...attackShare.entries()].reduce((n, [id, st]) => n + (holding.has(id) ? 0 : carryOf(st)), 0);
  // An `assault` officer multiplies what actually gets ashore. Attacker's only:
  // a defender has no lift phase, and the one thing an officer could do for
  // them on the ground is `DEFENSIVE_GARRISON_BONUS`, which is Arkane's whole
  // doctrine and not a commander's to duplicate.
  //
  // Reported only when there were troops to multiply, following
  // `doctrinesFired`'s convention that a thing which changed nothing does not
  // appear — an assault officer aboard a fleet carrying no lift changed nothing,
  // which is the bug the first `convoy` note shipped with.
  let assaultBonus = 0;
  if (attackOfficer?.archetype === 'assault' && troops > 0) {
    assaultBonus = commanderAssault(attackOfficer);
    officerNote(attackOfficer, `+${Math.round(assaultBonus * 100)}% troops ashore`);
  }
  const assault =
    troops * (1 + assaultBonus) * (1 + attackMod / 20) * (1 + (roll - 10.5) / 30);
  const ground = (outcome: BattleOutcome, note: string): void => {
    rounds.push({
      turn: state.turn, phase: 'ground', outcome,
      attackPower: 0, defendPower: 0,
      assault: Math.round(assault), garrison, garrisonEffective: dugIn,
      attackers: sideOf(attackShare, attackSnapshot),
      defenders: [],
      note,
    });
    attackSnapshot = new Map(attackShare);
  };

  // Won the orbitals with nothing aboard to put ashore. The world is left
  // sterilised and in the same hands, which is the cost of sending a fleet
  // that is all guns.
  if (troops <= 0) {
    for (const [id, st] of attackShare) land(id, st);
    const held = [...attackShare.entries()].some(([id, st]) => holding.has(id) && (st.lifter ?? 0) > 0);
    const note = `${notes.join(' ')} ${coalition} ${verb('commands', 'command')} the orbitals of ${target.name} and ${held ? verb('lands nobody, as ordered', 'land nobody, as ordered') : verb('has no troops aboard to land', 'have no troops aboard to land')}.`.trim();
    logEvent(state, 'order', note, attackers[0]![0]);
    endState.ground = held ? 'held' : 'no_lift';
    ground('no_lift', note);
    return finish(note);
  }

  if (assault > dugIn) {
    // The garrison is broken by troops, and the troops die with the transports
    // carrying them — so a hard-fought landing eats the lift arm and conquest
    // stays a recurring cost rather than a one-off purchase.
    //
    // An expansionist consolidates what it takes: it comes through the landing
    // with more of its lift intact, so the occupying force it leaves behind is
    // larger and conquest sticks instead of needing re-garrisoning the moment
    // the fleet moves on. The same doctrine as before, said through the
    // mechanism that now decides a garrison.
    // A garrison that is broken still kills its own strength in troops, and
    // the transports that carried them go with them.
    //
    // It was half that, mirroring the old formula — which charged half the
    // garrison in *warships*. Half a garrison of ten is five hulls, 300
    // credits; half of it in lift is one lifter, 45. Conquest came out six
    // times CHEAPER than the model it replaced, which is the opposite of "a
    // dedicated cost", and the balance harness showed it immediately: the
    // Vigil rolled Meridian down to a single world by turn 30.
    // The discount is applied to the TROOPS and converted once, not applied to
    // the converted lifter count. Halving after the conversion was a 100%
    // discount rather than the 50% it claimed: `bare` is 1 against any garrison
    // of six or fewer, and `floor(1 / 2)` is zero, so a playtester took four
    // worlds for no lift losses at all. Rounding the other way is not the fix
    // either — `ceil(1 / 2)` is 1, which is `bare`, so the doctrine would be
    // inert in the same place instead of free. Neither rounding of a one-hull
    // loss can express a half, so the halving has to happen upstream of it,
    // where the quantity is troops and the granularity is six times finer.
    const troopLosses = dugIn * (attackEthic === 'expansionist' ? EXPANSIONIST_LIFT_SHARE : 1);
    const bare = Math.ceil(dugIn / LIFTER_CARRY);
    const lifterLosses = Math.min(liftersIn(), Math.ceil(troopLosses / LIFTER_CARRY));
    if (attackEthic === 'expansionist' && lifterLosses < bare) {
      doctrinesFired.push(
        say`expansionist: ${nameOf(largestAttacker!)} consolidates, losing ${lifterLosses} {lift_units} in the {disembarking} rather than ${bare}`,
      );
    }
    spendLifters(attackShare, lifterLosses);
    // Spoils go to whoever put the most troops on the ground, not to whoever
    // brought the most ships: a partner who escorted the convoy and landed
    // nobody has not taken the world.
    const owner = strongestBy(attackShare, carryOf);
    target.controllerFactionId = owner;
    // The conquered notable stays, a foreign notable until reseated; an
    // independent world's is turned out and the seat filled for the taker.
    const seatNote = onWorldChangesHands(state, target, holder, 'conquest', () => mintId(state, 'ast'));
    if (seatNote) logEvent(state, 'system', seatNote, owner);
    // What stands on the world is taken with it: its fixtures, its cargo, the
    // prisoners held there. The fighting already priced it.
    if (worldTakesAssets) assetsGoWithWorld(state, target, owner);
    // The garrison IS the landing force. What holds the world afterwards is
    // the troops that took it, up to what the world can quarter — not a
    // fraction of the defenders, who were just destroyed.
    const landed = [...attackShare.values()].reduce((n, st) => n + carryOf(st), 0);
    target.garrison = Math.max(1, Math.min(target.garrisonMax, landed));
    // The transports that put THAT garrison ashore are spent, the same way a
    // defender's are in the lift phase. They used to be counted twice: their
    // capacity became the new garrison AND the hulls themselves were landed as
    // ships, so a conqueror kept its whole lift arm and got the troops as well.
    //
    // Only the ones the garrison actually needed. The garrison is clamped to
    // `garrisonMax`, so a fleet that brought more lift than the world can
    // quarter still has transports with their troops aboard — and consuming
    // ALL of them costs the attacker its composition decision outright:
    // measured, the best attacking fleet went from `battleship:15 escort:30
    // torpedo_boat:30 lifter:20` at 80% with a 6.1-point margin over anything
    // simpler, to a two-class `battleship:30 lifter:40` tied with the mixed
    // fleet at 69%.
    let spent = Math.ceil(target.garrison / LIFTER_CARRY);
    let ashore = 0;
    for (const [id, st] of attackShare) {
      if (spent <= 0) break;
      const take = Math.min(spent, st.lifter ?? 0);
      if (take <= 0) continue;
      attackShare.set(id, subtractStack(st, { lifter: take }));
      spent -= take;
      ashore += take;
    }
    for (const [id, st] of attackShare) land(id, st);
    // The residence falls with the world. Read off the battle's own roll, so
    // nothing new is drawn and the campaign replays exactly.
    if (takesHostages && holder !== null && holder !== owner && hostageTaken(roll)) {
      takeHostage(state, owner, holder, target, say`taken when the {node} was stormed`);
    }
    const note = say`${notes.join(' ')} ${coalition} ${verb('storms', 'storm')} ${target.name}, breaking a garrison of ${garrison} for ${lifterLosses} {lift_unit}${lifterLosses === 1 ? '' : 's'}; ${nameOf(owner)} takes possession with ${target.garrison} troop${target.garrison === 1 ? '' : 's'} ashore${ashore > 0 ? say`, spending ${ashore} more {lift_unit}${ashore === 1 ? '' : 's'} to put them there` : ''}.`.trim();
    logEvent(state, 'order', note, owner);
    endState.ground = 'taken';
    ground('world_taken', note);
    return finish(note);
  }

  const lifterLosses = Math.ceil(liftersIn() / 3);
  target.garrison = Math.max(0, garrison - Math.ceil(troops / 4));
  spendLifters(attackShare, lifterLosses);
  for (const [id, st] of attackShare) land(id, st);
  const note = say`${notes.join(' ')} ${coalition}'s {disembarking} on ${target.name} is thrown back by its garrison; ${lifterLosses} {lift_unit}${lifterLosses === 1 ? '' : 's'} lost.`.trim();
  logEvent(state, 'order', note, attackers[0]![0]);
  endState.ground = 'thrown_back';
  ground('landing_thrown_back', note);
  return finish(note);
}

/**
 * How much of a torpedo strike goes past the screen to the heaviest hulls.
 *
 * **Escorts are what answers boats**, which is the historical shape as well as
 * the mechanical one: destroyers were originally *torpedo boat destroyers*. A
 * screen matching the attacking boats ton for ton turns the strike aside
 * entirely — the tonnage still burns, but it burns off the screen instead of
 * the battle line. Half a screen turns aside half of it.
 */
function pastScreen(firing: ShipStack[], target: ShipStack[]): number {
  const boats = tonsOfClass(firing, 'torpedo_boat');
  if (boats <= 0) return 0;
  const screen = tonsOfClass(target, 'escort');
  return Math.max(0, 1 - Math.min(1, screen / boats));
}

/**
 * Take `count` lifters off a coalition, proportionally, largest remainder.
 *
 * Ground losses fall on the lift arm and nowhere else: the escorts and the
 * battle line are in orbit, and it is the landing that is being fought.
 */
function spendLifters(share: Map<string, ShipStack>, count: number): void {
  const total = [...share.values()].reduce((n, st) => n + (st.lifter ?? 0), 0);
  if (total <= 0 || count <= 0) return;
  const want = Math.min(count, total);
  const ids = [...share.keys()].filter((id) => (share.get(id)!.lifter ?? 0) > 0);
  const exact = ids.map((id) => ((share.get(id)!.lifter ?? 0) * want) / total);
  const take = exact.map((x) => Math.floor(x));
  let assigned = take.reduce((a, b) => a + b, 0);
  const order = ids
    .map((id, i) => ({ i, id, frac: exact[i]! - take[i]! }))
    .sort((a, b) => b.frac - a.frac || a.id.localeCompare(b.id));
  for (const { i, id } of order) {
    if (assigned >= want) break;
    if (take[i]! >= (share.get(id)!.lifter ?? 0)) continue;
    take[i]! += 1;
    assigned += 1;
  }
  ids.forEach((id, i) => {
    const stack = { ...share.get(id)! };
    const left = (stack.lifter ?? 0) - take[i]!;
    if (left > 0) stack.lifter = left;
    else delete stack.lifter;
    share.set(id, stack);
  });
}

/**
 * Who owns a captured world, by whichever measure the caller cares about.
 *
 * A world stormed goes to the power that landed the most troops; a world walked
 * into goes to the power that brought the most ship. Ties break on faction id
 * so replay stays exact.
 */
function strongestBy(share: Map<string, ShipStack>, weigh: (s: ShipStack) => number): string {
  return [...share.entries()].sort(
    (a, b) => weigh(b[1]) - weigh(a[1]) || a[0].localeCompare(b[0]),
  )[0]![0];
}

