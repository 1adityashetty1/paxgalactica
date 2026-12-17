import { describe, expect, it } from 'vitest';
import {
  ANSWERS_TO,
  MAX_ROUNDS,
  RoundOrdersSchema,
  deploy,
  fightRounds,
  pastScreenOf,
  rejoin,
  type Answer,
  type Approach,
  type FightInput,
  type RoundOrders,
  type RoundSide,
} from '../src/domain/battle-rounds.js';
import { hullsIn, tonsIn, type ShipStack } from '../src/domain/hulls.js';
import { applyOps, BattleNeedsOrders, tickTurn, type CombatInput } from '../src/domain/reducer.js';
import { createSeedState } from '../src/seed/scenario.js';
import { BOTS, proposeFor } from '../src/domain/initiative.js';
import { setShipsAt, setStackAt, type WorldState } from '../src/domain/state.js';
import type { BattleReport } from '../src/domain/battle.js';

const steady = RoundOrdersSchema.parse({});
const side = (stack: ShipStack, opts: Partial<RoundSide> & { wing?: boolean } = {}): RoundSide => ({
  contingents: new Map([['x', deploy(stack, undefined, opts.wing ?? false)]]),
  mod: 0,
  mayWithdraw: true,
  breakAt: 2,
  ...opts,
});
const fight = (
  attack: RoundSide,
  defend: RoundSide,
  approach: Approach = 'direct',
  answer: Answer = 'guard_flanks',
  orders: (s: 'attack' | 'defend', r: number) => RoundOrders = () => steady,
): ReturnType<typeof fightRounds> => {
  const input: FightInput = {
    attack, defend, approach, answer, salt: 'test', turn: 3,
    ordersFor: (s, r) => orders(s, r),
  };
  return fightRounds(input);
};
/** The same, with each side's boats firing the round they are engaged (journal version 43). */
const fightSalvos = (
  attack: RoundSide,
  defend: RoundSide,
  approach: Approach = 'direct',
  answer: Answer = 'guard_flanks',
  orders: (s: 'attack' | 'defend', r: number) => RoundOrders = () => steady,
): ReturnType<typeof fightRounds> =>
  fightRounds({ attack, defend, approach, answer, salt: 'test', turn: 3, strikeWhenEngaged: true, ordersFor: (s, r) => orders(s, r) });
const left = (m: Map<string, ReturnType<typeof deploy>>): ShipStack => rejoin(m.get('x')!);

