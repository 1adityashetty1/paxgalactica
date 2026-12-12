import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Facts a story is told before it is written, and names checked after. */

let queue: Record<string, unknown[]> = {};
const seen: Record<string, string[]> = {};
vi.mock('../src/model/client.js', () => ({
  callStructured: async (call: { kind: string; user: string }) => {
    (seen[call.kind] ??= []).push(call.user);
    const next = queue[call.kind]?.shift();
    if (next === undefined) throw new Error(`No scripted response for a "${call.kind}" call.`);
    return { value: next, attempts: 1, costUsd: 0 };
  },
  stats: { calls: 0, costUsd: 0, retries: 0 },
}));

const { createSeedState } = await import('../src/seed/scenario.js');
const { moveFacts, reactionFacts, namesOutsideAct } = await import('../src/domain/act-facts.js');
const { resolveAction } = await import('../src/model/calls.js');
const { ModelTurnOutputSchema, ReactionSchema, ExtractionOutputSchema, ResolutionOutputSchema } = await import('../src/domain/ops.js');

beforeEach(() => {
  queue = {};
  for (const k of Object.keys(seen)) delete seen[k];
});

describe('the facts of a move', () => {
  it('give the route, when it arrives, and who stands there', () => {
    const s = createSeedState('freeworlds');
    const facts = moveFacts(s, 'freeworlds', [{ from: 'ark-1', to: 'sek-6' }]);
    expect(facts[0]).toContain('Arkane Prime → Sennex → Vashka → Neth');
    expect(facts[0]).toContain('3 jumps');
    expect(facts[0]).toMatch(/end of turn \d+, not this one; nothing is fought or taken before it arrives/);
    expect(facts[1]).toMatch(/^- AT NETH: Neth is held by nobody/);
  });

  it('say a short move inside your own space lands at once', () => {
    const s = createSeedState('freeworlds');
    expect(moveFacts(s, 'freeworlds', [{ from: 'Delvane', to: 'Arkane Prime' }])[0]).toContain('lands at once');
  });
});

describe('the facts of a reacting power', () => {
  it('say what is inbound, that nothing is fought yet, and what it has there', () => {
    const s = createSeedState('freeworlds');
    s.pendingOrders.push({
      id: 'o-1', factionId: 'freeworlds', type: 'fleet_movement', originId: 'ark-6', targetId: 'ark-5',
      durationTurns: 1, progress: 0, interruptible: true, onInterrupt: 'cancel', visibility: [], label: 'clear Tulgarn',
      durationRationale: '', path: ['ark-6', 'ark-5'], investedCredits: 0, force: { battleship: 3, escort: 6 },
    } as never);
    const facts = reactionFacts(s, 'drajk');
    expect(facts[0]).toMatch(/INBOUND: Arkane Free Worlds .* reaches Tulgarn at the end of this turn.*Nothing has been fought there yet/);
    expect(facts[1]).toMatch(/^- YOURS AT TULGARN: \S/);
    expect(reactionFacts(s, 'meridian')).toEqual([]);
  });
});

describe('names a story uses that its act does not touch', () => {
  const move = [{ op: 'move', factionId: 'freeworlds', originId: 'ark-1', targetId: 'sek-6' }];

  it('catch a route told through a world it never crosses', () => {
    const s = createSeedState('freeworlds');
    const lines = namesOutsideAct(s, 'The Wardfleet goes through Delvane to Neth.', move, 'stand guard over Neth');
    expect(lines).toEqual(['- NAMED: the route does not pass Delvane; it crosses Arkane Prime, Sennex, Vashka, Neth.']);
    expect(namesOutsideAct(s, 'The Wardfleet goes through Sennex and Vashka to Neth.', move, 'stand guard over Neth')).toEqual([]);
  });

  it('catch a world far from the act, and let one beside it pass', () => {
    const s = createSeedState('freeworlds');
    expect(namesOutsideAct(s, 'Word reaches Kalzir before long.', move, '')).toEqual(['- NAMED: Kalzir has no part in this act.']);
    expect(namesOutsideAct(s, 'Ithaal watches it go by.', move, '')).toEqual([]);
  });

  it('catch a person the act does not reach, and pass one it names', () => {
    const s = createSeedState('freeworlds');
    const [line] = namesOutsideAct(s, 'Galba watches from the bridge.', move, '');
    expect(line).toMatch(/^- NAMED: Brigadier Hortensia Galba is at Vantic and has no part in this act\.$/);
    expect(namesOutsideAct(s, 'Galba watches from the bridge.', move, 'with Galba aboard')).toEqual([]);
    // An officer standing where the act goes is part of it.
    expect(namesOutsideAct(s, 'Throatholder sees them off.', move, '')).toEqual([]);
    // A title after a comma is not a family name.
    expect(namesOutsideAct(s, 'The Family will hear of it.', move, '')).toEqual([]);
  });
});

