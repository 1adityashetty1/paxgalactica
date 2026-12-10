import { DEFAULT_COVERT_EFFECT, FIXTURE_COST, fixtureIntegrity, type AgentMission, type Asset, type Method, type MethodAxis } from './diplomacy.js';
import { MAX_DURATION, type DurationCategory } from './duration.js';
import { archetypeFor, fixtureYieldFor } from './assets.js';
import { doneAt } from './words.js';
import { assetKindWord, assetUnit, say, slugWords, unitWord } from '../skin/lexicon.js';
import { CREDITS_PER_TON, HULL_SPEC, type HullClass } from './hulls.js';
import {
  addShipsAt,
  ledgerFor,
  type OrderEffect,
  type OrderEffectKind,
  type StarSystem,
  type WorldState,
} from './state.js';

/**
 * What a completed order actually *does*.
 *
 * Before this module, finishing a multi-turn order produced a log line and
 * nothing else. Twelve of fifteen duration categories had no reader anywhere
 * outside `duration.ts`: `garrison_raising` raised no garrison,
 * `fortification` fortified nothing, `industrial_conversion` converted
 * nothing. A player could spend five turns and real credits developing a world
 * and get a sentence in the event log — which made economic development the one
 * strategy in the game with no mechanical existence, and made `durationTurns`
 * meaningless for every category that had no other home for its effect.
 *
 * An order now carries an optional `onComplete` payload: what the programme
 * delivers, declared up front and applied by the reducer when the work lands.
 *
 * ## Why this is not "the model rewrites state, on a delay"
 *
 * A payload the model chooses freely is a model choosing its own payoff, which
 * is the exact hazard the central rule exists to prevent. Four bounds, all in
 * code, none of them guidance a prompt could be argued out of:
 *
 * 1. **The vocabulary is closed.** Four effect kinds, all of them arithmetic on
 *    a single system. Nothing here can transfer control, move credits directly,
 *    or touch another faction — `transfer_control`-class effects are not
 *    expressible, the same way they are absent from `ModelOpSchema`.
 * 2. **The category must permit the kind** (`EFFECT_CATEGORIES`). A `courier`
 *    run cannot develop a world; a one-turn `decree` cannot commission a
 *    fleet. This is the link that was missing entirely — the order's type is
 *    already its duration category, so tying the payload to the type means a
 *    development payload inherits a development category's floor and cannot
 *    land in one turn however the action is phrased.
 * 3. **Magnitude is capped** per kind (`EFFECT_CAPS`), and over-asking is
 *    trimmed with a note rather than rejected — the same trim-don't-reject
 *    shape as `billConstruction` and `subornLimit`.
 * 4. **It is paid for at issue time**, not on completion. The treasury is
 *    debited when the order goes out, so a payoff cannot exceed what the
 *    faction could actually afford to commission, and an interrupted programme
 *    has real money sunk in it. This is what makes the whole thing an
 *    *investment* rather than a wish.
 *
 * `OrderEffectSchema` itself lives in `state.ts` beside `PendingOrderSchema`,
 * with every other world-state shape. The bounds, the pricing and the
 * application live here.
 */

/* ------------------------------------------------------------------ */
/* Bounds                                                              */
/* ------------------------------------------------------------------ */

/** Most a single programme may deliver, whatever it asks for. */
export const EFFECT_CAPS: Record<OrderEffectKind, number> = {
  // Two points is a visible change to a world (14 credits/turn, and enough to
  // carry a 5-value world most of the way to hub status over two programmes)
  // without one order rewriting the economic map.
  develop_system: 2,
  raise_garrison: 5,
  // Permanent capacity, so the tightest cap. A world's defensibility should
  // move over a campaign, not over a turn.
  fortify: 3,
  commission_ships: 12,
  // A building is one building. The magnitude field means nothing here, and
  // capping it at 1 is what stops a model asking for six foundries in one
  // programme and getting a sixfold stat bonus for one price.
  found_fixture: 1,
  // A fixture is worth `MAX_ASSET_STAT` points and can lose no more, so two
  // points is a whole repair.
  repair_fixture: 2,
  // An envoy is one mission. Two points so a partial result is half of one —
  // a magnitude of one would floor back to one and deliver it whole.
  court: 2,
};

/** What putting back one point of a sabotaged fixture costs — see `EFFECT_COST`. */
export const FIXTURE_REPAIR_COST = 40;

/**
 * Credits per point of magnitude, charged when the order is issued.
 *
 * Two kinds are absent, both because a flat per-point price would be a second
 * opinion about something already priced elsewhere. `develop_system`'s payoff
 * is not a fixed quantity, so it is priced from what it is actually worth —
 * see `developmentCost`. `commission_ships` delivers hulls, and a hull is
 * billed by displacement at `CREDITS_PER_TON`, the same rate the yards charge
 * in `billConstruction`; anything else would make a construction programme a
 * cheaper shipyard than the shipyard.
 */
export const EFFECT_COST: Record<
  Exclude<OrderEffectKind, 'develop_system' | 'commission_ships'>,
  number
> = {
  // Flat, which contradicts what `develop_system` learned the hard way — and
  // the distinction is real. A point of `strategicValue` varies by 25x across
  // the board because it can tip a world into hub status; a point of a stat is
  // worth about the same to everybody, so there is no board arithmetic for a
  // per-case price to read. See `FIXTURE_COST` for the anchors.
  found_fixture: FIXTURE_COST,
  // A third of a new building per point put back, so mending a wrecked plant
  // (two points, 80) is cheaper than raising another (120) and dearer than
  // leaving a lightly damaged one alone. Sabotage costs 80 to place, so a
  // saboteur and the repair it forces are about even money.
  repair_fixture: FIXTURE_REPAIR_COST,
  // Ground troops are raised locally and normally cost nothing — passive
  // regrowth is free. What is bought here is speed, so the price is small.
  raise_garrison: 15,
  fortify: 45,
  // An embassy's keep and its gifts. Cheap beside a fleet held over a world,
  // which is the point: courting is how a power with no might to spare grows.
  court: 20,
};

