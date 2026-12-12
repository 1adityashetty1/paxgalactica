# A combat phase

**Status:** phases 1 (the resolver), 2 (the stopping tick), 3 (the parley, and how a battle ends) and 4 (the battle screen) built, journal version 40. Phase 5 is not built.

## What the user asked for

A battle is settled today inside `tickTurn`, in one pass of `resolveBattle`, on one seeded d20. It runs a torpedo salvo, then the fight in orbit, then the landing. Nobody makes a choice after the fleet sails. The user wants an actual combat phase. Their rulings (2026-12-07):

- **A battle screen is the main mechanism, with some tactical-map inputs.** The player decides position, approach and flanking. They then fight on the battle screen round by round.
- **Only the player's battles are interactive.** In a coalition, the player also commands:
  - ships sworn to them by treaty;
  - every contingent on a side led by one of the player's officers.
- **The opponent speaks once, before first blood.** This lets the two sides settle terms or let one of them disengage. Everything after that is code, with no model call.

## The shape, in one paragraph

End Turn runs as it does now: commit, reactions, bots, tick. When the tick reaches a battle the player is in, it **suspends**. The screen turns into the battle. The opposing commander speaks once, and the player either accepts terms or fights. If they fight, they:

1. deploy their fleets to positions;
2. choose an approach;
3. fight up to four rounds in orbit, giving orders each round;
4. decide whether to land.

Every choice is data. The tick is re-run from the committed world with the choices made so far, which costs 2–7ms. Each run stops at the next choice it needs. When the last battle is settled, the tick finishes and the turn lands. The journal records the choices on the tick entry, so replay reproduces the battle exactly.

## 1. What the player decides

### Before first blood: positions and approach

Each side puts every fleet it controls into one of three **positions**. Fleets are named since item 122. A fleet can also be split by class, for example the lifters out of a battle squadron.

| position | what it is |
|---|---|
| **Van** | Takes fire first, absorbing `VAN_SHARE` of incoming fire while it lasts. It is the only screen against torpedoes: `pastScreen` reads the van's escorts and nobody else's. |
| **Line** | The main exchange. |
| **Reserve** | Not engaged and cannot be hit, except by a flanking wing. Commit it on any round and it fights from the next. If the side withdraws, an uncommitted reserve leaves with no losses. |

**The default deployment is what the current resolver already assumes:**

- escorts in the van;
- battleships and torpedo boats in the line;
- lifters, freighters and listeners in the reserve.

A player who changes nothing fights roughly the battle they fight today (see §4).

The **attacker** picks an approach. The **defender** picks a posture in answer. Both pick blind, at the same time.

| attacker approach | does | answered by |
|---|---|---|
| **Direct** | Full weight from round 1. | **Hold the line**: the defender fights round 1 at +`COUNTER_EDGE` |
| **Flank** | The fleets assigned to the wing arrive on round 2. Their fire goes past the van at the line and the reserve, so lift and auxiliaries can be hit. | **Guard the flanks**: the wing is met by the reserve and fights at −`COUNTER_EDGE` |
| **Standoff** | Round 1 is fought at range: torpedo boats fire a second salvo, and both lines fire at half weight. No landing can come out of a standoff round. | **Close the range**: the range round is cancelled |

**Each answer is good against one approach and gives up something against the other two.** So this is a guess about the enemy, not a solved choice. The edge is deliberately modest, 10–20% of effective weight. Composition and odds should still decide most battles, as `pnpm fleetlab` measures today. The tactical choice should tip close ones.

### Each round: orders

| order | effect |
|---|---|
| **Posture** | **Press**: +25% fire dealt and taken. **Steady**: no change. **Pull back**: −25% both ways, and the enemy cannot press into you. |
| **Focus** | Line (no change), screen, or lift. A focus redirects part of the fire past the van to the chosen class, at a small cost in total fire. It is the deep-fire mechanic `strikeStack` already has, put under the player's control. |
| **Commit reserve** | All of it, or named fleets. |
| **Withdraw** | Break off this round. Engaged positions pay today's withdrawal band (10–35%, less a convoy officer's relief). An uncommitted reserve leaves with no losses. |

