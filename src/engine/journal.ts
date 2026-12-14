import { z } from 'zod';
import { applyOps, tickTurn, type LegacyRules, type TurnReport } from '../domain/reducer.js';
import { OP_PATHS_LIST } from '../domain/ops.js';
import { WorldStateSchema, type WorldState } from '../domain/state.js';
import { createSeedState } from '../seed/scenario.js';
import { RimEventKindSchema, type RimEventKind } from '../domain/events.js';
import { primeRimSandbox } from '../domain/pulse.js';
import { SideChoicesSchema } from '../domain/battle-rounds.js';

/**
 * The ops journal. Everything that ever changed the world is recorded here as
 * the op list that changed it, so a campaign can be rebuilt from turn 0 by
 * replaying the reducer — with no model calls at all.
 *
 * That is what makes prompt changes evaluable: replay an existing campaign to
 * reproduce the exact state a prompt produced, rather than trying to remember
 * what the old prompt used to do.
 */

/** Bumped when a change would otherwise make an older journal replay differently. */
export const JOURNAL_VERSION = 44;

export const JournalEntrySchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('seed'),
    playerFactionId: z.string(),
    /**
     * How long this campaign runs, chosen once when it is created.
     *
     * It lives on the seed entry rather than on `WorldState` for the same
     * reason `ACTION_POINTS_PER_TURN` does not: it is a rule about this
     * campaign, not a fact about the galaxy — no faction can read it and
     * nothing in the reducer depends on it. Unlike action points it must
     * survive a save and a replay, and the seed entry is the one place that is
     * written once and never again.
     *
     * **Optional, so a journal written before endings existed loads as
     * endless** rather than retroactively acquiring a deadline it was never
     * played under.
     */
    maxTurns: z.number().int().min(10).max(100).optional(),
    /**
     * A sandbox campaign (item 124): only this random event, every turn, on a
     * board set up so it can happen to the player. For looking at an event, not
     * for playing. On the seed entry for `maxTurns`'s reason — a rule of this
     * campaign that has to survive a save and a replay.
     */
    sandboxEvent: RimEventKindSchema.optional(),
  }),
  z.object({
    kind: z.literal('ops'),
    /**
     * 'model' ops are subject to the reducer-only guards; 'engine' ops are not.
     * 'extraction' is the diplomacy pass, and is the only model-driven source
     * that may `form_treaty` — a treaty needs the other party's consent, and a
     * transcript is where consent is established.
     *
     * Journals written before `extraction` existed replay unchanged: they
     * recorded diplomacy ops as 'model', which at the time could legally carry
     * a treaty, so replaying them reproduces what actually happened rather than
     * retroactively rejecting it.
     */
    source: z.enum(['model', 'engine', 'extraction', 'cheat']),
    /**
     * Which writer: the player's declaration, an NPC's reaction, a bot, an
     * accord, the engine or the cheat menu (`OP_PATHS`). Absent before journal
     * version 25, and an entry without it is checked against no path.
     */
    path: z.enum(OP_PATHS_LIST).optional(),
    label: z.string(),
    ops: z.array(z.unknown()),
    /**
     * Which faction emitted these ops. Optional so journals written before
     * actor-aware guards existed still replay — without it the suborn guard
     * simply does not apply, which reproduces what actually happened rather
     * than retroactively rejecting it.
     */
    actor: z.string().optional(),
  }),
  z.object({
    kind: z.literal('tick'),
    /**
     * The player's choices in the battles this tick fought in rounds, by
     * battle id (`<system>:<turn>`). Absent when there were none: every other
     * side's choices are its doctrine's, which replay derives again.
     */
    battles: z.record(z.string(), SideChoicesSchema).optional(),
  }),
]);
export type JournalEntry = z.infer<typeof JournalEntrySchema>;

/**
 * Every journal version that still loads. Exported because `SaveFileSchema`
 * restated it and duly drifted: bumping the version here left a save carrying
 * one unparseable, so the campaign that wrote it would not load. One
 * definition, two readers.
 */