/**
 * How many turns of the income it creates a development programme costs.
 *
 * This is the whole pricing model for `develop_system`, and it replaced a flat
 * per-point price that was wrong by a factor of twenty-five. The flat price was
 * set against territory income — a point of `strategicValue` pays
 * `INCOME_PER_STRATEGIC_POINT` (7) a turn — and that is indeed what an ordinary
 * point is worth. But `strategicValue` also sets route volume, and at
 * `HUB_THRESHOLD` a world *becomes a trade hub*, which opens a lane to every
 * other hub in the galaxy at once. Measured on the seed, one point is worth
 * between +7 and +209 credits a turn depending entirely on which point it is:
 *
 * ```
 * drajk  ilv-7  3->4    +7/turn      an ordinary world getting slightly better
 * ojjul   ilv-2  9->10  +13/turn      already a hub; more volume on its lanes
 * free   ark-4  6->7   +36/turn      becomes a hub, but a poorly connected one
 * merid  sek-2  6->7  +209/turn      becomes a hub in the middle of everything
 * ```
 *
 * A single price cannot serve that range: at 80 credits a point, a 30-turn
 * reinvestment run took Meridian's net income from 283 to 952 for 1,120 credits
 * of total spend — a payback under two turns, and permanent.
 *
 * So the reducer computes the marginal income of the exact development being
 * proposed, on the actual board, and charges twelve turns of it. Routes are
 * pure and derived, so this is ordinary arithmetic and replays exactly. It
 * needs no tuning constant per case, the way `subornLimit` and `successChance`
 * need none: expensive worlds are expensive because they are worth it.
 */
export const DEVELOPMENT_PAYBACK_TURNS = 12;

/**
 * Floor under a development programme, so improving a worthless backwater is
 * still a real commitment rather than free.
 */
export const MIN_DEVELOPMENT_COST = 80;

/**
 * Which order categories may carry which effect.
 *
 * The seven categories absent from every list here — `courier`, `decree`,
 * `espionage`, `counter_intelligence`, `blockade`, `commerce_raiding`,
 * `treaty_ratification` — carry no payload deliberately,
 * because their effects already live somewhere: espionage lands as
 * `deploy_agent`, ratification as `form_treaty`, and blockade and raiding are
 * read live off `pendingOrders` by `trade.ts` while they run. A payload would
 * be a second, competing mechanism for something that already works.
 */
export const EFFECT_CATEGORIES: Record<OrderEffectKind, readonly DurationCategory[]> = {
  develop_system: ['construction_infrastructure', 'industrial_conversion', 'retooling'],
  raise_garrison: ['garrison_raising', 'fortification'],
  fortify: ['fortification', 'construction_infrastructure'],
  commission_ships: ['capital_ship_construction', 'refit', 'retooling'],
  // The three categories that build things on a world, which is what a fixture
  // is. Deliberately not `fortification` — a wall is not a foundry, and
  // `fortify` is already what that category delivers.
  found_fixture: ['construction_infrastructure', 'industrial_conversion', 'retooling'],
  // Whatever can raise one can mend one.
  repair_fixture: ['construction_infrastructure', 'industrial_conversion', 'retooling'],
  // People in rooms: the one payload a political manoeuvre carries.
  court: ['political_maneuver'],
};

/**
 * The category a `commission_ships` programme is filed under, decided by the
 * hull rather than by whoever wrote the order (item 121).
 *
 * Three categories may deliver hulls, at floors of 5, 2 and 3, and nothing said
 * which a class wants: a playtest filed "commission two escorts" as
 * `capital_ship_construction` and waited five turns for them, and a battleship
 * filed as `refit` is laid down in two — the capital floor phrased around. So a
 * battleship is always capital ship construction, and anything lighter filed
 * there is a `refit`. A lighter hull in `retooling` is left alone: that is a
 * longer programme chosen on purpose, not a misfiling.
 *
 * Only re-filed, never re-estimated: the floor still clamps upward from the
 * duration the model proposed, so an estimate made deliberately long stays long.
 */
export function commissionCategory(hull: HullClass, asked: DurationCategory): DurationCategory {
  if (hull === 'battleship') return 'capital_ship_construction';
  return asked === 'capital_ship_construction' ? 'refit' : asked;
}

/** Kinds this category is allowed to deliver. Empty for the seven above. */
export function effectsAllowedFor(category: DurationCategory): OrderEffectKind[] {
  return (Object.keys(EFFECT_CATEGORIES) as OrderEffectKind[]).filter((kind) =>
    EFFECT_CATEGORIES[kind].includes(category),
  );
}

export function effectAllowedIn(kind: OrderEffectKind, category: DurationCategory): boolean {
  return EFFECT_CATEGORIES[kind].includes(category);
}

/* ------------------------------------------------------------------ */
/* Pricing                                                             */
/* ------------------------------------------------------------------ */

/** What a faction's worlds and lanes pay it, which is what development moves. */
function earningsOf(state: WorldState, factionId: string): number {
  const ledger = ledgerFor(state, factionId);
  return ledger.territory + ledger.routes;
}

/**
 * Twelve turns of the income this exact development would create.
 *
 * The hypothetical is a shallow copy with one system's value replaced —
 * `ledgerFor` only reads, so nothing here mutates the board.
 */