describe('the fight in orbit, in rounds', () => {
  it('replays exactly: the same battle is the same battle', () => {
    const a = fight(side({ battleship: 10, escort: 6 }), side({ battleship: 9, escort: 4 }));
    const b = fight(side({ battleship: 10, escort: 6 }), side({ battleship: 9, escort: 4 }));
    expect(JSON.stringify([...a.attack, ...a.defend])).toBe(JSON.stringify([...b.attack, ...b.defend]));
    expect(a.rounds.map((r) => r.roll)).toEqual(b.rounds.map((r) => r.roll));
  });

  it('gives each round its own roll, and stops at MAX_ROUNDS', () => {
    const r = fight(side({ battleship: 30 }), side({ battleship: 30 }));
    expect(r.rounds.length).toBeLessThanOrEqual(MAX_ROUNDS);
    expect(new Set(r.rounds.map((x) => x.roll)).size).toBeGreaterThan(1);
  });

  it('never touches an uncommitted reserve in a straight fight', () => {
    const r = fight(side({ battleship: 10, lifter: 8 }), side({ battleship: 10 }));
    expect(left(r.attack).lifter).toBe(8);
  });

  it('reaches the reserve with an uncountered flank, and not with a guarded one', () => {
    const attacker = () => side({ battleship: 12, torpedo_boat: 6 }, { wing: true });
    const defender = () => ({
      ...side({ battleship: 8 }),
      contingents: new Map([['x', deploy({ battleship: 12, lifter: 10 }, undefined, false)]]),
      mayWithdraw: false,
    });
    const atk = attacker();
    atk.contingents = new Map([['x', deploy({ battleship: 12, torpedo_boat: 6 }, { torpedo_boat: 'wing' }, true)]]);
    const open = fight(atk, defender(), 'flank', 'hold_line');
    const atk2 = attacker();
    atk2.contingents = new Map([['x', deploy({ battleship: 12, torpedo_boat: 6 }, { torpedo_boat: 'wing' }, true)]]);
    const guarded = fight(atk2, defender(), 'flank', 'guard_flanks');
    expect(left(open.defend).lifter ?? 0).toBeLessThan(10);
    expect(left(guarded.defend).lifter ?? 0).toBe(10);
  });

  it('lets a focus on the lift reach transports wherever they stand', () => {
    const r = fight(side({ battleship: 10, lifter: 8 }), side({ battleship: 10 }), 'direct', 'guard_flanks', (s) =>
      s === 'defend' ? { ...steady, focus: 'lift' } : steady,
    );
    expect(left(r.attack).lifter ?? 0).toBeLessThan(8);
  });

  it('fights a standoff at range unless the defender closes', () => {
    const boats = () => side({ battleship: 8, torpedo_boat: 10 });
    const range = fight(boats(), side({ battleship: 8 }), 'standoff', 'hold_line');
    const closed = fight(boats(), side({ battleship: 8 }), 'standoff', 'close_range');
    expect(range.rounds[0]!.kind).toBe('range');
    expect(closed.rounds[0]!.kind).toBe('exchange');
    expect(ANSWERS_TO.close_range).toBe('standoff');
  });

  it('gives the right answer to a direct assault the edge on the first round', () => {
    const held = fight(side({ battleship: 10 }), side({ battleship: 10 }), 'direct', 'hold_line');
    const spread = fight(side({ battleship: 10 }), side({ battleship: 10 }), 'direct', 'guard_flanks');
    expect(held.rounds[0]!.defendFire).toBeGreaterThan(spread.rounds[0]!.defendFire);
    expect(spread.rounds[0]!.attackFire).toBeGreaterThan(held.rounds[0]!.attackFire);
  });

  it('will not let a side that may not withdraw break off', () => {
    const r = fight(side({ battleship: 3 }, { mayWithdraw: false }), side({ battleship: 20 }), 'direct', 'guard_flanks', (s) =>
      s === 'attack' ? { ...steady, withdraw: true } : steady,
    );
    expect(r.end).not.toBe('attacker_withdrew');
  });

  it('ends at once on a withdrawal, before the round is fought', () => {
    const r = fight(side({ battleship: 10 }), side({ battleship: 10 }), 'direct', 'guard_flanks', (s, n) =>
      s === 'attack' && n === 2 ? { ...steady, withdraw: true } : steady,
    );
    expect(r.end).toBe('attacker_withdrew');
    expect(r.rounds).toHaveLength(2);
    expect(r.rounds[1]!.kind).toBe('attacker_withdrew');
  });

  it('pressing deals and takes more than holding steady', () => {
    const pressed = fight(side({ battleship: 10 }), side({ battleship: 10 }), 'direct', 'guard_flanks', (s) =>
      s === 'attack' ? { ...steady, posture: 'press' } : steady,
    );
    const calm = fight(side({ battleship: 10 }), side({ battleship: 10 }));
    expect(pressed.rounds[0]!.attackFire).toBeGreaterThan(calm.rounds[0]!.attackFire);
    expect(tonsIn(rejoin(pressed.attack.get('x')!))).toBeLessThanOrEqual(tonsIn(rejoin(calm.attack.get('x')!)));
  });

  it('loses the orbit with nothing left that can shoot', () => {
    const r = fight(side({ battleship: 20 }), side({ lifter: 5 }));
    expect(r.end).toBe('defender_destroyed');
  });
});

/* --------------------------------------------------------------------------
 * In the reducer: the player's battle, recorded and replayed
 * ------------------------------------------------------------------------ */

