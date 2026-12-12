import { useCallback, useEffect, useRef, useState } from 'react';
import type { Cheat } from '../../src/domain/cheats.js';
import type { BattleOrderRequest, CampaignView, OrganiseRequest, TurnOutcomeResponse } from '../../src/api/contract.js';
import type { BattleReport } from '../../src/domain/battle.js';
import { endingOf, unseenEndings } from '../../src/ui/battlescreen.js';
import { spliceLog } from '../../src/ui/logview.js';
import { api, ApiError, feedStore, onConnection, onServerEvent } from './api.js';
import type { OutcomeArtKind } from './components/OutcomeArt.js';
import type { BriefingEventView } from '../../src/api/contract.js';
import { type RimEventKind } from '../../src/domain/events.js';
import { rimEventTitle } from '../../src/skin/lexicon.js';

export interface Message {
  id: number;
  text: string;
  tone: 'you' | 'narrative' | 'faction' | 'system' | 'error' | 'check' | 'brief' | 'refusal';
  color?: number;
  /**
   * A picture for one of the five typed non-outcomes, drawn above this line.
   *
   * Carried on the message rather than pushed as an entry of its own so the
   * image cannot drift away from the sentence explaining it — the feed is
   * capped at 500 and trims from the front, which would otherwise be able to
   * behead a scene and leave the caption.
   */
  art?: { kind: OutcomeArtKind; alt: string };
  /**
   * Something the Rim did on its own (item 124), drawn as a card rather than a
   * line. Carried on the message for the reason `art` is. Its flavour line is
   * filled in by a later state push, because it arrives after the turn that
   * produced the event.
   */
  event?: BriefingEventView;
}

let nextMessageId = 1;

/** The most of a feed kept, on screen and in storage. */
const FEED_CAP = 500;

/** Which campaign a feed belongs to: its save name and the power played. */
const feedKeyOf = (v: CampaignView): string => `${v.name}|${v.state.playerFactionId}`;

/** A stored feed, numbered afresh so its ids cannot collide with this page's. */
function revive(stored: unknown[]): Message[] {
  return stored
    .filter((m): m is Message => typeof m === 'object' && m !== null && typeof (m as Message).text === 'string')
    .slice(-FEED_CAP)
    .map((m) => ({ ...m, id: nextMessageId++ }));
}

/**
 * All client state in one place: the campaign view, the message log, and the
 * busy flag driven by server-sent events.
 *
 * The server is authoritative. Every mutation posts an intent and then takes
 * whatever view comes back — the client never computes game state, because the
 * reducer is the only thing allowed to.
 */