export function developmentCost(
  state: WorldState,
  system: StarSystem,
  factionId: string,
  points: number,
): number {
  const raised = Math.min(10, system.strategicValue + points);
  if (raised <= system.strategicValue) return MIN_DEVELOPMENT_COST;

  const hypothetical: WorldState = {
    ...state,
    systems: state.systems.map((s) =>
      s.id === system.id ? { ...s, strategicValue: raised } : s,
    ),
  };
  const gain = earningsOf(hypothetical, factionId) - earningsOf(state, factionId);
  return Math.max(MIN_DEVELOPMENT_COST, Math.round(gain * DEVELOPMENT_PAYBACK_TURNS));
}

/** The bill for a payload, on this board. */
export function priceOrderEffect(
  state: WorldState,
  system: StarSystem,
  factionId: string,
  effect: OrderEffect,
): number {
  if (effect.kind === 'develop_system') {
    return developmentCost(state, system, factionId, effect.magnitude);
  }
  // Hulls are billed by displacement, so a programme for eight escorts costs
  // what eight escorts cost — the same rate the yards charge in
  // `billConstruction`, and the reason nothing has to agree separately about
  // the price of a class.
  if (effect.kind === 'commission_ships') {
    return effect.magnitude * HULL_SPEC[effect.hull].tonnage * CREDITS_PER_TON;
  }
  return effect.magnitude * EFFECT_COST[effect.kind];
}

/* ------------------------------------------------------------------ */
/* The fifth bound: the check the action was resolved against           */
/* ------------------------------------------------------------------ */

/**
 * A payload may not deliver more than the roll earned.
 *
 * The four bounds above are all about *magnitude* — a closed vocabulary, an
 * allowed category, a cap, and a price. None of them knows whether the action
 * that carried the payload actually worked, because `applyOps` has never been
 * told the check: `OUTCOME_GUIDANCE` ("a failure emits the ops for what the
 * attempt COST and NOT the ops for the thing the player wanted") is a promise
 * made in a prompt and nowhere else.
 *
 * Seen live, as Arkane: a `fortification` action failed its `industry` check,
 * the narrative said the walls stand exactly as thick as they did that morning,
 * and the batch contained both the cost *and* the three-turn order, labelled
 * "(stalled)". That one was harmless because it carried no payload. With one it
 * would not have been — measured on the seed, a `develop_system +1` at sek-2
 * emitted in a batch the player was told was a failure crosses `HUB_THRESHOLD`
 * five turns later and takes Meridian's net income from 309 to **519,
 * permanently**, with zero rejections.
 *
 * This is the same hole as the combat leak and it runs the other way: there the
 * model fabricated losses on a failure, here it banks gains on one. The fix is
 * the same shape — the engine knows the outcome band at the moment it stages,
 * so the arithmetic is applied in code instead of asked for in a prompt.
 *
 * - **failure / critical_failure** — the payload is stripped. The order still
 *   goes out (never dropped: an attack MUST still be issued on a failure, which
 *   is the whole of the combat fix) and delivers nothing when it lands.
 * - **partial** — halved, floored, minimum 1. "A reduced result and a bill" is
 *   what a partial means, and nothing enforced the reduced half.
 * - **success / critical_success** — untouched.
 *
 * Stripping happens *before* the reducer prices the payload, so a stripped
 * payload is never charged for. That is deliberate: the price exists to bound
 * the payoff, and with no payoff there is nothing to bound — charging for a
 * commission that was never placed would invent a cost the player was never
 * quoted. What a failed attempt costs is whatever the resolution call emits for
 * it, which is the mechanism that already exists for exactly that.
 */
export const PARTIAL_PAYLOAD_DIVISOR = 2;

export interface PayloadBounding {
  ops: unknown[];
  /** One line per payload changed, in the same voice as a `billConstruction` trim. */
  notes: string[];
}

/**
 * A fixture is built on purpose, by the attribute it is made of.
 *
 * **A fixture is the one asset kind that is not a prize.** Prisoners, salvage
 * and a dossier are things an attempt *comes away with*, so they ride on
 * whatever check the attempt happened to be — but a factory is a thing a power
 * sets out to build, and nothing tied the building of one to being any good at
 * building. A successful `influence` check to charm a governor could mint a
 * foundry as a byproduct, because `create_asset` was governed only by the band.
 *
 * So a fixture is stripped unless the check behind it was against its own
 * **primary attribute** — `modifies[0]`, which is canonically ordered and
 * therefore stable. A factory takes `industry`, a university `guile`, a
 * `special_forces_command` the `might` it leads with. That is the same division
 * the rest of the game draws: the arbiter picks the stat from what the player
 * actually described, so a player who wants a fixture has to *say* they are
 * building one, and be good at it.
 *
 * **And a fixture is not half-built.** A partial delivers a reduced version of a
 * prize, which is what `quantity` is for — but a fixture is `quantity: 1` and
 * atomic, so halving it delivers a whole one. That is the shape that shipped a
 * 100% discount wearing a 50% label when a one-hull lift loss was halved, and
 * it is refused here rather than rounded.
 *
 * The seed is not bound by any of this, for the reason it is not bound by
 * "nobody declares an asset into existence": the rule governs what a *model*
 * may do, and a seeded fixtures passes through no model at all.
 */
const an = (word: string): string => (/^(?:[aeio]|u(?!ni))/i.test(word) ? 'an' : 'a');
const An = (word: string): string => (an(word) === 'an' ? 'An' : 'A');

