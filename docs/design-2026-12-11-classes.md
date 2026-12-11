# The three fighting classes, in a battle fought in rounds

**Status:** design, not built. Follows `docs/design-2026-12-07-combat.md`, whose phases 1–4 are built (journal version 42).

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

## 1. A job for each class

| | battleship (the line) | escort (the screen) | torpedo boat (the strike) |
|---|---|---|---|
| **what it is for** | endurance and armour | speed | timing |
| **in the rounds** | the only class that fires every round at full weight; ordinary fire is less effective against it; it is what holds the orbit when round 3 ends | screens the line, flanks, runs down a side that breaks, covers its own side's retreat, intercepts salvos | one salvo a battle, fired the round the boats are committed, past whatever is left of the enemy screen |
| **beats** | escorts, in a sustained exchange | torpedo boats: it intercepts their salvo and hunts the boats | battleships: armour does not stop a torpedo |
| **loses to** | torpedo boats | battleships | escorts |

A triangle, but one that plays out over the rounds rather than in a single sum. A fleet of one class has an answer it cannot meet, and the best fleet is a mix whose parts are used at the right moment.

### The battleship: endurance and armour

- **Armour.** Of the gun fire that lands on battleships, `ARMOUR` (sweep 0.25–0.5) is turned aside. A torpedo salvo is not. This is what makes the line the thing that lasts to round 3, and what makes the boat its answer.
- **It holds the orbit.** After `MAX_ROUNDS`, if neither side has broken, the side with the greater line weight (battleships engaged) holds the orbit, and may land if it is the attacker. Today a stalemate lands nobody. A battle a battleship fleet grinds out to the end is now a battle it can win.
- **It is slow.** A battleship cannot stand on the wing. A flank is made by the light classes, so choosing to flank is choosing to send the light classes round.

**Open:** armour as a discount (above) or as damage within the battle, where a battleship is hurt before it is destroyed (firing at half while hurt) and is whole again after the battle. The second gives the rounds more texture and still keeps no state between battles. The discount is simpler and is the first thing to sweep.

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
| **wing** | cannot stand here | flanks: arrives round 2 behind the van | flanks: salvo in round 2, past the screen |
| **reserve** | the heavy counterpunch (§3) | the interceptor and rearguard (§3) | the salvo held for its moment |

The reserve stops being a place warships go to waste, because each class does something different from it.

## 3. The flank, and the reserve that meets it

A flank has to threaten something real, or nobody needs to meet it.

**An unmet flank.** The wing arrives in round 2 behind the van:
- its boats' salvo is fired past the screen entirely, at the line (`pastScreen` is 1);
- its escorts fire at the reserve and the transports, which are no longer safe behind the line;
- for that round the defender's van does not take its `VAN_SHARE` of the wing's fire.

**Meeting it.** There are two ways, and they cost different things:

