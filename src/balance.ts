import { linesCrossed } from './domain/acts.js';
import { applyOps, tickTurn, type LegacyRules } from './domain/reducer.js';
import type { RimEvent } from './domain/events.js';
import { createSeedState } from './seed/scenario.js';
import { BOTS, brokeredAccords, held, proposeFor } from './domain/initiative.js';
import { fleetStrengthOf, ledgerFor, type WorldState } from './domain/state.js';
import { routeEarnings, tradeRoutes } from './domain/trade.js';

/**
 * Balance harness: five doctrine bots, the real reducer, no model calls.
 *
 * Balancing by staring at turn-0 ledgers was misleading — it measured the
 * opening position rather than the game. What matters is whether a doctrine
 * *pays off when played*: whether the extortionist's tolls actually fund it,
 * whether the smuggler can close the gap by raiding, whether the crusader's
 * conquests outrun their upkeep, and whether anyone runs away with the map.
 *
 * Each bot plays its faction's declared character as literally as the
 * mechanics allow. They are deliberately simple and deterministic — no
 * `Math.random`, no lookahead — because the point is to exercise the ECONOMY,
 * not to play well. A clever bot would hide balance problems by routing around
 * them.
 *
 *   pnpm balance            30 turns, summary table
 *   pnpm balance 50 --trace per-turn trace
 */


/* ------------------------------------------------------------------ */
/* Run                                                                  */
/* ------------------------------------------------------------------ */

export interface Snapshot {
  turn: number;
  perFaction: Record<
    string,
    { net: number; territory: number; routes: number; tolls: number; raided: number; internal: number;
      fleet: number; credits: number; systems: number }
  >;
  openness: number;
  uncollected: number;
  /** factionId -> how everyone else sees them, for reading the politics. */
  disposition: Record<string, Record<string, number>>;
  /** What the Rim did on its own this turn (item 124): at most one. */
  events: RimEvent[];
  /** viewer -> subject -> how well it knows them, at the end of this turn. */
  intel: Record<string, Record<string, number>>;
  /** Counter-intelligence sweeps running at the end of this turn. */
  sweeps: number;
  /** Operatives taken so far, by owner. */
  caught: Record<string, number>;
  /** Rows of memory held, all powers together. */
  sightings: number;
  /** What worlds did on their own this turn — see `regard.ts`. */
  worlds: { joined: [string, string][]; rose: [string, string][]; restless: number };
  /** Worlds answering to nobody at the end of this turn. */
  independent: number;
  /** What the bots agreed between themselves this turn, by accord label, as applied. */
  accords: string[];
  /** Allies called to war by a defence pact this turn. */
  calls: string[];
  /** estateId -> favour at the end of this turn — see `seats.ts`. Empty with no court. */
  estates: Record<string, number>;
  /** factionId -> what its resentful notables kept back this turn. */
  withheld: Record<string, number>;
}

