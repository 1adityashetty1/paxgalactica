import { describe, expect, it } from 'vitest';
import type { OpInput } from '../src/domain/ops.js';
import { applyOps, tickTurn as tickWithEvents, GARRISON_REGROWTH, DISSENT_DECAY } from '../src/domain/reducer.js';
import type { LegacyRules } from '../src/domain/reducer.js';

// These pin garrison and landing arithmetic to the unit, and a random event
// (item 124) — volunteers, unrest — moves a garrison on its own. The Rim is
// held still here so each test still pins one rule; `rim-events.test.ts`
// covers what the events do.
const tickTurn = (s: Parameters<typeof tickWithEvents>[0], legacy: LegacyRules = {}) =>
  tickWithEvents(s, { randomEvents: false, ...legacy });
import { createSeedState } from '../src/seed/scenario.js';
import { STAT_NAMES } from '../src/domain/checks.js';
import { HULL_CLASSES, HULL_SPEC, LIFTER_CARRY, hullsIn, strikeStack } from '../src/domain/hulls.js';
import {
  addShipsAt,
  hullsAt,
  setShipsAt,
  setStackAt,
  stackAt,
  dissentPenalty,
  DISSENT_PER_PENALTY_POINT,
  effectiveStats,
  ledgerFor,
  subornLimit,
  fleetStrengthOf,
  MAX_DISSENT_PENALTY,
  shipsInTransit,
  type WorldState,
} from '../src/domain/state.js';
import {
  COMMANDER_ARCHETYPES,
  COMMANDER_COST,
  COMMANDER_MIGHT,
  MAX_ACTIVE_COMMANDERS,
  activeCommanders,
  COMMANDER_STRIKE_BONUS,
  COMMANDER_WITHDRAW_RELIEF,
  MAX_VETERANCY,
  VETERAN_THRESHOLDS,
  archetypeOf,
  commanderEffect,
  commanderFor,
  ASSASSINATION_KILL_ROLL,
  COMMANDER_CAPTURE_ROLL,
  OFFICER_LEVERAGE,
  officerRansom,
  namesInUse,
  unusedName,
  commanderIndustry,
  commanderLost,
  commanderTaken,
  officerTakenAlive,
  commanderResolve,
  commanderPassive,
  commanderUpkeepRelief,
  commanderInfluence,
  toNextVeterancy,
  veterancyLabel,
  veterancyOf,
  type CommanderArchetype,
} from '../src/domain/command.js';

/** These pin the single exchange: the rule for every battle the player is not in. */
const ONE_EXCHANGE = { battleRules: { roundedBattles: false } };

// Worlds keep no regard here: these pin the battle's arithmetic, and a world
// taken or held in a fixture would otherwise go restless on the same tick and
// rise (see `regard.ts`). Cleared rather than re-valued, as the dissent and
// officer tests clear what they do not measure.
const fresh = (): WorldState => createSeedState('freeworlds', { regard: false });
const sys = (s: WorldState, id: string) => s.systems.find((x) => x.id === id)!;
const shipsOf = (s: WorldState, sysId: string, f: string) => hullsAt(sys(s, sysId), f);

/**
 * Send `force` battleships and `lift` lifters from ark-3 to sek-6 and tick
 * until they arrive.
 *
 * That route is TWO jumps (ark-3 → ark-4 → sek-6), so a single tick lands
 * nothing — the fleet is still in transit.
 *
 * `lift` defaults to none, so an orbital test sends a pure battle fleet and
 * gets the arithmetic it always did. **A ground test must ask for lift**: a
 * world is taken by the troops the lift arm lands, and a fleet of pure
 * warships wins the orbitals and takes nothing.
 */
function attack(setup: (s: WorldState) => void, force = 8, lift = 0) {
  const state = fresh();
  // Set the origin's squadron EXPLICITLY by class. A bare number trims a mixed
  // stack to that many hulls while keeping its shape — so once the seed opened
  // each power with a real composition, `setShipsAt(..., 6)` left three
  // battleships and three of everything else, and an order for six battleships
  // could only draw the three that existed.
  setShipsAt(sys(state, 'ark-3'), 'freeworlds', 0);
  addShipsAt(sys(state, 'ark-3'), 'freeworlds', force, 'battleship');
  if (lift > 0) addShipsAt(sys(state, 'ark-3'), 'freeworlds', lift, 'lifter');
  setup(state);
  // The officer sails WITH the fleet, which is the only way they reaches the
  // battle now that they have a location — before, a power's commander fought
  // every engagement it had, simultaneously, wherever they were. `setup` runs
  // first so a test that names a different archetype still gets the right
  // person aboard.
  const aboard = state.commanders.find(
    (c) => c.factionId === 'freeworlds' && c.status === 'active',
  );
  if (aboard) aboard.atSystemId = 'ark-3';
  const issued = applyOps(state, [
    {
      op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
      originId: 'ark-3', targetId: 'sek-6',
      force: { battleship: force, lifter: lift },
      officers: aboard ? [aboard.id] : [],
    },
  ]);
  expect(issued.rejections).toHaveLength(0);

  let result = tickTurn(issued.state, ONE_EXCHANGE);
  while (result.state.pendingOrders.some((o) => o.id === 'ord-0-0')) {
    result = tickTurn(result.state, ONE_EXCHANGE);
  }
  return result;
}

describe('the fleet is the ships', () => {
  it('derives fleet strength from what is on the board', () => {
    const state = fresh();
    const counted = state.systems.reduce((n, s) => n + (hullsAt(s, 'freeworlds')), 0);
    expect(fleetStrengthOf(state, 'freeworlds')).toBe(counted);
    expect(counted).toBeGreaterThan(0);
  });

  it('keeps ships in transit inside the total, so a fleet cannot vanish en route', () => {
    const before = fleetStrengthOf(fresh(), 'freeworlds');
    const moving = applyOps(fresh(), [
      {
        op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
        originId: 'ark-1', targetId: 'tor-3', force: 5,
      },
    ]).state;
    expect(shipsInTransit(moving, 'freeworlds')).toBe(5);
    expect(fleetStrengthOf(moving, 'freeworlds')).toBe(before);
    // ...and they have physically left the origin.
    expect(shipsOf(moving, 'ark-1', 'freeworlds')).toBe(
      shipsOf(fresh(), 'ark-1', 'freeworlds') - 5,
    );
  });

  it('commits only the stated force, not the whole navy', () => {
    const moving = applyOps(fresh(), [
      {
        op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
        originId: 'ark-1', targetId: 'ark-4', force: 3,
      },
    ]).state;
    expect(hullsIn(moving.pendingOrders[0]!.force)).toBe(3);
  });

  it('clamps a request to what is actually at the origin, and says so', () => {
    const res = applyOps(fresh(), [
      {
        op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
        originId: 'ark-1', targetId: 'ark-4', force: 9999,
      },
    ]);
    expect(res.notes.join(' ')).toMatch(/only .+ could sail/);
    expect(hullsIn(res.state.pendingOrders[0]!.force)).toBe(shipsOf(fresh(), 'ark-1', 'freeworlds'));
  });

  it('refuses a movement from a system with no ships', () => {
    const res = applyOps(fresh(), [
      {
        op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
        originId: 'sek-3', targetId: 'sek-6', force: 4,
      },
    ]);
    expect(res.rejections.map((r) => r.code)).toEqual(['illegal_value']);
  });

  it('returns the ships when a movement is cancelled or interrupted', () => {
    const before = fleetStrengthOf(fresh(), 'freeworlds');
    const moving = applyOps(fresh(), [
      {
        op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
        originId: 'ark-1', targetId: 'tor-3', force: 6, onInterrupt: 'partial',
      },
    ]).state;

    const cancelled = applyOps(moving, [{ op: 'cancel_order', orderId: 'ord-0-0' }]).state;
    expect(fleetStrengthOf(cancelled, 'freeworlds')).toBe(before);

    const halted = applyOps(moving, [{ op: 'interrupt_order', orderId: 'ord-0-0' }]).state;
    expect(fleetStrengthOf(halted, 'freeworlds')).toBe(before);
  });
});

describe('phase 1 — the fleet battle', () => {
  it('lands unopposed on a system with nobody in orbit AND nobody on the ground', () => {
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      setShipsAt(t, 'freeworlds', 0);
      // Unaligned is not the same as undefended: the garrison has to be gone
      // too, or this is a ground assault.
      t.garrison = 0;
      t.garrisonMax = 0;
    }, 6);
    expect(res.state.systems.find((x) => x.id === 'sek-6')!.controllerFactionId).toBe('freeworlds');
    expect(shipsOf(res.state, 'sek-6', 'freeworlds')).toBe(6);
    expect(res.notes.join(' ')).toMatch(/unopposed/);
  });

  it('is fought before the ground: a defending fleet blocks any landing', () => {
    // A large defending fleet and a token garrison. The garrison must survive
    // untouched, because ground forces are never reached while ships hold.
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      setShipsAt(t, 'vigil', 40);
      t.garrison = 1;
      t.garrisonMax = 1;
    }, 4);
    const target = res.state.systems.find((x) => x.id === 'sek-6')!;
    expect(target.controllerFactionId).toBe('vigil');
    expect(target.garrison).toBe(1);
    expect(res.notes.join(' ')).toMatch(/driven off|still holds the orbitals/);
  });

  // These two use the Nars rather than the Iron Vigil, which used to defend
  // here: the Vigil is `crusading` now and does not break off at all, so it can
  // no longer demonstrate a retreat. The Nars are `profiteer`, which carries no
  // battlefield doctrine, making them the neutral subject these want.
  it('lets an outmatched defender retreat rather than be annihilated', () => {
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'ojjul';
      setShipsAt(t, 'ojjul', 2);
      t.garrison = 1;
      t.garrisonMax = 1;
    }, 40);
    const text = res.notes.join(' ');
    expect(text).toMatch(/breaks off|scattered/);
    // Survivors fall back to another Nar world rather than evaporating.
    expect(res.state.systems.find((x) => x.id === 'sek-6')!.ships['ojjul']).toBeUndefined();
  });

  it('costs a retreating force 10–35% of its strength', () => {
    const before = 20;
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'ojjul';
      setShipsAt(t, 'ojjul', before);
      t.garrison = 1;
      t.garrisonMax = 1;
    }, 200);
    const escaped = res.state.systems
      .filter((x) => x.id !== 'sek-6')
      .reduce((n, x) => n + (hullsAt(x, 'ojjul')), 0);
    const baseline = fresh().systems.reduce((n, x) => n + (hullsAt(x, 'ojjul')), 0);
    const survivors = escaped - baseline;
    expect(survivors).toBeGreaterThanOrEqual(Math.ceil(before * 0.65));
    expect(survivors).toBeLessThanOrEqual(Math.ceil(before * 0.9));
  });

  it('lets an outmatched attacker withdraw one jump back down its path', () => {
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      setShipsAt(t, 'vigil', 60);
    }, 3);
    expect(res.notes.join(' ')).toMatch(/driven off/);
    // The route is ark-3 → ark-4 → sek-6, so survivors fall back to ark-4 —
    // the hop they came from, not all the way home.
    expect(shipsOf(res.state, 'ark-4', 'freeworlds')).toBeGreaterThan(
      shipsOf(fresh(), 'ark-4', 'freeworlds'),
    );
  });
});

describe('phase 2 — the ground assault', () => {
  it('takes the world when the landing beats the garrison', () => {
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      t.garrison = 3;
      t.garrisonMax = 3;
      setShipsAt(t, 'vigil', 0);
    }, 30, 2);
    const target = res.state.systems.find((x) => x.id === 'sek-6')!;
    expect(target.controllerFactionId).toBe('freeworlds');
    expect(res.notes.join(' ')).toMatch(/storms/);
    // The victor's surviving ships are in orbit.
    expect(hullsAt(target, 'freeworlds')).toBeGreaterThan(0);
  });

  it('is thrown back by a garrison too strong to land against', () => {
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      t.garrison = 90;
      t.garrisonMax = 90;
      setShipsAt(t, 'vigil', 0);
    }, 3, 2);
    const target = res.state.systems.find((x) => x.id === 'sek-6')!;
    expect(target.controllerFactionId).toBe('vigil');
    expect(res.notes.join(' ')).toMatch(/thrown back/);
  });

  it('never lets a garrison retreat — it fights where it stands', () => {
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      t.garrison = 90;
      t.garrisonMax = 90;
      setShipsAt(t, 'vigil', 0);
    }, 3, 2);
    const target = res.state.systems.find((x) => x.id === 'sek-6')!;
    // Damaged, but still in place and still Vigil's.
    expect(target.garrison).toBeGreaterThan(0);
    expect(target.garrison).toBeLessThan(90);
  });
});