function fixtureBuilt(kind: string, stat: string | undefined): string | null {
  const shape = archetypeFor(kind);
  if (shape === undefined || !shape.fixture) return null;
  const wants = shape.modifies?.[0];
  if (wants === undefined) return null;
  if (stat === wants) return null;
  return stat === undefined
    ? `${An(assetKindWord(shape.kind))} ${assetKindWord(shape.kind)} is built, not come by: it takes ${an(wants)} ${wants} undertaking, and nothing here tested ${wants}.`
    : `${An(assetKindWord(shape.kind))} ${assetKindWord(shape.kind)} takes ${wants}, and this was ${an(stat)} ${stat} undertaking; the fixture was not begun.`;
}

/** Work declared as its own op whose whole point is a payload (intent-ops §1). */
const PAYLOAD_WORK = new Set(['fortify', 'raise_garrison', 'develop', 'found_fixture', 'repair_fixture', 'send_envoy']);

export function boundPayloadsToOutcome(
  ops: unknown[],
  outcome: 'critical_success' | 'success' | 'partial' | 'failure' | 'critical_failure',
  /**
   * The attribute the check was made against, when there was a check. Absent
   * for a reaction, which has none — and a power cannot build a fixture in a
   * turn it never set out to. See `fixtureBuilt`.
   */
  stat?: string,
): PayloadBounding {
  // **The fixture rule runs on every band, including a clean success**, which
  // is why it sits above the early return: the question it asks is not how well
  // the attempt went but whether the attempt was the right kind of attempt.
  //
  // A fixture arrives as an `issue_order` carrying `found_fixture`, so what is
  // refused is the PAYLOAD and never the order: the rule the rest of this pass
  // follows, and the one a failed attack needs. The ground is still broken and
  // the programme still runs; it simply raises nothing.
  const builtNotes: string[] = [];
  let changed = false;
  const kept: unknown[] = [];
  for (const op of ops) {
    const o = op && typeof op === 'object' ? (op as Record<string, unknown>) : null;
    // A fixture declared as work is nothing but the fixture, so a wrong attempt
    // or a half-built one founds nothing and starts nothing.
    if (o !== null && o.op === 'found_fixture') {
      const kind = String(o.kind ?? '');
      const wrong = fixtureBuilt(kind, stat);
      if (wrong !== null) {
        builtNotes.push(wrong);
        changed = true;
        continue;
      }
      // A partial is "yes, but": a fixture is one thing, so it cannot be half
      // built, and it goes up slower instead — the longest a programme runs.
      // Leaving it unbuilt made a partial a failure that cost the action, and
      // building looked like a coin toss (playtest 2026-11-06).
      if (outcome === 'partial') {
        const had = Number(o.durationTurns ?? 0);
        if (had < MAX_DURATION) {
          builtNotes.push(
            `A partial result: the ${assetKindWord(kind)} goes up, slower — ${MAX_DURATION} turns${had > 0 ? ` rather than ${had}` : ''}.`,
          );
          kept.push({ ...o, durationTurns: MAX_DURATION });
          changed = true;
          continue;
        }
      }
    }
    kept.push(boundFixtureOrder(o, op));
  }
  function boundFixtureOrder(o: Record<string, unknown> | null, op: unknown): unknown {
    if (o === null || o.op !== 'issue_order') return op;
    const effect = o.onComplete as { kind?: unknown; fixtureKind?: unknown } | undefined;
    if (!effect || effect.kind !== 'found_fixture') return op;
    const kind = String(effect.fixtureKind ?? '');
    const wrong = fixtureBuilt(kind, stat);
    // A fixture is atomic, so a partial cannot deliver a smaller one — halving
    // a magnitude of one floors back to one, the 100%-discount-wearing-a-50%-
    // label shape. It goes up slower instead.
    if (wrong === null && outcome === 'partial') {
      changed = true;
      builtNotes.push(`A partial result: the ${assetKindWord(kind)} goes up, slower — ${MAX_DURATION} turns.`);
      return { ...o, durationTurns: Math.max(Number(o.durationTurns ?? 0), MAX_DURATION) };
    }
    const reason = wrong;
    if (reason === null) return op;
    builtNotes.push(reason);
    changed = true;
    const { onComplete: _dropped, ...rest } = o;
    return rest;
  }
  // Identity is preserved when nothing was refused: a clean success that founds
  // no fixture must hand back the array it was given, which a test pins.
  if (changed) ops = kept;

  if (outcome === 'success' || outcome === 'critical_success') return { ops, notes: builtNotes };

  const notes: string[] = [...builtNotes];
  const failed = outcome === 'failure' || outcome === 'critical_failure';

  // An open build is held to the band as work is: a partial lays down half, a
  // failure lays down nothing and costs nothing. A partial industry check
  // delivered all five battleships it was rolled for, which made the roll a
  // formality (playtest 2026-10-19, loop 2). A yard programme is work already
  // and is bounded with the payloads below.
  {
    const bounded: unknown[] = [];
    let touched = false;
    for (const op of ops) {
      const o = op && typeof op === 'object' ? (op as Record<string, unknown>) : null;
      if (o === null || o.op !== 'build_ships' || o.programme === true || typeof o.count !== 'number') {
        bounded.push(op);
        continue;
      }
      touched = true;
      const hulls = unitWord(String(o.hull ?? 'battleship'), 2);
      if (failed) {
        notes.push(say`The {works} lay down nothing: the attempt to build ${o.count} ${hulls} failed, and nothing is spent on it.`);
        continue;
      }
      const half = Math.max(1, Math.floor(o.count / 2));
      if (half < o.count) notes.push(say`A partial result: the {works} lay down ${half} ${hulls} rather than ${o.count}.`);
      bounded.push({ ...o, count: half });
    }
    if (touched) ops = bounded;
  }

  // An operative placed on a failed attempt.
  //
  // This pass bounded `onComplete` payloads and nothing else, so a
  // model-emitted `deploy_agent` sailed through on any band. Reproduced three
  // times: a **natural 1** whose narrative had the courier paraded before a
  // tribunal and the confession broadcast still landed a live, unburned asset
  // at `successChance: 56`; a failed theft granted a permanent 15/turn income
  // drain for an operation the game said bought nothing.
  //
  // `routeCovertAction` states the right rule — "a failed attempt places no
  // operative, the man was caught at the door" — but it only governs whether
  // the engine APPENDS one. On a failure it returns the model's ops untouched.
  // The guard has to live here, in the pass that already knows the band and
  // already runs on the correction batch as well as the first.
  //
  // `partial` places intact: an operative is in place or is not, so there is no
  // magnitude to halve, and a half-placed spy is not a thing the mechanic can
  // express.
  // A PRIZE THE ATTEMPT DID NOT WIN.
  //
  // An asset is the payoff of an attempt, so it is bounded by the attempt's
  // outcome exactly as an `onComplete` payload is: stripped on a failure,
  // halved on a partial. Narrating survivors brought back from a sweep that
  // went badly is the same error as narrating a battle the fleet did not fight.
  //
  // Halved rather than dropped on a partial because an asset HAS a magnitude —
  // unlike an operative, who is placed or is not. Twenty crews off a sweep that
  // half-worked is a reduced result and a bill, which is what `partial` means.
  //
  // Built by pushing rather than by mapping to a sentinel and filtering it out:
  // `null` is a legitimate entry in this array — the pass runs on raw model
  // output and a test passes one through deliberately — so any sentinel that
  // could also be real data drops somebody else's op.
  const assetBounded: unknown[] = [];
  let droppedAPrize = false;
  for (const op of ops) {
    const o = op && typeof op === 'object' ? (op as Record<string, unknown>) : null;
    if (o === null || o.op !== 'create_asset') {
      assetBounded.push(op);
      continue;
    }
    if (failed) {
      droppedAPrize = true;
      continue;
    }
    const had = Number(o.quantity ?? 1);
    const left = Math.max(1, Math.floor(had / 2));
    if (left !== had) {
      notes.push(
        `A partial result brings back ${left} ${String(o.unit ?? 'of it')} rather than ${had}.`,
      );
    }
    assetBounded.push({ ...o, quantity: left });
  }
  if (droppedAPrize) notes.push('The attempt failed, so it came back with nothing.');
  ops = assetBounded;

  const withoutFailedAgents = failed
    ? ops.filter((op) => {
        const isAgent =
          !!op && typeof op === 'object' && (op as { op?: unknown }).op === 'deploy_agent';
        if (isAgent) {
          notes.push(
            say`The attempt failed, so nobody was placed: the {operative} never reached their posting, and the fee bought nothing.`,
          );
        }
        return !isAgent;
      })
    : ops;

  // Work declared as its own op is nothing but its payload, so a failure starts
  // nothing — where an `issue_order` stripped of its payload ran its course and
  // completed doing nothing, which is the shape intent-ops §1 exists to end. A
  // move, a blockade, a raid and a sweep carry no payload and still go out: a
  // failed attack must still be issued.
  const workBounded: unknown[] = [];
  let strippedWork = false;
  for (const op of withoutFailedAgents) {
    const o = op && typeof op === 'object' ? (op as Record<string, unknown>) : null;
    const programme = o?.op === 'build_ships' && o.programme === true;
    if (o === null || (!PAYLOAD_WORK.has(String(o.op)) && !programme)) {
      workBounded.push(op);
      continue;
    }
    // A label is a name the writer gave the work, quoted; the op is a kind of it.
    const what = o.label ? `"${String(o.label)}"` : `the ${slugWords(String(o.op))}`;
    if (failed) {
      notes.push(`The attempt failed, so ${what} was never started and nothing was paid for it.`);
      strippedWork = true;
      continue;
    }
    const field = programme ? 'count' : 'magnitude';
    const had = Number(o[field] ?? 1);
    const reduced = Math.max(1, Math.floor(had / PARTIAL_PAYLOAD_DIVISOR));
    if (reduced !== had) notes.push(`A partial result: ${what} delivers ${reduced} rather than ${had}.`);
    workBounded.push(reduced === had ? op : { ...o, [field]: reduced });
  }

  // Nor is it paid for by a charge written beside it. A failed arsenal was
  // narrated as "the 120 credits committed are lost" and written as a spend of
  // the fixture's price (playtest 2026-11-06): when the declaration was
  // nothing but the work, a failure costs the action and nothing more.
  const opName = (op: unknown) => String((op as { op?: unknown } | null)?.op ?? '');
  const onlySpendsLeft =
    strippedWork && workBounded.some((op) => opName(op) === 'spend') && workBounded.every((op) => ['spend', 'log_narrative'].includes(opName(op)));
  const unpaid = onlySpendsLeft ? workBounded.filter((op) => opName(op) !== 'spend') : workBounded;

  const bounded = unpaid.map((op) => {
    if (!op || typeof op !== 'object') return op;
    const o = op as Record<string, unknown>;
    if (o.op !== 'issue_order') return op;
    const effect = o.onComplete as OrderEffect | undefined;
    if (!effect || typeof effect !== 'object' || typeof effect.magnitude !== 'number') return op;

    if (failed) {
      const { onComplete: _dropped, ...rest } = o;
      notes.push(
        `The attempt failed, so the ${String(o.label ?? 'order')} was issued without its programme: ${describeOrderEffect(effect)} is not commissioned and nothing is delivered on completion.`,
      );
      return rest;
    }

    const reduced = Math.max(1, Math.floor(effect.magnitude / PARTIAL_PAYLOAD_DIVISOR));
    if (reduced === effect.magnitude) return op;
    notes.push(
      `A partial result: ${String(o.label ?? 'the order')} delivers ${describeOrderEffect({ ...effect, magnitude: reduced })} rather than ${describeOrderEffect(effect)}.`,
    );
    return { ...o, onComplete: { ...effect, magnitude: reduced } };
  });

  return { ops: bounded, notes };
}

