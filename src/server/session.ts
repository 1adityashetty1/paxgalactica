import type {
  ActionOutcomeResponse,
  AdvisorOutcomeResponse,
  CampaignView,
  ImportOutcome,
  ServerEvent,
  TurnOutcomeResponse,
} from '../api/contract.js';
import type { EpilogueView } from '../engine/epilogue.js';
import type { OrganiseRequest, SaveSummary } from '../api/contract.js';
import { outcomeKind } from '../api/contract.js';
import { applyOps } from '../domain/reducer.js';
import { observeOrders, worldAsSeenBy } from '../domain/intel.js';
import { holdingFactor } from '../domain/regard.js';
import { MAX_CHANNEL_MESSAGES, type CheatResult, type DiscardResult } from '../api/contract.js';
import type { Cheat } from '../domain/cheats.js';
import { archiveFilename, packCampaign, unpackCampaign } from '../engine/archive.js';
import {
  withCurrentIntel, briefingFromState, buildBriefing, type Briefing } from '../engine/briefing.js';
import { z } from 'zod';
import {
  Campaign,
  ACTION_POINTS_PER_TURN,
  CampaignSnapshotSchema,
  StagedBatchSchema,
  type StagedBinding,
} from '../engine/campaign.js';
import { FileCampaignStore, type CampaignStore } from '../engine/store.js';
import { beginEndTurn, closeChannel, finishEndTurn, PendingTurnSchema, writeEpilogue, submitAction } from '../engine/turn.js';
import type { ActionOutcome, PendingTurn, TurnOutcome, TurnPaused } from '../engine/turn.js';
import type { BattleOrderRequest } from '../api/contract.js';
import { EngagementViewSchema, plainParley, type EngagementView } from '../domain/battle.js';
import { ANSWERS, APPROACHES, ARMED, deploy, rejoin, SideChoicesSchema, type SideChoicesInput } from '../domain/battle-rounds.js';
import { HULL_CLASSES, hullsIn, mergeStacks, type ShipStack } from '../domain/hulls.js';
import { askAdvisor, diplomacyReply, dressRimEvent, parleySpeech, type ChatMessage } from '../model/calls.js';
import type { RimEventKind } from '../domain/events.js';
import { effectiveStats, getFaction, ledgerFor, spanOfControl, yardCapacityFor, yardQueueTons } from '../domain/state.js';
import { playableFactions } from '../seed/scenario.js';
import { ApiFailure, toApiFailure } from './errors.js';
import { appraiseAgreement, verifyBreachRelevance } from '../model/calls.js';
import { lineReadByCode } from '../domain/line-reach.js';
import { stats, timingReport } from '../model/client.js';
import { spendCap } from '../model/settings.js';
import { FileSink, NULL_SINK, setTelemetrySink, span } from '../model/telemetry.js';
import { classifyPrinciples } from '../domain/compulsions.js';
import {
  ConcessionSchema,
  mergeConcessions,
  type Concession,
  type Retraction,
} from '../domain/diplomacy.js';
import { withinBudget } from '../domain/leverage.js';
import { say, slugWords, unitWord } from '../skin/lexicon.js';

export type Emit = (event: ServerEvent) => void;

/**
 * Which server wrote a snapshot. A snapshot written by this build carries a
 * world that can be trusted as-is; one from any other build is replayed from
 * its journal, because a new revision may have changed the rules underneath
 * it. `K_REVISION` is set by Cloud Run and is shared by every instance of one
 * revision; locally, every server start is its own build, so the first request
 * after a restart replays once and every later one is trusted.
 */
export const BUILD_ID = process.env.K_REVISION ?? `local-${Date.now()}`;

const ChannelSchema = z.object({
  open: z.string().nullable(),
  history: z.array(z.object({ speaker: z.enum(['player', 'faction']), text: z.string() })),
  concessions: z.array(ConcessionSchema),
  budget: z.object({ budget: z.number(), given: z.number(), over: z.array(z.string()) }),
  blockers: z.array(z.object({ concession: z.string(), principle: z.string() })),
});

/**
 * A turn stopped at one of the player's battles
 * (`docs/design-2026-12-07-combat.md` §5). The journal already holds what was
 * declared and what the powers did in answer; time has not passed. Each choice
 * is added here and the tick run again from the same committed world.
 */
export const CombatSchema = z.object({
  pending: PendingTurnSchema,
  /** The player's choices so far, by battle id. */
  choices: z.record(z.string(), SideChoicesSchema),
  /** Where the battle stands now: what the next choice answers. */
  view: EngagementViewSchema,
});
export type Combat = z.infer<typeof CombatSchema>;

/**
 * The turn in progress — everything a session holds that the journal does
 * not. Written into a save archive as `session.json`, so a game saved
 * mid-turn reopens mid-turn rather than losing what was declared.
 */
export const TurnInProgressSchema = z.object({
  v: z.literal(1),
  staged: z.array(StagedBatchSchema),
  actionsDeclared: z.number().int().min(0),
  channel: ChannelSchema,
  /** A `Briefing`; derived from state when absent, as on any resume. */
  briefing: z.unknown().nullable(),
});
export type TurnInProgress = z.infer<typeof TurnInProgressSchema>;

/**
 * A whole session as the browser carries it between requests. The server
 * holds nothing between requests: each one is rebuilt from this, does its
 * work, and returns the next one. See `src/server/stateless.ts`.
 */
export const SessionSnapshotSchema = z.object({
  v: z.literal(1),
  campaign: CampaignSnapshotSchema,
  channel: ChannelSchema,
  briefing: z.unknown().nullable(),
  actionSeq: z.number().int().min(0),
  /**
   * What the counsellor last told the leader, and on which turn. It urged
   * defending Torrek, then abandoning it, then attacking from it, on three
   * turns running, with no memory of the last (playtest 2026-10-19, loop 3).
   * Not world state: a counsellor's words change nothing in the Rim.
   */
  lastCounsel: z
    .object({ turn: z.number().int(), counsel: z.string(), followed: z.string().nullable().default(null) })
    .nullable()
    .default(null),
  /**
   * What the leader has declared this turn and what came of each, for the
   * counsellor: it could not see that an order had already been given this
   * turn, and urged it again. Not world state; it ends with the turn.
   */
  thisTurn: z.object({ turn: z.number().int(), lines: z.array(z.string()) }).nullable().default(null),
  /** A turn stopped at one of the player's battles — see `CombatSchema`. */
  combat: CombatSchema.nullable().default(null),
});
export type SessionSnapshot = z.infer<typeof SessionSnapshotSchema>;

/**
 * One campaign, held in memory, driven by the HTTP layer.
 *
 * SINGLE CAMPAIGN PER PROCESS, deliberately. This is a single-player game
 * running on localhost; there is no tenancy model here and nothing about this
 * class is safe to share between users. If multi-campaign support is ever
 * wanted, key these fields by session id rather than bolting concurrency onto
 * the singleton.
 *
 * Everything here is plain async methods over parsed input — no `req`, no
 * `res`, no HTTP. That is what lets the whole surface be tested without
 * binding a port.
 */