Doctrine still binds:

- **A crusading side has no Withdraw button.** The Vigil cannot be ordered to run.
- **`set_stance` becomes the side's default** for the rounds the player leaves alone, and the AI's threshold for breaking off.

### After the orbit: the ground

Once the orbit is clear, the attacker chooses (`SideChoices.ground`):

- **take**: put every troop down;
- **hold**: stay over the world and take nothing, as `land: false` does.

Landing only part of the troops is left out of phase 1.

The ground phase is fought as it is today, on its own roll, with the same doctrines and officers.

## 2. How a round is resolved

`src/domain/battle-rounds.ts`, pure. Each round has its own seeded d20 (`combat:<system>:<turn>:<sorted ids>:r<n>`), so luck is spread across the battle instead of concentrated in one roll.

**Each side's fire** is `ROUND_FIRE × engaged weight × (1 + might/20) × posture × approach edge`, tilted by that round's roll. Weight is in battleship-equivalents, as it is now. The engaged weight is:

- van and line;
- the wing, from round 2;
- the reserve, once it is committed.

**Losses are charged in tons**, as they are now. Fire lands on the van first, up to `VAN_SHARE`. The rest goes to the line in loss order, and part of it goes to the focus class.

**When the battle ends:**

- A side that withdraws, or is destroyed, loses the orbit.
- After `MAX_ROUNDS` (3), if neither side has broken, both stay in orbit and no landing happens. This is today's `no_landing`.
- A side with nothing armed left loses the orbit.
- A side with nothing engaged fights with its reserve.

**What stays exactly as it is:**

- the torpedo strike before round 1;
- doctrines: defensive garrison, opportunist, crusading, and the expansionist's lift share;
- officers' battle effects;
- who takes the world;
- an officer falling with their fleet;
- bounties;
- the call to arms;
- assets going with the world;
- the `BattleReport` and its rounds.

`BattleReport` was built for this ("an engagement made of rounds"): it gains a `round` number and each side's orders on every round. The renderer only needs to draw the new fields.

## 3. The opponent, and the parley

### Who chooses for the other side

`battlePolicy(state, side, view, rules)`, pure, decides from three things:

- **What is visible.** A side's ships are in `system.ships`, so the other side's order of battle is no secret. The other side's choices *this* round are not visible.
- **Its doctrine and stance.**
- **A seeded roll, for the blind choices.** Approach and posture are a mixed strategy weighted by doctrine:
  - an opportunist flanks;
  - a crusader goes direct;
  - a defensive power guards the flanks.

  So the player cannot read the counter off the board.

### What the parley is

When a battle the player is in opens, and before anything is fired (the torpedo salvo included), the other side speaks once. **Code decides which terms it would take** (`parleyOffers` in `battle-rounds.ts`); one model call (the `parley` call kind, `prompts/parley.md`, on the flavour tier) writes the words around them, in the voice of the speaker: the enemy side's leading officer, or else its power's leader by title.

| term | open when |
|---|---|
| **fight** | always |
| **they withdraw** | the other side may break off (not a crusader, not a holder standing fast) and the player's powered weight is at least its break-off ratio times its own |
| **you withdraw** | the player's side may break off |
| **pay them to leave** | the other side may break off, no red line of the player's forbids `paid_for_peace` toward it, and the treasury holds the price. The price is `CREDITS_PER_TON` × its tons × `PARLEY_PRICE_SHARE` (½) × its share of the two sides' power |
| **surrender the world** | the player attacks a world whose holder is in orbit; the holder is not a crusader, its resolve modifier is at most `SURRENDER_RESOLVE` (2), it is outmatched as above, and the troops aboard beat the dug-in garrison by `SURRENDER_MARGIN` (1.5) |