const sys = (s: WorldState, id: string) => s.systems.find((x) => x.id === id)!;

/** The Confederacy, played, sails on Arkane's world next door, which is defended. */
function launched(): WorldState {
  const s = createSeedState('drajk');
  setStackAt(sys(s, 'ark-5'), 'drajk', { battleship: 14, escort: 6, lifter: 4 });
  setShipsAt(sys(s, 'ark-6'), 'freeworlds', 8);
  const issued = applyOps(
    s,
    [{ op: 'issue_order', factionId: 'drajk', type: 'fleet_movement', originId: 'ark-5', targetId: 'ark-6', force: { battleship: 14, escort: 6, lifter: 4 } }],
    'model',
    'drajk',
  );
  expect(issued.rejections).toEqual([]);
  return issued.state;
}

/** Tick until the movement lands, with `combat`, and return the battle. */
function land(s: WorldState, combat: CombatInput = {}): { state: WorldState; battle: BattleReport | undefined } {
  for (let i = 0; i < 6; i++) {
    const t = tickTurn(s, {}, combat);
    s = t.state;
    if (t.report.battles.length > 0) return { state: s, battle: t.report.battles[0] };
  }
  return { state: s, battle: undefined };
}

/** The turn the attack lands on, found by ticking without choices. */
function landingTurn(): { before: WorldState; id: string } {
  let s = launched();
  for (let i = 0; i < 6; i++) {
    const t = tickTurn(s);
    if (t.report.battles.length > 0) return { before: s, id: t.report.battles[0]!.id };
    s = t.state;
  }
  throw new Error('no battle');
}

describe('a salvo the round the boats are engaged', () => {
  const stands = { mayWithdraw: false };

  it('fires once, in round 1, from boats in the line', () => {
    const r = fightSalvos(side({ battleship: 10, torpedo_boat: 6 }, stands), side({ battleship: 10 }, stands));
    expect(r.rounds[0]!.strike?.attack).toBeGreaterThan(0);
    for (const rec of r.rounds.slice(1)) expect(rec.strike?.attack ?? 0).toBe(0);
  });

  it('fires from the wing on round 2 of a flank, and not before', () => {
    const atk = side({ battleship: 10, torpedo_boat: 6 }, stands);
    atk.contingents = new Map([['x', deploy({ battleship: 10, torpedo_boat: 6 }, { torpedo_boat: 'wing' }, true)]]);
    const r = fightSalvos(atk, side({ battleship: 10 }, stands), 'flank', 'hold_line');
    expect(r.rounds[0]!.strike?.attack ?? 0).toBe(0);
    expect(r.rounds[1]!.strike?.attack).toBeGreaterThan(0);
  });

  it('holds a reserve of boats until it is committed, and fires then', () => {
    const held = () => {
      const s = side({ battleship: 10, torpedo_boat: 6 }, stands);
      s.contingents = new Map([['x', deploy({ battleship: 10, torpedo_boat: 6 }, { torpedo_boat: 'reserve' }, false)]]);
      return s;
    };
    const never = fightSalvos(held(), side({ battleship: 10 }, stands));
    expect(never.rounds.every((rec) => (rec.strike?.attack ?? 0) === 0)).toBe(true);
    const late = fightSalvos(held(), side({ battleship: 10 }, stands), 'direct', 'guard_flanks', (s, r) =>
      s === 'attack' && r === 2 ? { ...steady, commit: true } : steady,
    );
    expect(late.rounds[0]!.strike?.attack ?? 0).toBe(0);
    expect(late.rounds[1]!.strike?.attack).toBeGreaterThan(0);
  });

  it('goes past what is left of the screen at the heaviest hulls', () => {
    expect(pastScreenOf(12, 0)).toBe(1);
    expect(pastScreenOf(12, 6)).toBe(0.5);
    expect(pastScreenOf(12, 12)).toBe(0);
    const bare = fightSalvos(side({ battleship: 4, torpedo_boat: 20 }, stands), side({ battleship: 8 }, stands));
    const screened = fightSalvos(side({ battleship: 4, torpedo_boat: 20 }, stands), side({ battleship: 8, escort: 20 }, stands));
    const lost = (r: ReturnType<typeof fightRounds>) => 8 - (r.rounds[0]!.after.defend.get('x')!.battleship ?? 0);
    expect(lost(bare)).toBeGreaterThan(lost(screened));
  });

  it('is the whole of a standoff\'s range round', () => {
    const r = fightSalvos(side({ battleship: 8, torpedo_boat: 10 }, stands), side({ battleship: 8 }, stands), 'standoff', 'hold_line');
    expect(r.rounds[0]!.kind).toBe('range');
    expect(r.rounds[0]!.attackFire).toBe(r.rounds[0]!.strike?.attack);
    expect(r.rounds[1]!.strike?.attack ?? 0).toBe(0);
  });

  it('lands before a side breaks off that round', () => {
    const r = fightSalvos(side({ battleship: 20, torpedo_boat: 10 }), side({ battleship: 6 }), 'direct', 'guard_flanks', (s, n) =>
      s === 'defend' && n === 1 ? { ...steady, withdraw: true } : steady,
    );
    expect(r.end).toBe('defender_withdrew');
    expect(r.rounds[0]!.strike?.attack).toBeGreaterThan(0);
    expect(left(r.defend).battleship ?? 0).toBeLessThan(6);
  });
});