export const JournalVersionSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
  z.literal(8),
  z.literal(9),
  z.literal(10),
  z.literal(11),
  z.literal(12),
  z.literal(13),
  z.literal(14),
  z.literal(15),
  z.literal(16),
  z.literal(17),
  z.literal(18),
  z.literal(19),
  z.literal(20),
  z.literal(21),
  z.literal(22),
  z.literal(23),
  z.literal(24),
  z.literal(25),
  z.literal(26),
  z.literal(27),
  z.literal(28),
  z.literal(29),
  z.literal(30),
  z.literal(31),
  z.literal(32),
  z.literal(33),
  z.literal(34),
  z.literal(35),
  z.literal(36),
  z.literal(37),
  z.literal(38),
  z.literal(39),
  z.literal(40),
  z.literal(41),
  z.literal(42),
  z.literal(43),
  z.literal(44),
]);

export const JournalSchema = z.object({
  /**
   * 1 — written before `form_treaty` required the `extraction` source, so its
   *     diplomacy batches are recorded as `model` and must still replay as they
   *     originally ran. See `replay`.
   * 2 — written before a batch was atomic, so its batches really did apply in
   *     part and must replay that way.
   * 3 — written before an unaffordable order's surplus was cut out of the
   *     batch's own gain, so its overbuys really did eat the standing fleet.
   * 4 — written before a treaty paid goodwill on signature and before walking
   *     away from a two-party commitment cost anything, so its dispositions are
   *     what those powers actually believed.
   * 5 — written before `industry` capped what a faction's yards could lay down
   *     in one batch, so its fleets grew at whatever rate credits allowed.
   * 6 — written before the rules ported from the unmerged `no-star-wars`
   *     branch: standing moved by what a power does with a captured person,
   *     narrated disposition bounded and needing the actor, officers dealt and
   *     drawn from four schools, freighters and listeners in the opening fleets,
   *     engine notes private to their power, officers named by name, reach to
   *     interrupt a rival, four battle rules, self-credits needing a payer, and
   *     spoils needing presence. Each is its own `LegacyRules` flag.
   * 7 — written before an officer was a unit of the fleet: one officer per
   *     order, a roll to die on any defeat, and names unique only by luck.
   * 8 — written before a treaty's standing scaled with the signer's influence.
   *     (The rally of the same change is not pinned; see `LegacyRules`.)
   * 9 — written before the Rim moved on its own: no random events in the
   *     tick, and no record of who last fought whom.
   * 10 — written before a ship programme's category followed its hull, so
   *     escorts filed as capital construction took five turns to build;
   *     before an overbuy's trim could tell a moved hull from a new one;
   *     before the Confederacy was lucky; when a world carried one
   *     fixture; and when an operative was recruited and placed in one step.
   * 11 — written before a war-ending peace left a truce, before a power's
   *     span of control charged dissent, and before powers made goods and
   *     held promissory notes.
   * 12 — written before forgiving a debt left the debtor owing a favour, and
   *     before a watcher at work could dig up its host's secrets.
   * 13 — written before dirty work built heat and the Rim answered a
   *     notorious power.
   * 14 — written before a trade lane's traffic divided across every equally
   *     short path, so the alphabet chose one and six worlds carried none.
   * 15 — written before a power remembered what it had seen of another's
   *     work and came to know it, and before counter-intelligence did anything.
   * 16 — written before a secret order's later lines were scoped like the
   *     line that began it.
   * 17 — written before worlds kept a regard for each power.
   * 18 — written before a defence pact called its ally to war, and when a
   *     power drew from eight given names.
   * 19 — written before estates, seats and notables.
   * 20 — written before a world stormed or ceded took what stood on it.
   * 21 — written before a live marriage's ward was kept from sale, before a
   *     favour called to back an ultimatum obeyed the hook and peace guards,
   *     when a dissent line was public, before operatives waited on the
   *     Lists, and when names came from ten given names and thirty families.
   * 22 — current.
   */
  version: JournalVersionSchema,
  entries: z.array(JournalEntrySchema),
});
export type Journal = z.infer<typeof JournalSchema>;

