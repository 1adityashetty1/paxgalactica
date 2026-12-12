# The three fighting classes, in a battle fought in rounds

**Status:** design, not built. Rulings of 2026-12-11 folded in. Follows `docs/design-2026-12-07-combat.md`, whose phases 1–4 are built (journal version 42).

## Why

The battleship, the escort and the torpedo boat were designed for a battle settled in one exchange on one roll. Each had a job there:

| class | tons | weight | job in one exchange |
|---|---|---|---|
| battleship | 4 | 3 | the most fighting weight per ton; wins the exchange |
| escort | 2 | 1 | spent first; turns the torpedo salvo aside onto itself |
| torpedo boat | 2 | 0.1 | one salvo before the fleets close, past the screen at the heaviest hulls |

The player's battles are now fought in up to three rounds, with positions (van, line, wing, reserve), an opening (direct, flank or standoff against hold the line, guard the flanks or close the range), a posture, a focus and a reserve to commit. None of the classes was given a job in any of that, and it shows. Measured on 2026-12-11, over 180 battles a setup, every approach against every answer:

- **The opening barely matters.** The right answer instead of a blind guess moves the defender's losses by under two points. Raising the counter-bonus (`COUNTER_EDGE`) from 0.15 to 0.5 changes almost nothing. The edges last one round, a flanking wing of boats carries almost no weight, and a standoff is one extra salvo.
- **A flank does nothing a direct attack does not.** The wing's salvo is the same size either way. Unmet, it goes past the van at the reserve, which usually holds only transports or nothing, and then it lands on the line exactly as if the flank had been guarded.
- **A reserve of warships never pays.** The damage a side takes is set by the enemy's guns alone, so holding ships back only removes your own guns. Fatigue was tried (fire falling 20–40% a round engaged, a reserve fresh) and did not change it: it falls on both sides alike. A reserve that answers a wrong opening (the "plug") was tried too, and lost to going all in, because the opening it answered was worth so little.

The fix is not a constant. Each class needs a job that only rounds and positions make possible, so that each one is the answer to a different moment of the fight.

## The user's rulings (2026-12-11)

- **The three classes are redesigned for the round battle**, to be unique and valuable there.
- **A reserve is able to respond to a flank, and battleships and escorts should both be useful there**, each in their own way.
- **Officers cannot command from a reserve.** They must be in their battle line to affect the battle.
- **Officers are always with the line**, whatever their school, lift officers included.
- **Defenders make whatever decisions they like, wings included.**
- **Armour is damage within the battle that heals afterwards.**
- **Battles the player is not in stay a single roll**, but that roll should approximate the elements of the full battle.
- **The opening is the same for both sides.** Attacker and defender choose from one menu, blind and at once; nothing about the opening depends on who is attacking.

## 1. A job for each class

| | battleship (the line) | escort (the screen) | torpedo boat (the strike) |
|---|---|---|---|
| **what it is for** | endurance and armour | speed | timing |
| **in the rounds** | the only class that fires every round at full weight; ordinary fire is less effective against it; it is what holds the orbit when round 3 ends | screens the line, flanks, runs down a side that breaks, covers its own side's retreat, intercepts salvos | one salvo a battle, fired the round the boats are committed, past whatever is left of the enemy screen |
| **beats** | escorts, in a sustained exchange | torpedo boats: it intercepts their salvo and hunts the boats | battleships: armour does not stop a torpedo |
| **loses to** | torpedo boats | battleships | escorts |

A triangle, but one that plays out over the rounds rather than in a single sum. A fleet of one class has an answer it cannot meet, and the best fleet is a mix whose parts are used at the right moment.

### The battleship: endurance and armour

- **Armour is damage that heals.** A battleship hit by gun fire is first **damaged** and only then destroyed: gun fire landing on battleships damages whole ones before it sinks damaged ones, so a battleship takes twice its tonnage of gun fire to sink. A damaged battleship fires at `DAMAGED_FIRE` (sweep 0.4–0.6) of its weight. A **torpedo** ignores armour: a salvo sinks whole battleships outright. After the battle every damaged battleship is whole again; nothing is stored between battles. This is what makes the line the thing that lasts to round 3, and what makes the boat its answer.
- **It gives the reserve a reason.** By round 3 a line that has fought is mostly damaged and firing at half. Battleships held in reserve come in whole and at full weight, which is the fresh blow a reserve exists to deliver.
- **It holds the orbit.** After `MAX_ROUNDS`, if neither side has broken, the side with the greater line weight (battleships engaged) holds the orbit, and may land if it is the attacker. Today a stalemate lands nobody. A battle a battleship fleet grinds out to the end is now a battle it can win.
- **It is slow.** A battleship cannot stand on the wing. A flank is made by the light classes, so choosing to flank is choosing to send the light classes round.