describe("the player's battle is fought in rounds", () => {
  it('reports its rounds, its own rolls and how it was opened', () => {
    const { battle } = land(launched());
    expect(battle?.tactics?.commanded).toBe('attack');
    const orbital = battle!.rounds.filter((r) => r.round !== undefined);
    expect(orbital.length).toBeGreaterThan(0);
    expect(orbital.every((r) => r.orders !== undefined)).toBe(true);
  });

  it('stops an interactive tick at the first choice it lacks, and goes on once it is given', () => {
    const { before, id } = landingTurn();
    const needs = (choices: CombatInput['choices']) => {
      try {
        tickTurn(before, {}, { choices, interactive: true });
        return null;
      } catch (e) {
        if (e instanceof BattleNeedsOrders) return e.need;
        throw e;
      }
    };
    const fight = { term: 'fight' } as const;
    const attack = 'attack' as const;
    // Drajk and Arkane are not at war: the fleet is asked first whether it attacks.
    expect(needs({})).toEqual({ what: 'approach', round: 0 });
    expect(needs({ [id]: { approach: attack } })).toEqual({ what: 'parley', round: 0 });
    expect(needs({ [id]: { approach: attack, parley: fight } })).toEqual({ what: 'opening', round: 0 });
    expect(needs({ [id]: { approach: attack, parley: fight, opening: 'direct' } })).toEqual({ what: 'round', round: 1 });
    expect(needs({ [id]: { approach: attack, parley: fight, opening: 'direct', rounds: [{ withdraw: true }] } })).toBeNull();
  });

  it('obeys the recorded choices', () => {
    const { before, id } = landingTurn();
    const out = tickTurn(before, {}, { choices: { [id]: { opening: 'direct', rounds: [{ withdraw: true }] } } });
    const b = out.report.battles[0]!;
    expect(b.tactics?.approach).toBe('direct');
    expect(b.rounds.at(-1)?.outcome).toBe('attacker_driven_off');
    expect(b.holderAfter).toBe(b.holderBefore);
    // An uncommitted reserve leaves whole: the lifters come home.
    expect(sys(out.state, 'ark-5').ships.drajk?.lifter ?? 0).toBe(4);
  });

  it('books what a withdrawal costs on the round it broke off in', () => {
    const { before, id } = landingTurn();
    const out = tickTurn(before, {}, { choices: { [id]: { opening: 'direct', rounds: [{ withdraw: true }] } } });
    const b = out.report.battles[0]!;
    const last = b.rounds.at(-1)!;
    const lost = last.attackers.reduce((n, c) => n + c.before - c.after, 0);
    const home = hullsIn(sys(out.state, 'ark-5').ships.drajk);
    const went = hullsIn({ battleship: 14, escort: 6, lifter: 4 }) - b.rounds.filter((r) => r.round !== undefined).slice(0, -1)
      .reduce((n, r) => n + r.attackers.reduce((m, c) => m + c.before - c.after, 0), 0);
    expect(lost).toBeGreaterThan(0);
    expect(last.attackers[0]!.after).toBe(home);
    expect(went - lost).toBe(home);
  });

  it('holds the orbit when told to, landing nobody', () => {
    const { before, id } = landingTurn();
    const out = tickTurn(before, {}, {
      choices: { [id]: { opening: 'direct', rounds: [{ posture: 'press' }, { posture: 'press' }, { posture: 'press' }, { posture: 'press' }], ground: 'hold' } },
    });
    const b = out.report.battles[0]!;
    expect(b.holderAfter).toBe(b.holderBefore);
  });

  it('leaves battles the player is not in to the single exchange', () => {
    const s = createSeedState('meridian');
    setStackAt(sys(s, 'ark-5'), 'drajk', { battleship: 14, escort: 6, lifter: 4 });
    setShipsAt(sys(s, 'ark-6'), 'freeworlds', 8);
    const issued = applyOps(
      s,
      [{ op: 'issue_order', factionId: 'drajk', type: 'fleet_movement', originId: 'ark-5', targetId: 'ark-6', force: { battleship: 14, escort: 6, lifter: 4 } }],
      'model',
      'drajk',
    );
    const { battle } = land(issued.state);
    expect(battle?.tactics).toBeUndefined();
    expect(battle?.rounds.every((r) => r.round === undefined)).toBe(true);
    expect(hullsIn(sys(issued.state, 'ark-6').ships.freeworlds)).toBe(8);
  });

  it('fights an older journal as it was fought', () => {
    const { battle } = (() => {
      let s = launched();
      for (let i = 0; i < 6; i++) {
        const t = tickTurn(s, { battleRules: { roundedBattles: false } });
        s = t.state;
        if (t.report.battles.length > 0) return { battle: t.report.battles[0] };
      }
      return { battle: undefined };
    })();
    expect(battle?.tactics).toBeUndefined();
  });
});

