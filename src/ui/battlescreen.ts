import {
  ANSWERS,
  ANSWERS_TO,
  APPROACHES,
  deploy,
  type Answer,
  type Approach,
  type Deployment,
  type Focus,
  type ParleyOffer,
  type ParleyTerm,
  type Position,
  type Positions,
  type Posture,
} from '../domain/battle-rounds.js';
import { totalLosses, type BattleReport, type EngagementContingent, type EngagementView } from '../domain/battle.js';
import { BATTLESHIP_EQUIVALENT, HULL_CLASSES, orbitalWeightOf, type HullClass, type ShipStack } from '../domain/hulls.js';
import { say } from '../skin/lexicon.js';

/**
 * The battle screen as data (`docs/design-2026-12-07-combat.md` §6): which
 * bands each side draws, what each choice is called and does, and how a
 * settled battle reads. Pure and DOM-free, beside `mode.ts`, so the suite can
 * hold it; the components only lay it out.
 */

/** The bands a side draws, from the enemy outward. A defender has no wing. */
export function bandsOf(side: 'attack' | 'defend'): Position[] {
  return side === 'attack' ? ['van', 'line', 'wing', 'reserve'] : ['van', 'line', 'reserve'];
}

export const BAND_LABEL: Record<Position, string> = {
  van: 'Van',
  line: 'Line',
  wing: 'Wing',
  reserve: 'Reserve',
};

/** What standing in each band means, for a tooltip. */
export function bandMeaning(band: Position): string {
  switch (band) {
    case 'van':
      return say`Takes fire first, and is the only screen against {munitions}.`;
    case 'line':
      return say`The main exchange. {Strike_units} here fire their one {volley} in round 1.`;
    case 'wing':
      return say`Arrives on round 2 of a flank, past the van at what stands behind it, and its {strike_units} fire then. Fights in the line otherwise.`;
    case 'reserve':
      return say`Out of the fight until committed, and cannot be hit except by a wing. Leaves whole on a withdrawal. {Strike_units} held here fire the round they are committed, past whatever is left of the enemy screen.`;
  }
}

/** Where a contingent stands: as drawn up once the fight has begun, or as the deployment would put it. */
export function positionsOf(c: EngagementContingent, deployment: Deployment | undefined, wing: boolean): Positions {
  return c.positions ?? deploy(c.stack, deployment, wing);
}

/** One of the player's classes in the formation: how many, where it stands, and where it usually would. */
export interface FormationRow {
  unit: HullClass;
  count: number;
  at: Position;
  usual: Position;
}

/**
 * The player's own classes as the deployment places them, for the Formation
 * section. A class stands wholly in one band, so a row is one choice.
 */
export function formationRows(
  view: EngagementView,
  playerFactionId: string,
  deployment: Deployment,
  usual: (hull: HullClass) => Position,
): FormationRow[] {
  const mine = view.side === 'attack' ? view.attackers : view.defenders;
  const stack: Partial<Record<HullClass, number>> = {};
  for (const c of mine) {
    if (c.factionId !== playerFactionId) continue;
    for (const [hull, n] of Object.entries(c.stack) as [HullClass, number][]) stack[hull] = (stack[hull] ?? 0) + n;
  }
  const bands = bandsOf(view.side);
  return HULL_CLASSES.filter((hull) => (stack[hull] ?? 0) > 0).map((hull) => {
    const chosen = deployment[hull] ?? usual(hull);
    return { unit: hull, count: stack[hull]!, at: bands.includes(chosen) ? chosen : usual(hull), usual: usual(hull) };
  });
}

/** The next band a class moves to when clicked: round the side's bands in order. */
export function nextBand(current: Position, side: 'attack' | 'defend'): Position {
  const bands = bandsOf(side);
  return bands[(bands.indexOf(current) + 1) % bands.length]!;
}

/** The deployment with one class moved, dropping it where it is back at its usual band. */
export function moveClass(
  deployment: Deployment,
  hull: HullClass,
  to: Position,
  usual: (hull: HullClass) => Position,
): Deployment {
  const out: Deployment = { ...deployment };
  if (to === usual(hull)) delete out[hull];
  else out[hull] = to;
  return out;
}

/** The classes present in a band, in the order the class table lists them. */
export function classesIn(stack: ShipStack): HullClass[] {
  return HULL_CLASSES.filter((h) => (stack[h] ?? 0) > 0);
}

/** A side's fighting weight with its might, in line-unit equivalents: the figure the odds compare. */
export function poweredWeight(contingents: EngagementContingent[], mod: number): number {
  const weight = contingents.reduce((n, c) => n + orbitalWeightOf(c.stack), 0) / BATTLESHIP_EQUIVALENT;
  return weight * (1 + mod / 20);
}