/**
 * How many trailing log entries a state PUSH carries.
 *
 * A full read still sends the whole log; this bounds the eight `pushState()`
 * call sites, which fire several times a turn and were re-sending every entry
 * the client already had. 200 is ~5 turns of history at the ~37 entries a turn
 * a real campaign writes, so a client that misses one push still splices
 * cleanly; one that somehow falls further behind re-reads the campaign.
 */
export const LOG_PUSH_TAIL = 200;

/** A conversation in progress: who it is with, what was said, and what is on the table. */
interface OpenChannel {
  with: string;
  history: ChatMessage[];
  /**
   * What the other power has put on the table so far, and any of the PLAYER's
   * own concessions that its institutions will not have.
   *
   * Accumulated per message rather than read once at `/endtalk`, and that is
   * the point rather than an optimisation. A concession the persona wrote down
   * by mistake is on screen while the conversation is still open, so either
   * party can strike it before it binds anything — and a red line the player is
   * about to cross is flagged in the turn they approach it, instead of the
   * whole negotiation being refused at the end after both sides have said yes.
   */
  concessions: Concession[];
  /** The other power's concession budget — see `concessionBudget`. */
  budget: { budget: number; given: number; over: string[] };
  blockers: { concession: string; principle: string }[];
}

function emptyChannel(factionId: string): OpenChannel {
  return { with: factionId, history: [], concessions: [], budget: { budget: 0, given: 0, over: [] }, blockers: [] };
}

export class GameSession {
  private campaign: Campaign | null = null;
  /**
   * The open channel, or `null`: one value, so opening, closing and restoring
   * one is one assignment. It was five fields reset together by copy at four
   * sites, where a missed line would have carried one conversation's
   * concessions into the next.
   */
  private channel: OpenChannel | null = null;
  private lastBriefing: Briefing | null = null;
  /**
   * The ending, once time has run out.
   *
   * Held here and mirrored into the save rather than derived on every read: it
   * is the product of a model call, so regenerating it would both cost money
   * and risk handing the player a *different* ending than the one they were
   * given. Cached the same way transcripts are.
   */
  private epilogue: EpilogueView | null = null;

  /** A turn stopped at one of the player's battles, or null. */
  private combat: Combat | null = null;

  /**
   * Guards against overlapping model calls. The staging model assumes ordered
   * declarations, and two resolutions racing would interleave their ops
   * unpredictably — so a second request is refused rather than queued.
   */
  private busyLabel: string | null = null;

  /**
   * @param providerReady Whether a model call can be expected to authenticate.
   *   Asked before a campaign is started or resumed for play, which is where
   *   the old startup guard's argument now lives: a server that accepts a
   *   campaign and then fails every action is worse than one that says why it
   *   will not. Defaults to always ready, which is what a session in the suite
   *   — whose model calls are scripted or refused — needs.
   */
  constructor(
    private readonly store: CampaignStore = new FileCampaignStore(),
    private readonly emit: Emit = () => {},
    private readonly providerReady: () => { ready: boolean; detail: string } = () => ({ ready: true, detail: '' }),
  ) {}

  /** Refuse to begin play on a provider that cannot answer. */
  private requireProvider(): void {
    const { ready, detail } = this.providerReady();
    if (!ready) throw new ApiFailure('not_authenticated', `${detail} Set it up in Settings first.`);
  }

  get isBusy(): boolean {
    return this.busyLabel !== null;
  }

  /**
   * A finished campaign is read-only.
   *
   * Checked in one place rather than at each route, so a mutation added later
   * inherits the guard. Reads are untouched: the player can still open panels,
   * re-read the log and export the archive — they simply cannot play on.
   */
  private requirePlayable(): Campaign {
    const campaign = this.require();
    if (this.combat) {
      throw new ApiFailure(
        'conflict',
        `The turn is stopped at the battle over ${this.combat.view.siteName}. Fight it out first.`,
      );
    }
    if (campaign.isOver) {
      throw new ApiFailure(
        'conflict',
        `This campaign ended at turn ${campaign.maxTurns}. Start a new one to keep playing.`,
      );
    }
    return campaign;
  }

  private require(): Campaign {
    if (!this.campaign) {
      throw new ApiFailure('no_campaign', 'No campaign is loaded. Start or resume one first.');
    }
    return this.campaign;
  }

  /** Run work under the busy guard, narrating progress to any SSE listener. */
  /**
   * Point the performance trace at this campaign's file, or at nothing when
   * the store has no disk. Called wherever the session adopts a campaign, so a
   * trace can never carry one campaign's calls under another's name.
   */
  private traceTo(name: string): void {
    setTelemetrySink(this.store.tracePath ? new FileSink(this.store.tracePath(name)) : NULL_SINK);
  }

  /** Numbers declared actions within a turn, for the trace. Reset each turn. */
  private actionSeq = 0;
  private lastCounsel: { turn: number; counsel: string; followed: string | null } | null = null;
  private thisTurn: { turn: number; lines: string[] } | null = null;

  /** One line on this turn's record, for the counsellor — see `SessionSnapshot.thisTurn`. */
  private noteThisTurn(turn: number, line: string): void {
    const lines = this.thisTurn?.turn === turn ? this.thisTurn.lines : [];
    this.thisTurn = { turn, lines: [...lines, line].slice(-8) };
  }

  /** Run a top-level phase of play inside a trace span. */
  private traced<T>(phase: string, work: () => Promise<T>, actionId?: string): Promise<T> {
    const turn = this.campaign?.state.turn ?? 0;
    return span(phase, { turn, phase, ...(actionId ? { actionId } : {}) }, work);
  }

  private async exclusive<T>(label: string, work: () => Promise<T>): Promise<T> {
    if (this.busyLabel) {
      throw new ApiFailure('conflict', `Busy: ${this.busyLabel}. Wait for it to finish.`);
    }
    this.busyLabel = label;
    this.emit({ type: 'progress', label, busy: true });
    try {
      return await work();
    } catch (err) {
      throw toApiFailure(err);
    } finally {
      this.busyLabel = null;
      this.emit({ type: 'progress', label: '', busy: false });
    }
  }

  /* ---------------- reads ---------------- */

