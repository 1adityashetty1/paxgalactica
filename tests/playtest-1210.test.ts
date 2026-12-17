import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Bug hunt 2026-12-10 (the Free Worlds). */

let queue: Record<string, unknown[]> = {};
vi.mock('../src/model/client.js', () => ({
  callStructured: async (call: { kind: string }) => {
    const next = queue[call.kind]?.shift();
    if (next === undefined) throw new Error(`No scripted response for a "${call.kind}" call.`);
    return { value: next, attempts: 1, costUsd: 0 };
  },
  stats: { calls: 0, costUsd: 0, retries: 0 },
}));

const { createSeedState } = await import('../src/seed/scenario.js');
const { resolveAction } = await import('../src/model/calls.js');
const { DeclaredRulingSchema, oneActPerRuling, rulingToAppraisal } = await import('../src/domain/ops.js');

beforeEach(() => {
  queue = {};
});

describe('a second act set aside', () => {
  it('is not raised from the words anyway', async () => {
    const ruling = rulingToAppraisal(
      DeclaredRulingSchema.parse(
        oneActPerRuling({
          kind: 'act',
          parts: [
            { kind: 'overt', what: 'lay down four escorts at Vashka', stat: 'industry', difficulty: 5 },
            { kind: 'overt', what: 'found a hospital at Vashka', stat: 'resolve', difficulty: 10 },
          ],
        }),
      ),
    );
    expect(ruling.unexpressed).toMatch(/second act/);
    queue = {
      appraisal: [ruling],
      resolution: [
        {
          narrative: 'The yards lay down four escorts, and the hospital is begun.',
          ops: [
            { op: 'build_ships', factionId: 'freeworlds', hull: 'escort', count: 4, systemId: 'ark-4' },
            { op: 'found_fixture', factionId: 'freeworlds', systemId: 'ark-4', kind: 'hospital' },
          ],
        },
      ],
    };
    const out = await resolveAction(createSeedState('freeworlds'), 'Lay down four escorts at Vashka and found a hospital there');
    const ops = out.output.ops as { op: string }[];
    expect(ops.some((o) => o.op === 'build_ships')).toBe(true);
    expect(ops.some((o) => o.op === 'found_fixture')).toBe(false);
  });
});