1. **Guard the flanks** (the defender's answer, chosen blind before round 1). The defender's escorts are posted to the flank: they intercept the wing's salvo and meet its escorts. It costs those escorts' place in the van, so a direct assault finds the line less screened.
2. **A reserve committed when the flank shows.** The opening is revealed before round 1's orders, so a defender who guessed wrong can commit its reserve in round 1 to meet a wing arriving in round 2. What it does depends on what it is:
   - **battleships** crush the wing. A wing of escorts and boats cannot stand against the line it was not meant to meet: the reserve's battleships fire on the wing alone that round, with the wing taking the whole of it, and the flank becomes a trap;
   - **escorts** intercept the wing's salvo, as a guarded flank would, and fight its escorts;
   - **boats** fire their salvo into the wing, which has no screen of its own.

**What a reserve costs** is its guns until it is committed, and the round it is committed in, which it spends moving up (it answers the flank at once, but fires on the main line and is fired on only from the next round). If the attacker came straight in, a reserve of battleships sat out round 1. So a reserve is a hedge with a price: guarding the flanks commits to a flank in advance, and a reserve covers one without guessing, at the cost of guns if nobody comes round.

**And it exploits.** An attacker that flanks has thinned its main line to do it. A reserve of battleships committed into the line in round 2 or 3 meets that thinner line fresh.

**The commit bug.** As built, a reserve committed in a round is charged that round's losses without firing in it. The rule above (it neither fires nor is fired on that round) fixes it.

## 4. Officers command from the battle line

An officer rides with a fleet, and now stands in a position: **where their fleet's flagship stands**, the heaviest armed class of the fleet they command (battleships if it has any). The Formation section gets a row for each officer, defaulting to the flagship's band, and the player may set them in any band where their fleet has an armed class.

- **An officer affects the battle only while engaged**: in the van or the line, on the wing once it has arrived, or in the reserve once it is committed. Until then their battle effect does nothing:
  - `lineofbattle` adds its might to the side only while engaged;
  - `gunnery` multiplies a salvo only if the officer is engaged when it is fired;
  - `convoy` relieves the withdrawal only if engaged when the side breaks off.
- **An officer in an uncommitted reserve is safe.** They fall only if what they stand with is destroyed, as now; a reserve that leaves whole on a withdrawal takes them with it.
- **The lead officer** is still the senior officer of the largest contingent, but read among the officers engaged that round. If the lead officer is in reserve, the next engaged officer leads; if none is engaged, nobody does.
- **`assault`** acts at the landing, which is not fought in a band. **Open:** whether an assault officer must be with the lift (the reserve, usually) or in the line when the orbit is won.
- The bots, and every power the player does not command, put their officers in the line.

## 5. The openings, recast by composition

With the classes doing different things, each opening suits a fleet, so the blind guess between them is a real read of the enemy's fleet:

| approach | suits | what it does | its answer |
|---|---|---|---|
| **direct** | a balanced fleet | the lines close in round 1 | **hold the line**: the defender's line fires first in round 1 (`COUNTER_EDGE`) |
| **flank** | escorts and boats | §3 | **guard the flanks**: §3 |
| **standoff** | battleships | round 1 is fought at long range: only battleships fire, and only at battleships and escorts in the van | **close the range**: the defender's escorts run in; round 1 is an ordinary exchange, with the defender's escorts firing first |

Standoff changes most: today it is an extra round of torpedo salvos, and it becomes the battleship fleet's opening.

## 6. Battles the player is not in

Every other battle is still `exchangeOnce`, the single exchange, and the harness boards and `pnpm fleetlab` are measured against it. Two choices:

1. **Keep `exchangeOnce` as it is**, and calibrate the rounds so a player who never touches a control fights the battles the AI fights (the rule in the combat design's §4). The class jobs exist only in the player's battles.
2. **Give `exchangeOnce` compressed versions** of the class jobs (armour, interception, pursuit), so a class means the same thing in every battle.

**Recommended: 1 first, then 2 if the fleetlab shows the classes valued differently in the two.** A class whose worth depends on whether the player is in the battle is a class the bots build wrongly.

## 7. Measuring it

Every constant above is swept, not chosen, in the rounds mode of `pnpm fleetlab`:

- **Each class wins its own fight.** At equal credits, a fleet heavy in each class beats the fleet heavy in the class it is meant to beat, in rounds.
- **The best fleet is mixed.** The best attacker and defender carry all three classes, and beat any one- or two-class fleet by a margin.
- **The opening matters.** The right answer instead of a blind one moves the outcome by at least `OPENING_TARGET` (say ten points of losses), and the approach a fleet should pick depends on what it brought.
- **A reserve pays sometimes.** Against an attacker that flanks a third of the time, a defender with a reserve of each class does better than one without, and worse than one that guessed right.
- **Officers matter where they stand.** An officer in reserve changes nothing until committed.
- **Default choices** still land inside the single exchange's outcome bands (`scripts/calibrate-rounds.mjs`).

The bots need rules for each before the harness can see any of it: an approach chosen by composition, a reserve kept and committed (boats when the enemy screen is spent, the rest when a flank shows), and officers in the line. A choice nobody makes is a choice nobody has measured.

## 8. Phases

1. **Measure first.** A rounds mode for `pnpm fleetlab` that can sweep compositions, openings and reserves against each other, with the current rules, so every later step is compared against today.
2. **The torpedo boat:** a salvo the round the boats are engaged, past the screen as it stands then.
3. **The escort:** interception, the flank and the pursuit.
4. **The battleship:** armour, holding the orbit at round 3, and the standoff.
5. **The reserve:** meeting a flank by class, the round spent moving up, and the commit bug.
6. **Officers in their band**, with the Formation row.
7. **The bots**, then the calibration against the single exchange, then §6's decision.

Each phase is pinned to a journal version (43 onward), so a battle fought before it replays as it was fought.

## Open

- Armour as a discount, or as damage within the battle (§1).
- Where an `assault` officer must stand (§4).
- Whether `exchangeOnce` takes on the class jobs (§6).
- Whether the defender also gets a wing, to counter-flank.
