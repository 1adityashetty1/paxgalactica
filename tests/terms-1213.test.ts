import { describe, expect, it } from 'vitest';
import type { EngagementView } from '../src/domain/battle.js';
import { jumpsFrom } from '../src/domain/graph.js';
import { hullsIn, type ShipStack } from '../src/domain/hulls.js';
import { applyOps, BattleNeedsOrders, tickTurn } from '../src/domain/reducer.js';
import { setStackAt, type WorldState } from '../src/domain/state.js';
import { createSeedState } from '../src/seed/scenario.js';
import { battleOrderRefusal } from '../src/server/session.js';

/**
 * The adversarial playtest of the parley and the battle (bughunt 2026-12-13):
 * a side leaving under terms leaves clean, the price paid is the price asked,
 * and a choice the battle would ignore is refused.
 */

const sys = (s: WorldState, id: string) => s.systems.find((x) => x.id === id)!;
const faction = (s: WorldState, id: string) => s.factions.find((f) => f.id === id)!;

function atWar(s: WorldState, a: string, b: string): WorldState {
  faction(s, a).disposition[b] = -80;
  faction(s, b).disposition[a] = -80;
  return s;
}

/** `attacker` (played) sails from `from` on `to`, held by `holder` with `defence` over it. */
function board(attacker: string, holder: string, from: string, to: string, force: ShipStack, defence: ShipStack): WorldState {
  const s = atWar(createSeedState(attacker), attacker, holder);
  setStackAt(sys(s, from), attacker, force);
  setStackAt(sys(s, to), holder, defence);
  const issued = applyOps(
    s,
    [{ op: 'issue_order', factionId: attacker, type: 'fleet_movement', originId: from, targetId: to, force }],
    'model',
    attacker,
  );
  expect(issued.rejections).toEqual([]);
  return issued.state;
}

/** Drajk on Arkane's Pell Reach, with `defence` over it. */
const onPell = (defence: ShipStack) =>
  board('drajk', 'freeworlds', 'ark-5', 'ark-6', { battleship: 14, escort: 6, lifter: 4 }, defence);

function stopAt(s: WorldState, choices: Record<string, object> = {}): { before: WorldState; id: string; view: EngagementView } {
  for (let i = 0; i < 6; i++) {
    try {
      s = tickTurn(s, {}, { interactive: true, choices }).state;
    } catch (e) {
      if (!(e instanceof BattleNeedsOrders)) throw e;
      return { before: s, id: e.battleId, view: e.view };
    }
  }
  throw new Error('no stop');
}

const price = (v: EngagementView) => v.terms.find((t) => t.term === 'pay')!.price!;

describe('a side that leaves under terms leaves clean', () => {
  it('a defender paid to leave lands no transports, and keeps them', () => {
    const { before, id, view } = stopAt(onPell({ battleship: 3, lifter: 4 }));
    const garrison = sys(before, 'ark-6').garrison;
    const lifters = (s: WorldState) => s.systems.reduce((n, x) => n + (x.ships.freeworlds?.lifter ?? 0), 0);
    const out = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'pay', pay: price(view) }, ground: 'hold' } } });
    expect(out.report.battles[0]!.end?.terms).toBe('pay');
    expect(sys(out.state, 'ark-6').garrison).toBeLessThanOrEqual(Math.max(garrison, sys(out.state, 'ark-6').garrisonMax));
    expect(out.state.eventLog.some((e) => /puts \d+ troops? down/.test(e.text))).toBe(false);
    expect(lifters(out.state)).toBe(lifters(before));
  });

  it('pays the price asked, and says what moved', () => {
    const { before, id, view } = stopAt(onPell({ battleship: 3 }));
    const p = price(view);
    const leave = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'they_withdraw' } } } }).state;
    const out = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'pay', pay: p * 100 } } } });
    expect(faction(leave, 'drajk').credits - faction(out.state, 'drajk').credits).toBe(p);
    expect(faction(out.state, 'freeworlds').credits - faction(leave, 'freeworlds').credits).toBe(p);
    expect(out.state.eventLog.some((e) => e.text.includes(`pays Arkane Free Worlds ${p} `))).toBe(true);
  });

  it('a defender withdrawing goes to its nearest world, not its richest', () => {
    const { before, id, view } = stopAt(onPell({ battleship: 3 }));
    const out = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'pay', pay: price(view) } } } });
    const jumps = jumpsFrom(out.state.systems, 'ark-6');
    const near = Math.min(
      ...out.state.systems.filter((x) => x.id !== 'ark-6' && x.controllerFactionId === 'freeworlds').map((x) => jumps.get(x.id) ?? 99),
    );
    const landed = out.state.systems.filter((x) => x.id !== 'ark-6' && (x.ships.freeworlds?.battleship ?? 0) > (sys(before, x.id).ships.freeworlds?.battleship ?? 0));
    expect(landed.length).toBe(1);
    expect(jumps.get(landed[0]!.id)).toBe(near);
  });

  it('charges the Vigil for paying pirates off the field, and says so at the parley', () => {
    const s = board('vigil', 'drajk', 'ark-6', 'ark-5', { battleship: 14, escort: 6, lifter: 4 }, { battleship: 3 });
    const { before, id, view } = stopAt(s);
    const pay = view.terms.find((t) => t.term === 'pay')!;
    expect(pay.open).toBe(true);
    expect(pay.costs).toMatch(/no accommodation with pirates/);
    const out = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'pay', pay: pay.price } } } });
    expect(faction(out.state, 'vigil').dissent).toBeGreaterThanOrEqual(faction(before, 'vigil').dissent + 15);
  });

  it('counts the troops aboard at the parley', () => {
    const { view } = stopAt(onPell({ battleship: 12 }));
    expect(view.need.what).toBe('parley');
    expect(view.troops).toBe(24);
  });
});