Every closed term carries its reason (`ParleyOffer.why`), so the screen can say why it is closed.

**The player picks one.** There is no free text and no second call. The tick re-reads the same function on replay, so what the speech offered and what happens cannot disagree, and a closed term recorded in a journal is fought instead.

**What each term does**, all before the salvo and the lift phase:

- **A withdrawal** sends the leaving side home with nothing lost: a defender to its nearest holding, an attacker back down its path. If the defenders leave, the attackers go on to the ground and the garrison still fights; if the attackers leave, the battle ends.
- **A payment** is the same withdrawal, with the price moved from the player to the other side's leader. A compulsion against paying for peace is charged `COMPULSION_BREACH_DISSENT`; a red line closes the term instead.
- **A surrender** is a cession under the guns: the world goes to the largest attacker with its garrison standing, the holder's ships withdraw whole, and the attackers take station overhead with their lift still aboard.

**The speech never blocks the battle.** It is written by the session when the tick stops at the parley, and held to `flavourKeepsTheFacts` against a plain line built from the open terms (`plainParley`). A call that fails, or a speech with a number the plain line lacks, leaves the plain line, which is also what the suite sees.

**Cost:** one call per player battle on the flavour tier. Battles between two AI powers never call.

### Allies

A contingent on the player's side is **commanded by the player** when either:

- its hulls were sent by a pact answering the player's call to arms (`drawPledge` tags the contingent `swornTo`); or
- the side's leader, the senior officer of its largest contingent as in `BattleReport.leaders`, is the player's. Then the player commands every contingent on that side.

Any other ally fights by its own policy.

## 4. One resolver, two orbital steps

The user's ruling: AI-against-AI battles may stay one-roll, unless two systems would cost more bugs than they save. So `resolveBattle` stays one function. It draws up the sides, calls the pacts, fires the torpedo strike, runs the landing, takes the world, settles the officers and writes the report. Only the **orbital step** has two implementations:

- **`exchangeOnce`**: today's break-off test and single exchange, moved out unchanged. It is used for every battle the player is not in, and for every battle in a journal before version 40. The harness boards and `pnpm fleetlab` do not move.
- **`exchangeInRounds`**: §2, for the player's battles, taking the recorded choices.

Everything a battle touches outside the fight in orbit is written once, so the two steps cannot drift on officers, bounties, assets, the call to arms or who takes the world.

**Calibration.** The round constants are swept in a fleetlab mode that fights the same battles through both steps. With default choices on both sides, the rounds should land inside the one-roll outcome bands: break-off at 2:1, mutual annihilation at 1:1, and the withdrawal band. A player who never touches a control should then fight the battles the AI fights. The tactical choices are the margin either side of that.

## 5. The engine: a tick that can stop

- **`tickTurn(state, legacy, { battles, interactive })`** takes recorded choices keyed by battle id (`<system>:<turn>`).
  - **Interactive run.** At the first player battle that lacks a choice, the tick returns `{ suspended: EngagementView }` and nothing else. The world it was working on is thrown away.
  - **Replay and bot runs** are never interactive. A missing choice is filled from `battlePolicy`.