Damage is tracked inside the fight only: each position carries a count of damaged battleships beside its stack, the report shows how many were damaged and how many sunk, and the positions handed back to the reducer carry whole stacks.

### The escort: speed

- **It screens**, as now: the van takes `VAN_SHARE` of incoming fire while it lasts, and it is the screen against torpedoes.
- **It intercepts.** Escorts in the van, or on a guarded flank, destroy part of an incoming salvo before it lands: `INTERCEPT` tons of salvo for each ton of escort (sweep 0.25–1). This replaces "turns the salvo aside onto itself", which was a redistribution, not a defence.
- **It flanks.** Escorts and boats are the only classes that can stand on the wing.
- **It pursues, and it covers a retreat.** The loss a side takes breaking off (the withdrawal band, 10–35%) is scaled by the escorts each side has left, engaged or in reserve: `PURSUIT` (sweep) more for each escort ton the pursuer has over the runner, less for each the runner has over the pursuer, within the band's bounds. A fleet that spent its screen cannot get away cleanly, and a fleet that kept one can.

### The torpedo boat: timing

- **One salvo a battle.** Today boats fire before round 1 whatever happens. Instead they fire **the round they are engaged**: in the line, round 1; on the wing, round 2; in the reserve, the round they are committed. After firing they are spent hulls in the line, light and easily destroyed.
- **The salvo goes past what is left of the screen.** `pastScreen` already reads the enemy's escorts against the firing boats. Read at the round the salvo is fired, it rewards holding boats back: fired in round 1 the screen takes most of it; fired in round 3, after the enemy's escorts have been spent, it lands on the battleships.
- **A gunnery officer** multiplies the salvo, as now, if they are engaged when it is fired (§4).

## 2. What the positions now mean

| position | battleship | escort | torpedo boat |
|---|---|---|---|
| **van** | not usual; takes fire first | the screen and interceptor | not usual |
| **line** | the main exchange | adds weight | fires its salvo in round 1 |
| **wing** | cannot stand here | flanks: arrives round 2 behind the enemy van | flanks: salvo in round 2, past the screen |
| **reserve** | the heavy counterpunch (§3) | the interceptor and rearguard (§3) | the salvo held for its moment |

The reserve stops being a place warships go to waste, because each class does something different from it.

**Both sides have all four bands.** A wing is a flank whichever side sends it: it arrives in round 2 behind the other side's van. If both sides put out a wing, the two wings meet each other in round 2 before either reaches a line.

## 3. The flank, and the reserve that meets it

A flank has to threaten something real, or nobody needs to meet it.

Everything here applies to either side: whoever flanks, the other side meets it.

**An unmet flank.** The wing arrives in round 2 behind the van:
- its boats' salvo is fired past the screen entirely, at the line (`pastScreen` is 1);
- its escorts fire at the reserve and the transports, which are no longer safe behind the line;
- for that round the flanked side's van does not take its `VAN_SHARE` of the wing's fire.

**Meeting it.** There are two ways, and they cost different things:

1. **Guard the flanks** (an opening, §5, chosen blind before round 1). The side's escorts are posted to the flanks: they intercept the wing's salvo and meet its escorts. It costs those escorts' place in the van, so a side that comes straight in finds the line less screened.
2. **A reserve committed when the flank shows.** Both openings are revealed before round 1's orders, so a side that did not guard can commit its reserve in round 1 to meet a wing arriving in round 2. What it does depends on what it is:
   - **battleships** crush the wing. A wing of escorts and boats cannot stand against the line it was not meant to meet: the reserve's battleships fire on the wing alone that round, with the wing taking the whole of it, and the flank becomes a trap;
   - **escorts** intercept the wing's salvo, as a guarded flank would, and fight its escorts;
   - **boats** fire their salvo into the wing, which has no screen of its own.

**What a reserve costs** is its guns until it is committed, and the round it is committed in, which it spends moving up (it answers the flank at once, but fires on the main line and is fired on only from the next round). If the other side came straight in, a reserve of battleships sat out round 1. So a reserve is a hedge with a price: guarding the flanks commits to a flank in advance, and a reserve covers one without guessing, at the cost of guns if nobody comes round.

**And it exploits.** A side that flanks has thinned its main line to do it. A reserve of battleships committed into the line in round 2 or 3 meets that thinner line fresh.

