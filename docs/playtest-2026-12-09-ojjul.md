# Bug-finding playtest, 2026-12-09 (combat phase, fourth round)

The Ojjul Nar Combine, in two campaigns. `bughunt17` (journal version 40) ran
two turns: a letter of marque with the Confederacy, a debt rescheduled, a
ghost sent to watch Vantic, and a strike on the Vigil's line that could not be
written. `bughunt18` (version 41) ran four turns on the fix: the same strike,
which the Vigil's own reaction turned into a war and the Combine withdrew from
at the parley; escorts sent to a partner's port, which stood off; a second
marque, paid for with the proof of the Confederacy's dark raid on Oridin; an
envoy and a guard at Var Hollow; and an approach on Hollow Star answered with
an attack, then a withdrawal at the parley.

## Fixed

| | found | fix |
|---|---|---|
| 1 | **Serious.** *"The fleet at Oridin strikes the Vigil squadron over Vantic without landing — a punitive blow to their line, not a conquest"* was refused by the Combine's own institutions as a war of conquest: the move carried a lifter and was written as landing, so it recorded `invasion_launched`. Declared again, held in orbit, it was refused for want of basing rights, since the two were not at war. A strike in orbit could not be ordered at all. | Decided by the user: words are too brittle to decide an act of war on. The player's move sails, and the turn stops on arrival to ask: **attack**, or **stand off** in the orbit, free to sail on (journal version 41, *"A fleet is asked whether it attacks"*). A line against conquest is read where troops would go down: the Combine's keeps its troops aboard. |
| 2 | **Cosmetic.** *"Meridian Trade Authority receives 1 credits"* and *"pays 1 credits for it"*. | Both say the amount through `amount`. |

## Noted, not fixed

- **A fleet that stands off contests the world's income and counts as duress**:
  the Confederacy signed the second marque with the Combine's escorts over Vosk
  Marker and resented it (−6). That is presence doing what presence does.
- **A narrative named the wrong path**: escorts from Vosk Marker to Hollow Star
  were said to pass Riqel and Oridin.
- **An exhausted Vigil paid an indemnity of 1**, a quarter of a near-empty
  treasury, under a label that reads as a sentence (*"under Iron Vigil Remnant
  sues Meridian Trade Authority for peace"*).

## Spend

About $7.6 across both campaigns, nearly all of it model calls.
