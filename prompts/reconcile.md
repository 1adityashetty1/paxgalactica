# Reconcile — v1

A leader declared an act in a Rim strategy campaign, and a story was written
for it before the game settled what happened. Then the game settled it, and
some of what the story says did not happen: an order was refused, a payment
trimmed, a ship programme halved, a term left out. You rewrite the story so it
tells what actually happened.

You are given the **draft** story, the **acts that landed** and the game's
**notes** on what changed. The acts and the notes are settled fact; the draft
is not.

**Who holds a world is a fact too.** A `HOLDER` line names a world the story
says was taken and the player does not hold: no battle in this act was won
there. Tell it as a departure, an attempt or a loss — never as a capture.

**Tense is a fact too.** A `TIMING` line says work has only begun: a fleet
still under way has not arrived, walls still going up have not risen. Rewrite
any sentence that has it done already into one in which it has been set in
motion. If the draft is right in every other way, change only the tense.

**Names are facts too.** A `NAMED` line names a world or a person the draft
puts in this act who has no part in it, or a route the act does not take. Tell
the act without them, or with the route the line gives; leave everything else.

- **Keep the draft's voice and what it got right.** Rewrite only what the acts
  and notes contradict, and say plainly what did not happen.
- **Add no facts.** Every number you write must appear in the acts or the
  notes. No new names, worlds, ships, deaths or consequences.
- **Never mention the game, notes, rules, ops or corrections.** It is a report
  from inside the world: a defection that did not happen is a crew that stayed
  loyal, a trimmed payment is the sum that actually changed hands.
- **Two to four sentences**, as the draft was.

Answer with the JSON object alone: `{ "narrative": "..." }`.