export function useGame() {
  const [view, setView] = useState<CampaignView | null>(null);
  const [needsCampaign, setNeedsCampaign] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  /**
   * The campaign the feed belongs to. Set with the messages whenever the
   * campaign changes, so the save below never writes one campaign's feed under
   * another's key.
   */
  const [feedKey, setFeedKey] = useState<string | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  /**
   * The settings screen, put up by the player or by a call that could not be
   * paid for — no usable credential, or the spend cap reached. Both are fixed
   * on that screen, so both open it rather than ending on an error line.
   */
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [connected, setConnected] = useState(true);

  /**
   * Battles of the player's whose ending is up on the battle screen, oldest
   * first, and the ids already shown. Kept here rather than on the server: an
   * ending is a fact the briefing already carries, and only this page knows
   * whether it has been read.
   */
  const [endings, setEndings] = useState<BattleReport[]>([]);
  const seenEndings = useRef<Set<string>>(new Set());
  /** This turn went through the battle screen, so the landed turn's endings are shown too. */
  const fought = useRef(false);

  const say = useCallback((text: string, tone: Message['tone'], color?: number) => {
    setMessages((prev) => [...prev, { id: nextMessageId++, text, tone, color }].slice(-FEED_CAP));
  }, []);

  /**
   * The same, with a picture of the non-outcome above the line.
   *
   * `alt` is a caller's job rather than the component's because the useful
   * sentence is the *specific* one — which principle was crossed, whose assent
   * is missing — and only the caller is holding it.
   */
  const sayWithArt = useCallback(
    (text: string, tone: Message['tone'], kind: OutcomeArtKind, alt: string) => {
      setMessages((prev) =>
        [...prev, { id: nextMessageId++, text, tone, art: { kind, alt } }].slice(-FEED_CAP),
      );
    },
    [],
  );

  /** Display name for a faction id, falling back to the id itself. */
  const nameOf = useCallback(
    (factionId: string) =>
      view?.state.factions.find((f) => f.id === factionId)?.name ?? factionId,
    [view],
  );

  /**
   * Show a campaign's own feed: the one stored for it, or a fresh one. The
   * feed was React state alone, so a reload or a resume came back to an empty
   * page with every narrative, battle and counsel gone.
   */
  const showFeedOf = useCallback(async (v: CampaignView, fresh: boolean) => {
    const key = feedKeyOf(v);
    if (fresh) await feedStore.save(key, []);
    const stored = fresh ? [] : revive(await feedStore.load(key));
    setMessages(stored);
    setFeedKey(key);
    // Endings belong to the campaign they were fought in.
    setEndings([]);
    seenEndings.current.clear();
    fought.current = false;
  }, []);

  // Written a moment after the feed settles rather than on every line: an end
  // of turn says a dozen things in a burst.
  useEffect(() => {
    if (feedKey === null) return;
    const timer = setTimeout(() => void feedStore.save(feedKey, messages.slice(-FEED_CAP)), 400);
    return () => clearTimeout(timer);
  }, [messages, feedKey]);

  /* ---------------- initial load ---------------- */

  useEffect(() => {
    let cancelled = false;
    void api
      .boot()
      .then(async (v) => {
        if (cancelled) return;
        await showFeedOf(v, false);
        if (!cancelled) setView(v);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.isNoCampaign) setNeedsCampaign(true);
        else if (err instanceof ApiError && err.isAuth) setSettingsOpen(true);
        else setFatal(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /* ---------------- events streamed with each call ---------------- */

  /**
   * Powers whose answer already arrived over the stream this turn.
   *
   * A ref rather than state: it is read inside the event handler and inside the
   * end-turn callback, and changing it must not re-render or re-subscribe.
   */
  const spokenLive = useRef<Set<string>>(new Set());

  useEffect(() => onConnection(setConnected), []);

  useEffect(() => {
    // Every call streams its own progress, reactions and state pushes back on
    // its response. There is no standing connection: the server keeps nothing
    // between requests, so it has nothing to push between them either.
    return onServerEvent((event) => {
      if (event.type === 'progress') {
        // The label is written to be shown verbatim: "Resolving",
        // "Ojjul Nar Combine considers".
        setBusy(event.busy ? event.label : null);
      } else if (event.type === 'state') {
        setView((prev) => spliceLog(prev, event.view));
        setNeedsCampaign(false);
        // An event's flavour line lands on a push after the turn that made
        // it. Written onto the card's own message, so it stays when the next
        // turn's briefing replaces this one.
        const dressed = (event.view.briefing?.events ?? []).filter((e) => e.flavour !== null);
        if (dressed.length > 0) {
          setMessages((prev) =>
            prev.map((m) => {
              const live = m.event && dressed.find((e) => e.id === m.event!.id);
              return live && m.event!.flavour !== live.flavour ? { ...m, event: { ...m.event!, flavour: live.flavour } } : m;
            }),
          );
        }
      } else if (event.type === 'reaction') {
        // Said the moment it arrives. `endTurn` also returns the full set, so
        // the ids that came through live are remembered and skipped there —
        // otherwise every answer would appear twice, and a stream that
        // duplicates is worse than one that waits.
        const r = event.reaction;
        spokenLive.current.add(r.factionId);
        say(`${r.factionName}: ${r.narrative}`, 'faction', r.color);
        if (r.approach) {
          say(`${r.factionName} asks to talk: ${r.approach.opening}`, 'faction', r.color);
          say(`→ /talk ${r.factionId} — ${r.approach.about}`, 'brief');
        }
      } else if (event.type === 'error') {
        say(event.message, 'error');
      }
    });
  }, [say]);

  /* ---------------- intents ---------------- */

  const guard = useCallback(
    async (work: () => Promise<void>): Promise<void> => {
      try {
        await work();
      } catch (err) {
        if (err instanceof ApiError && err.isBusy) {
          // Expected: something else is running. Not worth alarming anyone.
          say('Still working on the previous request…', 'system');
          return;
        }
        say(err instanceof Error ? err.message : String(err), 'error');
        if (err instanceof ApiError && (err.isAuth || err.isSpendCap)) setSettingsOpen(true);
      }
    },
    [say],
  );

  const start = useCallback(
    (factionId: string, maxTurns: number, sandboxEvent?: RimEventKind) =>
      guard(async () => {
        // A sandbox gets its own save, so looking at an event never overwrites
        // the campaign being played.
        const v = await api.newCampaign(
          factionId,
          sandboxEvent ? `sandbox_${sandboxEvent}` : 'campaign',
          maxTurns,
          sandboxEvent,
        );
        await showFeedOf(v, true);
        setView(v);
        setNeedsCampaign(false);
        say(`You command the ${v.state.factions.find((f) => f.id === factionId)?.name}.`, 'system');
        if (v.maxTurns !== null) {
          say(`The campaign runs ${v.maxTurns} turns. Make them count.`, 'brief');
        }
        if (v.sandboxEvent) {
          say(`Sandbox: only ${rimEventTitle(v.sandboxEvent).toLowerCase()} fires, every turn. End a turn to see it.`, 'brief');
        }
      }),
    [guard, say, showFeedOf],
  );

  const resume = useCallback(
    (name: string) =>
      guard(async () => {
        const v = await api.resume(name);
        await showFeedOf(v, false);
        setView(v);
        setNeedsCampaign(false);
        say(`Resumed "${name}" at turn ${v.state.turn}.`, 'system');
      }),
    [guard, say, showFeedOf],
  );

  const act = useCallback(
    (text: string) =>
      guard(async () => {
        say(`> ${text}`, 'you');
        const outcome = await api.action(text);
        // One word for what came of it (`outcomeKind`), read here once. The
        // five non-ordinary kinds each end the handler; `rolled` and `sent`
        // fall through to the ordinary account below.
        switch (outcome.kind) {
          case 'refused': {
            // Your own faction said no. Distinct from a failed roll, and from a
            // rejected op — nothing was attempted at all.
            const refusal = outcome.refusal!;
            sayWithArt(
              `${refusal.by} refuse the order: ${refusal.reason}`,
              'refusal',
              'refusal',
              refusalAlt(refusal, 'will not carry the order out'),
            );
            // The breached line is NOT said here: both refusal paths already put
            // `Breached: …` in `notes`, so saying it as well printed it twice.
            say(outcome.narrative, 'narrative');
            for (const note of outcome.notes) say(note, 'system');
            return;
          }
          case 'out_of_actions':
            // The turn's actions are spent. Not a failure and not a ruling about
            // the world — the one non-outcome that is purely about pacing, and
            // the only one that costs nothing to discover.
            sayWithArt(
              outcome.narrative,
              'system',
              'out-of-actions',
              `No actions left this turn (${outcome.outOfActions!.perTurn} per turn). End the turn to continue.`,
            );
            for (const note of outcome.notes) say(note, 'system');
            return;
          case 'inadmissible':
          case 'unexpressed':
            // The world does not permit the attempt, as distinct from permitting
            // it and having it go badly. Nothing was rolled and nothing staged.
            sayWithArt(
              outcome.narrative,
              'narrative',
              'inadmissible',
              outcome.kind === 'unexpressed'
                ? `Nothing in the game does that yet: ${outcome.inadmissible}`
                : `That cannot be attempted: ${outcome.inadmissible}`,
            );
            for (const note of outcome.notes) say(note, 'system');
            return;
          case 'negotiation': {
            // Not a failure and not a refusal: the thing is reasonable, it just
            // needs someone else to agree, and agreement lives in a channel.
            const n = outcome.negotiation!;
            sayWithArt(
              outcome.narrative,
              'narrative',
              'negotiation',
              `Not yours to declare: ${n.what} needs the agreement of ${
                n.withFactionIds.map(nameOf).join(', ') || 'another power'
              }.`,
            );
            for (const note of outcome.notes) say(note, 'system');
            say(`→ ${n.channels}`, 'brief');
            return;
          }
          case 'rolled':
          case 'sent':
            break;
          case 'agreed':
          case 'nothing_agreed':
            // An accord's kinds; a declaration never carries one.
            break;
        }
        if (outcome.defiance) {
          // Your institutions objected and carried the order out anyway. The
          // field was on the wire and the browser never read it, so the most
          // consequential thing a declaration can do to a faction arrived as an
          // ordinary grey note among the others.
          sayWithArt(
            `${outcome.defiance.by} object, and the order goes out anyway: ${outcome.defiance.reason}`,
            'refusal',
            'defiance',
            refusalAlt(outcome.defiance, 'carry the order out under protest'),
          );
        }
        if (outcome.check) {
          const c = outcome.check;
          const sign = c.modifier >= 0 ? '+' : '';
          say(
            `${c.stat} · d20 ${c.roll}${sign}${c.modifier} = ${c.total} vs DC ${c.difficulty} → ${c.outcome.replace('_', ' ')}`,
            'check',
          );
        }
        say(outcome.narrative, 'narrative');
        for (const note of outcome.notes) say(note, 'system');
        for (const r of outcome.rejections) say(`rejected [${r.code}] ${r.message}`, 'error');
        say(`declared — lands on end of turn`, 'system');
      }),
    [guard, say, sayWithArt, nameOf],
  );


  const queueEndings = useCallback(
    (settled: readonly BattleReport[]) => {
      const fresh = unseenEndings(settled, seenEndings.current);
      if (fresh.length === 0) return;
      for (const b of fresh) {
        seenEndings.current.add(b.id);
        const e = endingOf(b);
        say(`${b.systemName}: ${e.headline}. ${e.lines.join(' ')}`.trim(), 'brief');
      }
      setEndings((prev) => [...prev, ...fresh]);
    },
    [say],
  );

  /** What an end of turn, or a battle choice that finished it, has to say. */
  const tell = useCallback(
    (outcome: TurnOutcomeResponse) => {
      const reactions = () => {
        for (const r of outcome.reactions) {
          // Already said, as it landed. Only a client that missed the stream —
          // a dropped connection, a reload mid-turn — falls through to here.
          if (spokenLive.current.has(r.factionId)) continue;
          say(`${r.factionName}: ${r.narrative}`, 'faction', r.color);
          // An approach is an invitation, never a channel opened on the
          // player's behalf: a channel disables the command line and End Turn,
          // so opening one unbidden would hijack a turn they did not spend.
          if (r.approach) {
            say(`${r.factionName} asks to talk: ${r.approach.opening}`, 'faction', r.color);
            say(`→ /talk ${r.factionId} — ${r.approach.about}`, 'brief');
          }
        }
        for (const r of outcome.rejections) say(`rejected [${r.code}] ${r.message}`, 'error');
      };
      if (outcome.combat) {
        reactions();
        queueEndings(outcome.combat.settled);
        if (outcome.combat.need.what === 'parley') {
          say(`Battle over ${outcome.combat.siteName}.`, 'brief');
        }
        fought.current = true;
        return;
      }
      if (fought.current) {
        fought.current = false;
        queueEndings(outcome.briefing.battles);
      }
      say(`── Turn ${outcome.briefing.turn} ──`, 'system');
      // What the Rim did on its own, first: it is the one thing this turn
      // nobody chose, and a card is what keeps it from scrolling past.
      for (const event of outcome.briefing.events.filter((e) => !e.ongoing)) {
        setMessages((prev) =>
          [...prev, { id: nextMessageId++, text: event.text, tone: 'system' as const, event }].slice(-FEED_CAP),
        );
      }
      say(
        outcome.applied > 0
          ? `Applied ${outcome.applied} declared action${outcome.applied === 1 ? '' : 's'}.`
          : 'You declared nothing this turn.',
        'system',
      );
      reactions();
    },
    [say, queueEndings],
  );

  const endTurn = useCallback(
    () =>
      guard(async () => {
        spokenLive.current.clear();
        // The player's battles stop the turn for the battle screen.
        tell(await api.endTurn(true));
      }),
    [guard, tell],
  );

  /** One choice in the battle the turn stopped at. */
  const battle = useCallback(
    (order: BattleOrderRequest) =>
      guard(async () => {
        fought.current = true;
        tell(await api.battle(order));
      }),
    [guard, tell],
  );

  /** The ending on screen has been read. */
  const dismissEnding = useCallback(() => setEndings((prev) => prev.slice(1)), []);

  const discard = useCallback(
    (index?: number) =>
      guard(async () => {
        const { discarded, kept } = await api.discardStaged(index);
        say(
          [
            discarded > 0 ? `Withdrew ${discarded} declared action(s).` : 'Nothing could be withdrawn.',
            // Said, because a "discard all" that leaves rows behind otherwise
            // reads as a button that did not work.
            index === undefined && kept > 0
              ? `${kept} stay: what was already rolled or refused is a fact of this turn.`
              : '',
          ]
            .filter(Boolean)
            .join(' '),
          'system',
        );
      }),
    [guard, say],
  );

  /**
   * One cheat. What it did is said in the feed and nowhere else — the server
   * logs it under a kind no prompt is ever handed.
   */
  const cheat = useCallback(
    (c: Cheat) =>
      guard(async () => {
        const { notes, rejections } = await api.cheat(c);
        notes.forEach((n) => say(`[cheat] ${n}`, 'system'));
        rejections.forEach((r) => say(`[cheat refused] ${r.message}`, 'error'));
      }),
    [guard, say],
  );

  /** Organise a fleet of the player's — see `fleets.ts`. Free; staged with the turn. */
  const organise = useCallback(
    (request: OrganiseRequest) =>
      guard(async () => {
        const { notes } = await api.organise(request);
        notes.forEach((n) => say(n, 'system'));
      }),
    [guard, say],
  );

  const talk = useCallback(
    (factionId: string, text: string, strike: string[] = []) =>
      guard(async () => {
        const name = view?.state.factions.find((f) => f.id === factionId)?.name ?? factionId;
        const color = view?.state.factions.find((f) => f.id === factionId)?.displayColor;
        say(`You → ${name}: ${text}`, 'you');
        const { reply } = await api.talk(factionId, text, strike);
        say(`${name}: ${reply}`, 'faction', color);
      }),
    [guard, say, view],
  );

  /**
   * Ask the power's own counsellor what it is worried about.
   *
   * Rendered as `faction` rather than `system`, because it is somebody
   * speaking — the same class of thing as a diplomatic reply, and the opposite
   * of the grey machine notes around it. The one line of chrome is who said it:
   * without a speaker the counsel reads as the game explaining itself, which is
   * exactly the register it is written to avoid.
   */
  const advisor = useCallback(
    (question?: string) =>
      guard(async () => {
        const asked = question?.trim() || undefined;
        say(asked ? `> counsel: ${asked}` : '> counsel', 'you');
        const outcome = await api.advisor(asked);
        if (outcome.outOfActions) {
          sayWithArt(
            outcome.counsel,
            'system',
            'out-of-actions',
            `No actions left this turn (${outcome.outOfActions.perTurn} per turn). End the turn to continue.`,
          );
          return;
        }
        say(`${outcome.speaker} — to the ${outcome.title}`, 'brief');
        say(outcome.counsel, 'faction');
      }),
    [guard, say, sayWithArt],
  );

  const endTalk = useCallback(
    (factionId: string) =>
      guard(async () => {
        const outcome = await api.endTalk(factionId);
        // An accord is held to the same lines as a declared order, so the same
        // two non-outcomes can come back from a channel: a red line refuses the
        // WHOLE accord, a compulsion lets it stand and charges. Both were on the
        // wire and neither was drawn, which left the most consequential thing a
        // conversation can do arriving as an ordinary narrative line.
        if (outcome.kind === 'refused' && outcome.refusal) {
          sayWithArt(
            `${outcome.refusal.by} will not ratify the accord: ${outcome.refusal.reason}`,
            'refusal',
            'refusal',
            refusalAlt(outcome.refusal, 'will not put their name to the accord'),
          );
        } else if (outcome.defiance) {
          sayWithArt(
            `${outcome.defiance.by} object, and the accord stands anyway: ${outcome.defiance.reason}`,
            'refusal',
            'defiance',
            refusalAlt(outcome.defiance, 'let the accord stand under protest'),
          );
        }
        say(outcome.narrative, 'narrative');
        for (const note of outcome.notes) say(note, 'system');
        for (const r of outcome.rejections) say(`rejected [${r.code}] ${r.message}`, 'error');
        if (outcome.kind !== 'refused') {
          say(outcome.kind === 'agreed' ? 'Agreement declared — lands on end of turn.' : 'Nothing was agreed.', 'system');
        }
      }),
    [guard, say, sayWithArt],
  );

  /**
   * Write the campaign to disk as a save file (.tar.gz).
   *
   * Not behind `guard`, so it reports its own errors — but it still waits its
   * turn behind any call in flight, because the save has to be of the campaign
   * that call leaves behind.
   */
  const exportCampaign = useCallback(async () => {
    try {
      const { filename, size } = await api.exportCampaign();
      say(`Saved ${filename} (${(size / 1024).toFixed(1)} kB).`, 'system');
      say('Load it from the title screen, or resume it from a terminal with: pnpm resume <file>', 'system');
    } catch (err) {
      say(err instanceof Error ? err.message : String(err), 'error');
    }
  }, [say]);

  const importCampaign = useCallback(
    (file: File) =>
      guard(async () => {
        const outcome = await api.importCampaign(file);
        // A save file carries no feed: what was said on another machine is not here.
        await showFeedOf(outcome.view, true);
        setView(outcome.view);
        setNeedsCampaign(false);
        say(
          `Loaded "${outcome.name}" — turn ${outcome.turn}, ${outcome.journalEntries} journal entries, exported ${outcome.exportedAt.slice(0, 16).replace('T', ' ')}.`,
          'system',
        );
      }),
    [guard, say, showFeedOf],
  );

  /**
   * Put the faction picker back up, without touching the campaign on the
   * server.
   *
   * A finished campaign had **no exit**: `needsCampaign` is only ever set by a
   * cold start returning 409, so once one was loaded a player read the epilogue
   * and sat there — the command line is disabled on a read-only campaign, End
   * Turn does nothing, and nothing on screen offered anything else.
   *
   * Client-side on purpose. The server holds one campaign per process and
   * `POST /api/campaign/new` replaces it, so there is nothing to unload and no
   * route to add; what was missing was a way back to the screen that calls it.
   * Leaving the finished campaign in place is also what keeps **Back** honest —
   * the ending is still there if the player changes their mind, and it is not
   * lost until they actually start something else.
   */
  const leaveCampaign = useCallback(() => setNeedsCampaign(true), []);

  /** Back into the campaign the picker is sitting in front of. */
  const rejoinCampaign = useCallback(() => setNeedsCampaign(false), []);

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  return {
    view,
    needsCampaign,
    settingsOpen,
    openSettings,
    closeSettings,
    leaveCampaign,
    rejoinCampaign,
    exportCampaign,
    advisor,
    importCampaign,
    busy,
    messages,
    fatal,
    connected,
    say,
    start,
    resume,
    act,
    endTurn,
    battle,
    endings,
    dismissEnding,
    discard,
    cheat,
    organise,
    talk,
    endTalk,
  };
}

/**
 * Alt text for a refusal or a defiance.
 *
 * The breached line is the part worth carrying: the picture is a scene, and a
 * reader who never sees it should still learn who objected and to what.
 */
function refusalAlt(
  it: { by: string; reason: string; violated: string },
  what: string,
): string {
  const line = it.violated || it.reason;
  return line ? `${it.by} ${what}: ${line}` : `${it.by} ${what}.`;
}

/** Scroll a feed element to the bottom whenever it grows. */
export function useStickToBottom(dep: unknown): React.RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [dep]);
  return ref;
}