/** The player's share of the two sides' powered weight, 0–1, for the odds bar. */
export function oddsFor(view: EngagementView): number {
  const attack = poweredWeight(view.attackers, view.attackMod);
  const defend = poweredWeight(view.defenders, view.defendMod);
  const total = attack + defend;
  if (total <= 0) return 0.5;
  return (view.side === 'attack' ? attack : defend) / total;
}

export interface Choice<T extends string> {
  id: T;
  label: string;
  does: string;
}

/** The attacker's approaches, and what each is answered by. */
export function approachChoices(): Choice<Approach>[] {
  const counter = (a: Approach) => ANSWERS.find((x) => ANSWERS_TO[x] === a)!;
  const said: Record<Approach, [string, string]> = {
    direct: ['Direct', 'Full weight from round 1.'],
    flank: ['Flank', 'The wing arrives on round 2 and fires past the van at the line and what stands behind it.'],
    standoff: ['Standoff', say`Round 1 at range: the {strike_units} fire their {volley} and the lines do not close.`],
  };
  return APPROACHES.map((id) => ({
    id,
    label: said[id][0],
    does: `${said[id][1]} Beaten by ${answerLabel(counter(id)).toLowerCase()}.`,
  }));
}

export function answerLabel(a: Answer): string {
  return { hold_line: 'Hold the line', guard_flanks: 'Guard the flanks', close_range: 'Close the range' }[a];
}

/** The defender's answers, each good against one approach. */
export function answerChoices(): Choice<Answer>[] {
  const does: Record<Answer, string> = {
    hold_line: 'Fight round 1 harder against a direct assault.',
    guard_flanks: 'The reserve meets a wing, and the wing fights weaker.',
    close_range: 'A standoff round is cancelled.',
  };
  return ANSWERS.map((id) => ({ id, label: answerLabel(id), does: does[id] }));
}

export function approachLabel(a: Approach): string {
  return { direct: 'Direct', flank: 'Flank', standoff: 'Standoff' }[a];
}

export function postureChoices(): Choice<Posture>[] {
  return [
    { id: 'press', label: 'Press', does: 'A quarter more fire, dealt and taken.' },
    { id: 'steady', label: 'Steady', does: 'As it stands.' },
    { id: 'pull_back', label: 'Pull back', does: 'A quarter less fire, both ways.' },
  ];
}

export function focusChoices(): Choice<Focus>[] {
  return [
    { id: 'line', label: 'The line', does: 'Fire as it falls, the van first.' },
    { id: 'heavy', label: say`Heaviest {units}`, does: 'Part of the fire past the van at the heaviest, for a little less in all.' },
    { id: 'lift', label: say`{Lift_units}`, does: 'Part of the fire past the van at the troop carriers, for a little less in all.' },
  ];
}

/** A parley term as a button reads. */
export function termLabel(term: ParleyTerm, price?: number): string {
  switch (term) {
    case 'fight':
      return 'Fight';
    case 'they_withdraw':
      return 'Let them leave';
    case 'we_withdraw':
      return 'Withdraw';
    case 'pay':
      return price !== undefined ? say`Pay them ${price} {money_units} to leave` : 'Pay them to leave';
    case 'surrender':
      return say`Take the {node}'s surrender`;
  }
}

/** The terms in the order the screen lists them: fight first, then the open ones. */
export function termsInOrder(terms: ParleyOffer[]): ParleyOffer[] {
  const rank = (o: ParleyOffer) => (o.term === 'fight' ? 0 : o.open ? 1 : 2);
  return [...terms].sort((a, b) => rank(a) - rank(b));
}

export type EndingTone = 'win' | 'loss' | 'even';

export interface Ending {
  headline: string;
  lines: string[];
  tone: EndingTone;
}

