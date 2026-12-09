import { describe, expect, it } from 'vitest';
import { holdToRuling, type RulingBounds } from '../src/domain/refusals.js';
import { DeclaredRulingSchema, rulingToAppraisal } from '../src/domain/ops.js';

/** Bug hunt 2026-12-08 (Drajk): a failed move home was never issued. */

const bounds = (moves: RulingBounds['moves']): RulingBounds => ({
  covert: [], groundwork: [], stat: 'might', outcome: 'failure', establishes: undefined, yields: [], sentOnly: false, moves,
});
const home = { factionId: 'drajk', from: 'tor-5', to: 'tor-6', name: '1st Pack', label: '1st Pack to Threx' };

describe('a ruled voyage goes out whatever the roll', () => {
  it('reads where the act sails off the ruling', () => {
    const ruling = DeclaredRulingSchema.parse({
      kind: 'act',
      parts: [{ kind: 'overt', what: 'take the Packs home', stat: 'might', difficulty: 11, moves: [{ from: 'tor-5', to: 'tor-6', name: '1st Pack' }] }],
    });
    expect(rulingToAppraisal(ruling).moves).toEqual([{ from: 'tor-5', to: 'tor-6', name: '1st Pack' }]);
  });

  it('writes the move a failed resolution left out', () => {
    const out = holdToRuling([{ op: 'log_narrative', text: 'The Packs never form up.' }], bounds([home]));
    expect(out.ops).toContainEqual({ op: 'move', factionId: 'drajk', originId: 'tor-5', targetId: 'tor-6', fleet: '1st Pack', label: '1st Pack to Threx' });
    expect(out.notes.join(' ')).toMatch(/still goes out/);
  });

  it('leaves a move, raid or blockade resolution wrote alone', () => {
    const move = { op: 'move', factionId: 'drajk', originId: 'tor-5', targetId: 'tor-6', force: { battleship: 4 } };
    expect(holdToRuling([move], bounds([home])).ops).toEqual([move]);
    const raid = { op: 'raid', factionId: 'drajk', systemId: 'tor-6' };
    expect(holdToRuling([raid], bounds([home])).ops.filter((o) => (o as { op: string }).op === 'move')).toEqual([]);
  });
});

/** Bug hunt 2026-12-08 (Arkane): three lifters refused as "no fixture called a lifter". */
describe('a ship build the arbiter filed as a fixture', () => {
  it('is not a fixture at all, and is not refused as one', async () => {
    const { fixturesOnly } = await import('../src/domain/refusals.js');
    expect(fixturesOnly([{ kind: 'lifter', systemId: 'ark-3' }])).toEqual([]);
    expect(fixturesOnly([{ kind: 'factory', systemId: 'tor-1' }, { kind: 'battleship', systemId: 'tor-1' }])).toEqual([{ kind: 'factory', systemId: 'tor-1' }]);
  });

  it('is a ship build, which is trivial', async () => {
    const { shipsFiledAsFixtures } = await import('../src/domain/refusals.js');
    expect(shipsFiledAsFixtures([{ kind: 'lifter', systemId: 'ark-3' }])).toBe(true);
    expect(shipsFiledAsFixtures([{ kind: 'torpedo_boat', systemId: 'ark-3' }])).toBe(true);
    expect(shipsFiledAsFixtures([{ kind: 'factory', systemId: 'ark-3' }])).toBe(false);
    expect(shipsFiledAsFixtures([])).toBe(false);
  });
});
