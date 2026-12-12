/**
 * Facts the engine already knows about an act, said before a model writes its
 * story.
 *
 * Most of what the playtests found wrong in a story was a fact the model did
 * not have rather than a rule it broke: a route through worlds the move never
 * crosses, guns firing a turn before the ships arrive, a power telling the
 * player its ships had left an orbit they still held. Each is arithmetic the
 * engine does anyway — a path, a count of ends of turn, who stands where — so
 * it is handed over as a short list of facts, never as an instruction.
 */
import { shortestPath } from './graph.js';
import { describeStack } from './hulls.js';
import { getFaction, isMovementType, movesAtOnce, stackAt, type StarSystem, type WorldState } from './state.js';
import { describePlace, peopleOf, whereaboutsOf, type PersonRef } from './people.js';
import { familiesInUse, familyOf, NAME_STOCKS } from './command.js';
import { say } from '../skin/lexicon.js';

function nodeOf(state: WorldState, ref: string): StarSystem | undefined {
  const r = ref.trim().toLowerCase();
  return state.systems.find((x) => x.id.toLowerCase() === r || x.name.toLowerCase() === r);
}

const nameOf = (state: WorldState, id: string | null | undefined): string =>
  id ? (getFaction(state, id)?.name ?? id) : 'nobody';

/** When something `n` ticks out lands: the first tick is this turn's end. */
function endsOfTurn(state: WorldState, n: number): string {
  if (n <= 0) return 'now';
  if (n === 1) return `at the end of this turn (turn ${state.turn})`;
  return `at the end of turn ${state.turn + n - 1}, not this one`;
}

/** Who holds a world and whose units stand over it, as one line. */
export function standingAt(state: WorldState, system: StarSystem): string {
  const over = Object.keys(system.ships ?? {})
    .map((f) => ({ f, s: describeStack(stackAt(system, f)) }))
    .filter((x) => x.s)
    .map((x) => `${nameOf(state, x.f)}: ${x.s}`);
  return say`${system.name} is held by ${nameOf(state, system.controllerFactionId)}; {defence} ${system.garrison}; over it ${over.length > 0 ? over.join('; ') : 'nobody'}.`;
}

/**
 * The facts of the moves a ruling sends: the route each takes, when it
 * arrives, and who stands where it is going. A move that lands at once says
 * so; one that sails says nothing is fought before it arrives.
 */
export function moveFacts(
  state: WorldState,
  actor: string,
  moves: readonly { from: string; to: string; name?: string }[],
): string[] {
  const out: string[] = [];
  for (const m of moves) {
    const from = nodeOf(state, m.from);
    const to = nodeOf(state, m.to);
    if (!from || !to) continue;
    const path = shortestPath(state.systems, from.id, to.id);
    if (!path) continue;
    const route = path.map((id) => state.systems.find((x) => x.id === id)?.name ?? id).join(' → ');
    const jumps = path.length - 1;
    const who = m.name ? `${m.name}` : say`The {group}`;
    const when =
      jumps === 0
        ? say`stays at ${to.name} and acts from there`
        : movesAtOnce(state, actor, from.id, to.id)
          ? say`lands at once, inside your own {territory}`
          : `arrives ${endsOfTurn(state, jumps)}; nothing is fought or taken before it arrives`;
    out.push(`- ROUTE: ${who} goes ${route} (${jumps} jump${jumps === 1 ? '' : 's'}) and ${when}.`);
    if (to.id !== from.id) out.push(`- AT ${to.name.toUpperCase()}: ${standingAt(state, to)}`);
  }
  return out;
}

/**
 * The facts a power reacting to a turn needs about its own position: every
 * movement under way at a world it holds or stands over, and what it has there
 * now. Movement is public, so nothing here is outside what it can see.
 */