  /**
   * @param logTail how many trailing log entries to ship. Omitted means all of
   * them, which is what a full read wants; a push sends only what is new.
   */
  view(logTail?: number): CampaignView {
    const campaign = this.require();
    // The client is served the world AS THE PLAYER SEES IT, not the campaign's
    // own state. Returning `campaign.state` whole is what made intelligence
    // gathering unreachable: every faction's pending orders shipped to the
    // browser for free, so the `intel` agent effect had nothing left to
    // reveal. See `domain/intel.ts`.
    //
    // Built on `worldAsSeenBy`, so fog is applied in ONE place. This built its
    // own redaction for its whole life and got it partly right each time: it
    // went through `observeOrders` alone and shipped the event log unfiltered
    // beside the redacted orders; then the log was cut and `state.agents` still
    // went out whole — every rival operative, unexposed ones included, with
    // name, world, mission and cover — while CLAUDE.md said `worldAsSeenBy`
    // closed exactly that. It did; nothing here called it. A field added to the
    // fog later now reaches the browser by being added there.
    const player = campaign.state.playerFactionId;
    const seen = observeOrders(campaign.state, player);
    const world = worldAsSeenBy(campaign.state, player);
    const visibleLog = world.eventLog;
    const from = logTail === undefined ? 0 : Math.max(0, visibleLog.length - logTail);
    return {
      state: { ...world, eventLog: from === 0 ? visibleLog : visibleLog.slice(from) },
      eventLogFrom: from,
      eventLogTotal: visibleLog.length,
      rumours: seen.rumours,
      staged: campaign.stagedLabels().map((label, index) => ({
        index,
        label,
        narrative: campaign.stagedNarratives()[index] ?? '',
        binding: campaign.stagedBindings()[index] ?? null,
      })),
      // Computed from the TRUE world, not from the redacted one above: the
      // point of shipping it is that the client cannot see the operatives whose
      // debuffs are in it.
      effective: {
        stats: effectiveStats(campaign.state, campaign.state.playerFactionId),
        base:
          getFaction(campaign.state, campaign.state.playerFactionId)?.stats ??
          effectiveStats(campaign.state, campaign.state.playerFactionId),
        span: spanOfControl(campaign.state, campaign.state.playerFactionId),
        holding: holdingFactor(campaign.state, campaign.state.playerFactionId),
        ledger: ledgerFor(campaign.state, campaign.state.playerFactionId),
        yards: {
          capacity: yardCapacityFor(campaign.state, campaign.state.playerFactionId),
          used: campaign.state.yardTons?.[campaign.state.playerFactionId] ?? 0,
          queued: yardQueueTons(campaign.state, campaign.state.playerFactionId),
        },
      },
      // `watch` and `rumoured` are facts about the board, not about the turn
      // that produced the briefing — so they are re-derived on every read. An
      // action that deploys or recalls an operative changes them immediately.
      briefing:
        this.lastBriefing === null
          ? null
          : withCurrentIntel(this.lastBriefing, campaign.state),
      openChannel: this.openChannel,
      channelHistory: [...(this.channel?.history ?? [])],
      channelConcessions: [...(this.channel?.concessions ?? [])],
      // Read live, so the panel shows the budget before the first reply and
      // follows the board while the channel is open.
      channelBudget: (() => {
        if (!this.channel) return { budget: 0, given: 0, over: [] };
        const now = withinBudget(campaign.state, this.channel.concessions, this.channel.with, campaign.state.playerFactionId);
        return { budget: now.budget, given: now.given, over: [...this.channel.budget.over] };
      })(),
      channelBlockers: [...(this.channel?.blockers ?? [])],
      actionPoints: { left: campaign.actionPointsLeft, perTurn: ACTION_POINTS_PER_TURN },
      name: campaign.name,
      maxTurns: campaign.maxTurns,
      sandboxEvent: campaign.sandboxEvent,
      epilogue: this.epilogue,
      combat: this.combat?.view ?? null,
      spend: { usd: stats.costUsd, capUsd: spendCap() },
    };
  }

  hasCampaign(): boolean {
    return this.campaign !== null;
  }

  async factions(): Promise<{ factions: ReturnType<typeof playableFactions>; saves: string[]; saveDetails: SaveSummary[] }> {
    const saveDetails = await this.store.describe();
    return { factions: playableFactions(), saves: saveDetails.map((s) => s.name).sort(), saveDetails };
  }

  /** Delete a save from this server's store, from the title screen. */
  async deleteSave(name: string): Promise<{ deleted: boolean; saveDetails: SaveSummary[] }> {
    const deleted = await this.store.remove(name);
    return { deleted, saveDetails: await this.store.describe() };
  }

  private pushState(): void {
    if (this.campaign) this.emit({ type: 'state', view: this.view(LOG_PUSH_TAIL) });
  }

  /**
   * The flavour pass over this turn's random events (item 124), in flight.
   * Exposed so a test can wait for it; nothing in the game does.
   */
  dressing: Promise<void> = Promise.resolve();

  /**
   * Have a model dress this turn's event for the player — and never wait for it.
   *
   * The event is decided in the tick, which runs after the reactions, so the
   * call cannot run alongside them; blocking on it would add a Haiku round trip
   * to every other end of turn. So the turn returns with the plain line, which
   * is complete on its own, and the dressed line arrives on the next state
   * push, where the briefing — and the feed card reading it — picks it up.
   *
   * It can fail in every way and cost nothing but the colour: any error, and a
   * line that invents a number, leave the plain line standing. And it lands only
   * on the briefing it was written for, so a turn ended in the meantime is not
   * handed the last one's weather.
   */
  private dressEvents(briefing: Briefing): void {
    const fresh = briefing.events.filter((e) => !e.ongoing);
    if (fresh.length === 0) return;
    this.dressing = (async () => {
      for (const event of fresh) {
        try {
          const { line } = await dressRimEvent(event.title, event.text);
          if (line === null) continue;
          const current = this.lastBriefing;
          if (current === null || current.turn !== briefing.turn) return;
          this.lastBriefing = {
            ...current,
            events: current.events.map((e) => (e.id === event.id ? { ...e, flavour: line } : e)),
          };
          this.pushState();
        } catch {
          // The plain line stands, which is what a player had before the call.
        }
      }
    })();
  }

  /* ---------------- snapshots ---------------- */

  /** This session as the browser should carry it, or null with no campaign. */
  snapshot(): SessionSnapshot | null {
    if (!this.campaign) return null;
    return {
      v: 1,
      campaign: this.campaign.toSnapshot(BUILD_ID),
      channel: this.channelState(),
      briefing: this.lastBriefing,
      actionSeq: this.actionSeq,
      lastCounsel: this.lastCounsel,
      thisTurn: this.thisTurn,
      combat: this.combat,
    };
  }

  /** Adopt a snapshot the browser sent. Replaces whatever this session held. */
  restore(snapshot: SessionSnapshot): void {
    this.campaign = Campaign.fromSnapshot(snapshot.campaign, BUILD_ID, this.store);
    // Every request restores, so this is where a campaign is adopted now: the
    // trace was pointed only on new and resume, and a campaign played on past
    // a server restart recorded nothing (bughunt 2026-10-28).
    this.traceTo(this.campaign.name);
    this.adoptChannel(snapshot.channel);
    this.lastBriefing =
      (snapshot.briefing as Briefing | null) ?? briefingFromState(this.campaign.state);
    this.epilogue = this.campaign.epilogue;
    this.actionSeq = snapshot.actionSeq;
    this.lastCounsel = snapshot.lastCounsel ?? null;
    this.thisTurn = snapshot.thisTurn ?? null;
    this.combat = snapshot.combat ?? null;
  }

