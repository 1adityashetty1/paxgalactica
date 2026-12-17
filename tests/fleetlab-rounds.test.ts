import { describe, expect, it } from 'vitest';
import { trial } from '../src/fleetlab.js';
import { cell, fleet, HEAVY, LAB_LIFT, mean, openingMatrix } from '../src/fleetlab-rounds.js';

const attacker = { battleship: 10, escort: 6, torpedo_boat: 6, lifter: LAB_LIFT };
const defender = { battleship: 8, escort: 6, torpedo_boat: 6 };

describe('measuring both sides of a battle in rounds', () => {
  it('fights with the openings and deployments it is given, on both sides', () => {
    const r = trial(attacker, defender, 2, 3, 'profiteer', 'stand', false, {
      measure: {
        attack: { opening: 'standoff', deployment: { escort: 'reserve' } },
        defend: { opening: 'close_range', deployment: { torpedo_boat: 'reserve' } },
      },
      refuge: true,
    });
    expect(r.tactics?.approach).toBe('standoff');
    expect(r.tactics?.answer).toBe('close_range');
    expect(r.tactics?.deployment.attack).toEqual({ escort: 'reserve' });
    expect(r.tactics?.deployment.defend).toEqual({ torpedo_boat: 'reserve' });
  });

  it('leaves what a test does not set to doctrine', () => {
    const r = trial(attacker, defender, 2, 3, 'profiteer', 'stand', false, { measure: {}, refuge: true });
    expect(r.tactics).not.toBeNull();
    expect(r.contest).not.toBeNull();
  });

  it('gives the holder a world to fall back to, so a withdrawal is not a loss of everything', () => {
    const big = { battleship: 30, lifter: LAB_LIFT };
    const without = trial(big, { battleship: 6 }, 2, 1, 'profiteer', 'stand', true);
    const withRefuge = trial(big, { battleship: 6 }, 2, 1, 'profiteer', 'stand', true, { refuge: true });
    expect(withRefuge.contest).toBe('defender_withdrew');
    expect(withRefuge.defenderWeightLeft).toBeGreaterThan(without.defenderWeightLeft);
  });
});

describe('the lab', () => {
  it('reports a cell as shares between 0 and 1', () => {
    const c = cell(attacker, defender, {}, { turns: 4 });
    expect(c.battles).toBe(4);
    for (const v of [c.took, c.orbit, c.stalemate, c.atkLost, c.defLost]) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(mean([c, c]).took).toBeCloseTo(c.took);
  });

  it('spends the budget it is given across the classes', () => {
    const f = fleet(1800, HEAVY.balanced!, LAB_LIFT);
    expect(f.lifter).toBe(LAB_LIFT);
    expect((f.battleship ?? 0) * 60 + (f.escort ?? 0) * 30 + (f.torpedo_boat ?? 0) * 30).toBeLessThanOrEqual(1800);
  });

  it('fights every approach against every answer', () => {
    const o = openingMatrix(fleet(1800, HEAVY.balanced!, LAB_LIFT), fleet(1500, HEAVY.line!), 'balanced vs line', 2);
    for (const ap of ['direct', 'flank', 'standoff'] as const) {
      for (const an of ['hold_line', 'guard_flanks', 'close_range'] as const) expect(o.cells[ap][an].battles).toBe(2);
    }
  });
});