describe('the battle says what happened', () => {
  it('a standoff round with no boats on either side fires nothing', () => {
    const { before, id } = stopAt(onPell({ battleship: 12 }));
    const out = tickTurn(before, {}, {
      choices: { [id]: { parley: { term: 'fight' }, opening: 'standoff' } },
      measure: { defend: { opening: 'hold_line' } },
    });
    const notes = out.report.battles[0]!.rounds.map((r) => r.note);
    expect(notes.some((n) => /on both sides/.test(n))).toBe(false);
    expect(notes.some((n) => /neither side has/.test(n))).toBe(true);
  });

  it('a storming counts the transports that put the garrison ashore', () => {
    const { before, id } = stopAt(onPell({ battleship: 1 }));
    const out = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'they_withdraw' }, ground: 'take' } } });
    const b = out.report.battles[0]!;
    expect(b.end?.ground).toBe('taken');
    expect(out.state.eventLog.some((e) => /storms Pell Reach.*spending \d+ more/.test(e.text))).toBe(true);
  });
});

describe('a choice the battle would ignore is refused', () => {
  const at = (s: WorldState, choices: Record<string, object> = {}) => stopAt(s, choices);

  it('a payment other than the price', () => {
    const { view } = at(onPell({ battleship: 3 }));
    expect(battleOrderRefusal(view, { battleId: view.battleId, parley: { term: 'pay', pay: price(view) + 1 } })).toMatch(/no less and no more/);
    expect(battleOrderRefusal(view, { battleId: view.battleId, parley: { term: 'pay', pay: price(view) } })).toBeNull();
  });

  it('placing classes the side does not have, or nobody where they fight', () => {
    const first = at(onPell({ battleship: 12 }));
    const { view } = at(first.before, { [first.id]: { parley: { term: 'fight' } } });
    expect(view.need.what).toBe('opening');
    const send = (deployment: object) => battleOrderRefusal(view, { battleId: view.battleId, opening: 'direct', deployment } as never);
    expect(send({ torpedo_boat: 'wing' })).toMatch(/has no/);
    expect(send({ battleship: 'reserve', escort: 'reserve' })).toMatch(/all in reserve/);
    expect(send({ escort: 'reserve' })).toBeNull();
  });

  it('a crusader withdrawing, and committing an empty or spent reserve', () => {
    const s = board('vigil', 'drajk', 'ark-6', 'ark-5', { battleship: 14, escort: 6, lifter: 4 }, { battleship: 12 });
    const first = at(s);
    const opening = at(first.before, { [first.id]: { parley: { term: 'fight' } } });
    const { view } = at(opening.before, { [first.id]: { parley: { term: 'fight' }, opening: 'direct', deployment: { escort: 'line' } } });
    expect(view.need.what).toBe('round');
    expect(view.mayWithdraw).toBe(false);
    const round = (r: object) => battleOrderRefusal(view, { battleId: view.battleId, round: r } as never);
    expect(round({ withdraw: true })).toMatch(/does not allow a withdrawal/);
    // Only the lifters stand in reserve, and they are something to commit.
    expect(round({ commit: true })).toBeNull();
    const bare = { ...view, attackers: view.attackers.map((c) => ({ ...c, positions: c.positions && { ...c.positions, reserve: {} } })) };
    expect(battleOrderRefusal(bare, { battleId: view.battleId, round: { commit: true } } as never)).toMatch(/nothing in reserve/);
    const spent = { ...view, committed: { attack: true, defend: false } };
    expect(battleOrderRefusal(spent, { battleId: view.battleId, round: { commit: true } } as never)).toMatch(/already committed/);
    expect(hullsIn(view.attackers[0]!.stack)).toBeGreaterThan(0);
  });
});