  /** The turn in progress, for a save archive. */
  turnInProgress(): TurnInProgress | null {
    if (!this.campaign) return null;
    return {
      v: 1,
      ...this.campaign.turnState(),
      channel: this.channelState(),
      briefing: this.lastBriefing,
    };
  }

  /** Who the open channel is with, or `null`. */
  private get openChannel(): string | null {
    return this.channel?.with ?? null;
  }

  /** The open channel, where only code with a channel open reads it. */
  private get live(): OpenChannel {
    if (!this.channel) throw new ApiFailure('conflict', 'No channel is open.');
    return this.channel;
  }

  private channelState(): SessionSnapshot['channel'] {
    const c = this.channel;
    return {
      open: c?.with ?? null,
      history: c?.history ?? [],
      concessions: c?.concessions ?? [],
      budget: c?.budget ?? { budget: 0, given: 0, over: [] },
      blockers: c?.blockers ?? [],
    };
  }

  private adoptChannel(channel: SessionSnapshot['channel']): void {
    this.channel = channel.open
      ? {
          with: channel.open,
          history: [...channel.history],
          concessions: [...channel.concessions],
          budget: { ...channel.budget, over: [...channel.budget.over] },
          blockers: [...channel.blockers],
        }
      : null;
  }

  /* ---------------- lifecycle ---------------- */

  async newCampaign(
    factionId: string,
    name: string,
    maxTurns?: number,
    sandboxEvent?: RimEventKind,
  ): Promise<CampaignView> {
    if (!playableFactions().some((f) => f.id === factionId)) {
      throw new ApiFailure('bad_request', `Unknown faction "${factionId}".`);
    }
    this.requireProvider();
    // A sandbox is saved under its own name whatever the request asked for, so
    // looking at an event can never overwrite a campaign being played.
    const saveAs = sandboxEvent === undefined ? name : `sandbox_${sandboxEvent}`;
    this.campaign = Campaign.start(factionId, saveAs, this.store, maxTurns, sandboxEvent);
    this.traceTo(saveAs);
    this.channel = null;
    // A battle waits inside one campaign's turn; another campaign starts clear of it.
    this.combat = null;
    this.lastBriefing = null;
    this.epilogue = null;
    await this.campaign.save();
    this.pushState();
    return this.view();
  }

  async resume(name: string): Promise<CampaignView> {
    const loaded = await Campaign.load(name, this.store);
    if (!loaded) throw new ApiFailure('not_found', `No saved campaign named "${name}".`);
    // A finished campaign is read-only and makes no model calls, so its ending
    // can be reopened whatever the provider's state.
    if (!loaded.isOver) this.requireProvider();
    this.campaign = loaded;
    this.traceTo(name);
    this.channel = null;
    this.combat = null;
    // A finished campaign reloads finished. The narration is cached in the
    // save rather than regenerated, because it is a model call and a player
    // reopening their own ending should not pay for it twice — nor read a
    // different ending than the one they were given.
    this.epilogue = loaded.epilogue;
    // Derive a briefing from state so a resumed campaign shows what is running
    // instead of "end a turn to see the report" while three projects tick away.
    this.lastBriefing = briefingFromState(loaded.state);
    this.pushState();
    return this.view();
  }

  /* ---------------- archives ---------------- */

  /**
   * Pack the *committed* campaign for download.
   *
   * Synchronous and free of the busy guard on purpose: it reads the journal
   * the campaign already holds, so it cannot interleave with a model call, and
   * a player should be able to grab a backup while a turn is resolving.
   *
   * Staged actions are excluded because they are not in the journal — the same
   * reason they do not survive a save. `stagedLost` lets the caller warn.
   */
  exportArchive(): { filename: string; bytes: Uint8Array; stagedLost: number } {
    const campaign = this.require();
    // A turn stopped at a battle has journaled its reactions and not its tick,
    // and `pnpm resume` reads only the journal: it would end the turn again
    // and ask the powers twice. Saved before or after the battle, never in it.
    if (this.combat) {
      throw new ApiFailure('conflict', `Finish the battle over ${this.combat.view.siteName} before saving.`);
    }
    const now = Date.now();
    return {
      filename: archiveFilename(campaign.name, now),
      // The turn in progress rides along, so a game saved mid-turn reopens
      // mid-turn. `pnpm resume` reads only the journal and ignores it.
      bytes: packCampaign(campaign.name, campaign.toSaveFile(), {
        now,
        session: this.turnInProgress(),
      }),
      stagedLost: 0,
    };
  }

  /**
   * Adopt an uploaded archive: verify it, write it into the save store, and
   * load it as the current campaign.
   *
   * Verification happens in `unpackCampaign` — the journal is replayed in full
   * before anything is written, so a corrupt archive cannot land halfway and
   * leave the session holding a broken campaign.
   */
  async importArchive(archiveBase64: string, name?: string): Promise<ImportOutcome> {
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(Buffer.from(archiveBase64, 'base64'));
    } catch {
      throw new ApiFailure('bad_request', 'The uploaded archive was not valid base64.');
    }
    if (bytes.length === 0) throw new ApiFailure('bad_request', 'The uploaded archive was empty.');

    let unpacked;
    try {
      unpacked = unpackCampaign(bytes);
    } catch (err) {
      throw new ApiFailure('bad_request', err instanceof Error ? err.message : String(err));
    }

    const target = name ?? unpacked.manifest.name;
    if (!/^[\w.-]+$/.test(target)) {
      throw new ApiFailure(
        'bad_request',
        `The archive names its campaign "${target}", which is not a usable save name. Supply one.`,
      );
    }

    await this.store.save(target, unpacked.save);
    let view = await this.resume(target);
    // A save made mid-turn carries the turn too. One that does not parse is
    // dropped: the journal is the campaign, and it already loaded.
    const turn = TurnInProgressSchema.safeParse(unpacked.session);
    if (turn.success && this.campaign) {
      this.campaign.restoreTurn(turn.data);
      this.adoptChannel(turn.data.channel);
      if (turn.data.briefing) this.lastBriefing = turn.data.briefing as Briefing;
      view = this.view();
    }