/* --------------------------------------------------------------------------
 * The parley, and how every battle ends
 * ------------------------------------------------------------------------ */

/** Drajk and Arkane at war, so an attack between them asks no approach. */
function atWar(s: WorldState): WorldState {
  s.factions.find((f) => f.id === 'drajk')!.disposition.freeworlds = -80;
  s.factions.find((f) => f.id === 'freeworlds')!.disposition.drajk = -80;
  return s;
}

/** Drajk's attack on Arkane's world, with `defence` in orbit and Arkane's resolve as given. */
function parleyBoard(defence: ShipStack, resolve = 19): WorldState {
  const s = atWar(createSeedState('drajk'));
  s.factions.find((f) => f.id === 'freeworlds')!.stats.resolve = resolve;
  setStackAt(sys(s, 'ark-5'), 'drajk', { battleship: 14, escort: 6, lifter: 4 });
  setStackAt(sys(s, 'ark-6'), 'freeworlds', defence);
  const issued = applyOps(
    s,
    [{ op: 'issue_order', factionId: 'drajk', type: 'fleet_movement', originId: 'ark-5', targetId: 'ark-6', force: { battleship: 14, escort: 6, lifter: 4 } }],
    'model',
    'drajk',
  );
  expect(issued.rejections).toEqual([]);
  return issued.state;
}