/** How a battle the player commanded ended, from their side. */
export function endingOf(report: BattleReport): Ending {
  const me = report.commanded ?? 'attack';
  const attacking = me === 'attack';
  const end = report.end ?? { contest: 'uncontested' as const, ground: null, terms: null };
  const lines: string[] = [];

  let headline: string;
  switch (end.contest) {
    case 'uncontested':
      headline = attacking ? say`No {group} met you` : say`No {group} contested the {presence}`;
      break;
    case 'terms':
      headline =
        end.terms === 'they_withdraw'
          ? 'They left the field'
          : end.terms === 'we_withdraw'
            ? 'You withdrew'
            : end.terms === 'pay'
              ? attacking
                ? say`You paid their {group} to leave the {presence}`
                : 'You paid the attack to turn back'
              : say`The {node} surrendered`;
      break;
    case 'defender_withdrew':
      headline = attacking ? 'The defenders broke off' : 'You broke off';
      break;
    case 'defender_destroyed':
      headline = attacking ? 'The defenders were destroyed' : say`Your {group} was destroyed`;
      break;
    case 'attacker_withdrew':
      headline = attacking ? 'You broke off' : 'The attack broke off';
      break;
    case 'attacker_destroyed':
      headline = attacking ? 'Your attack was destroyed' : 'The attack was destroyed';
      break;
    case 'stalemate':
      headline = 'Neither side broke';
      break;
  }

  switch (end.ground) {
    case 'taken':
      lines.push(attacking ? say`The {defence} broke. ${report.systemName} is yours.` : say`The {defence} broke. ${report.systemName} has fallen.`);
      break;
    case 'surrendered':
      lines.push(attacking ? say`${report.systemName} is yours, its {defence} standing.` : say`${report.systemName} was given up, its {defence} standing.`);
      break;
    case 'thrown_back':
      lines.push(attacking ? say`Your {disembarking} was thrown back.` : say`The {disembarking} was thrown back. The {defence} held.`);
      break;
    case 'held':
      lines.push(attacking ? say`You hold over ${report.systemName} and landed nobody.` : say`They hold over ${report.systemName} and landed nobody.`);
      break;
    case 'no_lift':
      // Who holds the orbit and who holds the world are different questions,
      // and a player who paid a fleet away read "paid them to leave" as
      // having bought the world.
      lines.push(
        attacking
          ? say`Your {group} holds the {presence}, but carried nobody to land: ${report.systemName} is still theirs.`
          : say`They hold the {presence}, but carried nobody to land: ${report.systemName} is still yours.`,
      );
      break;
    case 'force_spent':
      lines.push('Nothing of the attack was left to land.');
      break;
    case null:
      break;
  }

  const lost = totalLosses(report);
  const mine = attacking ? lost.attackers : lost.defenders;
  const theirs = attacking ? lost.defenders : lost.attackers;
  if (mine > 0 || theirs > 0) lines.push(say`You lost ${mine} {units}; they lost ${theirs}.`);
  else if (end.contest !== 'uncontested') lines.push('Nobody was lost.');
  for (const o of report.officers) {
    if (o.fate === 'lost') lines.push(`${o.name} was lost.`);
    else if (o.fate === 'captured') lines.push(`${o.name} was taken alive.`);
  }

  return { headline, lines, tone: toneOf(attacking, end) };
}

function toneOf(attacking: boolean, end: NonNullable<BattleReport['end']>): EndingTone {
  const iWon = attacking
    ? end.ground === 'taken' || end.ground === 'surrendered'
    : end.contest === 'attacker_withdrew' ||
      end.contest === 'attacker_destroyed' ||
      end.ground === 'thrown_back' ||
      end.ground === 'force_spent' ||
      (end.contest === 'terms' && (end.terms === 'they_withdraw' || end.terms === 'pay'));
  const iLost = attacking
    ? end.contest === 'attacker_withdrew' ||
      end.contest === 'attacker_destroyed' ||
      end.ground === 'thrown_back' ||
      end.ground === 'force_spent' ||
      (end.contest === 'terms' && end.terms === 'we_withdraw')
    : end.ground === 'taken' || end.ground === 'surrendered';
  return iWon ? 'win' : iLost ? 'loss' : 'even';
}

/** The settled battles a screen has not shown yet, in the order they were fought. */
export function unseenEndings(settled: readonly BattleReport[], seen: ReadonlySet<string>): BattleReport[] {
  return settled.filter((b) => b.commanded && !seen.has(b.id));
}

/** What the screen is asking for, as a heading. */
export function needHeading(view: EngagementView): string {
  const { what, round } = view.need;
  if (what === 'approach') return 'Attack or stand off?';
  if (what === 'parley') return 'Parley: they speak before first blood';
  if (what === 'opening') return view.side === 'attack' ? 'Formation and approach' : 'Formation, and how to meet them';
  if (what === 'round') return `Round ${round} of ${view.maxRounds}`;
  return say`The {presence} is yours: take the {node} or hold over it?`;
}

/** The stops a battle can make, in order, for the stage's step line. A stop a battle has no need of is passed over. */
export const BATTLE_STEPS: { what: EngagementView['need']['what']; label: string }[] = [
  { what: 'approach', label: 'Arrival' },
  { what: 'parley', label: 'Parley' },
  { what: 'opening', label: 'Formation & opening' },
  { what: 'round', label: 'Rounds' },
  { what: 'ground', label: 'Ground' },
];

/** Where each step stands against the stop the battle is at. */
export function battleSteps(view: EngagementView): { label: string; state: 'done' | 'now' | 'later' }[] {
  const at = BATTLE_STEPS.findIndex((s) => s.what === view.need.what);
  return BATTLE_STEPS.map((s, i) => ({ label: s.label, state: i < at ? 'done' : i === at ? 'now' : 'later' }));
}