**The commit bug.** As built, a reserve committed in a round is charged that round's losses without firing in it. The rule above (it neither fires nor is fired on that round) fixes it.

## 4. Officers command from the battle line

**Every officer stands in the line**, whatever their school, lift officers included. It is not a choice: there is no officer row in the Formation section, and no officer is ever on the wing or in the reserve. A contingent with nothing in its line has its officers with the van.

- **So an officer always commands.** Their battle effects apply as now: `lineofbattle`'s might in every exchange, `gunnery`'s multiplier on every salvo their side fires, `convoy`'s relief on a withdrawal, and `assault`'s troops at the landing.
- **And an officer is always at risk.** They fall when the line they stand in is destroyed, or with their contingent as now. Moving the battleships to the reserve does not take the officer with them: an officer is where the fighting is.
- **The lead officer** is unchanged: the senior officer of the largest contingent.

## 5. One menu of openings, for both sides

Today the attacker picks an approach (direct, flank, standoff) and the defender picks an answer (hold the line, guard the flanks, close the range). That split only made sense while the attacker alone could flank. Now both sides choose **from the same four**, blind and at once:

| opening | suits | what it does | what it meets well | what it meets badly |
|---|---|---|---|---|
| **direct** | a balanced fleet | the lines close in round 1; the side's line fires first in round 1 against a side that did not come direct (`COUNTER_EDGE`) | standoff: it closes the range, and its escorts fire first | flank: its reserve and transports are open to the wing |
| **flank** | escorts and boats | a wing goes round (§3) | direct: the wing lands unmet | guard: the wing is intercepted, and the line it left is thinner |
| **standoff** | battleships | round 1 is fought at long range: only battleships fire, and only at battleships and escorts in the van | flank: the wing arrives into a line that has already fired a round | direct: the range is closed at once |
| **guard flanks** | escorts | the side's escorts are posted to the flanks (§3) | flank | direct and standoff: the van it emptied is less screened |

- **Both sides standing off**: round 1 is a long-range exchange between battle lines.
- **Both sides flanking**: the wings meet each other in round 2 (§2).
- **Both sides direct**: neither line fires first.
- **Both sides guarding**: the escorts stand on the flanks and nothing comes round; the lines close in round 2 with their vans emptied.

The reserve is the same for both: the way to react once both openings are revealed.

**What stays different between the sides** is what each is fighting for, not what it may choose. The defender has the garrison and the world behind its line and holds the orbit if nobody breaks; the attacker brings the lift and decides whether to land. The battle screen's opening stop shows the same four choices to whichever side the player commands.

## 6. Battles the player is not in

Every other battle stays a **single roll** (`exchangeOnce`): no rounds, no stops, no choices. But it should **approximate the elements of the full battle**, so a class is worth the same whether the player is in the fight or not, and the bots build the fleets the rules reward. Each element folds into the one exchange as an expected value:

| element of the round battle | in the single roll |
|---|---|
| the opening | each side's opening is drawn from one set of doctrine weights over the four (replacing `policyApproach` and `policyAnswer`, still seeded); the matchup between the two, and how well each side's fleet suits its opening, tilts the exchange by the average edge it gives over the rounds |
| armour | battleships count for more against gun fire: the loss each side takes is charged with battleships needing more gun fire to sink, and torpedo tonnage sinking them outright |
| the torpedo salvo past what is left of the screen | the salvo goes past the screen as it would stand in the round the policy fires it, not as it stands before the battle |
| interception | escorts destroy part of the incoming salvo before it lands |
| the flank and the reserve | a flanking side's wing hits past the screen unless the other side guarded, at the average a met and an unmet flank give |
| the pursuit | the withdrawal loss is scaled by the escorts each side has left |
| officers | as now: always in the line, always commanding |

**The target** is that, for the same two fleets with the bots' policy choices on both sides, the single roll and the rounds give the same outcome distribution: who holds the orbit, and what each side loses. `scripts/calibrate-rounds.mjs` already measures this; its drift is the number to minimise, and the harness boards must still pass `tests/balance.test.ts`.

## 7. Measuring it

Every constant above is swept, not chosen, in the rounds mode of `pnpm fleetlab`:

- **Each class wins its own fight.** At equal credits, a fleet heavy in each class beats the fleet heavy in the class it is meant to beat, in rounds.
- **The best fleet is mixed.** The best attacker and defender carry all three classes, and beat any one- or two-class fleet by a margin.
- **The opening matters.** A good matchup instead of a bad one moves the outcome by at least `OPENING_TARGET` (say ten points of losses), for either side, and the opening a fleet should pick depends on what it brought.
- **A reserve pays sometimes.** Against a side that flanks a third of the time, a side with a reserve of each class does better than one without, and worse than one that guessed right. Measured for attacker and defender alike.
- **Default choices** still land inside the single exchange's outcome bands (`scripts/calibrate-rounds.mjs`).

The bots need rules for each before the harness can see any of it: an opening chosen by composition, a wing and a reserve kept and committed (boats when the enemy screen is spent, the rest when a flank shows), on both sides. A choice nobody makes is a choice nobody has measured. These are the choices the player's opponent makes in the rounds, and the choices the single roll averages over.

## Baseline: today's rules, measured (phase 1)

`pnpm fleetlab --rounds` (`src/fleetlab-rounds.ts`) fights every battle through the reducer, in rounds, with both sides' choices set by `CombatInput.measure` and doctrine filling the rest, sixty rolls a cell, over a world the holder can fall back to. What it found on 2026-12-11, before any class changes:

**1. Each class does not win its own fight.** At 1800 credits each, attacker rows, defender columns, the share of battles the attacker won the orbit:

| | line | screen | strike | balanced |
|---|---|---|---|---|
| **line** | 22% | 78% | 100% | 97% |
| **screen** | 0% | 0% | 100% | 50% |
| **strike** | 0% | 0% | 72% | 0% |
| **balanced** | 0% | 5% | 100% | 48% |

The battleship fleet beats everything, the escort fleet beats the boat fleet, and the boat fleet beats nothing, not even the line it is meant to answer (it loses 42 points of the margin to it). There is no triangle: there is a ladder with the line at the top.

**2. The opening barely matters.** Over three pairings, the right answer is worth 0–5 points of margin against a blind guess, and the widest gap between two answers is under 8 points, with one exception: a boat fleet standing off against a line loses 32 points when the line closes the range, because its standoff is its only good round. A **flank is worth exactly nothing**: every answer gives the same result, because the defender breaks off or is broken in round 1, before the wing arrives in round 2.

**3. A reserve does not pay.** Holding a class back, committed on seeing a flank, later, or never:

- A defender's reserve of battleships leaves only the light classes engaged; it breaks off at once and the reserve escapes whole. It loses the world every time, for 14–19% of its fleet.
- A reserve of escorts or of boats changes the margin by a few points either way and never matches the right answer.
- An attacker's reserve of battleships breaks off at once and takes nothing; of escorts, it takes the world 40% of the time instead of 76%.

**4. The single roll and the rounds disagree most at the ends.** With doctrine on both sides, a 1.5:1 to 3:1 attacker takes the world 38–80% of the time in one exchange and every time in rounds; a 1:2 attacker loses 42–67% of its weight in one exchange and 74–79% in rounds. Summed drift over the fourteen cases: **8.10**. This is the number §6 sets out to bring down.

### After phase 2: the salvo when engaged

Measured the same way once each side's boats fire one salvo the round they are engaged, before a side can break off that round:

- **Timing pays.** An attacker holding its boats back and committing them in round 2 takes the world 78% of the time, against 71% with every class engaged: the first time a reserve has beaten going all in. Held back and never committed, 36%.
- **The boat fleet is weaker than before**, now that it fires once and not again in a standoff's range round: it loses 53 points of margin to the line (42 before) and wins its own mirror 22% of the time (72%). Its whole fire lands in round 1 into a full screen, then it breaks off on weight. Armour (phase 4) and the screen's interception (phase 3) are what are meant to give it its fight; this phase only moves when it fires.
- **A flank is still worth nothing**: the side the wing is coming for breaks off or is broken before round 2.
- **Parity** does not move (8.10): the calibration cases carry no boats.

## 8. Phases

1. **Measure first.** Built: `pnpm fleetlab --rounds`, and the baseline above.
2. **The torpedo boat:** built (journal version 43). A salvo the round the boats are engaged, past the screen as it stands then.
3. **The escort:** interception, the flank and the pursuit.
4. **The battleship:** damage within the battle, holding the orbit at round 3, and the standoff.
5. **One menu of openings, the wing and the reserve, on both sides:** the four openings for attacker and defender alike, meeting a flank by class, the round spent moving up, and the commit bug.
6. **Officers in the line.**
7. **The bots' choices**, then the single roll's approximations (§6), calibrated against the rounds.

Each phase is pinned to a journal version (43 onward), so a battle fought before it replays as it was fought.