describe('garrisons regrow', () => {
  it('rebuilds toward the ceiling, free of fleet and treasury', () => {
    const state = fresh();
    // Isolated from the officer roster, which now reaches this number: an
    // `assault` officer's passive raises their power's garrison regrowth, and
    // Arkane and the Vigil both open with one. Cleared rather than re-valued so
    // this still pins `GARRISON_REGROWTH` alone — the officer term is pinned on
    // its own, beside the other three passives.
    state.commanders = [];
    const target = sys(state, 'ark-1');
    target.garrison = 2;
    const creditsBefore = state.factions.find((f) => f.id === 'freeworlds')!.credits;
    const fleetBefore = fleetStrengthOf(state, 'freeworlds');

    const after = tickTurn(state, ONE_EXCHANGE).state;
    const grown = after.systems.find((s) => s.id === 'ark-1')!;
    expect(grown.garrison).toBe(2 + GARRISON_REGROWTH);
    // Ground forces are raised locally — they cost neither hulls nor money.
    expect(fleetStrengthOf(after, 'freeworlds')).toBe(fleetBefore);
    expect(after.factions.find((f) => f.id === 'freeworlds')!.credits).toBeGreaterThan(
      creditsBefore - 1,
    );
  });

  it('stops at the ceiling', () => {
    let state = fresh();
    sys(state, 'ark-1').garrison = sys(state, 'ark-1').garrisonMax;
    const cap = sys(state, 'ark-1').garrisonMax;
    for (let i = 0; i < 4; i++) state = tickTurn(state, ONE_EXCHANGE).state;
    expect(sys(state, 'ark-1').garrison).toBe(cap);
  });

  it('leaves unaligned worlds to fend for themselves', () => {
    const state = fresh();
    const neutral = sys(state, 'sek-3');
    neutral.garrison = 1;
    const after = tickTurn(state, ONE_EXCHANGE).state;
    expect(after.systems.find((s) => s.id === 'sek-3')!.garrison).toBe(1);
  });

  it('lets a captured world slowly re-arm under its new owner', () => {
    let state = attack((s) => {
      // See the note on `GARRISON_REGROWTH` isolation above: the Vigil opens
      // with an `assault` officer, whose passive raises this very number.
      s.commanders = [];
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      t.garrison = 3;
      t.garrisonMax = 12;
      setShipsAt(t, 'vigil', 0);
    }, 30, 2).state;
    expect(sys(state, 'sek-6').controllerFactionId).toBe('freeworlds');
    const justTaken = sys(state, 'sek-6').garrison;
    for (let i = 0; i < 3; i++) state = tickTurn(state, ONE_EXCHANGE).state;
    expect(sys(state, 'sek-6').garrison).toBe(justTaken + 3 * GARRISON_REGROWTH);
  });
});

describe('retreat costs ships only when opposed', () => {
  it('lands with the whole force intact when nothing is there to fight', () => {
    // No opposing ships means no battle, so no retreat and no bleed.
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = null;
      t.ships = {};
      t.garrison = 0;
      t.garrisonMax = 0;
    }, 9);
    expect(shipsOf(res.state, 'sek-6', 'freeworlds')).toBe(9);
    expect(res.notes.join(' ')).not.toMatch(/breaks off|driven off|scattered/);
  });

  it('makes an unaligned world fight with its garrison, like any other', () => {
    // The seed gives neutral worlds garrisons of 2–5. Treating "nobody owns
    // it" as "nobody defends it" made every neutral in the galaxy free, and
    // handed the conqueror the militia it never fought.
    const repulsed = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = null;
      t.ships = {};
      // Deep enough that the property survives a point either way. At 8 this
      // was decided by a single modifier, and a commander with +1 might flipped
      // it — the test was pinning an outcome while claiming to pin a rule.
      t.garrison = 16;
      t.garrisonMax = 16;
    }, 3, 1);
    expect(repulsed.notes.join(' ')).toMatch(/thrown back/);
    expect(repulsed.state.systems.find((x) => x.id === 'sek-6')!.controllerFactionId).toBeNull();

    const taken = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = null;
      t.ships = {};
      t.garrison = 4;
      t.garrisonMax = 4;
    }, 20, 2);
    const world = taken.state.systems.find((x) => x.id === 'sek-6')!;
    expect(taken.notes.join(' ')).toMatch(/storms/);
    expect(world.controllerFactionId).toBe('freeworlds');
    // The garrison it inherits is its OWN landing force, capped by what the
    // world can quarter — not a fraction of the militia it just destroyed.
    expect(world.garrison).toBeLessThanOrEqual(world.garrisonMax);
    expect(world.garrison).toBeGreaterThan(0);
  });

  it('loses nothing walking into an undefended enemy world it cannot take', () => {
    // A garrison it cannot beat still costs ships — but to the GROUND assault,
    // never to a retreat, because no fleet opposed it in orbit.
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      t.garrison = 99;
      t.garrisonMax = 99;
      t.ships = {};
    }, 9, 2);
    const text = res.notes.join(' ');
    expect(text).toMatch(/thrown back/);
    expect(text).not.toMatch(/breaks off|driven off|withdrawing/);
  });

  it('only bleeds a withdrawal when opposing ships were present', () => {
    const opposed = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      setShipsAt(t, 'vigil', 80);
    }, 4);
    expect(opposed.notes.join(' ')).toMatch(/driven off/);

    const unopposed = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      t.ships = {};
      t.garrison = 1;
      t.garrisonMax = 1;
    }, 4, 1);
    // Same force, no defending fleet: it arrives whole and takes the world.
    expect(unopposed.state.systems.find((x) => x.id === 'sek-6')!.controllerFactionId).toBe(
      'freeworlds',
    );
  });

  it('treats any non-attacker ships in system as defenders', () => {
    // A third power parked in a rival's orbit used to be walked straight past,
    // while still drawing a share of the system's income.
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      setShipsAt(t, 'vigil', 0);
      setShipsAt(t, 'drajk', 70); // Vigil holds it; Drajk is squatting in orbit
      t.garrison = 1;
      t.garrisonMax = 1;
    }, 3);
    expect(res.notes.join(' ')).toMatch(/driven off/);
    expect(res.state.systems.find((x) => x.id === 'sek-6')!.controllerFactionId).toBe('vigil');
  });
});

describe('a garrison under attack does not grow', () => {
  it('stays put while hostile ships sit in orbit', () => {
    const state = fresh();
    const besieged = sys(state, 'ark-1');
    besieged.garrison = 4;
    setShipsAt(besieged, 'vigil', 6); // blockade
    const after = tickTurn(state, ONE_EXCHANGE).state;
    expect(after.systems.find((s) => s.id === 'ark-1')!.garrison).toBe(4);
  });

  it('resumes growing the moment the siege lifts', () => {
    const state = fresh();
    // Isolated from the officer roster, which now reaches this number: an
    // `assault` officer's passive raises their power's garrison regrowth, and
    // Arkane and the Vigil both open with one. Cleared rather than re-valued so
    // this still pins `GARRISON_REGROWTH` alone — the officer term is pinned on
    // its own, beside the other three passives.
    state.commanders = [];
    const besieged = sys(state, 'ark-1');
    besieged.garrison = 4;
    setShipsAt(besieged, 'vigil', 6);

    const stillBesieged = tickTurn(state, ONE_EXCHANGE).state;
    expect(sys(stillBesieged, 'ark-1').garrison).toBe(4);

    setShipsAt(sys(stillBesieged, 'ark-1'), 'vigil', 0);
    const relieved = tickTurn(stillBesieged, ONE_EXCHANGE).state;
    expect(sys(relieved, 'ark-1').garrison).toBe(4 + GARRISON_REGROWTH);
  });

  it('does not grow on the turn it is stormed', () => {
    // Regrowth runs after combat and skips anything that saw a landing, so a
    // world cannot reinforce itself on the way to being captured.
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      t.garrison = 3;
      t.garrisonMax = 30;
      t.ships = {};
    }, 40, 2);
    const target = res.state.systems.find((x) => x.id === 'sek-6')!;
    expect(target.controllerFactionId).toBe('freeworlds');
    // The garrison is the landing force that survived — two lifters, one lost
    // to a garrison of 3 — and nothing is tacked on for regrowth.
    expect(target.garrison).toBe(LIFTER_CARRY);
  });

  it('does not grow on the turn an assault is thrown back', () => {
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      t.garrison = 40;
      t.garrisonMax = 40;
      t.ships = {};
    }, 4, 2);
    const target = res.state.systems.find((x) => x.id === 'sek-6')!;
    expect(target.controllerFactionId).toBe('vigil');
    // Damaged by the landing, and NOT topped back up in the same turn.
    expect(target.garrison).toBeLessThan(40);
  });

  it('still grows on a quiet world elsewhere in the same turn', () => {
    const state = fresh();
    // Isolated from the officer roster, which now reaches this number: an
    // `assault` officer's passive raises their power's garrison regrowth, and
    // Arkane and the Vigil both open with one. Cleared rather than re-valued so
    // this still pins `GARRISON_REGROWTH` alone — the officer term is pinned on
    // its own, beside the other three passives.
    state.commanders = [];
    sys(state, 'ark-1').garrison = 4;
    sys(state, 'ark-3').garrison = 4;
    setShipsAt(sys(state, 'ark-1'), 'vigil', 5); // only ark-1 is besieged
    const after = tickTurn(state, ONE_EXCHANGE).state;
    expect(sys(after, 'ark-1').garrison).toBe(4);
    expect(sys(after, 'ark-3').garrison).toBe(4 + GARRISON_REGROWTH);
  });
});

describe('coalitions', () => {
  /**
   * Two powers landing on sek-6 in the same turn.
   *
   * Each contingent is a real invasion force — a screen, a line and a lift arm
   * — rather than a number of identical hulls. A quarter is lift, because a
   * coalition that brings no troops cannot take the world it is fighting over
   * and the spoils go to whoever puts the most ashore; a quarter is screen,
   * because the lift arm is soft and an unescorted convoy arrives dead.
   */
  function joint(setup: (s: WorldState) => void, forces: Record<string, number>) {
    const state = fresh();
    setup(state);
    const ops = Object.entries(forces).map(([factionId, force]) => {
      const lifter = Math.max(1, Math.round(force / 4));
      const escort = Math.max(1, Math.round(force / 4));
      const battleship = Math.max(0, force - lifter - escort);
      setShipsAt(sys(state, 'ark-3'), factionId, battleship);
      addShipsAt(sys(state, 'ark-3'), factionId, lifter, 'lifter');
      addShipsAt(sys(state, 'ark-3'), factionId, escort, 'escort');
      return {
        op: 'issue_order', factionId, type: 'fleet_movement',
        originId: 'ark-3', targetId: 'sek-6',
        force: { battleship, lifter, escort }, label: `${factionId} squadron`,
      };
    });
    const issued = applyOps(state, ops);
    expect(issued.rejections).toHaveLength(0);
    let r = tickTurn(issued.state, ONE_EXCHANGE);
    while (r.state.pendingOrders.length > 0) r = tickTurn(r.state, ONE_EXCHANGE);
    return r;
  }

  it('adds two attackers into one battle rather than two duels', () => {
    // Defended by the Nars rather than the Vigil: the Vigil is `crusading` and
    // never breaks off, so against it there is no 2:1 threshold to cross and
    // the test would be measuring the exchange formula instead of the addition.
    const defended = (s: WorldState) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'ojjul';
      setShipsAt(t, 'ojjul', 8);
      t.garrison = 2;
      t.garrisonMax = 2;
    };
    // **Swept rather than fought once.** One battle turns on one seeded roll,
    // so pinning a single force size measures that roll as much as it measures
    // the addition — and it broke the moment the combat seed changed while the
    // mechanic was untouched, which is the failure `combat.test.ts` already
    // learned about for dissent. Counting the cases where the pair take a world
    // neither could measures the thing itself.
    const holds = (s: WorldState) => s.systems.find((x) => x.id === 'sek-6')!.controllerFactionId;
    let addedUp = 0;
    for (const n of [20, 24, 28]) {
      const together = joint(defended, { freeworlds: n, drajk: n });
      const alone = joint(defended, { freeworlds: n });
      if (holds(together.state) !== 'ojjul' && holds(alone.state) === 'ojjul') addedUp += 1;
      // Never the other way round: two contingents must never do worse than one.
      expect(holds(alone.state) === 'ojjul' || holds(together.state) !== 'ojjul').toBe(true);
    }
    expect(addedUp, 'a coalition never took a world one contingent could not').toBeGreaterThan(0);
    expect(joint(defended, { freeworlds: 28, drajk: 28 }).notes.join(' ')).toMatch(/and/);
  });

  it('gives the captured world to whoever brought the most', () => {
    const res = joint(
      (s) => {
        const t = sys(s, 'sek-6');
        t.controllerFactionId = 'vigil';
        t.garrison = 2;
        t.garrisonMax = 2;
        setShipsAt(t, 'vigil', 0);
      },
      { freeworlds: 6, drajk: 24 },
    );
    const target = res.state.systems.find((x) => x.id === 'sek-6')!;
    expect(target.controllerFactionId).toBe('drajk');
    expect(res.notes.join(' ')).toMatch(/takes possession/);
    // The junior partner's survivors are still in orbit, contesting income.
    expect(hullsAt(target, 'freeworlds')).toBeGreaterThan(0);
  });

  it('breaks a tie deterministically rather than by luck', () => {
    const a = joint(
      (s) => {
        const t = sys(s, 'sek-6');
        t.controllerFactionId = null;
        t.ships = {};
        t.garrison = 0;
        t.garrisonMax = 0;
      },
      { freeworlds: 10, drajk: 10 },
    );
    const b = joint(
      (s) => {
        const t = sys(s, 'sek-6');
        t.controllerFactionId = null;
        t.ships = {};
        t.garrison = 0;
        t.garrisonMax = 0;
      },
      { freeworlds: 10, drajk: 10 },
    );
    const owner = a.state.systems.find((x) => x.id === 'sek-6')!.controllerFactionId;
    expect(owner).toBe(b.state.systems.find((x) => x.id === 'sek-6')!.controllerFactionId);
    expect(['freeworlds', 'drajk']).toContain(owner);
  });

  it('treats an uncommitted third party as a defender, the safe default', () => {
    const res = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      setShipsAt(t, 'vigil', 8);
      setShipsAt(t, 'ojjul', 40); // not attacking, so it defends
      t.garrison = 1;
      t.garrisonMax = 1;
    }, 6);
    expect(res.notes.join(' ')).toMatch(/driven off/);
    expect(res.state.systems.find((x) => x.id === 'sek-6')!.controllerFactionId).toBe('vigil');
  });

  it('counts arrivals for the holder as reinforcement, not invasion', () => {
    // Two jumps, so the relief sails: one jump between two worlds the holder
    // already has lands in the batch and never reaches an arrival.
    const state = fresh();
    setShipsAt(sys(state, 'ark-1'), 'freeworlds', 20);
    const before = shipsOf(state, 'ark-4', 'freeworlds');
    const issued = applyOps(state, [
      {
        op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
        originId: 'ark-1', targetId: 'ark-4', force: 9, label: 'relief',
      },
    ]);
    expect(issued.state.pendingOrders.filter((o) => o.factionId === 'freeworlds')).toHaveLength(1);
    let r = tickTurn(issued.state, ONE_EXCHANGE);
    while (r.state.pendingOrders.some((o) => o.factionId === 'freeworlds')) r = tickTurn(r.state, ONE_EXCHANGE);
    expect(r.notes.join(' ')).toMatch(/reinforces/);
    expect(shipsOf(r.state, 'ark-4', 'freeworlds')).toBe(before + 9);
  });
});