export function emptyJournal(
  playerFactionId: string,
  maxTurns?: number,
  sandboxEvent?: RimEventKind,
): Journal {
  return {
    version: JOURNAL_VERSION,
    entries: [
      {
        kind: 'seed',
        playerFactionId,
        ...(maxTurns === undefined ? {} : { maxTurns }),
        ...(sandboxEvent === undefined ? {} : { sandboxEvent }),
      },
    ],
  };
}

/** The opening board a journal's seed entry describes. */
export function seedStateFor(
  playerFactionId: string,
  sandboxEvent: RimEventKind | undefined,
  opts: Parameters<typeof createSeedState>[1] = {},
): WorldState {
  const state = createSeedState(playerFactionId, opts);
  return sandboxEvent === undefined ? state : WorldStateSchema.parse(primeRimSandbox(state, sandboxEvent));
}

export interface ReplayResult {
  state: WorldState;
  /** Rejections encountered during replay; should be identical every run. */
  rejectionCount: number;
}

/**
 * Rebuild world state from a journal. Pure and offline: if this ever needs a
 * model call, the journal has failed at its job.
 */
export function replay(
  journal: Journal,
  /**
   * Called with the rebuilt world after every entry, so a caller can observe
   * the campaign as it happened rather than only where it ended.
   *
   * An observer rather than a second walker, because the walk is not trivial:
   * two legacy exemptions decide the source and the atomicity of each batch by
   * journal version, and a copy of that logic would drift the first time a
   * third exemption is added. There is one reader of the journal.
   */
  observe?: (state: WorldState, entry: JournalEntry, report?: TurnReport) => void,
): ReplayResult {
  const parsed = JournalSchema.parse(journal);
  const seed = parsed.entries[0];
  if (!seed || seed.kind !== 'seed') {
    throw new Error('Journal must begin with a seed entry.');
  }

  // The seed moved at version 7 — officers dealt from four schools, freighters
  // and listeners in the opening fleets — so an older journal rebuilds the
  // board it was actually played on.
  let state = seedStateFor(seed.playerFactionId, seed.sandboxEvent, {
    fourSchools: parsed.version >= 7,
    auxiliaries: parsed.version >= 7,
    // Drajk's luck came with version 11; before it every power drew the
    // galaxy's weights, and the pulse reads luck off the seeded faction.
    luck: parsed.version >= 11,
    // Notes and commodities came with version 12; before it no power held a
    // favour to hand over or made goods it could not sell to itself.
    notes: parsed.version >= 12,
    commodities: parsed.version >= 12,
    // Lanes took one path each, chosen by system id, and the treasuries in
    // those campaigns are what that routing paid.
    splitTies: parsed.version >= 15,
    // Worlds had no view of anybody before version 18.
    regard: parsed.version >= 18,
    // Eight given names a power, and the first four drawn more often.
    tenGivenNames: parsed.version >= 19,
    // No estates and nobody in any seat before version 20.
    seats: parsed.version >= 20,
    // Nobody waited on anybody's Lists before version 20.
    officerLists: parsed.version >= 20,
    // No operative waited on the Lists, and names came from ten given names
    // and thirty families, before version 22.
    agentLists: parsed.version >= 22,
    widerNames: parsed.version >= 22,
    // No line was tagged with the acts it forbids, and Drajk's second red line
    // read "will not put its name to a written treaty", before version 27.
    lineActs: parsed.version >= 27,
    // Ships were bare counts on each world, with no fleets, before version 31.
    fleets: parsed.version >= 31,
    // A toll was a cut of a crossed world's slice of a lane, not of the cargo,
    // before version 38.
    cargoTolls: parsed.version >= 38,
    // A marriage did not hold its powers out of war in `warsFor` before
    // version 39.
    marriagePeace: parsed.version >= 39,
  });
  let rejectionCount = 0;
  // The opening board, before anything is applied. Without it an observer's
  // first sample is the state AFTER the first batch, so anything that batch
  // changed is invisible — `controlHistory` duly missed a world taken on the
  // campaign's opening move, which is exactly the move most worth recording.
  observe?.(state, seed);

  // Rules the game has acquired since this journal was written, each pinned to
  // the version that introduced it and NOT to `JOURNAL_VERSION` — written
  // against the current version an exemption silently widens on the next
  // unrelated bump and starts exempting the journals it exists to hold. Hoisted
  // out of the loop because the tick needs them too.
  const legacy: LegacyRules = {
    // An order bigger than the treasury used to have its surplus cut out of the
    // faction's richest world in loss order, which could not tell a hull laid
    // down this batch from one in service since turn 0 — so an overbuy scrapped
    // ships the order never named, and the campaign went on being played with
    // the fleet that left it.
    unbuildFromGain: parsed.version >= 4,
    // Nothing in the treaty path moved standing upward, and walking away from a
    // two-party commitment cost exactly what it paid. Ten of the saved
    // campaigns were negotiated under that arithmetic, and their dispositions
    // are what the powers in them actually believed — replaying them with
    // goodwill applied would rewrite every one of those relationships.
    arrangementStanding: parsed.version >= 5,
    // `industry` reached the slipways here. Those campaigns really did put
    // those fleets in the water at the rate their credits allowed.
    yardCapacity: parsed.version >= 6,
    // Those campaigns fought those battles and ran those operatives without
    // anybody being seized, and an asset is tradeable rather than cosmetic.
    hostages: parsed.version >= 6,
    // What a power does with the people it holds moved nobody's opinion. Those
    // campaigns sold, returned and questioned officers and operatives and the
    // powers involved felt nothing about it — that is what they believed.
    peopleStanding: parsed.version >= 7,
    // A narrated swing had no ceiling but the clamp and no test of who was
    // asking, and six recorded campaigns moved under one or the other.
    narratedDisposition: parsed.version >= 7,
    // Officers were drawn from three schools, uniformly, seed included.
    fourSchools: parsed.version >= 7,
    // One Iron Vigil playtest's fixes: engine notes private to their power, an
    // officer named by name on an order, reach needed to interrupt a rival —
    // and four battle rules, below. Those campaigns were played without them.
    privateEngineNotes: parsed.version >= 7,
    officerByName: parsed.version >= 7,
    interruptNeedsReach: parsed.version >= 7,
    // An officer became a unit of the fleet (item 122): named in a list, aboard
    // whenever the whole port sails, and every person's family name unique for
    // the campaign. Those campaigns sailed one officer an order, by name only,
    // and drew names that could repeat.
    officerUnits: parsed.version >= 8,
    uniqueFamilies: parsed.version >= 8,
    // A treaty paid a flat 8 standing both ways, whoever signed it.
    influentialGoodwill: parsed.version >= 9,
    // The Rim moved on its own (item 124). Those campaigns' ticks passed with
    // no event, and a storm, a mutiny or a windfall they never had would
    // rewrite every turn after it.
    randomEvents: parsed.version >= 10,
    rimSandbox: seed.sandboxEvent,
    // A ship programme stood under whatever category it was filed in, so
    // escorts laid down as capital ships took five turns and a battleship
    // filed as a refit took two. Those campaigns waited those turns.
    hullFilesTheOrder: parsed.version >= 11,
    // A hull moved in the same batch as an overbuy could be the one the trim
    // cut. Those campaigns lost those hulls.
    movesNotBuilt: parsed.version >= 11,
    // A world carried one fixture.
    twoFixtures: parsed.version >= 11,
    // An operative was recruited and placed in one step, anywhere, at work at
    // once. Those campaigns ran their networks that way.
    operativesTravel: parsed.version >= 11,
    // A peace signed between two powers at war left nothing behind it, so a
    // ceasefire that lapsed was a war resumed. Those campaigns' wars ran on.
    truces: parsed.version >= 12,
    // Holding many worlds cost no dissent.
    spanOfControl: parsed.version >= 12,
    // Forgiveness bought goodwill and nothing else, and a watcher filed no
    // proof. Those campaigns' debts were forgiven and their watchers posted
    // under that rule.
    obligations: parsed.version >= 13,
    secrets: parsed.version >= 13,
    // Nobody ran hot: covert work, raiding and broken pacts cost what they
    // cost and no more, and the pulse drew from the ten fortunes alone.
    heat: parsed.version >= 14,
    // Sight was a snapshot, nobody came to know anybody, and a
    // counter-intelligence programme did nothing. Those campaigns' operatives
    // were caught and their secrets dug under that rule.
    intel: parsed.version >= 16,
    // A secret order's completion, cancellation or interruption was written
    // to the public log, so every power read what it had only heard rumour of.
    privateOrderLines: parsed.version >= 17,
    // A world had no view of anybody: none joined a power, none rose against
    // one but by the Rim's unrest, and no envoy was ever sent.
    regard: parsed.version >= 18,
    // Eight given names a power, and the first four drawn more often.
    tenGivenNames: parsed.version >= 19,
    // Estates, seats and notables ran from version 20. Their seed is what
    // makes them run at all; this keeps the rule beside the others.
    seats: parsed.version >= 20,
    // A returned operative waited in the warehouse for a recruit_agent.
    operativesComeHome: parsed.version >= 20,
    // A hire rolled its school, and the tick put a successor in post.
    officerLists: parsed.version >= 20,
    // A world stormed in battle or ceded under a treaty left whatever stood on
    // it — fixtures, cargo, prisoners — with the power that lost it. Those
    // campaigns' conquerors took the ground and not what was built on it.
    assetsGoWithWorld: parsed.version >= 21,
    // A live marriage's ward could be sold or lent; a favour
    // called to back an ultimatum walked past a hook and a peace; and a
    // dissent line, reason and all, was public.
    wardsStay: parsed.version >= 22,
    hooksHoldOnCall: parsed.version >= 22,
    privateDissent: parsed.version >= 22,
    // A recruit was drawn on the spot, a recall removed the person, and a
    // returned operative went back on the books by itself; and people were
    // named from the narrower stock.
    agentLists: parsed.version >= 22,
    widerNames: parsed.version >= 22,
    // An estate lost nothing when one of its people lost a seat.
    seatLossCostsFavour: parsed.version >= 22,
    // A raid on a power it could not land on still cost standing and said so,
    // and narrated regard was capped per op rather than per batch.
    raidsLandOnly: parsed.version >= 22,
    narrationCapPerBatch: parsed.version >= 22,
    // Two sends of one operative in a batch both charged and the second won.
    oneOrderPerOperative: parsed.version >= 22,
    // A theft could be written with any effect, and was written as a watcher.
    missionEffectsHeld: parsed.version >= 22,
    // No mission carried a method, and nobody laid groundwork.
    methodsCount: parsed.version >= 22,
    // A prisoner could be spent (questioned) by a generic verb, and a person
    // already on a roster minted again as a new asset.
    oneRecordPerPerson: parsed.version >= 22,
    // A model wrote ship arithmetic (adjust_ships, adjust_fleet) directly,
    // and the reducer inferred whether it meant a build, a move or a suborn.
    shipIntents: parsed.version >= 23,
    // A breach of faith was priced where it happened, at eight sites with five
    // sets of numbers, and any power could break any treaty.
    breachPrices: parsed.version >= 24,
    // A yard programme bypassed the yards' berths.
    programmeBerths: parsed.version >= 25,
    // The playtest of 2026-10-18: an ultimatum's cession moved a world from
    // whichever party held it; one-jump moves chained; a thief could be named
    // at its own thing; a programme everybody saw was a secret; an order stood
    // a rival's fleet down; an accord could not lift the other party's toll; a
    // yard limit read as a bill; and the turn's ledger line missed every
    // arrival.
    cessionFromTarget: parsed.version >= 26,
    oneJumpOnce: parsed.version >= 26,
    // A fleet sent to stand guard in another power's orbit, without its basing
    // rights and not at war, sailed in and was fought as an attack.
    guardNeedsBasing: parsed.version >= 32,
    // A player's move over a peaceful power's world was refused, or fought,
    // on what the order said; it now sails and is asked on arrival.
    playerChoosesOnArrival: parsed.version >= 41,
    // A letter of marque could have its raider pay the paymaster a stipend.
    marqueStipendToRaider: parsed.version >= 34,
    // A force written smaller than a fleet sailed the whole fleet, and one
    // drawn from several sailed as a detachment that rejoined on arrival.
    adhocForcesAreFleets: parsed.version >= 35,
    // Ships had two ways to be built: laid down at once and trimmed to one
    // declaration's yards, or a hidden programme delivered later. One way now,
    // and what the turn's yards cannot take waits in their queue.
    yardQueue: parsed.version >= 36,
    // An operative's dice were salted with its id alone.
    operativeRollsReadTheLog: parsed.version >= 37,
    // A backer at peace with the other side went to war at the deadline anyway.
    peaceHoldsAtDeadline: parsed.version >= 33,
    stealNamesARivalsThing: parsed.version >= 26,
    secretsAreHidden: parsed.version >= 26,
    fleetsMeetInBattle: parsed.version >= 26,
    counterpartyTolls: parsed.version >= 26,
    honestYardNote: parsed.version >= 26,
    ledgerAfterArrivals: parsed.version >= 26,
    // A declared charter paid its figure from nowhere, chartered on no world.
    charterOnWorld: parsed.version >= 28,
    // An accord narrated its warmth with `adjust_disposition`, up to 25 a
    // direction, for a conversation.
    pricedWarmth: parsed.version >= 28,
    // A declared move with no force sailed the whole port.
    declaredMovesNameForce: parsed.version >= 29,
    // A levy on a full garrison was taken, charged and delivered nothing.
    fullBarracksRefused: parsed.version >= 30,
    // Crediting your own treasury by narration needed no payer.
    selfCreditNeedsPayer: parsed.version >= 7,
    // Only fixtures and producers needed their holder present; a haul did not.
    spoilsNeedPresence: parsed.version >= 7,
    battleRules: {
      officerHomecoming: parsed.version >= 7,
      squattersFight: parsed.version >= 7,
      landingNeedsLift: parsed.version >= 7,
      exactExchange: parsed.version >= 7,
      officersFallWithFleet: parsed.version >= 8,
      // A defence pact lent hulls to every battle, drawn from anywhere in loss
      // order, and never put the ally at war with the attacker.
      callToArms: parsed.version >= 19,
      // A guard over unaligned ground fought whoever already stood there.
      stationBesidePeers: parsed.version >= 29,
      // A fleet with no lift arriving over empty ground nobody holds fought
      // nobody and was reported as a battle, counted toward its officer's record.
      stationAlone: parsed.version >= 32,
      // Every battle was one exchange on one roll, the player's included.
      roundedBattles: parsed.version >= 40,
      // The player's fleet over a peaceful power's world attacked or not as
      // the order read; and a line against conquest was read at declaration.
      approachStop: parsed.version >= 41,
      // A salvo fired at an empty orbit was reported as a strike.
      strikeNeedsTarget: parsed.version >= 42,
      // In a battle fought in rounds, the boats fired before the fleets
      // closed, and again in a standoff's range round.
      strikeWhenEngaged: parsed.version >= 43,
      // A side leaving under terms landed its transports as it left, paid
      // whatever figure was named, fled to its richest world, and a power
      // barred from accommodating the payee paid nothing in dissent.
      termsLeaveClean: parsed.version >= 44,
    },
  };

  for (const entry of parsed.entries.slice(1)) {
    if (entry.kind === 'ops') {
      // A journal written before treaties needed a transcript recorded its
      // diplomacy batches as `model`, which the reducer now refuses. Replaying
      // one under today's rule would silently delete a treaty that really was
      // negotiated and really did apply — the campaign would come back a
      // different campaign, which is the one thing the journal exists to
      // prevent. Those entries replay under the source that permits them.
      //
      // Scoped to entries that actually contain a treaty, rather than
      // reinterpreting every legacy batch: a diplomacy extraction never carried
      // a `transfer_control`, so this cannot quietly permit anything else.
      // Pinned to 2 — the version at which `form_treaty` began requiring an
      // `extraction` source — and NOT to `JOURNAL_VERSION`. Written against the
      // current version it silently widened every time the version was bumped
      // for an unrelated reason: bumping to 3 for atomic batches made this
      // exempt v2 journals too, which are precisely the ones the guard exists
      // to hold. An exemption belongs to the rule that created it.
      const legacyTreaty =
        parsed.version < 2 &&
        entry.source === 'model' &&
        entry.ops.some(
          (op) => !!op && typeof op === 'object' && (op as { op?: unknown }).op === 'form_treaty',
        );
      const source = legacyTreaty ? 'extraction' : entry.source;
      // Batches are atomic from version 3 on. Before that they applied
      // partially, and journals written then recorded batches that really did
      // land in part — replaying those atomically would discard work the
      // campaign actually did, which is the one thing this function exists to
      // prevent. Each entry replays under the rule that was in force when it
      // was written, exactly as the legacy-treaty clause above does.
      const atomicBatches = parsed.version >= 3;
      const res = applyOps(state, entry.ops.map(officersFromCommanderId), source, entry.actor, atomicBatches, legacy, entry.path);
      state = res.state;
      rejectionCount += res.rejections.length;
    } else if (entry.kind === 'tick') {
      const ticked = tickTurn(state, legacy, { choices: entry.battles });
      state = ticked.state;
      observe?.(state, entry, ticked.report);
      continue;
    }
    observe?.(state, entry);
  }

  return { state: WorldStateSchema.parse(state), rejectionCount };
}

