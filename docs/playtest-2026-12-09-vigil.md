# Bug-finding playtest, 2026-12-09 (combat phase, fifth round)

Four turns as the Iron Vigil Remnant (`bughunt19`, journal version 41). An
attack on Meridian's Torrek Anchorage, fought through the parley and three
rounds, in which the crusading Vigil could not break off and lost the
squadron; Threx stormed from the Confederacy with one troop ashore, which rose
the same tick and joined the Confederacy again two turns later; an
eight-turn ceasefire with Meridian, which became a truce; six battleships
laid down at Vantic; and Threx stormed a second time, from an empty orbit,
with six troops ashore.

## Fixed

| | found | fix |
|---|---|---|
| 1 | **Minor.** At the Torrek Anchorage parley the Vigil could not pay Meridian to leave: the pay term was closed with *"your own line forbids it: will not accept payment to stand down"*. That line is about taking money, and `paid_for_peace` names the power that takes it, but the parley read it for the payer. | The pay term reads only `tribute_paid`, and only for a defender. |
| 2 | **Minor.** *"Lay down six battleships at Vantic"* was priced industry DC 10 and failed, where laying down a power's own hulls is `trivial`. | A declaration that only builds hulls (a build verb, a hull class named, and nothing ruled to sail, raise or send) is priced trivial in code (`onlyLaysDownHulls`), as a bounty is. |
| 3 | **Cosmetic.** *"the last 1 ship with nothing left to fight are lost"*. | *"its last ship, with nothing left to fight, is lost"*. |

## Fixed after the round

| | found | fix |
|---|---|---|
| 4 | **Minor.** Threx, a Drajk home world, was stormed with one troop left, and two battleships over it held it down short of what its standing needed: the garrison deserted and the world rose the same tick. The ground choice gave no warning. | The ground stop says when the world, taken, would not be held down, with what it needs over it and what the fleet has (`holdWarning`). |
| 5 | **Cosmetic.** *"Torpedoes run in ahead of the fleets over Kalzir: Drajk Confederacy loses 0 ships, the defenders lose 0"*, over an empty orbit. | A salvo is fired only at a side with hulls in the orbit (journal version 42). |

## Noted, not fixed
- **The extraction narrative said Meridian bid for Longburn**, a Drajk notable
  the Vigil held; Meridian had said Longburn could stay where they were.

## Spend

About $2.6.
