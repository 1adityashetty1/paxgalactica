import { describe, expect, it } from 'vitest';
import { ROUTES, type CampaignView, type TurnOutcomeResponse } from '../src/api/contract.js';
import { Campaign } from '../src/engine/campaign.js';
import { MemoryCampaignStore } from '../src/engine/store.js';
import { GameSession, type SessionSnapshot } from '../src/server/session.js';
import { handleStateless } from '../src/server/stateless.js';
import type { EngagementView } from '../src/domain/battle.js';

/**
 * End Turn stops at the player's battle and waits for the battle screen
 * (`docs/design-2026-12-07-combat.md` §5). Every request here is a fresh
 * server, as in `stateless.test.ts`: the battle in progress travels in the
 * snapshot and nowhere else.
 */

const call = (path: string, session: unknown, body: unknown = {}) =>
  handleStateless('POST', path, { session, body }, { store: new MemoryCampaignStore() });

/** The Confederacy, played, with a fleet already sailing on Arkane's defended world next door. */
async function sailing(): Promise<SessionSnapshot> {
  const res = await call(ROUTES.newCampaign, null, { factionId: 'drajk', name: 'raid' });
  const s = new GameSession(new MemoryCampaignStore());
  s.restore(res.session!);
  const campaign = (s as unknown as { campaign: Campaign }).campaign;
  // The board is set up through the engine, so the campaign still replays.
  campaign.commit(
    [
      { op: 'adjust_ships', factionId: 'drajk', systemId: 'ark-5', delta: 14, hull: 'battleship' },
      { op: 'adjust_ships', factionId: 'drajk', systemId: 'ark-5', delta: 6, hull: 'escort' },
      { op: 'adjust_ships', factionId: 'drajk', systemId: 'ark-5', delta: 4, hull: 'lifter' },
      { op: 'adjust_ships', factionId: 'freeworlds', systemId: 'ark-6', delta: 12, hull: 'battleship' },
    ],
    'engine', 'setup', undefined, 'engine',
  );
  const force = campaign.state.systems.find((x) => x.id === 'ark-5')!.ships.drajk!;
  campaign.commit(
    [{ op: 'issue_order', factionId: 'drajk', type: 'fleet_movement', originId: 'ark-5', targetId: 'ark-6', force }],
    'model', 'sail', 'drajk',
  );
  expect(campaign.state.pendingOrders.some((o) => o.targetId === 'ark-6')).toBe(true);
  return s.snapshot()!;
}

type Step = { session: SessionSnapshot; out: TurnOutcomeResponse };
const step = async (path: string, session: SessionSnapshot, body: unknown): Promise<Step> => {
  const res = await call(path, session, body);
  expect(res.result.status, JSON.stringify(res.result.body)).toBe(200);
  return { session: res.session!, out: res.result.body as TurnOutcomeResponse };
};

describe('the battle screen, end to end', () => {
  it('leaves a waiting battle behind when another campaign is started or resumed', async () => {
    const { session, out } = await step(ROUTES.endturn, await sailing(), { fight: true });
    expect(out.combat).not.toBeNull();
    const fresh = await call(ROUTES.newCampaign, session, { factionId: 'meridian', name: 'other' });
    expect((fresh.result.body as CampaignView).combat).toBeNull();
    expect(fresh.session!.combat ?? null).toBeNull();
  });

  it('fights by doctrine when the client did not ask to fight', async () => {
    const { out } = await step(ROUTES.endturn, await sailing(), {});
    expect(out.combat).toBeNull();
  });

  it('stops at the parley, the opening, then each round, then lands the turn', async () => {
    let { session, out } = await step(ROUTES.endturn, await sailing(), { fight: true });
    // Not at war with Arkane: the fleet is asked first whether it attacks.
    const arriving = out.combat as EngagementView;
    expect(arriving.need).toEqual({ what: 'approach', round: 0 });
    expect((await call(ROUTES.battle, session, { battleId: arriving.battleId, ground: 'take' })).result.status).toBe(400);
    ({ session, out } = await step(ROUTES.battle, session, { battleId: arriving.battleId, approach: 'attack' }));
    const first = out.combat as EngagementView;
    expect(first.need).toEqual({ what: 'parley', round: 0 });
    // The other side speaks, and the terms it would take are on the table.
    expect(first.speech).toBeTruthy();
    expect(first.terms.map((t) => t.term)).toEqual(['fight', 'they_withdraw', 'we_withdraw', 'pay', 'surrender']);
    const turnBefore = ((await call(ROUTES.campaign, session)).result.body as CampaignView).state.turn;

    // Nothing else may be done while the battle waits.
    expect((await call(ROUTES.endturn, session, {})).result.status).toBe(409);
    // The view carries it, so a reload opens on the battle.
    expect(((await call(ROUTES.campaign, session)).result.body as CampaignView).combat?.battleId).toBe(first.battleId);
    // Nor saved: the journal holds the turn's reactions and not its tick.
    expect((await call(ROUTES.exportCampaign, session)).result.status).toBe(409);
    // A wrong kind of answer is refused.
    expect((await call(ROUTES.battle, session, { battleId: first.battleId, opening: 'direct' })).result.status).toBe(400);
    const closed = first.terms.find((t) => !t.open);
    if (closed) {
      expect((await call(ROUTES.battle, session, { battleId: first.battleId, parley: { term: closed.term } })).result.status).toBe(400);
    }

    const fought = new Map<string, EngagementView>();
    let guard = 0;
    while (out.combat && guard++ < 40) {
      const v = out.combat;
      // A stop carries the player's battles already settled this turn, so the
      // screen can show how each ended before the next one's parley.
      expect(v.settled.map((b) => b.id)).toEqual([...fought.keys()].filter((id) => id !== v.battleId));
      fought.set(v.battleId, v);
      const body =
        v.need.what === 'parley'
          ? { battleId: v.battleId, parley: { term: 'fight' } }
          : v.need.what === 'opening'
          ? { battleId: v.battleId, opening: v.side === 'attack' ? 'direct' : 'hold_line' }
          : v.need.what === 'round'
            ? { battleId: v.battleId, round: { posture: 'press' } }
            : { battleId: v.battleId, ground: 'take' };
      if (v.need.what === 'round') {
        expect(v.rounds.filter((r) => r.round !== undefined)).toHaveLength(v.need.round - 1);
        expect(v.approach).not.toBeNull();
      }
      ({ session, out } = await step(ROUTES.battle, session, body));
    }
    expect(out.combat).toBeNull();
    // The landed turn reports each of them as the player's, with how it ended.
    for (const id of fought.keys()) {
      const b = out.briefing.battles.find((x) => x.id === id);
      expect(b?.commanded).toBe(fought.get(id)!.side);
      expect(b?.end).toBeDefined();
    }
    // Our attack on Arkane was one of them.
    expect([...fought.values()].map((v) => `${v.siteId}:${v.side}`)).toContain('ark-6:attack');

    const view = (await call(ROUTES.campaign, session)).result.body as CampaignView;
    expect(view.state.turn).toBe(turnBefore + 1);
    expect(view.combat).toBeNull();

    // The journal carries the choices, and the campaign replays to the same world.
    const campaign = Campaign.fromSnapshot(session.campaign, 'elsewhere', new MemoryCampaignStore());
    const tick = campaign.journal.entries.filter((e) => e.kind === 'tick').at(-1) as { battles?: Record<string, unknown> };
    expect(Object.keys(tick.battles ?? {}).sort()).toEqual([...fought.keys()].sort());
    expect(campaign.verifyReplay().ok).toBe(true);
  });
});