- **The journal's tick entry gains `battles`**: per battle, the parley outcome, the deployment, the approach or posture, each round's orders and the landing choice. An entry from before version 40 has none, and replays as it was fought.
- **`endTurn` is split at the tick.** Commit, reactions and bots are journaled as now. If the tick suspends:
  - The session enters **combat** mode (`SessionSnapshot.combat`: the choices so far and the parley's words).
  - `POST /api/battle` takes the next choice, re-runs the tick, and returns either the next suspension or the finished turn. The finished turn then runs the rest of `endTurn` as now: the save, the event flavour, the briefing.
  - A reload mid-battle resumes the battle. The journal ends with batches and no tick, and the snapshot holds the choices.
- **`screenMode` gains `combat`.** The command line, End Turn and channels are closed during it, as a channel closes them now.
- **The trace gains a `combat` phase** and the `parley` call kind.

**Re-running rather than pausing is the load-bearing choice.** A paused tick would be a half-built world to keep somewhere: in the stateless server, that means inside the browser's snapshot. Re-running keeps the one rule the game rests on: the world is the committed state plus the journal, and nothing else.

## 6. The battle screen

The map stage gives way to the battle, as it gives way to a portrait in a channel.

- **The schematic.** The world sits at one edge. The defender's three bands (van, line, reserve) are rows of the existing class glyphs (`BattleIcons.tsx`), in faction colour, sized by count. The attacker's approach is drawn as arrows: straight at the van, curved round to the reserve for a wing, or held at a range line for standoff.
- **Deployment.** Click a fleet to move it between bands. Before round 1, choose the approach.
- **The side panel**, in this order:
  1. the parley: the opposing commander's portrait and words, and the five terms as buttons;
  2. the orders for this round, with the odds as a bar and what each side committed;
  3. the round log: losses per round and what fired;
  4. **Fight round**.
- **Each round redraws the bands.** It draws who was lost, what the roll was, and which doctrine or officer fired, from the same `BattleReport` the feed's battle card reads.

Glyphs and layout are code. **Any new pixel art is rendered and shown to the user before it is committed.**

## 7. Phases

1. **Resolver.** `battle-rounds.ts`, `battlePolicy`, the legacy gate, a `pnpm fleetlab` calibration against the old resolver, and the four harness boards. Tests:
   - default against default matches the old bands;
   - each counter wins its matchup;
   - a reserve that is never committed is never hit, unless a wing gets to it;
   - a crusader cannot withdraw.
   **Built.** The pieces:

   - `src/domain/battle-rounds.ts`: the rounds and the policies.
   - `resolveBattle`: picks the rounds where the player is in the battle, at journal version 40 (`BattleRules.roundedBattles`).
   - `tickTurn(state, legacy, combat)`: takes the recorded choices, and in interactive mode throws `BattleNeedsOrders` at the first choice missing.
   - The journal's tick entry: `battles`.
   - `scripts/calibrate-rounds.mjs`.

   Classes are given positions by what they do, read off their spec, never by name: armed, the screen, strike, troop carrier. The balance harness and `pnpm fleetlab` stay on the single exchange, since every power there is a bot. All four boards and fleetlab are byte-identical to before.
2. **The suspending tick.** **Built.** The pieces:

   - `beginEndTurn` and `finishEndTurn` in `turn.ts` split the end of the turn at the tick. `endTurn` is the two run back to back, non-interactive.
   - `SessionSnapshot.combat` holds what was said before the battle (`PendingTurn`), the player's choices so far and the battle's current view (`EngagementView`, in `battle.ts`).
   - `POST /api/endturn` takes `{ fight }`. Without it, the player's battles are fought by doctrine, so the current client works unchanged until the battle screen lands.
   - `POST /api/battle` answers the view's `need` (an opening, a round's orders, or take or hold), re-runs the tick, and returns the next stop or the landed turn. `CampaignView.combat` carries the stop, so a reload opens on the battle.
   - While a battle waits, every other mutation is refused, and so is export: the journal holds the turn's reactions and not its tick, and `pnpm resume` reads only the journal.
   - `tests/battle-screen.test.ts` plays a turn through a fresh server per request, fights every battle it stops at, and replays the result byte for byte.

   A turn can stop at more than one battle, one after another. The player's own defence counts.

3. **The parley.** **Built**, with how every battle ends (§8):

   - `parleyOffers`, `ParleyChoiceSchema` and `SideChoices.parley` in `battle-rounds.ts`;
   - the parley in `resolveBattle`, ahead of the salvo, and `BattleNeed` `parley`;
   - `EngagementView.terms`, `speaker`, `speakerFactionId` and `speech`;
   - `POST /api/battle` takes `parley`, and refuses a closed term or a payment under the price;
   - the `parley` call kind and `prompts/parley.md`;
   - `BattleReport.end` on every battle, rounds or single exchange.