/**
 * An order journaled before officers sailed as a list named its one officer in
 * `commanderId`, a field the op schema no longer has — so without this the name
 * would be stripped as an unknown key and the fleet would sail under nobody.
 * An input shape rather than a rule, so it applies at every version.
 */
function officersFromCommanderId(op: unknown): unknown {
  if (!op || typeof op !== 'object' || !('commanderId' in op)) return op;
  const { commanderId, ...rest } = op as Record<string, unknown>;
  return typeof commanderId === 'string' && commanderId.length > 0 && rest.officers === undefined
    ? { ...rest, officers: [commanderId] }
    : rest;
}

/**
 * One world changing hands, with the turn it happened on.
 *
 * The epilogue's `gained`/`lost` was a set difference between the opening board
 * and the closing one, which erases exactly the campaigns worth narrating. A
 * playtest's only conquest — Threx, held by Drajk at turn 0, ceded to the Vigil
 * around turn 2, stormed back on turn 8 and held through a counter-attack on
 * turn 10 — cancelled to nothing. Three battles were fought and the ending said
 * *"not one flag planted or struck for good"*, while the Vigil was told it
 * "merely held" after losing a world at gunpoint and eleven hulls.
 *
 * The endpoints are not wrong; they are simply not the story. Both are kept.
 */
