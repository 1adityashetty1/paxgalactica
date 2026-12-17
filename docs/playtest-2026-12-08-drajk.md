# Bug-finding playtest, 2026-12-08 (combat phase, second round)

Five turns as the Drajk Confederacy (`bughunt15`), through the battle screen:

- the 1st and 2nd Packs sent against the Vigil's Sarsuma; the torpedo salvo
  sank its three defenders before the fleets closed;
- the Vigil took Threx behind them, and a three-fleet counterattack on it,
  from Sarsuma and Vergesse, was fought at the parley, opened round the flank
  with the torpedo boats on the wing, pressed for a round and withdrawn from;
- the Packs brought home through Threx;
- a bounty on the Vigil, a lifter and escort build, and two dark raids on the
  Free Worlds' Delvane.

## Fixed

| | found | fix |
|---|---|---|
| 1 | **Minor.** A defence the torpedo salvo sank whole was reported `uncontested`, "no fleet stood in the way", where three hulls had stood and died. | The strike sets `defender_destroyed` when it leaves the defence with nothing. |
| 2 | **Minor.** A declared move home failed its roll and was never issued: resolution narrated "the move never executes" and wrote no `move`, against the rule that a failed roll sends the order out badly. The arbiter had also split "go home and clear Threx" into two acts and turned the second away. | The overt part names its `moves` (from, to, the force by name) before the roll, and `movesAsRuled` writes the `move` when resolution leaves it out. The prompt says going home and driving a rival off it is one act. |
| 3 | `pt.mjs` repeated last turn's battles on every battle stop, and sent a battle order with no battle waiting. | Battles are printed when the turn lands; a battle order with none waiting says so. |

## Noted, not fixed

- **A bounty was priced influence DC 10**, as in the round of 2026-10-29, and
  its critical success narrated Meridian privateers taking an interest.
- **A raid that failed its roll was narrated as turning back empty** while the
  raid went out and ran its two turns.
- **The Vigil's parley speaker was the Brigadier on the world**, not the Iron
  Marshal who brought the larger squadron the same turn.