    return {
      name: target,
      turn: unpacked.turn,
      playerFactionId: unpacked.manifest.playerFactionId,
      exportedAt: unpacked.manifest.exportedAt,
      journalEntries: unpacked.manifest.journalEntries,
      view,
    };
  }

  /* ---------------- play ---------------- */

  async action(text: string): Promise<ActionOutcomeResponse> {
    const campaign = this.requirePlayable();
    if (this.openChannel) {
      throw new ApiFailure(
        'conflict',
        `A channel with ${this.openChannel} is open. Close it before declaring an action.`,
      );
    }

    const actionId = `${campaign.state.turn}.${++this.actionSeq}`;
    const outcome = await this.traced(
      'declare',
      () => this.exclusive('Resolving', () => submitAction(campaign, text)),
      actionId,
    );
    // What became of the first order after the counsel, so the counsellor is not
    // left to urge the same refused act turn after turn (loop 4: three red-line
    // refusals and three redirects of one recommendation).
    if (this.lastCounsel && this.lastCounsel.followed === null) {
      this.lastCounsel = { ...this.lastCounsel, followed: `"${text.trim().slice(0, 200)}" — ${whatCameOf(outcome)}` };
    }
    this.noteThisTurn(campaign.state.turn, `"${text.trim().slice(0, 200)}" — ${whatCameOf(outcome)}`);
    this.pushState();
    return {
      kind: outcomeKind(outcome, 'declared'),
      narrative: outcome.narrative,
      refusal: outcome.refusal ?? null,
      defiance: outcome.defiance ?? null,
      negotiation: outcome.negotiation ?? null,
      inadmissible: outcome.inadmissible ?? null,
      outOfActions: outcome.outOfActions ?? null,
      staged: outcome.staged,
      ops: outcome.ops,
      notes: outcome.notes,
      rejections: outcome.rejections,
      check: outcome.check ?? null,
      costUsd: outcome.costUsd,
    };
  }

  /**
   * Ask the power's own counsellor what it is worried about.
   *
   * **Costs an action point**, and that is the whole design rather than a
   * balance knob. Free advice is a solved-once optimum: every player opens it
   * every turn, the counsellor reads the board better than they do, and the
   * game plays itself. Charging one of two makes asking a real decision — the
   * same argument that priced a refusal, which also produces nothing and is
   * also spent.
   *
   * Checked before the call, so running out of turn is free to discover, and
   * refused while a channel is open for the reason a declared action is: the
   * board the counsellor would read is not the board that will exist once the
   * accord lands.
   */
  async advisor(question?: string): Promise<AdvisorOutcomeResponse> {
    const campaign = this.requirePlayable();
    if (this.openChannel) {
      throw new ApiFailure(
        'conflict',
        `A channel with ${this.openChannel} is open. Close it before asking for counsel.`,
      );
    }
    const faction = campaign.state.factions.find(
      (f) => f.id === campaign.state.playerFactionId,
    );
    if (campaign.actionPointsLeft <= 0) {
      return {
        counsel: `There is no more of the day to spend, ${faction?.title ?? 'Commander'}. Let the turn close.`,
        speaker: faction?.name ?? campaign.state.playerFactionId,
        title: faction?.title ?? 'Commander',
        outOfActions: { perTurn: ACTION_POINTS_PER_TURN },
        costUsd: 0,
      };
    }

    const result = await this.traced('advisor', () =>
      this.exclusive('Consulting', () =>
        askAdvisor(campaign.state, campaign.state.playerFactionId, question, this.lastCounsel, {
          // The counsel itself spends one.
          actionsLeft: campaign.actionPointsLeft - 1,
          perTurn: ACTION_POINTS_PER_TURN,
          declared: this.thisTurn?.turn === campaign.state.turn ? this.thisTurn.lines : [],
        }),
      ),
    );
    this.lastCounsel = { turn: campaign.state.turn, counsel: result.counsel, followed: null };
    campaign.spendActionPoint();
    this.pushState();
    return {
      counsel: result.counsel,
      speaker: faction?.name ?? campaign.state.playerFactionId,
      title: faction?.title ?? 'Commander',
      outOfActions: null,
      costUsd: result.costUsd,
    };
  }

  /**
   * End the turn. With `fight`, the turn stops at each battle the player
   * commands and waits for `battle`; without it, those battles are fought by
   * the player's doctrine, as every battle was before the battle screen.
   */
  async endTurn(fight = false): Promise<TurnOutcomeResponse> {
    const campaign = this.requirePlayable();
    if (this.openChannel) {
      throw new ApiFailure(
        'conflict',
        `A channel with ${this.openChannel} is open. Close it before ending the turn.`,
      );
    }

    // The turn being ENDED, read before the tick advances it — every step of
    // one end-of-turn is stamped with the same turn, including the save and
    // the epilogue that run after the tick.
    const turn = campaign.state.turn;
    return this.traced('end_turn', async () => {
      const done = await this.exclusive(say`The {map_alt} turns`, async () => {
        const pending = await beginEndTurn(campaign, (reaction) => {
          // Pushed as it is written, not with the other two at the end. The
          // board moves with it, and the progress line names the power that is
          // answering rather than sitting on one label for a minute.
          this.emit({ type: 'reaction', reaction });
          this.pushState();
          this.emit({ type: 'progress', label: `${reaction.factionName} answers`, busy: true });
        });
        return finishEndTurn(campaign, pending, {}, fight);
      });
      return this.landOrPause(campaign, turn, done, {});
    });
  }

  /**
   * One choice in the battle the turn stopped at. The tick is run again from
   * the same committed world with every choice so far, and either stops at the
   * next one or lands the turn.
   */
  async battle(order: BattleOrderRequest): Promise<TurnOutcomeResponse> {
    const campaign = this.require();
    const combat = this.combat;
    if (!combat) throw new ApiFailure('conflict', 'No battle is waiting on you.');
    if (this.isBusy) throw new ApiFailure('conflict', `Busy: ${this.busyLabel}.`);
    const { view } = combat;
    if (order.battleId !== view.battleId) {
      throw new ApiFailure('bad_request', `The battle waiting is ${view.battleId}, not ${order.battleId}.`);
    }
    const choices = { ...combat.choices };
    const mine = SideChoicesSchema.parse(choices[view.battleId] ?? {});
    const refused = battleOrderRefusal(view, order);
    if (refused) throw new ApiFailure('bad_request', refused);
    const { what, round } = view.need;
    if (what === 'approach') mine.approach = order.approach!;
    else if (what === 'parley') {
      const offer = view.terms.find((t) => t.term === order.parley!.term)!;
      mine.parley = offer.term === 'pay' ? { term: 'pay', pay: offer.price } : { term: offer.term };
    } else if (what === 'opening') {
      mine.opening = order.opening!;
      if (order.deployment) mine.deployment = order.deployment;
    } else if (what === 'round') mine.rounds = [...mine.rounds.slice(0, round - 1), order.round!];
    else mine.ground = order.ground!;
    choices[view.battleId] = mine;

    const turn = campaign.state.turn;
    return this.traced('end_turn', async () => {
      const done = await this.exclusive('Battle', () => finishEndTurn(campaign, combat.pending as PendingTurn, choices, true));
      return this.landOrPause(campaign, turn, done, choices);
    });
  }

  /**
   * What the other side says at the parley: its own voice where the model
   * answers and keeps to the plain line's numbers, the plain line otherwise.
   */
  private async parleyWords(campaign: Campaign, view: EngagementView): Promise<{ speech: string; costUsd: number }> {
    const plain = plainParley(view);
    const faction = campaign.state.factions.find((f) => f.id === view.speakerFactionId);
    if (!faction || !view.speaker) return { speech: plain, costUsd: 0 };
    try {
      const said = await this.exclusive(`${view.speaker} speaks`, () =>
        parleySpeech(faction, view.speaker!, view.siteName, plain, view.terms, {
          // The speaker is on the other side from the player.
          side: view.side === 'attack' ? 'defend' : 'attack',
          holder: view.holder ? (campaign.state.factions.find((f) => f.id === view.holder)?.name ?? null) : null,
          facing: campaign.state.factions.find((f) => f.id === campaign.state.playerFactionId)?.name ?? 'the other side',
        }),
      );
      return { speech: said.speech ?? plain, costUsd: said.costUsd };
    } catch {
      return { speech: plain, costUsd: 0 };
    }
  }

  /**
   * After the tick was tried: hold the battle it stopped at, or land the turn —
   * the briefing, the ending if time has run out, and the save.
   */
  private async landOrPause(
    campaign: Campaign,
    turn: number,
    done: TurnOutcome | TurnPaused,
    choices: Record<string, SideChoicesInput>,
  ): Promise<TurnOutcomeResponse> {
    if ('paused' in done) {
      const first = this.combat === null;
      let speechCost = 0;
      if (done.paused.need.what === 'parley') {
        const said = await this.parleyWords(campaign, done.paused);
        done.paused.speech = said.speech;
        speechCost = said.costUsd;
      }
      // What was said before the battle is told once, with the first stop;
      // the turn's own lines come with the call that lands it.
      this.combat = {
        pending: { ...done.pending, reactions: [], notes: [], rejections: [], costUsd: 0 },
        choices: Object.fromEntries(Object.entries(choices).map(([id, c]) => [id, SideChoicesSchema.parse(c)])),
        view: done.paused,
      };
      this.pushState();
      const briefing = this.lastBriefing ?? briefingFromState(campaign.state);
      return {
        applied: first ? done.pending.applied : 0,
        reactions: first ? done.pending.reactions : [],
        notes: first ? done.pending.notes : [],
        rejections: first ? done.pending.rejections : [],
        briefing,
        costUsd: (first ? done.pending.costUsd : 0) + speechCost,
        combat: done.paused,
      };
    }
    this.combat = null;
    const outcome = done;
    const briefing = buildBriefing(campaign.state, outcome.report);
    this.lastBriefing = briefing;
    this.dressEvents(briefing);

    // Time ran out on this turn. The ending is written once, here, and cached
    // on the campaign — never regenerated, so reopening a finished campaign
    // shows the ending the player was actually given.
    let costUsd = outcome.costUsd;
    if (campaign.isOver && this.epilogue === null) {
      const written = await span('epilogue', { turn, phase: 'epilogue' }, () =>
        this.exclusive(say`{Map} settles`, () => writeEpilogue(campaign)),
      );
      this.epilogue = written.view;
      campaign.epilogue = written.view;
      costUsd += written.costUsd;
    }

    await span('save', { turn }, async () => {
      await campaign.save();
      this.pushState();
    });
    this.actionSeq = 0;

    // Where the turn's time actually went, cumulative for the process. Latency
    // here is almost entirely model latency, and a retried call is
    // indistinguishable from a slow one when timed from outside — which is what
    // made the performance question guesswork until this existed.
    if (process.env.PAXGALACTICA_TIMING === '1') {
      console.log(`\n── model time after turn ${campaign.state.turn} ──\n${timingReport()}\n`);
    }

    return {
      applied: outcome.applied,
      reactions: outcome.reactions,
      notes: outcome.notes,
      rejections: outcome.rejections,
      briefing,
      costUsd,
      combat: null,
    };
  }

  /**
   * Apply one cheat from the menu, straight to the committed world.
   *
   * No model call, no action point, no arbiter — and journaled under the
   * `cheat` source so the campaign still replays exactly. Committed rather
   * than staged, so it is part of the world before the next declaration is
   * resolved against it and is never described to a reaction as something the
   * player "did this turn". Refused while a model call is in flight, for the
   * reason every mutation is: staging assumes ordered declarations.
   */
  async cheat(cheat: Cheat): Promise<CheatResult> {
    const campaign = this.requirePlayable();
    if (this.isBusy) throw new ApiFailure('conflict', `Busy: ${this.busyLabel}.`);
    const res = campaign.commit([{ op: 'cheat', cheat }], 'cheat', `cheat:${cheat.kind}`, undefined, 'cheat');
    if (res.rejections.length === 0) await campaign.save();
    this.pushState();
    return { notes: res.notes, rejections: res.rejections };
  }

  /**
   * Organise the player's own fleets: rename, split or merge. Staged like a free
   * declaration — no action point, withdrawable, and secret, since it is the
   * player's own business — so it lands in order with the turn's orders and a
   * move already declared by a fleet's old name still finds it. Tried first, so
   * a refused one is never staged.
   */
  async organise(request: OrganiseRequest): Promise<{ notes: string[] }> {
    const campaign = this.requirePlayable();
    if (this.isBusy) throw new ApiFailure('conflict', `Busy: ${this.busyLabel}.`);
    const player = campaign.state.playerFactionId;
    const ops = [{ ...request, factionId: player }];
    const trial = applyOps(campaign.state, ops, 'model', player, true, {}, 'organise');
    if (trial.rejections.length > 0) {
      throw new ApiFailure('bad_request', trial.rejections.map((r) => r.message).join(' '));
    }
    // Labelled by what it did, which is what the declared list shows the player.
    const label = trial.notes[0]?.replace(/\.$/, '') ?? slugWords(request.op);
    const res = campaign.stage(ops, label, trial.notes.join(' '), 'model', player, {
      path: 'organise',
      secret: true,
    });
    this.pushState();
    return { notes: res.notes };
  }

  async discardStaged(index?: number): Promise<DiscardResult> {
    const campaign = this.requirePlayable();
    if (this.isBusy) throw new ApiFailure('conflict', `Busy: ${this.busyLabel}.`);

    if (index === undefined) {
      const discarded = campaign.discardStaged();
      this.pushState();
      return { discarded, kept: campaign.stagedCount };
    }

    const result = campaign.discardStagedAt(index);
    if (result === false) {
      throw new ApiFailure('bad_request', `No declared action at index ${index}.`);
    }
    if (result !== true) {
      throw new ApiFailure('bad_request', BINDING_REASON[result]);
    }
    this.pushState();
    return { discarded: 1, kept: campaign.stagedCount };
  }

  /* ---------------- diplomacy ---------------- */

  async talk(
    factionId: string,
    text: string,
    strike: readonly string[] = [],
  ): Promise<{
    reply: string;
    concessions: Concession[];
    retractions: Retraction[];
    blockers: { concession: string; principle: string }[];
    costUsd: number;
  }> {
    const campaign = this.requirePlayable();
    const faction = getFaction(campaign.state, factionId);
    if (!faction) throw new ApiFailure('not_found', `No faction "${factionId}".`);
    if (factionId === campaign.state.playerFactionId) {
      throw new ApiFailure('bad_request', 'You cannot open a channel with yourself.');
    }
    if (this.openChannel && this.openChannel !== factionId) {
      throw new ApiFailure(
        'conflict',
        `A channel with ${this.openChannel} is already open. Close it first.`,
      );
    }

    if (!this.channel) this.channel = emptyChannel(factionId);

    // A channel is unmetered by action points on purpose, but unmetered is not
    // unbounded: every message re-sends the whole transcript and the persona,
    // so a conversation nobody ends keeps costing more per reply. Refused
    // rather than truncated — silently dropping the oldest exchange would make
    // the faction forget terms it had already agreed, and the extraction pass
    // reads that same transcript. The message is not consumed; the player is
    // told to close the channel, which is also how anything agreed is banked.
    const sent = this.live.history.filter((m) => m.speaker === 'player').length;
    if (sent >= MAX_CHANNEL_MESSAGES) {
      throw new ApiFailure(
        'conflict',
        `This channel has reached ${MAX_CHANNEL_MESSAGES} messages, which is as long as one conversation runs. Close it with /endtalk to enact whatever was agreed — you can open a fresh channel with ${faction.name} afterwards.`,
      );
    }

    // The player's own withdrawals, applied in code before the other power
    // answers, and said in the message so the persona reads them (S2).
    const me = campaign.state.playerFactionId;
    const struck = this.live.concessions.filter((c) => c.by === me && strike.includes(c.kind));
    if (struck.length > 0) {
      this.live.concessions = this.live.concessions.filter((c) => !struck.includes(c));
      const gone = new Set(struck.map((c) => c.text));
      this.live.blockers = this.live.blockers.filter((b) => !gone.has(b.concession));
    }
    const said = struck.length > 0 ? `${text}\n\n(Withdrawn from our side of the record: ${struck.map((c) => c.text).join('; ')}.)` : text;
    this.live.history.push({ speaker: 'player', text: said });

    const { result, rulings } = await this.traced('talk', async () => {
      const result = await this.exclusive(`${faction.name} considers`, async () =>
        diplomacyReply(
          campaign.state,
          factionId,
          this.live.history,
          campaign.priorTranscripts(factionId),
          this.live.concessions,
        ),
      );

      this.live.history.push({ speaker: 'faction', text: result.reply });

      // Then held to the budget: what the other power wrote past it is struck,
      // and said, so a term never vanishes from the table unexplained.
      const merged = mergeConcessions(this.live.concessions, result.concessions, result.retractions);
      const held = withinBudget(campaign.state, merged, factionId, campaign.state.playerFactionId);
      this.live.concessions = held.kept;
      // A blocker stands on a concession of the player's, and goes when that
      // concession does. A retracted note handover still refused the whole
      // accord at the close (playtest 2026-10-18, C6).
      const standing = new Set(
        this.live.concessions.filter((c) => c.by === campaign.state.playerFactionId).map((c) => c.text),
      );
      this.live.blockers = this.live.blockers.filter((b) => standing.has(b.concession));
      this.live.budget = {
        budget: held.budget,
        given: held.given,
        over: [...this.live.budget.over, ...held.over.map((c) => c.text)].slice(-6),
      };

      // The player's own institutions get a view NOW, not at `/endtalk`. A red
      // line found at the end refuses the whole accord after both sides have
      // agreed — costing a real negotiation for a line the player would have
      // steered around had they been told. Only the player's concessions are
      // appraised: the other power's are theirs to make and cannot trip your
      // line, which `appraiseAgreement` already guarantees by construction.
      const mine = result.concessions.filter((c) => c.by === campaign.state.playerFactionId);
      // In parallel: these are independent rulings on separate concessions, and
      // awaiting them in a loop made a message carrying three offers three times
      // slower to answer than one carrying a single offer. Order is preserved by
      // `Promise.all`, so the blockers still read in the order they were conceded.
      //
      // A red line found here is held to the same relevance check the close and
      // a declared action get: "will not close a lane" blocked a payment made
      // FOR open lanes, and stayed through an explicit reframe (playtest
      // 2026-10-18, C5). Struck in the same pass when the line is not about
      // the concession.
      const me = getFaction(campaign.state, campaign.state.playerFactionId);
      const rulings = await Promise.all(
        mine.map(async (c) => {
          const ruled = await appraiseAgreement(campaign.state, factionId, c.text);
          const named = ruled.appraisal.breach?.principles ?? [];
          const found = me && named.length > 0 ? classifyPrinciples(me, named) : null;
          if (found?.kind !== 'red_line') return { c, ruled, found: null, extra: 0 };
          // A line code reads off the accord's acts is not the model's to read
          // here either: the close would ignore the ruling, and a blocker made
          // from it refused the whole accord (bughunt 2026-10-29: the Vigil
          // paying rent for hulls, ruled "being bought").
          if (lineReadByCode(campaign.state, campaign.state.playerFactionId, found.principle)) {
            return { c, ruled, found: null, extra: 0 };
          }
          const check = await verifyBreachRelevance(c.text, found.principle, 'red_line');
          return { c, ruled, found: check.relevant ? found : null, extra: check.costUsd };
        }),
      );
      return { result, rulings };
    });
    let costUsd = result.costUsd;
    for (const { c, ruled, found, extra } of rulings) {
      costUsd += ruled.costUsd + extra;
      if (found) this.live.blockers.push({ concession: c.text, principle: found.principle });
    }

    this.pushState();
    return {
      reply: result.reply,
      concessions: [...this.live.concessions],
      retractions: result.retractions,
      blockers: [...this.live.blockers],
      costUsd,
    };
  }

  async endTalk(factionId: string): Promise<ActionOutcomeResponse> {
    const campaign = this.requirePlayable();
    if (this.openChannel !== factionId) {
      throw new ApiFailure('conflict', `No open channel with "${factionId}".`);
    }

    const history = [...this.live.history];
    const conceded = [...this.live.concessions];
    const blockers = [...this.live.blockers];
    const budget = this.live.budget;
    // Close the channel before extraction: whatever the pass returns, the
    // conversation is over, and leaving it open on failure would strand the UI.
    this.channel = null;

    // ...but a call that THREW returned nothing at all, and clearing first made
    // that unrecoverable: measured live, an arbiter response that failed its
    // schema three times answered 502 and took the transcript, the concessions
    // and the channel with it, so a finished negotiation could not even be
    // closed again. `closeChannel` no longer throws for a failed ruling, and
    // this is the backstop for every other reason a model call can die — an
    // overloaded tier, a dropped stream. The conversation is restored exactly
    // as it stood and the player can simply `/endtalk` again.
    let outcome: ActionOutcome;
    try {
      outcome = await this.traced('end_talk', () =>
        this.exclusive('Reading the transcript', () =>
          closeChannel(campaign, factionId, history, conceded, blockers),
        ),
      );
    } catch (err) {
      this.channel = { with: factionId, history, concessions: conceded, budget, blockers };
      this.pushState();
      throw err;
    }
    // What the talks came to, for the counsellor: it urged the same rejected
    // settlement with the Vigil three turns running (loop 5).
    if (this.lastCounsel) {
      const name = campaign.state.factions.find((f) => f.id === factionId)?.name ?? factionId;
      const talks = `Talks with ${name} then: ${outcome.narrative.trim().slice(0, 400)}`;
      this.lastCounsel = { ...this.lastCounsel, followed: this.lastCounsel.followed ? `${this.lastCounsel.followed}. ${talks}` : talks };
    }
    {
      const name = campaign.state.factions.find((f) => f.id === factionId)?.name ?? factionId;
      this.noteThisTurn(campaign.state.turn, `Talks with ${name}: ${outcome.refusal ? `refused by ${outcome.refusal.by}` : outcome.narrative.trim().slice(0, 300)}`);
    }
    this.pushState();

    return {
      kind: outcomeKind(outcome, 'accord'),
      narrative: outcome.narrative,
      // Passed through, not nulled. `closeChannel` appraises what was agreed
      // and can return either — a red line refuses the whole accord, a
      // compulsion lets it stand and charges — and hardcoding null here meant
      // the browser was told a refused accord was an ordinary narrative. The
      // engine's ruling was correct and invisible.
      refusal: outcome.refusal ?? null,
      defiance: outcome.defiance ?? null,
      negotiation: outcome.negotiation ?? null,
      // Neither can arise from closing a channel: there is no arbiter
      // admissibility ruling on an accord, and diplomacy is unmetered.
      inadmissible: null,
      outOfActions: null,
      staged: outcome.staged,
      ops: outcome.ops,
      notes: outcome.notes,
      rejections: outcome.rejections,
      check: null,
      costUsd: outcome.costUsd,
    };
  }

  /** Save on shutdown. Staged actions are not journaled and are lost. */
  async shutdown(): Promise<{ saved: boolean; stagedLost: number }> {
    if (!this.campaign) return { saved: false, stagedLost: 0 };
    const stagedLost = this.campaign.stagedCount;
    await this.campaign.save();
    return { saved: true, stagedLost };
  }
}