export interface ControlChange {
  turn: number;
  systemId: string;
  systemName: string;
  /** Who held it before. `null` is unaligned, which is a real answer here. */
  from: string | null;
  to: string | null;
}

/**
 * Every change of control across a campaign, in the order they happened.
 *
 * Derived from the journal rather than recorded in `WorldState`, deliberately.
 * The journal already holds this — `transfer_control` originates only in
 * arrival resolution and cession, both of which replay exactly — so storing it
 * would be a second source of truth for a fact the first source can already
 * answer, and it would need a schema change, a save-format change and a
 * migration for all 23 saved campaigns to gain nothing.
 *
 * The cost is one extra replay, paid once per campaign at the final bell, on a
 * path that is already making a model call that takes seconds.
 */
export function controlHistory(journal: Journal): ControlChange[] {
  const changes: ControlChange[] = [];
  let held: Map<string, string | null> | null = null;

  replay(journal, (state) => {
    const now = new Map(state.systems.map((sys) => [sys.id, sys.controllerFactionId]));
    // `held === null` only on the seed sample, which is the baseline rather
    // than a change.
    if (held !== null) {
      for (const [id, to] of now) {
        // `has` rather than a truthiness test: `null` is a legitimate holder
        // (unaligned), and a world losing its owner is a change worth naming.
        if (!held!.has(id)) continue;
        const from = held!.get(id) ?? null;
        if (from === to) continue;
        changes.push({
          turn: state.turn,
          systemId: id,
          systemName: state.systems.find((sys) => sys.id === id)?.name ?? id,
          from,
          to,
        });
      }
    }
    held = now;
  });

  return changes;
}