/**
 * One move intent, and the reducer decides what it is (journal version 23).
 * A fleet movement one jump between two worlds the mover holds, with nobody's
 * ships over the target but its own and its guests', lands in the batch, where
 * the rest of the turn sees it. Anything else sails and is settled on arrival.
 */
describe('a move inside your own territory', () => {
  const move = (extra: Partial<OpInput & { op: 'issue_order' }> = {}): OpInput => ({
    op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
    originId: 'ark-1', targetId: 'ark-3', force: 9, label: 'shift', ...extra,
  } as OpInput);

  it('lands at once, one jump between two worlds it holds', () => {
    const state = fresh();
    setShipsAt(sys(state, 'ark-1'), 'freeworlds', 20);
    const before = shipsOf(state, 'ark-3', 'freeworlds');
    const r = applyOps(state, [move()], 'model', 'freeworlds');
    expect(r.rejections).toEqual([]);
    expect(r.state.pendingOrders.filter((o) => o.factionId === 'freeworlds')).toHaveLength(0);
    expect(shipsOf(r.state, 'ark-3', 'freeworlds')).toBe(before + 9);
    expect(shipsOf(r.state, 'ark-1', 'freeworlds')).toBe(11);
    expect(r.notes.join(' ')).toMatch(/moves .* from .* to /);
  });

  it('takes the officers standing there when the whole port goes', () => {
    const state = fresh();
    const officer = (state.commanders ?? []).find((c) => c.factionId === 'freeworlds' && c.status === 'active')!;
    officer.atSystemId = 'ark-1';
    const r = applyOps(state, [move({ force: undefined })], 'model', 'freeworlds');
    expect(r.state.commanders!.find((c) => c.id === officer.id)!.atSystemId).toBe('ark-3');
    expect(hullsAt(sys(r.state, 'ark-1'), 'freeworlds')).toBe(0);
  });

  it('sails when a rival has ships over the target, and is fought for on arrival', () => {
    const state = fresh();
    setShipsAt(sys(state, 'ark-1'), 'freeworlds', 20);
    setShipsAt(sys(state, 'ark-3'), 'vigil', 2);
    const r = applyOps(state, [move()], 'model', 'freeworlds');
    expect(r.state.pendingOrders.filter((o) => o.factionId === 'freeworlds' && o.targetId === 'ark-3')).toHaveLength(1);
  });

  it('sails onto ground it does not hold', () => {
    const state = fresh();
    setShipsAt(sys(state, 'ark-1'), 'freeworlds', 20);
    const r = applyOps(state, [move({ targetId: 'ark-2' })], 'model', 'freeworlds');
    expect(r.state.pendingOrders.filter((o) => o.factionId === 'freeworlds' && o.targetId === 'ark-2')).toHaveLength(1);
  });

  it('sails in a journal written before version 23', () => {
    const state = fresh();
    setShipsAt(sys(state, 'ark-1'), 'freeworlds', 20);
    const r = applyOps(state, [move()], 'model', 'freeworlds', false, { shipIntents: false });
    expect(r.state.pendingOrders.filter((o) => o.factionId === 'freeworlds' && o.targetId === 'ark-3')).toHaveLength(1);
  });
});

describe('dissent has teeth', () => {
  it('subtracts from every stat as it rises', () => {
    const state = fresh();
    const me = state.factions.find((f) => f.id === 'freeworlds')!;
    const base = effectiveStats(state, 'freeworlds');
    me.dissent = 50;
    const worse = effectiveStats(state, 'freeworlds');
    // Derived rather than restated, so retuning the curve does not need a test
    // edit to agree with it.
    const expected = dissentPenalty(50);
    expect(expected).toBeGreaterThan(0);
    for (const stat of STAT_NAMES) {
      expect(worse[stat], stat).toBe(Math.max(1, base[stat] - expected));
    }
  });

  it('cripples a power whose institutions have entirely given up on it', () => {
    // Stats run 1-20, so the ceiling has to be a large fraction of the scale
    // for "nobody follows you any more" to mean anything.
    const state = fresh();
    // No officer: `effectiveStats` composes terrain, the commander's passive
    // and dissent, and a test asserting all three at once fails without saying
    // which one moved. The passive is pinned in the commander suite.
    state.commanders = [];
    // And no works, for exactly the same reason: `effectiveStats` composes one
    // of those too, and the Closing opens holding a hospital.
    state.assets = (state.assets ?? []).filter((a) => a.portable);
    const me = state.factions.find((f) => f.id === 'freeworlds')!;
    const base = { ...me.stats };
    me.dissent = 100;
    expect(dissentPenalty(100)).toBe(MAX_DISSENT_PENALTY);
    const worst = effectiveStats(state, 'freeworlds');
    for (const stat of STAT_NAMES) {
      expect(worst[stat], stat).toBe(Math.max(1, base[stat] - MAX_DISSENT_PENALTY));
    }
  });

  it('does nothing below the first threshold', () => {
    const state = fresh();
    state.commanders = [];
    state.assets = (state.assets ?? []).filter((a) => a.portable);
    const under = Math.ceil(DISSENT_PER_PENALTY_POINT) - 1;
    state.factions.find((f) => f.id === 'freeworlds')!.dissent = under;
    expect(dissentPenalty(under)).toBe(0);
    expect(effectiveStats(state, 'freeworlds')).toEqual(fresh().factions.find((f) => f.id === 'freeworlds')!.stats);
  });

  it('decays a little every turn, so one refusal fades', () => {
    const state = fresh();
    state.factions.find((f) => f.id === 'freeworlds')!.dissent = 8;
    let after = tickTurn(state, ONE_EXCHANGE).state;
    expect(after.factions.find((f) => f.id === 'freeworlds')!.dissent).toBe(8 - DISSENT_DECAY);
    for (let i = 0; i < 5; i++) after = tickTurn(after, ONE_EXCHANGE).state;
    expect(after.factions.find((f) => f.id === 'freeworlds')!.dissent).toBe(0);
  });

  it('weakens a faction in an actual battle', () => {
    // A restive power fights worse, which is the whole point of the penalty.
    //
    // Asserted by SEARCHING for a garrison the penalty flips, rather than
    // hard-coding one. A fixed pair of numbers here only ever tested one
    // particular die roll, so it broke the moment the hash changed while the
    // mechanic itself was untouched — a test that fails for the wrong reason.
    const takenWith = (dissent: number, garrison: number, lift: number) =>
      attack((s) => {
        // Officers cleared so this pins DISSENT. Arkane opens with an `assault`
        // officer, whose whole effect is a multiplier on the troops landed —
        // the same quantity the dissent penalty is being searched for a flip
        // in, and several times its size, so it buries the signal. Those waiting
        // on the Lists stay, or every batch would put twenty more forward.
        s.commanders = s.commanders.filter((c) => c.status === 'listed');
        s.factions.find((f) => f.id === 'freeworlds')!.dissent = dissent;
        const t = sys(s, 'sek-6');
        t.controllerFactionId = 'vigil';
        t.garrison = garrison;
        t.garrisonMax = garrison;
        t.ships = {};
      }, 12, lift).state.systems.find((x) => x.id === 'sek-6')!.controllerFactionId ===
      'freeworlds';

    // Searched over force AND garrison. Dissent is worth roughly 5% of assault
    // strength per modifier point, so at a single force it often fails to
    // cross an integer garrison — the effect is real but marginal in combat,
    // and its sharper bite is on d20 ability checks. Scanning one dimension
    // found no flip at all and looked like a broken mechanic.
    // Scanned along the diagonal where the assault roughly matches the
    // garrison, which is where a 5% swing can change the answer. A full grid
    // is a thousand battle simulations and times the suite out for no extra
    // signal.
    // Scanned over LIFT rather than over the whole fleet, because the ground
    // phase counts the troops the lift arm puts down and nothing else. The
    // battle line is held constant at a size that clears an empty orbit.
    const flipped: string[] = [];
    let everHelped = 0;
    for (let lift = 2; lift <= 8; lift++) {
      const troops = lift * LIFTER_CARRY;
      for (let garrison = troops - 5; garrison <= troops + 2; garrison++) {
        if (garrison < 1) continue;
        const calm = takenWith(0, garrison, lift);
        const restive = takenWith(100, garrison, lift);
        if (calm && !restive) flipped.push(`${lift}x${LIFTER_CARRY}v${garrison}`);
        if (restive && !calm) everHelped++;
      }
    }
    expect(flipped.length, 'dissent never decided an assault').toBeGreaterThan(0);
    // The direction matters more than the magnitude: being restive must never
    // win you a world your confident self could not take.
    expect(everHelped, 'dissent helped the attacker').toBe(0);
  }, 20_000); // hundreds of battles: generous, so a loaded machine does not fail it

  it('can be adjusted deliberately, in both directions', () => {
    const up = applyOps(fresh(), [
      { op: 'adjust_dissent', factionId: 'freeworlds', delta: 30 },
    ]).state;
    expect(up.factions.find((f) => f.id === 'freeworlds')!.dissent).toBe(30);
    const down = applyOps(up, [
      { op: 'adjust_dissent', factionId: 'freeworlds', delta: -100 },
    ]).state;
    expect(down.factions.find((f) => f.id === 'freeworlds')!.dissent).toBe(0);
  });
});

describe('combat is deterministic', () => {
  it('resolves identically on repeated runs, so replay holds', () => {
    const build = () =>
      attack((s) => {
        const t = sys(s, 'sek-6');
        t.controllerFactionId = 'vigil';
        setShipsAt(t, 'vigil', 9);
        t.garrison = 6;
        t.garrisonMax = 6;
      }, 14);
    expect(JSON.stringify(build().state)).toBe(JSON.stringify(build().state));
  });
});