/** Why a declaration cannot be withdrawn, in the player's terms. */
const BINDING_REASON: Record<StagedBinding, string> = {
  rolled: 'That declaration has already been rolled. Its outcome is a fact of this turn; withdrawing it would be a reroll.',
  sent: 'That operative is already under way. Recall them with a later action instead; the sending cannot be taken back.',
  refused: 'A refusal cannot be withdrawn — your institutions have already said no, and that is what it cost.',
  charge: 'That is a charge your institutions levied for the proposal itself, and it stands even if the accord is withdrawn.',
  record: 'That is the record of a ruling, not an order, and it cannot be withdrawn.',
  attached: 'That goes with the accord it belongs to: withdraw the accord and it goes too.',
};

/** One line on what a declaration came to, for the counsellor's memory. */
export function whatCameOf(outcome: {
  refusal?: { by: string; violated: string } | null;
  negotiation?: { withFactionIds: string[] } | null;
  inadmissible?: string | null;
  unexpressed?: boolean;
  outOfActions?: unknown;
  check?: { outcome: string } | null;
  staged?: number;
  ops?: unknown[];
  rejections?: { message: string }[];
}): string {
  const kind = outcomeKind({ ...outcome, staged: outcome.staged ?? (outcome.ops ?? []).length }, 'declared');
  switch (kind) {
    case 'refused':
      return `refused by ${outcome.refusal!.by}, on the line "${outcome.refusal!.violated}"`;
    case 'negotiation':
      return `turned back: it needs ${outcome.negotiation!.withFactionIds.join(' and ')} to agree, so it is a conversation, not an order`;
    case 'inadmissible':
    case 'unexpressed':
      return `could not be attempted: ${outcome.inadmissible}`;
    case 'out_of_actions':
      return 'not attempted: the turn was spent';
    case 'rolled': {
      // The band is not what landed: a "success" whose only work was refused
      // for want of presence changed nothing, and the next counsel read it as a
      // fortification standing (loop 5).
      const landed = (outcome.ops ?? []).filter((o) => !['log_narrative', 'spend'].includes((o as { op?: string }).op ?? ''));
      const band = outcome.check!.outcome.replace('_', ' ');
      if (landed.length === 0) {
        const why = outcome.rejections?.[0]?.message;
        return `attempted; it came out a ${band}, and nothing came of it${why ? ` (${why})` : ''}`;
      }
      return `attempted; it came out a ${band}`;
    }
    case 'sent':
    case 'agreed':
    case 'nothing_agreed':
      return 'carried out';
  }
}

