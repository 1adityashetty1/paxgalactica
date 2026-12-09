# Bug-finding playtest, 2026-12-09 (combat phase, third round)

One turn as the Arkane Free Worlds (`bughunt16`), cut short by the model
provider's session limit mid-turn: a lifter build, two Wardfleets converging
on the Confederacy's Tulgarn, and the Confederacy paid 66 at the parley to
leave the field. The payment, and the orbit without a landing, came out as
written.

## Fixed

| | found | fix |
|---|---|---|
| 1 | **Serious.** "Lay down three lifters at Delvane" was turned away as "There is no fixture called a lifter": the arbiter filed the hulls as `founds`, and the founding check refused a kind that is no fixture. Its first attempt named three, one past the schema's two, and was retried. | `fixturesOnly` keeps only catalogue fixtures from a ruling's `founds`, and the act is what its words say. The prompt says hulls are never `founds`. |
| 2 | **Minor.** The same build, filed as a fixture, was priced DC 11 and failed, where laying down hulls is `trivial`. | A ruling that filed only hull classes as fixtures is priced trivial (`shipsFiledAsFixtures`), as a bounty is. |

## Noted, not fixed

- **Arkane paid to be left alone, at no price in dissent.** Its compulsion
  *"tribute is refused. The Drift does not pay to be left alone"* forbids
  `tribute_paid` only, so the parley's pay term, which reads
  `paid_for_peace`, never sees it. Whether the line should forbid paying an
  enemy off in battle, and only when defending, is a question for the user.
- **The parley speech fell back to the plain line** when the provider's
  session limit was reached, as designed.
