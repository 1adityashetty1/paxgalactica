# Bug-finding playtest, 2026-12-08 (combat phase, first round)

Five turns as the Meridian Trade Authority (`bughunt14`), aimed at the new
combat phase (`docs/design-2026-12-07-combat.md`) through `scripts/pt.mjs`,
which now ends the turn on the battle screen and answers each stop
(`pt.mjs battle '<json>'`):

- an attack on the Vigil's Kalzir fought through three rounds: press and fire
  at the heaviest hulls, then the reserve committed;
- the Combine let leave Var Hollow at the parley, and the world taken;
- a second landing on Kalzir thrown back by its garrison;
- an attack on Vantic withdrawn from at the parley;
- the Vigil's attack on Torrek Anchorage defended and destroyed in one round.

Outside combat: an operative recruited and sent to watch Vantic, and a trade
accord with the Combine for the Corvid salvage.

## Fixed

| | found | fix |
|---|---|---|
| 1 | **Minor.** The parley speech mistook which side it spoke for: a defender told the attacker "you are holding Kalzir" one time in three, and speakers offered "an accord" and asked questions the terms do not allow. | The call names every power in the third person: who attacks, who defends, who holds the place and whom the speaker addresses. It is handed the voice alone, not the whole character sheet. The prompt forbids opening another bargain or ending on a question. Live, six of six speeches put the sides right. |
| 2 | **Minor.** A parley speech invented a date ("the reduction begins on the ninth"), and the number guard did not see it: it read cardinals only. | `numbersIn` reads ordinals (third to thousandth, not "second"). A number the speaker's own voice is written with is its idiom and passes: "on the ninth" is the Iron Vigil's. |
| 3 | **Minor.** Five arbiter retries in one campaign: "nothing established" arrived as `[]` or a record with no kind, and the schema refused it. | `MaybeEstablishesSchema` reads both as nothing. A new test holds every schema a model is handed to being stateable as JSON Schema, which the first draft of this fix broke. |
| 4 | "1 escort wait in the yards' queue" | "1 escort waits". |

## Noted, not fixed

- **The Vigil's reaction named the wrong fleet**: it said a second squadron
  joined "Operating Group 3", which was the squadron that sailed.
- **A partial parley speech still offers to "discuss in a season"**, a
  conversation the terms do not hold; rarer since the prompt change.
