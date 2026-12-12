// The player's battles are fought in rounds (`src/domain/battle-rounds.ts`);
// everyone else's in one exchange. With no choices made, the two should fight
// the same battles: this fights each one both ways over forty rolls and prints
// the difference. Run after `tsc`: `node scripts/calibrate-rounds.mjs`.
import { trial } from '../dist/fleetlab.js';
import { tonsIn } from '../dist/domain/hulls.js';

const LIFT = 4;
const cases = [];
for (const [a, d] of [[6, 12], [8, 12], [10, 10], [12, 10], [15, 10], [20, 10], [30, 10]]) {
  for (const screen of [0, 6]) {
    cases.push({
      label: `${a}bb+${screen}esc vs ${d}bb`,
      attacker: { battleship: a, ...(screen ? { escort: screen } : {}), lifter: LIFT },
      defender: { battleship: d },
    });
  }
}
const TURNS = 40;
const pct = (x) => `${(100 * x).toFixed(0)}%`.padStart(5);
console.log('case'.padEnd(26), '      took        atk lost      def lost');
console.log(''.padEnd(26), ' once rounds   once rounds   once rounds');
let drift = 0;
for (const c of cases) {
  const out = { once: { took: 0, atk: 0, def: 0 }, rounds: { took: 0, atk: 0, def: 0 } };
  for (const [mode, rounded] of [['once', false], ['rounds', true]]) {
    for (let t = 1; t <= TURNS; t++) {
      const r = trial(c.attacker, c.defender, 4, t, 'profiteer', 'stand', rounded);
      out[mode].took += r.took ? 1 : 0;
      out[mode].atk += 1 - r.attackerTonsLeft / tonsIn(c.attacker);
      out[mode].def += 1 - r.defenderTonsLeft / tonsIn(c.defender);
    }
    for (const k of ['took', 'atk', 'def']) out[mode][k] /= TURNS;
  }
  drift += Math.abs(out.once.took - out.rounds.took) + Math.abs(out.once.atk - out.rounds.atk) + Math.abs(out.once.def - out.rounds.def);
  console.log(
    c.label.padEnd(26),
    pct(out.once.took), pct(out.rounds.took), '  ',
    pct(out.once.atk), pct(out.rounds.atk), '  ',
    pct(out.once.def), pct(out.rounds.def),
  );
}
console.log(`drift (sum of |differences|): ${drift.toFixed(2)}`);