4. **The battle screen.** **Built.** The pieces:

   - `src/ui/battlescreen.ts`, pure: the bands each side draws, moving a class between them, the odds, every choice's label and what it does, and how a settled battle reads from the side the player commanded (`endingOf`).
   - `BattleStage` takes the stage: the attack on the left in its bands (reserve, wing, line, van), the defence on the right with the world and its garrison behind it, and the approach drawn between them once both openings are revealed. While drawing up, each class of the player's is a button that moves it to the next band.
   - `BattlePanel` sits at the top of the side panel: the parley (the speaker, their words, the terms, a closed term greyed with its reason), the opening, each round's posture, fire, reserve and withdrawal, take or hold, and the rounds so far.
   - `screenMode` gains `combat`, above a call in flight and a channel, below the ending. The command line and End Turn are closed during it.
   - End Turn always asks to fight (`{ fight: true }`).
   - **Each ending is shown before the next battle.** A stop carries the player's battles already settled this turn (`EngagementView.settled`); every report says which side the player commanded (`BattleReport.commanded`). The client shows each ending once, on the stage and in the panel, until the player moves on; the last ones come from the landed turn's briefing.

   Built while playing it through, three fixes:

   - A stop now carries the torpedo salvo as a round, so its losses show before round 1.
   - A withdrawal's losses are booked on the round it broke off in. The bleed was taken after the round was recorded, so the round read "lost 0" beside a line saying two were lost getting clear, here and on the feed's battle card.
   - Starting, resuming or importing a campaign drops a battle left waiting in the one before. It carried over, so a resumed campaign opened on another campaign's battle.
5. **A playtest** with the bug-hunt loop.

## 8. How a battle ends

`BattleReport.end` (`BattleEndSchema` in `battle.ts`) is set at every exit from `resolveBattle`, for every battle, so the battle screen and the feed draw an ending from data and never from prose. Three parts:

- **`contest`**: what became of the fight in orbit.
- **`ground`**: what became of the world, or null where nothing was fought for on it.
- **`terms`**: the term settled at the parley, or null when they fought.

| contest | means | ground can be |
|---|---|---|
| `uncontested` | no fleet stood over the world, only a garrison or nobody | `taken`, `thrown_back`, `no_lift`, `held` |
| `terms` | settled at the parley | `null` (the attackers left), `surrendered`, or as `uncontested` (the defenders left) |
| `defender_withdrew` | the defenders broke off | `taken`, `thrown_back`, `no_lift`, `held`, `force_spent`, or `null` for a holder clearing its own orbit |
| `defender_destroyed` | nothing left on the defending side that can shoot | as `defender_withdrew` |
| `attacker_withdrew` | the attack broke off | `null` |
| `attacker_destroyed` | nothing left on the attacking side that can shoot | `null` |
| `stalemate` | both still armed in orbit when the fighting stopped | `null` |

| ground | means |
|---|---|
| `taken` | the garrison broke and the world changed hands |
| `surrendered` | given up at the parley, with its garrison |
| `thrown_back` | the garrison held; the lift that landed is lost |
| `held` | the attacker won the orbit and chose to land nobody |
| `no_lift` | the attacker won the orbit with nobody aboard to land |
| `force_spent` | the orbit was won with nothing of the attack left |

`terms` is one of `they_withdraw`, `we_withdraw`, `pay` or `surrender`, named from the player's side. Only a battle the player commands can have one.

What the screen must draw, then, is one of the contest rows, with its ground under it, and a term if the battle never began. A turn can stop at several battles, so the screen shows each ending before the next battle's parley.

## Open

- **How many orbital rounds.** Four is a starting figure, to be swept with the rest.
- **Orbital defences.** A garrison takes no part in the fight in orbit today. A world that shoots back is a natural fourth position for the defender, but it would change every battle in the harness. It is left out of this design.