/** How often a power's own institutions overruled it, or were overruled. */
export interface Overruling {
  /** Orders and accords its institutions refused outright. */
  refusals: number;
  /** Lines its leader crossed over their objection, and paid for. */
  defiances: number;
}

/**
 * Every refusal and defiance across a campaign, by power
 * (`docs/design-2026-10-18-code-knows.md` §5).
 *
 * The epilogue told one campaign "the Board never once had to overrule its own
 * officers" after a refusal, because its dossier carried a power's dissent at
 * the final bell and nothing about how it got there — and dissent decays. The
 * charges are in the journal, each as an `adjust_dissent` under a label the
 * engine writes, so they are read off it rather than recorded twice.
 *
 * Read by the label, not the delta: a model could write `adjust_dissent` in a
 * journal before version 25, at any figure, and that was neither.
 */
export function overrulings(journal: Journal): Record<string, Overruling> {
  const out: Record<string, Overruling> = {};
  for (const entry of journal.entries) {
    if (entry.kind !== 'ops') continue;
    const kind = /^refused[: ]/.test(entry.label)
      ? 'refusals'
      : /^objection[: ]| acts against its own line$/.test(entry.label)
        ? 'defiances'
        : null;
    if (!kind) continue;
    for (const raw of entry.ops) {
      const op = raw as { op?: unknown; factionId?: unknown; delta?: unknown };
      if (op.op !== 'adjust_dissent' || typeof op.factionId !== 'string') continue;
      if (typeof op.delta !== 'number' || op.delta <= 0) continue;
      const row = (out[op.factionId] ??= { refusals: 0, defiances: 0 });
      row[kind] += 1;
    }
  }
  return out;
}

