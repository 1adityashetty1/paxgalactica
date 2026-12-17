# Bug-finding playtest, 2026-12-10 (combat phase, sixth round)

Three turns as the Arkane Free Worlds (`bughunt20`, journal version 42), run
to look at what the model gets wrong as much as at the rules: a Wardfleet sent
three jumps to stand guard over Neth, escorts and a hospital at Vashka, half a
Wardfleet brought home to Arkane Prime on a partial roll, a trade accord with
Meridian (the seed stock and the note of sanctuary left out), and Drajk paid
50 at the parley to leave Tulgarn's orbit. Model spend $2.59.

## Fixed

| | found | fix |
|---|---|---|
| 1 | **Minor.** *"Lay down four escorts at Vashka and found a hospital there"* said *"Not done in this order: a second act … found a hospital at Vashka"*, and the hospital was founded anyway: the arbiter set it aside as a second overt part, and the fixture was then read off the player's words. | A fixture is not read from the words when the act that names it was set aside (`SECOND_ACT`). |
| 2 | **Cosmetic.** *"A stock_exchange is built, not come by: it takes a influence undertaking"*. | The kind is said as a word, with its article. |

## Model errors, not fixed

Kept here because they are what the brainstorm on model errors is about.

- **A battle narrated before it happened.** The order to clear Tulgarn's orbit
  was told as *"their guns answering guns in the void"*, a turn before the
  fleet arrived.
- **A reaction said its ships had left when they had not.** The Confederacy:
  *"korvani who vanished before the orders were even cut — let them find
  empty orbit"*, with three battleships and two torpedo boats still over
  Tulgarn.
- **A persona put its own institution on the other side.** Meridian twice
  spoke of *"the Board at Arkane Prime"*.
- **The parley speech repeats across campaigns.** *"Should the matter rest
  upon my choice alone … I would say yes to your crossing. It does not."*
  here, and *"Were the matter mine alone, I would say yes to your crossing"*
  in round 4, both to an attacker, and both calling it a crossing.

Checked and right: the route to Neth (through Sennex and Vashka), Governor
Quentin Jessup, the seed stock's two sacks at ten apiece.