export function runBalance(
  turns: number,
  onTurn?: (s: Snapshot, state: WorldState) => void,
  /**
   * Rules to tick under. `{ randomEvents: false }` is the control a sweep of the
   * events is measured against — the board the bots produce on their own.
   */
  legacy: LegacyRules = {},
): Snapshot[] {
  // A control without regard has to open without it too: the seed records it,
  // and a world with none recorded is how the tick knows to leave it alone.
  // The same for the court: no estates in the seed is how the tick leaves them be.
  let state = createSeedState('freeworlds', { regard: legacy.regard !== false, seats: legacy.seats !== false });
  const history: Snapshot[] = [];

  for (let turn = 1; turn <= turns; turn++) {
    // Bots act in a fixed order so the run is reproducible.
    //
    // Through `proposeFor`, not `BOTS[id]` directly, because that is the path
    // `endTurn` takes — and calling the bot raw skipped BOTH post-filters. So
    // the one tool that plays the bots for thirty turns was the one place
    // `honourTreaties` had never run, and a standing gate measured against it
    // would have reported a board it could not have changed. `honourTreaties`
    // is still inert here, since nobody in the harness signs anything; the
    // point is that the harness now exercises whatever guard the game does.
    for (const id of Object.keys(BOTS).sort()) {
      const proposal = proposeFor(
        state,
        id,
        (ops) => applyOps(state, ops, 'model', id, true, legacy).rejections.length === 0,
        (ops) => applyOps(state, ops, 'model', id, false, legacy, 'bot').acts,
      );
      if (proposal) state = applyOps(state, proposal.ops, 'model', id).state;
    }
    // What the bots agree between themselves, as `endTurn` applies it.
    const accords: string[] = [];
    for (const accord of brokeredAccords(state)) {
      const dry = applyOps(state, accord.ops, 'engine', undefined, false, legacy, 'engine');
      if (linesCrossed(state.factions, dry.acts, state.factions.map((f) => f.id)).length > 0) continue;
      const applied = applyOps(state, accord.ops, 'engine', undefined, true);
      if (applied.rejections.length === 0) accords.push(accord.label);
      state = applied.state;
    }
    const logBefore = state.eventLog.length;
    // Every power here is a bot, the seed's player included, so every battle
    // is fought as two bots fight one: in a single exchange.
    const ticked = tickTurn(state, { ...legacy, battleRules: { ...legacy.battleRules, roundedBattles: false } });
    state = ticked.state;
    const calls = state.eventLog
      .slice(logBefore)
      .filter((e) => e.kind === 'diplomacy' && / answers its | honours its (coalition|mutual defence pact) /.test(e.text))
      .map((e) => e.text);

    const earnings = routeEarnings(state);
    const snap: Snapshot = {
      turn,
      accords,
      calls,
      estates: Object.fromEntries(state.factions.flatMap((f) => (f.estates ?? []).map((e) => [e.id, e.favour]))),
      withheld: Object.fromEntries(state.factions.map((f) => [f.id, ledgerFor(state, f.id, earnings).withheld])),
      events: ticked.report.events,
      intel: Object.fromEntries(state.factions.map((f) => [f.id, { ...(f.intel ?? {}) }])),
      sweeps: state.pendingOrders.filter((o) => o.type === 'counter_intelligence').length,
      caught: state.agents.reduce<Record<string, number>>(
        (n, a) => (a.exposed ? { ...n, [a.ownerFactionId]: (n[a.ownerFactionId] ?? 0) + 1 } : n),
        {},
      ),
      sightings: state.sightings.length,
      worlds: {
        joined: (ticked.report.worlds?.joined ?? []).map((w) => [w.systemId, w.factionId]),
        rose: (ticked.report.worlds?.rose ?? []).map((w) => [w.systemId, w.factionId]),
        restless: ticked.report.worlds?.restless.length ?? 0,
      },
      independent: state.systems.filter((x) => x.controllerFactionId === null).length,
      openness: earnings.openness,
      uncollected: earnings.uncollected,
      disposition: Object.fromEntries(
        state.factions.map((f) => [
          f.id,
          Object.fromEntries(
            state.factions.filter((o) => o.id !== f.id).map((o) => [o.id, o.disposition[f.id] ?? 0]),
          ),
        ]),
      ),
      perFaction: Object.fromEntries(
        state.factions.map((f) => {
          // One settlement of the lanes for all five, not five identical ones.
          const l = ledgerFor(state, f.id, earnings);
          return [
            f.id,
            {
              net: l.net, territory: l.territory, routes: l.routes,
              tolls: l.tolls, raided: l.raided, internal: l.internalMarket,
              fleet: fleetStrengthOf(state, f.id), credits: f.credits,
              systems: held(state, f.id).length,
            },
          ];
        }),
      ),
    };
    history.push(snap);
    onTurn?.(snap, state);
  }
  return history;
}