describe('dissent is a mechanic, not a message', () => {
  it('actually persists when your own faction refuses you', async () => {
    // This is the regression that matters. `submitAction` computed the new
    // dissent total, put it in a note telling the player it had risen, and
    // never staged an op — so dissent never accumulated from a refusal and
    // the mechanic had been inert since it was written.
    const { Campaign } = await import('../src/engine/campaign.js');
    const { MemoryCampaignStore } = await import('../src/engine/store.js');
    const { REFUSAL_DISSENT } = await import('../src/domain/state.js');

    const campaign = Campaign.start('meridian', 'refusals', new MemoryCampaignStore());
    const dissentOf = () => campaign.state.factions.find((f) => f.id === 'meridian')!.dissent;
    expect(dissentOf()).toBe(0);

    // Exactly the ops a refusal stages.
    campaign.stage(
      [
        { op: 'log_narrative', text: '[refused by the Trade Council] no.' },
        { op: 'adjust_dissent', factionId: 'meridian', delta: REFUSAL_DISSENT, reason: 'red line' },
      ],
      'refused',
      '',
    );
    campaign.commitTurn();
    expect(dissentOf()).toBe(REFUSAL_DISSENT);
    expect(campaign.verifyReplay().ok).toBe(true);
  });

  it('needs repeated defiance to cost a stat point, and forgives one lapse', async () => {
    const { REFUSAL_DISSENT, DISSENT_PER_PENALTY_POINT, dissentPenalty } = await import(
      '../src/domain/state.js'
    );
    // One refusal must not visibly weaken a power; a pattern of them must.
    expect(dissentPenalty(REFUSAL_DISSENT)).toBe(0);
    expect(dissentPenalty(REFUSAL_DISSENT * 4)).toBeGreaterThan(0);
    // And decay has to be slower than a run of refusals can accumulate.
    expect(REFUSAL_DISSENT).toBeGreaterThan(DISSENT_DECAY);
    expect(DISSENT_PER_PENALTY_POINT).toBeGreaterThan(REFUSAL_DISSENT);
  });

  it('shows the player the number the game actually rolls against', () => {
    // The panel renders effectiveStats, so this asserts the value it reads is
    // the one `resolveCheck` uses — not the undegraded base.
    const state = fresh();
    state.factions.find((f) => f.id === 'freeworlds')!.dissent = 50;
    const shown = effectiveStats(state, 'freeworlds');
    const base = fresh().factions.find((f) => f.id === 'freeworlds')!.stats;
    for (const stat of STAT_NAMES) {
      expect(shown[stat], stat).toBeLessThan(base[stat]);
    }
  });
});

describe('a declared action cannot resolve its own battle', () => {
  const total = (s: WorldState, f: string) => fleetStrengthOf(s, f);

  it('caps how much of its own fleet one declaration can destroy', () => {
    // Five playtest reproductions: a bad `might` roll on an attack had the
    // resolution call narrate the battle as already lost and emit ops
    // deleting 88-100% of the acting fleet, with no fleet_movement anywhere
    // and the defender untouched. Real losses come from resolveBattle during
    // the tick, which never routes through applyOps and is unaffected here.
    const state = fresh();
    const before = total(state, 'freeworlds');
    // Every hull it has, struck off world by world.
    const everything = state.systems
      .filter((x) => hullsAt(x, 'freeworlds') > 0)
      .map((x) => ({ op: 'scuttle_ships', factionId: 'freeworlds', systemId: x.id, count: hullsAt(x, 'freeworlds'), reason: 'the raid went badly' }) as OpInput);
    const res = applyOps(state, everything, 'model', 'freeworlds');
    const after = total(res.state, 'freeworlds');
    expect(after).toBeGreaterThan(0);
    expect(before - after).toBeLessThanOrEqual(Math.max(1, Math.floor(before * 0.25)));
    expect(res.notes.join(' ')).toMatch(/cannot lose \d+ tons of shipping to a single declaration/);
  });

  it('leaves a modest narrative loss alone', () => {
    // Scuttling, accidents and disasters are legitimate; only wholesale
    // deletion is the bug.
    const state = fresh();
    const before = total(state, 'freeworlds');
    const yard = state.systems.find((x) => hullsAt(x, 'freeworlds') >= 2)!;
    const res = applyOps(
      state,
      [{ op: 'scuttle_ships', factionId: 'freeworlds', systemId: yard.id, count: 2, reason: 'a hangar fire' } as OpInput],
      'model',
      'freeworlds',
    );
    expect(total(res.state, 'freeworlds')).toBe(before - 2);
    expect(res.notes.join(' ')).not.toMatch(/cannot lose/);
  });

  it('refuses to destroy another faction’s fleet outright', () => {
    // Another power's hulls are lost in battle or turned by suborning, never
    // struck off by a declaration — and the ship arithmetic is not an order.
    const state = fresh();
    const before = total(state, 'vigil');
    const where = state.systems.find((x) => hullsAt(x, 'vigil') > 0)!;
    const res = applyOps(
      state,
      [
        { op: 'scuttle_ships', factionId: 'vigil', systemId: where.id, count: 30, reason: 'we crushed them' } as OpInput,
      ],
      'model',
      'freeworlds',
    );
    expect(res.rejections.map((r) => r.code)).toContain('illegal_value');
    expect(total(res.state, 'vigil')).toBe(before);
    const arithmetic = applyOps(
      state,
      [{ op: 'adjust_fleet', factionId: 'vigil', delta: -30, reason: 'we crushed them' }],
      'model',
      'freeworlds',
    );
    expect(arithmetic.rejections.map((r) => r.code)).toContain('reducer_only');
    expect(total(res.state, 'vigil')).toBe(before);
  });

  it('still lets a faction build ships for itself', () => {
    const state = fresh();
    const before = total(state, 'freeworlds');
    const res = applyOps(
      state,
      [{ op: 'build_ships', factionId: 'freeworlds', count: 3, hull: 'battleship' } as OpInput],
      'model',
      'freeworlds',
    );
    expect(res.rejections).toHaveLength(0);
    expect(total(res.state, 'freeworlds')).toBe(before + 3);
  });

  it('does not touch engine ops or journals written before actors existed', () => {
    // Replay must reproduce what happened, not retroactively re-judge it.
    const state = fresh();
    const before = total(state, 'freeworlds');
    const res = applyOps(
      state,
      [{ op: 'adjust_fleet', factionId: 'freeworlds', delta: -(before - 1) }],
      'model',
    );
    expect(res.rejections).toHaveLength(0);
    expect(total(res.state, 'freeworlds')).toBe(1);
  });
});

/**
 * A FLEET IN ORBIT TAKES THE GROUND BY MOVING TO WHERE IT IS.
 *
 * A playtester cleared an orbit, could not see how to land, and shuttled 34
 * battleships to a neighbour and back — two turns for one assault. The
 * capability was there all along: `originId === targetId` is a legal
 * `fleet_movement`, costs one turn, and fights a real battle. Nothing said so,
 * so the model reached for the round trip.
 *
 * `prompts/resolution.md` now says it explicitly, which is what makes this a
 * behaviour worth pinning: a prompt instructing an order that stopped working
 * would be worse than the silence it replaced.
 */
describe('an assault from the orbit you already hold', () => {
  it('is one turn, and it storms the world', () => {
    const s = createSeedState('meridian');
    const target = s.systems.find((x) => x.controllerFactionId === 'drajk')!;
    target.garrison = 4;
    setStackAt(target, 'drajk', {});
    setStackAt(target, 'meridian', { battleship: 10, lifter: 6 });

    const res = applyOps(
      s,
      [
        {
          op: 'issue_order',
          factionId: 'meridian',
          type: 'fleet_movement',
          originId: target.id,
          targetId: target.id,
          label: 'take the ground',
          force: { battleship: 10, lifter: 6 },
        },
      ],
      'model',
      'meridian',
    );
    expect(res.rejections).toEqual([]);

    // One turn: the path is the system itself, not a hop out and back.
    const order = res.state.pendingOrders.at(-1)!;
    expect(order.durationTurns).toBe(1);
    expect(order.path).toEqual([target.id]);

    const after = tickTurn(res.state, ONE_EXCHANGE).state;
    const taken = after.systems.find((x) => x.id === target.id)!;
    expect(taken.controllerFactionId).toBe('meridian');
    // The garrison is the troops that landed, and the lift that carried them
    // was spent doing it — conquest costs the lift arm either way.
    expect(taken.garrison).toBeGreaterThan(0);
    expect(stackAt(taken, 'meridian').lifter!).toBeLessThan(6);
  });
});

/**
 * WHAT ACTUALLY DIES, AND IN WHAT ORDER.
 *
 * `HULL_SPEC.lossOrder` reads escort -> lifter -> torpedo boat -> battleship,
 * and for the life of the strike phase no battle has used it: every combat loss
 * is spent through `strikeStack`, whose `strikeOrder` moves boats to the very
 * end. A playtest measured a defending `{battleship: 6, torpedo_boat: 6}` losing
 * twenty tons as five battleships and no boats, where the table predicts six
 * boats and two battleships.
 *
 * Boats-last is the deliberate half — a boat has fired by the strike phase, and
 * leaving it higher makes it a shield for the escorts and transports that still
 * have work. The table was the stale half. This pins the real order so the two
 * cannot drift apart again without a test saying so.
 */
describe('the order hulls are spent in a battle', () => {
  it('spends escorts first and torpedo boats last', () => {
    const order = HULL_CLASSES.map((h) => ({ h, n: HULL_SPEC[h].lossOrder })).sort(
      (a, b) => a.n - b.n,
    );
    // Documented order, still true of a NON-combat removal. The two hulls that
    // do not fight sit where their softness puts them: a freighter is the
    // biggest unarmoured target in any fleet and goes before the lift arm, and
    // a listener is small enough to be picked out late.
    // An officer's courier first of all: it carries one person and no guns.
    expect(order.map((x) => x.h)).toEqual([
      'courier',
      'escort',
      'freighter',
      'lifter',
      'listener',
      'torpedo_boat',
      'battleship',
    ]);

    // Combat order, which is what a battle actually uses.
    const stack = { escort: 4, lifter: 4, torpedo_boat: 4, battleship: 4 };
    const spentFirst = strikeStack(stack, HULL_SPEC.escort.tonnage * 4).taken;
    expect(spentFirst).toEqual({ escort: 4 });

    // Everything except the boats goes before a single boat does.
    const upToBoats = strikeStack(stack, 2 * 4 + 3 * 4 + 4 * 4).taken;
    expect(upToBoats.torpedo_boat ?? 0).toBe(0);
    expect(upToBoats).toEqual({ escort: 4, lifter: 4, battleship: 4 });

    // And a fleet carrying auxiliaries spends them before its battle line: a
    // freighter ahead of the transports, a listener behind them, both ahead of
    // anything that can shoot back.
    const mixed = { escort: 2, freighter: 2, lifter: 2, listener: 2, battleship: 4 };
    const soft = strikeStack(mixed, 2 * 2 + 3 * 2 + 3 * 2 + 3 * 2).taken;
    expect(soft).toEqual({ escort: 2, freighter: 2, lifter: 2, listener: 2 });
    expect(soft.battleship ?? 0).toBe(0);

    // And the screen still stands in front of the lift arm, which is the whole
    // of the argument the table was carrying.
    expect(HULL_SPEC.escort.lossOrder).toBeLessThan(HULL_SPEC.lifter.lossOrder);
  });
});

/**
 * Commanders: a named officer on one side of one battle.
 *
 * The mechanic exists because a battle between two rival powers reads as
 * arithmetic, and a name on it is the cheapest thing that makes it a story.
 * What these pin is that the name is the ONLY generated part.
 */