/** The world the turn before the attack lands, and the parley it stops at. */
function atParley(s: WorldState): { before: WorldState; id: string; terms: Map<string, { open: boolean; price?: number }> } {
  for (let i = 0; i < 6; i++) {
    try {
      const t = tickTurn(s, {}, { interactive: true });
      s = t.state;
    } catch (e) {
      if (!(e instanceof BattleNeedsOrders)) throw e;
      expect(e.need.what).toBe('parley');
      return { before: s, id: e.battleId, terms: new Map(e.view.terms.map((t) => [t.term, t])) };
    }
  }
  throw new Error('no parley');
}

const navy = (s: WorldState, id: string): number => s.systems.reduce((n, x) => n + hullsIn(x.ships[id]), 0);

describe('the parley', () => {
  it('offers what the odds allow, and nothing else', () => {
    const even = atParley(parleyBoard({ battleship: 12 })).terms;
    expect(even.get('fight')!.open).toBe(true);
    expect(even.get('they_withdraw')!.open).toBe(false);
    expect(even.get('we_withdraw')!.open).toBe(true);
    expect(even.get('surrender')!.open).toBe(false);
    const lopsided = atParley(parleyBoard({ battleship: 3 })).terms;
    expect(lopsided.get('they_withdraw')!.open).toBe(true);
    expect(lopsided.get('pay')!.price).toBeGreaterThan(0);
    // Arkane's resolve will not give a world up to a fleet in orbit…
    expect(lopsided.get('surrender')!.open).toBe(false);
    // …a weaker resolve will.
    expect(atParley(parleyBoard({ battleship: 3 }, 12)).terms.get('surrender')!.open).toBe(true);
  });

  it('calls a defence the salvo sinks destroyed, not uncontested', () => {
    const s = atWar(createSeedState('drajk'));
    setStackAt(sys(s, 'ark-5'), 'drajk', { battleship: 10, torpedo_boat: 10 });
    setStackAt(sys(s, 'ark-6'), 'freeworlds', { battleship: 1, escort: 1 });
    const issued = applyOps(
      s,
      [{ op: 'issue_order', factionId: 'drajk', type: 'fleet_movement', originId: 'ark-5', targetId: 'ark-6', force: { battleship: 10, torpedo_boat: 10 } }],
      'model',
      'drajk',
    );
    const { before, id } = atParley(issued.state);
    const out = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'fight' } } } });
    const b = out.report.battles[0]!;
    expect(sys(out.state, 'ark-6').ships.freeworlds ?? {}).toEqual({});
    expect(b.end?.contest).toBe('defender_destroyed');
  });

  it('withdraws before first blood, with nothing lost on either side', () => {
    const { before, id } = atParley(parleyBoard({ battleship: 12 }));
    const out = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'we_withdraw' } } } });
    const b = out.report.battles[0]!;
    expect(b.end).toEqual({ contest: 'terms', ground: null, terms: 'we_withdraw' });
    expect(b.rounds.some((r) => r.phase === 'strike' || r.round !== undefined)).toBe(false);
    expect(sys(out.state, 'ark-5').ships.drajk).toEqual({ battleship: 14, escort: 6, lifter: 4 });
    expect(sys(out.state, 'ark-6').ships.freeworlds).toEqual({ battleship: 12 });
  });

  it('lets an outmatched defender leave whole, then fights for the ground', () => {
    const { before, id } = atParley(parleyBoard({ battleship: 3 }));
    const navyBefore = navy(before, 'freeworlds');
    const out = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'they_withdraw' } } } });
    const b = out.report.battles[0]!;
    expect(b.end?.contest).toBe('terms');
    expect(b.end?.terms).toBe('they_withdraw');
    expect(['taken', 'thrown_back']).toContain(b.end?.ground);
    expect(hullsIn(sys(out.state, 'ark-6').ships.freeworlds)).toBe(0);
    expect(navy(out.state, 'freeworlds')).toBe(navyBefore);
  });

  it('pays them to leave, and the price moves from one treasury to the other', () => {
    const { before, id, terms } = atParley(parleyBoard({ battleship: 3 }));
    const price = terms.get('pay')!.price!;
    const leave = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'they_withdraw' } } } }).state;
    const paid = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'pay', pay: price } } } });
    expect(paid.report.battles[0]!.end?.terms).toBe('pay');
    const credits = (s: WorldState, f: string) => s.factions.find((x) => x.id === f)!.credits;
    expect(credits(leave, 'drajk') - credits(paid.state, 'drajk')).toBe(price);
    expect(credits(paid.state, 'freeworlds') - credits(leave, 'freeworlds')).toBe(price);
  });

  it('charges the Free Worlds for buying off an attacker, never for paying a defender to leave', () => {
    const dissent = (s: WorldState) => s.factions.find((f) => f.id === 'freeworlds')!.dissent;
    // Defending: "the Drift does not pay to be left alone".
    const defending = parleyBoard({ battleship: 30 });
    defending.playerFactionId = 'freeworlds';
    const d = atParley(defending);
    const dPrice = d.terms.get('pay')!.price!;
    expect(d.terms.get('pay')!.open).toBe(true);
    const bought = tickTurn(d.before, {}, { choices: { [d.id]: { parley: { term: 'pay', pay: dPrice } } } }).state;
    expect(dissent(bought)).toBeGreaterThan(dissent(d.before));
    expect(bought.eventLog.some((e) => e.text.includes('tribute is refused'))).toBe(true);
    // Attacking: paying the holder to leave its own orbit is no tribute.
    const s = atWar(createSeedState('freeworlds'));
    setStackAt(sys(s, 'ark-6'), 'freeworlds', { battleship: 14, escort: 6, lifter: 4 });
    setStackAt(sys(s, 'ark-5'), 'drajk', { battleship: 3 });
    const issued = applyOps(
      s,
      [{ op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement', originId: 'ark-6', targetId: 'ark-5', force: { battleship: 14, escort: 6, lifter: 4 } }],
      'model',
      'freeworlds',
    );
    expect(issued.rejections).toEqual([]);
    const a = atParley(issued.state);
    const aPrice = a.terms.get('pay')!.price!;
    const paid = tickTurn(a.before, {}, { choices: { [a.id]: { parley: { term: 'pay', pay: aPrice } } } }).state;
    expect(paid.eventLog.some((e) => e.text.includes('tribute is refused'))).toBe(false);
  });

  it('takes a world given up, its garrison standing', () => {
    const { before, id } = atParley(parleyBoard({ battleship: 3 }, 12));
    const garrison = sys(before, 'ark-6').garrison;
    const out = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'surrender' } } } });
    const b = out.report.battles[0]!;
    expect(b.end).toEqual({ contest: 'terms', ground: 'surrendered', terms: 'surrender' });
    expect(sys(out.state, 'ark-6').controllerFactionId).toBe('drajk');
    expect(sys(out.state, 'ark-6').garrison).toBe(garrison);
    expect(sys(out.state, 'ark-6').ships.drajk).toEqual({ battleship: 14, escort: 6, lifter: 4 });
  });

  it('fights when a closed term is recorded', () => {
    const { before, id } = atParley(parleyBoard({ battleship: 12 }));
    const b = tickTurn(before, {}, { choices: { [id]: { parley: { term: 'they_withdraw' } } } }).report.battles[0]!;
    expect(b.end?.terms).toBeNull();
    expect(b.end?.contest).not.toBe('terms');
  });

  it('says how every battle ended, over a long bot campaign', () => {
    // Every power a bot, the player's battles fought in rounds by its doctrine.
    let s = createSeedState('freeworlds');
    const seen = new Set<string>();
    for (let t = 0; t < 40; t++) {
      for (const id of Object.keys(BOTS).sort()) {
        const p = proposeFor(s, id, (ops) => applyOps(s, ops, 'model', id, true).rejections.length === 0);
        if (p) s = applyOps(s, p.ops, 'model', id).state;
      }
      const out = tickTurn(s);
      s = out.state;
      for (const b of out.report.battles) {
        expect(b.end).toBeDefined();
        seen.add(`${b.end!.contest}/${b.end!.ground}`);
      }
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});