export interface EffectTrim {
  effect: OrderEffect;
  /** What it costs, already computed against this board. */
  cost: number;
  /** Set when the magnitude was reduced, so the reducer can say why. */
  from?: number;
  reason?: 'cap' | 'affordability';
}

/**
 * Trim to the per-kind cap and then to what the treasury can actually pay.
 *
 * Walked down a point at a time rather than divided, because `develop_system`
 * is not priced linearly — the second point of a development can cost many
 * times the first if it is the one that crosses into hub status. Returns `null`
 * only when even a single point is unaffordable, the one case where there is
 * nothing to deliver and a rejection is the honest answer.
 */
export function trimOrderEffect(
  state: WorldState,
  system: StarSystem,
  factionId: string,
  effect: OrderEffect,
  credits: number,
): EffectTrim | null {
  const cap = EFFECT_CAPS[effect.kind];
  let magnitude = Math.min(effect.magnitude, cap);
  let reason: EffectTrim['reason'] = magnitude < effect.magnitude ? 'cap' : undefined;

  while (magnitude >= 1) {
    const cost = priceOrderEffect(state, system, factionId, { ...effect, magnitude });
    if (cost <= credits) {
      return {
        effect: { ...effect, magnitude },
        cost,
        ...(magnitude < effect.magnitude ? { from: effect.magnitude, reason } : {}),
      };
    }
    magnitude -= 1;
    reason = 'affordability';
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Description                                                         */
/* ------------------------------------------------------------------ */

/** One clause, for the orders panel, the model's state document and notes. */
export function describeOrderEffect(effect: OrderEffect): string {
  const n = effect.magnitude;
  switch (effect.kind) {
    case 'develop_system':
      return `+${n} strategic value`;
    case 'raise_garrison':
      return `+${n} garrison`;
    case 'fortify':
      return `+${n} garrison capacity`;
    case 'commission_ships':
      return `${n} new ${unitWord(effect.hull, n)}`;
    case 'found_fixture':
      return `a ${assetKindWord(effect.fixtureKind) || 'fixture'}`;
    case 'repair_fixture':
      return `${n} point${n === 1 ? '' : 's'} of repair to ${effect.fixtureKind ? `the ${assetKindWord(effect.fixtureKind)}` : 'a damaged fixture'}`;
    case 'court':
      return n >= 2 ? 'an envoy' : 'half an envoy';
  }
}

/**
 * The fixture a repair programme mends: the one it names, or the most damaged
 * standing on the world. `undefined` when there is nothing to mend.
 */
export function fixtureToRepair(standing: readonly Asset[], kind: string): Asset | undefined {
  return standing
    .filter((a) => (a.damage ?? 0) > 0 && (kind === '' || a.kind === kind))
    .sort((a, b) => (b.damage ?? 0) - (a.damage ?? 0) || a.id.localeCompare(b.id))[0];
}

/* ------------------------------------------------------------------ */
/* Application                                                         */
/* ------------------------------------------------------------------ */

export interface EffectOutcome {
  /** A sentence for the event log, the notes and the turn report. */
  note: string;
  /** False when the programme delivered nothing at all. */
  delivered: boolean;
  /**
   * A fixture to stand on the world, for `found_fixture`.
   *
   * Returned rather than pushed, because minting an id needs the whole world
   * and this function is handed one system — the reducer mints it, checks the
   * slot is still free, and stands it up. A draft rather than an `Asset` so
   * nothing here has to invent the id the reducer owns.
   */
  fixture?: Omit<Asset, 'id'>;
}

/**
 * Apply a completed programme to the world.
 *
 * Called only from the order-completion pass in `tickTurn`, never through
 * `applyOps`, so it cannot be reached by a model op and its hull deliveries are
 * not double-charged by `billConstruction` (which is a post-pass over an
 * `applyOps` batch and never sees this).
 *
 * The split on ownership is deliberate. Concrete and orbital yards are physical
 * and stay where they were poured, so a world that changed hands mid-programme
 * still gets its infrastructure — and whoever holds it now gets the benefit,
 * which is a real risk worth taking on. Levies and crews are people who
 * answered a specific summons: lose the world and there is nobody left to
 * muster.
 */
export function applyOrderEffect(
  system: StarSystem,
  factionId: string,
  effect: OrderEffect,
  label: string,
  /** The fixtures standing on `system`, for `repair_fixture`, which mends one in place. */
  standing: readonly Asset[] = [],
): EffectOutcome {
  const holder = system.controllerFactionId;
  const stillOurs = holder === factionId;

  switch (effect.kind) {
    case 'develop_system': {
      const before = system.strategicValue;
      system.strategicValue = Math.min(10, before + effect.magnitude);
      const gained = system.strategicValue - before;
      if (gained <= 0) {
        return {
          note: say`${doneAt(label, system.name)}, but the {node} is already developed as far as it can be (strategic value ${before}).`,
          delivered: false,
        };
      }
      const whose = stillOurs
        ? ''
        : holder
          ? say` The works now serve ${holder}, who holds the {node}.`
          : say` The {node} answers to nobody now, and the works serve whoever comes for it.`;
      return {
        note: `${doneAt(label, system.name)}: strategic value ${before} -> ${system.strategicValue}.${whose}`,
        delivered: true,
      };
    }

    case 'fortify': {
      const before = system.garrisonMax;
      system.garrisonMax = before + effect.magnitude;
      const whose = stillOurs
        ? ''
        : ` The works stand, and they defend ${holder ?? say`whoever takes the {node} next`}.`;
      return {
        note: `${doneAt(label, system.name)}: garrison capacity ${before} -> ${system.garrisonMax}.${whose}`,
        delivered: true,
      };
    }

    case 'raise_garrison': {
      if (!stillOurs) {
        return {
          note: say`${doneAt(label, system.name)}, but the {node} has changed hands and the levy dispersed.`,
          delivered: false,
        };
      }
      const before = system.garrison;
      system.garrison = Math.min(system.garrisonMax, before + effect.magnitude);
      const gained = system.garrison - before;
      if (gained <= 0) {
        return {
          note: `${doneAt(label, system.name)}, but its barracks are already full (${before}/${system.garrisonMax}).`,
          delivered: false,
        };
      }
      return {
        note: `${doneAt(label, system.name)}: garrison ${before} -> ${system.garrison}.`,
        delivered: true,
      };
    }

    case 'commission_ships': {
      if (!stillOurs) {
        return {
          note: say`${doneAt(label, system.name)}, but the {works} were lost with the {node} and the {units} with them.`,
          delivered: false,
        };
      }
      addShipsAt(system, factionId, effect.magnitude, effect.hull);
      return {
        note: `${doneAt(label, system.name)}: ${describeOrderEffect(effect)} commissioned.`,
        delivered: true,
      };
    }

    case 'repair_fixture': {
      // A ground improvement, so it lands for whoever holds the world now —
      // the rule `found_fixture` follows, for its reason.
      const mend = fixtureToRepair(standing, effect.fixtureKind);
      if (!mend) {
        return {
          note: `${doneAt(label, system.name)}, but there was nothing left there to repair.`,
          delivered: false,
        };
      }
      const before = mend.damage ?? 0;
      const after = Math.max(0, before - effect.magnitude);
      if (after === 0) delete mend.damage;
      else mend.damage = after;
      const whole = fixtureIntegrity(mend);
      return {
        note: `${doneAt(label, system.name)}: the ${assetKindWord(mend.kind)} is ${after === 0 ? 'whole again' : `back to ${whole - after} of ${whole}`}.`,
        delivered: true,
      };
    }

    case 'found_fixture': {
      // A ground improvement, so it LANDS whoever now holds the world — the
      // rule `develop_system` and `fortify` already follow. A plant does not
      // care whose flag is over it, and a power that loses a world mid-build
      // has built its conqueror a factory. That is the risk of building on
      // ground you might not keep, and it is what makes a programme under way
      // a thing worth raiding.
      const shape = archetypeFor(effect.fixtureKind);
      const yielded = shape ? fixtureYieldFor(shape) : null;
      if (!shape || !yielded) {
        return {
          note: `${doneAt(label, system.name)}, but nothing called a ${effect.fixtureKind} could be raised there.`,
          delivered: false,
        };
      }
      if (holder === null) {
        return {
          note: say`${doneAt(label, system.name)}, but the {node} has fallen out of anyone's hands and the ${assetKindWord(shape.kind)} stands empty.`,
          delivered: false,
        };
      }
      const whose = stillOurs
        ? ''
        : say` It serves the power that holds the {node} now.`;
      return {
        note: `${doneAt(label, system.name)}: ${describeOrderEffect(effect)} stands.${whose}`,
        delivered: true,
        fixture: {
          kind: shape.kind,
          text: `${assetKindWord(shape.kind)} at ${system.name}`,
          heldBy: holder,
          quantity: 1,
          unit: assetUnit(shape.kind),
          divisible: false,
          valuePerUnit: {},
          speculative: false,
          valueRange: {},
          uses: null,
          atSystemId: system.id,
          portable: false,
          yield: yielded,
          acquiredTurn: 0,
          commanderId: null,
          agentId: null,
        },
      };
    }

    case 'court':
      // Moving regard needs the whole board — the sender's influence is read
      // off `effectiveStats` — so the tick lands an envoy itself, before it
      // ever reaches here. See `envoyRegard`.
      return { note: `${doneAt(label, system.name)}.`, delivered: false };
  }
}

/* ------------------------------------------------------------------ */
/* Covert action: one act, one mechanism                                */
/* ------------------------------------------------------------------ */

/**
 * Route a declared covert action into the agent mechanic.
 *
 * The same act had two routes with uncoordinated prices. A **deployed**
 * assassination costs 150 credits, counts against the cap, is spent after one
 * attempt, is caught about 45% of the time, and costs the target 35 disposition
 * undetected or 40 exposed — all of that in code. A **declared** "assassinate
 * their raid captain" was priced as an ordinary `guile` check and the resolution
 * call then invented the consequences: measured live, −15 with the victim and
 * −6 with an onlooker, for no credits, against no cap, with no exposure roll.
 * The cheaper route was the one a player reaches by typing a sentence.
 *
 * So a covert declaration now *becomes* a deployment. The arbiter names the
 * mission and the place; if the resolution call did not emit the
 * `deploy_agent` itself, one is appended here from that ruling. There is then
 * exactly one path: charged by `AGENT_COST`, held to `maxAgentsFor`, resolved
 * on the tick against the same seeded d20, exposed on the same ladder.
 *
 * **Only on an outcome that placed something.** A failed attempt places no
 * operative — the man was caught at the door — so nothing is appended and
 * whatever the resolution call emitted for the cost stands. That is the same
 * rule `boundPayloadsToOutcome` applies to a works payload, for the same reason.
 */
export interface CovertRouting {
  ops: unknown[];
  notes: string[];
}

export function routeCovertAction(
  ops: unknown[],
  outcome: 'critical_success' | 'success' | 'partial' | 'failure' | 'critical_failure',
  /**
   * Every operation the arbiter named. A LIST because a declaration routinely
   * contains more than one: an order carrying an assassination and a theft used
   * to produce a single `deploy_agent` and a `log_narrative` promising the
   * other "will come on a later tick", which never came.
   */
  covert:
    | readonly {
        mission: AgentMission;
        systemId: string;
        target?: string;
        method?: Method;
        agent?: string;
        rider?: { mission: string; target?: string; towardFactionId?: string };
      }[]
    | null
    | undefined,
  actor: string,
  /** Groundwork the arbiter ruled on: laid as `lay_groundwork` unless already emitted. */
  groundwork: readonly { agent?: string; systemId: string; text: string; axis: MethodAxis; target?: string }[] = [],
): CovertRouting {
  if ((!covert || covert.length === 0) && groundwork.length === 0) return { ops, notes: [] };
  // A failure places nobody. The attempt still cost whatever it cost.
  if (outcome === 'failure' || outcome === 'critical_failure') return { ops, notes: [] };
  covert ??= [];

  // The method the arbiter scored rides on the deployment it describes, whoever
  // wrote that op: matched on mission and place, never overwriting one given.
  // So do the operative it named and the rider it allowed.
  const ruledAt = new Map(covert.map((c) => [`${c.mission}@${c.systemId}`, c]));
  if (covert.some((c) => c.method || c.rider || c.agent)) {
    let changed = false;
    const next = ops.map((op) => {
      const o = op as { op?: string; mission?: string; systemId?: string; method?: unknown; rider?: unknown; agent?: unknown } | null;
      if (!o || o.op !== 'deploy_agent') return op;
      const c = ruledAt.get(`${o.mission}@${o.systemId}`);
      if (!c) return op;
      const add = {
        ...(c.method && o.method === undefined ? { method: c.method } : {}),
        ...(c.rider && o.rider === undefined ? { rider: c.rider } : {}),
        ...(c.agent && (o.agent === undefined || o.agent === null) ? { agent: c.agent } : {}),
      };
      if (Object.keys(add).length === 0) return op;
      changed = true;
      return { ...o, ...add };
    });
    if (changed) ops = next;
  }

  // Groundwork, unless the resolution call laid it itself.
  const laid = new Set(
    ops
      .filter((op) => (op as { op?: string } | null)?.op === 'lay_groundwork')
      .map((op) => (op as { systemId: string }).systemId),
  );
  const ground = groundwork
    .filter((g) => !laid.has(g.systemId))
    .map((g) => ({
      op: 'lay_groundwork',
      agent: g.agent ?? null,
      systemId: g.systemId,
      text: g.text,
      axis: g.axis,
      ...(g.target ? { target: g.target } : {}),
    }));
  if (ground.length > 0) ops = [...ops, ...ground];

  // Whatever the resolution call placed itself is honoured, and only the
  // operations it did NOT cover are added — matched on mission and place, so a
  // batch that already deployed the assassin still gets its thief.
  const placed = new Set(
    ops
      .filter(
        (op): op is { op: string; mission: string; systemId: string } =>
          !!op &&
          typeof op === 'object' &&
          (op as { op?: unknown }).op === 'deploy_agent',
      )
      .map((op) => `${op.mission}@${op.systemId}`),
  );

  const added = covert.filter((c) => !placed.has(`${c.mission}@${c.systemId}`));
  if (added.length === 0) return { ops, notes: [] };

  return {
    ops: [
      ...ops,
      ...added.map((c) => ({
        op: 'deploy_agent',
        ownerFactionId: actor,
        systemId: c.systemId,
        mission: c.mission,
        // A larceny's target is the THING, by the name the player used; the
        // reducer matches it against what is held on that world.
        effect:
          c.mission === 'larceny' && c.target
            ? { kind: 'steal', assetId: c.target, copy: false }
            : c.mission === 'discord' && c.target
              ? { kind: 'discord', towardFactionId: c.target, perTurn: 1 }
              : DEFAULT_COVERT_EFFECT[c.mission],
        cover: 'placed by a covert operation the arbiter ruled on',
        ...(c.method ? { method: c.method } : {}),
        ...(c.agent ? { agent: c.agent } : {}),
        ...(c.rider ? { rider: c.rider } : {}),
        // Carried through as the player wrote it; `resolveCommander` in the
        // reducer turns it into an id. Dropping it here was how a routed
        // assassination came out aimed at nobody in particular.
        targetCommanderId: c.mission === 'larceny' || c.mission === 'discord' ? null : (c.target ?? null),
        // A notable can be the mark too — courted, turned or killed. The
        // reducer tries the name against the notables seated there first.
        ...(c.target &&
        (c.mission === 'seduction' || c.mission === 'subversion' || c.mission === 'assassination' || c.mission === 'kidnapping')
          ? { targetNotable: c.target }
          : {}),
      })),
    ],
    notes: added.map(
      (c) =>
        say`Covert work is run by {operatives}: a ${c.mission} agent was placed at ${c.systemId}, charged and capped like any other. It resolves on the tick.`,
    ),
  };
}