describe('a name no active person carries', () => {
  const move = [{ op: 'move', factionId: 'freeworlds', originId: 'ark-1', targetId: 'sek-6' }];

  it('is read against the Lists', () => {
    const s = createSeedState('freeworlds');
    expect(namesOutsideAct(s, 'Castellane sends word.', move, '')).toEqual([
      '- NAMED: Operations Executive Yusuf Castellane is on the Lists and has no part in this act.',
    ]);
  });

  it('is read against the prisoners', () => {
    const s = createSeedState('freeworlds');
    const galba = s.commanders!.find((c) => c.id === 'cmd-vigil')!;
    galba.status = 'captured';
    galba.atSystemId = null;
    s.assets.push({
      id: 'ast-9-0', kind: 'officer', heldBy: 'drajk', quantity: 1, unit: 'officer', divisible: false,
      valuePerUnit: {}, atSystemId: 'ilv-6', commanderId: 'cmd-vigil', text: 'Galba, in irons',
    } as never);
    expect(namesOutsideAct(s, 'Galba signs the terms.', move, '')).toEqual([
      '- NAMED: Brigadier Hortensia Galba is held by Drajk Confederacy at Vergesse and has no part in this act.',
    ]);
  });

  it('prefers the active person to a listed one of the same family', () => {
    const s = createSeedState('freeworlds');
    const listed = s.commanders!.find((c) => c.id === 'cmd-meridian-list-0-5')!;
    listed.name = 'Operations Executive Yusuf Throatholder';
    // The active Throatholder stands at Arkane Prime, on the route: no line.
    expect(namesOutsideAct(s, 'Throatholder sees them off.', move, '')).toEqual([]);
  });

  it('catches a person nobody in the campaign is', () => {
    const s = createSeedState('freeworlds');
    expect(namesOutsideAct(s, 'Commodore Regulus hails them.', move, '')).toEqual([
      '- NAMED: nobody called Regulus is in this campaign.',
    ]);
  });
});

describe('ops are written before the story', () => {
  it('in every schema a model writes a story with', () => {
    expect(Object.keys(ModelTurnOutputSchema.shape)).toEqual(['ops', 'narrative']);
    expect(Object.keys(ResolutionOutputSchema.shape).slice(0, 2)).toEqual(['ops', 'narrative']);
    const r = Object.keys(ReactionSchema.shape);
    expect(r.indexOf('ops')).toBeLessThan(r.indexOf('narrative'));
    expect(Object.keys(ExtractionOutputSchema.shape).at(-1)).toBe('narrative');
  });
});

describe('resolution is handed the facts of the moves it was ruled', () => {
  it('route and arrival', async () => {
    queue = {
      appraisal: [
        {
          kind: 'act',
          parts: [{ kind: 'overt', what: 'stand guard over Neth', stat: 'might', difficulty: 5, moves: [{ from: 'ark-1', to: 'sek-6' }] }],
        },
      ],
      resolution: [{ ops: [], narrative: 'The Wardfleet sets out.' }],
    };
    await resolveAction(createSeedState('freeworlds'), 'Send the Wardfleet at Arkane Prime to stand guard over Neth');
    const user = seen.resolution?.[0] ?? '';
    expect(user).toContain('### Facts of this act (settled)');
    expect(user).toContain('Arkane Prime → Sennex → Vashka → Neth');
  });
});