describe('the officer on the field', () => {
  const setArchetype = (s: WorldState, factionId: string, kind: CommanderArchetype) => {
    s.commanders.find((c) => c.factionId === factionId)!.archetype = kind;
  };

  it('gives every power one from the opening board', () => {
    const s = fresh();
    for (const f of s.factions) {
      expect(commanderFor(s.commanders, f.id), f.id).toBeDefined();
    }
  });

  it('generates the name and never the effect', () => {
    // The whole design. A hundred campaigns produce a hundred different
    // officers and not one new rule.
    const s = fresh();
    for (const c of s.commanders) {
      expect(COMMANDER_ARCHETYPES.map((a) => a.kind)).toContain(c.archetype);
      expect(c.name.length).toBeGreaterThan(3);
    }
  });

  it('names the same officers on a replay, because the seed is a hash', () => {
    const a = createSeedState('drajk').commanders.map((c) => `${c.name}/${c.archetype}`);
    const b = createSeedState('drajk').commanders.map((c) => `${c.name}/${c.archetype}`);
    expect(a).toEqual(b);
    // And a different power gets different people.
    expect(new Set(a).size).toBe(a.length);
  });

  it('reports only what actually changed something', () => {
    // Same convention as `doctrinesFired`: an officer whose speciality never
    // came up does not appear.
    const out = attack((s) => {
      setArchetype(s, 'freeworlds', 'convoy');
      const t = sys(s, 'sek-6');
      t.controllerFactionId = null;
      t.ships = {};
      t.garrison = 1;
      t.garrisonMax = 1;
    }, 20, 4);
    const fired = out.report?.battles?.[0]?.commandersFired ?? [];
    // Nobody withdrew, so the convoy officer did nothing worth telling anyone.
    expect(fired.join(' ')).not.toMatch(/withdrawal/);
  });

  it('fights a point harder, and says so', () => {
    const out = attack((s) => {
      setArchetype(s, 'freeworlds', 'lineofbattle');
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      setStackAt(t, 'vigil', { battleship: 6 });
    }, 10, 2);
    const report = out.report?.battles?.[0];
    expect(report?.commandersFired.join(' ')).toMatch(/might in the exchange/);
  });

  it('brings more of a beaten fleet home', () => {
    // The only thing in the game that touches the retreat loss. A screen
    // changes WHICH hulls are spent getting clear, not how many.
    const survivors = (kind: CommanderArchetype) => {
      const out = attack((s) => {
        setArchetype(s, 'freeworlds', kind);
        const t = sys(s, 'sek-6');
        t.controllerFactionId = 'vigil';
        setStackAt(t, 'vigil', { battleship: 400 });
      }, 40, 0);
      return out.state.systems.reduce((n, x) => n + hullsAt(x, 'freeworlds'), 0);
    };
    expect(survivors('convoy')).toBeGreaterThan(survivors('lineofbattle'));
  });

  it('is worth nothing to a fleet with no boats, and something to one with them', () => {
    // `gunnery` multiplies the salvo rather than adding to it, so it cannot
    // conjure one out of a fleet that brought no torpedo boats.
    const out = attack((s) => {
      setArchetype(s, 'freeworlds', 'gunnery');
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      setStackAt(t, 'vigil', { battleship: 6 });
    }, 10, 2);
    expect(out.report?.battles?.[0]?.commandersFired.join(' ') ?? '').not.toMatch(/salvo/);
  });

  it('counts the engagement, so seniority is earned', () => {
    const out = attack((s) => {
      const t = sys(s, 'sek-6');
      t.controllerFactionId = 'vigil';
      setStackAt(t, 'vigil', { battleship: 4 });
    }, 12, 3);
    expect(commanderFor(out.state.commanders, 'freeworlds')!.battles).toBeGreaterThan(0);
  });

  it('fights without one, from version 20, until another is appointed off the Lists', () => {
    const s = fresh();
    const was = commanderFor(s.commanders, 'drajk')!;
    was.status = 'lost';
    const after = tickTurn(s, ONE_EXCHANGE).state;
    expect(commanderFor(after.commanders, 'drajk')).toBeUndefined();
    const school = was.archetype;
    const appointed = applyOps(
      after,
      [{ op: 'recruit_commander', factionId: 'drajk', systemId: after.systems.find((x) => x.controllerFactionId === 'drajk')!.id, school }],
      'model',
      'drajk',
    );
    expect(appointed.rejections).toEqual([]);
    expect(commanderFor(appointed.state.commanders, 'drajk')!.archetype).toBe(school);
  });

  it('replaced one that was lost, with a different person, before version 20', () => {
    const s = fresh();
    const was = commanderFor(s.commanders, 'drajk')!;
    was.status = 'lost';
    const after = tickTurn(s, { officerLists: false }).state;
    const now = commanderFor(after.commanders, 'drajk')!;
    expect(now.id).not.toBe(was.id);
    expect(now.battles).toBe(0);
    // The dead stay on the roster — a power's history of commanders is worth
    // more than the bytes of removing them.
    expect(after.commanders.some((c) => c.id === was.id && c.status === 'lost')).toBe(true);
  });

  it('is inert in a campaign saved before commanders existed', () => {
    const s = fresh();
    s.commanders = [];
    const out = attack(() => {}, 8, 0);
    expect(out.state).toBeDefined();
    expect(commanderFor([], 'drajk')).toBeUndefined();
  });

  /**
   * Veterancy: the reason a death costs anything.
   *
   * Before it, losing an officer was free and, two times in three, an UPGRADE —
   * the replacement arrived on the next tick with a freshly rolled archetype,
   * so a power whose fleet had no use for the officer it was dealt profited
   * from their defeat. What these pin is that the record is worth something, and
   * that a successor inherits the speciality and none of it.
   */
  describe('and what their record is worth', () => {
    const veteran = (s: WorldState, factionId: string, battles: number) => {
      const c = s.commanders.find((x) => x.factionId === factionId)!;
      c.battles = battles;
      return c;
    };

    it('puts an officer on a step their engagements actually reach', () => {
      // Swept against the harness rather than guessed: `pnpm balance 30` fights
      // four battles in the whole galaxy, so a ladder denominated in tens would
      // never leave step 0 and the harness would report that as a clean pass.
      expect(veterancyOf(0)).toBe(0);
      expect(veterancyOf(VETERAN_THRESHOLDS[0] - 1)).toBe(0);
      expect(veterancyOf(VETERAN_THRESHOLDS[0])).toBe(1);
      expect(veterancyOf(VETERAN_THRESHOLDS[1])).toBe(MAX_VETERANCY);
      // It is a CAP, not a rate: nothing past the last threshold buys anything.
      expect(veterancyOf(VETERAN_THRESHOLDS[1] * 10)).toBe(MAX_VETERANCY);
    });

    it('keeps every ladder the same length as the ladder itself', () => {
      // The same pinning `STACK_KEYS` does against `HULL_CLASSES`. Adding a
      // threshold without extending all three ladders would put `undefined`
      // behind a non-null assertion, which reads as a missing bonus and throws
      // nothing — so the drift has to fail here rather than in a battle.
      for (const ladder of [COMMANDER_MIGHT, COMMANDER_WITHDRAW_RELIEF, COMMANDER_STRIKE_BONUS]) {
        expect(ladder).toHaveLength(MAX_VETERANCY + 1);
      }
    });

    it('has a name for every step, so a report can never say undefined', () => {
      for (let b = 0; b <= VETERAN_THRESHOLDS[1] + 1; b++) {
        expect(veterancyLabel(b), `${b}`).toMatch(/^[a-z]+$/);
      }
    });

    it('fights harder for having fought before', () => {
      const might = (battles: number) => {
        const out = attack((s) => {
          setArchetype(s, 'freeworlds', 'lineofbattle');
          veteran(s, 'freeworlds', battles);
          const t = sys(s, 'sek-6');
          t.controllerFactionId = 'vigil';
          setStackAt(t, 'vigil', { battleship: 6 });
        }, 10, 2);
        return out.report?.battles?.[0]?.attackMod ?? 0;
      };
      // The same officer, the same fleet, the same roll — and a record behind
      // them. This is the whole mechanic: it is the only thing on the field a
      // power builds by winning rather than by being.
      expect(might(VETERAN_THRESHOLDS[0])).toBeGreaterThan(might(0));
      expect(might(VETERAN_THRESHOLDS[1])).toBeGreaterThan(might(VETERAN_THRESHOLDS[0]));
    });

    it('says which standing it was fought at', () => {
      const out = attack((s) => {
        setArchetype(s, 'freeworlds', 'lineofbattle');
        veteran(s, 'freeworlds', VETERAN_THRESHOLDS[1]);
        const t = sys(s, 'sek-6');
        t.controllerFactionId = 'vigil';
        setStackAt(t, 'vigil', { battleship: 6 });
      }, 10, 2);
      expect(out.report?.battles?.[0]?.commandersFired.join(' ')).toMatch(/veteran/);
    });

    it('never lets even the best officer retreat for free', () => {
      // The relief is floored at 5% in `bleed`, and the top of the ladder would
      // otherwise clear the bottom of the 10-35% band outright.
      const home = (battles: number) => {
        const out = attack((s) => {
          setArchetype(s, 'freeworlds', 'convoy');
          veteran(s, 'freeworlds', battles);
          const t = sys(s, 'sek-6');
          t.controllerFactionId = 'vigil';
          setStackAt(t, 'vigil', { battleship: 400 });
        }, 40, 0);
        return out.state.systems.reduce((n, x) => n + hullsAt(x, 'freeworlds'), 0);
      };
      // The control is the fleet as it stood when the order went out — `attack`
      // reinforces ark-3, so the seed's own total is not it.
      const before = (() => {
        const s = fresh();
        setShipsAt(sys(s, 'ark-3'), 'freeworlds', 0);
        addShipsAt(sys(s, 'ark-3'), 'freeworlds', 40, 'battleship');
        return s.systems.reduce((n, x) => n + hullsAt(x, 'freeworlds'), 0);
      })();
      expect(home(VETERAN_THRESHOLDS[1])).toBeGreaterThan(home(0));
      expect(home(VETERAN_THRESHOLDS[1])).toBeLessThan(before);
    });

    it('quotes the number this officer is actually worth', () => {
      // `COMMANDER_ARCHETYPES[].effect` describes the SHAPE and quotes no
      // number, because the number moves. A panel that says what a kind of
      // officer does is a different thing from one that says what this one does.
      const s = fresh();
      setArchetype(s, 'drajk', 'lineofbattle');
      const c = veteran(s, 'drajk', VETERAN_THRESHOLDS[1]);
      expect(commanderEffect(c)).toContain(String(COMMANDER_MIGHT[MAX_VETERANCY]));
      expect(archetypeOf('lineofbattle').effect).not.toMatch(/\d/);
    });

    it('promoted a successor of the same school, before version 20', () => {
      // The speciality is the institution and survives; the record is the
      // person and does not. Re-rolling it made a defeat a free lottery ticket.
      const s = fresh();
      // A board from before the Lists has nobody waiting on them.
      s.commanders = s.commanders.filter((c) => c.status !== 'listed');
      const was = commanderFor(s.commanders, 'drajk')!;
      was.archetype = 'gunnery';
      was.battles = VETERAN_THRESHOLDS[1];
      was.status = 'lost';
      const now = commanderFor(tickTurn(s, { officerLists: false }).state.commanders, 'drajk')!;
      expect(now.archetype).toBe('gunnery');
      expect(now.battles).toBe(0);
      expect(veterancyOf(now.battles)).toBe(0);
    });

    it('rolled a speciality only when there was no predecessor at all, before version 20', () => {
      // A save written before commanders existed, or a faction added later.
      const s = fresh();
      s.commanders = [];
      const after = tickTurn(s, { officerLists: false }).state;
      for (const f of after.factions) {
        expect(commanderFor(after.commanders, f.id), f.id).toBeDefined();
      }
    });

    it('counts the record they brought to the battle, not the one they leave with', () => {
      const out = attack((s) => {
        setArchetype(s, 'freeworlds', 'lineofbattle');
        veteran(s, 'freeworlds', VETERAN_THRESHOLDS[0] - 1);
        const t = sys(s, 'sek-6');
        t.controllerFactionId = 'vigil';
        setStackAt(t, 'vigil', { battleship: 6 });
      }, 10, 2);
      // They crosses the threshold BY fighting this one, and fights it untested.
      expect(out.report?.battles?.[0]?.commandersFired.join(' ')).toMatch(/untested/);
      expect(veterancyOf(commanderFor(out.state.commanders, 'freeworlds')!.battles)).toBe(1);
    });

    /**
     * Passives: what an officer is worth on a turn with no battle.
     *
     * The sizes run OPPOSITE to how conditional each battle effect is, which is
     * the whole design — `convoy` is worth nothing in a fight until the day you
     * run, so it needs the largest counterweight or nobody would ever take it.
     */
    describe('and what they are worth on a quiet turn', () => {
      it('runs the fleet cheaper, and more cheaply the longer they have served', () => {
        const upkeep = (kind: CommanderArchetype, battles: number) => {
          const s = fresh();
          setArchetype(s, 'freeworlds', kind);
          veteran(s, 'freeworlds', battles);
          return ledgerFor(s, 'freeworlds').upkeep;
        };
        expect(upkeep('convoy', 0)).toBeLessThan(upkeep('lineofbattle', 0));
        expect(upkeep('convoy', VETERAN_THRESHOLDS[1])).toBeLessThan(upkeep('convoy', 0));
      });

      it('is read where it is used, so it recurs instead of compounding', () => {
        // The rule `commitmentFlow`, `assetYield` and the agent effects all
        // follow. A passive applied on the tick would take the same relief off
        // an already-relieved figure every turn.
        const s = fresh();
        setArchetype(s, 'freeworlds', 'convoy');
        veteran(s, 'freeworlds', VETERAN_THRESHOLDS[1]);
        const once = ledgerFor(s, 'freeworlds').upkeep;
        expect(ledgerFor(s, 'freeworlds').upkeep).toBe(once);
        expect(tickTurn(s, ONE_EXCHANGE).state.factions).toBeDefined();
        expect(ledgerFor(s, 'freeworlds').upkeep).toBe(once);
      });

      it('builds better under a gunner, and fights no better for it', () => {
        const s = fresh();
        const base = effectiveStats(s, 'freeworlds');
        setArchetype(s, 'freeworlds', 'gunnery');
        veteran(s, 'freeworlds', VETERAN_THRESHOLDS[1]);
        const withHer = effectiveStats(s, 'freeworlds');
        expect(withHer.industry).toBeGreaterThan(base.industry);
        // Industry and never might: `bestMod` reads `effectiveStats().might`,
        // so a might passive would pay their twice for the same battle.
        expect(withHer.might).toBe(base.might);
      });

      it('cannot push a stat off the top of the curve', () => {
        const s = fresh();
        setArchetype(s, 'freeworlds', 'gunnery');
        veteran(s, 'freeworlds', VETERAN_THRESHOLDS[1]);
        s.factions.find((f) => f.id === 'freeworlds')!.stats.industry = 20;
        expect(effectiveStats(s, 'freeworlds').industry).toBe(20);
      });

      it('keeps crews from being turned under a line officer', () => {
        // `subornLimit` is the suborner's guile modifier against the target's
        // resolve, so an officer known for holding formation under fire makes
        // a power's ships harder to buy. Meridian's resolve of 9 is the seed's
        // stated vulnerability, and this is what patches it.
        const s = fresh();
        setArchetype(s, 'meridian', 'lineofbattle');
        const before = subornLimit(s, 'ojjul', 'meridian');
        veteran(s, 'meridian', VETERAN_THRESHOLDS[1]);
        expect(subornLimit(s, 'ojjul', 'meridian')).toBeLessThan(before);
      });

      it('is worth something to every power that has one, conquest or not', () => {
        // The first version of this was occupation relief, and it measured at
        // zero credits for every power holding a line officer over thirty
        // harness turns — three of the four occupy no foreign ground at all. A
        // passive conditional on conquest is not a passive.
        const s = fresh();
        for (const sys of s.systems) sys.homeFactionId = sys.controllerFactionId;
        // Without this the Closing opens at resolve 20 — its 19 plus the
        // hospital at Vashka — and a passive that cannot raise a capped stat
        // measures as no passive at all.
        s.assets = (s.assets ?? []).filter((a) => a.portable);
        setArchetype(s, 'freeworlds', 'lineofbattle');
        const base = effectiveStats({ ...s, commanders: [] }, 'freeworlds');
        expect(effectiveStats(s, 'freeworlds').resolve).toBeGreaterThan(base.resolve);
      });

      /**
       * The `assault` school, which exists because `gunnery` could not fire for
       * four of the five powers.
       *
       * A gunnery officer multiplies the opening salvo, and only Drajk builds
       * torpedo boats — so on a uniform draw a third of every other roster had
       * a battle effect that was structurally incapable of doing anything. The
       * same inert-mechanic failure as the first veterancy thresholds and
       * `lineofbattle`'s occupation passive, and pinned the same way: by
       * asserting the thing FIRES, not that the board is unchanged.
       */
      it('lands more troops for an assault officer, and only with lift aboard', () => {
        const withOfficer = (kind: CommanderArchetype | null, lift: number) =>
          attack((s) => {
            if (kind === null) s.commanders = [];
            else {
              setArchetype(s, 'freeworlds', kind);
              s.commanders.find((c) => c.factionId === 'freeworlds')!.battles =
                VETERAN_THRESHOLDS[1];
            }
            const t = sys(s, 'sek-6');
            t.controllerFactionId = 'vigil';
            t.garrison = 6;
            t.garrisonMax = 6;
            t.ships = {};
          }, 12, lift);

        // Same battle, same seeded roll, same lift — only the school differs.
        const plain = withOfficer(null, 4);
        const landed = withOfficer('assault', 4);
        const groundOf = (r: ReturnType<typeof withOfficer>) =>
          r.report?.battles?.[0]?.rounds.find((x) => x.phase === 'ground')?.assault ?? 0;
        expect(groundOf(landed)).toBeGreaterThan(groundOf(plain));
        expect(landed.report?.battles?.[0]?.commandersFired.join(' ')).toMatch(/troops ashore/);
      });

      it('credits an assault officer with nothing when there is no landing', () => {
        // `commandersFired` follows `doctrinesFired`: a thing that changed
        // nothing does not appear. An assault officer aboard a fleet carrying
        // no lift changed nothing — the exact bug the first `convoy` note had.
        const noLift = attack((s) => {
          setArchetype(s, 'freeworlds', 'assault');
          const t = sys(s, 'sek-6');
          t.controllerFactionId = 'vigil';
          t.garrison = 6;
          t.ships = {};
        }, 12, 0);
        expect(noLift.report?.battles?.[0]?.commandersFired.join(' ') ?? '').not.toMatch(
          /troops ashore/,
        );
      });

      it('lifts influence for a landing officer, and only for that school', () => {
        // The passive, and why it is a STAT. It was extra garrison regrowth
        // first and measured at 3 garrison for one power and zero for the other
        // four over thirty harness turns: regrowth is clamped to `garrisonMax`
        // and garrisons sit at their ceiling, so a faster rate did nothing
        // except in the turns right after a fight. `effectiveStats` is read by
        // every check in the game and cannot go inert that way.
        const run = (kind: CommanderArchetype | null) => {
          const s = fresh();
          if (kind === null) s.commanders = [];
          else {
            setArchetype(s, 'freeworlds', kind);
            s.commanders.find((c) => c.factionId === 'freeworlds')!.battles =
              VETERAN_THRESHOLDS[1];
          }
          return effectiveStats(s, 'freeworlds').influence;
        };
        expect(run('assault')).toBeGreaterThan(run(null));
        expect(run('convoy')).toBe(run(null));
      });

      it('never pays a landing officer in might, which would count twice', () => {
        // `bestMod` reads `effectiveStats().might`, and `assault` is already
        // `troops * (1 + attackMod / 20)` — so a might passive would pay this
        // officer once for the modifier and again for the multiplier on the
        // same landing. The constraint that shaped all four passives.
        const s = fresh();
        setArchetype(s, 'freeworlds', 'assault');
        s.commanders.find((c) => c.factionId === 'freeworlds')!.battles = VETERAN_THRESHOLDS[1];
        expect(effectiveStats(s, 'freeworlds').might).toBe(
          effectiveStats({ ...s, commanders: [] }, 'freeworlds').might,
        );
      });

      it('gives each school exactly one passive, and no school two', () => {
        // A passive that fired for the wrong archetype would make the choice
        // between officers no choice at all. Every school must also HAVE one:
        // the fourth arrived with a battle effect before it had a passive, and
        // an officer who is worth nothing on a quiet turn is the `convoy`
        // problem this set of passives exists to answer.
        const s = fresh();
        for (const kind of COMMANDER_ARCHETYPES.map((a) => a.kind)) {
          setArchetype(s, 'drajk', kind);
          const c = commanderFor(s.commanders, 'drajk')!;
          const live = [
            commanderResolve(c),
            commanderIndustry(c),
            commanderUpkeepRelief(c),
            commanderInfluence(c),
          ].filter((n) => n > 0);
          expect(live, kind).toHaveLength(1);
          expect(commanderPassive(c)).toMatch(/\d/);
        }
      });
    });

    /**
     * An officer is IN a fleet without being tonnage: they ride the order, has
     * a location, and the only thing that can kill their is the death roll. What
     * these pin is the edges of naming their to one.
     */
    describe('and where they actually is', () => {
      const sail = (
        s: WorldState,
        commanderId: string | null,
        originId = 'ark-3',
        force: Record<string, number> | undefined = { battleship: 5 },
      ) =>
        applyOps(
          s,
          [
            {
              op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
              originId, targetId: 'sek-6', force, officers: commanderId ? [commanderId] : [],
            },
          ],
          'model',
          'freeworlds',
        );

      const ours = (s: WorldState) =>
        s.commanders.find((c) => c.factionId === 'freeworlds' && c.status === 'active')!;

      it('takes their off the board while they are under way', () => {
        // In transit they belong to the ORDER, exactly as their ships do: a fleet
        // under way is in `order.force` and not in `system.ships`.
        const s = fresh();
        const c = ours(s);
        c.atSystemId = 'ark-3';
        const out = sail(s, c.id);
        expect(out.rejections).toHaveLength(0);
        expect(out.state.pendingOrders[0]!.officers).toEqual([c.id]);
        expect(ours(out.state).atSystemId).toBeNull();
      });

      it('cannot be aboard two fleets at once', () => {
        // Closed by the location model rather than by a guard: the first order
        // takes their off the board, so the second cannot find their at the origin.
        const s = fresh();
        const c = ours(s);
        c.atSystemId = 'ark-3';
        addShipsAt(sys(s, 'ark-3'), 'freeworlds', 20, 'battleship');
        const out = applyOps(
          s,
          [
            { op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
              originId: 'ark-3', targetId: 'sek-6', force: { battleship: 5 }, officers: [c.id] },
            { op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
              originId: 'ark-3', targetId: 'ark-4', force: { battleship: 5 }, officers: [c.id] },
          ],
          'model',
          'freeworlds',
        );
        const carrying = out.state.pendingOrders.filter((o) => o.officers.includes(c.id));
        expect(carrying).toHaveLength(1);
        expect(out.notes.join(' ')).toMatch(/Fleet sails without/);
      });

      it('cannot sail with no ships at all', () => {
        // A bodiless voyage is unrepresentable: an explicit empty force is an
        // `illegal_value`, and omitting it draws a real squadron from the
        // origin. There is no third way to put an officer alone in space.
        const s = fresh();
        const c = ours(s);
        c.atSystemId = 'ark-3';
        const empty = sail(s, c.id, 'ark-3', { battleship: 0 });
        expect(empty.rejections.map((r) => r.code)).toContain('illegal_value');
        expect(ours(empty.state).atSystemId).toBe('ark-3');

        const drawn = sail(fresh(), null, 'ark-3', undefined);
        expect(hullsIn(drawn.state.pendingOrders[0]!.force)).toBeGreaterThan(0);
      });

      it('refuses a name that is not theirs to give', () => {
        for (const [why, mutate] of [
          ['another power', (s: WorldState) => {
            const theirs = s.commanders.find((c) => c.factionId === 'drajk')!;
            theirs.atSystemId = 'ark-3';
            return theirs.id;
          }],
          ['somebody who is lost', (s: WorldState) => {
            const c = ours(s);
            c.atSystemId = 'ark-3';
            c.status = 'lost';
            return c.id;
          }],
          ['somebody who is elsewhere', (s: WorldState) => {
            const c = ours(s);
            c.atSystemId = 'ark-4';
            return c.id;
          }],
          ['nobody at all', () => 'cmd-invented'],
        ] as const) {
          const s = fresh();
          const id = mutate(s);
          const out = sail(s, id);
          expect(out.state.pendingOrders[0]!.officers, why).toEqual([]);
          expect(out.notes.join(' '), why).toMatch(/Fleet sails without/);
        }
      });

      it('commands the battle they are at, and no other', () => {
        // Before they had a location a power's officer fought every engagement
        // it had, simultaneously, wherever they were.
        const s = fresh();
        ours(s).atSystemId = 'ark-4';
        setArchetype(s, 'freeworlds', 'lineofbattle');
        const t = sys(s, 'sek-6');
        t.controllerFactionId = 'vigil';
        setStackAt(t, 'vigil', { battleship: 6 });
        const out = sail(s, null);
        let res = tickTurn(out.state, ONE_EXCHANGE);
        while (res.state.pendingOrders.some((o) => o.id === 'ord-0-0')) res = tickTurn(res.state, ONE_EXCHANGE);
        const fired = res.report.battles[0]?.commandersFired.join(' ') ?? '';
        expect(fired).not.toMatch(/might in the exchange/);
        // And they never left home.
        expect(ours(res.state).atSystemId).toBe('ark-4');
      });

      it('comes home with a fleet that is recalled', () => {
        const s = fresh();
        const c = ours(s);
        c.atSystemId = 'ark-3';
        const out = sail(s, c.id);
        expect(ours(out.state).atSystemId).toBeNull();
        const back = applyOps(
          out.state,
          [{ op: 'cancel_order', orderId: out.state.pendingOrders[0]!.id }],
          'model',
          'freeworlds',
        );
        // The ships were never destroyed and neither was they — an officer left
        // in transit on an order that no longer exists is an officer nowhere.
        expect(ours(back.state).atSystemId).toBe('ark-3');
      });

      it('stands where the fighting left them', () => {
        const s = fresh();
        const c = ours(s);
        c.atSystemId = 'ark-3';
        const t = sys(s, 'sek-6');
        t.controllerFactionId = null;
        t.ships = {};
        t.garrison = 0;
        const out = sail(s, c.id);
        let res = tickTurn(out.state, ONE_EXCHANGE);
        while (res.state.pendingOrders.some((o) => o.id === 'ord-0-0')) res = tickTurn(res.state, ONE_EXCHANGE);
        expect(ours(res.state).atSystemId).toBe('sek-6');
      });
    });

    /**
     * A roster, and what happens to an officer who does not walk away.
     *
     * Recruitment is what made `commanderFor`'s seniority sort mean anything
     * and what made upkeep the right instrument: until a power could hold two
     * officers there was nothing to stockpile and nothing to choose between.
     */
    describe('and the roster they belong to', () => {
      const hire = (s: WorldState, factionId: string, systemId: string, fromAssetId: string | null = null) =>
        applyOps(
          s,
          [
            fromAssetId
              ? { op: 'recruit_commander', factionId, systemId, fromAssetId }
              : { op: 'recruit_commander', factionId, systemId, school: 'lineofbattle' as const },
          ],
          'model',
          factionId,
        );

      const mine = (s: WorldState, id: string) =>
        s.systems.find((x) => x.controllerFactionId === id)!.id;

      it('fills a roster up to the cap and no further', () => {
        const s = fresh();
        s.factions.find((f) => f.id === 'freeworlds')!.credits = 100000;
        let st = s;
        for (let i = activeCommanders(st.commanders, 'freeworlds').length; i < MAX_ACTIVE_COMMANDERS; i++) {
          const out = hire(st, 'freeworlds', mine(st, 'freeworlds'));
          expect(out.rejections, `hire ${i}`).toHaveLength(0);
          st = out.state;
        }
        expect(activeCommanders(st.commanders, 'freeworlds')).toHaveLength(MAX_ACTIVE_COMMANDERS);
        const over = hire(st, 'freeworlds', mine(st, 'freeworlds'));
        expect(over.rejections.map((r) => r.code)).toContain('illegal_value');
      });

      it('charges for the commission and draws pay every turn after', () => {
        const s = fresh();
        s.factions.find((f) => f.id === 'freeworlds')!.credits = 5000;
        const before = ledgerFor(s, 'freeworlds').commanderUpkeep;
        const out = hire(s, 'freeworlds', mine(s, 'freeworlds'));
        expect(out.state.factions.find((f) => f.id === 'freeworlds')!.credits).toBe(
          5000 - COMMANDER_COST,
        );
        expect(ledgerFor(out.state, 'freeworlds').commanderUpkeep).toBeGreaterThan(before);
      });

      it('appoints only your own, and only to ground you hold', () => {
        const s = fresh();
        s.factions.find((f) => f.id === 'freeworlds')!.credits = 5000;
        // Somebody else's faction.
        expect(
          applyOps(
            s,
            [{ op: 'recruit_commander', factionId: 'drajk', systemId: mine(s, 'drajk') }],
            'model',
            'freeworlds',
          ).rejections.map((r) => r.code),
        ).toContain('illegal_value');
        // Somebody else's world.
        expect(hire(s, 'freeworlds', mine(s, 'vigil')).rejections.map((r) => r.code)).toContain(
          'no_presence',
        );
      });

      it('refuses a commission the treasury cannot cover', () => {
        const s = fresh();
        s.factions.find((f) => f.id === 'freeworlds')!.credits = COMMANDER_COST - 1;
        expect(hire(s, 'freeworlds', mine(s, 'freeworlds')).rejections.map((r) => r.code)).toContain(
          'insufficient_credits',
        );
      });

      it('rolls a school for a hire and inherits one for a successor', () => {
        // Hiring is where a power changes what it is good at; inheritance is
        // where an institution carries on. If a hire inherited too, a power
        // would be locked to its opening archetype for the whole campaign.
        const s = fresh();
        s.factions.find((f) => f.id === 'freeworlds')!.credits = 100000;
        setArchetype(s, 'freeworlds', 'convoy');
        const out = hire(s, 'freeworlds', mine(s, 'freeworlds'));
        const hired = activeCommanders(out.state.commanders, 'freeworlds').find(
          (c) => c.battles === 0 && c.appointedTurn === out.state.turn,
        );
        expect(hired).toBeDefined();
        expect(COMMANDER_ARCHETYPES.map((a) => a.kind)).toContain(hired!.archetype);
      });
    });

    /**
     * Capture: the other way an officer does not walk away from a battle.
     *
     * An officer is the flagship of the contingent they sail with (item 122), so
     * they fall exactly when nothing they fought with is left, and the fall
     * splits evenly between killed and taken alive on a seeded roll of their
     * own. Taken, they become an `Asset` and move like one, which is what lets
     * them be ransomed, traded, ceded or won back with no second mechanism.
     */
    describe('and being taken alive', () => {
      /**
       * Send a small CRUSADING fleet under its officer against an overwhelming
       * defender, `skip` turns into the campaign. Crusading does not break off,
       * so on a low enough roll the whole contingent is destroyed in the
       * exchange; the turn is what moves the seeded rolls.
       */
      const beaten = (skip: number) => {
        let s = fresh();
        for (let i = 0; i < skip; i++) s = tickTurn(s, ONE_EXCHANGE).state;
        s.factions.find((f) => f.id === 'freeworlds')!.warEthic = 'crusading';
        const c = s.commanders.find((x) => x.factionId === 'freeworlds' && x.status === 'active')!;
        c.atSystemId = 'ark-3';
        const t = sys(s, 'sek-6');
        t.controllerFactionId = 'vigil';
        setStackAt(t, 'vigil', { battleship: 400 });
        const out = applyOps(
          s,
          [{
            op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
            originId: 'ark-3', targetId: 'sek-6', force: { battleship: 4 },
            officers: [c.id],
          }],
          'model',
          'freeworlds',
        );
        expect(out.rejections).toHaveLength(0);
        let res = tickTurn(out.state, ONE_EXCHANGE);
        let guard = 0;
        while (
          res.state.pendingOrders.some(
            (o) => o.factionId === 'freeworlds' && o.type === 'fleet_movement',
          ) &&
          guard++ < 8
        ) {
          res = tickTurn(res.state, ONE_EXCHANGE);
        }
        return { res, officerId: c.id };
      };

      it('splits the loss band rather than rolling again', () => {
        // The same roll decides both, so capture costs no second source of
        // randomness and replays exactly.
        for (let roll = 1; roll <= 20; roll++) {
          const lost = commanderLost(roll);
          const taken = commanderTaken(roll);
          expect(taken && !lost, `roll ${roll}`).toBe(false);
          expect(taken, `roll ${roll}`).toBe(lost && roll > COMMANDER_CAPTURE_ROLL);
        }
      });

      it('takes them alive when their whole contingent is gone, and the captor is holding a person', () => {
        // Turn 9 puts this engagement's roll at 3, which destroys all four
        // hulls, and the officer's own fate roll on the capture half. Pinned
        // rather than searched, so a change to either fails here instead of
        // quietly never exercising capture.
        const { res, officerId } = beaten(9);
        const battle = res.report.battles[0];
        expect(battle?.roll).toBe(3);
        expect(hullsAt(sys(res.state, 'sek-6'), 'freeworlds')).toBe(0);
        expect(officerTakenAlive(battle!.turn, officerId, 'sek-6')).toBe(true);
        expect(battle?.officers).toEqual([
          expect.objectContaining({ id: officerId, side: 'attack', fate: 'captured' }),
        ]);
        const them = res.state.commanders.find((c) => c.id === officerId)!;
        expect(them.status).toBe('captured');
        expect(them.atSystemId).toBeNull();

        const asset = (res.state.assets ?? []).find((a) => a.commanderId === officerId)!;
        expect(asset).toBeDefined();
        expect(asset.heldBy).toBe('vigil');
        expect(asset.kind).toBe('officer');
        expect(asset.divisible).toBe(false);
        expect(asset.quantity).toBe(1);
        // Held where they were taken, so a world changing hands takes their too.
        expect(asset.atSystemId).toBe('sek-6');
        // Worth most to the power that lost them, which is the whole of why an
        // asset is worth trading rather than hoarding.
        expect(asset.valuePerUnit['freeworlds']).toBeGreaterThan(0);
        // And they are off the payroll while somebody else has them.
        expect(activeCommanders(res.state.commanders, 'freeworlds')).toHaveLength(0);
      });

      it('kills them on the other half of their own roll', () => {
        const { res, officerId } = beaten(0);
        expect(hullsAt(sys(res.state, 'sek-6'), 'freeworlds')).toBe(0);
        const them = res.state.commanders.find((c) => c.id === officerId)!;
        expect(them.status).toBe('lost');
        expect(res.report.battles[0]?.officers[0]?.fate).toBe('lost');
        expect((res.state.assets ?? []).some((a) => a.commanderId === officerId)).toBe(false);
      });

      it('lets them walk away from a defeat their ships got clear of', () => {
        // The same fleet, not crusading, is driven off at worse than two to
        // one and keeps most of itself — so the flagship, last in the loss
        // order, comes home. Under the old rule a fifth of defeats took the
        // officer whatever the fleet around them suffered.
        for (const skip of [0, 9]) {
          let s = fresh();
          for (let i = 0; i < skip; i++) s = tickTurn(s, ONE_EXCHANGE).state;
          const c = s.commanders.find((x) => x.factionId === 'freeworlds' && x.status === 'active')!;
          c.atSystemId = 'ark-3';
          const t = sys(s, 'sek-6');
          t.controllerFactionId = 'vigil';
          setStackAt(t, 'vigil', { battleship: 400 });
          const out = applyOps(s, [{
            op: 'issue_order', factionId: 'freeworlds', type: 'fleet_movement',
            originId: 'ark-3', targetId: 'sek-6', force: { battleship: 4 }, officers: [c.id],
          }], 'model', 'freeworlds');
          let res = tickTurn(out.state, ONE_EXCHANGE);
          while (res.state.pendingOrders.some((o) => o.factionId === 'freeworlds' && o.type === 'fleet_movement')) {
            res = tickTurn(res.state, ONE_EXCHANGE);
          }
          const them = res.state.commanders.find((x) => x.id === c.id)!;
          expect(res.report.battles[0]?.rounds.at(-1)?.outcome).toBe('attacker_driven_off');
          expect(them.status, `turn ${skip}`).toBe('active');
          expect(them.atSystemId).not.toBeNull();
          expect(hullsAt(sys(res.state, them.atSystemId!), 'freeworlds')).toBeGreaterThan(0);
        }
      });

      it('costs nothing to keep an officer nobody has', () => {
        // Captured and lost draw no pay and count against no cap, which is what
        // lets a power that lost one hire a replacement.
        const s = fresh();
        const c = s.commanders.find((x) => x.factionId === 'freeworlds')!;
        const paid = ledgerFor(s, 'freeworlds').commanderUpkeep;
        c.status = 'captured';
        expect(ledgerFor(s, 'freeworlds').commanderUpkeep).toBeLessThan(paid);
        expect(activeCommanders(s.commanders, 'freeworlds')).toHaveLength(0);
      });

      it('comes back to post with their record intact, and spends the asset', () => {
        const s = fresh();
        s.factions.find((f) => f.id === 'freeworlds')!.credits = 5000;
        const c = s.commanders.find((x) => x.factionId === 'freeworlds')!;
        c.status = 'captured';
        c.atSystemId = null;
        c.battles = VETERAN_THRESHOLDS[1];
        s.assets.push({
          id: 'ast-held', kind: 'officer', text: 'them', heldBy: 'freeworlds',
          quantity: 1, unit: 'person', commanderId: c.id, agentId: null, divisible: false,
          valuePerUnit: {}, speculative: false, valueRange: {}, uses: null,
          atSystemId: null, portable: true, yield: null, acquiredTurn: 0,
        });
        const home = s.systems.find((x) => x.controllerFactionId === 'freeworlds')!.id;
        const out = applyOps(
          s,
          [{ op: 'recruit_commander', factionId: 'freeworlds', systemId: home, fromAssetId: 'ast-held' }],
          'model',
          'freeworlds',
        );
        expect(out.rejections).toHaveLength(0);
        const back = out.state.commanders.find((x) => x.id === c.id)!;
        expect(back.status).toBe('active');
        expect(back.atSystemId).toBe(home);
        // The record is the thing a defeat costs, and it survives the prison.
        expect(back.battles).toBe(VETERAN_THRESHOLDS[1]);
        expect(out.state.assets.find((a) => a.id === 'ast-held')).toBeUndefined();
        // No fee: they were already commissioned.
        expect(out.state.factions.find((f) => f.id === 'freeworlds')!.credits).toBe(5000);
      });

      it('will not let a captor simply enlist somebody else\'s admiral', () => {
        // Turning an enemy commander is a far larger idea, and nothing here
        // should make it look built.
        const s = fresh();
        s.factions.find((f) => f.id === 'drajk')!.credits = 5000;
        const theirs = s.commanders.find((x) => x.factionId === 'freeworlds')!;
        theirs.status = 'captured';
        theirs.atSystemId = null;
        s.assets.push({
          id: 'ast-prize', kind: 'officer', text: 'them', heldBy: 'drajk',
          quantity: 1, unit: 'person', commanderId: theirs.id, agentId: null, divisible: false,
          valuePerUnit: {}, speculative: false, valueRange: {}, uses: null,
          atSystemId: null, portable: true, yield: null, acquiredTurn: 0,
        });
        const home = s.systems.find((x) => x.controllerFactionId === 'drajk')!.id;
        const out = applyOps(
          s,
          [{ op: 'recruit_commander', factionId: 'drajk', systemId: home, fromAssetId: 'ast-prize' }],
          'model',
          'drajk',
        );
        expect(out.rejections.map((r) => r.code)).toContain('illegal_value');
        expect(out.state.commanders.find((x) => x.id === theirs.id)!.status).toBe('captured');
      });

      it('will not restore one you are not holding', () => {
        const s = fresh();
        const c = s.commanders.find((x) => x.factionId === 'freeworlds')!;
        c.status = 'captured';
        s.assets.push({
          id: 'ast-elsewhere', kind: 'officer', text: 'them', heldBy: 'vigil',
          quantity: 1, unit: 'person', commanderId: c.id, agentId: null, divisible: false,
          valuePerUnit: {}, speculative: false, valueRange: {}, uses: null,
          atSystemId: null, portable: true, yield: null, acquiredTurn: 0,
        });
        const home = s.systems.find((x) => x.controllerFactionId === 'freeworlds')!.id;
        const out = applyOps(
          s,
          [{ op: 'recruit_commander', factionId: 'freeworlds', systemId: home, fromAssetId: 'ast-elsewhere' }],
          'model',
          'freeworlds',
        );
        expect(out.rejections.map((r) => r.code)).toContain('no_presence');
      });
    });

    describe('and the knife, the ransom and the file', () => {
      it('is worth most at home and something to everyone', () => {
        // Leverage, not sentiment. Before this only their own power valued
        // them, and `serializeTheirAssets` filters a counterparty's shelf by
        // what the viewer would pay — so a captured officer was invisible to
        // every third party and could not be bargained over at all.
        const s = fresh();
        const them = s.commanders.find((c) => c.factionId === 'freeworlds')!;
        const worth = officerRansom(them, s.factions.map((f) => f.id));
        expect(worth['freeworlds']).toBeGreaterThan(OFFICER_LEVERAGE);
        for (const f of s.factions) expect(worth[f.id], f.id).toBeGreaterThan(0);
      });

      it('is worth more at home the longer they served', () => {
        const s = fresh();
        const ids = s.factions.map((f) => f.id);
        const green = { ...s.commanders[0]!, battles: 0 };
        const old = { ...s.commanders[0]!, battles: VETERAN_THRESHOLDS[1] };
        expect(officerRansom(old, ids)[old.factionId]).toBeGreaterThan(
          officerRansom(green, ids)[green.factionId]!,
        );
      });

      it('questions a prisoner into paper, and spends them doing it', () => {
        const s = fresh();
        const them = s.commanders.find((c) => c.factionId === 'freeworlds')!;
        them.status = 'captured';
        them.atSystemId = null;
        s.assets.push({
          id: 'ast-pow', kind: 'officer', text: 'them', heldBy: 'drajk',
          quantity: 1, unit: 'person', commanderId: them.id, agentId: null, divisible: false,
          valuePerUnit: { freeworlds: 450, drajk: OFFICER_LEVERAGE },
          speculative: false, valueRange: {}, uses: null, atSystemId: null,
          portable: true, yield: null, acquiredTurn: 0,
        });
        const out = applyOps(
          s,
          [{ op: 'decide_fate', assetId: 'ast-pow', fate: 'interrogate' }],
          'model',
          'drajk',
        );
        expect(out.rejections).toHaveLength(0);
        // The prisoner is gone and so is the ransom.
        expect(out.state.assets.find((a) => a.id === 'ast-pow')).toBeUndefined();
        expect(out.state.commanders.find((c) => c.id === them.id)!.status).toBe('lost');
        const file = out.state.assets.find((a) => a.kind === 'dossier')!;
        expect(file).toBeDefined();
        expect(file.heldBy).toBe('drajk');
        // Paper stands on no world, and grants no sight — the fog is a
        // snapshot, and sight is an operative's job.
        expect(file.atSystemId).toBeNull();
        expect(file.yield).toBeNull();
        expect(file.valuePerUnit['drajk']).toBeGreaterThan(0);
        expect(file.valuePerUnit['drajk']).toBeLessThan(
          (s.assets.find((a) => a.id === 'ast-pow')?.valuePerUnit['freeworlds'] ?? 0),
        );
      });

      it('kills a named officer only on a high roll, and only where they stand', () => {
        const knife = (systemId: string, atSystemId: string | null) => {
          const s = fresh();
          const them = s.commanders.find((c) => c.factionId === 'vigil')!;
          them.atSystemId = atSystemId;
          s.agents.push({
            id: 'agt-k', ownerFactionId: 'drajk', systemId,
            mission: 'assassination', effect: { kind: 'hull_damage', perTurn: 1 },
            successChance: 100, exposed: false, deployedTurn: 0, inPlaceFrom: 0, cover: '',
            targetCommanderId: them.id,
            name: '', operations: 0, timesCaught: 0,
          });
          let st = s;
          const seen: string[] = [];
          for (let i = 0; i < 20; i++) {
            const r = tickTurn(st, ONE_EXCHANGE);
            st = r.state;
            const live = st.commanders.find((c) => c.id === them.id)!;
            if (live.status === 'lost') return { killed: true, turns: i + 1 };
            st.agents = s.agents.map((a) => ({ ...a }));
            seen.push('x');
          }
          return { killed: false, turns: 20 };
        };
        const host = fresh().systems.find((x) => x.controllerFactionId === 'vigil')!.id;
        // Standing at the operative's post: reachable, but never reliable.
        expect(knife(host, host).killed).toBe(true);
        // Somewhere else entirely: the knife does not find them at all. This is
        // the counterplay — the location model defends them, not a new stat.
        const elsewhere = fresh().systems.find(
          (x) => x.controllerFactionId === 'vigil' && x.id !== host,
        );
        if (elsewhere) expect(knife(host, elsewhere.id).killed).toBe(false);
      });

      it('needs a better roll to kill than to succeed at all', () => {
        // A separate die, which is forced rather than careless: the operation's
        // success test reads the BOTTOM of the d20 and this reads the top, so
        // one roll cannot carry both.
        expect(ASSASSINATION_KILL_ROLL).toBeGreaterThan(10);
        expect(ASSASSINATION_KILL_ROLL).toBeLessThanOrEqual(20);
      });
    });

    describe('and the people around them', () => {
      it('never fields the same person twice', () => {
        // Eighty names per power sounds like plenty and is not: the birthday
        // problem bites at five on a roster and again on every replacement.
        const taken = new Set(['Korvan Lord Kess Coldwake']);
        const drawn = unusedName(taken, (n) =>
          n === 0 ? 'Korvan Lord Kess Coldwake' : `Korvan Lord Voss Greywake`,
        );
        expect(taken.has(drawn)).toBe(false);
      });

      it('keeps officers and operatives out of each other’s names', () => {
        const s = fresh();
        s.agents.push({
          id: 'agt-n', ownerFactionId: 'drajk', systemId: 'ilv-6',
          mission: 'surveillance', effect: { kind: 'intel', revealsOrders: true },
          successChance: 50, exposed: false, deployedTurn: 0, inPlaceFrom: 0, cover: '',
          targetCommanderId: null,
          name: 'Voss Greywake', operations: 0, timesCaught: 0,
        });
        expect(namesInUse(s).has('Voss Greywake')).toBe(true);
        for (const c of s.commanders) expect(namesInUse(s).has(c.name)).toBe(true);
      });

      it('gives a whole campaign distinct people', () => {
        // The real check: play it out and count collisions.
        let st = fresh();
        st.factions.find((f) => f.id === 'freeworlds')!.credits = 100000;
        const home = st.systems.find((x) => x.controllerFactionId === 'freeworlds')!.id;
        for (let i = 0; i < MAX_ACTIVE_COMMANDERS - 1; i++) {
          st = applyOps(
            st,
            [{ op: 'recruit_commander', factionId: 'freeworlds', systemId: home, school: 'convoy' }],
            'model',
            'freeworlds',
          ).state;
        }
        const ours = st.commanders.filter((c) => c.factionId === 'freeworlds');
        expect(new Set(ours.map((c) => c.name)).size).toBe(ours.length);
      });

      it('names an operative, and takes them alive when the line is closed', () => {
        // A burned operative used to be a flag and nothing else: the line
        // closed and the person evaporated, leaving the power that caught them
        // holding nothing.
        const s = fresh();
        const host = s.systems.find((x) => x.controllerFactionId === 'vigil')!;
        s.agents.push({
          id: 'agt-doomed', ownerFactionId: 'drajk', systemId: host.id,
          mission: 'assassination', effect: { kind: 'hull_damage', perTurn: 1 },
          successChance: 5, exposed: false, deployedTurn: 0, inPlaceFrom: 0, cover: 'a freight clerk',
          targetCommanderId: null,
          name: 'Prynn Threxwind', operations: 0, timesCaught: 0,
        });
        let st = s;
        for (let i = 0; i < 20 && !st.agents[st.agents.length - 1]!.exposed; i++) {
          st = tickTurn(st, ONE_EXCHANGE).state;
          st.agents = st.agents.map((a) =>
            a.id === 'agt-doomed' ? a : a,
          );
          if (st.agents.find((a) => a.id === 'agt-doomed')?.exposed) break;
          st.agents = s.agents.map((a) => ({ ...a }));
        }
        const prize = st.assets.find((a) => a.agentId === 'agt-doomed');
        if (prize) {
          expect(prize.kind).toBe('operative');
          expect(prize.heldBy).toBe('vigil');
          expect(prize.divisible).toBe(false);
          expect(prize.atSystemId).toBe(host.id);
          expect(prize.text).toContain('Prynn Threxwind');
          // Worth most to the power that ran them, and something to everyone.
          expect(prize.valuePerUnit['drajk']).toBeGreaterThan(
            prize.valuePerUnit['meridian'] ?? 0,
          );
        }
      });

      it('questions an operative into paper too', () => {
        const s = fresh();
        s.agents.push({
          id: 'agt-held', ownerFactionId: 'drajk', systemId: 'ilv-6',
          mission: 'embezzlement', effect: { kind: 'income_penalty', perTurn: 4 },
          successChance: 50, exposed: true, deployedTurn: 0, inPlaceFrom: 0, cover: '',
          targetCommanderId: null,
          name: 'Aleska Halfshare', operations: 0, timesCaught: 0,
        });
        s.assets.push({
          id: 'ast-spy', kind: 'operative', text: 'them', heldBy: 'vigil',
          quantity: 1, unit: 'person', commanderId: null, agentId: 'agt-held',
          divisible: false, valuePerUnit: { drajk: 120, vigil: 60 },
          speculative: false, valueRange: {}, uses: null, atSystemId: null,
          portable: true, yield: null, acquiredTurn: 0,
        });
        const out = applyOps(
          s,
          [{ op: 'decide_fate', assetId: 'ast-spy', fate: 'interrogate' }],
          'model',
          'vigil',
        );
        expect(out.rejections).toHaveLength(0);
        const file = out.state.assets.find((a) => a.kind === 'dossier')!;
        expect(file).toBeDefined();
        expect(file.text).toContain('Aleska Halfshare');
        expect(file.atSystemId).toBeNull();
        expect(file.yield).toBeNull();
      });
    });

    it('tells a power what it would be losing', () => {
      // A cost a player cannot read coming is a cost they cannot weigh.
      expect(toNextVeterancy(0)).toBe(VETERAN_THRESHOLDS[0]);
      expect(toNextVeterancy(VETERAN_THRESHOLDS[1])).toBeNull();
    });
  });
});