/** One power's battles across a campaign: the worlds fought over, and the hulls it lost. */
export interface BattleRecord {
  /** World name to how many battles this power fought there. */
  fought: Record<string, number>;
  /**
   * The same battles, with the side this power fought on and who held the
   * world. Without them "fought at Kalzir twice" was narrated as a defence of
   * Kalzir, a Vigil world Meridian attacked (playtest 2026-10-19, loop 2).
   */
  engagements: { world: string; attacked: boolean; holder: string | null }[];
  shipsLost: number;
}

/**
 * Every battle across a campaign, by power (playtest 2026-10-19, D3).
 *
 * `controlHistory` sees only worlds that changed hands, so three battles that
 * cost Meridian 39 ships and moved no border were invisible, and the epilogue
 * said its worlds were "never contested". The tick's battle reports carry the
 * fact; a report is not state, so it is read off a replay, as control is.
 */
export function battleHistory(journal: Journal): Record<string, BattleRecord> {
  const out: Record<string, BattleRecord> = {};
  replay(journal, (_state, _entry, report) => {
    for (const battle of report?.battles ?? []) {
      // A fleet taking station over an empty orbit is reported as a battle
      // with nobody on the other side; that is not a fight.
      const fought = battle.rounds.some((r) => r.defenders.length > 0 || (r.phase === 'ground' && r.assault > 0));
      if (!fought) continue;
      const lost = new Map<string, number>();
      for (const round of battle.rounds) {
        for (const side of [...round.attackers, ...round.defenders]) {
          lost.set(side.factionId, (lost.get(side.factionId) ?? 0) + Math.max(0, side.before - side.after));
        }
      }
      const attackers = new Set(battle.rounds.flatMap((r) => r.attackers.map((a) => a.factionId)));
      for (const [factionId, n] of lost) {
        const row = (out[factionId] ??= { fought: {}, engagements: [], shipsLost: 0 });
        row.fought[battle.systemName] = (row.fought[battle.systemName] ?? 0) + 1;
        row.engagements.push({ world: battle.systemName, attacked: attackers.has(factionId), holder: battle.holderBefore ?? null });
        row.shipsLost += n;
      }
    }
  });
  return out;
}
