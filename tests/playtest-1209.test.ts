import { describe, expect, it } from 'vitest';
import { applyOps, BattleNeedsOrders, tickTurn } from '../src/domain/reducer.js';
import { createSeedState } from '../src/seed/scenario.js';
import { hullsIn } from '../src/domain/hulls.js';
import { setStackAt, warsFor, type WorldState } from '../src/domain/state.js';

/**
 * Bug hunt 2026-12-09 (the Combine): a strike on the Vigil's ships over
 * Vantic was refused as an invasion, and again for want of basing rights.
 * Whether a fleet attacks is now asked on arrival (journal version 41).
 */

const sys = (s: WorldState, id: string) => s.systems.find((x) => x.id === id)!;
const force = { battleship: 14, escort: 6, lifter: 4 };

function sent(land = true): WorldState {
  const s = createSeedState('ojjul');
  setStackAt(sys(s, 'ilv-5'), 'ojjul', force);
  setStackAt(sys(s, 'tor-3'), 'vigil', { battleship: 3 });
  expect(warsFor(s, 'ojjul')).not.toContain('vigil');
  const out = applyOps(
    s,
    [{ op: 'move', factionId: 'ojjul', originId: 'ilv-5', targetId: 'tor-3', force, ...(land ? {} : { land: false }) }],
    'model',
    'ojjul',
    true,
    {},
    'declared',
  );
  expect(out.rejections).toEqual([]);
  expect(out.acts.map((a) => a.kind)).not.toContain('invasion_launched');
  return out.state;
}

/** Tick until the turn stops; the stop and the world before it. */
function stop(s: WorldState, choices = {}): { before: WorldState; e: BattleNeedsOrders } {
  for (let i = 0; i < 6; i++) {
    try {
      s = tickTurn(s, {}, { interactive: true, choices }).state;
    } catch (e) {
      if (!(e instanceof BattleNeedsOrders)) throw e;
      return { before: s, e };
    }
  }
  throw new Error('no stop');
}

describe('a fleet over a peaceful power’s world is asked whether it attacks', () => {
  it('sails the player’s move, held in orbit or not, without refusing it', () => {
    sent(true);
    sent(false);
  });

  it('stops on arrival to ask', () => {
    const { e } = stop(sent());
    expect(e.need.what).toBe('approach');
    expect(e.view.side).toBe('attack');
  });

  it('stands off: no battle, the fleet in the orbit, free to sail on', () => {
    const { before, e } = stop(sent());
    const after = tickTurn(before, {}, { interactive: true, choices: { [e.battleId]: { approach: 'standoff' } } }).state;
    expect(hullsIn(sys(after, 'tor-3').ships.ojjul)).toBe(hullsIn(force));
    expect(hullsIn(sys(after, 'tor-3').ships.vigil)).toBe(3);
    expect(sys(after, 'tor-3').controllerFactionId).toBe('vigil');
    expect(after.eventLog.some((x) => x.text.includes('stands off over'))).toBe(true);
  });

  it('attacks: the battle runs, and the Combine’s line keeps its troops aboard', () => {
    const { before, e } = stop(sent());
    const after = tickTurn(before, {}, { choices: { [e.battleId]: { approach: 'attack' } } }).state;
    expect(sys(after, 'tor-3').controllerFactionId).toBe('vigil');
    expect(after.eventLog.some((x) => x.text.includes('keeps its troops aboard'))).toBe(true);
    expect(hullsIn(sys(after, 'tor-3').ships.vigil)).toBeLessThan(3);
  });
});

/**
 * Bug hunt 2026-12-09 (the Vigil): "will not accept payment to stand down"
 * closed the Vigil's own offer to PAY Meridian out of Torrek Anchorage.
 * `paid_for_peace` names the power that takes the money.
 */
describe('a line against taking payment does not close paying', () => {
  it('leaves the Vigil free to pay a defender to leave', () => {
    const s = createSeedState('vigil');
    s.factions.find((f) => f.id === 'vigil')!.disposition.meridian = -80;
    s.factions.find((f) => f.id === 'meridian')!.disposition.vigil = -80;
    setStackAt(sys(s, 'tor-2'), 'vigil', { battleship: 5, escort: 4, lifter: 1 });
    setStackAt(sys(s, 'tor-1'), 'meridian', { battleship: 5, escort: 4 });
    const out = applyOps(
      s,
      [{ op: 'move', factionId: 'vigil', originId: 'tor-2', targetId: 'tor-1', force: { battleship: 5, escort: 4, lifter: 1 } }],
      'model', 'vigil', true, {}, 'declared',
    );
    expect(out.rejections).toEqual([]);
    const { e } = stop(out.state);
    expect(e.need.what).toBe('parley');
    const pay = e.view.terms.find((t) => t.term === 'pay')!;
    expect(pay.why ?? '').not.toMatch(/your own line/);
  });
});

describe('laying down hulls is trivial', async () => {
  const { onlyLaysDownHulls } = await import('../src/domain/refusals.js');
  it('reads a build of the power’s own hulls', () => {
    expect(onlyLaysDownHulls('Lay down six battleships at Vantic', {})).toBe(true);
    expect(onlyLaysDownHulls('Build four escorts and a lifter at Kalzir', {})).toBe(true);
  });
  it('leaves anything that sails, raises or sends, or builds no hull, alone', () => {
    expect(onlyLaysDownHulls('Lay down six battleships at Vantic and take Threx', { moves: [{}] })).toBe(false);
    expect(onlyLaysDownHulls('Build a factory at Vantic', {})).toBe(false);
    expect(onlyLaysDownHulls('Send the battleships at Vantic to Threx', {})).toBe(false);
  });
});

/** Bug hunt 2026-12-09 (the Vigil): Threx, stormed with one troop ashore, rose the same tick unwarned. */
describe('the ground stop says when a world taken would rise', () => {
  const groundStop = (over: Parameters<typeof setStackAt>[2]) => {
    const s = createSeedState('vigil');
    setStackAt(sys(s, 'tor-6'), 'drajk', {});
    setStackAt(sys(s, 'tor-5'), 'vigil', over);
    const out = applyOps(s, [{ op: 'move', factionId: 'vigil', originId: 'tor-5', targetId: 'tor-6', force: over }], 'model', 'vigil', true, {}, 'declared');
    expect(out.rejections).toEqual([]);
    const { e } = stop(out.state);
    expect(e.need.what).toBe('ground');
    return e.view.holdWarning;
  };
  it('warns with too few hulls to hold it down', () => {
    expect(groundStop({ battleship: 1, lifter: 2 })).toMatch(/rises/);
  });
  it('says nothing when the fleet could hold it', () => {
    expect(groundStop({ battleship: 30, lifter: 2 })).toBeNull();
  });
});

describe('a salvo needs something to hit', () => {
  it('reports no strike over an empty orbit', () => {
    const s = createSeedState('vigil');
    setStackAt(sys(s, 'tor-2'), 'vigil', {});
    setStackAt(sys(s, 'tor-1'), 'drajk', { torpedo_boat: 4, battleship: 1 });
    const out = applyOps(s, [{ op: 'move', factionId: 'drajk', originId: 'tor-1', targetId: 'tor-2', force: { torpedo_boat: 4, battleship: 1 } }], 'model', 'drajk', true, {}, 'reaction');
    expect(out.rejections).toEqual([]);
    let w = out.state;
    for (let i = 0; i < 3; i++) w = tickTurn(w, { randomEvents: false } as never).state;
    expect(w.eventLog.some((x) => /run in ahead of the .* over Kalzir/.test(x.text))).toBe(false);
  });
});