export function reactionFacts(state: WorldState, factionId: string): string[] {
  const out: string[] = [];
  const mine = (x: StarSystem) => x.controllerFactionId === factionId || describeStack(stackAt(x, factionId)) !== '';
  for (const o of state.pendingOrders) {
    if (!isMovementType(o.type) || o.factionId === factionId) continue;
    const to = state.systems.find((x) => x.id === o.targetId);
    if (!to || !mine(to)) continue;
    const left = o.durationTurns - o.progress;
    const force = describeStack(o.force) || say`a {group}`;
    out.push(
      say`- INBOUND: ${nameOf(state, o.factionId)} (${force}) reaches ${to.name} ${endsOfTurn(state, left)}. Nothing has been fought there yet.`,
    );
    const yours = describeStack(stackAt(to, factionId));
    out.push(say`- YOURS AT ${to.name.toUpperCase()}: ${yours || 'nothing'}${yours ? say`, and it stays there unless you {move} it` : ''}.`);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Names a story uses that its act does not touch                      */
/* ------------------------------------------------------------------ */

const escape = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const named = (text: string, name: string) => new RegExp(`\\b${escape(name)}\\b`, 'i').test(text);
/** Words a route is told with: "through Sennex", "by way of Vashka". */
const ALONG = /\b(?:through|via|by way of|across|past|along)\s+$/i;

/** Every node id a batch's ops name, and every node on a path they take. */
function touchedBy(state: WorldState, ops: readonly unknown[]): { nodes: Set<string>; paths: Set<string>; people: Set<string> } {
  const ids = new Set(state.systems.map((x) => x.id));
  const nodes = new Set<string>();
  const paths = new Set<string>();
  const people = new Set<string>();
  const visit = (v: unknown) => {
    if (typeof v === 'string') {
      if (ids.has(v)) nodes.add(v);
      people.add(v);
    } else if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === 'object') Object.values(v).forEach(visit);
  };
  for (const op of ops) {
    visit(op);
    const o = op as { originId?: string; targetId?: string; path?: string[] } | null;
    const along = o?.path && o.path.length > 0 ? o.path : o?.originId && o.targetId ? shortestPath(state.systems, o.originId, o.targetId) : null;
    for (const id of along ?? []) {
      nodes.add(id);
      paths.add(id);
    }
  }
  return { nodes, paths, people };
}

/**
 * Worlds and people a story names that the act it tells does not reach, each
 * said with the fact that contradicts it: a route told through a world the
 * move never crosses, or a person who stands somewhere else and has no part in
 * it. A world beside one the act touches may be named, as scenery; a person
 * only when the act or the words that asked for it name them.
 *
 * Read off the ops that landed and the player's own words, so the lookup is
 * code's and the wording stays the model's: these lines go to the rewrite,
 * which keeps the story and corrects the names.
 */
export function namesOutsideAct(
  state: WorldState,
  draft: string,
  ops: readonly unknown[],
  /** The words that asked for the act: a declaration, or a transcript. */
  asked: string,
): string[] {
  const { nodes, paths, people } = touchedBy(state, ops);
  for (const x of state.systems) if (named(asked, x.name)) nodes.add(x.id);
  const near = new Set(nodes);
  for (const x of state.systems) if (x.hyperlaneEdges.some((e) => nodes.has(e))) near.add(x.id);
  for (const id of nodes) for (const e of state.systems.find((x) => x.id === id)?.hyperlaneEdges ?? []) near.add(e);
  const route = [...paths].length > 0;
  const out: string[] = [];
  for (const x of state.systems) {
    const at = draft.search(new RegExp(`\\b${escape(x.name)}\\b`));
    if (at < 0) continue;
    const told = draft.slice(Math.max(0, at - 16), at);
    if (route && ALONG.test(told) && !paths.has(x.id)) {
      const line = state.systems.filter((s) => paths.has(s.id)).map((s) => s.name).join(', ');
      out.push(`- NAMED: the route does not pass ${x.name}; it crosses ${line}.`);
    } else if (!near.has(x.id)) {
      out.push(`- NAMED: ${x.name} has no part in this act.`);
    }
  }
  const written = JSON.stringify(ops);
  // A family that is also a place or a power's name cannot be told apart from
  // it in a sentence ("Ysra Delvane" and Delvane), so it is not read as a person.
  const otherNames = new Set(
    [...state.systems.map((x) => x.name), ...state.factions.map((f) => f.name)].flatMap((n) => n.split(/\s+/)),
  );
  // Each family name a story uses, read against the person who carries it:
  // somebody active first — in post, under way, at work, living abroad — and
  // only when nobody active does, somebody on the Lists or held prisoner. A
  // family from a name stock that nobody in this campaign carries is a person
  // the story made up.
  const ACTIVE = new Set(['post', 'under_way', 'working', 'abroad']);
  const RESERVE = new Set(['listed', 'held']);
  const byFamily = new Map<string, PersonRef[]>();
  for (const p of peopleOf(state)) {
    // The family, which nobody else in the campaign carries; a title written
    // after a comma ("…Nar Halq, Hand of the Family") is not part of it.
    const family = familyOf(p.name) ?? p.name.split(',')[0]!.trim().split(/\s+/).pop() ?? '';
    if (family) byFamily.set(family, [...(byFamily.get(family) ?? []), p]);
  }
  const used = familiesInUse(state);
  const families = new Set([...byFamily.keys(), ...Object.values(NAME_STOCKS).flatMap((st) => st.last)]);
  for (const family of families) {
    // Matched as a proper noun, so a family that is also a word is not found
    // in a sentence that only uses the word.
    if (family.length < 3 || otherNames.has(family) || !new RegExp(`\\b${escape(family)}\\b`).test(draft)) continue;
    if (named(asked, family) || named(written, family)) continue;
    const all = byFamily.get(family) ?? [];
    if (all.some((p) => people.has(p.id))) continue;
    const placed = all.map((p) => ({ p, place: whereaboutsOf(state, p) }));
    const active = placed.filter((x) => ACTIVE.has(x.place.at));
    const who = active.length > 0 ? active : placed.filter((x) => RESERVE.has(x.place.at));
    if (who.length === 0) {
      out.push(
        all.length > 0 || used.has(family)
          ? `- NAMED: ${all[0]?.name ?? family} is gone and has no part in this act.`
          : `- NAMED: nobody called ${family} is in this campaign.`,
      );
      continue;
    }
    const { p, place } = who[0]!;
    const there = 'systemId' in place && place.systemId ? place.systemId : 'toSystemId' in place ? place.toSystemId : null;
    if (there && nodes.has(there) && place.at !== 'held') continue;
    out.push(`- NAMED: ${p.name} is ${describePlace(state, place)} and has no part in this act.`);
  }
  return out;
}