/**
 * Why a choice cannot be taken at the battle stop it was sent to, or null.
 * A choice the battle would silently ignore is refused with why, the way an
 * out-of-order one is (bughunt 2026-12-13).
 */
export function battleOrderRefusal(view: EngagementView, order: BattleOrderRequest): string | null {
  const { what, round } = view.need;
  const mySide = view.side === 'attack' ? view.attackers : view.defenders;
  if (what === 'approach') return order.approach ? null : 'Attack, or stand off.';
  if (what === 'parley') {
    const term = order.parley?.term;
    const offer = view.terms.find((t) => t.term === term);
    if (!order.parley || !offer) return `Settle or fight: ${view.terms.filter((t) => t.open).map((t) => t.term).join(', ')}.`;
    if (!offer.open) return `They will not take that: ${offer.why ?? 'it is not on the table'}.`;
    if (term === 'pay' && (order.parley.pay ?? offer.price ?? 0) !== (offer.price ?? 0)) {
      return `They take ${offer.price} to leave the field, no less and no more.`;
    }
    return null;
  }
  if (what === 'opening') {
    const allowed: readonly string[] = view.side === 'attack' ? APPROACHES : ANSWERS;
    if (!order.opening || !allowed.includes(order.opening)) {
      return `Choose ${view.side === 'attack' ? 'an approach' : 'how to meet it'}: ${allowed.join(', ')}.`;
    }
    if (order.deployment) {
      const ours: ShipStack = mySide.reduce((st: ShipStack, c) => mergeStacks(st, c.stack), {});
      const absent = HULL_CLASSES.filter((h) => order.deployment![h] !== undefined && !(ours[h] ?? 0));
      if (absent.length > 0) return say`Your {group} has no ${absent.map((h) => unitWord(h, 2)).join(' or ')} here to place.`;
      const engaged = rejoin({ ...deploy(ours, order.deployment, true), reserve: {} });
      if (ARMED.some((h) => ours[h] ?? 0) && ARMED.every((h) => !(engaged[h] ?? 0))) {
        return say`Something armed has to stand in the van, the line or a wing: a {group} all in reserve has nobody to fight round 1.`;
      }
    }
    return null;
  }
  if (what === 'round') {
    if (!order.round) return `Give the orders for round ${round}.`;
    if (order.round.withdraw && !view.mayWithdraw) return 'Your doctrine does not allow a withdrawal: the round is fought.';
    if (order.round.commit) {
      if (view.committed[view.side]) return 'The reserve is already committed.';
      const reserve = mySide.reduce((n, c) => n + hullsIn(c.positions?.reserve ?? {}), 0);
      if (reserve === 0) return 'There is nothing in reserve to commit.';
    }
    return null;
  }
  return order.ground ? null : say`Take the {node}, or hold over it.`;
}
