#!/usr/bin/env node
/**
 * What the battle fought in rounds rewards, under today's rules
 * (`docs/design-2026-12-11-classes.md` §7, phase 1).
 *
 *   pnpm fleetlab --rounds [--turns N]
 *
 * Four sections: does each class win its own fight, does the opening matter,
 * does a reserve ever pay, and does the single roll still fight the same
 * battles. Every later phase of the redesign is read against this output.
 */
import { classMatchups, openingMatrix, PAIRINGS, reserveTest, parity, margin, label, fleet, HEAVY, LAB_LIFT, RESERVE_ATTACKER, RESERVE_DEFENDER } from '../dist/fleetlab-rounds.js';
import { ANSWERS, APPROACHES } from '../dist/domain/battle-rounds.js';

const args = process.argv.slice(2);
const turns = Number(args[args.indexOf('--turns') + 1]) || 60;
const pct = (x) => `${(100 * x).toFixed(0)}%`.padStart(5);
const pts = (x) => `${x >= 0 ? '+' : ''}${(100 * x).toFixed(1)}`.padStart(6);
const t0 = Date.now();

console.log(`\nThe battle in rounds, measured — ${turns} rolls a cell, doctrine filling what each test leaves out\n`);

console.log('── 1. does each class win its own fight? (equal credits, 1800 each; attacker carries 4 lifters)');
for (const k of Object.keys(HEAVY)) console.log(`   ${k.padEnd(9)} ${label(fleet(1800, HEAVY[k]))}`);
console.log('   orbit = attacker won the orbit · margin = defender share lost less attacker share lost (+ favours attacker)\n');
const names = Object.keys(HEAVY);
console.log('   attacker \\ defender'.padEnd(22) + names.map((n) => n.padStart(16)).join(''));
const m = classMatchups(1800, turns);
for (const a of names) {
  const row = names.map((d) => {
    const c = m.find((x) => x.attacker === a && x.defender === d).cell;
    return `${pct(c.orbit)} ${pts(margin(c))}`.padStart(16);
  });
  console.log(`   ${a.padEnd(19)}${row.join('')}`);
}

console.log('\n── 2. does the opening matter? (margin by approach x answer; + favours the attacker)');
for (const p of PAIRINGS) {
  const o = openingMatrix(p.attacker, p.defender, p.name, turns);
  console.log(`\n   ${p.name}: ${label(p.attacker)}  vs  ${label(p.defender)}`);
  console.log('   approach \\ answer'.padEnd(22) + ANSWERS.map((a) => a.padStart(14)).join('') + '   right-answer worth   spread');
  for (const ap of APPROACHES) {
    const row = ANSWERS.map((an) => `${pct(o.cells[ap][an].orbit)} ${pts(margin(o.cells[ap][an]))}`.padStart(14)).join('');
    console.log(`   ${ap.padEnd(19)}${row}   ${pts(o.rightAnswerWorth[ap]).padStart(10)} pts   ${pts(o.spread[ap])} pts`);
  }
}

console.log(`\n── 3. does a reserve ever pay? attacker ${label(RESERVE_ATTACKER)} vs defender ${label(RESERVE_DEFENDER)}`);
console.log('   each approach a third of the time; "blind" averages every answer. A reserve is one whole class.');
console.log('   side     reserve        commit  guess    orbit   took   atk lost  def lost   margin');
for (const r of reserveTest(turns)) {
  const c = r.cell;
  console.log(
    `   ${r.side.padEnd(8)} ${(r.reserve ?? 'all engaged').padEnd(14)} ${(r.commit ?? '-').padEnd(7)} ${r.guess.padEnd(7)}` +
    `${pct(c.orbit)}  ${pct(c.took)}   ${pct(c.atkLost)}     ${pct(c.defLost)}    ${pts(margin(c))}`,
  );
}

console.log('\n── 4. does the single roll fight the same battles? (doctrine on both sides; took / atk lost / def lost)');
const par = parity(Math.min(turns, 40));
console.log('   case'.padEnd(29) + '   once  rounds    once  rounds    once  rounds');
for (const r of par.rows) {
  console.log(`   ${r.label.padEnd(26)}${pct(r.once.took)}  ${pct(r.rounds.took)}   ${pct(r.once.atkLost)}  ${pct(r.rounds.atkLost)}   ${pct(r.once.defLost)}  ${pct(r.rounds.defLost)}`);
}
console.log(`   drift (sum of |differences|): ${par.drift.toFixed(2)}`);
console.log(`\n${((Date.now() - t0) / 1000).toFixed(1)}s`);
