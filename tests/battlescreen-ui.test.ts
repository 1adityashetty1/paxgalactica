import { describe, expect, it } from 'vitest';
import { defaultPosition } from '../src/domain/battle-rounds.js';
import { BattleReportSchema, type BattleReport, type EngagementView, EngagementViewSchema } from '../src/domain/battle.js';
import {
  approachChoices,
  answerChoices,
  bandsOf,
  endingOf,
  formationRows,
  moveClass,
  nextBand,
  oddsFor,
  positionsOf,
  termsInOrder,
  unseenEndings,
} from '../src/ui/battlescreen.js';

/** The battle screen as data (`src/ui/battlescreen.ts`). */

const report = (over: Partial<BattleReport>): BattleReport =>
  BattleReportSchema.parse({
    id: 'x:1', systemId: 'x', systemName: 'Vantic', turn: 1, roll: 10, attackMod: 0, defendMod: 0,
    holderBefore: 'vigil', holderAfter: 'vigil', garrisonBefore: 4, garrisonAfter: 4, ...over,
  });

const view = (over: Partial<EngagementView>): EngagementView =>
  EngagementViewSchema.parse({
    battleId: 'x:1', siteId: 'x', siteName: 'Vantic', turn: 1, side: 'attack', need: { what: 'opening', round: 0 },
    holder: 'vigil', garrison: 4, garrisonMax: 6,
    attackers: [{ factionId: 'drajk', factionName: 'Drajk', stack: { battleship: 6 } }],
    defenders: [{ factionId: 'vigil', factionName: 'Vigil', stack: { battleship: 3 } }],
    attackMod: 0, defendMod: 0, approach: null, answer: null, committed: { attack: false, defend: false },
    rounds: [], maxRounds: 3, mayWithdraw: true, ...over,
  });

describe('the battle screen', () => {
  it('gives the attacker a wing and the defender none, and cycles a class round them', () => {
    expect(bandsOf('attack')).toEqual(['van', 'line', 'wing', 'reserve']);
    expect(bandsOf('defend')).toEqual(['van', 'line', 'reserve']);
    expect(nextBand('reserve', 'attack')).toBe('van');
    expect(nextBand('line', 'defend')).toBe('reserve');
  });

  it('drops a class from the deployment once it is back where it usually stands', () => {
    const moved = moveClass({}, 'battleship', 'reserve', defaultPosition);
    expect(moved).toEqual({ battleship: 'reserve' });
    expect(moveClass(moved, 'battleship', defaultPosition('battleship'), defaultPosition)).toEqual({});
  });

  it('draws a contingent as its deployment puts it, the wing only on a flank', () => {
    const c = { factionId: 'drajk', factionName: 'Drajk', stack: { battleship: 4, escort: 2 } };
    expect(positionsOf(c, { battleship: 'wing' }, true).wing).toEqual({ battleship: 4 });
    expect(positionsOf(c, { battleship: 'wing' }, false).line).toEqual({ battleship: 4 });
    expect(positionsOf(c, undefined, false).van).toEqual({ escort: 2 });
  });

  it('reads the odds from the player side', () => {
    expect(oddsFor(view({}))).toBeCloseTo(2 / 3);
    expect(oddsFor(view({ side: 'defend' }))).toBeCloseTo(1 / 3);
  });

  it('names what beats each approach', () => {
    expect(approachChoices().find((c) => c.id === 'direct')!.does).toMatch(/hold the line/i);
    expect(answerChoices()).toHaveLength(3);
  });

  it('lists fight first, then the open terms', () => {
    const order = termsInOrder([
      { term: 'pay', open: false }, { term: 'we_withdraw', open: true }, { term: 'fight', open: true },
    ]);
    expect(order.map((t) => t.term)).toEqual(['fight', 'we_withdraw', 'pay']);
  });

  it('reads every ending from the commanded side', () => {
    const taken = report({ commanded: 'attack', end: { contest: 'defender_destroyed', ground: 'taken', terms: null } });
    expect(endingOf(taken).tone).toBe('win');
    expect(endingOf({ ...taken, commanded: 'defend' }).tone).toBe('loss');
    const thrown = report({ commanded: 'defend', end: { contest: 'defender_withdrew', ground: 'thrown_back', terms: null } });
    expect(endingOf(thrown).tone).toBe('win');
    const paid = report({ commanded: 'attack', end: { contest: 'terms', ground: null, terms: 'pay' } });
    expect(endingOf(paid).headline).toBe('You paid their fleet to leave the orbit');
    const bought = report({ commanded: 'attack', end: { contest: 'terms', ground: 'no_lift', terms: 'pay' } });
    expect(endingOf(bought).lines[0]).toMatch(/holds the orbit, but carried nobody to land: .* is still theirs/);
    const stale = report({ commanded: 'attack', end: { contest: 'stalemate', ground: null, terms: null } });
    expect(endingOf(stale)).toMatchObject({ tone: 'even', headline: 'Neither side broke' });
  });

  it('shows an ending once, and only the player battles', () => {
    const a = report({ id: 'a:1', commanded: 'attack' });
    const b = report({ id: 'b:1' });
    expect(unseenEndings([a, b], new Set()).map((r) => r.id)).toEqual(['a:1']);
    expect(unseenEndings([a], new Set(['a:1']))).toEqual([]);
  });
});

describe('the formation section', () => {
  const v = view({
    attackers: [
      { factionId: 'drajk', factionName: 'Drajk', stack: { battleship: 6, escort: 4, lifter: 2 } },
      { factionId: 'ojjul', factionName: 'Ojjul', stack: { battleship: 9 } },
    ],
  });

  it('lists the player\'s own classes where they usually stand, and not an ally\'s', () => {
    const rows = formationRows(v, 'drajk', {}, defaultPosition);
    expect(rows.map((r) => [r.unit, r.count, r.at, r.usual])).toEqual([
      ['escort', 4, 'van', 'van'],
      ['lifter', 2, 'reserve', 'reserve'],
      ['battleship', 6, 'line', 'line'],
    ].sort((a, b) => rows.findIndex((r) => r.unit === a[0]) - rows.findIndex((r) => r.unit === b[0])));
  });

  it('shows a class where the deployment moved it', () => {
    const rows = formationRows(v, 'drajk', { battleship: 'wing' }, defaultPosition);
    expect(rows.find((r) => r.unit === 'battleship')).toMatchObject({ at: 'wing', usual: 'line' });
  });

  it('never puts a defender on a wing it does not have', () => {
    const d = view({ side: 'defend', defenders: [{ factionId: 'vigil', factionName: 'Vigil', stack: { battleship: 3 } }] });
    expect(formationRows(d, 'vigil', { battleship: 'wing' }, defaultPosition)[0]).toMatchObject({ at: 'line' });
  });
});
