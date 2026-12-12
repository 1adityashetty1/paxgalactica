import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { trimToLimits } from '../src/model/client.js';

/** An over-long answer is cut where it reads finished, not mid-sentence. */
describe('trimming an answer to its cap', () => {
  const Schema = z.object({ speech: z.string().max(60) });
  const trim = (speech: string) => {
    const r = Schema.safeParse({ speech });
    return (trimToLimits({ speech }, r.success ? [] : r.error.issues).value as { speech: string }).speech;
  };

  it('stops at the last whole sentence past half the cap', () => {
    const out = trim('Turn back now with your crews whole. The price is 138. The choice, as it stands, is yours.');
    expect(out).toBe('Turn back now with your crews whole. The price is 138.');
  });

  it('falls back to a word, marked as cut, when no sentence ends late enough', () => {
    const out = trim('Short. ' + 'and then a long clause running on and on without any end in sight');
    expect(out.endsWith('…')).toBe(true);
    expect(out.length).toBeLessThanOrEqual(60);
  });
});
