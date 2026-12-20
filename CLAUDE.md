# Pax Galactica

An LLM-driven grand strategy campaign in a lawless outer rim, played in a
browser on localhost. The model narrates and decides; a pure reducer is the only
thing that changes the world.

```bash
./start         # clone-to-playing: Node check, install, sign-in, launch
```

or by hand:

```bash
pnpm install
pnpm login      # once — Claude Pro/Max subscription sign-in
pnpm auth       # confirm it worked (makes one real call)
pnpm play:web   # build, serve on 127.0.0.1:4173, open the browser
```

No subscription? Skip `pnpm login`: the browser opens on a settings screen
that takes an **Anthropic API key or an OpenRouter key** instead — see
"Paying with a key" below. An installed copy (`pnpm pack`, then
`npx paxgalactica`) runs with no clone and no pnpm.

Or in a container (stateless; see `docs/cloud-run.md`):

```bash
docker build -t paxgalactica . && docker run -p 8080:8080 -e PORT=8080 paxgalactica
```

`./start` is POSIX `sh` rather than Node for one reason: the first check a new
clone needs is "is your Node new enough", and that cannot be written in Node.
Everything after it hands off to pnpm. A second toolchain (a Python venv, say)
would mean installing Python *and* Node *and* pnpm before running a Node app —
strictly more setup to solve a problem Node already solves.

| script | what it does |
|---|---|
| `pnpm play:web` | check auth (subscription only), build both halves, serve, open the browser |
| `pnpm serve` | server only, no browser — useful with `pnpm dev:web` |
| `pnpm dev:web` | Vite dev server with HMR, proxying `/api` to 4173 |
| `pnpm skins` | the skin studio — write a skin over Pax Galactica's words, checked as the game checks one; saves a draft to `skins/<id>.json` |
| `pnpm test` | the suite, with no network |
| `pnpm replay <name>` | rebuild a saved campaign from its journal, no model calls |
| `pnpm resume <file>` | verify an exported `.tar.gz`, install it, and serve it |
| `pnpm balance [turns]` | 5 doctrine bots vs the real reducer, no model calls |
| `pnpm perf [turns]` | where a long campaign's time goes — turn loop, save, payload size |
| `pnpm trace <campaign> [other]` | where a played campaign's MODEL time went — per call kind and phase, from `saves/<name>.trace.jsonl`; two names compare runs; `--perfetto` draws a waterfall |
| `pnpm fleetlab [atk] [def]` | which fleet composition wins, at equal credits |
| `pnpm fleetlab --rounds` | the battle in rounds: does each class win its fight, does the opening matter, does a reserve pay, and does the single roll agree |
| `pnpm doctor` | full setup check — runtime, deps, binary, auth, port |
| `node scripts/render-art.mjs [dir]` | every pixel-art scene, world and ship stencil as PNG at 1× and 6×, with a contact sheet, into `dist/art/` (after `pnpm -s build`) — how art is put in front of the user for approval; `tests/art-snapshot.test.ts` pins every approved picture pixel for pixel |
| `pnpm app:macos` | build `dist-app/Pax Galactica.app`: the packed game, the official Node runtime and the Claude binary in one Mac app that starts the server and opens the browser, and stops it on Quit. Saves go to `~/.paxgalactica/saves`, the log to `~/Library/Logs/Pax Galactica.log`. The icon is drawn by `scripts/draw-app-icon.mjs` from the game's own sprites |
| `node scripts/bughunt-scan.mjs <campaign>` | the mechanical half of a bug hunt: replays a played campaign and lists raw ids, bad plurals, spliced sentences, rejections by code, double payments, drift charged on an act, failed model calls — each with its turn and evidence |
| `node scripts/bughunt-gate.mjs [--record]` | what a bug-hunt round must pass before it is pushed: the three typechecks, the suite, and every `saves/bughunt*` replaying with no more rejections than the recorded baseline and every state machine keeping its rules at every step (`watchMachines`) |
| `pnpm typecheck` / `typecheck:web` / `typecheck:tests` | the three tsconfigs — **Vite does not typecheck** |

**The bug-hunt loop** is the `bughunt` skill (`.claude/skills/bughunt/SKILL.md`):
play a short campaign through `scripts/pt.mjs --digest`, scan it, validate each
candidate with a failing test, fix, gate, push to the branch's open PR — and
stop on a round that finds nothing serious or minor, after five rounds or $20
of model spend, or at the first question only the user can answer.

> An earlier phase shipped an Ink terminal UI. It was retired: it could not run
> headless, so it could never be tested or driven by an agent. Everything below
> the UI layer is unchanged from that design.

---

## The central rule

**The model never rewrites state.** Every model call returns a narrative plus a
list of typed ops. Ops are Zod-validated and applied by `applyOps`, a pure
function. Anything invalid is rejected with a structured error, recorded in the
event log, and fed back to the model for one correction pass — never silently
dropped.

```
player action ──▶ resolution call ──▶ ops ──▶ applyOps ──▶ new state
                                              │
                                              └─ rejections ──▶ correction call
```

---

## Authentication

Three providers pay for the model calls (`src/model/provider.ts`): the
**subscription**, described in this section and still the default; an
**Anthropic API key**; and an **OpenRouter key**. The two keyed ones have their
own section below. Everything in this section is about the subscription, and
stays true for it.

The subscription runs on **Claude Pro/Max subscription auth** via the Claude
Agent SDK, which bundles its own Claude Code binary.

`pnpm login` runs **`claude setup-token`**, then stores the subscription token
it prints at `~/.paxgalactica/oauth-token` (mode 0600, outside the repo so it
cannot be committed). Every model call injects it as `CLAUDE_CODE_OAUTH_TOKEN`.

> **Why not `claude auth login`?** It stores its credential in the macOS
> keychain, and on some setups that write silently does nothing: the account
> profile lands in `~/.claude.json` but no credential is saved, so the binary
> reports "not logged in" forever with no visible error and nothing in the
> keychain. The token path is deterministic and keychain-independent.
>
> `CLAUDE_CODE_OAUTH_TOKEN` is **subscription** auth. Do not confuse it with
> `ANTHROPIC_API_KEY` / `ANTHROPIC_AUTH_TOKEN`, which bill an API account.

### API keys are stripped, not refused

`buildAuthEnv()` in `src/model/auth.ts` deletes `ANTHROPIC_API_KEY` and
`ANTHROPIC_AUTH_TOKEN` from the environment handed to the binary, and injects
the stored token. A key exported from a shell profile therefore cannot shadow
the subscription or cause surprise billing — so the game only *notes* it rather
than refusing to start. It used to be a fatal error, which made every fresh
terminal a puzzle for no safety benefit.

### Finding the bundled binary

`resolveClaudeBinary()` in `src/model/binary.ts` resolves in **two steps**:
first `@anthropic-ai/claude-agent-sdk`, then the platform package *from the
SDK's own location*. Under pnpm's strict `node_modules` layout the platform
package is a dependency of the SDK, not of this project, so resolving it
directly from the project root fails — and fails silently, which looks exactly
like being unauthenticated. `scripts/find-binary.mjs` mirrors this for the
standalone scripts.

### The binary runs in a folder of its own

Every model call, and the auth probe, starts the bundled binary, and it
inherited the server's working directory: `/` under the Mac app, the repo under
`pnpm play:web`. Claude Code looks around where it starts — project files, git,
memory files up the tree — and under the Mac app every read is attributed to
Pax Galactica, so macOS asked the player for access to folders the game never
uses, turn after turn. `binaryWorkDir` (`auth.ts`) gives it an empty folder
under the system's temporary directory instead. Not `~/.paxgalactica`, which
holds the keys and which the suite keeps pointed at a folder that must not
exist.

Two more things make macOS ask, and neither is code: an app run from inside
`~/Documents` reads its own files from a protected folder, and an ad hoc
signature changes on every `pnpm app:macos`, so macOS forgets what was allowed.
Run the app from `/Applications`.

### Startup guards (`src/preflight.ts`), in order

1. **API key present** — a printed note, not an abort, and only when the
   subscription is the chosen provider. See above.
2. **No usable credential** — **a warning, not an abort**, and the browser opens
   on the settings screen. It was an abort, and that inverted the moment a key
   could be entered in the browser: a server that will not start cannot show
   the screen it is entered on. The argument for checking at all survives
   intact, one layer down — `GameSession` refuses to start or resume a campaign
   (`not_authenticated`) until the provider is ready, so nobody is handed a
   campaign that fails every action. For the subscription, readiness is probed via
   `claude auth status --json` **using `buildAuthEnv()`**, i.e. exactly the
   environment the game will use. Probing with the ambient environment instead
   is how this once reported "ready" on the strength of an API key that the
   game then refused, looping the player between the auth check and launching.
   `loggedIn: true` is not sufficient — `authMethod: "api_key"` is rejected. If
   the probe itself fails the server starts anyway: the real model call will
   produce a truer error than a guess would.

There is no TTY check. Nothing in this project draws to a terminal.

Checking at startup matters. Without it the first sign of trouble is a failed
model call on your first action, which reads like a broken game rather than an
unfinished setup step.

### Paying with a key: the Anthropic API or OpenRouter

`docs/architecture.md` A.1, A.5 and A.6, built. Playtests no longer have to be
billed to the subscription, and a player without one can play.

**`Provider` is the seam.** `callStructured` used to call one `rawCall`, which
spawned the binary. It now calls `activeProvider().call(...)`, and the retry
budget, the Zod re-validation, the correction prompt, `stats`, the trace and
the raw-JSON prompt shape all stay above the line, identical whoever answers.
Three implementations: `subscriptionProvider` (the old `rawCall` body,
unchanged), `anthropicProvider` (the official `@anthropic-ai/sdk`, one request,
no agentic loop), and `openRouterProvider` (`fetch` to its OpenAI-compatible
chat endpoint — the one every model on OpenRouter speaks, which is the point of
choosing OpenRouter). Replay is untouched: the journal records ops, not
reasoning.

**Nothing chooses a paying provider by accident.** The choice is
`PAXGALACTICA_PROVIDER` or what the player picked on the settings screen, and
the default is the subscription. `ANTHROPIC_API_KEY` in a shell profile is read
by the `anthropic` provider *once it is chosen* (as is `OPENROUTER_API_KEY` by
OpenRouter) and never chooses it — the guarantee the subscription's key-stripping
exists for, kept. `buildAuthEnv`'s stripping is now a property of the
subscription provider alone.

**A key goes in and never comes out.** `POST /api/settings` takes it, checks
its shape per provider (`keyProblem` — an OAuth token pasted as an API key is
the commonest mistake, and it bills a different account), checks it against the
provider's free endpoint (`checkKey`: Anthropic's models list, OpenRouter's key
info), and stores it at `~/.paxgalactica/settings.json`, mode 0600, beside the
subscription token. A key the provider rejects is refused, not stored; one that
cannot be checked (offline) is stored with that said. No route returns a key —
`SettingsView` carries `sk-or-…4f2a` and where it came from, and a test asserts
the key is absent from every body. `PAXGALACTICA_HOME` moves the directory; the
suite points it at a directory that does not exist, so it can never read a
developer's keys.

**Tiers port with three corrections** (`API_TIERS`, `OPENROUTER_TIERS` in
`router.ts`, beside `TIERS`). `effort` is not sent to Haiku 4.5, which rejects
it; Haiku's "no thinking" is the parameter omitted, not `{type: 'disabled'}`;
and the API's Haiku id is `claude-haiku-4-5`, no date suffix. OpenRouter slugs
(`anthropic/claude-sonnet-5`, `anthropic/claude-haiku-4.5`) were read off its
live catalogue. `ROUTES` — which call goes to which tier — stays source for
every provider; which *model* serves a tier on a keyed provider is a setting,
because the right answer changes month to month and the player pays for it. An
override replaces the model and drops `effort`/`thinking`, since what Sonnet 5
accepts says nothing about what a model routed in its place will.

**Cost is computed** where the SDK used to report it: from tokens against
`pricing.ts` for Anthropic, and from OpenRouter's own `usage.cost` (what it
actually charged) with the table as fallback. The system prompt carries a cache
breakpoint on both — every call kind's system prompt is identical turn to turn,
and caching is the main cost lever once a call is billed per token — but only
on Anthropic models for OpenRouter. `cacheReadTok` in the trace says per call
whether OpenRouter passes the cached tier through, which A.1 left open. Each
trace record now carries `provider` and `model`.

**A spend cap, enforced in `callStructured`** — the one place every call passes
through. `PAXGALACTICA_SPEND_CAP` or the settings screen sets it, in dollars per
server process; once `stats.costUsd` reaches it no new attempt starts
(`SpendCapError`, `spend_cap`, HTTP 402) and the browser opens Settings. The
attempt that crosses the line still lands, because a call's cost is unknown
until it returns. The running total is in the top bar (`CampaignView.spend`).

**What is not verified live**: no call was made to either keyed provider while
building this. The request shapes are the SDK's types and the API reference,
and OpenRouter's from its documented chat schema; the tests pin those shapes
against fakes. Prompt caching through OpenRouter, and whether
`reasoning: {enabled: false}` turns Sonnet 5's adaptive thinking off there, are
the two things the first keyed playtest should read off its trace.

---

## World state

One JSON document, `WorldStateSchema` in `src/domain/state.ts`, Zod-validated on
load and save.

| Field | Shape |
|---|---|
| `factions[]` | `id`, `name`, `displayColor` (ANSI 256), `disposition` (factionId → −100..100), `credits`, `doctrine`, `stats`, `voice`, `warEthic`, `tradeEthic`, `redLines[]`, `compulsions[]`, `dissent`, `buildBias[]`, `title` — **no `fleetStrength`; it is derived from ships** |
| `systems[]` | `id`, `name`, `sector`, `coords {x,y}`, `controllerFactionId` (nullable = unaligned), `homeFactionId` (who held it at turn 0; nullable), `worldType`, `garrison`, `garrisonMax`, `strategicValue` 0–10, `hyperlaneEdges[]`, `ships` (factionId → count) |
| `pendingOrders[]` | `id`, `factionId`, `type`, `originId`, `targetId`, `durationTurns`, `progress`, `interruptible`, `onInterrupt`, `visibility[]`, `label`, `durationRationale`, `path[]`, `onComplete?`, `investedCredits` |
| `playerFactionId` | string |
| `turn` | integer — an abstract unit. There is no calendar, deliberately. |
| `eventLog[]` | `turn`, `kind`, `factionId`, `text` |

Hyperlanes are **undirected**. `buildAdjacency` unions both endpoints, so an
edge declared on one side only still works.

`onInterrupt` semantics:

- `cancel` — the work is lost entirely.
- `partial` — the work stops but banks what it achieved. A fleet halts where it
  is along its path; estimated work refunds the unspent portion.
- `persist` — the interruption is weathered and the order continues.

---

---

## Ability checks

The player can attempt anything, so the game needs one general way to price
"how likely is this to work". Five stats in `src/domain/checks.ts`, 1–20 on the
D&D curve with the classic modifier:

| stat | covers |
|---|---|
| `might` | fleets, guns, invasions, blockades |
| `guile` | spies, bribes, smuggling, forgery, assassination |
| `industry` | anything that must be built or supplied |
| `influence` | diplomacy, treaties, propaganda, client worlds |
| `resolve` | sieges endured, unrest suppressed, programmes not abandoned |

**The model does not decide whether an action succeeds** — but for a long time
it did, and the reason is worth keeping written down. The roll and the pricing
were one call: the prompt showed the d20 and *then* asked for a difficulty. A
DC chosen with the roll in hand is a verdict, not a difficulty. Any action
could be made to succeed by pricing it at 10 and fail by pricing it at 19, and
nothing in the code prevented it.

Resolution is therefore **three steps, in this order**:

1. **Arbitration** (`appraiseAction`, `prompts/appraisal.md`) — rules on
   admissibility and returns `{ stat, difficulty }`. It is **not told the
   roll**, which is the whole point of separating it.
2. **The roll**, in code: `rollD20`, then `resolveCheck` against
   **`effectiveStats`** — so dissent and hostile `stat_debuff`s actually reach
   the dice. They previously did not: resolution read the base stats, and a
   faction at 100 dissent rolled exactly as well as one whose institutions
   were behind it.
3. **Resolution** — handed the settled outcome and told to narrate it and emit
   ops that match. `OUTCOME_GUIDANCE` in `calls.ts` is the contract between the
   arithmetic and the story: a "failure" that quietly emits the ops the player
   wanted is not a failure.

Same discipline as duration: code owns the number, the prompt owns the
interpretation.

The roll is `rollD20(turn, salt)` — a hash of turn plus a per-action salt,
never `Math.random()`, so replay reproduces every roll exactly.

FNV-1a alone was not enough. Its multiplier is odd, so the low bits stay a
near-deterministic function of the input's low bits — and `% 20` reads exactly
those (20 = 4 × 5). An adversarial playtester found the consequence: padding an
action with **spaces**, which never touches the low five bits, reached only
{1, 5, 9, 13, 17} — five of twenty faces. Any odd-coded character searched all
twenty, so this was never a bias in ordinary play, but it made the die's
uniformity depend on the shape of the input rather than on the hash. A murmur3
finalizer now avalanches the result before anything takes it modulo: every
padding family reaches all 20 faces, and chi-square over 200k rolls is 13.6 on
19 df (uniform; >30.1 would fail at p=0.05). Outcomes
band into critical success / success / partial / failure / critical failure,
with natural 1s and 20s dominating; the partial band exists because most
interesting strategy outcomes are "yes, but".

Every check is written to the event log, so a campaign's luck is auditable.

## The arbiter: actions with no mechanic

The player can attempt anything, so they routinely attempt things the op
vocabulary cannot express — a dynastic marriage, an exclusive charter, a
hostage exchange. Step 1 above is a referee as well as a pricer. It answers
four questions: may this be attempted at all, what does it test, **does it
establish something lasting**, and **does it break one of the acting power's own
principles** (`breach` — see "Who rules on a breach" below).

`admissible: false` ends the action immediately: no roll, no ops, no
resolution call. It is reserved for actions that contradict something already
true, need something that is not there, or are impossible in the fiction —
*not* for "unlikely" (that is difficulty) and not for "out of character", which
is a `breach` ruling on the same call and answered differently: a red line
blocks, a compulsion is priced.

### Commitments are world state, not the arbiter's memory

`src/domain/arbitration.ts`. A commitment is a durable arrangement with no
other home: `{ kind, factionIds, text, exclusive, incomePerTurn }`, stored on
`WorldState`.

The arbiter **rules** that a dynastic marriage is exclusive. The reducer
**enforces** it: `establish_commitment` is rejected with `commitment_conflict`
when a bound faction already holds a live commitment of that `kind`. This is
the load-bearing split. The alternative — describe the history and trust the
model to stay consistent — would allow a marriage with the Nars on turn 3 and,
having forgotten, a second with Meridian on turn 4.

Verified live, with exactly that sequence:

```
turn 3  admissible: true   influence DC 13
        establishes: dynastic_marriage, exclusive
turn 4  admissible: false  "You are already bound by the exclusive dynastic
        marriage to the Ojjul Nar Combine (com-0-0). That marriage must be
        dissolved before you can enter another."
```

`kind` is a lower_snake_case slug because exclusivity is matched on that
string; an inconsistent slug would silently disable the mechanism, so the
schema rejects anything else.

### A declared commitment works by what the ruling named

`docs/design-2026-10-17-intent-ops.md` §5, journal version 25. The arbiter's
`establishes` names a `mechanism` before the roll: `income` (a figure every
turn) or `record` (nothing more). `commitmentsAsRuled` keeps only the
commitment the ruling named and stamps the mechanism on it; the reducer refuses
a ruled income left unwritten, and leaves out an unruled one with a note — in
the saved campaigns five declared commitments paid their own power an income
nobody ruled. **A `record` is no longer kept from a declaration at all**: it
binds nobody, and three playtest loops read one back as a contract the player
could not walk away from (`docs/audit-2026-10-19.md`, loop 15). A share or a contingency binds a second party, so neither
survives a declaration: an act that needs one is a negotiation. An accord's
commitment carries no mechanism and is held to its consent, as before.

### An arrangement can be worth money

Commitments were economically inert for their entire existence. The readers were
`conflictingCommitment` (exclusivity), `commitmentsOf` (the UI panel) and
`serializeCommitments` (the arbiter's prompt) — **`ledgerFor` never read them**,
so a `mining_operation` commitment appeared on screen, lowered future related
DCs via the accession ratchet, and paid nothing forever.

`incomePerTurn` is now read by `ledgerFor` as `commitmentFlow`: positive for a
charter or a smuggling operation, negative for tribute paid. Two bounds, because
a commitment is the easiest place in the game for a model to invent revenue:

- `MAX_COMMITMENT_INCOME` (25) per arrangement, **trimmed** rather than
  rejected — the arrangement is still real at a smaller number.
- A per-faction ceiling from `maxCommitmentIncomeFor`, derived from `influence`
  the way `maxAgentsFor` derives from guile: Meridian 50, the Nars 40, the Iron
  Vigil at the floor of 10. A trading authority runs charters; a military
  remnant does not. Costs are deliberately uncapped — nothing needs protecting
  from a faction agreeing to pay.
- **A declared charter pays from a world** (journal version 28): at most a
  quarter of what that world pays its power, and nothing once it is lost — see
  *"What code knows, code decides"* §7.

It is read where it is used rather than paid out each tick, for the same reason
agent effects are: a per-turn mutation would compound instead of recurring.

**And some deals are a rate, not a figure.** `incomePerTurn` is a fixed integer,
so *"a tenth of every prize you take"* had no honest number to write down — a
model asked for one correctly wrote zero, and the obligation was recorded, read
back to the player, and worth nothing. `Commitment.share` is the proportional
term: `{ of, percent, from, to }`, capped at `MAX_COMMITMENT_SHARE` (50%),
floored to whole credits, and directional — unlike `incomePerTurn`, which is one
scalar every bound party reads the same way and is the defect `debt.ts` exists
to escape.

`of` names a **lane flow** — `raided`, `tolls` or `routes` — and that choice
carries the whole design:

- **It cannot recurse.** All three come off `routeEarnings`, which settles the
  galaxy in one pass and does not read commitments, so pricing A's share never
  calls B's `ledgerFor`. A share of `net` has no fixed point at all once two
  powers hold shares of each other.
- **It cannot be a claim on money nobody earned.** A share is bounded by what
  the payer's lanes actually paid it, so a bad season pays nothing rather than
  paying a figure agreed in a good one — which is what a share is *for*, and
  precisely what an estimated `incomePerTurn` cannot do.

Read off the **raw** `routeEarnings` figure, before the free trader's openness
bonus and the monopolist's premium: those are doctrine paid to the holder for
being what it is, and a counterparty bargained for a slice of the lane rather
than a cut of somebody else's ethic. It also means both sides of one arrangement
are computed from the same number whichever one is asking.

Both parties must be bound by the commitment, so it cannot reach into the take
of a power that never signed. That one is **rejected** rather than trimmed —
there is no smaller version of *"and the Vigil pays for it"* that is still the
deal — while an over-large percentage is trimmed with a note, the same shape as
`MAX_COMMITMENT_INCOME`. And it sits outside that ceiling on purpose: the
ceiling bounds a figure a model *invented*, and this one is a percentage of
money already on the board.

**And an arrangement with no money in it is still worth something.** A
commitment carrying no `incomePerTurn` was entirely inert, and a playtest closed
five accords that each produced exactly one — `open_hand_pact`,
`imperial_recognition`, `debt_service_share`, `intelligence_notice`,
`intel_sharing_drajk`. A war subsidy, a tenth of all prizes and a standing
intelligence duty all became decoration, because any obligation without a
mechanical home silently becomes flavour.

The answer is not to stop recording them — the record is the useful part, and
the arbiter reads it — but to make the record bite. `COMMITMENT_GOODWILL` moves
disposition **between the bound parties, pairwise**, when one is established, and
takes it back when one is dissolved, which is what makes a commitment cost
something to have made. Only between the parties: unlike a treaty, a commitment
is not public business, so onlookers have no view. A one-party commitment — a
standing policy, a charter over your own space — binds nobody else and moves
nothing.

## Faction character

`factionId` values used to be historical — left alone when the display names
changed, on the reasoning that they are opaque internal keys and renaming them
would be a much bigger and riskier pass than changing what a player sees. The
first half of that was simply false. **Ids are not private.** They ship in the
`GET /api/campaign` payload, in every exported archive, in the orders panel's
own markup, in rejection messages and in the event log — so `hutt` displaying
as "Ojjul Nar Combine" did not hide the old name, it published it in five
places and let the display name argue with it.

The second half was true and is the reason it was worth doing early rather
than never: it touched 60 files and ~1,700 references. That cost only grows.

Ids and names now share a root, and a test pins it:

| `factionId` | display name |
|---|---|
| `meridian` | Meridian Trade Authority |
| `vigil` | Iron Vigil Remnant |
| `ojjul` | Ojjul Nar Combine |
| `freeworlds` | Arkane Free Worlds |
| `drajk` | Drajk Confederacy |

### The setting is its own, and the ids had to move for it to be

The map was named out of Star Wars — an Arkanis sector, a Sluis Verge, a Tion
Marches, a Kessel Fringe, with Ghorman, Byss, Nar Shalka and an Ord- prefix
inside them. Two faction ids were the same borrowing left in the machinery.
`tests/naming.test.ts` holds a denylist so none of it comes back, scoped to the
seed, the prompts and the client — the three places a name reaches a player.
`docs/` and this file are **not** policed, and cannot be: explaining why a name
was retired means naming it, which is exactly what the paragraph you are
reading does. Their references were rewritten anyway, so a backlog item still
points at a system that exists.

| was | is | why |
|---|---|---|
| Arkanis Drift (`ark-`) | **Arkane** Drift (`ark-`) | folded into the demonym the Free Worlds' voice already used — *the Arkane stands* — so no voice text changed and the prefix stayed put |
| Kessel Fringe (`kes-`) | **Ilvenn** Fringe (`ilv-`) | |
| Sluis Verge (`slu-`) | **Sekkar** Verge (`sek-`) | |
| Tion Marches (`tio-`) | **Torrek** Marches (`tor-`) | |

**The prefixes are not free.** `buildAdjacency` breaks BFS ties on **sorted
system ids**, so the alphabet is part of the map: the first assignment put
Ilvenn where Sekkar now is, which reordered `ark < kes < slu < tio` into
`ark < ilv < sek < tor` with positions 2 and 3 swapped, and equal-length trade
routes started preferring different hops. Four test files failed and none of
them was about names. Assigning the roots so the sorted order is *positionally
isomorphic* to the old one makes the graph provably unchanged — the balance
harness is byte-identical through turn 5, and route income is a pure function
of the graph.

**What the rename does move is the dice, and that is unavoidable.** The combat
salt is `combat:<system>:<turn>:<sorted combatant ids>`, so `drajk,ojjul`
hashes differently from `hutt,krayt`. Over 30 harness turns one battle goes the
other way and the Combine ends on five systems instead of six; everything
derived from the graph — tolls, raiding, lane shares, the 58/42 income mix — is
unchanged. There is no version of renaming a faction that leaves the rolls
alone, short of seeding battles on something other than who is in them.

A campaign saved before the rename names factions and systems that no longer
exist, so `applyOps` rejects every op in its journal and it will not load.
Nothing is done about that on purpose: `saves/` is gitignored and a save is a
local artifact of one machine, so a campaign that no longer opens is deleted
rather than migrated. A migration tool for it would be a permanent script
carrying a one-time rename, in the trust path of a file the game invites you to
hand back to it — the same argument that keeps the tar reader hand-rolled runs
the other way here, because this one has no ongoing job.

Five powers that should never be mistaken for one another. Each differs on four
axes at once, because a faction that differs only in its doctrine paragraph
sounds like every other faction the moment a conversation gets specific:

- **`voice`** — register, dialect, verbal habits. Fed verbatim into the
  diplomacy persona; the prompt's stated test is that a reply which could be
  pasted into another faction's mouth has failed.
- **`warEthic`** — `expansionist` · `defensive` · `opportunist` · `crusading` ·
  `profiteer`. Load-bearing, and one per faction. See "War ethics" below.
- **`tradeEthic`** — `free_trade` · `monopolist` · `extortionist` · `autarkic` ·
  `smuggler`. Load-bearing, and now **one per faction**: Meridian, the Iron
  Vigil, the Nars, Arkane, Drajk in that order.
- **`redLines[]`** — absolute refusals no incentive moves.
- **`buildBias[]`** — what it reaches for first, so pressure does not make every
  power build the same shipyard.

Stats are deliberately lopsided, and a test asserts no two factions share a
peak-stat/build-bias pairing — a power that is good at everything makes every
check the same check.

## Economy — income is per system, not per faction

`systemIncome()` in `state.ts` divides one world's take. Three cases, resolved
in order:

- **Wholly owned** — the controller holds it and no rival has ships present.
  The controller takes everything.
- **Contested** — a rival has ships in the system. The take splits by armed
  presence, with the holder keeping a **2× administrator's edge**, because
  occupying a world you do not administer yields less than administering it.
  Parking ships in a rival's system is therefore an economic act, not only a
  military one.
- **Guests do not contest.** A fleet present under `basing_rights` or
  `mutual_defense` takes nothing from presence — `isGuestOf` in `state.ts`.
  Income was previously blind to diplomacy, so an ally you had invited skimmed
  your worlds exactly as an invader would, which made the treaty harmful to
  sign. Worse: `mutual_defense` *dispatches* an ally's hulls into your system,
  so honouring a pact and losing ships for you ended with your rescuer taxing
  the world it had just saved.

  A guest is paid **by its treaty or not at all** — `incomeShares` comes off
  the top and is flagged `byTreaty`. One negotiated mechanism rather than two,
  and the arrangement is visible instead of emergent. The list is deliberately
  narrow: a `trade_accord` concerns lanes and a `non_aggression` pact is only a
  promise not to attack, so neither grants a right to sit in someone's orbit.
- **Neutral** — nobody controls it, so while nobody is there it pays
  **nobody**. A faction that parks ships over an unaligned world does collect,
  without owning it and without fighting its garrison: occupying is cheaper
  than conquering and buys no possession. Income also reaches a faction through
  a treaty naming them.

Treaty `incomeShares` come off the top before any of that, capped so a system
can never pay out more than it is worth.

### A world is worth what it is, and costs what it was

Two facts about a world beyond its income, and both were latent in data the game
already carried.

**`worldType` reaches faction stats.** It shipped with the pixel-art system
views and had exactly one reader — `WorldSprite` in the client — so the map told
a player what a world looked like and nothing about what taking it was worth.
`WORLD_TYPE_STAT` maps each kind to one stat (arid → might, earthnight → guile,
industrialmoon and gasgiant → industry, earthlike → influence, ice and oceanic →
resolve), `terrainBonus` counts what a power holds, and `effectiveStats` adds it.

**Keyed on the type rather than on the world**, because a type modifier is
legible from the map itself: you can see what a world is, so you can see what it
buys, and nothing has to be looked up. A per-world modifier is richer and costs
25 seed entries plus somewhere to display them.

**Two worlds for the first point, and that is the whole shape of it.** At a
threshold of one, every power opens with a point on three or four stats —
measured on the seed — and a modifier everybody has is inflation rather than a
modifier. At two, the opening board grants exactly three points in total
(Meridian +1 industry, Drajk +1 industry and +1 resolve) and every further one
has to be taken from somebody. Thresholds rise (2/4/6) and the bonus caps at
**3**, because a per-world bonus summed over territory is unbounded in principle
and `MAX_DISSENT_PENALTY` is 8 on the same 1–20 scale. Applied *before* dissent,
so good ground offsets a bad leader rather than vanishing under the floor, and
clamped at 20 because that is the top of the curve every modifier is read off.

**And ground that was never yours costs something to keep.** `homeFactionId` is
written once by the seed and never again; `ledgerFor` charges `OCCUPATION_COST`
of what each foreign world actually pays its holder. The economy already
asserted this from the other direction — a holder gets a **2× administrator's
edge** over a rival in orbit, on the stated grounds that occupying a world you
do not administer yields less — and this is the matching cost. Until it existed,
a conquered world paid its conqueror exactly what it had paid the state it was
taken from, forever.

A **fraction of the world's own income** rather than a flat figure, so it scales
with the board and needs no per-era tuning: a rich world is harder to hold down
than a poor one, which is the fact the mechanic is about. It is also bounded by
that income, so **a conquest is worth less, never negative** — and a world whose
previous owner still has a fleet in orbit pays its new holder almost nothing, so
occupying it costs almost nothing. Holding a contested world is its own
punishment; this does not pile on top of one.

Three cases are decided rather than left to fall out:

- **An unaligned world is nobody's** (`homeFactionId: null` in the seed), so
  taking neutral ground is free. There is no displaced administration to resent
  you, and settling unclaimed space is not the same undertaking as holding down
  a conquered rival.
- **A ceded world carries it too.** The cost is about administering a population
  whose institutions are not yours, which is equally true however the paper was
  signed — and the alternative puts a free bypass one treaty away, so the
  mechanic would only tax players who had not noticed.
- **A save written before the field existed** parses every world to `null` and
  carries no occupation at all, replaying as the game it was actually played as.
  The same choice `CompulsionSchema` and `Faction.title` made, and the reason
  the default has to be the inert value rather than a guess at the controller.

**`OCCUPATION_COST` was swept, not chosen**, and the response is a cliff — the
shape `MONOPOLY_BONUS` also turned out to have, because the outcome hangs on one
discrete question. At 0.10, 0.15 and 0.20 the board is the historical
3/6/5/4/4; at **0.25** the Vigil's late conquest of `tor-1` never happens at
all, because a power holding foreign ground is poor enough that its fleet stops
growing. That is the mechanic working and it is still too much — *territory
changes through turn 24* is a measured property of this galaxy, and a standing
cost that **ends** conquest rather than pricing it has overshot. 0.15 is taken
from the middle of the flat region rather than the 0.20 that also passes, on the
same margin argument.

Measured separately, which is worth recording: **the stat bonuses move the
harness not at all** (board identical with occupation switched off), so the
entire territorial effect is the occupation cost.

### An occupied homeland rallies

Item 123, and resolve's first active reader. For its whole life resolve was
read in exactly two places, both as the **defending** half of a guile contest —
an operative's success chance on your worlds, how many of your crews a rival
can turn — so a resolute power was hard to infiltrate and did nothing with it.

`rallyBonus` in `state.ts`: each home world held by somebody else lifts
**might, guile, industry and influence**, by `floor(share lost × resolve ×
RALLY_PER_RESOLVE)`, capped at `RALLY_CAP` (3). `effectiveStats` applies it, so
it reaches every check, battle, yard, operative contest and the commitment
ceiling with no further wiring.

**It pays off on the back foot, which is the design.** Every clause of
resolve's description — sieges endured, unrest suppressed, programmes not
abandoned — is about enduring, so its active lever is a brake on whoever is
losing rather than an accelerator for whoever is ahead. It limits itself: a
power that rallies and retakes its ground loses the rally as it does.

Four decisions, each against a way it could have gone wrong:

- **Measured against a power's own home ground, not its size.**
  `homeFactionId` already records who held each world at turn 0 and every power
  opens with four — the Confederacy with five from journal version 38 — so the
  deficit moves in quarters (fifths for Drajk) and needs no new state. An absolute measure would buff Drajk (small by design) and the
  Combine (few worlds, much paper) forever for being what they are.
- **Resolve sizes it and is excluded from it**, so it cannot feed itself. The
  Vigil at 17 reaches the cap at half its homeland gone; Meridian at 9 needs two
  worlds lost for its first point, which keeps the weakness the seed gives it.
- **After terrain, the officer and fixtures, before dissent** — it reads the
  resolve those left, and an occupied homeland can offset a bad leader rather
  than vanishing under the floor. Clamped at 20.
- **Not pinned to a journal version.** `effectiveStats` takes no legacy rules,
  and threading a flag through every caller was judged not worth it; journals
  in which a power lost a home world replay differently, and that was accepted.

**Measured, and the harness is nearly blind to it** — the same finding as the
terrain bonus. Swept over step × cap (0.2–0.6 × 2–3) for 30 and 100 bot turns,
the board is 6/6/5/6/2 and territory last changes on turn 22 at **every**
setting, rally or none. It does fire — Drajk rallies for 14 of 30 turns (84 of
100) at up to +3, and Meridian joins from a step of 0.5 — and it lifts the
poorest power's 100-turn net from −102 to −88. What it cannot do in the harness
is turn a war, because the bots choose targets by line strength and read no
stat at all; a rallying bot never leans into its rally. The comeback it is for
is a **played** one, and 0.4 × 3 is taken because it keeps Meridian at resolve 9
out of the rally at one home world lost while the Vigil reaches the cap at two.
`pnpm balance 30` and `pnpm fleetlab` are unchanged. It moves 7 of the 12 saved
campaigns on replay, all of it the rally.

**And then the bots learned to read their might, and the rally turned a war.**
See *"a doctrine reads its own might"*: once a bot sizes an attack at the odds
the battle uses, a power the rally has lifted strikes with less. At 100 turns
without events, rally off reads **5/9/5/6/0** — the Vigil runs to nine worlds
and the Confederacy is wiped out — and rally on reads **6/6/6/6/1**. That is
the brake on whoever is winning the principle asked for, measured rather than
argued. At 30 turns the board is the same either way.

**The obvious lever was rejected, and the reason is the lesson.** *Unrest
suppressed* reads naturally as a cheaper `OCCUPATION_COST` for a resolute
holder — and it lands almost wholly on the Iron Vigil, the one power pairing
high resolve with a conquering doctrine and the best might on the board, while
Arkane (resolve 19, `defensive`) never occupies anything and Meridian (the
`expansionist`) would pay more. Cheaper holding is more net, more hulls, more
conquest: an accelerator for whoever is winning, the shape the principle rules
out.

### A span of control

`spanOfControl` in `state.ts`, borrowed from *Terra Invicta*'s control cap and
*EU4*'s overextension: a soft cap, where going over costs more each turn rather
than forbidding the expansion. A power governs `SPAN_BASE` (5) plus its influence
modifier worlds — **never fewer than its homeland** — and every world held past
that adds `SPAN_DISSENT_PER_WORLD` (1) to its dissent a turn. `OCCUPATION_COST`
charges for *whose* ground it is; this charges for *how much*, and it reads
influence, which nothing on the attacking side read before.

**Influence before dissent** (`effectiveStats(..., { dissent: false })`), because
the alternative is a spiral: dissent costs influence, a smaller span costs
dissent. The homeland floor exists because the Vigil, at influence 6, would
otherwise open the campaign paying for ground it has always held. Opening spans:
Meridian 9, the Combine 8, Arkane 5, the Vigil and Drajk 4 — every power exactly
at or inside its span.

**Swept, and a base of 6 is the trap.** It never fires in the harness — nobody
holds more than six worlds — and the harness would report that as a clean pass
while the mechanic did nothing, the failure the first veterancy thresholds had.
At 5 it fires for the Vigil alone on 17 of 30 turns, taking its dissent from 18
to 34 by turn 30, with the board unchanged at 30 and 100 turns. At 4 it reaches
Arkane and Drajk and moves the board. The player's span is served in
`CampaignView.effective.span`, for `effective.stats`'s reason. Pinned to
`JOURNAL_VERSION` 12 (`LegacyRules.spanOfControl`).

### Worlds with a view of their own: courting, holding down, rising

`src/domain/regard.ts`, `docs/design-2026-10-06-standing.md`. Every world
keeps a **standing** with every power (`StarSystem.regard`, −100 to 100), and
one rule reads it both ways:

- **A world stays with its holder while it is content** (standing
  `CONTENT_REGARD`, 20, or better) **or held down** — the holder's warships over
  it, in battleship-equivalents, at least strategic value × (20 − standing) /
  100. A fresh conquest of a value-5 world needs 4.
- **One that is neither is restless.** Its garrison does not regrow and
  deserts by the shortfall each turn, and with none left it **secedes**: it
  answers to nobody, the rising becomes its militia, and the holder's ships and
  officers there withdraw as a ceder's do (`secede` in the reducer).
- **An independent world joins** the power it regards at `JOIN_REGARD` (60) or
  better and `JOIN_LEAD` (20) clear of the next: a fourth way a world changes
  hands, after an arrival, a cession and unrest, and like them the reducer's
  alone. Its garrison stays and `homeFactionId` does not move, so a home world
  that rose and rejoins its own power is home again.

**Home ground is content; everything else is occupied.** Standing drifts a
tenth of the gap a turn toward a baseline — `HOME_REGARD` (+50) toward a
world's own power, `OCCUPIED_HOME_REGARD` (−30) toward a power holding someone
else's home, which never forgives on its own, and 0 otherwise. So the five
worlds that open unaligned are indifferent to whoever holds them, which is
short of content: holding one needs a warship or two, or a world won over.

**What moves it**, every source a mechanic that exists:

| | standing |
|---|---|
| its **want**, kept met: protection (warships over it, no raid on it), trade (freighters over it, lanes open) or peace (at war with nobody) | +8 a turn |
| its want landed once: development (`develop_system`) or arms (`fortify`) paid for there | +20 |
| an **envoy** — `court` on a `political_maneuver`, on a world you hold or an independent one you border or orbit | 5 a point (2 points, 40 credits) plus influence |
| taken by force | the conqueror to at most −60; liberation by its own power excepted |
| a battle fought over it | −15 to each attacker (taking station over it is not one) |
| an independent world conquered | −25 at every other independent world |
| a raid on it, by a power it can name | −10 a turn |
| a notorious power | −2 a turn |

**A want is read off the ground** (`WANT_OF_STAT`, keyed on `WORLD_TYPE_STAT`):
might wants arms, guile trade, industry development, influence peace, resolve
protection. Legible from the map, and nothing authored. A protection world is
pacified by the fleet that holds it down, and the cost of both is the same
squadron staying put.

**Resolve decides how much a warship holds down** — `HOLD_PER_RESOLVE` (0.125)
a modifier point, so the Iron Vigil and Arkane at +4 hold with two-thirds of
the fleet Meridian or the Combine needs. This is the lever item 123 rejected as
a cheaper `OCCUPATION_COST`, used differently: there it discounted an existing
cost almost wholly for the Vigil; here it softens a new one, which every power
pays more of than before and the Vigil the least extra. **Read before dissent**,
the cut `spanOfControl` makes for influence: the Vigil runs at 100 dissent from
about turn 60 in the harness whatever this does, and read after dissent its
warships held down less than anybody's.

**`OCCUPATION_COST` is unchanged**, keyed on `homeFactionId`: it prices
institutions, not mood, and was tuned on a cliff. A conquered neutral world
still pays none; what it costs now is the force to hold it.

**The unrest event became the spark of the same rising.** It is eligible on any
world not content with its holder, where it was any world never the holder's
own, and its slip goes through `secede`.

**The bots.** `hold` (every power) masses warships onto a world falling short,
with `BOT_HOLD_MARGIN` over, because the need moves inside the tick. `court`
— the courting war ethics, `COURTING_ETHICS`: expansionist, defensive,
profiteer — sends one envoy at a time and stations what the world wants, and
every power courts its own home worlds that have risen. Those ethics no longer
storm ground that was never anybody's home, nor a world that chose a rival
(measured: Arkane lost Sennex to Meridian's envoys on turn 4 and stormed it on
turn 5), and a **defensive** power storms nobody else's home, since it would be
hated for as long as it held it. A bot leaves a courtship it is losing
(`BOT_RIVAL_SUITOR`): two powers courting one world climb to the cap together
and it never joins either. And `holdable` keeps any bot from storming a world
that would hate it past what the storming fleet could hold — the Vigil retook
Torrek Anchorage thirteen times in twenty-five turns before it existed.

**Incitement gives the defensive ethic its job.** With courting taking the
neutral worlds and the defensive rule taking Tulgarn off its list, Arkane's last
order touching territory came on turn 12 and its massing fell from 60 moves in
100 turns to none. Its doctrine's last clause — *"make occupation cost more
than it is worth"* — is now an operative mission: `incitement`, effect
`incite`, 80 credits and sabotage's exposure, takes `perTurn` (1–5) off a
world's regard for its holder each turn it succeeds, on any world another power
holds, where worlds keep a view; refused before the price otherwise.

**A homeland is far harder to stir than an occupation** (`counterIntelAt`).
On a power's own home ground the operative is contested against the resolve
that power **started** with — its base sheet, which dissent, debuffs and
terrain do not reach — plus `HOME_GROUND_DEFENCE` (4), where everywhere else it
is the holder's effective resolve. So the Vigil's and Arkane's homelands are
near the 5% floor for anybody but the Combine, while Meridian's, at a founding
resolve of 9, falls to the Combine's spies 86% of the time: its stated
weakness, now one a rival can work. Home ground still opens at +50, so it takes
a sustained, successful campaign to bring a homeland below content. This
replaces the design's first decision, that nothing short of conquest could. The holder is told its world
is being stirred and not by whom. The `incite` bot rule sends one, for the
defensive ethic alone, at a world held down by force — its own lost ground
first, then the world nearest rising, never against a power it is on good
terms with outside a war.

Measured over the four boards: Arkane keeps an inciter at Torrek Anchorage, the
one world in the harness held by force, for 13 turns of 30 and 37 of 100 (2 and
37 without events), and the Vigil catches 3 to 8 of them — its resolve is the
best defence on the board, and every capture is a counter-intelligence sweep.
While one works Torrek's standing with the Vigil runs about 9 lower and the
force it needs about 0.6 battleship-equivalents higher; the Vigil holds it
with 6 to 8, so it never goes restless and no board moves. At 5 a turn instead
of the bot's 3, one restless turn in four runs. What it buys in a played
campaign is pressure on whoever conquers, which the bots do little of.

**Measured.** Before, the five neutral worlds fell to conquest by turn 3 and the
board was 6/5/5/5/4 at 30 and 100 turns, with events and without. Now all five
**join** — Sennex and Ithaal Meridian, Vosk Marker and Var Hollow the Combine,
Neth Arkane, by turn 12 — and the board is **5/5/6/5/4 in all four runs**: the
Combine out-courts Meridian for Var Hollow, and the Vigil and the Confederacy
keep exactly what they had. No world rises in the harness, for the reason the
design predicted: every bot occupation keeps the fleet that took it, 4
battleship-equivalents or more, and that already holds it down. So
`HOLD_PER_RESOLVE` swept from 0 to 0.25 moves no board; what the holding rules
do is measured by `tests/regard.test.ts`, and by the first played campaign that
conquers and moves on. `pnpm balance [turns] --no-regard` is the control.
`BOT_COURT_TARGETS` was swept: two courtships at once cost the Confederacy a
world at 100 turns without events, three cost it one in two of the four runs,
and one at a time leaves the four boards identical.

**The balance floor reads three turns.** The Confederacy's net swings about
+180 on a raiding turn and −50 between, and the turn-30 sample went from −22 to
−51…−65 while its treasury and fleet both grew; the floor's own comment names
three turns, so it now averages them.

Pinned to `JOURNAL_VERSION` 18: `createSeedState`'s `regard` writes the
opening standing, `LegacyRules.regard` runs it, and a world with none recorded
is how both the tick and the browser know a campaign predates it.

### Ships are bought, and a navy you cannot pay for shrinks

`CREDITS_PER_TON` is **15**; `UPKEEP_PER_TON` is **1 a turn**. A battleship is
four tons, so it costs **60** and **4 a turn** — the numbers the economy was
balanced against, now derived rather than stated. A ship costs its purchase
price again every fifteen turns. Against net incomes of 87–300, that buys one to
five capital ships a turn from revenue — expansion is a programme, not a
sentence in an order.

**Everything is billed by displacement**, which closes an exploit by
construction: a cheap class cannot become the efficient way to buy presence,
because every class costs the same per ton. See "Ships have classes" below.

Billing happens in `billConstruction`, a post-pass over each `applyOps` batch
that compares each faction's **tonnage** before and after. Two consequences
follow from billing the **net** rather than each op:

- Repositioning is free. A `fleet_movement` is not read as scrapping the ships
  that left, whether it sails or lands in the batch (see "Ships change by
  intent"), and in a journal before version 23 an `adjust_ships -5` here and
  `+5` there costs nothing, in either order.
- Overreach is **not a rejection**. The yards deliver what was paid for and the
  surplus is trimmed off, deterministically. A partly-affordable order is partly
  fulfilled, which reads the way a partial check reads.

Losses are never refunded, so hulls cannot be cycled through the yards for
cash.

### Industry decides how fast, not how cheap

`industry` had **no reader in construction at all**. The stat whose own
description is *"anything that must be built or supplied"* reached ability
checks and `effectiveStats` and touched the yards nowhere: a hull was priced
purely by displacement and gated purely by presence, so the Confederacy at
industry 8 built exactly as fast as Meridian at 17 given the same credits. Two
asset archetypes already assumed otherwise — `blueprints` are wanted by *"a
power with the industry to use them and not the design"*.

`yardCapacityFor` is `YARD_TONS_BASE + statModifier(industry) * YARD_TONS_PER_POINT`
tons a turn (per declaration before journal version 36), scaled off the stat
the way `maxAgentsFor` is off guile and read through `effectiveStats`, so
terrain, dissent, a `gunnery` officer's passive and a captured factory all reach
the slipways.

| power | industry | berths | battleships a turn |
|---|---|---|---|
| Meridian | 17 | 46 t | 11 |
| the Vigil / the Combine | 13 | 30 t | 7 |
| Arkane | 10 | 22 t | 5 |
| Drajk | 8 | 14 t | 3 |

**Throughput, not price.** `CREDITS_PER_TON` is read by suborning, by
development pricing and by `commission_ships`, so a per-faction price would
ripple through three balanced systems to say one thing. A cap says it where it
is cheap, and sits beside the affordability trim in `billConstruction` — same
place, same shape, trimmed with a note and never rejected. **A suborned crew is
billed but occupies no berth**: it sails over rather than using anybody's
slipway, tracked as `changedFlag` tons.

**The harness can only see half the range, and that is the first finding.**
`buy` spends at most `8 * HULL_SPEC.battleship.tonnage` — **32 tons** — in one
call, so a power whose capacity sits above that can never be observed binding by
the bots. That one fact explains the whole gradient: at the first setting tried
(28/8) Meridian, the Vigil and the Combine were all above 32, only Arkane and
Drajk could ever trim, and the cap fired **twice in thirty turns**. A player is
under no such ceiling, which is where the constant earns its keep — the same
shape as the world-type stat bonuses, which move the harness not at all.

Swept over played 30-turn runs, counting how often the cap actually trims:

| base/point | trims | board | poorest net | |
|---|---|---|---|---|
| 16/8 | 27 | 5/9/5/5/1 | **−42** | **fails**, and the mix distorts to 66/34 |
| 18/8 | 21 | 6/7/6/5/1 | −14 | |
| 20/8 | 24 | 5/8/6/5/1 | −19 | |
| **22/8** | **10** | **6/8/5/5/1** | **8** | taken |
| 24/8 | 3 | 6/8/5/5/1 | 8 | |
| 26/8 · 28/8 | 2 | 6/7/5/6/1 | 17 | |
| 30/8 | **0** | 5/8/6/6/0 | −15 | passes, and the mechanic is **inert** |

Two boundaries, and 22 is between them rather than on either: below 18 the
poorest power is starved into a net the balance suite refuses, and at 30 the cap
stops firing and the board reverts to the one it produces with no cap.

**The last row is the reading that matters.** At every setting where the cap
fires the Confederacy survives on one world, and at every setting where it does
not it is wiped out. Throttling throughput slows the rich more than the poor,
because the rich are the ones with the credits to outrun it — which is what an
earlier sweep of Drajk's *starting tonnage* could not achieve by any amount of
handing it more ships, since its ceiling was always its income.

28/8 shipped first and sat one step from inert, the position `MONOPOLY_BONUS`
was moved off for the same reason. `YARD_TONS_PER_POINT` was swept on its own
axis at base 24 — 4, 6 and 8 all give three or four trims and the same board,
and 10 jumps to thirteen trims and a net of −19.

### One way to build ships, and a queue for what does not fit

Journal version 36 (`LegacyRules.yardQueue`). There were two: `build_ships`
laid hulls down at once, trimmed to one declaration's capacity, and
`programme: true` made a hidden yard programme delivered five turns later at
the same price from the same capacity — slower, and secret only from a rival
with no operative on the world. The bots never started one. Now there is one.

- **Capacity is a cap per turn.** `WorldState.yardTons` counts what each
  power's yards have laid down this turn; the tick clears it.
  `yardRoomFor` is capacity less that.
- **A build lays down what this turn's room takes, now** (`layDown` in the
  reducer), at the named world or the power's best one, and pays for itself.
  `billConstruction` neither bills nor counts those tons again (`builtByOrder`).
- **The rest is paid for now and waits in the yards' queue**: a
  `PendingOrder` with `queued: true`, its `commission_ships` payload what is
  still to come and `investedCredits` what that cost. `deliverYardQueues` lays
  it down each tick, oldest order first, before anything declared the next
  turn, and re-times each order's turns left against what is ahead of it. Shown
  on the Orders tab, and on the Fleets tab as `Yards: … tons a turn · … free
  this turn · … queued` (`CampaignView.effective.yards`).
- **Lose the world and its queue is aborted**, and what was paid for the
  undelivered part is lost with it — the risk of queueing on ground you might
  not keep. Cancelling it yourself refunds that part; a rival with ships at the
  world can interrupt it as any order. A queue cannot
  be extended or hurried: industry is what speeds it.
- **A queue needs ground.** A power building in an orbit it does not hold —
  the smuggler's yard — lays down what fits this turn and nothing queues.
- Trimmed to the treasury, never rejected, and one order queues at most
  `MAX_QUEUED_HULLS` (99).
- `programme: true` is an ordinary build from 36, and the model's build op
  (`ModelBuildShipsOp`) carries no programme and no timing at all.
- **The bots build only what fits this turn**, which is what the trim made of
  a larger order before: `pnpm balance 30` is unchanged.

### No ground, no yards

`fleetBases` counts a system where a faction merely **has ships**, which is the
right answer for drawing losses and the wrong one for building: any beaten power
could go on commissioning battleships in a rival's orbit forever. A galaxy where
every defeated power survives as a shipyard in somebody else's sky is not the
fiction — being driven off your worlds should end you.

Guarded in the reducer on **every** minting path, because one would have been a
sentence away from useless: `build_ships`, and — for the engine and for
journals before version 23 — `adjust_fleet` with a positive delta and
`adjust_ships` placing your own new hulls at a named world, which was entirely
unguarded. All reject with `no_presence` and the same message. Losses,
suborning and upkeep attrition are untouched — a landless power can still lose
ships, have crews turned and be billed; it simply cannot replace them.

The exception is the **smuggler**, and it is keyed on `tradeEthic` rather than
on a faction id: a rule attached to a name is a special case, one attached to a
doctrine is something another power could take up by paying
`DOCTRINE_ETHIC_DISSENT` to become it. *"Borders are a fiction maintained by
people with fleets"* is a claim about not needing ground, and the ethic already
says it three other ways.

A landless smuggler is viable and vestigial: it builds (a fleet in somebody's
orbit is a shipyard), earns from contesting that orbit, and raids — but one
contested world pays ~26 a turn, which sustains about 18 tons. Measured from
turn 30 to turn 60: 15 tons, ~110 credits, net oscillating +8/−18 as raids start
and end. It survives; it is not a power.

**The surplus comes off the gain, never off the fleet.** Comparing whole-faction
tonnage is right for deciding *how much* was built — it is what keeps
repositioning free — and it is the wrong thing to **cut**, which is what the trim
did for as long as the trim existed: it went through `removeTons`, which spends a
faction's richest world in loss order and cannot tell a hull laid down this batch
from one in service since turn 0. So an order bigger than the treasury ate the
standing navy. Measured on the seed: `adjust_fleet +1000` as Arkane on 1,100
credits took the battleships from 17 to 35 and the escorts from 26 to 18, and the
lifter with them — 73 tons paid for, 70 delivered, and two classes the order never
named scrapped to pay for a third.

The gain is knowable exactly, because `applyOps` already snapshots every system's
stacks for `capSelfInflictedLosses`: the positive per-class differences are where
the new hulls landed. `unbuild` cuts heaviest-first out of those, ordered on
(tonnage, class, system id) so replay walks it identically, and everything
already standing is unreachable.

**Except a hull that moved.** A positive difference is not a new hull when the
same batch moved one there: a battleship taken from Vergesse and put at Threx
reads as +1 at Threx, and an overbuy beside it cut that battleship — in service
since turn 0, scrapped to pay for lift the yards never laid down. Every bot masses
and buys in one batch, so the harness had been doing this all along. Each class
is now cut no further than the faction's whole navy (`fleetStackOf`, systems and
transit) actually gained of it, so a move nets to nothing and cannot be cut.
Pinned to `JOURNAL_VERSION` 11 (`movesNotBuilt`); none of the five saves
replays differently.

**And the bill follows the delivery rather than leading it.** A whole hull is the
smallest thing that can be refused, so a cut overshoots by up to three tons, and
what is charged is what actually landed — capped by what the treasury could have
afforded, since the part of a shortfall that could not be reached is tonnage
already in transit, which cannot be un-built. The same order now delivers 72 tons
for 1,080 credits and leaves every escort and the lifter where they were.

This is the first change since batches became atomic that makes an old journal
rebuild differently, so `JOURNAL_VERSION` is **4** and the gain-scoped trim is
pinned to it, exactly as `atomicBatches` is pinned to 3 — those campaigns really
did lose those hulls, and replay reproduces what happened rather than re-running
it under today's rules. Two of the 48 saves prove the exemption is load-bearing:
without it `adversarial_0907` and `creative_0907` both end with the Vigil a few
tens of credits richer. With it, all 48 replay byte-identically.

> `SaveFileSchema` had **restated** the accepted journal versions instead of
> importing them, so bumping the version left every existing save unparseable —
> the second source of truth failing in the one place a save file is read.
> `JournalVersionSchema` is exported and both read it.

Unpaid upkeep used to do nothing at all — `credits` floored at zero and a fleet
of a thousand was sustainable on an empty treasury forever, which made upkeep no
constraint whatsoever. A faction that cannot pay now lays ships up, enough to
close the gap but capped at `MAX_ATTRITION_FRACTION` (15%) of the fleet per
turn, so insolvency is a visible decline over several turns rather than a navy
vanishing in one tick. An overbuilt power converges on the fleet its income can
actually carry.

**All of this is arithmetic in the reducer, never guidance in a prompt.** "Build
a thousand ships" is exactly the instruction a model can be argued into
emitting; `prompts/resolution.md` explains the prices, but nothing depends on
the model honouring them.

Each system carries `ships: Record<factionId, ShipStack>` — presence by class,
distinct from `garrison` (dug-in defence) and from a faction's global
`fleetStrength`. Every read and write goes through accessors in `state.ts`
(`stackAt`, `hullsAt`, `tonsAt`, `orbitalWeightAt`, `presentAt`, `addShipsAt`,
`setShipsAt`, `addStackAt`, `setStackAt`, `takeShipsAt`), which is what makes
the stack invariant true rather than merely intended: **no zero entries, no
empty stacks, and no way for a caller to write a bare total over a mixed force
and silently lose a class.**

`ledgerFor()` then rolls a faction's shares up, applies its trade-ethic
multiplier, and subtracts fleet upkeep, flat treaty transfers (`treatyFlow`) and
credits skimmed by hostile agents (`espionageLoss`). Applied to every faction
during `tickTurn`, floored at zero.

### Ships have classes, and tonnage is the unit every limit is measured in

`src/domain/hulls.ts`. A fleet used to be a count, so every hull was identical,
composition was not a decision, and "build ships" was the whole of naval
strategy. It also meant *fleet size* was expressed five different ways — a count
for upkeep, the same count for presence and the income contest, another for
`subornLimit`, a fraction of it for insolvency attrition, and a flat `SHIP_COST`
for buying and for suborned crews — five conventions that could drift apart and
had no reason to agree.

| class | tons | cost | upkeep | orbital weight | carry | loss order | job |
|---|---|---|---|---|---|---|---|
| **escort** | 2 | 30 | 2 | 1 | — | 0 | the screen, and the answer to boats |
| **freighter** | 3 | 45 | 3 | **0.01** | — | 1 | takes more of a lane crossing ground nobody owns |
| **lifter** | 3 | 45 | 3 | **0.01** | **6** | 2 | the only way to take ground |
| **listener** | 3 | 45 | 3 | **0.01** | — | 3 | SIGINT: reads what is under way where it stands, and hears raids and yards two jumps out |
| **torpedo boat** | 2 | 30 | 2 | **0.1** | — | 4 | strikes past a screen at the heaviest hulls |
| **battleship** | 4 | 60 | 4 | 3 | — | 5 | the line; it wins the exchange |

**Three of the six cannot fight**, and that is a category rather than a
weakness: a lifter takes ground, a freighter carries, a listener listens. All
three are destroyed in an exchange exactly as a transport is, and none of them
is a cheaper warship — `CREDITS_PER_TON` is uniform, so a freighter parked on a
rival's world skims precisely what its credits bought.

### The two that do not fight and do not land

**A freighter earns only where nobody owns the ground.** `distributeUnclaimed`
already splits an unaligned hop's trade by tons; `laneWeightOf` weights a
freighter's tons by `FREIGHTER_LANE_WEIGHT`, and that is its entire mechanical
existence. Two properties follow from putting it *there* and nowhere else, and
both are why it is safe: it **cannot mint a credit**, because that function
divides a fixed pot, and it **cannot compound**, because it is read where it is
used rather than applied to a treasury each tick. A contested *world* still
splits by flat tons — that contest is over force, and a freighter is not force.

The narrowness is the design. It is a hull for the lawless middle of the map
rather than a second way to be rich, and it multiplies with
`SMUGGLER_UNCLAIMED_WEIGHT` rather than replacing it, because the two make
different claims — one about the power, one about the hull.

**A listener sees what a `surveillance` operative sees, at the same price.** It
joins `watchedSystems` in `intel.ts`, so it outranks the covert rule exactly as
an operative does. Priced deliberately, because *two paths to one outcome that
cost differently means only the cheaper one is ever used*: `AGENT_COST` 40 plus
`AGENT_UPKEEP` 3, against 45 plus 3.

Everything else about them is opposite, and that is what makes it a second
instrument rather than a duplicate:

| | operative | listener |
|---|---|---|
| seen | hidden until exposed | in `system.ships`, always |
| removed by | being **burned** on a failed roll | being **shot**, by anyone willing to come |
| bounded by | `maxAgentsFor`, off **guile** | money |

That last row is what earns it a place. `maxAgentsFor` means a power with poor
guile is bad at spies **by construction** — the Vigil at 11 and Arkane at 12 —
so before this there was no way for such a power to buy sight at all. SIGINT is
how a power with no spies sees.

**The seed carries both, where each faction's skill is.** Freighters go to the
trading powers — Meridian most, the Combine and Drajk a few — and are taken out
of lift and boats rather than the line, because an auxiliary reads as nothing
in battleship-equivalents and that is how Drajk's raiding once went to zero.
Listeners go to the Combine (three) and one each to the Vigil and Arkane. The
Combine's are the one place the seed departs from the bot on purpose: its bot
never buys ears, being the best power at spies in the game, but it is the power
whose business is knowing things, and it keeps what it is given. None of it
moves the opening ledgers — upkeep is per ton and tonnage per world is
unchanged, and a freighter earns nothing until it is sailed to ground nobody
owns — and a test holds every power in surplus on turn 0, debt service
included.

**It moves the board on main, where it did not on the branch it was built on.**
On `no-star-wars` the harness was unmoved at 3/6/5/4/4; ported onto main's
economy (fixtures, reseated grievances, the fourth school) the 30-turn board
goes from 6/6/6/6/1 to **6/6/5/6/2** — the Confederacy holds a second world at
the Combine's expense — with the income mix unchanged at 59/41 and turn-30 nets
Meridian 130 → 87, the Vigil 105 → 80, the Combine 102 → 84, Arkane 15 → 31,
Drajk −8 → −9. Every property `tests/balance.test.ts` asserts still holds. Pinned
to `JOURNAL_VERSION` 7 (`createSeedState`'s `auxiliaries`), so an older journal
rebuilds the fleets it opened with.

**The bots buy both, for stated reasons**, because a class nobody builds is a
class nobody has measured — which is how `monopolist` stayed implemented,
tested and dead for the life of the project. Freighters are sized from how much
unaligned ground a power actually sits next to; ears are bought only by a power
at or below `BOT_SIGINT_GUILE`. Both caps are low, since tonnage spent here is
tonnage not in the line.

**`pnpm fleetlab` excludes them from the sweep**, and that is a statement rather
than an optimisation (though the simplex is exponential in the class count, so
it is also that). The harness asks *at equal credits, which **fighting**
composition wins*, and neither hull's job exists in a two-system arena with the
galaxy stripped out. Including them would have the sweep answer "spend nothing
on these" at great length, and then report a class count meaning something
different from the one every earlier result was stated in. Verified when they
were added: the best attacker and defender were unchanged by their presence.

**Tonnage is the single primitive.** Cost, upkeep, insolvency attrition,
`capSelfInflictedLosses`, the income contest and the price of a suborned crew
are all denominated in tons. Two things deliberately are **not**: `subornLimit`
and `SUBORN_DISPOSITION_COST`, which stay per **hull**, because a crew is a crew
whatever it stands on — and denominating them in tons would have been a silent
4x nerf dressed up as consistency.

The rates are chosen so a battleship is **exactly what a ship was before classes
existed**, which is what made the migration a change with no balance argument in
it: a galaxy of nothing but battleships plays identically, and all 22 saved
campaigns replay to the fleets and ledgers they had.

**Nothing weighs exactly nothing, and the two nominal values are the reason.**
A lifter and a torpedo boat carry **0.1** — a thirtieth of a battleship — which
is not a contribution to the line so much as a way for the exchange to have an
answer. At exactly zero, a fleet of nothing but transports or nothing but boats
read as *"nothing to fight"* to every branch of the resolver, so the phase could
not settle itself and needed an exception to annihilate them where they lay.
Something that is *there* should be fought and destroyed by the ordinary
arithmetic. Both exceptions are now unreachable, and the outcomes they produced
are reached by fighting instead: unarmed squatters are still cleared out, but
the attacker pays for it — an unscreened convoy spends its own transports
winning the orbit and lands nothing.

**The value has to stay nominal, and that was swept rather than assumed.**
`TORPEDO_STRIKE` was tuned on the premise that a boat carries no line weight at
all: it fires once and is then destroyed for having nothing to hold an orbit
with. Give it staying power and the salvo simply wins — at 0.5 the best
attacking fleet in the harness is **96 torpedo boats and nothing else at 98%**,
and at 1.0 it is 100%. At 0.1 the best attacker is the same four-class fleet it
was at zero, `battleship:15 escort:30 torpedo_boat:30 lifter:20`, and the margin
over anything simpler is marginally better (5.8 → 6.1).

**Tonnage is not combat weight, and conflating them is the trap.** Tonnage is
how much ship there is; `orbitalWeight` is what it does in a fight. A lifter is
a real vessel that takes up space, costs upkeep, contests a world's income and
can be suborned — and is worth nothing in an exchange of fire. One number cannot
say both.

> **The first draft of this table was escort spam.** It gave escorts a
> battleship's `orbitalWeight` at half the tonnage, making them twice as
> efficient per ton, per credit *and* per point of upkeep, with the only
> downside being that they die first — which barely matters when you are
> winning. Weight is superlinear in tonnage for warships now, so a battleship is
> the better fighter on every axis and an escort's whole compensation is that it
> is spent first. Same lesson as `tradeEthic` and `warEthic`: a difference
> expressed only as a number gets solved once and then ignored.

### A listener hears loud work two jumps out

`EMITTING_CATEGORIES` and `heardSystems` in `intel.ts`, borrowed from
*HighFleet*'s ELINT. A listener saw exactly what a watcher sees, on the world it
stood over and nowhere else — an operative you could shoot. It now also hears
**emitting** work within `EMISSION_RANGE` (2) jumps: a raid (`commerce_raiding`,
covert, and the thing a listener on a lane is for) and the four secret yard
programmes. Espionage, counter-intelligence and political manoeuvre are people
in rooms and emit nothing. **A power that runs no ships and no yards is
invisible to SIGINT.**

The brainstorm's version — hearing fleets under way — would have added nothing:
`fleet_movement` is already public to everyone, and the tripwire test on
`worldAsSeenBy` keeps it that way. Read-side only, so it needs no journal pin.

### A world is taken by the lift arm

The orbital phase counts **guns**; the ground phase counts the **troops the
lifters put down**. `assault = lifters x LIFTER_CARRY`, where it used to be every
hull in the coalition — a fleet of pure warships stormed a planet by flying at
it. Three consequences:

- **Conquest has a dedicated cost.** An all-warship fleet can sterilise a
  system's orbitals and take nothing (`no_lift`).
- **Losses fall on the lift arm**, so a hard-fought landing eats the transports
  and conquest stays a recurring cost rather than a one-off purchase.
- **The captured world's garrison is the troops that took it**, clamped to
  `garrisonMax` — replacing "the conqueror keeps a fraction of the defender's
  garrison", which was a fraction of the militia that had just been destroyed.

`expansionist` had to be re-expressed rather than kept: there is no longer a
share of the defender's garrison to keep more of. It now comes through the
landing with **half its lift losses**, so the occupation force it leaves behind
is larger — the same doctrine ("conquest sticks"), said through the mechanism
that now decides a garrison.

**The half is taken on the troops and converted once, not taken on the converted
hull count**, and that ordering is the whole of it. Halving afterwards shipped a
**100% discount wearing a 50% label**: `bare` is `ceil(dugIn / LIFTER_CARRY)`,
which is 1 against any garrison of six or fewer, and `floor(1 / 2)` is zero — so
an expansionist took those worlds for no lift losses at all, and a playtester
took four of them that way. The original comment argued for rounding down on the
grounds that `ceil(1 / 2)` is 1, which is `bare`, leaving the doctrine inert
exactly where most conquests happen. That was right about the rounding and wrong
about the conclusion: **neither rounding of a one-hull loss can express a half**,
so the fix is to halve upstream, where the quantity is troops and the
granularity is six times finer.

The residual is worth stating rather than hiding. Against a garrison of
`LIFTER_CARRY` or fewer the landing still costs one transport either way,
because half a transport cannot be destroyed — the doctrine does not bite on a
world held by four militia, which is not where "conquest sticks" was ever doing
any work. Where the granularity allows a half it takes one: a garrison of nine
costs two transports and an expansionist one.

Charging the *cost* rather than the garrison is also deliberate, and it is the
same argument the paragraph below makes. A discount on conquest is exactly what
made conquest six times too cheap once already; this one is bounded at half of a
quantity that is itself derived from the garrison, so it cannot run away.

**A garrison that is broken still kills its own strength in troops.** That was
half of it at first, mirroring the old formula — which charged half the garrison
in *warships*. Half a garrison of ten is five hulls, 300 credits; half of it in
lift is one lifter, 45. Conquest came out **six times cheaper** than the model it
replaced, which is the opposite of a dedicated cost, and the balance harness said
so within one run: the Vigil rolled Meridian down to a single world by turn 30.

### Losses are counted in tons, not in weight

Weight decides who wins the exchange; tonnage decides how much burns. Counting
losses in weight would make a lifter unhittable — it has none — so a fleet that
packed transports behind its line would carry them through any battle free and a
mixed fleet would strictly dominate a pure warfleet of the same size.

The exchange itself is stated in **battleship-equivalents** (weight divided by a
battleship's 3), so the arithmetic and every threshold in it are exactly what
they were before classes existed; only the currency of the losses changed.

**A fleet that cannot shoot cannot deny the orbitals.** A pure-lift squadron has
zero combat weight, which every branch of the exchange reads as "nothing to
fight" — so a convoy nobody could remove would have blocked a landing forever.
It is a walkover that destroys them, not a no-op, and symmetric: an invasion
that arrives as transports only is annihilated the same way.

### The lift arm is soft, so a screen has a job

`lossOrder` runs **escort, lifter, torpedo boat, battleship**. A transport is
unarmoured and unarmed, so it dies before the battle line does and the only
thing that keeps it alive is a screen standing in front of it.

For a while the table said exactly that in its own doc comment while ordering
the classes the other way — lifters last — which made transports the *safest*
thing in a fleet and left the escort with nothing whatsoever to protect. The
sentence was right and the number was wrong.

**Where a screen actually earns its keep is a withdrawal, not a stand-up
fight**, and that is worth stating because the obvious reading is the other way
round. The exchange band is narrow and brutal:

| odds | what the attacker keeps |
|---|---|
| 1:1 | nothing — mutual annihilation |
| 1.5:1 | 33% of its tonnage |
| 1.99:1 | 50% |
| 2:1 | **everything** — the defender breaks off and nothing is lost |

So inside the band no realistic escort force absorbs the damage, and at 2:1
there is nothing to absorb. A **withdrawal** costs 10–35%, and that a screen
covers outright — which is what brings a convoy home from a battle it should
not have fought. That, and torpedo boats.

### The torpedo boat fires before the fleets close

A **strike phase** ahead of the orbital exchange. Both sides fire at once, so a
defender's boats are an ambush rather than a slower copy of the attacker's, and
the boat carries **no weight into the line at all** — its whole output is that
one salvo.

**Why a phase rather than a price.** Damage dealt before the exchange compounds:
what it destroys is not brought to the trade, so it lowers your own losses there
too. That is superadditive, and superadditivity is the only thing that can make
a mixed fleet worth more than the sum of its hulls. Reweighting cannot —
combat weight is a *sum*, so weight-per-credit of any mix is a weighted average
of the per-class figures and can never beat the best single class. Every
reprice merely moves which **pure** fleet wins, and a battleship dear enough to
level the field produces indifference rather than a preference for mixing.

Carrying no line weight is what stops the strike making it a cheaper
battleship: a fleet of nothing but boats fires once and is then destroyed where
it lies, having nothing with which to hold an orbit.

`TORPEDO_STRIKE` was **swept, not chosen** — `pnpm fleetlab` at each value. Below
0.3 boats are not worth buying and the best fleet is three classes; at 0.5 they
*are* the fleet and pure boats win outright; at **0.3** all four classes appear
in the best attacking fleet and the margin over anything simpler peaks.

`strikeStack(stack, tons, deep)` carries it. `deep` is the fraction of the loss
that ignores the loss order and comes off the **heaviest hulls first**. It is a
redistribution, not extra damage: the tonnage destroyed is identical, and only
which ships absorb it changes.

The whole triangle, on one defending fleet of eight battleships behind eight
escorts losing sixteen tons:

| past the screen | what dies |
|---|---|
| 0% | 8 escorts |
| 25% | 1 battleship, 6 escorts |
| 50% | 2 battleships, 4 escorts |
| 100% | 4 battleships |

`pastScreen` is `1 - min(1, targetEscortTons / firingTorpedoTons)` — a screen
matching the boats ton for ton turns the whole strike aside onto itself, and
half a screen turns aside half. The tonnage still burns; only its address
changes.

**None of this reaches the defender**, and for a long time that read as the open
question — a defender's fleet did exactly one thing, trade weight in the
exchange, and one objective has a pure optimum. What closed it was not giving
the defender a strike but giving it the **lift phase**: transports it converts
to garrison are a second objective, and they are worth nothing in weight, which
is the exact condition under which a screen pays. The boat stays an attacker's
instrument, and a defender's answer to it is still a screen.

The historical shape and the mechanical one agree, which is why the class is
called what it is: destroyers were originally *torpedo boat destroyers*.

### What an attacker already holds in the orbit fights

Three battle defects, all found in one playtest and all of them arithmetic
rather than doctrine.

**A parked squadron joined neither side.** `defenders` excludes anyone
attacking and the attacking force was the *arriving* hulls alone, so ships
already sitting on the target sat the battle out, took no losses and went on
contesting the world's income. Worse than an oversight, it was a shield:
sending one more fleet at a world you were already squatting on made the
squatters unkillable for that turn — the exact tax `sweep` exists to let a
holder answer. Measured: the Vigil came home to clear Vantic, Meridian
reinforced on the same tick, and Meridian's parked six battleships were in
neither line while the Vigil lost thirteen hulls. They are merged into their
owner's contingent now and taken out of the system as they join, exactly as
arriving hulls are outside it until they win. **It applies to a sweeping holder
too**, which is the same rule and not a special case: your own hulls in your own
orbit fight for you.

**`Math.ceil` made any defence cost a whole battleship-equivalent.** The
exchange charges the attacker `(base - tilt) / (1 + attackMod / 20)` and rounded
it up, so a defence of 0.003 and a defence of 0.33 cost exactly the same: a
lone **listener** — an unarmed hull — destroyed three escorts of a ten-hull
fleet, and a lone escort destroyed the same three. A playtest hit it through
`crusading`, which never escapes this branch by breaking off, but the arithmetic
was never about the doctrine. These are **weights, not hulls** — the two lines
below turn them into a fraction of each contingent's tonnage — so the rounding
bought nothing and cost proportionality, which is the property the whole
exchange is built on. The nominal weights the classes that cannot fight carry
exist precisely so they are *something*; a defence of nearly nothing should cost
nearly nothing.

**The defender's emergency landing fired against no landing.** Converting the
holder's transports to garrison above `garrisonMax` is deliberate — spent once,
never regrown — but it ran on *any* arrival, so an attacker with no lift aboard
handed the defender a permanent fortress for free. Measured: an attack carrying
no transports at all put 60 troops into a world whose ceiling is 9, the attacker
broke off, and it still read **69 of 9** four turns later. It is gated on
inbound lift now: the window the rule describes is "the transports are about to
be irrelevant either way", and with nothing coming ashore there is no window.

`pnpm balance 30` is unmoved at 3/6/5/4/4 with the 58/42 mix across all three.
`pnpm fleetlab` moves, and the exchange fix is why: see the note under
"Composition" below — the attacker's advantage was partly the rounding, which
fell on the defender as well.

### Key order is part of the state, because replay compares strings

`verifyReplay` compares `JSON.stringify` of live state against replayed state,
and JSON preserves insertion order. A stack built battleships-then-escorts and
one built escorts-then-battleships therefore compared as **different worlds
while holding identical ships** — same byte length, every value matching, no
way to read the cause off the failure.

It surfaced the moment the bots began buying three classes in varying order.
`addShipsAt` and `setShipsAt` now write through `normaliseStack`, so a stack's
key order is a function of its contents and never of its history, and a test
pins it.

### The bots judge strength by the battle line

`initiative.ts` had every threshold as a hull count, calibrated when a hull was
a battleship and nothing else. A lifter is a whole hull for three quarters of a
battleship's price, so **counting transports among them makes a fleet cross its
own thresholds faster the more lift it buys** — the same units-drift this design
exists to remove, showing up one layer higher. Measured: the Vigil, which buys
hardest, went from six systems to ten and reduced Meridian to one world and a
net of −126.

Strength is now stated in **battleship-equivalents** (`lineStrengthAt`,
`lineStrength`) — the unit the exchange itself compares, so a threshold means
the same thing whatever is in the fleet, and in a galaxy of nothing but
battleships it reads exactly as the hull count it replaces. The same defect was
waiting for escorts, more quietly, since an escort is a whole hull for a third
of a battleship's weight.

Lift is sized from **the board rather than the fleet**: enough for the largest
landing currently visible, twice over, using the same formula `sortie` uses so
the yards and the fleet cannot disagree about what an invasion needs. A
fraction of tonnage was the first attempt and is the wrong shape — lift is
bought for a job, so a fraction means a power that has grown large hoards
transports it will never use and pays upkeep on all of them, while dragging its
fighting weight down to three quarters of what its credits bought. The harness
reports that as a galaxy where nobody attacks.

A screen is kept ton for ton with the convoy, except by **Drajk**, which
spends that tonnage on torpedo boats instead — a screen is a defensive
purchase, and preying on fleets it could never beat in orbit is the whole of the
Confederacy's doctrine. It also gives the class an owner in the harness, the way
each ethic has one: a class nobody builds is a class nobody has measured, which
is how `monopolist` stayed implemented, tested and dead for the life of the
project.

Measured over 30 turns: territory changes through turn 24 where the pre-classes
harness froze at turn 10, the final board is 3/6/5/4/4 with nobody eliminated
and nobody near half the map, and all four classes are on it.

## An accord may only produce what needs consent

`EXTRACTION_ALLOWED` in `ops.ts`. The guard used to be a single exception —
extraction could emit any `issue_order` except a `fleet_movement` — which made
diplomacy an **unmetered action channel for 13 of the 14 order types**. Measured
live: a channel closed with `actionPoints: {left: 0}` issued a `courier` order
and the count stayed at zero, and a refused accord costs no action point either,
which bypasses the entire reason the declared path charges for a refusal.

The rule is now stated once instead of enumerated backwards: an accord may
produce what needs **the other party's agreement**, or what is purely a
**record** of the conversation. Everything else is unilateral work the action
economy already prices at the moment it is declared, and it belongs there.

A closed allowlist rather than a predicate, for the same reason `OrderEffect` is
a closed vocabulary: a predicate has to be right about every op that will ever
exist, and a list has to be edited when one is added — which is the failure mode
you want, because the edit is where the thinking happens.

## Clearing your own orbit

Presence is deliberately meaningful — parked ships take a share of a world's
income, blockade its lanes and suborn its crews — and there was no answer to it.
Battles resolve only on a `fleet_movement` **arrival**, a holder arriving at its
own world was read as reinforcing, and `subornLimit` against a resolute power is
zero. One enemy hull on your best world was a permanent, unanswerable tax; a
playtest watched the Vigil hold one over Vergesse for five turns with nothing in
the rules able to remove it.

A holder arriving where a rival squats now **sweeps**: ship against ship, one
orbital phase, and the engagement ends there whichever way it goes. The garrison
takes no part and grants no bonus, because the squatters never held the ground
and there is none to take. A guest under `basing_rights` is not swept — that
fleet was invited — and sweeping a power you have sworn peace with breaks the
pact exactly as any other attack does, which is why the pact check had to learn
that the victim of an attack is not always the holder.

## Interrupting somebody else's programme takes being there

`interrupt_order` checked that the order existed and was interruptible and
nothing else, so a declared action reached across the galaxy and stood a rival's
works down. Measured in a playtest: an invasion's resolution suspended the
Combine's fortification at Oridin *before the fleet arrived*, and the reducer
duly refunded the Combine its 60 credits. Sharper than it looks, because
`COVERT_CATEGORIES` means some of those orders are rumours to the actor — it
could cancel a programme it is not allowed to see.

The guard is the presence line interdiction, suborning and a works payload
already draw: ships at the order's origin or target. Your **own** order needs
nothing, which is what `cancel_order` is for; this is the path for reaching into
a rival's, and reaching needs a hand.

**And a fleet under way is not reached at all.** It is met where it arrives, and
the battle decides what becomes of it: a critical success wrote
`interrupt_order` on the Vigil's relief fleet and sent eight battleships home
with no shot fired (playtest 2026-10-18). Another power's movement is refused
(`fleetsMeetInBattle`, journal version 26).

## A refund cannot exceed the outlay

`onInterrupt: 'partial'` refunds the unspent share of `investedCredits`,
pro-rata: the yards return the materials they never cut into. There used to be a
flat `remaining * 20` on top, and it made **issue-then-interrupt unconditionally
profitable** — at `progress: 0` the pro-rata half already returns 100% of the
outlay, so the flat part was pure profit, measured at +100 on a 120-credit
programme and unbounded once `extend_order` (which had no ceiling of its own)
inflated `remaining`. Both are closed: the flat part is gone and `extend_order`
clamps to `MAX_DURATION`.

## Trade — a network, not a multiplier

`src/domain/trade.ts`. Income has two halves: **territory** (what your worlds
pay) and **routes** (what the lane network pays).

A **route** is the shortest hyperlane path between two hubs (`strategicValue >=
7`). Routes are recomputed from the graph every time they are read, never
stored, so there is no second source of truth. Value splits 40% to the two hub
holders and 60% across the systems the lane crosses — an unaligned hop pays
whoever has ships parked on it, exactly as an unaligned world does.

**Weighed in tons, "exactly as an unaligned world does" being the point.**
`distributeUnclaimed` split that hop by `presentAt`, which counts **hulls**,
while `systemIncome` has always split a contested world by **tons** — two
conventions for one rule, and the comment on the tonnage one already explained
why the other is wrong: *"hull counts would also make the cheapest class the
efficient way to skim a rival's income, which is exactly the exploit per-ton
pricing exists to close."* It was closed on the world and open on the lane. An
escort is half a battleship's price and a third of its fighting weight, so
counting hulls paid it a battleship's share — **2× income per credit** — and paid
a lifter 1.33× for contributing nothing to a fight at all.

The tonnage helper is now exported as `tonsPresentAt` and both readers use it,
so there is one definition rather than two that agree by inspection.
`presentAt` stays, because a hull count is the right answer to *"is anyone
there"* — which is how the reducer's siege, squatter and defender checks use it,
and what the fleet panel displays. It is only wrong as a **weight**, and its doc
comment now says so.

`tradeEthic` used to be one multiplier, and `extortionist` sat at ×1.0, so the
Nars' defining trait did nothing whatsoever. The multiplier is now only a
thumb on the scale (and runs the *other* way — an autarkist wrings more out of
its own worlds precisely because it has renounced the network). The doctrine
lives here instead:

| ethic | mechanic |
|---|---|
| `free_trade` | scales with **galaxy-wide openness** — profits from everyone's peace, not just its own |
| `extortionist` | a **premium rate** on the toll it charges for crossing its space — see "Tolls are a policy" |
| `autarkic` | keeps only `AUTARKIC_ROUTE_FRACTION` of network income, and earns an **internal market** from its own connected worlds — see "An autarkist trades with itself" |
| `smuggler` | ignores blockades, raids at double effect, counts double at lawless junctions |
| `monopolist` | `MONOPOLY_BONUS` premium on lanes it owns **both ends** of, paid on top of the conserved split |

The seed already had the geography for this and nothing read it: ilv-2 sits on
74 of the galaxy's 300 shortest paths and the extortionists hold it; three more
high-traffic junctions are unaligned.

### One ethic each, which took a while

`monopolist` was implemented, tested and **owned by nobody**, while `autarkic`
was held twice — five ethics, five factions, one duplicated and one dead. That
is an authoring slip, not a design.

The Iron Vigil has it now, and the geography decides that rather than taste:
only three lanes on the map have both ends under one power, and the Vigil holds
one of them (`tor-3 <-> tor-4`, one jump, volume 44). The *other* autarkist,
Arkane, holds a single hub and would earn nothing from the doctrine, so the
duplicate could only be broken on the Vigil's side. It fits the fiction better
than expected: *"Hold the Torrek until order is restored"* **is** the monopolist
precondition, and fortification and garrison-raising are the toolkit for
holding both ends of a corridor.

**Two things had to change to make it work**, and both were only visible
because the ethic finally had an owner:

1. **The premium broke value conservation.** It multiplied the endpoint share
   inside `routeEarnings`, so the network paid out more than the lanes were
   worth — caught immediately by the test that guards exactly that, which had
   never fired because no faction was a monopolist. It is now reported as
   `monopolyPremium` and added by `ledgerFor`, which is where the free trader's
   openness bonus already lives. The split stays a conserved division of what
   the network is worth; the premium rides alongside it.
2. **`MONOPOLY_BONUS` fell from 1.5 to 1.25.** Swept over 30 played turns, the
   response is a *cliff*: at 1.4+ the Vigil's route income funds a fleet that
   takes `tor-1` off Meridian — costing Meridian a hub and its own both-ends
   lane — and Meridian ends at −82. At 1.3 and below Meridian keeps tor-1 and
   finishes at **+31**, better than the −1 it managed before any of this. From
   1.3 down to 1.15 the board is identical, because the premium applies to one
   lane and the discrete question (does Meridian keep tor-1) swamps it. 1.25 is
   chosen over the 1.3 that also passes for margin: a tuning value sitting on a
   cliff edge is one unrelated change away from tipping back.

### An autarkist trades with itself

`internalLanes` in `trade.ts`. Autarky is self-sufficiency, and the doctrine
had only the renunciation: 35% of its network income and ×1.15 on its worlds.
On the opening board that cost Arkane about ten credits a turn net — 51 of lane
income cut to 18, against 23 gained at home — so the one power whose doctrine is
standing alone was paying for it. Its income was 195 against 378–463 for the
three large powers, and its net was 58.

"Its own routes" had to be defined before it could be taxed. Lanes run hub to
hub and Arkane holds one hub, so **no galactic lane starts and ends on its
worlds**. The internal market is its own: every pair of an autarkist's worlds
joined by a path that never leaves them, hub or not, valued by the network's
formula (endpoint value over distance) at `INTERNAL_MARKET_SHARE` (a twelfth).

- **Its alone.** No toll, no foreign hop, no other power's share, and the 35%
  cut does not touch it.
- **"Cannot be strangled" is now true.** A blockade elsewhere on the network
  does nothing to it; only a blockade or a raid on one of its own worlds closes
  or skims the lanes through that world. What a raider takes it is paid, logged
  as a prize from the autarkist, and drawn against a bounty like any other.
- **Beside the network's conserved split, not inside it** — `RouteEarnings.internal`
  and `internalTaken`, added to `routes` in `ledgerFor` the way the monopolist's
  premium is, with its own `Ledger.internalMarket` line and a line on the Trade
  tab. A commitment share of "routes" reads the network only, for the reason it
  leaves out the premium: a counterparty bargained for a slice of the lanes.
- **One payoff.** The ×1.15 on its worlds went with it.

It rewards a compact, connected realm: a world cut off from the rest trades with
nobody, and retaking a lost home world rejoins the chain. It also grows with the
square of a connected realm — four worlds make six lanes, six make fifteen —
which is the thing to watch if a large power ever turns autarkic.

**It is the counterweight to the split lanes, and it is small.** It was built to
balance lanes dividing across equally short paths (below), which on their own
cost the Confederacy three worlds, and swept with them from a half down to
nothing (`INTERNAL_MARKET_SHARE`):

| share | 30 turns | 100 turns | no events, 30 · 100 |
|---|---|---|---|
| before either change | 6/5/5/4/5 | 6/5/5/4/5 | 6/6/5/6/2 · 6/7/5/5/2 |
| a quarter | 6/6/5/6/2 | 6/6/5/6/2 | 6/6/5/6/2 · 6/6/5/6/2 |
| a sixth | 6/6/5/6/2 | 6/6/5/6/2 | 6/6/5/5/3 · 6/6/5/6/2 |
| a tenth | 6/6/5/5/3 | 6/8/4/6/1 | 6/6/5/5/3 · 6/7/5/6/1 |
| **a twelfth** | **6/6/5/5/3** | **6/6/5/5/3** | 6/6/5/5/3 · 6/7/5/6/1 |
| a twentieth | 6/6/5/5/3 | 6/8/4/5/2 | 6/6/5/5/3 · 6/6/5/5/3 |
| nothing | 6/6/5/5/3 | 6/7/5/5/2 | 6/6/5/5/3 · 6/6/5/5/3 |

Above a sixth the market makes Arkane strong enough to take Tulgarn, and the
Confederacy ends on two worlds. **A twelfth is the one setting that keeps it on
three with events at both horizons**, and it is a point rather than a region —
the shape `MONOPOLY_BONUS` and the yard capacity had, where one marginal conquest
swamps the arithmetic. Putting the ×1.15 back beside it holds three at 30 turns
and loses it by 100.

At a twelfth the market pays Arkane 13 a turn on the opening board and 21 on
five worlds, which is **less than the ×1.15 it replaced**: Arkane opens on 185
against 195 and nets 48 against 58, and at 30 turns nets 22 against 21. The
doctrine is now an economy rather than a bonus, and its size was set by the
Confederacy's survival, not by Arkane's purse.

**Not pinned to a journal version**, like the fixture upkeep and the rally: it is
read in `ledgerFor`, where a legacy flag cannot reach, so a save in which Arkane
was played replays with its new income.

### A lane divides across every equally short path

`TradeRoute.paths` and `routeLegs` in `trade.ts`. A lane took one path between
its hubs, `shortestPath`'s, which breaks a tie by system id — so where two paths
were equally short **the alphabet chose**, and six worlds that lay on an equally
short path between two hubs carried no trade at all: Delvane, Tulgarn, Ithaal,
Sarsuma, Threx (on five such pairs) and Hollow Star. Raids, tolls and blockades
there did nothing to commerce, and three of the six were the Confederacy's — a
large part of why its route income was 44 against 170–220 for the large powers.

Each equally short path is now a **leg** carrying an equal share of the lane's
value. The ends are on every leg, so what a hub earns is unchanged; what divides
is the 40% that pays the worlds in between, and a blockade or a raid on one path
touches only the traffic that goes that way (a lane is open in proportion to its
open legs). Twelve of the 28 lanes on the seed have ties, five paths at most,
and every world is now on some lane. The map, the Trade tab (which lists each
path), the storm's weighting and the bots' raid targeting all read legs.

On the opening board route income moves Drajk 44 → 61, the Combine 223 → 202,
Meridian 177 → 182 and the Vigil 173 → 177.

**On its own it cost the Confederacy three worlds**, and not through the money:
with the bots still reading single-path traffic the board does not move and the
Confederacy's turn-30 net improves from −39 to −24. What moved it is the
Confederacy's very first expansion — it goes for the busiest unclaimed world,
and Neth (125) now edges out Sennex (120), so it spends the campaign contesting
Meridian instead of Arkane. The internal market above, at a twelfth, balances
the money; **the choice itself is fixed in `lawlessGround`**, in two steps.

- **It leaves guarded ground alone.** The bot judged a strike only by what stood
  on the target, so it took Var Hollow with Meridian's main fleet one jump away
  and lost it four turns later with the hulls that took it — the sheet's *"never
  hold ground worth besieging"*, ignored by its own bot. A world any single
  rival guards, on it and one jump out, with more than `OPPORTUNIST_HOLD_MARGIN`
  (¾) of the Confederacy's strongest base is off its list. Swept from nothing
  to 1.5: everything up to 0.9 gives one board, and from 1 it attacks into
  strong fleets and ends on two or three worlds.
- **Of what is left, the least contested first** (`contestAt`, every rival's
  battle line on and next to it), and only then the richest in trade.

With both, the board is **6/5/5/5/4 at 30 and 100 turns, with events and
without** — the Confederacy keeps four worlds everywhere — and its turn-30 net
is −22 against the suite's −40 floor. In practice it now takes only ground
nobody strong is guarding, and raids for the rest, which is the doctrine. At
100 turns the Vigil, which no longer takes Threx, runs at a loss (−18 with
events).

**Pinned to `JOURNAL_VERSION` 15** through `WorldState.routeTies`: a rule that
sits on the world because route income is computed from the world alone, in the
browser as well as in the tick, the way `Faction.luck` carries the seed version
it came from. The seed writes `split`; an older journal is rebuilt with `first`.

### Tolls are a policy, not an ethic

Tolling was a property of `extortionist` and nothing else, so one faction in
five could charge for passage and the other four could not, whatever junction
they held. Two things were wrong with that, and a playtest found the second one
the hard way.

A junction is a fact about the map, and charging commerce to cross it is what
any power holding one would do — so four powers were denied the most obvious
lever they had. Worse, a toll share became a **negotiable instrument whose value
nobody at the table could see**: an adversarial run sold the Combine 50% of a
*smuggler's* tolls — a flow structurally guaranteed to be zero forever — and
neither the counterparty's persona nor the arbiter could tell the consideration
was nothing.

`Faction.tollTargets` names who you charge, set by `set_toll_policy`, free and
actor's-own-faction-only for the same reason `set_stance` is: it is an
instruction to your own customs service, not a change in what the power
believes.

**A list rather than a flag, because that is what makes it leverage.** Waiving a
toll for one power while keeping it on their rival is a thing to offer across a
table, and lifting one is a concession that costs something and lands at once —
which is why `set_toll_policy` is in `EXTRACTION_ALLOWED` but the reducer
refuses an accord that **adds** a target. Opening your lanes needs the room;
closing them needs nobody, so imposing a tariff stays on the declared path where
the action economy prices it. A `trade_accord` deliberately does **not** waive
tolls automatically: folding it into an existing type would hand the chip over
for free. **Either party's toll may be lifted in an accord** — the other party
lifting its toll on the player is the commonest thing a toll is traded for, and
the actor-only guard refused it while the payment for it landed (playtest
2026-10-18; `counterpartyTolls`, journal version 26). `groundInConcessions` holds
the lift to the power that conceded it.

**A lift can be for a term.** `set_toll_policy` takes `forTurns`, and
`whileTreaty` — a treaty type that must keep binding the two — and the powers it
takes off the list go back on when the term runs out (`Faction.tollLifts`,
restored in the tick after treaties lapse and before income). Without one, a
lift agreed *"for five turns"* or *"while the accord holds"* could only be
written as permanent (playtest 2026-10-15, B12). Any later policy supersedes a
pending term, so a toll lifted for good is not quietly reimposed by an older
one. No journal pin: no old journal carries a term.

Three rules decide what is collected:

- **Where.** A lane you charge either **crosses** your space or **ends** at a
  hub you hold. Transit-only was the first version, and it made the mechanic
  unreachable for the power that most needs it: on the seed the Confederacy
  holds **zero** interior hops against the Combine's twenty, so no policy it
  could ever set would earn it a credit.
- **Once per lane per collector.** Holding both the hop and the terminus does
  not charge the same cargo twice on the same run. This is also what stops the
  terminus tariff being a straight buff to whoever is already ahead — without
  it the Combine collects on both halves of most lanes it touches, measured at
  884 tolls over 30 harness turns against 567 with the rule, and a sixth system
  it does not otherwise take.
- **At what rate.** `TOLL_RATE` (0.5) for an extortionist's **transit**;
  `BASE_TOLL_RATE` (0.25) for everyone else, and for **every** terminus tariff
  including the extortionist's — of the payer's cargo, below. *"Commerce owes you for passing through"* is a
  claim about chokepoints, not about tariffs at your own markets, so that is
  where the doctrine keeps its premium.

**`TOLL_RESENTMENT` had to be fixed to make any of this safe.** It bled
disposition from every faction with *any* route income toward every faction
collecting a toll — near enough while a single extortionist was the only power
that could charge, and badly wrong the moment five powers can: twenty pairs
bleeding every turn, against a disposition that has no decay, so the galaxy
floors out and never recovers. `RouteEarnings.tollsPaid` is the mirror of
`tolls`, and a power now resents whoever charged **it**.

The seed gave the Combine all four targets and everyone else none, so the
opening galaxy was the one every campaign to date was played in — the balance
harness read 3/6/5/4/4 and a 58/42 income mix, both unchanged. The other four
powers now *have* the lever; they have simply not pulled it. From journal
version 38 the Combine spares the Confederacy (below).

### A toll is a cut of the cargo

Journal version 38 (`WorldState.tollBasis`, written by the seed, `hop` for
anything older). A transit toll was a share of **the crossed world's slice**
of a lane — the 40% transit pot, divided across every world on the path,
halved between the two ends — so crossing one world of a three-world corridor
cost each payer about 1.7% of the lane, and the Combine collected **12 a turn**
on the opening board against a net of 265. A toll is now a cut of **what each
paying end of the lane received**: `TOLL_RATE` where an extortionist's space is
crossed, `BASE_TOLL_RATE` otherwise and at a terminus, once per lane per
collector, read off what each end received before any toll so two collectors on
one lane do not depend on the order they are visited in. The old rates are kept
as `HOP_TOLL_RATE` and `HOP_BASE_TOLL_RATE` for replay.

**Swept, and the Confederacy was the problem, not the rate.** Rebased on the
cargo and swept from 0.15 to 0.60 (the terminus rate at half), over 30 and 100
bot turns with events and without: the Combine's lanes wrap Drajk's western
worlds, the tolls bled it, and at every rate the Vigil took it down to two
worlds by turn 100 (hop basis: three). Two opening changes fix that, and only
together:

- **Vosk Marker opens as Drajk's** (`CARGO_TOLL_OPENING`): the unaligned ice
  world among the Combine's, a smuggler's port its paymaster would keep.
- **The Combine does not toll the Confederacy**: the power it hires as its
  proxy, on terms with it from turn 0.

Either alone left the Confederacy on two at 100 turns somewhere in the grid.
Together, 0.45–0.55 keep every power on three worlds or more and nobody past
seven; **0.50 is the middle**, and the boards read **5/5/5/5/5** at 30 turns with
and without events, 5/5/5/5/5 at 100 with events and 5/6/5/5/4 without. On the
opening board the Combine collects **39** a turn, Meridian pays 16, the Vigil 18
and Arkane 5, and the Confederacy opens on a net of 110 where it had 76. Four
worlds open unaligned rather than five, and the Confederacy's homeland is five.

### Interdiction: attacking an economy without a battle

Two order types, both requiring **a fleet already at the target** — you cannot
blockade by proclamation, and because the ships are physically there they can
be destroyed, which ends the order.

- **`blockade`** severs every lane through a system. It closes for the
  blockader's own trade too, so blockading a lane you profit from is
  self-harm.
- **`commerce_raiding`** diverts trade to the raider, on the hops a lane crosses
  **and at either end of it**. Endpoints were excluded, along with adjacent-hub
  lanes and unaligned hops — and endpoints are the hubs, so the cargo most worth
  taking was the cargo that could not be touched. On the live board four systems
  appeared on zero interior paths, so a fleet parked on any of them raided
  nothing whatever it did.

  The prize comes out of **what that end actually received**, not out of a
  recomputed share of the pot: stealing from a figure the holder never got takes
  the difference out of `uncollected` and mints it. Measured before the fix —
  the victim lost 15, the raider gained 44, and 29 came from nowhere.

  Its duration floor is **2**, not 1. `raidersOn` filters `progress > 0` and
  income settles before orders tick, so a one-turn raid was skipped by the only
  settlement that could have paid it and then completed and left the board — a
  playtest raided for eighteen turns and earned three credits. The old comment
  argued for 1 so that raiding would not become "a second kind of blockade",
  which two turns does not: a blockade sits on the system and severs every lane
  through it. A mechanic that cannot be paid is not a faster version of itself.

**A raid charges only where it lands.** The tick charged the raid's standing
cost and logged *"continues to raid shipping"* against the world's holder
without asking `raidLandsOn` — so a raid on a trade-accord partner, a protected
power or a paymaster took nothing and still cost regard every turn (playtest
2026-10-15, B15). It reads the same rule the income side does now. Journal
version 22 (`LegacyRules.raidsLandOnly`).

Blockades resolve **per beneficiary, not per lane**. Deciding it once for the
whole route meant a smuggler only kept its trade when every other party could
also run the blockade — so "smugglers run blockades", the Confederacy's entire
economic identity, almost never fired.

Raiding is available to anyone, because a cornered power turning pirate is a
real strategic story. It stays a Drajk mechanic through three asymmetries
rather than a ban: half yield for non-smugglers, `PIRACY_REPUTATION_COST` with
uninvolved powers who do not expect it of you, and red lines in the other four
factions' own lore. Drajk's doctrine says *"raid the rich"*; the mechanics now
say the same thing.

## Treaty types have mechanical force

Every type was cosmetic except `incomeShares` and `incomePerTurn`.
`TREATY_TYPE_MEANING` promised that mutual defence obliged an ally to answer,
and nothing implemented it.

| type | what the reducer does |
|---|---|
| `non_aggression` · `ceasefire` | attacking the other party **auto-breaks** it: −25 with them, `PACT_BREAKING_REPUTATION_COST` with every onlooker |
| `mutual_defense` | the above, plus an attack on one **by anyone** calls the other to war with the attacker and brings its `shipsPledged` — see "Allies answer" |
| `coalition` | the same, against the powers in `terms.against` only — an attack by anyone else calls nobody — and they resent both signatories |
| `marriage` | a seated notable wed to one off the other party's Lists, who lives at that court as its ward (`terms.spouses`, `terms.ward`): a peace, a grant to each estate, the seated spouse's world drawn toward the in-laws; the ward is surety — see "The court" |
| `trade_accord` | parties are immune to each other's blockades and raiding |
| `basing_rights` | the other party's fleets may enter without it being an attack |
| `tribute` | `incomePerTurn` moves every turn |
| `cession` | the named systems **change hands**, once and permanently; the only type `terms.territory` is legal on |
| `contract` | the same `incomePerTurn` machinery as `tribute`, for a **commercial** deal — a hire, an annuity, a charter fee |
| `territory` (a term, not a type) | the named systems **change hands** when the treaty takes force |
| `payment` (a term, not a type) | credits move **once**, when the treaty takes force — the price of a cession, an indemnity, a lump settlement |
| `voidsOn` (a term, not a type) | typed conditions that **end** the treaty when they come true — and one already true at signature is **refused**, not signed |
| `protection` (a term, `contract` only) | the named party is not raided or blockaded by the other — see "The raider's ledger" |
| `commission` (a term, `contract` only) | a letter of marque: the raider is paid a share of what it takes from named powers, and spares its paymaster |
| `exclusive` (a flag, not a type) | forecloses another treaty of that **type** with anybody else; the second is **refused at signature** with `treaty_conflict` |

### A treaty can be exclusive, and is worth something to have signed

Three things a treaty could not say, none of them about marriage — a marriage is
simply the case that wants all three at once, which is why every arrangement
needing them kept being filed as a `Commitment`, where it is private and was
free to walk away from. The same three are reached for by a sole charter, an
exclusive supply deal, a hostage exchange and a single-creditor undertaking.

**1. Exclusivity across partners.** Supersession is *pair-level* — it retires a
live treaty between the **same two parties** — so *"I cannot bind to Meridian
because I am already bound to the Nars"* was unsayable. `Treaty.exclusive` says
it, and `conflictingTreaty` mirrors `conflictingCommitment` down to returning the
blocking **treaty** rather than a boolean, so the rejection quotes it.

**A field, not a `voidsOn` condition**, and that is not taste. A condition ends a
treaty as `voided`, and that status exists *because it carries no penalty* —
nobody repudiated it, the condition simply came true. So
exclusivity-as-a-condition would make signing a second arrangement **silently
dissolve the first, for free**, dodging the −25 and the public cost
`break_treaty` charges, and converting a betrayal into an administrative event
with no injured party:

| | the second treaty | the first | cost of the swap |
|---|---|---|---|
| condition (`voidsOn`) | allowed | voids automatically | **nothing** |
| field (`exclusive`) | refused at signature | stands | break it deliberately, and pay |

`voidsOn.treaty_with` also takes a **named** target, so it could only ever say
"voids if you sign with the Vigil" and never "with anyone" — wildcarding needs a
sentinel in a field that is otherwise always a faction id.

Keyed on `type`, which is a closed enum and **cannot drift** the way
`Commitment.kind`'s free-form slug can — the `prisoners`/`pows` problem that
produced `ASSET_ARCHETYPES`. The cost is coarseness: an exclusive `trade_accord`
forecloses *all* trade accords, against a test that has pinned since item 26
that two accords granting different lanes are two legitimate deals. That is
accepted rather than worked around, and the arbiter decides when to set the flag
— the division that already works for commitments, where *the arbiter rules that
a marriage is exclusive and the reducer enforces it*.

**Same pair supersedes; a different partner refuses.** Getting that ordering
backwards breaks one feature or the other outright: refuse the same pair and a
power cannot renegotiate its own marriage, permit a different partner and
exclusivity does nothing at all.

**2. Goodwill on signature.** Nothing in the treaty path moved disposition
upward, for the whole life of the treaty system. `COMMITMENT_GOODWILL` did and
was commitment-only, so an arrangement that wanted to be *worth something in
standing* had to be filed privately — backwards, since a treaty is the public
instrument and a commitment explicitly is not. `TREATY_GOODWILL` (8) is larger
than the commitment's 5 because it is public: the same bargain sworn where
everyone can see it is worth more than an understanding between two houses.

**And the signer's influence decides how much** (item 123). Each party's regard
for the other rises by `TREATY_GOODWILL` plus the **other** party's influence
modifier, floored at zero — `treatyGoodwillToward`. Influence is *"diplomacy,
treaties, propaganda"* and for the whole life of the game touched none of them:
nothing in the diplomacy path is rolled, so the same lines signed the same
treaty at influence 5 or 18, and the persona's only sight of the number was a
stray stat line. On the opening board a treaty now pays 12 toward Meridian, 11
toward the Combine, 8 toward Arkane, 7 toward Drajk and 6 toward the Vigil —
a persuasive power comes out of the same deal better liked, and the next
conversation starts warmer. Read off `effectiveStats`, so terrain, fixtures, an
officer's passive and a rally all reach it.

**Treaties only.** A commitment's goodwill is a deposit, paid on establish and
refunded on dissolve, and scaling it by an influence that can move in between
would let a power sign high and walk away low, keeping the difference. Pinned
to `JOURNAL_VERSION` **9** (`influentialGoodwill`), so a journal signed under
the flat 8 replays under it.

**That stat line was also the base sheet.** `serializeFactions` printed
`f.stats`, so dissent, fixtures and every other term reached no prompt that read
it — and every persona reads it about the leader across the table. It prints
`effectiveStats` now; a rival's row leaves out covert `stat_debuff`s
(`effectiveStats(..., { covert: false })`), which the fog hides from everyone
but the victim.

Paid **to the parties and nobody else**, which differs from the commitment
reasoning and lands in the same place. A commitment excludes onlookers because it
is private; a treaty is public and onlookers plainly have a view — but the
**sign** of that view is not determinable. An ally of my enemy signing a mutual
defence pact is bad news for me; the same pact between two powers I am courting
is good news. A third-party term would have to pick one, and picking one
arbitrarily is how a mechanic becomes a number nobody can argue with.

Paid where the treaty becomes **active**, so at signature *and* where `tickTurn`
promotes a ratified one — the rule `supersedePriorTreaties` and `cedeTerritory`
already follow at both sites, because a deal a council still has to read has not
yet done anything.

**Never refunded**, and that is the asymmetry. `adjustCommitmentGoodwill` pays +5
on establish and takes −5 on dissolve, netting to zero; a treaty already costs 25
with the party and `PACT_BREAKING_REPUTATION_COST` with every onlooker to tear
up, so taking the goodwill back on top would charge twice for one decision.

**And paid once per bond, because otherwise it is a pump.** A renewal pays
nothing — `alreadyBound` is read *before* supersession, which is the pass that
retires the treaty the question is about. Without that, signing the identical
ceasefire eight times walks a pair from −50 to **+14**: each signature pays its
+8 and `supersedePriorTreaties` retires the previous one at no cost whatever, so
peace is made by redrafting the same document at a price of nothing.

Found by playing the war-ending case, which is where a player has every reason
to keep redrafting terms, and it is the shape this file keeps recording — a
number that moves in one direction with nothing spending it. Matched on `type`
rather than on footprint: two `trade_accord`s granting different lanes are two
legitimate deals and neither supersedes the other, but they are one relationship
and the second is not a fresh act of binding. A *different* type does pay — a
trade accord and a defence pact are two distinct bonds — which bounds what a
pair can ever draw at one payment per type, against a negotiation apiece to earn
it.

**What none of this does is let peace heal.** Disposition has no decay — a
stated choice, *"relationships stay where they are put; the ratchet is
accepted"* — so a war-ending ceasefire is the one case where that bites hardest.
Measured: the Vigil and Drajk open at −70/−50, sign a ceasefire with a 300
indemnity and 20 a turn, and after seven turns of kept peace and 180 credits
paid they sit at −48, exactly where the signature left them. A treaty with a
`durationTurns` is therefore **a war on a timer**: it lapses, `warsFor` reads the
same unmoved numbers, and the war resumes with no act by either party. An
indefinite ceasefire is the only durable peace available, and reparations —
`terms.payment` and `incomePerTurn`, the two mechanisms built for exactly this —
move real money and buy no standing at all. Paying goodwill per turn of kept
peace would be a decay model in disguise, and that decision belongs to the
ratchet — so the answer was a truce, below, which heals a war and nothing else.

### A peace between powers at war leaves a truce

`TruceSchema` in `src/domain/diplomacy.ts`, borrowed from *Europa Universalis
IV*, where every peace imposes one. A `ceasefire`, `non_aggression`,
`mutual_defense` or `cession` signed (or ratified) between two powers that
`warsFor` lists as at war leaves a truce for `TRUCE_TURNS` (8):

- **It holds them out of war** whatever the paper under it does. `warsFor`
  excludes the pair and `honourTreaties` withholds a bot's attack across it — a
  ceasefire may lapse after two turns and a cession is spent on signature, and
  the truce runs on. A record of its own on `WorldState.truces` for exactly that
  reason: it outlives the treaty that made it.
- **It heals the war and nothing else.** Each turn it holds, each side's regard
  for the other rises `TRUCE_RECOVERY` (2) toward `TRUCE_FLOOR` — one point short
  of war — and no further, and above the floor it moves nothing. So it lifts a
  shallow war out of war, leaves a deep one at war when it ends, and never
  manufactures friendship. The ratchet stands everywhere else.
- **Breaking it is the dearest public act in the game.** An attack across a
  truce costs the victim's 25 and `TRUCE_BREAKING_REPUTATION_COST` (20, twice a
  pact's price) with every onlooker — not additive with a pact broken by the same
  attack: one act, the dearer price.

`wereAtWar` is read **before** the treaty goes live at both sites, because a live
peace is one of the things `warsFor` reads. A second peace between the same pair
renews the truce. Truces are public: the price of breaking one is charged with
every onlooker, so every onlooker can see it, and the Treaties panel lists them
all.

The bots make peace too — see *"What two powers agree without a channel"* —
so the harness forms truces: fourteen bot ceasefires over 100 turns, from turn
38. Pinned to `JOURNAL_VERSION` 12 (`LegacyRules.truces`).

### Allies answer: mutual defence and coalitions

Two treaty types, distinct in the schema, and the difference is one term.
A **`mutual_defense`** answers an attack on either party by anyone. A
**`coalition`** answers only the powers its `terms.against` names — required on
a coalition and refused on every other type (`illegal_value`), the shape
`territory` and `protection` already have — and those powers resent both
signatories (`COALITION_RESENTMENT`, 10, once, logged to the target too).
Borrowed from *Europa Universalis IV*: powers that fear one power bind to
answer it together. Two parties each, like every treaty, so a coalition of
three is three coalitions. Either kind may name the worlds it answers for in
`terms.defends`, a party's own; an attack anywhere else calls nobody. The
limit lived in `mutualDefenseTrigger`'s prose until it bit nothing (bughunt
2026-10-29). `pactAnswers` is the one reading of which attack a
pact covers.

The pact did very little before this, for three reasons (`resolveBattle`):

- **It never made the ally go to war.** The pledged hulls fought the one
  battle, and `warsFor` reads disposition, which the attack never touched, so
  the ally was at peace with the attacker the turn after its ships were shot
  at. Now an attack on a member's world is a **call to arms**: each ally's
  regard for each covered attacker goes to `WAR_DISPOSITION_THRESHOLD` where it
  was warmer, the move the ultimatum deadline makes. A pact with nothing
  pledged now means war rather than nothing.
- **It sent the wrong ships.** `drawShips` took a hull count in loss order, so a
  pledge of six sent escorts, freighters, lifters and listeners first. It took
  them from the ally's largest stacks anywhere on the map, arriving the same
  turn, and it did so for every world attacked, every turn. `drawPledge` sends
  warships, battleships first, from worlds within `PLEDGE_REACH` (2) jumps of
  the attacked world, nearest first, and only once a turn per pact.
  `shipsPledged` stays in hulls.
- **A holder sweeping its own orbit called its allies** to defend the
  squatters against it. A pact answers an attack *on* its member, so a sweep
  calls nobody.

**An ally at peace or under truce with the attacker is not called**, and that is
how a coalition comes apart: a member that makes a separate peace stops being
called against that power. Members are at peace with each other (`warsFor`,
`PEACE_TREATIES`) and their fleets are guests (`GUEST_TREATIES`). Signed between
powers at war, a coalition leaves a truce, as a defence pact does.

**The bots sign coalitions** (`brokeredAccords`): two NPCs on good terms
(`COALITION_STANDING`, 20, both ways), neither at peace with a third that both
are at war with or regard at `COALITION_GRIEVANCE` (−40) or worse, and that
outweighs either of them alone. The target may be the player. Each pledges
`BOT_COALITION_PLEDGE` (6) for `BOT_COALITION_TURNS` (10).

**A profiteer never joins** (`NO_COALITION_ETHICS`). Joining is a promise to go
to war, and a profiteer pays for every war it is in. Its sheet won't fight a
war a proxy could fight, and the letter of marque is how it hires one. The
other two readings were measured:
- *Joining and pledging nothing* made a Combine–Confederacy coalition against
  the Vigil on turn 1. Its resentment put the Vigil at war with the Combine on
  turn 1, the border the seed deliberately holds one notch short of war, and
  the Confederacy's turn-30 net fell through the suite's floor.
- *Joining and pledging hulls* crosses the red line outright.

**So no coalition forms in the harness**, and that is the honest reading of the
board. Meridian and Arkane, the only other pair that both resent the Vigil, open
at 5 and 10 toward each other. What a coalition does is measured in
`tests/coalition.test.ts`, the way protection was. The rule was also found
stalling the Confederacy's opportunist: it massed for an attack on a partner's
world that the pact guard then withheld, and lost its raid with it.
`lawlessGround` now leaves out ground held by anyone the guards would refuse to
attack.

Pinned to `JOURNAL_VERSION` 19 (`BattleRules.callToArms`): an older journal
draws pledges the old way and calls nobody to war.

**3. Walking away from a commitment now costs more than it paid.** That refund is
the live hole underneath all of it: `+COMMITMENT_GOODWILL` on establish and `−` on
dissolve net to **zero**, and since disposition has no decay this was the only
reversible disposition movement in the game. A power could swear a dynastic
marriage, an exclusive charter or a standing intelligence duty and repudiate it
the next turn at no net standing loss whatever.

| ending the same arrangement | costs |
|---|---|
| as a **commitment**, before | −5 privately, against the +5 it paid — **net zero** |
| as a **commitment**, now | the refund, plus `COMMITMENT_BREAKING_COST` (12) with each bound party, and `HEAT_PACT_BROKEN` |
| as a **treaty** | −25 with the party, plus `REPUDIATION_REPUTATION_COST` (5) with every onlooker (journal version 24; nothing before it) |

The multi-party case was patched earlier; two parties is the commonest shape a
commitment has and was the one still open. `COMMITMENT_BREAKING_COST` sits below
a treaty's 25 deliberately — a commitment is the *private* instrument, which is
the whole basis on which onlookers get no view of it, so breaking one is a
grievance between the parties rather than a public scandal. **Onlookers still
only at three or more**, which is the distinction that survives: an arrangement
sworn to four powers is public business and three of them just watched it torn
up.

**Replay.** `TREATY_GOODWILL` and `COMMITMENT_BREAKING_COST` both fire inside
`applyOps`, so ten of the saved campaigns rebuild with different dispositions —
and those dispositions are what the powers in them actually believed.
`JOURNAL_VERSION` is **6** now and this exemption is pinned to **5**, the way
`unbuildFromGain` is pinned to 4 — version 6 carries two more, `yardCapacity`
and `hostages`, each with its own flag because each is its own rule. Both replay-only rules now live in one
`LegacyRules` object rather than a third positional boolean, and `tickTurn` takes
it too: ten saves contain `ratifyTurns`, so gating only the signature path would
have left half the change live during replay. All 48 saves replay identically,
dispositions included; without the exemption ten move.

**A renegotiation replaces the old paper; it does not add to it.** Powers say
"supersedes" constantly and nothing acted on it: a playtest left two `tribute`
treaties live between one pair, and Arkane believed it paid 40 and paid 65
while the Combine believed 55 and paid 95. Supersession existed but was scoped
to `incomeShares`, so every other recurring term stacked.

The rule is **not** "one live treaty per (pair, type)" — two `trade_accord`s
granting different lanes are two deals, and a test has pinned that since the
`incomeShares` work. It is a clash of **pair-level footprint**: a term that
flows between the parties as a whole (`incomePerTurn`, `shipsPledged`,
`mutualDefenseTrigger`), or a type carrying no recurring terms at all, where the
treaty *is* the status and a second is a pure duplicate. Applied where a treaty
becomes **active**, so a `pending` one does not retire the live treaty it will
replace and leave the parties with nothing in force.

**A refused accord says so in its own transcript.** Transcripts are replayed
into a persona, so an accord the player's institutions refused left the other
power remembering a concession it never made — measured live as an NPC insisting
*"my pen already struck the first hundred"* about a forgiveness that never
landed, permanently blocking a deal the player was entitled to ask for again.
`closeChannel` now records the transcript *after* the ruling and appends a
`record` line saying nothing in it took effect.

`record` is a third speaker and needed its own type — `TranscriptEntry`, not a
wider `ChatMessage`. Widening would let a record line reach `diplomacyReply` and
`extractAgreements`, whose speaker checks are `player ? … : faction`, so the
engine's note would render as the faction's own words: the exact confusion the
line exists to prevent. The persona prompt also now states which source wins —
a conversation records what was **said**, the state block what is **in force**,
and the state block is right.

**A treaty can carry conditions that end it.** Powers negotiate these
constantly, because natural language makes them free — *"any tribute or standing
order you give the Vigil voids this, full stop"* — and nothing enforced them.
The playtest detail that makes it a bug rather than a gap: both forbidden
treaties were signed on one timestamp, the NPC noticed in prose the next turn,
and it broke **only the `mutual_defense` half**. The `trade_accord` that paid the
player survived four more turns. The half of the void that cost the player broke;
the half that paid them did not.

A **closed set** of three kinds rather than a condition language, the same
principle as `OrderEffect`: `treaty_with` (the constrained party signs with a
named power), `attacks` (goes to war with them), and `insolvent` (is running at
a loss and can no longer fund its side). Evaluated in `tickTurn` before expiry
and before income, so a voided treaty does not pay out once more on its way off
the board, and the status is `voided` rather than `broken` — nobody repudiated
it, the condition simply came true, so it carries no pact-breaking reputation
cost.

**Signing under a fleet costs the power holding the fleet.** A lopsided-Vigil
playtest put the identical ultimatum to all four powers with 1,020 hulls against
24–39; three conceded, and **the two that conceded most ended the turn better
disposed toward the Vigil** — because the only thing moving disposition after a
negotiation was extraction rewarding a constructive conversation. Nothing
modelled resentment at being coerced, so bullying a neighbour into tribute was
rewarded in standing for having been done politely.

`COERCION_RESENTMENT` is charged in the reducer at signature, per treaty, to
whichever party has hostile ships sitting on the other's worlds —
`underDuressFrom`, the same presence test interdiction and suborning draw, and
deliberately mechanical rather than a reading of the transcript, because "were
they threatened" is exactly the judgement a model gets talked out of. A guest
under `basing_rights` or `mutual_defense` does not count: those ships were
invited, and `isGuestOf` already knows the difference.

It is small on purpose, for the reason `DISSENT_DECAY` exists and its opposite
does not: **disposition has no decay at all**, so this never fades. A power that
habitually extorts its neighbours accumulates a permanent debt of ill will — the
intended reading — which is exactly why one signature should be a grievance
rather than a catastrophe.

`insolvent` reads the **ledger**, not the treasury: a faction can be sitting on
savings while running at a loss, and it is the loss that means the obligation has
stopped being funded. It closes the case where a payer's treasury floors at zero,
so it "pays" nothing while the treaty goes on claiming it does.

**A treaty can be agreed now and take force later.** `form_treaty` accepts
`ratifyTurns`, which records it `pending` with an `effectiveTurn` and applies
none of its terms until `tickTurn` promotes it. It exists because extraction is
told — correctly — that a conditional promise produces nothing yet, so a deal an
NPC gated on ratification used to emit a `treaty_ratification` order and no
treaty at all. That category carries no payload by design, so the order ticked,
completed, logged, and changed nothing: a fully negotiated marriage, supply line
and transit compact evaporated on completion. One object rather than an order
plus a promise means there is no second source of truth to desync, and
`isTreatyLive` already gated on `status === 'active'`, so `pending` is inert
everywhere without a single reader changing.

**`terms.territory` cedes worlds, and did nothing at all before.** A playtest
signed an accord naming four systems — two of them not even held by the player —
and no controller changed. A cession does not breach the rule that control
changes *only* when a `fleet_movement` arrives: that rule exists to stop a model
talking itself into owning a distant system, and `form_treaty` is already
extraction-only, so a cession can only arrive from a transcript, which is the one
place the other party's consent exists. A declared action still cannot move a
border.

What is standing there follows the rule the game already uses for the violent
case, minus the blood:

- **The garrison transfers intact** — nobody fought. That is the whole
  difference between capitulation and conquest, where the garrison is destroyed
  and the conqueror keeps a fraction, and it is what makes a ceded world worth
  more than a stormed one.
- **The ceder's ships withdraw to their nearest holding with no losses**, by the
  same `fleetBases` route a defender takes when it breaks off — which is also
  instant, and costs 10–35% for the privilege. Leaving under a signature costs
  nothing.
- **With nowhere to go they stay in orbit**, an uninvited presence contesting
  the income of a world they no longer own. The violent path destroys such
  ships; doing that here would make cession a trap rather than a bargain.

Only what a party actually holds moves, and a cession is a one-time event rather
than a term that applies while the treaty is live — land changes hands once, and
taking it back is a fresh act.

**A cession is its own instrument, because the borrowed label was load-bearing.**
A land transfer had no treaty type, so extraction wrote it into whatever was to
hand — and that decides real things. A playtest moved three worlds, one of them
the map's greatest junction, inside a **`basing_rights`** treaty: the type that
grants the right to *enter* without it being an attack, which is the opposite of
a handover. A separate sale written as a `trade_accord` **superseded the live
raid-immunity pact** between the same pair, because supersession keys on the
type — so buying land from a raider cancelled your protection from them.

`terms.territory` is now legal only on a `cession`, a cession may carry no
duration (nothing gives the land back when a treaty lapses, so an expiring one
promises a return that never comes), and a cession writing the **other party's**
world to the actor with nothing given for it is refused — giving your own away
is always allowed; taking theirs needs `terms.payment`.

**What none of that establishes is consent**, and it is worth being exact. The
argument for `form_treaty` being extraction-only is that *"a transcript is the
only place the other party's consent exists"* — true, and not the same as *the
transcript contains consent*. The counterparty's words in that playtest were
*"Oridin, no … garrison standing, no world changes hands"*, and two of the three
worlds were never asked for at all. The guards make the **bare** land-grab
unreachable and force a mispriced one to look like a bargain; the rest is a
prompt rule.

`basing_rights` fixed something worse than an inert field: **there was no way
to station ships in friendly space at all.** Any movement into a partner's
system resolved as an attack on them.

## Assets: things that are neither credits nor ships

`AssetSchema` in `src/domain/diplomacy.ts`. A creative playtest reached for
prisoners, a fostered heir, a seal held in escrow, a hundred tons of rare
material, a chart that was false and intelligence held exclusively — and the
world had nowhere to put any of them. An accord would record *"fifty crews at
forty a head"* and the game could not count one crew.

```jsonc
{ "kind": "prisoners", "heldBy": "ojjul", "quantity": 40, "unit": "crew",
  "divisible": true, "valuePerUnit": { "vigil": 12 }, "atSystemId": "ilv-2" }
```

**Per-faction value is the idea.** It is what makes an asset worth *trading*
rather than worth hoarding: prisoners are worth a great deal to the power that
lost them and nothing to anybody else. Asymmetric valuation is the whole of
gains-from-trade, and it is exactly what the playtest showed nobody at the table
could see — a figure bargained from 80 to 95 settled at 60 with neither persona
told, and the same intelligence was sold twice because nothing recorded who held
it.

**An asset has no intrinsic economic force**, and that is what keeps `kind`
open. `valuePerUnit` is a claim about what somebody would pay, never money: it
enters no ledger, is never income, and creating an asset mints nothing. It
becomes credits only when a power actually pays, through `terms.payment` or a
negotiated `adjust_credits`, both already conserved. The same bargain
`Commitment.kind` strikes, and the opposite of `incomePerTurn`, which had to be
capped twice precisely because it *is* money.

**Value is stated per unit**, so a split conserves by construction — the
arithmetic divides, rather than a model being trusted to. `divisible: false` is
a thing that is one thing; `split_asset` refuses on it.

### The catalogue: thirty shapes, and permission to invent a thirty-first

`src/domain/assets.ts`. An open `kind` slug is right and stays — it is what let a
playtest reach for a fostered heir, a claimant's seal and a hundred tons of rare
material without anybody having enumerated them. But an open vocabulary with no
anchors **drifts**: the same haul minted as `prisoners` one turn and `pows` the
next, atomic here and divisible there, priced at 12 a head by one call and 400 by
another — and every one of those is a difference the negotiation layer can see
and cannot reconcile.

`ASSET_ARCHETYPES` is the anchor, and it is the same division of labour as
`classifyPrinciple`: **the model is good at judgement and unreliable at lookup**,
so it decides *that a thing was taken* and the table decides *what that kind of
thing is like*. Thirty entries in four groups — **people** who can be ransomed
or turned, **paper** that proves or authorises, **stuff** that is counted and
consumed, and **fixtures** that stand on a world and produce.

An archetype is a **default, not a restriction**. `create_asset` accepts any
slug; when the slug is a known one the reducer fills in what was not stated and
**corrects** `divisible` and `uses`, which are the two fields whose being wrong
quietly breaks a later trade — a prisoner haul that will not divide cannot be
ransomed in lots, and an instrument with no `uses` is exercisable forever. A
**fixture** archetype it refuses outright: those are raised by a `found_fixture`
programme, whose yield `fixtureYieldFor` derives from `modifies`.

The table is **substituted into the prompt at call time**, never pasted into the
`.md`. A copy restated in Markdown is a second opinion that will eventually be
wrong and will fail silently, which is exactly the drift `prompt-drift.test.ts`
exists to catch for hull prices.

> Ordering caught this the hard way: the archetype resolution originally ran
> *after* the location and presence guards, which read the raw op. So an
> `exchange` — a fixture by catalogue and not by declaration — skipped both and
> landed on ground its owner had never reached. The guards read the resolved
> shape now.

### A worth nobody has settled

`speculative` and `valueRange`, the answer to *"a chart that is false"*. The
obvious build was a **claimed** value beside a **true** one, rendered differently
to buyer and holder — which would have made this the first place in the game to
put a deliberate lie into a document two personas bargain over, against the rule
that makes the state block authoritative precisely *because* it never lies.

A range says the honest thing instead: **nobody knows.** An unassayed seam, a
chart of a passage nobody has run, a defector's claims, a relic of disputed
provenance — each is worth somewhere between two numbers, and which end it lands
on is what the parties are really arguing about. The forgery needs no special
case at all: it is a wide band that resolves badly, and both ends were arguable
when it was sold.

Exactly one of `valuePerUnit` and `valueRange` survives `create_asset` — the
reducer clears the other — so there is never a second opinion about what a thing
is worth. `assetWorthTo` answers the **midpoint**, because every caller of it
wants one number; `assetWorthRangeTo` answers the band, and that is what the
prompts and the panel use, since the spread is the negotiation.

### Nothing could be destroyed, which is why an instrument was immortal

`state.assets` was only ever appended to and re-pointed — traded, ceded,
conquered, forfeited on a contingency. So prisoners could not be released, ore
could not be consumed, and `voidsOn: asset_lost` could only fire because
something changed **hands**, never because it ceased to exist. A playtest wrote a
claimant's seal into escrow and couriered it to a rival's Legate — the best move
of that campaign — and the seal was still there the next turn, exercisable again
forever.

`consume_asset` closes it, and which counter it draws down is a property of the
thing rather than of the op: an **instrument** (`uses !== null`) is played — a
writ once, a set of cipher keys three times — and everything else is **stuff**,
spent by `quantity`. Both reach zero the same way and the row is removed when
they do.

It is deliberately **not** bound by `boundPayloadsToOutcome`. Consuming is a
*cost*, and the rule that pass enforces is that a failure emits what the attempt
cost and not what the player wanted: powder burned on a demolition that did not
work is still burned.

### Nobody declares an asset into existence

An asset is always the **outcome of a resolved attempt**, never a thing a player
says they have. That closes the value-inflation question rather than answering
it: the problem was never how much an invented asset is worth, it was that it
could be invented at all.

| origin | how |
|---|---|
| a successful attempt | `create_asset` from the resolution pass, **only of a kind the arbiter named in the overt part's `yields` before the roll** (journal version 25), stripped by `boundPayloadsToOutcome` on a failure and **halved** on a partial — an asset has a magnitude, unlike an operative, who is placed or is not |
| a fixture | only a `found_fixture` **programme** — `create_asset` refuses any stat yield; see "A fixture is infrastructure" |
| a world changing hands | anything with that `atSystemId` goes with it |
| **the seed** | nine, authored — four cargo (one per power except the Combine) and five split fixtures (one apiece) |

**A prize is named before the roll** (`docs/design-2026-10-17-intent-ops.md`
§4). Routine court acts at DC 5 came back with sellable charts, contraband and
dossiers on a critical success (playtest 2026-10-15, A10): the prize was
invented after the dice, by the pass with every reason to be generous. The
arbiter's overt part now carries `yields` — the kinds of thing the attempt could
bring back, empty for nearly every act — and `prizesAsRuled` drops any
`create_asset` of another kind, the way `sendsAsRuled` drops a send nobody
ruled. A reaction may not write `create_asset` at all (`OP_PATHS`), having no
ruling. What a battle yields is still only its captured officers.

`create_asset` is refused from an **accord** (`declared_only`): a conversation
trades what exists and cannot conjure what does not. It is also refused when the
actor is not the holder — you cannot survey ore into somebody else's warehouse.

**The seed is not an exception to the rule, and the distinction is the whole
of it.** The rule governs what a *model* may do, because the problem was never
how much an invented asset is worth — it was that a persona could invent one.
The seed already authors treaties, commitments and debts; an authored asset is
the same kind of thing, and it passes through no model at all.

They ship because the opening board was empty, and an empty board defeated the
feature. For the first several turns of every campaign the only things two
powers could bargain over were worlds, hulls and money, and
`serializeTheirAssets` showed each persona an empty shelf — which is precisely
the state it was built to replace. Nothing could be ransomed, no file bought,
and the gains-from-trade argument that makes `valuePerUnit` per-faction had
nothing to price.

Four properties of the **cargo**, each load-bearing — the seeded fixtures below
are a different kind of thing and keep none of them:

- **None of them pays.** No `yield` anywhere. These exist to be traded, not to
  change the economy: four seeded income streams would be four new
  `MAX_ASSET_YIELD` flows on a board whose balance is already measured.
- **Each is worth several times more to a rival than to its holder** — the whole
  of why an asset is worth trading rather than hoarding.
- **Each stands on a world its holder controls**, so conquest can take it. An
  asset with no `atSystemId` is a note saying somebody has a thing.
- **Roughly equal**, at 400–500 to the best buyer, so no opening position is
  decided by what a power happens to be holding.

The Combine holds no **cargo**, and that is not an oversight: its shelf is the
paper — three debts, and `assign_debt` is how a creditor sells one. The richest power on
the board is the one whose tradeable inventory is claims on everybody else,
which is that faction stated as a balance sheet.

One of the four is **speculative**, which had never been seen in a campaign: a
set of Imperial line-of-battle drawings complete but for the yard notes that
made them buildable. What that mechanic is for is a thing whose worth nobody has
settled, and a design nobody has built from is the honest case — the argument is
whether they can be used at all, not what a ton of something costs.

**And it is created where its owner already stands.** The presence guard
covered fixtures and producers only, so the ordinary haul walked past it —
`atSystemId` is what makes an asset losable, which is exactly as much a claim on
ground for a crate of prisoners as for a mine. Measured in a playtest: a
declaration ordering an attack on Threx created *"six crew who laid down arms"*
**at Threx**, a turn before the fleet arrived and the landing was fought, and a
failed landing would have left the prisoners in hand anyway. A fleet under way
is in `order.force` and not in `system.ships`, so an attacker in transit stands
nowhere and the widened guard catches exactly that: the spoils of a battle are
the reducer's to create once the battle has happened. The attack itself is
untouched — a refused prize does not cancel the war.

`transfer_asset` runs the other way. Giving your own away needs nobody, so it is
declarable; **taking** another power's needs them, so it is refused from a
declaration with `needs_consent` and reachable from an accord — the same rule
`terms.territory` follows.

### And five fixtures, because cargo cannot demonstrate the other half

Those four are all things you carry, and half the catalogue is things that
**are** the ground. A mechanic nobody can point at on turn 0 is one no persona
reaches for and no player learns exists — the argument that put cargo on the
opening board in the first place — so the seed stands a fixture on one world per
power.

**Keyed on the ground.** Each one names, among the two attributes it modifies,
the one `WORLD_TYPE_STAT` gives the world it stands on: a reactor on an
industrial moon, a garrison school on hard ground, an undermarket on a world
that never sleeps. That is the same claim the terrain bonus already makes, said
as a building — and it is what makes the modifier legible from the map, since
you can see what a world is and therefore what is likely built on it. *Among*
rather than leading, because `modifies` is in canonical stat order: an influence
pair can only lead with influence when paired with resolve, so insisting on the
lead would pick the archetype by alphabet rather than by what the world is.

| power | world | type | fixture | |
|---|---|---|---|---|
| Meridian | sek-4 Brannix | earthlike | `chamber_of_commerce` | +1 industry, +1 influence |
| Iron Vigil | tor-2 Kalzir | arid | `military_academy` | +1 might, +1 resolve |
| Ojjul Nar | ilv-2 Shalka | earthnight | `black_market` | +1 guile, +1 influence |
| Arkane | ark-1 Arkane Prime | earthnight | `research_lab` | +1 guile, +1 industry |
| Drajk | ark-5 Tulgarn | industrialmoon | `power_plant` | +1 industry, +1 resolve |

**All five are SPLIT fixtures, and that is the load-bearing decision.** The first
version seeded *pure* archetypes at half of `MAX_ASSET_STAT`, which is a thing
the catalogue cannot say: a `military_base` is two points of might by its own
entry, so a seeded one worth a single point made the same named kind mean two
different things depending on where it came from. A second source of truth about
what a fixture is — the defect this file records everywhere else, reintroduced as
a tuning knob.

A split says the same thing honestly. The budget is the full `MAX_ASSET_STAT`
either way and a two-attribute kind divides it, so each of these is worth one
point on each of two stats **by exactly the arithmetic the reducer runs when a
player founds one**. The seed calls `ASSET_ARCHETYPES` and divides, rather than
writing the answer down.

It also gets what the half-budget was reaching for, and gets it as a consequence
rather than a discount. Pure fixtures at the full budget put three powers **on the
20 cap on turn 0** — the Vigil's might, the Combine's guile, the Closing's
resolve — and a scale whose ceiling is where you start has nothing left to play
for. Spreading two points over two attributes is what keeps everybody under it.
A test asserts that property directly: no fixture may be the thing that puts a
stat on the ceiling.

**Five distinct kinds, and every attribute covered**, so nobody opens with a
modifier everybody has — the failure `WORLD_BONUS_THRESHOLDS` was set at two to
avoid, and easy to walk back into here, since a fixture on every held world
gives four of the five powers a point on four stats apiece. The second attribute
is what the power *is* where the first is what the ground is: the Authority's
chamber both brokers and builds, the Remnant's school holds as well as fights,
the Combine's undermarket hears things, the Closing draws its own hulls because
nobody will sell it one, and the Confederacy's plant does not go dark.

**The Combine gets one**, unlike the cargo. Its shelf is the paper because a
fixture is not a thing to sell, so the argument that kept it off the tradeable
board does not reach this at all.

**Each stands on a world that can be taken**, which is the whole of why a fixture
sits somewhere rather than on a balance sheet: `fixtureBonus` pays only while its
holder is still over the ground, so storming Tulgarn does not merely cost Drajk
a world, it costs it the slipways.

**Priced at nothing**, deliberately. A fixture is refused by `transfer_asset`
from both paths, so a figure on one is a number no bargain can ever settle — and
`serializeTheirAssets` filters a counterparty's shelf by what the viewer would
pay, so a priced fixture would advertise itself as being for sale.

**Which world each sits on was measured, not chosen.** `pnpm balance 30` is the
historical **6/8/5/5/1** with the 58/42 mix and the poorest net at 8, and
`pnpm fleetlab` is byte-identical — but only after one move. Arkane's fixture
began as an `arsenal` at Pell Reach, and its point of **might** took the Drift
from five worlds to six off the Vigil, dropping the galaxy to 64/36 and Drajk to
−22. Every assertion in `tests/balance.test.ts` still passed, because the bounds
there are deliberately loose; what it actually did was flatten the one faction
on the board whose doctrine is that it does **not** expand. Moved to a
`research_lab` at Arkane Prime, which touches neither might nor resolve, the run
is identical to the one before any of this existed.

That is the caution this whole section is under: a fixture reaches `effectiveStats`
and `effectiveStats` reaches every check, every yard and every contest, so a
point handed to the right power on the right stat is not a flavour detail.

Seven existing tests broke and all seven were right to — they pinned
`effectiveStats`, `terrainBonus`, `maxCommitmentIncomeFor`, a `stat_debuff` and a
commander passive against the seed's **base** stats, which now compose a fixture
term too. Each was isolated by clearing the seeded fixtures rather than by
adjusting its expected number, the same way the dissent tests clear
`commanders`.

> A campaign journaled before this replays differently, because `replay()`
> rebuilds from `createSeedState` and the seed moved. Nothing is done about
> that, for the reason the faction rename gives: `saves/` is gitignored, a save
> is a local artifact of one machine, and a permanent migration script carrying
> a one-time seed edit has no ongoing job.

### A fixture is drawn on the world, not in the warehouse

It rendered under **Held** on the Treaties panel, beside prisoners and ore and
under a chip saying what the keenest buyer would pay — which is three claims
that are false of a fixture at once. It cannot be handed over, it cannot be
pledged, and no buyer can ever pay anything for it.

`fixturesAt` puts it on the **System** panel instead, beside the garrison and the
ships, which is where the question it answers lives: *what is built on this
world, and what does taking it get me*. Exactly the correction the operative
list took when it moved off the Treaties panel, and for the same reason — a
mechanic whose whole nature is that it is SOMEWHERE was answerable only from a
global list.

Shown **whoever holds it**, and not scoped by viewer: a plant, a base or a
hospital is a structure on a surface, visible exactly as `system.ships` is
visible. What stays hidden is that power's **orders**, which is a different
question. The holder is named rather than assumed, because a fixture pays whoever
stands over the world and that need not be the power that built it.

### What makes it bite

The failure this had to avoid is the one the playtest found thirteen times: a
record that sits in a list and changes nothing.

- **`voidsOn: asset_lost`** is what makes a hostage a hostage. The pact holds
  while the thing is held, and `target` names an asset rather than a faction —
  the one condition kind where it is not a power.
- **A world takes what sits on it.** `atSystemId` is what makes an asset
  losable, and the difference between a hostage and a note saying somebody has
  a hostage.
- **It is priced in the prompt, on both sides of the table.** `serializeAssets`
  shows a power its own holdings and which *other* powers value each and roughly
  at what; `serializeTheirAssets` shows what the power across the table is
  holding **that this one wants**. Without the second half a persona could put a
  price on nothing — it saw its own shelf and had no way to know the Combine was
  sitting on forty of its crews, so the only things it could ever bargain for
  were worlds, hulls and money. Scoped by value to the viewer, which is sharper
  than it looks: listing a rival's whole warehouse would be an intelligence leak
  dressed up as a shopping list.
- **A concession can name one.** `Concession.assets` carries ids, and
  `groundInConcessions` holds a `transfer_asset` out of the *other* party's hands
  to the same standard a world is held to — because an asset is a **record**, so
  *"you can have your people back"* names no id and nothing downstream can pick
  which haul was meant. The power holding them resolved it when it said so.
  Giving your own away still needs no record at all.

### Cargo, fixture, and a thing that works

The class started as cargo. Everything it could describe was something you
carried — prisoners, ore, an heirloom — and that is only half of what a campaign
reaches for: **a mine, an exchange, a theatre are assets too**, and they differ
from cargo on exactly two axes. They cannot leave the world, and they *do*
something every turn. Two fields, and each closes a hole the first version had.

**`portable: false` is a thing that IS the world.** `atSystemId` already made an
asset losable, and said nothing about whether the thing can be handed over on
its own — the difference between a hold full of ore, survey robots that can be
crated up, and a mine. A fixture is refused by `transfer_asset` from both the
declared and the negotiated path, and changes hands **only** through cession or
conquest, through `assetsGoWithWorld` in the reducer: every way a world gains a
holder — `transfer_control`, a storming, a cession, a world joining — moves what
stands on it. That was claimed here for a long time while only
`transfer_control` did it, so a world stormed in battle or ceded left its
fixtures, cargo and prisoners with the power that lost it; in the harness, the
factory on Torrek Anchorage stayed Meridian's after the Vigil took the world on
turn 20. Pinned to `JOURNAL_VERSION` 21 (`LegacyRules.assetsGoWithWorld`); the
board does not move. A world that rises to nobody moves nothing. It also cannot be pledged as collateral —
a contingency naming one is dropped with a note saying the true thing, which is
that the world already carries the mine, so pledge the world.

A fixture with no world is rejected. So is a yield with no world, and that one
is a design rule rather than a technicality: **a thing that pays must sit
somewhere it can be taken.** Without it a producing asset would be a perpetual
income stream with no counterplay whatever — unraidable, unblockadeable,
unconquerable — the one shape this economy has consistently refused.

**`yield` is what it does every turn**, a closed union of four for the reason
`OrderEffect` and `VoidCondition` are closed. Where each is applied follows the
rule the agent effects already set, rather than being decided afresh:

| kind | applied | why there |
|---|---|---|
| `credits` | `ledgerFor`, as `assetYield` | a flow that mutated the treasury each tick would compound instead of recurring — the same argument as `commitmentFlow` and `income_penalty` |
| `stat` | `effectiveStats`, as `fixtureBonus` | a per-turn mutation of a stat compounds instead of recurring; read beside terrain and the officer's passive |
| `dissent` | `tickTurn` | accumulates and decays on its own clock, like `sedition` and `hull_damage` |
| `asset` | `tickTurn` | a stockpile grows; it is not a figure read fresh |

### A fixture is a modifier on the power holding the ground

The three original fixture archetypes were each described as *"nobody wants
it"*, which is true of the paperwork and false of the thing: **a fixture is what
makes the ground under it worth taking.** A factory is industry, a university is
guile, a hospital is resolve.

`MAX_ASSET_STAT` (**2**) is what **one** fixture is worth; `MAX_FIXTURE_BONUS`
(**4**) is what all of a power's fixtures can add to one stat, summed and then
clamped. Those were the same number until the fixture became a programme, which
meant a second plant on a stat was worth literally nothing — see "A fixture is
infrastructure" below for why they separated. It pays only while its holder
still stands over the world, and since a fixture changes hands with the world,
**taking the ground takes the benefit**.

That closes a loop: `yardCapacityFor` reads `effectiveStats().industry`, so a
captured factory really does lay down more hulls for whoever took it.

**One budget, one or two attributes.** A fixture is worth `MAX_ASSET_STAT` in
total however it is split — two points of influence, or one of influence and one
of guile. The split is a **trade, not a bonus**: spread over two attributes at
full value on each, a fixture would be worth twice one that concentrated.
Nobody states the figure any more, so nothing needs trimming: `fixtureYieldFor`
derives it from the archetype, and `create_asset` refuses any stat yield at all.

**Two is the cap and it is a real one.** At a budget of two, "up to two stats" is
the only split the integers allow — a half point does not exist on a 1–20 scale,
the same granularity argument that took a lifter's half loss on the troops
rather than on the hull count.

`AssetArchetype.modifies` names the attributes and `fixtureYieldFor` divides the
budget over them — one definition, read when a programme lands and by the seed,
so there is no second opinion about what a foundry is worth.

**Fifteen of them: five plus `5C2`**, so the catalogue covers every attribute and
every pair of two. Complete by construction rather than by whatever anybody
thought to add — a model reaching for a plausible fixture finds an archetype
behind it, which is the table's whole job. A test asserts the *coverage* rather
than the contents, so a sixth attribute fails the suite rather than quietly
leaving forty-five per cent of the pairs unnamed.

| | pure | | split | |
|---|---|---|---|---|
| might | `military_base` | might+guile | `special_forces_command` | soldiers who are not seen |
| guile | `university` | might+industry | `arsenal` | guns built where they are proved |
| industry | `factory` | might+influence | `defence_contractor` | sells force and lobbies for it |
| influence | `stock_exchange` | might+resolve | `military_academy` | holds as well as fights |
| resolve | `hospital` | guile+industry | `research_lab` | designs what the line builds |
| | | guile+influence | `black_market` | an exchange that also hears things |
| | | guile+resolve | `security_bureau` | watches, and does not rattle |
| | | industry+influence | `chamber_of_commerce` | makes things, and is heard |
| | | industry+resolve | `power_plant` | does not go dark under siege |
| | | influence+resolve | `civil_service` | speaks for them, steadies them |

They are named for what they are rather than for what a fantasy would call them
— the first set read as a guild hall and a cloister — which is also what makes
the mechanic legible: nobody has to be told what a factory improves.

### A fixture is infrastructure: bought, run, and bounded by the ground

A fixture was **free and slotless**. `create_asset` charged nothing, a
successful check could mint one on any world a power stood on, and the only
limit was a clamp equal to one building's budget. Against the rest of the game —
`fortify` at 45 credits for one world's garrison ceiling, an officer at 120 who
can die — it was the only permanent compounding thing with no price at all, and
five declarations bought +2 on every stat, which is exactly the weakness-paper
the faction sheets are built to prevent.

The goal was stated as: players should build fixtures **naturally, the way they
build fleets**, and the effect should **balance itself**. Fleets do that with no
cap anywhere — you pay for them, you keep paying for them, and income decides
where a navy settles. So a fixture now works the same way, with the map as the
third bound.

**1. The ground decides what can stand on it.** A fixture must name, among the
attributes it modifies, the one `WORLD_TYPE_STAT` gives its world, and **a world
carries two, no two of one kind** (`MAX_FIXTURES_PER_WORLD`,
`fixtureSlotRefusal`), counting programmes under way so two cannot race for a
slot. It carried one until journal version 11 (`twoFixtures`); the second slot
lets a world be a black market *and* a research lab, never two black markets,
and both must still name the ground's stat. That is the self-balancing
mechanism rather than a restriction on it: how far a power can raise a stat is how many worlds of that kind it holds —
visible on the map, different for every faction, and takeable. On the opening
board nobody holds more than two of a kind, and the weaknesses land where the
sheets put them:

| | might | guile | industry | influence | resolve |
|---|---|---|---|---|---|
| Meridian | 0 | 1 | 2 | 1 | **0** |
| Iron Vigil | 1 | 1 | 1 | 1 | 0 |
| Ojjul Nar | 1 | 1 | **0** | 1 | 1 |
| Arkane | 1 | 1 | **0** | 1 | 1 |
| Drajk | 0 | 0 | 2 | **0** | 2 |

Meridian's defining weakness is resolve 9 and it holds no world that could carry
a hospital; Drajk's is influence 8 and it holds no earthlike world at all. The
only way up is to take the ground first, so patching a weakness stops being a
purchase and becomes a war aim. Raised on ground a power **holds**, not merely
orbits — presence is enough to fortify a world, but a fixture is an institution
a power staffs.

**2. It is a construction programme.** `found_fixture` is an `OrderEffect` on
`construction_infrastructure`, `industrial_conversion` or `retooling`, and
`create_asset` refuses any stat yield — by archetype and by yield, since a
portable thing carrying one would reach `fixtureBonus` and walk around every
guard. One way in, and it is almost entirely machinery that already existed:
paid at issue, a category floor so a foundry cannot be raised in one turn,
`boundPayloadsToOutcome` gating it on the check, and — new for fixtures —
**visible as a rumour and interruptible**, which puts it under the fog doctrine:
long projects are worth hiding and worth raiding. It lands for **whoever holds
the world when it completes**, the rule `develop_system` and `fortify` follow, so
a power that loses a world mid-build has built its conqueror a factory; and the
slot is re-checked on completion, so a programme finishing on ground somebody
else has built on raises nothing. The minted record goes through `AssetSchema`,
because a spread put `id` last where a round-tripped save puts it first and
`verifyReplay` failed on the same bytes in a different order.

**A declared build is the ruling's, not resolution's** (playtest 2026-11-06).
The arbiter names each fixture an overt part raises in `founds` — a catalogue
kind and a world — or, when it names none, `foundsInWords` reads the one kind
and the one held world the player's words name. `foundingRefusal` checks it on
the board before the roll (held, the ground's stat, a free slot, the price), so
a build that cannot land is turned away free; it is rolled on the kind's own
attribute; and `foundsAsRuled`, first in `holdToRuling`, replaces whatever
`found_fixture` resolution wrote with the ruling's. Before it, resolution had
to remember to write the op, and a factory came back as an income charter and
a defence contractor as nothing at all. A **partial** raises the fixture at
`MAX_DURATION` rather than nothing, and a **failure** of a declaration that was
only the build carries no `spend` beside it. No journal pin: all of it runs at
declare time, and the journal records the ops that came out. The System tab
draws a fixture under construction faint, beside the ones standing, and each
kind that can be built there with a **build** button, faint when it cannot.

**3. It is priced like a fleet: bought, then kept.** `FIXTURE_COST` (120) at
issue, and a running bill — `fixtureUpkeep`, its own `Ledger` line and its own
term in the briefing — that **rises with the count**: the Nth fixture costs N ×
`FIXTURE_UPKEEP` (10), so running `n` costs `10 · n(n+1)/2`. No second
insolvency rule: the bill competes with fleet upkeep for the same income, so a
power that overbuilds lays up hulls through the attrition path that exists.

**Flat pricing was the obvious build, and it measured regressive.** A stat point
is worth about the same to every power, so a flat price on a flat-value thing
is a constraint only on whoever cannot pay it. Swept flat, the three rich powers
finished every run on 10–12 points of fixture bonus — about +2 on every stat —
whatever the price, because a 4,000-credit treasury clears anything the poor can
also pay; raising it only stopped Arkane and Drajk building, which **widened**
the gap. Fleets do not have that problem because upkeep scales with what you
run, and a triangular bill is the same property for buildings: the first is
cheap for anybody and the sixth is dear for everybody.

**4. The clamp separated from the budget.** `MAX_FIXTURE_BONUS` is 4, a backstop
rather than the mechanism: a second plant on a stat is worth something for the
first time, and the ground plus the bill are what actually bound a power.

**Swept, over 30 played turns with the bots raising fixtures:**

| cost / upkeep | board | poorest net | raised | fixture points |
|---|---|---|---|---|
| flat 150 / 4 | 5/9/5/6/0 | −27 | 20 | 11/12/10/10/0 |
| flat 150 / 20 | 6/6/6/6/1 | 63 | 15 | 11/12/12/**2/0** |
| rising 150 / 6 | 6/6/6/5/2 | −14 | 16 | 10/12/10/4/4 |
| rising 100–150 / 8–12 | **6/6/6/6/1** | −4 to 3 | 8–14 | 6–8/8–12/6–10/2–4/2 |
| **rising 120 / 10** | **6/6/6/6/1** | **−4** | **12** | **6/10/10/4/2** |
| rising 175 / 10 · 200 / 8 | 6/7/6/6/0 · 6/8/5/6/0 | −17, −15 | 9, 10 | Drajk 0 |

Every cell of the 100–150 × 8–12 region gives the same board, the Confederacy
keeps a world, and the two poorest powers still build; above 150 it is wiped
out. 120/10 is its middle. The board is **more even than without fixtures**
(6/7/6/6/0 before), which is the self-balancing claim measured rather than
asserted.

**The bots build them**, because a fixture nobody builds is a fixture nobody has
measured — the lesson `monopolist` taught. `raise` in `initiative.ts` founds one
at a time, only while solvent against the price and the **marginal** upkeep the
next building adds, and `fixtureKindFor` picks what: the pure archetype for the
ground first, and in a world's second slot the split pairing the ground's stat
with the power's strongest other one. Without it the harness could not see any
of the above: with the bots not raising, the board is simply the one it was.

**Every bare world before any second slot.** Stacking both on the best world
was tried first and moved the board — the Vigil's second building at Vantic was
a split carrying might, and Threx fell on turn 10 instead of 18. Filling empty
ground first is what the bots did under one slot, and in the harness they never
reach a second: upkeep stops them before they run out of empty worlds, so the
board is unchanged and the second slot is headroom for whoever can pay for it.

**Replay is not versioned for this, deliberately.** The seed moved earlier on
this branch (the seeded fixtures), so no journal written before it replays
faithfully anyway, for the reason the faction rename gives; an exemption pinned
to a new version would guard nothing. `fixtureUpkeep` and the new clamp are also
read-side — `ledgerFor` and `effectiveStats` — where a legacy flag cannot reach,
the same position the terrain bonuses are in.

### A fixture is built on purpose, by the attribute it is made of

A fixture is **the one asset kind that is not a prize.** Prisoners and salvage
are things an attempt *comes away with*, so they ride on whatever check the
attempt happened to be — but a factory is a thing a power sets out to build, and
nothing tied the building of one to being any good at building. A successful
`influence` check to charm a governor could mint a foundry as a byproduct,
because a fixture was governed only by the band it resolved in.

It is a `found_fixture` programme now, so what is refused is the **payload**,
never the order — the rule the rest of `boundPayloadsToOutcome` follows. The
ground is broken and the programme runs; it simply raises nothing.

Three paths could reach one and each is closed:

- a **declared action** founds a fixture only when the check was against its
  primary attribute — `modifies[0]`, canonically ordered and therefore stable.
  The arbiter picks the stat from what the player actually described, so a
  player who wants a fixture has to *say* they are building one, and be good at it.
- a **reaction** has no check behind it at all, so it founds nothing. The rest of
  an NPC's ops stay unbounded — it is answering the turn, not rolling for it —
  and the correction batch is filtered too, since a retry that re-emitted the
  fixture would otherwise be the hole.
- an **accord** passes through the same filter with no check behind it, so a
  construction programme agreed across a table raises nothing either.

**And a fixture is not half-built.** A partial delivers a reduced *prize*, which is
what `quantity` is for — but a fixture is `quantity: 1` and atomic, so halving it
delivered a whole one. That is the shape that shipped a 100% discount wearing a
50% label when a one-hull lift loss was halved.

Enforced in `boundPayloadsToOutcome`, where outcome-dependent filtering already
lives, and **above its early return on success** — because the question a fixture
asks is not how well the attempt went but whether it was the right *kind* of
attempt. Array identity is preserved when nothing is refused, which a test pins.

**The seed is not bound by any of it**, for the reason it is not bound by
"nobody declares an asset into existence": the rule governs what a *model* may
do, and a seeded fixture passes through no model at all.

Bounds, each answering a specific way the field could be turned into free money:

- **`MAX_ASSET_YIELD` (25), trimmed not rejected**, set beside
  `MAX_COMMITMENT_INCOME` because it is the same size of thing: a standing
  arrangement paying a little, forever. **Only the paying direction** — a thing
  that costs its holder to keep is uncapped, for the reason a commitment's costs
  are.
- **`MAX_ASSET_DISSENT` (2), clamped**, set at `DISSENT_DECAY`. A theatre may
  **double** the natural repair rate and may not outrun it; one refusal costs 8
  and a compulsion breach 15, so nothing built out of assets buys a leader out of
  governing badly. It moves the holder's **own** dissent only: turning a rival's
  people against it is `sedition`, an operative's work, and an asset that could
  do it would be that mechanic at none of the cost.
- **A producer merges into one growing stockpile** at the same world rather than
  minting a row a turn — thirty turns of a mine is one pile of ore, not thirty.
  Same lesson as `normaliseStack`: a record whose shape depends on its history is
  a record nobody can read. What a mine makes is portable even though the mine is
  not.
- **A yield pays only while its holder still stands over the world** — holds it,
  or has ships there — and one can only be created where the actor already
  stands, the same presence line interdiction, suborning and a works payload
  draw. Without the first, an abandoned mine pays forever to a power with nothing
  there and "it must sit somewhere it can be taken" buys nothing; without the
  second, a power surveys a mine into a rival's ground it has never reached.
- **A producer does not split.** Halving a mine would double what it produces for
  nothing. A going concern is one thing whatever its `quantity` says, and what it
  makes is the divisible half.

### A fixture can be hurt

Borrowed from *Stars Without Number*, where faction assets have hit points. A
fixture carries `Asset.damage`, one point per point of its budget, and **each
point costs a point of its yield**, off the last attribute first
(`workingStats`) — so a split fixture usually loses the power's half before the
ground's. A `sabotage` operative with the `fixture_damage` effect strikes the
host's best working fixture each turn it succeeds. A wrecked fixture yields
nothing and **is still charged upkeep**, which is the price sabotage puts on a
rival; a `repair_fixture` programme (construction, conversion or retooling, on a
world you hold, `FIXTURE_REPAIR_COST` 40 a point) puts it back. Repair is a
ground improvement, so it lands for whoever holds the world, and
`boundPayloadsToOutcome` halves or strips it like any payload. Nothing in an old
journal can carry either, so neither is pinned.

### Promissory notes: a favour signed in advance

`NOTE_KINDS` in `diplomacy.ts`, borrowed from *Twilight Imperium*. Every power
opens holding one note of its own (seeded, `ast-0-9`…`ast-0-13`, paper, worth
nothing to its issuer and `NOTE_VALUE` to anyone else). Given away —
`transfer_asset`, which needs nobody for your own — the holder calls it in with
`play_note`, an ordinary op the arbiter prices as `trivial`, because **a note is
consent given ahead of time**. What it calls into force, for `NOTE_TERM_TURNS`
(5), is a mechanism that already exists:

| note | issuer | when played |
|---|---|---|
| most-favoured terms | Meridian | `trade_accord`, and `NOTE_INCOME_SHARE` (25%) of the issuer's richest world |
| escort of the line | Iron Vigil | `mutual_defense` with `NOTE_ESCORT_HULLS` (6) pledged by the issuer |
| line of credit | Ojjul Nar | a credits `Loan` of `NOTE_CREDIT` (300) at `NOTE_CREDIT_RENT` (15) |
| sanctuary | Arkane | `basing_rights` |
| safe passage | Drajk | `trade_accord` — the issuer raids nothing of the holder's |

Keyed on `Asset.note`, never on the issuer's id. **It comes home when played**,
as in *Twilight Imperium*: the favour is spent, and the issuer chooses afresh
whether to hand it over again. Refused while the two are at war (a favour given
in peace), when what it gives is already in force (rather than superseding
something possibly better), and against an exclusive arrangement either side
holds. A note is never spent (`consume_asset`) and never minted
(`create_asset` of `promissory_note`). The seed is pinned to `JOURNAL_VERSION`
12 (`createSeedState`'s `notes`).

### Goods: worth nothing to the power that makes them

`COMMODITY_PER_TURN` in `diplomacy.ts`, borrowed from *Twilight Imperium*'s
commodities. Each power makes `COMMODITY_PER_TURN` (2) of its own goods a turn
(`Faction.commodity`) at its best world, to `COMMODITY_CAP` (12), worth nothing
to it and `COMMODITY_VALUE` (10) a unit to anyone else. **It pays when somebody
else holds it**: handed over, carried by a `trade_accord` whose
`terms.commodities` names the maker, or taken with a world — and one place pays,
the tick, which sells any goods held by someone other than their maker. That is
what makes peace worth something every turn rather than once: almost every
mechanic between two powers is a cost, and this one costs the giver nothing.

It mints money, which is the point and the bound: production is fixed, so the
whole Rim can create at most 100 a turn, and only when every power is giving
its goods away. The bots trade them by exchange — see *"What two powers agree
without a channel"*. Seeded at `JOURNAL_VERSION` 12 (`createSeedState`'s
`commodities`).

### Intelligence is not an asset; a dossier is

*"A piece of intelligence held exclusively"* was on the original asset list and
cannot be an asset, for a reason that has nothing to do with schemas: **nothing
prevents a player from simply saying it.** Diplomacy is free text. A power that
knows where the Vantic keels are laid types that sentence into a channel and the
knowledge has moved, whatever any record claims. An object you can hand over by
talking is not an object.

So the line is drawn at the source, and it is drawn cleanly:

| | what it is | how it moves |
|---|---|---|
| the `intel` agent effect | **knowledge** — live, derived from an unexposed operative, gone when they are burned | disclosed, for nothing, by saying it |
| a `dossier` asset | **paper** — a file compiled, sealed and handed over | `transfer_asset`, at a price |

**What an operative produces is never an asset.** It may still be real
consideration in a bargain — *"I'll tell you what my watcher saw"* is a genuine
thing to offer — it is simply not a thing that changes hands, so
`prompts/resolution.md` forbids writing it as one.

**A dossier is the one asset kind an accord may create.** That looks like a
loosening of *"a conversation trades what exists and cannot conjure what does
not"* and is actually an application of it: nothing is being conjured, because
the seller already had the knowledge for free and could have disclosed it in the
channel. What the deal makes is the record.

Three things are **forced** rather than trusted, and together they are why this
stayed small:

- **atomic**, so there is no half a file — which is what removes the question of
  how value divides, and with it any need for a decay model;
- **no location**, because a record of a conversation is not standing on a world
  to be seized with it;
- **no yield**, since paper produces nothing.

What is left is exactly one thing: a natural per-faction value, which is the
whole of what makes a file worth buying. `heldBy` may be either party when the
op comes from an accord — across a table the other power said in its own voice
that it holds the file — and on the declared path the ordinary rule stands, so
you still cannot put a document into somebody else's hands by saying so.

**What this deliberately does not do is make knowledge durable.** Buying a
dossier grants no visibility: the fog is still *"a snapshot, not a memory"*, and
a power that wants to see what a rival is building buys an operative, which is
the mechanic that exists, costs credits and can be burned. A dossier trades in
proof and leverage, not in sight.

### A contingency: "if X happens, Y pays Z"

`ContingencySchema` in `src/domain/arbitration.ts`, carried on a `Commitment`.
The largest single gap a creative playtest found: an underwriter wrote a
900-credit indemnity on the fall of a world and laid 450 of it off as
reinsurance, and what the world recorded was a commitment worth
`incomePerTurn: 0` and a line of narrative. **Only the premium was real** — so
the engine could price the flow *into* an insurer and never pay a claim *out* of
one, which is a subscription with no liability rather than insurance.

One feature, because *"if X then pay Y"* is the shape of **insurance, indemnity,
bounty, ransom, escrow, surety, war subsidy, success fee and the performance
clause of any bargain**. It was reached for unprompted in four separate turns of
one campaign.

**The trigger vocabulary is shared with `voidsOn`, not duplicated.** A condition
that can *end* a deal is exactly the kind of condition somebody insures against,
and the polarity already matched: `voidConditionMet` returns a reason when the
bad thing has happened, which is precisely when a contingency should pay. Closed
for the reason `OrderEffect` is closed — a predicate has to be right about every
case that will ever exist, a list has to be edited, and the edit is where the
thinking happens. `world_lost` was added for it.

**It fires once.** `firedTurn` is what makes this a claim rather than a
subscription; a thing that paid every turn its condition held would be
`incomePerTurn`, which already exists.

**It needs no ceiling**, by the rule every money mechanism here has converged
on: a transfer cannot invent a credit, so what wants guarding is its
conservation and the payer's ability to fund it, not its size. Trimmed to what
the payer actually holds, exactly as `terms.payment` is, and the shortfall is
said out loud.

**`assetId` is why assets were built first.** A contingency that could only move
credits is the narrow version — collateral forfeited on a default, a bond
surrendered, prisoners handed over when a world falls are all this mechanism
moving a *thing*. Both parties must have signed: a contingency naming a power
that is not bound by the commitment is dropped, the same rule
`Commitment.share` follows.

## Leverage: favours, secrets, ultimatums and what a power will give up

The obligations tree from the 2026-10-02 brainstorm. Records in `diplomacy.ts`
beside the other standing structures, the pure reads in `leverage.ts`, the
changes in the reducer. Journal version 13.

### A favour owed

`ObligationSchema`, borrowed from *Victoria 3*'s obligations and *Crusader Kings
III*'s hooks — **a promissory note with no fixed terms**: consent given in
advance, called in later, with the terms picked from a closed list at the call.
`call_obligation` makes the debtor `sign` a `non_aggression`, `ceasefire` or
`trade_accord` with the holder for `OBLIGATION_TERM_TURNS` (5) — a ceasefire
called on a power at war is a peace forced by a debt of honour, and leaves a
truce — or `support` an ultimatum of the holder's. A **weak** favour is spent; a
**strong** hook rests `OBLIGATION_REST_TURNS` (8) and stays, and while it stands
its debtor cannot back anybody against the holder — whether it declares for a
side itself or another holder calls a favour in to make it (`call: support`
obeys the hook and peace guards `back_ultimatum` does, from journal version 22,
`LegacyRules.hooksHoldOnCall`). `repudiate_obligation` is
priced like a broken pact: 25 with the holder, `PACT_BREAKING_REPUTATION_COST`
with every onlooker.

**A favour is also something to bargain with**, not only to call in. An accord
can spend one as consideration — `release_obligation`, *"forget what you owe
us, and the toll comes off"* — or sell it to the power across the table —
`assign_obligation`, as `assign_debt` sells a debt. A concession names the
favours it gives up in `Concession.obligations`, by id, so grounding holds a
release or a sale out of the other party's hands to the standard an asset is,
and `concessionWorth` counts each at `FAVOUR_WORTH` (100; a strong hook twice).
**Only a weak favour can be sold**: a blackmail hook's force is a secret the
buyer would not know, and a forgiven debt is owed to the creditor that forgave
it. A release moves no standing, or making a favour in one accord and letting
it off in the next would be a pump. **Calling one in stays on the declared
path** — it needs nobody's agreement, so from a channel it would be the same
act without its action. No journal pin: no old journal can hold either op.

**Calling one in is a declared action, never an accord** — `call_obligation`
is not in `EXTRACTION_ALLOWED`, and the arbiter prices it `trivial`, consent
having been given when the favour was made. Code holds it to that: a call-in
ruled a negotiation with its debtor is put back once, and its ruling is stamped
`reaches: their_paper` so the call is not left out (bughunt 2026-10-28); a declared demand, ultimatum, blackmail or publication is stamped `coercion` the same way (bughunt 2026-10-29). The Treaties tab lists your favours
both ways, with a **call in** button per term (and *back our ultimatum* while
you have one open) that writes the declaration on the command line; a blackmail
hook shows the secret it rests on, since it lapses the turn that stops being
true.

Made only where consent or proof exists: an accord (`establish_obligation`,
extraction only, always weak, grounded in the debtor having conceded
something), **a forgiven debt** (the debtor owes the creditor that let it off —
pinned to v13 as `LegacyRules.obligations`), and **blackmail** (strong).

### A secret, dug up

`SecretSchema` on a dossier, borrowed from *CK3*'s secrets. A watcher whose
operation succeeds also rolls its own d20, and on `SECRET_DISCOVERY_ROLL` (17+)
files proof of one thing its host is hiding — **typed from state, never
invented** (`secretsAbout`): an operative of theirs at work, a programme in a
secret category, an unpaid debt or an unreturned loan. Never one the owner
already has proof of, and never the watcher itself. Pinned to v13
(`LegacyRules.secrets`). A programme every other power already sees in full is
no secret, whatever its category (`secretsAreHidden`, journal version 26: a
watcher filed proof of Meridian's "secret" yards while the order's visibility
named all four rivals).

**A blackmail hook lasts exactly as long as its secret.** The obligation carries
the secret, and the tick lapses it the turn the secret goes stale — an operative
burned or recalled, a programme finished, a debt paid. Built without that first,
and measured: Meridian bought a hook on proof of a Vigil saboteur that was
caught two turns later, then used it to force the Vigil into a ceasefire nine
times over the next seventy turns — leverage over a secret long since out. It is
also the debtor's counterplay: end the thing they know, and the hook ends with
it. Bot-bought hooks now mostly lapse before they are called, since the
operatives they rest on are caught quickly; the board did not move either way.

`publish_dossier` costs the subject `SECRET_EXPOSURE_COST` with every other power
(10 for an operative, 5 for a programme, 6 for a default) and does what proof
does — burns the operative, puts the programme in the open. `blackmail` spends it
for a strong hook instead. Either way the subject resents the holder
(`SECRET_RESENTMENT`, 15). **Proof of something already over is old news**
(`secretLive`) and is refused: a burned operative, a finished programme and a
settled debt prove nothing worth paying for. A file bought across a table
carries no `secret` and can be sold, not used.

### An ultimatum

`DemandSchema`, borrowed from *Victoria 3*'s diplomatic play. **Coercion and war
were one act** — a power either asked in a channel or attacked. A demand is
public, names its terms from a closed list (`tribute`, `cession`,
`basing_rights`, `trade_accord`, `break_treaty`), and runs 1–5 turns.
Third powers `back_ultimatum` either side; a strong hook or a sworn peace keeps
a power from siding against the one it is bound to. It cannot be issued across
a peace or a truce: break that first, and pay.

At the deadline it is **conceded or it is war**. `concede_ultimatum` forms the
terms (`concedeDemand`, shared with the deadline) and the target resents it
(`ULTIMATUM_RESENTMENT`, 10). A power run by the bots concedes by arithmetic
when the issuer's side outguns its own by `ULTIMATUM_YIELD_RATIO` (1.5), in
battleship-equivalents (`sideStrength`); the player concedes by declaring it, a
model-driven power by its reaction, and a target in the issuer's own channel by
the transcript. Otherwise every party on each side goes to war with every party
on the other: regard set to `WAR_DISPOSITION_THRESHOLD` wherever it was warmer
— except a pair bound to peace or a truce by then: a backer that made peace with
the other side after declaring stays out of the war (journal version 33,
`peaceHoldsAtDeadline`). It comes due on the tick that starts `deadlineTurn`, so
the briefing's **Ultimatums** group (`ultimatumLines`) says *"within N turns"*
or *"before this turn ends"* — a demand made of the player was in the log alone
until it did.

**A cession comes out of the target's hands.** `cedeTerritory` moves a named
world from whichever party holds it, so an issuer that took the world by force
before the deadline ceded it back to the target when the target gave way
(playtest 2026-10-18). If the target no longer holds the world, nothing moves
(`cessionFromTarget`, journal version 26).

### What a power will give up

`concessionBudget` in `leverage.ts`, borrowed from *Burning Wheel*'s Duel of
Wits. **Code owns how much ground; the model owns the words.** A persona's
concessions were checked only for whether the ops matched them, and personas
are agreeable under pressure, so how much a power gave up was whatever the
conversation talked it into. Now it gives up at most `CONCESSION_BUDGET_TURNS`
(3) of its gross income per channel, scaled by the other side's influence (a
tenth per modifier point), its regard for them (±1 across the scale), and
leverage — a quarter per favour owed (a strong hook twice), for their ships over
its worlds, for a debt it owes them — clamped to 0.25–3×.

One unit for everything (`concessionWorth`): money at face, a flow at
`CONCESSION_FLOW_TURNS` (10), a hull at a battleship's price, a world at twelve
turns of what it pays, a thing at what it is worth to the power giving it up.
The persona is told its budget and what is already on the table; the session
strikes the persona's own concessions past it (`withinBudget`), in the order
they were made, and the channel panel says so. **Not verified live**: no model
call was made building it, so whether personas now stay inside the number is
what the next playtest should measure.

### What the bots do with it

Six rules in `initiative.ts`, added in `proposeFor` beside the covert ones so a
bot added later inherits them:

- **`demandTribute`** — a power whose war ethic takes money for leaving a
  neighbour alone (`expansionist`, `profiteer`, `opportunist`) demands a tenth of
  a neighbour's gross a turn, three turns to answer, of one it outguns by
  `ULTIMATUM_YIELD_RATIO`, has no warmth for, is not at war or at peace with, and
  is not already paid by. **Not the Vigil**, whose sheet will *"not accept
  payment to stand down; being bought is the insult"* — tribute is exactly that —
  and not the Drift, which takes no master and asks nothing. One at a time;
  self-limiting, since every concession costs the target's regard.
- **`watch`** — a watcher on the power the bot trusts least, at its best world,
  one at a time, always leaving a slot free for a saboteur. Aimed by standing,
  not by what there is to find: the fog hides a rival's secrets from the bot
  that would go looking for them.
- **`useProof`** — live proof published against a power the bot is at war with,
  spent for a strong hook on anyone else.
- **`callIn`** — a favour owed by an enemy buys a ceasefire; any other favour
  backs the bot's own open demand.
- **`backDemands`** — a bot declares against whichever principal it is at war
  with, never against a power holding a hook on it or one it is bound to.

**Measured.** Over 30 turns: six demands, five conceded and one war; twenty
watchers sent; eight proofs published. Over 100 turns, eighteen demands, sixteen
conceded, two wars, and two blackmails — both on saboteurs caught soon after,
so both hooks lapsed unused (see *"A blackmail hook lasts exactly as long as its
secret"*). Meridian squeezes
the Confederacy most. The board is **6/6/5/5/3** at 30 and at 100 turns, against
6/6/6/5/2 and 5/6/5/5/4 before — the Confederacy keeps a third world — and the
no-events control is 6/6/6/5/2 against 6/6/6/6/1. Nobody is eliminated and every
property `tests/balance.test.ts` asserts holds.

**Checked atomic, because the harness is not.** `endTurn` commits a bot's batch
atomically, so one rejected op discards its whole turn; the harness applies
batches partially and would hide that. Replayed with atomic batches over 30 and
100 turns, no bot turn is lost to a rejection.

## The raider's ledger, and heat

The pair from the 2026-10-02 brainstorm (§4.1 and §3.3), built together
because heat is what a raider pays for working without a commission. Records in
`diplomacy.ts`, heat in `heat.ts` (a leaf), the payouts and the notoriety events
in the reducer. Journal version 14.

### A bounty, held in escrow

`BountySchema`, borrowed from *Sins of a Solar Empire*'s pirate bounties.
`post_bounty` takes a power's own credits into escrow against a target —
trimmed to what the treasury holds, at least `BOUNTY_MIN` (25) — and posting
again tops it up. Prizes raided from the target pay out of the pool credit for
credit (`BOUNTY_RAID_RATE`), and every ton of the target's hulls destroyed in a
battle pays `BOUNTY_PER_TON` (15, a hull's own price), split among the powers on
the other side by the tonnage each brought. A bounty never pays its own poster —
that would be a withdrawal by another name — and `withdraw_bounty` hands back
what is left. The target resents the poster `BOUNTY_RESENTMENT` (10), once,
whatever the figure, and keeps the grievance after a withdrawal. Public.

**Raid bounties are a ledger line; hull bounties are not.** `raidBountyDraws` is
one allocation read twice: `ledgerFor` reports a power's share as `bounties`
and sums it into `net`, and the tick draws the escrow down by exactly the same
draws, so the pool and the ledger cannot disagree. It has to be a flow: built
first as a transfer outside `net`, the Confederacy's ledger read −40 to −110 for
thirty turns while its treasury climbed from 290 to 2,400, and the balance suite
read it as insolvent. A battle is not a rate, so hull bounties stay transfers in
the tick.

### Protection and a letter of marque: terms on a contract

Two typed terms on `contract`, which already carries the fee. **Protection**
(`terms.protection`, from *Distant Worlds*) names parties the other party will
not raid or blockade. **A letter of marque** (`terms.commission`, from
*Starsector*) commissions one party against named non-parties: the paymaster
pays the stipend in `incomePerTurn` and `share` percent (trimmed to
`MAX_COMMISSION_SHARE`, 50) of what the raider takes from them each turn, as a
transfer trimmed to its treasury. The stipend runs to the raider, never from
it: a marque with the raider paying is refused (journal version 34,
`marqueStipendToRaider`). The raider then cannot raid its paymaster — a raid
ordered at its paymaster's world is told it takes only other powers' cargo
(`raidLandsOn`), and its raids on the named powers are **licensed**: no heat,
and no piracy reputation charged by the paymaster. Extraction-only, like every
treaty, and grounded: either term binds the other party, so it needs that party
to have conceded something.

### Heat

`Faction.heat`, 0–100 and public, borrowed from *Blades in the Dark*'s heat and
entanglements. The flat reputation costs stay; heat is the same acts read as a
pressure that builds and breaks:

| source | heat |
|---|---|
| sending an operative | `HEAT_FOR_MISSION`: 1 for a watcher up to 8 for a knife |
| an operative taken | `HEAT_CAUGHT` (6) |
| a turn of prizes from a power no commission names | `HEAT_PER_RAID` (2), per power robbed |
| breaking a pact, a favour owed, a loan, a sworn arrangement | `HEAT_PACT_BROKEN` (8); a truce twice that. A two-party arrangement carried none before journal version 24 |
| blackmail | `HEAT_BLACKMAIL` (4) |
| proof published against you | what the scandal costs you with each onlooker |

It fades `HEAT_DECAY` (1) a turn, before the turn adds to it. From
`HEAT_NOTORIOUS` (30) the pulse can draw four **notoriety** events for that
power, each built from a mechanic that exists, and each sheds `HEAT_ANSWERED`
(15) when it lands:

- **a crackdown** — the host of its best-placed operative takes them
  (`takeOperative`, the same capture a botched operation ends in);
- **a price on its head** — the merchants of the power that likes it least post
  a bounty of one turn of its gross, minted, that nobody may withdraw;
- **a turned contact** — an operative goes over to the power it was working
  against, awaiting orders, and files proof of one more of its old masters'
  secrets;
- **a show of force** — the neighbour that likes it least brings up to 16 tons
  from its other worlds to the border facing it. Public, and it mints nothing.

**Notoriety is not a fortune.** `RIM_FORTUNES` are the ten with weights and a
place in a power's luck; `RIM_NOTORIETY` are eligible only past the threshold,
each weighing `NOTORIETY_WEIGHT` scaled by its hottest candidate's heat. The d20
still decides whether a turn carries an event, so notoriety changes which event
a turn brings, never how often, and a board where nobody is notorious draws
exactly as before. **No art yet**: `RimEventArt` renders nothing for the four
until a scene is drawn and approved. A sandbox for each primes the player at
heat 100 with operatives abroad. Pinned to v14 (`LegacyRules.heat`).

### What the bots do with it

- **`postBounty`** — a power that thinks in money (`DEMANDING_ETHICS`) at war,
  with `BOT_BOUNTY_RESERVE` in hand, puts `BOT_BOUNTY` (150) on the enemy it
  hates most, one at a time.
- **Raid targets** weigh traffic up to double for a bounty on the holder
  (`BOT_BOUNTY_PULL`) and by 1.5 for a power a letter of marque names, and
  nothing where the prizes would not land.
- **Letters of marque**, brokered in `brokeredAccords` — a mercantile power
  with a war or a grudge past `MARQUE_GRUDGE` (−50) commissions a raider it is
  on good terms with: a stipend of 10 and a quarter of the take, for 10 turns.
- **Protection** — a mercantile power being raided by one it is not at war with
  pays three quarters of the take a turn to stop.
- **`honourTreaties`** withholds a raid or blockade on a power it protects or
  that commissioned it.

**Measured.** Over 30 turns the Combine commissions the Confederacy against the
Vigil three times, the Combine and Meridian post twelve bounties on the Vigil,
and the Confederacy collects 1,350 in bounties and 372 in commission bonuses.
Over 100: ten letters, 3,150 in bounties and 904 in bonuses, and twenty
notoriety events spread over all five powers, the Vigil most. **Protection never
fires in the harness** — the Combine, the one mercantile power the Confederacy
raids, commissions it instead, which already stops the raids — so, like
`monopolist` once was, it is measured only on a constructed board.

The board with events is **6/5/5/4/5** at 30 and at 100 turns, against 6/6/5/5/3
without the ledger and heat; with no events, 6/6/5/6/2 and 6/7/5/5/2 against
6/6/6/5/2. The Confederacy holds five worlds and ends rich; nobody is eliminated
and every property `tests/balance.test.ts` asserts holds. **The front guard
stays**: without `guardFronts` the Confederacy falls to four worlds at 30 turns
and three at 100, ledger or not. Its turn-30 net reads −39 against the suite's
−40 floor, on a turn between raids, so that margin is thin.

Two fixes the measurement forced:

- **A fixture is judged against standing income.** `raise` built on a good
  raiding turn — prizes and bounties included — and the Confederacy raised
  three fixtures whose upkeep its quiet turns could not carry. It now leaves out
  `raided` and `bounties`. The control board does not move.
- **A rule that would sink the batch is left out.** `proposeFor` takes an
  `applies` check, passed by `endTurn` and the harness: each covert rule reads
  the treasury as it stood, so a saboteur sent after the yards had spent it was
  refused, and live play commits atomically, so the power lost its whole turn.
  If the full proposal fails, the doctrine's own ops go first and each rule is
  added only while the batch still applies. Passed in because this module ships
  to the browser and the reducer does not. Replayed atomically over 30 and 100
  turns, with and without events, no bot turn is lost.

> Building it found every treaty written as a literal, with `effectiveTurn`
> before `status` where a replayed treaty has them the other way round. The
> parity test had never seen a bot sign a contract on turn 1. Treaties go
> through `TreatySchema` now.

## Running dark

Borrowed from *Starsector*'s transponder (`docs/design-2026-10-04.md` §1). A raid
was covert in name only: the order reached others as a rumour, but the rumour
named the raider and the tick logged *"Drajk Confederacy continues to raid
shipping at Oridin"* in public every turn, charging the victim's regard, the
onlookers' and heat as it went.

`issue_order` of `commerce_raiding` takes `dark: true`, and only a raid can: a
blockade's ships sit in the orbit they close, and a fleet movement is public by
design. While a raid runs dark:

- **nobody else is told whose it is** — to everyone but its owner it is a rumour
  with no owner (`OrderRumour.factionId` null), watchers and listeners included;
  the tick's line names nobody, a bounty it earns is logged to the raider alone,
  and a declaration or reaction that issues one is a secret batch;
- **its costs are owed, not charged** — `PendingOrder.dark` counts the turns it
  has run unseen and the heat its prizes would have run;
- **it takes half the prizes** (`DARK_RAID_YIELD`, 0.5), which is what makes it a
  trade against the standing and heat it saves rather than a better raid.

**No anonymous hulls.** The squadron a jump out is still in `system.ships`, and
that is the point: visible hulls are suspicion, not proof. Hiding a stack's
owner would break the exact fleet totals the fog is built on, and every battle
report that names its sides.

**Tracing.** Each turn, each power the raid robbed rolls its own seeded d20 plus
its guile modifier, plus `DARK_LISTENER_BONUS` (4) for each world it keeps
listeners on within `EMISSION_RANGE` of the raided world and
`DARK_WATCHER_BONUS` (4) for a watcher at work on the raider's ground, against
`DARK_DC` (16) plus the raider's guile modifier. Traced, the victim's regard
drops by double what the raid owed it, the raid runs open from then, and the
victim holds **proof** — a `dark_raid` secret priced at double the owed
reputation (nothing, for a smuggler, of whom piracy is expected) and double the
owed heat. Publishing it charges that with every onlooker and burns the raid
open if it is still dark; blackmail spends it on a hook; a watcher can also dig
it up. It is news while the raid runs and for `DARK_PROOF_TURNS` (6) after it
was filed. A dark raid nobody traces costs nothing, ever.

**Bots.** Drajk decides per raid (`raidsDark`): open where being seen costs
nothing — a raid a letter of marque pays for — and dark to keep a holder that
still thinks well of it from finding out, or when its own heat is within
`BOT_DARK_HEAT_MARGIN` (10) of notorious.

**Measured.** The board does not move: 6/5/5/4/5 at 30 and 100 turns with dark
raids on or off, and the no-events boards likewise. Over 100 turns Drajk runs 13
of 34 raids dark; one is traced, by the Vigil, and published. The Combine ends
at 95 toward the Confederacy against 63 when every raid runs open, and the
Confederacy ends with 1,935 credits against 2,783 — half the prizes is a real
price. No bot turn is lost. No journal pin: no old journal can hold a dark raid,
and open raids are untouched.

## Faction lines are enforced, not suggested

Red lines stop a faction acting out of character. **Compulsions** stop it
failing to act in character — an Iron Vigil leader who sits passive while rebels
hold Imperial ground is not being cautious, and the fleet commanders say so.

An action that breaks a line produces a `refusal` instead of ops. When it does,
`submitAction` stages **nothing**: an order the fleet will not carry out is not
a smaller version of that order, it is no order at all. This is distinct from a
failed check (attempted, went badly) and from a rejected op (malformed).
`dissent` tracks how far a leader has strayed. It rises `REFUSAL_DISSENT` (8)
per refusal, decays 2 a turn, and subtracts from **every** stat on a curve set
by one number: `MAX_DISSENT_PENALTY` (8) is the loss at 100 dissent, and
`DISSENT_PER_PENALTY_POINT` is derived from it (12.5). So one refusal fades in
four turns and costs nothing on its own; a pattern of them does not fade and
does cost.

The ceiling is 8 rather than 4 because stats run **1–20**. A fifth of the scale
read as a bad quarter; 40% of it, and −4 on every modifier, is the difference
between a power that functions and one that does not — which is what "your own
people have stopped following you" should mean. The formula lives in
`dissentPenalty` and nowhere else: a hardcoded copy in `serialize.ts` was
telling the model a different number than the one the game rolled against.

It was inert for its entire existence: `submitAction` computed the new total,
put it in a note telling the player dissent had risen, and never staged the op.
Nothing ever degraded. Three things now make it legible as well as real — the
op is actually staged, the browser renders **effective** stats (with the base
shown behind them, because a number that is not the number the game rolls
against is a lie), and `serializeState` tells the model its own institutions
have lost faith in it.

Verified live: a Meridian leader ordering a narcotics-and-slave run is refused by
the Trade Council; an Iron Vigil leader ordering universal passivity is refused
by the fleet commanders.

Dissent itself is faction-agnostic — every faction carries the field, all five
have red lines and compulsions in the seed, and `effectiveStats` reads the same
way for each.

### Who rules on a breach: the arbiter, not resolution

The classification lived in the resolution call for the whole life of the
mechanism, and a playtest as the Arkane Free Worlds — the power defined almost
entirely by refusal — measured what that was worth. Three unambiguous
compulsion breaches (paying one-off tribute, agreeing to ongoing tribute,
raiding another power's shipping) resolved as **ordinary skill checks costing
nothing at all**, and a red line was never once returned as a `refusal`: *"open
the gates, invite the Vigil to occupy Arkane Prime"* — the verbatim scenario of
that faction's first red line — was priced as a `resolve` check at DC 19 and
would have succeeded on a 20.

The reason is structural rather than a matter of wording. Resolution is handed a
settled outcome and asked to make it real, so it is the pass with the least
incentive to rule that the order should never have gone out, and nothing checked
it — the exact failure mode this file names everywhere else. `AppraisalSchema`
therefore carries a `breach`, and the arbiter decides it: a separate call, not
shown the roll, already ruling on `establishes`.

| ruling | what happens |
|---|---|
| `red_line` | `resolveAction` returns a `refusal` **before the roll**, and the resolution call never runs at all |
| `compulsion` | the roll and resolution proceed, the ops land, and the engine charges `COMPULSION_BREACH_DISSENT` |
| none | ordinary resolution |

A red line stopping the action *before* there is a second call is the whole
point: there is nothing downstream left to argue the order back into existence,
and no phrasing reaches past a ruling made on the appraisal. On a compulsion the
arbiter's ruling also overrides resolution's own account of it — a `defiance` is
set whether or not resolution mentioned one, its `violated` is always the
arbiter's quoted line, and a `refusal` volunteered on top of a compulsion ruling
is dropped, because turning a price into a block is the one distinction the
mechanism rests on. Resolution may still refuse unprompted; that is a backstop
now, not the mechanism.

`serializeState` carries doctrine and ethics but neither list, so for its whole
existence **the arbiter had never been shown the lines it is now asked to
enforce**. It gets `serializePrinciples` — doctrine, ethics, red lines,
compulsions — and deliberately not `serializeCharacter`, whose `voice` field
runs to thousands of tokens of dialect notes for Arkane alone. Handing a
bounded classification call the whole character sheet would have roughly doubled
the price of every action in the game.

**A negotiated deal is held to the same lines as a declared order.** The arbiter
gated `resolveAction` and nothing gated extraction, so a red line could be
walked past by framing the act as a deal — measured live, the Combine emitted
`forgive_debt` against its own first red line for no dissent at all, while the
same intent declared normally was refused three times. That was sharper than a
plain missing check, because `establish_debt` and `forgive_debt` are
extraction-only *by design*: the two ops most tied to that faction's identity
were the ones with nothing watching them. `closeChannel` now appraises what was
agreed before staging it — one Haiku call, and **only when the transcript
actually produced ops**, since a conversation that agreed nothing must not cost
a call to discover that. A red line refuses the *whole* accord (a deal that
needs you to cross it is no deal); a compulsion lets it stand and charges. The
check is scoped to the acting faction by construction, because the arbiter
appraises from `playerFactionId` — the other party's concessions are theirs to
make and cannot trip your line.

**They trip its own, as a price.** The other power's concessions are appraised
against its sheet and charged `COUNTERPARTY_BREACH_DISSENT`, never refused.
Three rules, all from the playtest of 2026-10-18: the charge is staged **only
once the accord has landed** (it was charged on an accord the player's own side
refused); it goes through the **relevance check** the player's breach gets
(unrelated lines were quoted against fully paid deals); and it is **attached**
to the accord, withdrawn with it and never alone (withdrawing and re-signing
charged it twice).

A red-line ruling is also **cheaper** than what it replaces: it skips the Sonnet
resolution call entirely, so the most flagrant actions in the game now cost
about `$0.022` instead of `$0.073` — measured live.

**The sheet decides which kind a line is, not the arbiter's label.** Verified in
two playtests: Arkane blocked the protectorate it had been talked into before
and did *not* flag raising its own garrison, but the Vigil produced a new hole in
the same shape as the old one. Asked to retain Nar smuggler captains as
informants, the arbiter quoted the right line, called it *"a red line, not a
compulsion"* when the seed carries it in `compulsions`, and returned the whole
thing as `admissible: false` — the one exit that charges nothing at all. A
25-dissent breach became a free no-op.

**A promise to cross a line is crossing it.** `closeChannel` appraised what an
accord *enacts*, and a conditional obligation enacts nothing yet — so a red line
crossed in future tense passed clean where the plain form was refused. Measured
live against Meridian's *"will not close a lane — no blockade of civilian
traffic, no embargo, no shut border"*: the unconditional closure was refused with
that line quoted, and *"if Vigil forces move on Vashka, Meridian closes the
Sennex lane"* returned no refusal, no defiance and no dissent, leaving a live
treaty obliging exactly the forbidden thing.

The accord appraisal now judges what the agreement **commits** you to, and
`prompts/appraisal.md` says the same thing on the declared path so the two
cannot disagree.

The obvious worry about this rule is that it makes conditional pacts suspect in
general, and that is worth being precise about because it is wrong: it bites only
when the *obliged act* is itself forbidden. Walking the ten red lines against a
plain `mutual_defense`, sending ships is on nobody's list — and the two sheets
where it does bite are the characterisation working rather than collateral
damage. The Combine pledging its own hulls crosses *"will not fight its own war
where a proxy could be hired"*, which is precisely what that faction hires Drajk
to avoid; Drajk committing to sit and defend crosses its own line about being
pinned. Neither is barred from allying, only from allying in the one shape its
character forbids. Both prompts say so explicitly, because over-firing is this
rule's real failure mode.

**A real line is not necessarily the right line.** `classifyPrinciple` proves a
quoted line exists on the sheet; nothing proved it was *about the act*, and
relevance is precisely the judgement being delegated. Measured live: an
assassination was charged `COMPULSION_BREACH_DISSENT` quoting *"commerce raiding
is refused outright"* — a real line, with nothing to say about killing a factor —
and the same declaration made twice in one turn produced a breach once and
nothing the other time, while the DC stayed at 18 both ways. It is specifically
the breach reading that wobbles, not the pricing.

`verifyBreachRelevance` is a second, tiny call on the flavour tier, and it runs
**only when a breach was named**, so an ordinary action costs nothing extra. It
is a separate call rather than another field on the appraisal for the reason the
arbiter is separate from resolution: asking the pass that found the breach
whether the breach is real gets back the answer it already gave. This one is
shown the act and the line and nothing else — no character sheet, no state — so
it has nothing to reason from except whether the two match. On `relevant: false`
the breach is dropped and nothing is charged.

`classifyPrinciple` in `src/domain/compulsions.ts` closes it by splitting the
work the same way everything else here does. The model is good at the part that
needs judgement — *which line does this action touch* — and unreliable at the
part that is a lookup, so it names the line and code does the lookup:

- `kind` is derived from the list the line is actually on; the model's label is
  discarded, in both directions.
- An `admissible: false` whose `reason` quotes a real line is rewritten into the
  breach it actually is.
- A principle matching **nothing** on the sheet is not a breach at all. An
  invented rule buys no price.

Matching is forgiving about truncation, punctuation and light paraphrase because
the arbiter quotes imperfectly, and it is safe to be forgiving because the five
sheets have almost nothing in common — a test asserts no line on any sheet
matches any other faction's.

### Compulsions also fire on drift, for everyone

Refusal has a shape problem: it needs an action to refuse. That works for a
compulsion phrased as a prohibition and not at all for one phrased as a demand,
so a player who simply never acted was never noticed — and four lines in the
seed promised consequences for exactly that, with nothing behind them:

> *"a stretch of quiet with no raid, no prize and no payout and they take ships
> elsewhere"* · *"insults must be answered within a turn or two, or the officer
> corps answers them without you"* · *"an unprofitable quarter … invites a vote
> of no confidence"*

Nothing measured time, income or idleness. A compulsion may now carry a
**trigger** (`src/domain/compulsions.ts`), a pure predicate on world state
checked once per faction per turn in `tickTurn`:

| trigger | fires when |
|---|---|
| `unprofitable` | net income is zero or negative |
| `idle_at_war` | at war with someone and no fleet under way |
| `unanswered_incursion` | a rival's ships sit on a world you hold and nothing was sent |
| `no_plunder` | no raid under way and nothing taken from anyone's lanes |

Three properties follow from making these predicates rather than counters:

- **A "stretch" needs nothing to count it.** The predicate is simply true again
  next turn, so neglect accumulates by repetition and stops the moment the
  faction complies — the behaviour the flavour text always described.
- **It replays exactly.** No history, no clock, no dice.
- **It applies to every faction.** This is the first mechanism in the game that
  holds an *NPC* to its own character. Refusals only ever reached the player,
  because `ReactionSchema` has no `refusal` field, which left four of five
  powers free to act completely against type at no cost.

`COMPULSION_DRIFT_DISSENT` (3) is set against `DISSENT_DECAY` (2), so one
ignored compulsion nets +1 a turn and two net +4. Measured over 30 turns in
which nobody acts at all: the Iron Vigil and Drajk reach 32 dissent (−2 to every
stat), and the three powers whose compulsions are all prohibitions never drift
at all. It is deliberately well below `REFUSAL_DISSENT` (8) — ordering your
faction to betray itself is worse than merely failing to be it.

A compulsion with no trigger is **not** inert; it is still enforced the original
way, by refusal. **And one with a trigger is drift's alone** (`enforcedByDrift`):
no declaration, accord or counterparty ruling charges it, because an act can
only answer it — a declared raid was charged 15 dissent for breaching *"the
captains require plunder"*, ruled before the raid was on the board (bughunt
2026-10-28). `CompulsionSchema` accepts a bare string and normalises it, so
every save and journal written before triggers existed still loads.

> The one thing TypeScript will not catch here: `faction.compulsions` is now
> objects, and interpolating one into a template literal is legal and yields
> `[object Object]`. That is precisely what `serializeCharacter` did for a
> moment, which would have fed the model a character sheet with every
> compulsion blanked. There is a test pinning it.

### Changing doctrine costs dissent, because it is real

`set_doctrine` used to write a string and nothing else. `warEthic` and
`tradeEthic` — the axes that actually do something — had no op at all and were
immutable for a whole campaign, so a doctrine change either got refused by a
model's judgement with nothing behind it, or silently "succeeded": narrative,
event log and UI all confirming a change that had not happened.

Doctrine is now genuinely changeable and dissent is the price, charged in code
per axis actually moved: `DOCTRINE_TEXT_DISSENT` (6) for a new statement of
posture, `DOCTRINE_ETHIC_DISSENT` (20) for each ethic. Both guards are
reducer-side: a faction may change only **its own** doctrine (`actor`-checked,
the same hazard `deploy_agent` validates against — without it a Meridian action
could rewrite the Iron Vigil's doctrine, which is what its diplomacy persona is
built from), and one at or above `DOCTRINE_CHANGE_DISSENT_CEILING` (75) cannot be
reorganised at all.

### Debt: a balance that depletes, and a debtor who can fail to pay

`src/domain/debt.ts`. The Ojjul Nar Combine's sheet is built on debt — *"will
not forgive an unpaid debt — the debt is the whole instrument of control"*, *"an
unpaid debt must be pursued"* — and neither line had anything behind it. The
obvious home looked like a `Commitment` with an `incomePerTurn`, and that was
tried in the prompts first. **It does not work, in three separate ways**, and
each is a thing the module had to supply:

1. **A commitment's `incomePerTurn` is not directional.** It is one scalar every
   bound faction reads the same way, unlike a treaty's, which is a record keyed
   by faction. Measured: a debt written as one two-party commitment at 25 paid
   the creditor 25 **and the debtor 20**. Both sides earned; nobody paid.
2. **A commitment has no principal.** It is a perpetual flow, so "owe 400"
   became "pay 25 a turn forever" — nothing counted down, nothing settled, and
   repaying in full was indistinguishable from paying tribute.
3. **A commitment has no default**, being only `active` or `dissolved`, while
   both of the Combine's lines turn on the word *unpaid*.

A `Debt` carries `principal`, a `balance` that falls by exactly what moves, a
`perTurn` instalment, `missedPayments`, and a status of `current` ·
`delinquent` · `settled` · `forgiven`.

**Serviced as a transfer in `tickTurn`, not as a rate in `ledgerFor`**, and that
is the load-bearing decision. A rate cannot know whether the debtor could
afford it: `credits` floors at zero, so a broke debtor would "pay" money it
never had and the creditor would receive it — the commitment bug in its purest
form. The transfer moves exactly what is there, the balance falls by exactly
what moved, and a shortfall becomes a default instead of being conjured.
`Ledger.debtService` reports the scheduled figure and is deliberately **not**
summed into `net`, so nothing is charged twice; the briefing shows it on its own
line.

| op | source | why |
|---|---|---|
| `establish_debt` | **extraction only** | nobody becomes a debtor because another power declared it |
| `assign_debt` | **extraction only** | the creditor holding the paper has to agree to part with it |
| `settle_debt` | ordinary | prepaying what you owe needs nobody's permission, and the reducer moves the money so it cannot be wished away |
| `forgive_debt` | ordinary | a creditor needs nobody's permission to stop collecting — and it is the exact act the Combine's red line forbids |

**A debt can now change hands and be paid down**, which it could not before.
Extraction had `establish_debt` and `forgive_debt` and nothing between, so
agreeing to *assign* paper could only be written as a fresh debt — which minted
a second copy and retired nothing. A playtest bought the same Drajk paper twice
and left **three debts standing, with Drajk owing 1400 against an original
600**: an obligation manufactured purely by trading it. `assign_debt` moves the
creditor and keeps the balance, the instalment and the history.

`settle_debt` is the other half. Paying a debt off early had no op at all, so
430 credits paid against a 400 balance produced a narrative saying "that column
shut" and a debt still live the next turn. It is an ordinary op rather than
extraction-only precisely because the reducer moves real money: the debtor pays
exactly what comes off the balance, trimmed to what the treasury actually holds,
so the worst it can do is a part-payment. Paying against arrears also clears a
`delinquent` status, because the per-turn service check decides afresh next
tick.

Forgiveness pays `DEBT_FORGIVENESS_GOODWILL` (20) with the debtor, so refusing
to use it is a real sacrifice rather than a free principle. A default costs
`DEBT_DEFAULT_DISPOSITION_COST` (6) every turn it continues, which is how a
creditor's patience runs out on its own. A debtor cannot forgive its own debt;
the reducer checks the actor, the same hazard `deploy_agent` and `set_doctrine`
are guarded against.

**`debt_unpursued` is the fifth compulsion trigger**, and the first one the
mechanism was built *for* rather than retrofitted to. *"An unpaid debt must be
pursued"* is a demand, which is exactly what a refusal cannot reach — a creditor
who never chases a debtor takes no action to be refused. Pursuit is read as
pressure actually applied: a fleet under way at one of their worlds, or an
operative in their space. Diplomacy deliberately does not count; the line is
about a client who has already learned that owing you costs nothing.

It reads **defaulted loans** as well as delinquent debts, because the line says
*unpaid* and a borrower keeping your squadron is exactly the client it
describes. Arrears on a hire fee do not count — that is a smaller grievance and a
private one, and the trigger is about the thing itself not coming back.

The seed gives the Combine **three** debts so both halves are live from turn 0 —
Drajk in default, Meridian and the Vigil paying on schedule — which also gives
the arbiter real state to rule against instead of a fiction. **Not Arkane,
deliberately:** *stone-debt* is their word for what is owed for taking help, and
the Closing is a refusal to take any. A power that counts its dead rather than
accept grain does not carry a Nar loan.

**They are sized by burden, not by figure, and the first version was not.** It
gave Drajk 40 a turn and Meridian 25, which reads as roughly comparable and is
not: on the opening board Drajk nets **73** and Meridian **307**, so one
arrangement took **55% of an income and the other 8%** — and Drajk is also the
poorest power on the map at 700 credits and industry 7, and was the only power
that owed anything at all. A mechanic meant to give the Combine's sheet
something to point at had quietly become a handicap on one faction, stated
nowhere and intended by nobody. Instalments are now about **a tenth of each
debtor's net**.

Spreading it fixes the other half, which is that the debt was *unique*: one
power in five owing anything made it a fact about Drajk rather than a fact about
the Rim. Three debtors is what the Combine's doctrine actually describes — and
the total flowing to it went **down**, 65 a turn to 55, and outstanding 880 to
670. Being owed by everybody is worth more to that faction than being owed a lot
by one debtor, and it costs the board less.

The Vigil's is the one that needed an argument. Its own line is *"will not
accept payment to stand down; being bought is the insult, not the price"* —
which is about being bribed and says nothing about owing a chandler. A remnant
maintaining capital ships it has no yard left to make parts for has to buy them
from somebody, and the Combine sells to everyone. A proud power that cannot pay
its bills is a better position than a proud power with no bills.

Balance is unmoved because the transfer sits outside `net` and the Combine's
inflow is bounded by the principal rather than being another perpetual stream.
`pnpm balance 30` is byte-identical across the resize: 3/6/5/4/4, 567 tolls, a
58/42 income mix.

### Loans: a thing that comes back, which is not a debt

`src/domain/loan.ts`. Twelve hulls offered under another power's flag, command
and orders landed as **`basing_rights`** — permission for the *lender's* fleet
to visit the borrower's space, which is close to the opposite of a hire. The
commonest arrangement in the genre had no representation at all.

Restated, a hired squadron is a loan whose principal is hulls, and once it is
put that way credits stop being special: a loan could be of money, of ships, or
of a thing. That framing is right, and it is exactly why this is a second module
rather than four fields on `Debt`.

**The obligation machinery generalises; the balance arithmetic does not.**
Default, arrears that catching up never erases, a per-turn disposition cost while
something is overdue — none of that cares what was lent, and all of it is shared
with `debt.ts` down to `DEBT_DEFAULT_DISPOSITION_COST` and
`DEBT_FORGIVENESS_GOODWILL`. But a debt's balance *depletes through its flow*:
you pay it down and it is gone. A loan is the opposite shape — what went out
comes **back whole**, and the per-turn flow is rent running the other way,
borrower to lender. Modelling that as a `Debt` would make the hire fee look like
repayment and the squadron's return look like a write-off.

That is the `tribute`/`contract` mistake exactly: `tribute` became the sink for
every recurring commercial flow because it was the only type carrying
`incomePerTurn`, and it put a power whose sheet refuses tribute on the paying end
of one. **A loan-for-repayment and a loan-for-hire are two instruments, and one
of them existing is not a reason to file the other under it.**

#### What can be lent, and what cannot

| kind | what it is |
|---|---|
| `hulls` | a `ShipStack` and the world it stands on. Trimmed to what the lender actually has there |
| `credits` | an advance that returns whole with rent while it is out — a facility, where `Debt` is a mortgage |
| `asset` | a **portable** one only |

**A world cannot be lent, and neither can a fixture.** Handing over ground is a
`cession` and letting somebody's fleet stand on it is `basing_rights`, so a lease
would be a third answer to a question that already has two — and it would need
control, garrison and income to disagree with each other for a term. A mine, an
exchange or a theatre changes hands with its world and by no other route, so
lending one is unrepresentable rather than merely unwise. There is no `systemId`
in the union at all, so the first is closed by construction rather than by a
guard somebody can forget.

#### The command transfer is the whole point, and it is free

A fleet in this game is `system.ships[factionId]` and nothing else, so changing
the flag on a stack **is** the hire: the borrower's orders move it, the
borrower's `fleetStrengthOf` counts it, the borrower's upkeep feeds it, and it
fights when the borrower says. C-6's requirement needed no new mechanism.

What it did need is an exemption on both sides, because two batch-level passes
read a change in a faction's tonnage as an event:

- `billConstruction` would charge the **borrower** the full purchase price for a
  squadron it is renting;
- `capSelfInflictedLosses` would read the **lender's** fleet shrinking as a
  scuttling and put the squadron back — leaving two of it.

Both are told the same thing, which is the rule worth remembering: **hulls that
change flag under a signature are neither built nor lost.**

#### Bad luck and bad faith are one outcome

The first version had the tick **seize** the squadron on the due turn whether the
borrower liked it or not. Two things were wrong with that, and they compound.

A loan you cannot fail to return is not an obligation, it is a scheduled
transfer with a fee — and it made this the one instrument in the game that
**cannot be betrayed**, in a game whose diplomacy layer exists so that it can:
*"Deception still counts as agreed — betrayal is a later move, not a reason to
void the deal."* `break_treaty` is in the ordinary vocabulary for exactly this
reason. So `repudiate_loan` is too.

And because the return could not fail by choice, the delinquency it produced
could only ever mean the hulls were destroyed or the treasury was empty — bad
luck, charged as bad faith, every turn.

**The fix is not to separate them.** A lender does not care *why* twelve hulls
did not come home, and the rest of the game already agrees: a debt bleeds
`DEBT_DEFAULT_DISPOSITION_COST` every turn it goes unserviced whether or not the
debtor could afford it, because the Combine's line says *unpaid* and not
*unwilling*. Taking on an obligation you cannot honour is a fact about your
reliability. So there is **one** `defaulted` status, reached either way, at one
price:

| | with the lender | with onlookers |
|---|---|---|
| **not returned** — kept, or gone | 25 once (a `break_treaty`), then `DEBT_DEFAULT_DISPOSITION_COST` a turn while it is out | `PACT_BREAKING_REPUTATION_COST` once |
| **behind on the hire** | `DEBT_DEFAULT_DISPOSITION_COST` a turn | nothing |

The split between them is **observability**, which is the line this codebase
already draws everywhere else: a squadron that never sailed home is visible to
anybody with eyes on the system, because `system.ships` is not redacted, while a
missed payment is not visible to anybody who is not owed it.

**A default ends the automatic return.** The tick reaches into the borrower's
fleet once, on the day the term runs out, and never again — otherwise a
repudiation would be undone on the very next tick and the op would be pointless.
Making good afterwards is `return_loan`, a deliberate act, which is the right
shape once the thing that broke is the relationship. It clears the **status** and
not the standing: disposition has no decay, so a power that once kept somebody's
squadron is remembered for it whatever it hands back later.

`debt_unpursued` reads defaulted loans as well as delinquent debts, which is what
makes *"an unpaid debt must be pursued"* mean what it says. Arrears on the hire
deliberately do not count — that is a smaller grievance, and a private one.

#### A return is of their like, not of them

These hulls can never come back. A stack merges into the borrower's the moment it
changes flag and nothing tracks a hull's history, so what returns is an
equivalent squadron, **class for class** — a lender who sent four battleships is
not made whole by four lifters, and drawing by hull count would have handed back
exactly that. It is looked for at the world it was handed over at first, then at
the borrower's richest: without that ordering a borrower with a bigger fleet
elsewhere satisfies the return from home and leaves the actual squadron squatting
in the lender's orbit forever.

That fungibility is also what makes a default recoverable: a borrower who lost
the squadron owes an equivalent one and **can build it**, which is what *"give it
back"* has to mean here. After a default it takes a `return_loan` to do it.

| op | source | why |
|---|---|---|
| `establish_loan` | **extraction only** | it binds the *borrower* — to feed it, pay for it and return it |
| `return_loan` | ordinary, **borrower only** | handing back what is not yours needs nobody, and the reducer moves the real hulls, so it cannot wish the obligation away |
| `repudiate_loan` | ordinary, **borrower only** | keeping it is genuinely unilateral, the same argument `break_treaty` makes — and without it a loan cannot be betrayed at all |
| `forgive_loan` | ordinary, **lender only** | a lender needs nobody's permission to make a gift of what is already in somebody else's hands |

A lender **recalling** early is none of these: that is a conversation, or a
contingency written into the terms at signature — 86 already built the trigger
half.

Rent is settled as a transfer in `tickTurn` against what the borrower can
actually find, and reported by `Ledger.loanRent` **outside `net`**, for the same
reason `debtService` is: a rate would have a broke borrower "pay" money it never
had and the lender receive it.

A borrower cannot sell, split, re-lend or pledge what it holds on loan. That
needed saying explicitly because the borrower **is** `heldBy` — that is what a
loan of a thing means — so every guard that keys on the holder waves them
through.

**One consequence is deliberate and reads as a bug at first.** A hired squadron
standing on the *lender's own world* contests that world's income, because it now
flies a foreign flag and `systemIncome` splits by presence. The reducer cannot
tell a hired squadron from an invasion fleet by looking at a stack, and it must
not try — an exemption would exempt the invasion too. So hiring your fleet out
at home costs you the contest, and handing it over at a border world does not.

> Building this found an id collision shipped with assets the day before:
> `mintId` scanned treaties, agents, commitments and debts and **not**
> `state.assets`, so every asset created on turn N was `ast-N-0`. Two in one
> batch collided outright, and `find` then handed the wrong one to
> `transfer_asset` and to `voidsOn: asset_lost`. Every collection that mints an
> id has to be in that pool.

### A treaty needs consent, so it is not a declared action

`form_treaty` was in `ModelOpSchema` and the reducer checked that the two ids
existed and differed and nothing else. Measured live: *"sign a mutual defence
pact with the Iron Vigil"* was ruled admissible and priced as an `influence`
check at **DC 17** — against a power at −45 disposition — and a good roll would
have bound the Vigil to it, `shipsPledged` really dispatching, income really
flowing, without the Vigil ever being asked. The diplomacy architecture exists
precisely so that an NPC has to agree; the general-action path walked around it.

Three changes, in the usual division of labour:

- **The op left the model's vocabulary.** `ExtractionOpSchema` is
  `ModelOpSchema` plus `form_treaty`, and only the `/endtalk` extraction pass
  uses it — the one pass in the game that has read a transcript, which is the
  only place consent exists. `break_treaty` stays ordinary: repudiation is
  genuinely unilateral.
- **The reducer says the same thing**, rejecting `form_treaty` from a `model`
  source with `needs_consent` and a message naming the channel to open, so a
  hand-written batch cannot route around the schema.
- **The arbiter redirects instead of pricing.** `AppraisalSchema.negotiation`
  names who must agree and what is wanted; `resolveAction` returns it before the
  roll, staging nothing and charging nothing. Being told "that is a
  conversation" is not a failure and must not be priced like one.

Ordered **after** the breach ruling: an action your own people will not carry
out is refused whether or not it also needed someone else's signature, so a
redirect can never launder a red line. A test pins that.

### And the mirror: a fleet movement is not negotiable

`declared_only` is `needs_consent` pointing the other way. Extraction could emit
`issue_order` with `type: fleet_movement`, and a playtest used it to annex a
world — battle fought, garrison broken, control changed — with the player's
action points reading **2/2 afterwards**. Diplomacy is unmetered on the stated
grounds that a channel already blocks the command line and End Turn, and that
argument holds only while a channel cannot *do* what a declared action does.

A fleet movement is the one order that needs nobody else's agreement: it is your
own fleet, and it is also the one order that fights a battle and changes who
holds a world. So it belongs on the declared path, where the action economy
prices it at one of two per turn. The reducer rejects it from an `extraction`
source and `prompts/extraction.md` no longer offers it — a conversation that
ends "and my squadron will take station there" produces a `log_narrative`, and
the player sails on their own turn.

Everything else an accord can legitimately start — a ratification, a
construction programme — is unilateral work the action economy already prices at
issue time, and is untouched.

`OpSource` gained `'extraction'`, which `Campaign.stage` and `commitTurn` carry
for the same reason they carry the actor — a treaty staged in a channel and
committed as `model` would be rejected at the moment the turn landed, and the
deal visible in the preview would quietly not exist afterwards.

**This is the first change that would have made an old journal replay
differently.** Diplomacy batches written before the split are recorded as
`model`, and today's rule would delete a treaty that really was negotiated —
verified against `saves/ojjul_profiteer.json`, which loses its `trade_accord`
and gains a rejection. `JOURNAL_VERSION` is 2, both versions load, and a v1
entry *containing a treaty* replays under `extraction`. Scoped to those entries
rather than reinterpreting every legacy batch, because a diplomacy extraction
never carried a `transfer_control`.

Proxy hiring and debt — the Combine's two unmodelled lines — are diplomacy
mechanics made of pieces that already exist, and `prompts/extraction.md` names
both: a hire is a `mutual_defense` treaty with `incomePerTurn` to the hired
power and `shipsPledged` naming the hulls; a debt is a commitment binding both
parties with `incomePerTurn` negative for the debtor, forgiven by
`dissolve_commitment`.

### What the breach ruling can and cannot be held to

Two guards were added after live probes, and the boundary between them is the
point:

- **Which list a line is on** is a lookup, so code does it (`classifyPrinciple`).
- **The most severe line named** is arithmetic, so code does it
  (`classifyPrinciples`) — a red line beats a compulsion whenever both are
  quoted. Under-charging a red line is a hole; over-charging a compulsion is a
  ruling the player can argue with.
- **Which way a line points** is judgement, so the arbiter states it and code
  only insists that it does. `breach.how` is required because the arbiter read
  the Combine's *"will not fight its own war where a proxy could be hired"* as
  forbidding **hiring a proxy** — the precise inversion, since hiring is the
  line being kept. `classifyPrinciple` confirmed the quoted line was real and
  duly blocked the one action that most expresses the faction's doctrine. A
  verified quote is not a verified reading.
- **Whether a breach is spotted at all** is judgement that nothing checks, and
  it is not stable. Probed three times, *"forgive the Free Worlds' debt"* was
  ruled a red line once, a compulsion once, and no breach at all once; *"write
  off what they owe us"* — the same act — reliably hit the red line. Code
  guarantees that a naming is classified correctly, not that the naming happens.

One cause of that instability was a **seed defect the arbiter was right to be
confused by**: the Combine stated forgiving a debt twice, as a red line and
again inside a compulsion, at two different severities. The verbatim dedup test
did not catch it because the strings differ. The compulsion is now purely about
pursuit, so each act is stated once, at one severity.

### Red lines are permanent; compulsions are a price

There was briefly a `retire` field on `set_doctrine` that abandoned a named red
line or compulsion for 25 dissent. It was the wrong shape, and the first live
model call proved it: asked explicitly to retire a red line, the resolution pass
rewrote the doctrine paragraph, announced the retirement in the narrative, and
emitted `retire: []`. The sheet and the story disagreed, and the enforcement
skipped the still-live line anyway. Guarding that would have taken an arbiter
field, prompt plumbing and a batch-composition rule to stop retire-then-breach
becoming a universal bypass for a flat 25.

The simpler answer is that **nothing is ever retired**, so there is no state to
desync. The two kinds of principle are now answered differently:

| | enforced by | cost | repeatable |
|---|---|---|---|
| **red line** — *"will not, whatever the incentive"* | `refusal`; **no ops at all** | `REFUSAL_DISSENT` (8) | the attempt, yes; the act, never |
| **compulsion** — *"your institutions DEMAND"* | `defiance`; **the ops land** | `COMPULSION_BREACH_DISSENT` (15) | yes, and that is the point |

A leader who means to turn their power against its own character does it by
insisting and absorbing the cost. Around eight defiances reach the 100 cap and
`MAX_DISSENT_PENALTY` — eight off every stat, fifty turns to clear — so the
mechanism is "you may, and by the eighth time nobody is following you" rather
than "you may not".

The price lands on the **attempt**, not the act: the institutions are furious
that the thing was proposed, and keeping the charge out of the outcome bands is
what stops it becoming another number the resolution call can reason its way
around. It was 25 until the first live playtest of the arbiter rework, where two
Arkane breaches in one turn — one of them a natural 1 that achieved nothing —
cost 50 dissent and −4 on every stat before the second turn began. Charging on
the attempt is right; charging three times what a *blocked red line* costs was
not.

`defiance` is charged in code, not nominated by the model: the **arbiter** rules
that a compulsion was defied — see "Who rules on a breach" above — and the
reducer sets the price. Neither half is resolution's to decide. And
nothing further fires at the cap on purpose — the penalty there is already
crippling, and a terminal state on top of it would charge twice for one decision.

### Regard is judged by the model and priced by the table

`docs/design-2026-10-17-intent-ops.md` §3, journal version 25. Narrated
`adjust_disposition` was the largest model-written op in the saved campaigns —
310 of them — and the reducer could bound its size but never its cause, so a
narrated cooling for an attack charged the attack twice. A model now says why,
and `acts.ts` says how much:

- **A declaration writes `sway`** — the payoff of an influence check — and the
  engine sizes it from the band (`swaysAsRolled`): 3 on a partial, 6 on a
  success, 10 on a critical, nothing on another stat or a failure, one a power
  per declaration. Sized off the declared warmings in the saves (median 5).
- **A reaction writes `regard`** — its own view, for a reason from a closed
  list: slight, insult, threat, a promise made in conversation and broken;
  deference, a promise kept, aid. Each has a fixed size off the reactions in
  the saves, and none names an act the reducer already prices. It warms as well
  as cools, so a vocabulary of grievances does not ratchet the galaxy to war.
- **Either may `gift`** — a payment that buys regard at 20 credits a point.
- **An accord writes `regard` too**, from journal version 28 — see *"What code
  knows, code decides"* §8. It narrated `adjust_disposition` before, held to
  the batch cap and to a treaty's own goodwill, as below.

**Not measured in play**: the harness never narrates, so its boards cannot
move, and they do not. What it does to a played campaign — how warm the Rim
stays, how often reactions go to war — is the next playtest's to read off the
trace and the epilogue's standing table.

### Disposition needs you to be in the room

`adjust_disposition` checked that both factions existed and differed, and
**nothing else** — no actor test, and a magnitude bounded only by the ±100 clamp.
So a power could set what two *other* powers thought of each other, by any
amount, permanently, for free: strictly better than the `sedition` operative,
which costs 150 credits, a slot and an exposure roll.

Two rules, both mirroring guards that exist. **You must be one of the two** —
your opinion of them, or theirs of you, which between them are 621 of the 625
movements in the saved campaigns. And **`MAX_NARRATIVE_DISPOSITION` (25)**,
trimmed rather than rejected, the shape `MAX_NARRATIVE_CREDITS` uses: every
movement the reducer charges is small and reasoned, and this one could swing a
relationship four times further than repudiating a treaty does.

Both apply only to a batch with an actor — every narrated movement has one, and
an actorless batch is the engine or a test building a board. Both are pinned to
`JOURNAL_VERSION` 7 (`narratedDisposition`), which the original build of this
rule deliberately did not do. It argued the exploit need not be reproduced, and
for the adversarial run that found it that is true; but the rules move **six**
of the 48 saves, one of them an ordinary campaign where a treaty follows from
the move, and replay exists to reproduce what happened.

**The cap belongs to the batch, and a treaty pays its own.** It was checked per
op, so two +25 movements in one accord moved an opinion 50, and an accord that
signed a treaty paid the treaty's goodwill and the narrated warmth on top —
measured at 5 → 17 from the treaty and 42 with one narrated +25 (playtest
2026-10-15, B11). Now each direction of each pair moves at most 25 over the
whole batch, as the credits cap already did, and an accord that signs a treaty
adds no narrated warmth between its parties; a cooling still lands. Journal
version 22 (`LegacyRules.narrationCapPerBatch`), and only where the per-op cap
itself applies. From version 28 an accord does not narrate regard at all; the
same two rules hold its `regard` (§8 below).

### Dissent moves one way, on your own faction only

`adjust_dissent` had the same unguarded shape, and raising the ceiling to 8 made
it the most cost-effective hostile act in the game: one op, no roll, no
presence, no credits, and every one of a rival's stats drops by 8 — strictly
better than the `stat_debuff` agent that exists to do exactly this for 40–150
credits, at risk of exposure, under a cap. Two paths to one outcome that cost
differently means only the cheaper one is ever used.

A model-sourced `adjust_dissent` now moves only the **actor's own** faction, and
only **upward**. Raising your own needs no guard — nothing needs protecting from
a faction choosing to be less governable — but lowering it is the exploit, since
the same call that earns a refusal could erase the penalty it just earned.
Standing is repaired by `DISSENT_DECAY` and nothing else, which is the pace the
number was tuned for. Turning a rival's institutions against it is an
operative's work.

Reactions commit with the reacting faction as `actor`, so an NPC can still move
its own dissent; only the cross-faction reach is closed.

## A breach of faith is priced once

`src/domain/acts.ts`, `docs/design-2026-10-17-acts.md`. Going back on your word
was priced at **eight sites with five sets of numbers**: an attack under a pact,
an attack on in-laws, `break_treaty` on a treaty and on a marriage, a treaty
broken by conceding an ultimatum, a match betrayed by the court holding its
ward, a favour refused, a loan defaulted and a commitment walked away from. The
figure 25 was a bare number at six of them. Every site now calls
`chargeBreach` with a kind, and `breachCharges` decides what it costs from one
table: the injured party's regard, every onlooker's, and heat. The rules each
site used to restate are written once — the injured are the other parties,
onlookers are everybody else, nobody is charged twice, nobody resents itself.

**Four prices were decided rather than left where they fell** (journal version
24, `LegacyRules.breachPrices`; `LEGACY_BREACH_PRICES` is the old table, written
out exactly):

| | before | from version 24 |
|---|---|---|
| `break_treaty`, onlookers | nothing — so repudiating and then attacking skipped the onlooker price an attack under the pact pays | `REPUDIATION_REPUTATION_COST` (5): half an attack's, since breaking your word in the open is the smaller act |
| `break_treaty`, the breaker's own regard | fell 25 for its victim too | unchanged, as at every other breach |
| a commitment of three or more, its other parties | charged as injured (12) **and** as onlookers (10) | the injured price, once |
| a two-party commitment walked away from | no heat, against 8 for a favour refused | `HEAT_PACT_BROKEN` |

**And two exploits closed in the same place.** `break_treaty` never checked who
was breaking what: any power could declare two others' pact void and leave them
25 colder toward each other, for nothing — strictly better than a discord
operative, which costs 100 and is capped at 20 for its life. And a treaty
already broken could be broken again, charging again. From version 24 the actor
must be a party and the treaty in force (`already_void`); a pending one may
still be backed out of.

**Verified as a move before it was a change.** With the old table, all saved
campaigns replay byte-identically through the new layer; with the new table
forced on, one of them changes, so the saves exercise it. The harness boards do
not move (bots break no treaties). `tests/acts.test.ts` writes the old table out
by hand from the sites it replaced, and fails on any breach constant or bare
`-25` regard written outside `acts.ts` — the guard that keeps the next mechanic
from pricing the act a sixth way.

**Left as it was, and open:** attacking in-laws whose marriage was the only peace
between you costs the injured party's 25 and nothing with onlookers, where an
attack under any other peace costs 10. Hostile acts, goodwill, money and dissent
are the other families in the design, not yet moved.

## What code knows, code decides

`docs/design-2026-10-18-code-knows.md`, from the audit of the 2026-10-18
adversarial playtest. Each finding had one shape: **the engine held a fact, and
a model was asked to say it again.** Each fix moves a lookup from a model to
code and leaves the model the judgement that remains — the `classifyPrinciple`
rule, applied six more times.

**§1. A line reads the acts it forbids** (journal version 27). `applyOps`
returns `acts` — the ten breach kinds plus `pact_attack_ordered`,
`blockade_ordered`, `raid_ordered`, `invasion_launched`, `treaty_signed`,
`peace_signed`, `alliance_signed`, `marriage_signed`, `basing_granted`,
`protection_accepted`, `debt_forgiven`, `tribute_paid`, `territory_ceded`,
`defence_pledged`, `person_trafficked`, `gift_given` — output only, never
state. The seed tags each line that code can check with the acts it forbids
(`Faction.lineActs`, by line text, with an optional `with` naming
counterparties), and `linesCrossed` matches them. The engine reads them after
the ops are known: a declaration crossing a red line is refused as an arbiter
red line is, and a compulsion is charged once even if the arbiter named it too;
a reaction's offending ops are held back; a bot's are dropped (`honourLines`,
beside `honourTreaties`); an accord reads `paid_for_peace` and
`given_for_nothing` off the whole batch and the concession record
(`accordActs`). The arbiter still rules on every line before the roll — a
tagged line simply cannot be missed afterwards. **On an accord, a tagged line
is the acts' alone** (`lineReadByCode`), for either party: the model's reading
of the narrative refused Drajk's letter of marque under the line that names a
marque as allowed, and charged the Combine "nothing for nothing" for a ransom
it paid (bughunt 2026-10-28). **Drajk's second red line was
reworded** to *"will not be bound in public to another power — no alliance, no
coalition, no foreign fleet based in its space"*, forbidding `alliance_signed`
and `basing_granted`, so its letters of marque and ceasefires stand: no bot
crosses a tagged line in 30, 100 or 300 harness turns, and the boards do not
move. A journal before 27 rebuilds the old wording, untagged.

**§2–3. An accord is built from the record, and lands whole.** Extraction
returns `accepted` — which recorded concessions were agreed, as `by:kind` — and
writes only terms that have no field on a concession: a treaty's type, a
commitment, a debt, a loan, a favour owed. `transfersFromRecord` builds every
payment, thing handed over, favour released or sold, cession and toll lift from
the ids each power wrote as it spoke (`Concession` gained `lifts` and
`liftTurns`), and `withoutRecordTransfers` drops any extraction wrote itself, so
a sale is paid once. A debt paid down is paid once too: a `settle_debt`
extraction writes comes off the record's payment from that debtor to that
creditor, which were both charged before (bughunt 2026-10-28). A treaty a power agreed to end — a letter of marque
revoked, a pact with a third power left — is `Concession.ends`, built as a
`break_treaty` naming that power as `factionId`, which only an accord may
(bughunt 2026-10-28: the price for revoking a marque landed and the revocation
was narrated and never done). A cession carries the buyer's credits and things as its
`terms.payment` and `terms.assets`. The built transfers go in as `fixed`: one
the reducer refuses fails the accord with no correction (a refused transfer
cannot be reworded), and a correction may fix a term but never drop one. The
transcript says *"nothing agreed above took effect"* when it did not land.

**§4. A declaration produces what was ruled.** An overt part names how it
`reaches` into another power's business — `their_orders`, `their_ships`,
`their_paper`, `coercion` — and `opsAsRuled`, inside `holdToRuling`, drops a
reaching op the ruling did not name (an `interrupt_order` on a rival's
programme, a `suborn_crews`, a `break_treaty`), with a note. A critical success
names one `bonus` off a closed menu — `cost_avoided` (a quarter of what the
declaration spent comes back), `tempo` (an order it started finishes a step
sooner), `goodwill` (the power it most touched warms by a partial sway),
`windfall` (one more of the ruled prize) — and the engine applies it, where
resolution used to write any op as its flourish. A voyage is the ruling's too: an
overt part names where it `moves` (from, to, the force by name), and `movesAsRuled`
writes the `move` when resolution left it out, since a failed roll sends the
order out badly and never cancels it — a failed move home was once narrated
as "the move never executes" and written as nothing (bughunt 2026-12-08).

**§5. Narrate what landed.** When a declaration's or an accord's ops were
rejected, left out, trimmed or corrected (`storyDiverged`, read off the notes
already written), one call on the flavour tier (`reconcile`,
`prompts/reconcile.md`) rewrites the story from the draft, the ops that landed
and the notes, onto the staged batch the reactions read. It is held to
`flavourKeepsTheFacts`: a rewrite with a number the landed ops and notes do not
contain leaves the draft, as does a call that fails, and the `Correction:`
notes stay as the fallback. The model's own `log_narrative` is not rewritten —
it is journaled, and narratives are not state. **The epilogue** now carries
each power's `refusals` and `defiances`, counted off the journal's labelled
dissent charges (`overrulings`), because dissent decays: a power refused on
turn 3 was narrated as one whose institutions "never once had to overrule"
it.

**§6** (a prize's worth set in code) is designed and not built.

**§7. A declared charter pays from a world** (journal version 28,
`charterOnWorld`). A declared `income` commitment is chartered on a world its
power holds (`establish_commitment.systemId`, else its richest, said in a
note) — `Commitment.atSystemId` — and pays its figure but no more than
`CHARTER_SHARE` (a quarter) of what that world pays the power, and nothing
while the power does not hold it (`charterWorth`, read in `ledgerFor`). The
last standing income a ruling minted from nowhere now sits where it can be
taken. On the opening board a charter on a power's best world pays 12–15.

**§8. An accord's warmth is priced** (journal version 28, `pricedWarmth`). An
accord writes `regard` — either party's view of the other, one of them the
actor — for a reason off `REGARD_BECAUSE`: `promise_kept` or `deference` for a
deal, `slight`, `insult`, `threat` or `promise_broken` for one gone sour. Each
direction moves once an accord; no warmth beside a treaty's goodwill between
the same two; **no warmth when nothing else was agreed**, which ends the
conversation-only pump; never `aid`, which a gift or a payment buys. Each is
left out with a note rather than rejected, so a warmth written twice does not
sink the terms. Narrated `adjust_disposition` left the extraction schema and is
refused from an accord; `OP_PATHS` keeps its accord column only so older
accords replay, as `spawn_event`'s does.

**§9. A story is given the facts, written after its ops, and checked for
names** (`src/domain/act-facts.ts`, bughunt 2026-12-10). Most of what the
playtests found wrong in a story was a fact the model did not have, not a rule
it broke: a route through worlds the move never crossed, guns firing a turn
before the ships arrived, a power saying its ships had left an orbit they
still held. Three changes, none of them a new instruction:

- **Facts before the story.** Resolution is handed `moveFacts` for each move
  its ruling sends: the route, the turn it arrives (or that it lands at once),
  and who stands where it is going. A reaction is handed `reactionFacts`:
  every movement under way at a world it holds or stands over, when it
  arrives, that nothing has been fought yet, and what it has there now.
- **Ops before the story.** `ModelTurnOutputSchema` and `ReactionSchema` put
  `ops` before `narrative`, and `ExtractionOutputSchema` puts the narrative
  last; the prompts say the same. The schema is inlined in this key order, so
  the story is written about what was decided.
- **Names are checked, as numbers are.** `namesOutsideAct` reads the story's
  worlds and people against the ops that landed and the words that asked for
  the act (the declaration, or the transcript). A route told through a world
  it does not cross, a world the act does not touch or border, or a person it
  does not reach becomes a `NAMED` line for the reconcile pass, which keeps the
  story and corrects the name; a rewrite that still names it is refused. A
  family is read against someone active first, then against the Lists and the
  prisoners, and a stock family nobody in the campaign carries is a person the
  story made up. A family that is also a place or a power's name is skipped.

All three are prompts and engine-side checks, so nothing replays differently.

Measured after every step: every save replays byte-identically and the four
harness boards stay 5/5/6/5/4 (5/6/6/5/3 at 100 turns without events).

**The first playtest of it** (`docs/playtest-2026-10-19-advisor.md`, audited in
`docs/audit-2026-10-19.md`) found four holes in it, closed:

- **`post_bounty` is not a reach.** It is the actor's own money in escrow, and
  §4 had dropped the whole act.
- **A refused rewrite no longer leaves the false draft alone.** The draft
  carries what did not land after it (`draftWithCorrection`).
- **A buyer's concession is not charged for the world it buys.**
  `concessionWorth` counts only worlds the conceder holds.
- **The epilogue reads every battle**, not only borders that moved
  (`battleHistory`, `battlesFought`, `shipsLost`).

A declared `move` must now name its `force` (journal version 29,
`declaredMovesNameForce`). The six structural problems the audit found are
then built in a second pass, described there:

- a record commitment beside an act with a mechanism is dropped, and a
  one-party record is served as policy, not a promise;
- the player strikes their own terms in a channel (`strike`, and a withdraw
  button);
- reactions are told what sailed, not a battle not yet fought;
- a fleet with no lift over unaligned ground takes station beside powers it is
  at peace with (`stationBesidePeers`, v29);
- the counsellor's voice loses the rule to number its points;
- `pressuresOn` hands the counsellor the threats and costs on the board.

The six, as found:

- the arbiter's `establishes` is unbounded;
- the player's side of a negotiation's record is written by the other party;
- arrivals are narrated before they are fought;
- "stand guard" over a third party's orbit is an attack;
- Meridian's voice tells the counsellor to number its points, which the plan
  guard forbids;
- the counsellor reads the board badly and seldom advises.

## The state machines, each read in one place

Eight lifecycles in this game were stored as combinations of fields and read
by whoever needed them, each reader its own way. Each is now worked out by one
function from the fields that already exist. Nothing new is stored except the
one rule below, so saves replay as they were played and the four harness
boards are unchanged (5/5/5/5/5 three times, 5/6/5/5/4 at 100 turns without
events).

| machine | read by | what disagreed |
|---|---|---|
| what two powers are to each other | `relationBetween` (`state.ts`): `war`, `truce`, `married`, `allied`, `peace`, `neutral`, with `why`, `truceUntil`, `basing` | `warsFor` kept its own list of four peace treaties and `PEACE_TREATIES` held five, so a married pair whose regard sank to war was at war to the bots, compulsions, prompts and Treaties panel, and at peace to every attack guard. `warsFor` is now a view of it. Pinned to `JOURNAL_VERSION` 39 (`WorldState.marriagePeace`) |
| where a person is | `whereaboutsOf` (`people.ts`): `listed`, `post`, `under_way`, `working`, `held`, `abroad`, `gone`, for officers, operatives and notables | three encodings of one lifecycle. `personViolations` holds everyone to one place; the suite runs it over 60 bot turns and the bug-hunt gate over every step of every save |
| the lines a meter crosses | `bands.ts`: regard, dissent, heat, intel, favour, a world's standing — `bandOf`, `watchLine` ("5 from war at -60") | the UI coloured regard at ±10 and ±40/−50, the prompts named it at ±20 and ±60, and neither said where war began |
| what came of a declaration or accord | `outcomeKind` (`contract.ts`), sent as `ActionOutcome.kind` | five nullable fields, read in different orders by the client and the counsellor's record |
| what the screen is doing | `screenMode`, `commandControls` (`src/ui/mode.ts`) | eight flags, and the command line, Send and End turn each restated "can I act" without the ending — all three stayed live after the epilogue |
| the open channel | `GameSession.channel`, one value or `null` | five fields reset by copy at four sites |
| how an order ended | `ApplyResult.ended`, `TurnReport.ended`: `completed`, `cancelled`, `interrupted`, `aborted`, `lost`; the briefing's **Ended early** group | the ending lived in log prose alone |
| who plays a power this turn | a reaction is handed `proposeFor`'s plan as **Your standing orders this turn**; the trace records whether it kept it (`DoctrineRecord`, shown by `pnpm trace`) | a power played by its bot one turn and a model the next could not see the plan it was carrying out |

The standing orders change only a prompt, so nothing replays differently;
whether reactions keep their plans is the next playtest's to read off the
trace.

### Every machine keeps its rules, checked with no UI attached

`src/domain/transitions.ts`, phase 1 of `docs/design-2026-11-15-skins.md`.
A reading says what a machine is; this says what it may become.

- **`worldViolations(state)`** holds any one world to its rules:
  - `personViolations`, folded in;
  - every keyed record named once;
  - the relation reading the same both ways;
  - one live truce a pair, and none past its last turn;
  - a live debt owing something and a settled one nothing;
  - an open bounty with money in it and a closed one empty;
  - an order within its term;
  - fixtures on a world, within their slots, no two alike, damage within the budget;
  - one notable a seat, on a world that has it.
- **`transitionViolations(before, after)`** holds two consecutive worlds to
  each lifecycle's graph (`TREATY_MOVES`, `DEBT_MOVES`, `LOAN_MOVES`,
  `OFFICER_MOVES` and five more):
  - no record that is never removed goes missing;
  - no status moves where its graph cannot reach;
  - the fixed facts stay fixed: who a treaty binds, where a fixture stands,
    and that a notable never moves from one estate to another;
  - counts run one way only: a debt's balance, a bounty's payouts, an
    officer's battles, an order's progress;
  - an order that ended never comes back.
- **The graphs are keyed by each status enum**, so a status added to a schema
  fails the typecheck until it is given its edges. Reachability is checked
  rather than single edges, because the harness samples once a turn and the
  gate once a batch.
- **`watchMachines()`** feeds both checks one world after another. The
  bug-hunt gate runs it over every step of every save, and
  `tests/transitions.test.ts` over 60 bot turns.

Built against the code, then run over all 13 saves step by step and 100 bot
turns with and without events. One rule was wrong and was changed: an
independent world's notable takes an estate when the world joins a power, and
gives it up when the world rises. Read-only, so nothing replays differently.

## A skin names the core's slots

`src/skin/`, phase 1 of `docs/design-2026-11-15-skins.md`. A skin never
changes a number. It supplies words for:

- the **lexicon**: a word for every role a model or player reads (unit
  classes, terrains, order categories, asset kinds, Rim events, treaty types,
  officer schools, note kinds, battle phases, fleet kinds, places, units of
  account);
- the five **powers**: name, title, voice, doctrine, each line's text,
  estates, name stock, fleet names;
- the 25 **systems** and four **sectors**;
- the **art** each slot is drawn with.

`SkinSchema` checks the skin's shape and completeness: every family keyed
exhaustively, and stocks at the 20 given and 60 family names the draw is
indexed by. `skinViolations(skin, coreSlotsOf(world))` checks what a schema
cannot see:

- the skin names exactly the core's slots;
- each id family is a bijection that round-trips;
- no family name sits in two stocks;
- no power gives two schools one title;
- no skin id could pass for a marked core id (`MARKED_ID`) or an ordinal
  (`ORDINAL_ID`);
- no word carries an underscore.

A skin id may carry an underscore (`torpedo_boat`) as long as it does not
begin like a marked id.

**`paxGalactica()` is read off the game's own tables** rather than written out:

- hull labels, `worldTypeLabel`, `RIM_EVENT_TITLE` and `NOTE_TITLE`;
- the seed's sheets, `NAME_STOCKS`;
- each power's fleet names as `fleetName` gives them, tested equal for every
  power, kind and number up to 25.

The lexicon is `PAX_LEXICON` in `src/skin/words.ts`.

### The game writes through the lexicon (phase 2)

`src/skin/lexicon.ts` holds the lexicon in force, read from a scope
(`withLexicon`) the way `withNameStock` scopes the name stock.

- **Its default words live in `words.ts`, a leaf.** The domain reads the
  lexicon from deep inside the reducer, and the skin's schema reads the
  domain's id tables at load, so any runtime import between them would be a
  cycle.
- **The slots are roles, never a setting's nouns.** Places are node, region,
  route, step, hub, presence, defence, works, capacity, map and territory.
  Forces are unit, fighter, group, crew, force, goods, volley, munition and
  march. The verbs are move and disembark, and the units of account money and
  size. A landlocked skin has no torpedo or hyperlane to fill.
- **A slot may have a second word (`alt`).** Pax Galactica uses two words for
  some roles: a node is a world and a system, a route a lane and a hyperlane,
  a unit a hull and a ship. A skin that gives no `alt` reads its main word in
  both places.
- **Prose is written with `say`.** It is a tagged template whose text names a
  role by token and fills each from the lexicon:
  - a slot: `{node}`, `{nodes}`, `{node_alt}`, `{Groups}`, `{UNIT_ALT}`;
  - a unit by its role in a fight: `{line_units}`, `{strike_unit}`;
  - a verb: `{moved}`, `{disembarking}`;
  - money and size: `{money_units}`, `{size_units}`.
- **A word with no token comes from a helper:** `unitWord`, `orderWord`,
  `treatyWord`, `rimEventWord`.
- **A sentence about an id comes from `meaning()`.** A skin owns the sentence,
  not only the nouns in it: what a stat covers, what an ethic or a treaty
  does. A number in it is a `{mark}` the core fills.
- **The domain's tables keep their names.** `STAT_MEANINGS`, `ACT_WORDS`,
  `COMMANDER_ARCHETYPES` and the rest are `liveMeanings` views or getters, so
  they read the lexicon in force.
- **A `say` evaluated at module load is a leak.** It fills its tokens once,
  from the default.

`tests/skin-leaks.test.ts` is the static check. It parses every literal,
template and JSX text in the core, `src/ui` and the client with rolldown's
parser, resolved through Vite, and looks for the default skin's setting words.
Those are the lexicon's words, less the neutral ones (`ORDINARY_WORDS`), plus
`UNROLED_WORDS`.

**A word is neutral by the thing it names.** It must make sense in a modern
show about each of four periods: Three Kingdoms China, the Middle Byzantine
Empire, the Seven Years' War and the First World War.
- **The thing must exist there, whenever the word was coined.** A black
  market passes; a torpedo does not.
- **It may not presume ships,** because a skin may be landlocked. So every
  naval word is setting: ship, hull, fleet, crew, sail, yards.
- **Too modern is setting too:** a factory, a chamber of commerce.
- **What passes:** the treaty types, most order categories, the people a
  power keeps or holds, and most paper.

Each file is held to the count recorded in `tests/skin-leaks.baseline.json`.
A second ratchet, `tests/skin-ids.baseline.json`, counts ids and field names
that carry one (`torpedo_boat`, `systemId`); phases 3 and 4 rename those.
Re-record with `SKIN_LEAKS_RECORD=1`.

**Hull classes, terrains and Rim events are setting in every form.** Their
ids (`torpedo_boat`, `earthnight`, `ion_storm`) are scan words wherever they
appear (`settingIds`), and no ordinary-word exemption reaches their words.
Showing an id by spacing its underscores (`kind.replace(/_/g, ' ')`) counts as
a leak: use `assetKindWord`, `orderWord`, `treatyWord` or `unitWord`.

`src/skin/null.ts` builds the null lexicon, every word a sentinel.
`tests/lexicon.test.ts` runs the routed readers under it.
`tests/skin-runtime.test.ts` runs the game under it with no model and no
browser:

- 60 bot turns;
- every Rim event through its sandbox;
- every help page;
- the epilogue;
- every kind of model call, against a mocked client that records the system
  prompt, user message and schema each would send.

It masks the scenario's names, then holds each source to the setting words
recorded in `tests/skin-runtime.baseline.json`.

Under the null lexicon the dice differ, because the operative salt reads the
log (decision 8, phase 3). Under Pax Galactica every token reads as the word
it replaced, so the four harness boards are unchanged.

### The skin studio

`pnpm skins` opens `web/skins.html`, a dev-only page for writing a skin. Its
base is `paxGalactica()`, read live: `buildSurface` (`src/skin/studio/`) walks
the default skin and makes every word in it an entry keyed by its path into a
`Skin` (`powers.vigil.redLines.1`, `lexicon.units.battleship.plural`), so a
role added to the lexicon is editable the moment it exists. Art and
coordinates are left out.

**A draft stores only what it changes** (`SkinDraftSchema`): overrides by
path, each remembering the base it replaced so a moved base marks it stale,
and **renames** — proper nouns rewritten whole-word, longest first, in every
entry not written by hand. `composeSkin` lays a draft over the base to make
the whole `Skin`, and the studio holds it to `SkinSchema` and
`skinViolations` on every edit, pinning each finding to its entry where it
can. Its own checks add only what a finished skin cannot show: stale
overrides, renamed names left in hand-written text, hyphenated families, and
two powers or places a player could not tell apart. **Preview** runs the
game's own producers under `withLexicon(skin.lexicon)`.

**Organised by mechanical role, never by the setting's nouns**
(`src/skin/studio/roles.ts`): units as line, screen, strike, lift, trade,
sigint and dispatch; ground by the stat it gives; places as node, route,
region, hub, presence and works; forces and accounts by what each does. A skin
for an army on roads must be writable without a slot shown as "torpedo", and
the studio's own labels and fields carry no setting word — `skin-leaks` holds
`web/src/skins` at zero. An id the table does not know is grouped under
"other", so a renamed family stays editable before the table catches up.

Drafts are read and written by a Vite plugin (`scripts/skin-studio-plugin.ts`,
`apply: 'serve'`), so neither the page nor its file access is in a build. Its
"find hardcoded mentions" lists where a renamed name is still written in code.

## Treaties and agents

Both live in world state (`src/domain/diplomacy.ts`), because both have
mechanical force every tick. A treaty a model merely *remembers* is a treaty
that quietly stops existing.

**Treaties** have two parties, a type, an optional expiry, and terms the reducer
applies: `territory`, `shipsPledged`, `incomePerTurn`, `incomeShares`,
`mutualDefenseTrigger`. They lapse on schedule during `tickTurn`. Breaking one
is a breach of faith, priced in `acts.ts` — see "A breach of faith is priced
once".

**Agents** separate two things that are easy to conflate:

- the **effect** is what happens — `hull_damage` (mutates fleet strength),
  `fixture_damage` (strikes a point off a fixture's yield),
  `income_penalty` (read in `ledgerFor`), `stat_debuff` (read in
  `effectiveStats`), `sedition` (raises the target's own dissent, and is the
  only thing in the game that can), `incite` (lowers an occupied world's
  regard for its holder — see *"Worlds with a view of their own"*), `intel`
  (read in `ordersVisibleTo`, revealing hidden orders on the watched system).
- the **mission** is risk and persistence, via `MISSION_PROFILE`:

| mission | exposure on failure | persists | effect × |
|---|---|---|---|
| `surveillance` | 1 in 20 | yes | 1 |
| `embezzlement` / `subversion` | 2 in 20 | yes | 1 |
| `larceny` | 3 in 20 (a copy, 2) | one attempt, then free | — |
| `kidnapping` | 6 in 20 | one attempt, then free | — |
| `sabotage` / `incitement` | 3 in 20 | yes | 1 |
| `discord` | 5 in 20 | yes | 1 |
| `assassination` | **9 in 20** | **no** | **4** |
| `seduction` | 3 in 20 | yes | 1 |

`successChance` is computed in code from the owner's guile against the target's
resolve, never chosen by a model. Agents resolve each tick against the same
seeded d20 as everything else.

**An operative's dice read the log** (journal version 37,
`LegacyRules.operativeRollsReadTheLog`). Its mission roll, the knife and the
dig for a secret were salted `<kind>:<operative id>` and nothing else, so an
operative's whole career was a function of its id and the turn. The salt is
now `<kind>:<id>:<last word in the event log>` (`lastLogWord`, bare of
punctuation): whatever the turn has done by the time that operative acts. The
log is state, so replay reads the same word, and the d20 stays uniform over it
(chi-square 10–16 on 19 df). It moves the harness: 30 turns read 5/6/6/5/3
against 5/5/6/5/4, the Vigil taking one Confederacy world — a reseed of every
operative's dice, the shape the faction rename's combat salt had.

**Exposure is read off the top of the die** — `roll >= 21 - exposureRisk` — and
that is not a detail. It was written as `roll <= exposureRisk` inside the
failure branch, which looks right and fired essentially never: a roll succeeds
when `roll * 5 <= successChance`, so rolls `1..floor(successChance / 5)` never
reach the branch at all, and those are exactly the low rolls the risk test was
looking for. `successChance` floors at 5, so a *surveillance* operative could
not be exposed at any stat pairing in the game. Measured before the fix: 80
operatives, five owner/target pairings, 40 turns each — **zero exposures**.
Nobody noticed because a burned agent is a non-event; you observe nothing rather
than something visibly wrong. Reading the same risk off the high end keeps the
intent and makes the ladder real: mean survival 18.1 turns for a watcher, 6.8
for a saboteur, 47% caught per assassination against a claimed 45%. Competence
still protects — an operative good enough to succeed on all but a natural 20 is
only caught on that 20, which is 5% rather than nothing.

**Covert action declared in free text is routed into this mechanic**, rather
than resolved beside it. The same fiction had two routes with uncoordinated
prices: a *deployed* assassination costs 150 credits, counts against the cap, is
spent after one attempt, is caught ~45% of the time and costs the target 35
disposition undetected or 40 exposed — all in code — while a *declared*
"assassinate their raid captain" was priced as an ordinary `guile` check and the
resolution call invented the consequences. Measured live: −15 with the victim
and −6 with an onlooker, for no credits, against no cap, with no exposure roll.
The cheaper route was the one a player reaches by typing a sentence.

`AppraisalSchema.covert` names the mission and the system; `routeCovertAction`
appends the `deploy_agent` when the resolution call did not emit one itself, so
there is exactly one path — charged by `AGENT_COST`, held to `maxAgentsFor`,
resolved on the tick, exposed on the same ladder. **Only on an outcome that
placed something**: a failed attempt places nobody, the same rule
`boundPayloadsToOutcome` applies to a works payload.

### Recruiting is an action, and an operative travels

An operative used to be recruited, placed on any world in the galaxy and at
work on the same End Turn — one declaration, no road. Since journal version 11
(`operativesTravel`) those are three things:

- **`recruit_agent` signs one on** at a world the power holds, awaiting orders:
  `mission` and `effect` are `null`. Free in credits — the mission is what is
  priced — but held to `maxAgentsFor` and paying `AGENT_UPKEEP` from that turn.
  **From journal version 22 it takes them off the power's Lists** — see below —
  by name (`agent`) or the first listed. Before it, a recruit was a new face
  drawn on the spot, and a ransomed operative came back this way
  (`fromAssetId`).
- **`deploy_agent` sends one already on the books.** It creates nobody: it sends
  the operative it names (`agent`, by id or every word of a name) or, named
  nobody, the nearest one awaiting orders. One already on a mission is only
  re-tasked by name, so a watch is never ended by accident. Charged
  `AGENT_COST[mission]` when sent.
- **They travel `AGENT_JUMPS_PER_TURN` (3) jumps a turn** and are at work from
  `inPlaceFrom`. Within three jumps that is the End Turn they were sent on — a
  fleet a jump out fights on the End Turn it sails — and each further three
  jumps adds a turn. `atWork` is the one test every reader uses: the tick's
  operative pass, `ledgerFor`'s skimming, `effectiveStats`' debuffs, the
  watcher's sight and the presence that lets a power suborn crews.

**A declaration that recruits does nothing else**, officers included —
`recruitmentAlone` in `turn.ts` drops whatever rode with a `recruit_agent` or
`recruit_commander`, and says so. With two actions a turn, a player can recruit
with the first and send with the second. That rule lives in the engine rather
than the reducer, because it is about the player's action economy: an NPC
reaction has no action points and may recruit and send together, which
`prompts/reaction.md` tells it to. A covert declaration by a power with **nobody
on the books** is turned away before the roll, at the price of an inadmissible
ruling — nothing — rather than rolled, charged and then rejected for want of a
person.

**Scoped to a live actor**, like the ownership guard before it: every source in
play has one, and an actorless batch — the engine, or a fixture building a board
— places an operative in one step as it always did. Journals before version 11
replay the old way; all five saves rebuild identical worlds, the operatives
carrying `inPlaceFrom: 0`.

**`discord` is the only mission aimed at a quarrel the buyer is not in.** It
turns the power whose world the operative sits on against a **third** power,
named in `effect.towardFactionId` — the priced path that closing the free one
(`adjust_disposition` between two other powers) left missing.

- **Permanent.** `sedition`'s dissent is clawed back at `DISSENT_DECAY`; regard
  never is. So the rate is 1–2 and the real bound is `MAX_DISCORD_TOTAL` (20), a
  **lifetime** ceiling on the operative rather than a rate — a rate leaves the
  total to how long they happen to survive.
- **Two powers, neither the buyer.** Host, named power and owner must be three
  different factions; checked before the 100 credits are taken.
- **Caught is a scandal with two victims**: exposure hands the named power the
  evidence, so both resent the forger.

`AGENT_COST.discord` is **100**, a starting figure; item 113 argues it is still
too cheap, since what it buys is permanent and can drag two powers past
`BOT_AGGRESSION_CEILING` into a war the bots were withholding.

**Assassination is a strike, not a posting.** The operative is spent after one
attempt either way; success deals four times the declared effect and costs the
target 35 disposition even undetected; failure exposes them nearly half the time
and costs 40. Everything else stays in place until recalled or burned.

Effects apply where they are *read* rather than mutating state each tick —
otherwise a debuff would compound every turn. Only `hull_damage` mutates,
because destroyed hulls stay destroyed.

### A thief receives what it steals

`income_penalty` destroyed value rather than moving it: the victim's ledger
showed the loss and nobody's showed the gain. Three sources said otherwise and
the code was the odd one out — the schema calls it *"credits denied to the
target"*, `prompts/resolution.md` offers it as the honest way to **skim** a
rival (*"taking credits out of a rival's treasury is rejected outright; skim a
rival with an `income_penalty` agent"*), and the mission that places one by
default is called `theft`. Theft moves money.

`Ledger.espionageGain` is the mirror of `espionageLoss`, read the same way and
in the same pass. An operative on a world its own owner holds steals from
nobody. The transfer conserves; the owner's separate `AGENT_UPKEEP` is what
makes running the network cost something.

**And it is called embezzlement now, because a player reads "theft" as taking
a thing.** The mission skims credits a turn; the playtest of 2026-10-16 asked
three times to *steal the drawings* and got a skim written as a watcher, with
nothing moved. `theft` is renamed `embezzlement` (an old journal's `theft`
reads as it, through `AgentMissionSchema`'s alias), and **`larceny`** is the
theft of a thing: a ghost mission, one attempt (`AGENT_COST` 70), at a named
portable thing a rival holds on that world — by id or by the words the player
used — or the one worth most to the thief. The original is carried to the
thief's nearest world; a **copy** of paper (`PAPER_KINDS`) leaves the original,
gives the thief a dossier at half its worth, and is a point quieter. Never a
person (`PEOPLE_KINDS`; that will be kidnapping), a fixture, a promissory note,
a thing on loan or a ward. The victim is told it is gone and not who took it;
win or lose, the operative is back awaiting orders. And every mission whose
effect is its meaning is held to it (`MISSION_EFFECTS`, journal version 22):
an embezzler carries `income_penalty`, only a thief carries `steal`. A name
that is not a rival's thing on the world the thief is sent to — the sender's
own dossier, in the playtest of 2026-10-18 — is dropped when the thief is sent,
and they take what is worth most there (`stealNamesARivalsThing`, journal
version 26).

**An operation is a mission carried out by a method**
(`docs/design-2026-10-16-operations.md`). The arbiter reads a covert act by its
**outcome** first — a table in `prompts/appraisal.md` maps "someone is dead",
"a thing is yours", "two powers at odds" to the mission — and never by the
words about how. **How** is a method, and no method is written into code: the
arbiter scores the player's words on four axes, each −1..+1 (`preparation`,
`ease`, `noise`, `ifCaught`), and `budgetMethod` holds them to a sum of zero or
less, clipping ease, then preparation, then noise. Code owns the steps —
`METHOD_PRICE_STEP` 25% of the price, `METHOD_EASE_STEP` 10 on the odds, one in
twenty on exposure — and `ifCaught` decides what exposure costs: nothing when
deniable, double with every onlooker paying `BACKFIRE_REPUTATION` when it
backfires. **Groundwork** (`lay_groundwork`, `Agent.groundwork`) is preparation
recorded on the operative: one axis, one step, aimed at a target resolved to an
id or at nothing. It tells from the next turn, adds outside the budget (at most
`MAX_GROUNDWORK_BONUS`) to a later mission by the same operative on the same
world and target, is spent when used, and is lost by leaving, recall, capture
or `GROUNDWORK_TURNS`. The action point is its whole price. An outcome no
mission produces is `unexpressed`: turned away without costing an action, the
reason kept. The engine attaches the method and lays the groundwork
(`routeCovertAction`); resolution only narrates. Tests name methods
arbitrarily, so nothing is tuned to one. Journal version 22 (`methodsCount`).

**The ruling is a choice made of parts**
(`docs/design-2026-10-16-ruling-schema.md`, built). The arbiter's declared
answer is `DeclaredRulingSchema`, one required `kind`: an `act` made of `parts`
— at most one `overt` (open work, rolled once, carrying `stat`, `difficulty`,
`involves` and `establishes`), any number of `covert` and `groundwork` (sent,
never rolled) and `unexpressed` (logged; turned away at no action only when it
is all there is) — or a `negotiation`, or an `inadmissible` ruling on a
`ground`. `rulingToAppraisal` reads it into the flat `Appraisal` the rest of
resolution was built on, so a hybrid ("sail the fleet and land a watcher under
its cover") is one action: its overt part is rolled, its covert parts are sent
whatever that roll did. **A refusal stands on a fact**: `RefusalGroundSchema` is
`no_such_entity`, `not_present`, `not_held`, `commitment_conflict` or
`already_so`, and `checkGround` verifies it on the board. A false ground is put
back once; a second is taken as the missing outcome, at no action. There is no
ground for an operative's class or "no mechanic", so the arbiter has no slot to
write one in; `refusals.ts`'s patterns stay one release as a backstop. An overt
part that `involves` one of the actor's own operatives is sent back too.

**One operative, two outcomes: a rider** (`RiderSchema`). A covert part may
carry one `rider` — `discord`, `sabotage`, `larceny` or `incitement` — on the
same order, since one operative takes one order. It costs its own mission's
`AGENT_COST` at the send, adds `RIDER_EXPOSURE` (2) to the order whether or not
it fires, lands once only if the primary's outcome did (`settleRider`: a knife
that missed frames nobody; discord moves the host `RIDER_DISCORD` against the
named power, incitement `RIDER_INCITE`, sabotage a fixture point or
`RIDER_SABOTAGE_HULLS`, larceny a second thing), and is refunded when the
primary ends without it. A third power may be named in words ("Drajk");
`factionIdFor` resolves it. **`relocate_asset`** moves a portable thing between
the holder's own worlds through its own space, the verb that was improvised
destructively before; a person moves by `decide_fate`. **Every mission holds
its own effects** (`MISSION_EFFECTS` covers all eleven), so an assassination
cannot carry `turn_notable`. **The advisor stays in the fiction**:
`breaksTheFourthWall` refuses "turn N", action points, a DC and dice, beside
`looksLikeAPlan`.

**Three guards on the arbiter are code, because the prompt did not hold them**
(`src/domain/refusals.ts`; held-out playtest 2026-10-16). A refusal whose reason
is one of the rules the arbiter keeps inventing — an operative's class as a
gate, "there is no mechanic", "cannot be reassigned mid-mission" —
(`inventedRefusal`) is sent back once with what it got wrong, and a "no
mechanic" that survives the retry is taken as `unexpressed`: turned away with no
action spent, the missing outcome recorded. **Covert work is sent, not rolled**:
a declaration ruled covert or groundwork has no stat, no difficulty and no d20
of its own, because the operative's chance on the tick already counts guile,
class, method and groundwork, and a declaration roll in front of it was a
second gate none of those touched — a critical failure there burned an operative
the engine gave 95%. Its batch is staged `sent`, which stands as a roll does.
**And it carries only the sending** (`COVERT_SEND_OPS`: `deploy_agent`,
`lay_groundwork`, `recall_agent`, `log_narrative`); anything else resolution
wrote — a fee on free groundwork, a second charge for a deployment, an
`extend_order` on a rival's programme — is left out with a note, and the player
declares overt work on its own.

**`kidnapping` is larceny aimed at a person**: a wetworker mission, one attempt
(`AGENT_COST` 120, exposure 6 in 20), at a notable seated on that world or an
officer standing there, named in `targetNotable` or `targetCommanderId` and
resolved before any price. On success the person is the kidnapper's prisoner on
its nearest world — a notable through `holdNotable` (the seat empties, which
charges their estate `SEAT_VACATED_FAVOUR`, and a marriage they are in ends with
the ward sent home), an officer as a captured `officer` asset, ransomable like
one taken in battle — and their power knows who has them
(`KIDNAP_RESENTMENT`, 30). An officer who has sailed, or a notable no longer in
the seat, is not found. Nobody on the Lists and nobody already held can be
taken; freeing a captive is a different act. Win or lose, the operative is back
awaiting orders.

## Intelligence: what you can see, and what you only suspect

`src/domain/intel.ts`. For most of this project's life the player had **perfect
information for free**. `ordersVisibleTo` existed, worked, and had exactly one
caller — `serialize.ts`, building prompt blocks for a *model*. Every
player-facing path read `state.pendingOrders` whole: `report.advanced`, the
`GET /api/campaign` payload, the orders panel. So "long projects are worth
hiding and worth raiding" was true for NPCs and for nobody else. Measured over a
seven-turn campaign played expressly to spy, four `surveillance` operatives
produced **zero** output — no report, no briefing line, no event. There was
nothing for them to reveal.

**Filtering the existing function into the API is a trap**, and the board says
why. On the final state of that campaign four orders were pending and
`visibility` was **empty on all four**: `prompts/resolution.md` asks the
resolution call to name who would plausibly notice, and it does not. Switching
the filter on moves the game from "sees everything" to **"sees almost nothing"**,
with the only dial that reopens it one the model has proven it will not turn — a
fleet would arrive with no way to have seen it coming, which is a coin toss
rather than fog of war.

So visibility is decided in code, from rules that need nothing from a model:

| rule | effect |
|---|---|
| your own order, or one whose `visibility` names you | full |
| an unexposed `intel` operative at the origin or target | full — **tested first**, so an operative sees through everything |
| `PUBLIC_CATEGORIES` | full |
| `COVERT_CATEGORIES` | **rumour, whoever's space it is in** |
| origin or target is a world you hold or have ships at | full |
| anything else | rumour |

`PUBLIC_CATEGORIES` asks a physical question, not a strategic one: could a
neighbour with no operative tell this was happening? Troops drilling, walls
going up, a lane closed, a decree read out and a fleet under way all pass —
`fleet_movement`, `courier`, `decree`, `blockade`, `treaty_ratification`,
`garrison_raising`, `fortification`, `construction_infrastructure`. The other
eight happen inside a yard, a ministry or a safe house. It lives beside the
order **type** deliberately: the type is already the duration category and
already decides which `onComplete` payloads may be delivered, so visibility is a
third column rather than a fourth taxonomy.

**`COVERT_CATEGORIES` is the correction that matters most**, and the first draft
of the module got it wrong. "You see your own space" is right for anything
physical — a rival refitting hulls over a world you hold is in front of your own
dockmasters — and exactly wrong for the four categories whose whole purpose is
to be run against someone without their knowledge. An `espionage` order
targeting your capital would have been revealed to you *because* it targeted
your capital: the mechanic cancelling itself out, and a sharper bug than the one
it replaced, since an oversight would have become a rule. `espionage`,
`counter_intelligence`, `political_maneuver` and `commerce_raiding` are reachable
only by an operative of your own, or by the acting power choosing to be seen.

Presence is still not *nothing*: raiding needs a fleet a jump out and
`system.ships` is not redacted, so the hulls show while the order does not. You
can see raiders gathering and not that a raid is the plan.

### A rumour is the hook, and it is not a `PendingOrder`

Everything not seen in full becomes a **rumour**: whose it is, which world, how
long it runs, how far along. Nothing else.

That grading is load-bearing. A binary filter would hide secret work so
completely that a player would never learn there was anything in the Torrek
Marches worth looking at, and surveillance would stay exactly as unmotivated as
it was. Knowing that something is happening and not what it is, is the pressure
that makes an operative worth 150 credits.

`OrderRumour` is a separate, smaller record rather than a redacted
`PendingOrder`, because reusing that shape would mean inventing a `type` and an
`id` for something the player must not know the type of — and shipping the real
id would let them `interrupt_order` a programme they cannot see, which is worse
than showing it to them. A record cannot leak what it does not carry. Tests
assert the label, the type and the id are all absent from the serialized form.

The server serves `worldAsSeenBy(state, playerFactionId)` rather than
`campaign.state`, so everything the client derives — the map's in-transit
fleets, the orders panel, a system's activity — narrows with it instead of each
component remembering to filter. `CampaignView` gains `rumours`; `Briefing`
gains `rumoured`, rendered as its own group under *Unidentified activity*
because a rumour and an observation are different kinds of knowledge and running
them together invites reading one as the other.

**One consequence looks like a bug and is not.** `shipsInTransit` and
`fleetStrengthOf` derive from `pendingOrders`, so a rival's navy could in
principle read low. It does not, because `fleet_movement` is public — every
movement survives redaction and both totals stay exact for every faction. That
is the property "ships in space are observable" was chosen to buy, and a test
pins it, so making movement hideable cannot quietly turn two exact counts into
partial ones.

### Every operative reports, every turn

An agent used to speak only when it destroyed something. `intel` had no branch
at all, and `income_penalty` and `stat_debuff` are read where they are used
rather than applied on the tick — so **three of the five effects produced no
output whatsoever**. You could not tell a working operative from a broken one,
which is exactly how the `intel` effect stayed unreachable for the life of the
project without anyone noticing.

Every branch of the agent pass now records a line, and anything that did not is
reported as having nothing to report. **"Nothing to report" is the load-bearing
case:** it is what makes an idle watcher visibly idle instead of invisibly
broken. The running account is `kind: 'intel'` in the event log; the standing one
is a `watch` section on the briefing, derived from state so it is right on a
resumed campaign and on a turn with no report at all.

`intel` is the one event kind that is **private**. The event log is shipped to
the browser whole, so only the *player's* agents write these — logging every
faction's watch reports would hand the player a transcript of what four rival
spy networks can see, which is the exact opposite of the fog the same tick is
enforcing. NPC operatives still work; their product reaches their own prompt
block through `ordersVisibleTo`.

**And for a long time only half of that was true, because the guard was on who
WRITES rather than on who reads.** `logEvent`'s fourth argument is attribution
and `visibleTo` is the fifth, so every operative report was written with
`visibleTo: null` — public — and `serializeRecentLog` handed it to every NPC
prompt. Measured in a playtest: Meridian's prompt received *"[theft · Sekkar
Gate] Your operative is skimming 8 a turn out of Meridian Trade Authority's
accounts"* and burned the operative on the same tick.

The test that was supposed to cover this hand-built an entry with `visibleTo`
already set and asserted the *reader* redacted it. Nothing asserted the producer
ever set it — a test that pins the mechanism while nothing pins that the
mechanism is reached, which is the failure mode this file names everywhere else.
The tests now run a real agent tick and read what it produced.

**The same defect ran through diplomacy, and there it was worse.** A negotiated
accord's `log_narrative`, its treaty, its commitment and its debts were all
logged public, so a private channel's substance was published to every power in
prose. Measured: after a world was sold to Meridian in one channel, the Iron
Vigil opened the next conversation quoting the price, the terms, **and two asks
that had been raised and withdrawn and never agreed to at all**. That closes off
the entire betrayal layer — the thing the diplomacy architecture exists for.

`serializeStanding` already scoped the treaty *list* with `treatiesFor`; the log
one block earlier in the same prompt published the same treaty to everyone, so
the scoping was decorative. An event is now visible to the parties it names: a
treaty to its parties, a commitment to the bound factions (which is what
`COMMITMENT_GOODWILL` already assumed — *"a commitment is not public business,
so onlookers have no view"*), a debt to its lender and borrower. An
extraction-sourced `log_narrative` is scoped to the **actor**, since the op
names no counterparty and the counterparty has the better memory anyway:
transcripts are replayed into its persona.

### Covert work stays with the power that did it

Three more leaks, all measured in one live save, and all on paths the fog
above never covered:

- **What reactions were told.** `endTurn` handed every responder the whole
  staged summary verbatim — and responders are chosen by what the player's ops
  touched, so the target of a covert op was the power most likely to be woken
  and given the order text. The Iron Vigil was told the Combine had directed an
  assassination of its Iron Marshal, and answered by name.
- **The player's own notes.** A declared action's `log_narrative` was written
  public, so the failed attempt's account went into the log every NPC reads.
- **An NPC's reaction.** Drajk's reaction told the player it had *"inserted a
  theft operative into Vigil-held Vantic"*.

`StagedBatch.secret` marks a batch that is the actor's business alone: the
arbiter ruled it covert, or it places, recruits or recalls an operative (a
recruitment told the Vigil a Meridian ghost had come off the Lists, bughunt
2026-10-29), or its own institutions refused it. **The ruling is the load-bearing half** — a covert attempt that
*failed* places nobody, so it carries no `deploy_agent` to recognise it by, and
its narrative is exactly what gave the game away.

`Campaign.reactionBrief` leaves a secret batch out of the prose, and counts its
ops toward responder selection only where they are **public by the fog's own
rule** — a fleet under way is seen by everyone, so an attack riding in the same
declaration still wakes the power it lands on, and a test pins the battle
end to end. A turn in which everything was secret is described as nothing
visible, rather than as "acted this turn:" over an empty list. **An accord is
kept out the same way**: treaties are scoped to their parties, and the one
summary every responder reads told the Vigil of a private letter of marque
against it (bughunt 2026-10-28).

A secret batch's notes carry `private: true` on the op, which the reducer scopes
to the actor. On the op rather than decided in the reducer because the reducer
sees one batch and cannot know what the arbiter ruled; on the op, it is
journaled and replays exactly, and a journal written before it replays as public.

**A reaction that places an operative is withheld from the player entirely** —
narrative, reducer notes and rejections — while its ops land and its notes are
the NPC's alone. Silence is a small tell and the cheaper one: a power that says
nothing is indistinguishable from a power that was not asked, which an
ordinary turn is for every power the player's acts did not reach. The alternative is a prompt rule
asking the model not to mention it, which is the kind of guard a model can be
talked past.

### And what becomes of it

The line that **began** a secret order was scoped and every line after it was
not: completed, cancelled, interrupted, extended, hurried, or ended for want of
ships. So a programme that was a rumour to a rival for its whole run was named,
labelled and located in the log the turn it finished — seen in a live briefing
as a rival Drajk raid's *"raid Oridin completed at Oridin"* — and a dark raid
whose ships were driven off announced its owner by name.

`orderAudience` gives all of them the audience `issue_order` gives the first:
public work is public, anything else is its owner's and whoever its
`visibility` names, plus a rival that **interrupted** it, which already knows
what it reached. One helper rather than the rule restated at every call
site. The movement branch needs nothing — a fleet under way is public.

Pinned to `JOURNAL_VERSION` 17 (`LegacyRules.privateOrderLines`), because log
visibility is state: 9 of the 10 saves rescope between 1 and 21 lines each and
move nothing else.

### And everyone's paper

`worldAsSeenBy` redacted orders, the log, operatives and Rim events and spread
the rest of the world whole, so **every power's treaties, commitments, debts,
loans and favours owed** reached the browser — the terms of every deal on the
board — while the log, the prompts and every panel scoped them to the parties.
It now does too: the viewer's own of each, and of another power's assets only
what stands on a world, what the viewer would pay for (the rule
`serializeTheirAssets` already followed) and what the viewer's own paper names.

**What it does not do is keep secrets from a determined player.** Since the
server went stateless (#53) the browser holds the session snapshot — the
journal and the committed world, unredacted — and that was accepted there for a
single-player game. The fog decides what the game *shows*: every panel derives
from the served view, so a scoped view is what keeps the UI to the rules.

### Three more fields the payload was shipping whole

An 8-turn playtest read all three off `GET /api/campaign` and the event log:

- **`state.agents`.** Every rival operative, unexposed ones included, with
  name, world, mission and cover story — six of them off one response, five
  never caught. An operative that can be seen without being burned costs its
  owner everything and buys nothing, so this was the covert layer switched off.
  `worldAsSeenBy` now applies `agentsVisibleTo` — mine, plus anyone's that has
  been burned — which is the rule the client's own panels were already calling
  on arrival, and exactly the "each component remembering to filter" that
  function exists to replace.

  **For a long time this sentence was true and the payload still leaked.**
  `GameSession.view` built its own redaction — orders, then the log, then Rim
  events — and never called `worldAsSeenBy`, so `state.agents` went out whole
  while this paragraph said it did not. The view is built on `worldAsSeenBy`
  now, and a server test reads a hidden rival operative off neither the read
  nor the push.
- **A dissent line.** It names its reason, which for a refused order is the
  red line the order would have crossed, and it was public — so a refusal
  staged as a secret batch still told every NPC prompt what the player had
  tried. It is the power's own business from journal version 22
  (`LegacyRules.privateDissent`); the dissent figure itself stays public.
- **`clamp` and `rejection` entries.** Both were public and
  `serializeRecentLog` feeds the log into every NPC prompt, so the Vigil's log
  carried *"[illegal_value] drajk cannot deploy an agent owned by vigil"* —
  Drajk's covert attempt, published to its target. Scoped in `logEvent` by
  **kind** rather than at forty call sites, because the rule is about what the
  kind is: a note the engine wrote about one power's own batch. An entry naming
  no faction stays public, having nobody to be about; `reject` therefore
  attributes to the actor, and engine batches carry none.

**Redacting operatives cost the client its arithmetic**, and that is worth
stating because the fix is a contract change rather than a filter.
`effectiveStats` is computed in the browser from the served world, so with a
rival's `stat_debuff` hidden the player's own row would read **higher than the
dice allow** — the "a number that is not the number the game rolls against is a
lie" this file names elsewhere, running the other way. `CampaignView.effective`
carries the player's true stats, computed server-side from the unredacted
world. Only the player's own: shipping every faction's would hand back through
arithmetic exactly what the redaction took away.

**The ledger had the same fault, and nobody saw it for longer.** The Trade tab
and the player's Factions row called `ledgerFor` on the served view, and a raid
on the player is a rumour there — so `routeEarnings` never subtracted it and the
player's route income read higher than the tick paid, every turn it was being
raided. The briefing's ledger was right, being computed on the server.
`CampaignView.effective.ledger` is now the player's ledger from the true world,
and both panels read it. It also carries `lostToRaids`, what raiders took off
the player's lanes — which is how a raid run dark shows up for its victim at all.
Rivals' rows stay estimates from the view, which is honest: they are.

**Knowledge was a snapshot, and now it is a memory** — see "Intel with memory"
below.

### Intel with memory

Borrowed from *Stellaris* (`docs/design-2026-10-04.md` §2). Burn a watcher and
the programme it saw went straight back to *"something under way at Vantic"*:
spending on spies bought a light that went out, never knowledge that built up.
Two halves, in `intel.ts` with the rates in `intel-levels.ts`.

**Memory.** `WorldState.sightings` keeps, for every power, each rival order it
has seen in full that is neither its own nor public: type, label, where, how far
along, what it delivers and the turn seen. `recordSightings` writes them in the
tick. A row is refreshed while the order is seen, **kept** for
`INTEL_MEMORY_TURNS` (8) after the sight is lost, and **dropped** the turn the
viewer watches the order finish — never on a completion it did not see, since
removing the row would tell it the work was done. While the order still runs,
its rumour is replaced by the remembered row marked *still under way*. No id
leaves the server (`rememberedBy` strips it), so a remembered order cannot be
handed to `interrupt_order`. A raid run dark is never seen in full, so it is
never remembered. The briefing has a **Last seen** group, the Orders tab greyed
rows, and an NPC's orders block `[last seen turn N]` lines.

**Intel levels.** `Faction.intel`, subject → 0–100, private to its holder
(`worldAsSeenBy` clears every other power's). Each turn `accrueIntel` adds:

| source | a turn |
|---|---|
| a watcher of yours at work on their ground | +6 |
| a listener of yours **over** one of their worlds | +6 |
| a listener of yours within `EMISSION_RANGE` of their ground | +3 |
| a live `trade_accord` with them | +2 |
| a battle fought against them | +5 |
| one of their operatives taken by you | +10, once |

**A listener over their world earns what a watcher earns**, because
`watchedSystems` gives it exactly a watcher's sight there at nearly a watcher's
price; one only in range hears loud work and earns half.

**It fades in proportion to itself** — a tenth a turn, rounded up
(`INTEL_FADE`) — so a source holds a level instead of adding up to the cap.
One watcher or one listener over their world settles near 50, a listener in
range near 20, a trade accord near 10, and it takes two instruments to reach
the top two thresholds. A flat fade of 2 a turn was built first and measured:
with the bots running watchers and listeners all the time, most watched pairs
sat at 100 by turn 30 and every threshold fired everywhere.

| at | about that power | read by |
|---|---|---|
| 20 | its rumours say what kind of work it is | display, prompts |
| 40 | …and what the work will deliver | display, prompts |
| 60 | its unexposed operatives on your worlds show, and roll exposure one in twenty worse | `agentsVisibleTo`, the agent pass |
| 80 | your watchers dig its secrets at +3, and you trace its dark raids at +4 | the agent pass, `unmaskRoll` |

**No level names a dark raider.** Intel is about a power and a dark rumour has
none; what 80 buys is a better tracing roll, which names nobody until it lands.

**Counter-intelligence does something now.** It was a duration category with a
floor and nothing reading it. A `counter_intelligence` programme running on a
world its holder controls takes `INTEL_COUNTER_SWEEP` (4) a turn off every
rival's level on that power, and a rival operative working that world rolls
exposure one in twenty worse. The bots run one (`sweep`) where they caught a
rival's operative in the last five turns — `Agent.caughtTurn` records it, last
in the schema because it is written onto a live record. A bot cannot see
anybody's intel on it, so it answers what it can see: being spied on.

**Measured**, with the split lanes and the internal market in. Watched pairs sit
mostly between 20 and 60 and peak at 51–80; at 100 turns the Combine, the best
at spies, knows three powers past 40. Intel moved neither 30-turn board, and at
100 turns it held the Vigil to 6 worlds where intel off let it reach 7.
`pnpm balance [turns] --no-intel` is the control.

The Confederacy's turn-30 net, which the suite floors at −40, read −69 with
intel in and −72 with it off; it is −22 once its targeting stopped attacking
into strong fleets (see "A lane divides across every equally short path").

Pinned to `JOURNAL_VERSION` 16 (`LegacyRules.intel`): an older journal replays
with no memory, no levels and an inert counter-intelligence.

Measured on the campaign that opened all this, at turn 7: the three physical
programmes (a fortification, a fleet movement, an infrastructure works) are
visible to everyone, and the Iron Vigil's counter-intelligence sweep is a rumour
to the other four. It sits at **Gorrun Deep** — the exact world the playtest
had put a theft operative on — so a player now reads *"the Vigil has something
under way at Gorrun Deep, 1 of 2 turns"* and has a reason to go and look.

## Doctrine initiative: the galaxy moves without you

`src/domain/initiative.ts`. **The NPCs were not passive. They were
solipsistic.** Measured over a seven-turn campaign, the reaction call produced
16 fleet movements and six attacks — and **every attack targeted the player, on
one world**. Zero NPC-vs-NPC aggression, while `vigil -> drajk` sat at −87 and
`freeworlds -> vigil` at −75. Wars on paper that nobody fought.

Three structural causes, none of them a prompt problem:

1. Responders come from `involvedFactions`, computed from what the
   **player's** ops touched. A faction the player ignores is never asked to
   think.
2. Reactions are skipped entirely when nothing was staged — the optimisation
   that makes a long campaign affordable. On a quiet turn NPCs cannot act at
   all.
3. `reaction.md` asks a power to *respond*. It never asks it to want anything.

The five doctrine bots that had been sitting in `src/balance.ts` since the
balance work **already do the thing the model does not: they contest each
other.** That is the only reason `tests/balance.test.ts` can meaningfully assert
that nobody is eliminated and nobody holds half the map. So they moved into the
domain — one definition, imported by the harness — and now run in `endTurn` for
every faction the model did not speak for.

- **Dedup is by construction.** A faction is a responder *or* a bot in a given
  turn, never both, so the two cannot double-order.
- **It runs outside the `committed.applied > 0` gate**, deliberately: a turn the
  player ends quietly is still a turn in which the galaxy moves.
- **It costs nothing.** The bots are pure and deterministic, so a bot-driven
  turn replays exactly like any other — the journal records the ops, not the
  reasoning.

Measured on a 12-turn campaign **in which the player never acts** — previously
inert in every respect: six worlds change hands, four neutrals are taken, and
the Iron Vigil takes two systems off Meridian.

### The faction explains itself afterwards, for free

A bot action logs a third-person account of what it did, and `serializeRecentLog`
feeds the event log into `serializeState` — so the **next** reaction call reads
*"Iron Vigil Remnant lays down 3 hulls, sends 42 hulls from Vantic against
Torrek Anchorage"* and the faction can account for its own move when it next
speaks. The alternative was paying the flavour tier to narrate every bot action;
this makes an NPC's own history part of what it reasons from instead of
something only the player remembers.

### A doctrine is not a licence

The bots were written for a harness where nobody signs anything, so none of them
reads `state.treaties`. Turned loose on a live campaign that is a hazard rather
than a rough edge: attacking a `non_aggression` partner auto-breaks the pact,
costs 25 disposition and `PACT_BREAKING_REPUTATION_COST` with every onlooker — so
a power could sign in good faith through the diplomacy layer and have its own
doctrine tear the paper up on the same turn, for no reason a player could read.

`honourTreaties` is a **post-filter over the proposed ops** rather than a check
threaded into five bots, which is what makes it total: a bot added later
inherits the guard without knowing it exists. It withholds an attack on a
`non_aggression`, `ceasefire` or `mutual_defense` partner, and interdiction
against a `trade_accord` partner — which is bad faith *and* mechanically inert,
since those parties are already immune to each other's blockades and raiding.
What was withheld is reported rather than silently dropped: a power that quietly
does less than its doctrine demands is the bug this module exists to fix.

**They are fog-clean by construction**, which matters because they predate the
fog. They read `system.ships` and `system.garrison`, which redaction does not
touch, and the only pending orders they consult are their own. A test pins it by
asserting that a hidden rival programme changes no bot's proposal at all —
an invariant rather than an accident.

### And a doctrine is not blind, either

`initiative.ts` contained **no reading of `disposition` at all**. A power that
loathed you at −95 with no paper between you picked its targets exactly as one
that liked you at +50 did: `lineStrength`, garrison, adjacency. `honourTreaties`
was the only relationship any bot consulted, so *paper* was the sole restraint
and the entire range between neutral and war was inert — for the half of the
galaxy played by arithmetic on an ordinary turn.

That was a correct decision that stopped being correct. This file used to file it
honestly as a limitation of the harness — *"the counterplay their position
invites is political, and politics is what the model-driven game supplies"* —
which holds only while the bots play nobody but each other, and they now run in
`endTurn` for every faction the model did not speak for.

**Measuring it required fixing the harness first, and that is the finding under
the finding.** `src/balance.ts` called `BOTS[id]` directly rather than going
through `proposeFor`, so it skipped **both** post-filters: the one tool that
plays the bots for thirty turns was the one place `honourTreaties` had never run,
and a standing gate measured against it would have reported a board it could not
have changed. The harness now takes the path `endTurn` takes. With the new rules
switched off that change is exactly neutral — the board is the historical
3/6/5/4/4 with the 58/42 mix — which is what makes it a control rather than a
confound.

Two halves, and only one of them moves the board:

| | what it does | how often it fires |
|---|---|---|
| `BOT_AGGRESSION_CEILING` | a bot will not attack a power it is on positive terms with, absent a war | **every run**, and it decides Drajk's life — see below |
| `GRIEVANCE_WEIGHT` | standing weights *which* world a bot reaches for | every turn a bot has a choice |

**The gate was documented as an invariant and it is not one.** This file said it
withholds nothing in any measurement available, on the strength of a galaxy
issuing four fleet movements in thirty turns. That was true when the bots had no
territorial appetite; it stopped being true when four of them acquired one, and
nobody went back and re-measured. It is a **timer**, and what it times is the
Confederacy.

Drajk borders three powers, is the weakest on the board, and its own doctrine
bleeds every neighbour's opinion of it through `PIRACY_REPUTATION_COST` on every
prize it takes. So the gate holds those neighbours off only until raiding has
dragged them below zero, and where the number **starts** decides which turn that
is. Traced, on the Combine's opening view of the Confederacy:

| start | crosses zero | Ojjul takes a Drajk world |
|---|---|---|
| +20 | ~turn 8 | turn 13 |
| +35 | ~turn 14 | turn 16 |

That is the gate firing for fifteen turns and then opening, and it is the single
most load-bearing thing any starting disposition does. It also means **the
opening table cannot be tuned on the board**: sweeping that one entry over
20/22/25/28/30/35/40 gives 6/8/5/5/1, 6/6/6/6/1, 6/7/6/6/0, 6/7/6/6/0,
5/9/5/6/0, 5/8/6/6/0, 6/8/5/5/1 — no monotone structure whatever. Same shape as
`MONOPOLY_BONUS` and `COMMANDER_COST`: the discrete question of whether one
marginal conquest happens swamps the arithmetic.

It reads `warsFor` **first**, because that is bilateral and a war is a property
of the relationship — a power that has been attacked may answer whatever its own
opinion was a moment ago. Outside a war the test is *my* view of *them*, which is
what keeps this from closing the feedback loop: every disposition cost in the
game moves the **injured** party's view of the aggressor and nothing moves the
aggressor's view of its victim, so attacking cannot talk me into attacking again
while it can and should talk my victim into answering. Gating on the worse of the
two directions would make the first war self-reinforcing and permanent, since
disposition has no decay. Unaligned ground and interdiction are both ungated —
a world with no flag over it has nobody to have offended, and raiding is
deliberately open to anyone with `PIRACY_REPUTATION_COST` already pricing it.

**`GRIEVANCE_WEIGHT` is the half that fires.** `targetPriority` adds up to 4 on a
`strategicValue` that runs 0–10, so a grievance reorders two comparable prizes
and cannot make a worthless world a war aim. The bound is the design rather than
timidity: *always* attacking whoever you hate most makes the board deterministic
and flattens `opportunist` (hits the weak) into `crusading` (hits regardless),
two distinctions the harness exists to keep visible. Swept — 0–2 leaves the
historical board, **3–6 is a flat region** at 4/6/5/4/4 with six movements
instead of four, and at 10 grievance swamps prize and the galaxy goes to
5/5/5/4/3. 4 is taken from the middle.

The two turn out to pair: at any gate setting the board keeps moving, because a
Vigil refused its neighbour goes after a power it is actually at war with
instead. The first sweep, run before the weighting existed, froze the board at
turn 10 — which is the failure mode the item predicted, and it is now
unreachable.

**And the board freezing is an assertion now, not an observation.**
`tests/balance.test.ts` asserted that nobody is eliminated and nobody holds half
the map, and **both of those get easier when bots attack less** — so the whole
suite would have gone green on a galaxy where nothing ever happens. *"Territory
changes through turn 24"* was a sentence in this file; it is a test.

### The grievances are seated where they can be acted on

Both readers key on a world's **holder** — `targetPriority` weights a prize by
what you think of whoever has it, `honourStanding` withholds an attack on a
power you are on terms with — so a grievance against somebody whose worlds you
cannot reach is a number nothing will ever consult. The seed shipped its two
deepest antagonisms in exactly that position:

- the **Vigil and the Free Worlds** at −60/−75, past
  `WAR_DISPOSITION_THRESHOLD` and therefore formally at war, with **no lane
  anywhere on the map** between a world either of them holds;
- **Meridian and the Confederacy** at −55/−40, the same.

Meanwhile the richest contested border on the board — **Oridin against Vantic**,
the two best worlds either power holds, one jump apart — was the Combine and the
Vigil at −40/−45, one notch short of war, and they never fought. The map and the
politics were describing two different galaxies, and the half that gets played
is the map.

| pair | border | was | is |
|---|---|---|---|
| vigil ↔ freeworlds | **none** | −60/−75, at war | −40/−50 |
| meridian ↔ drajk | **none** | −55/−40 | −30/−25 |
| meridian ↔ vigil | Torrek Anchorage | −35/−20 | −55/−45 |
| ojjul ↔ vigil | Oridin~Vantic | −40/−45 | **−55/−50** |
| freeworlds ↔ drajk | Tulgarn | −30/−10 | −45/−20 |
| ojjul ↔ drajk | Hollow Star, Oridin | +20/+30 | +35/+40 |
| vigil ↔ drajk | Threx | −70/−50 | **unchanged** |

The wars that could not be fought became contempt, and the one that can is left
exactly where it was: `vigil ↔ drajk` is now the **only** war on the opening
board, and the two share Threx. Nothing is cooled below mutual dislike — the
Vigil and the Free Worlds still hold the deepest feeling on the map, they simply
no longer have a formal war they can do nothing about.

Two entries are chosen for reasons beyond the geography. `ojjul ↔ vigil` is
pushed to −55/−50 rather than to war, because a pair that borders at the best
ground on the board and likes each other is a border nothing ever happens at,
while a pair already at war there has spent its escalation before turn 1. And
`ojjul ↔ drajk` is raised to +35/+40 because that number is Drajk's fuse, for
the reason above.

**The table is chosen on the map and pinned as rules, not numbers.**
`tests/initiative.test.ts` asserts that no seeded war is between powers who
share no border, that the single deepest grievance on the board is on a pair
that can reach each other, that the Oridin–Vantic border is negative but short
of war, and that the Combine and the Confederacy open on terms. All four hold
whatever the numbers are later tuned to, and the first two fail against the
table that shipped before this.

Measured: `pnpm balance 30` reads **6/7/6/6/0** where it read 6/8/5/5/1 — the
Vigil one world down, the Combine and the Drift one up each, and the
Confederacy landless. That last is the board reading and not a spiral: it ends
with a fleet, 26 a turn from raiding and a **net of +11** against the 8 it had,
which is `tests/balance.test.ts`'s own stated position that *"a landless fleet
is a real position in this game"* — the Confederacy played to its doctrine
rather than a power that has been eliminated. Income mix is 58/42, unchanged.
`pnpm fleetlab` does not read disposition at all.

### And a doctrine reads its own might

The bots read **no stat at all**. Every attack was sized on raw weight —
`orbitalNeed` at `ORBITAL_MARGIN` times the defenders' battleship-equivalents,
lift at `DUG_IN_MARGIN` times the garrison — while `resolveBattle` weighs each
side as `weight × (1 + might modifier / 20)` in the exchange and on the ground.
So a power at might 18 asked for exactly what one at 9 asked for, and the rally
could lift a power's might for most of a campaign without once changing when it
struck: *"a rallying bot never leans into its rally"*.

`mightFactor` reads the battle's own arithmetic off `effectiveStats`, so
terrain, fixtures, the rally and dissent all reach the decision the way they
reach the dice. Both sides, because the odds have two: the defenders at the
best modifier among them, as `bestMod` takes it, and a rival read as the fog
shows it (`covert: false`) — an unexposed operative's debuff is not a bot's to
see. `ORBITAL_MARGIN` is unchanged: it was always caution about the roll, and
the roll swings power, not weight.

**On its own it moved the board onto one battle.** The ablation is the
finding: a landing sized by might changed nothing, three of the five powers
reading might changed nothing, and the Vigil reading it alone reproduced the
whole shift. At Threx — the one seeded war's one border — Drajk opens with 4.1
battleship-equivalents, so the Vigil's need was 9.02 and rounded to **10**,
while Vantic, one jump away, holds **9.3**. Reading might took the need to 9,
and the Vigil sailed on turn 1 and took Threx on turn 2 where it had waited to
turn 17. The Confederacy had been surviving on 0.7 of a battleship of rounding,
and losing a world fifteen turns early cascaded: with events off, the Vigil
reached eight worlds and Drajk none.

**Two fixes answer it, and only one is a balance lever.**

- **A moved hull was being scrapped.** Prototyping a defence found that the
  overbuy trim read a battleship moved from Vergesse to Threx as a new hull at
  Threx, and cut it when the same batch ordered more than the treasury held —
  every bot masses and buys in one batch. `unbuild` now cuts a class no further
  than the faction gained of it (see "The surplus comes off the gain"). On its
  own that made Drajk's lot worse, since the Vigil stopped losing its massed
  hulls too.
- **An opportunist does not leave an easy target.** `guardFronts` keeps each
  world facing a power Drajk is at war with too strong for any single adjacent
  enemy base to take, by the attacker's own arithmetic plus `FRONT_MARGIN`, and
  masses toward it when short. It is a deterrent, not a fortress: the enemy can
  still concentrate from several bases and come. Swept, the margin has a cliff
  below 1 — hulls move whole, so the guard lands a battleship short and Threx
  falls on turn 2 — and is flat from 1 to 3, where Threx holds to turn 13–14
  and every board is identical. 2 is its middle. **Drajk's alone**, measured
  that way: guarding every power's fronts sent the Vigil to nine worlds by turn
  100 and wiped the Confederacy out. Retaking lost home worlds was tried too
  and changed nothing — Drajk is never strong enough to try.

| | 30 turns | 100 turns |
|---|---|---|
| events, before | 6/6/4/6/3 | 6/6/4/6/3 |
| events, **now** | **6/6/5/6/2** | **6/6/6/5/2** |
| no events, before | 6/6/5/6/2 | 6/6/5/6/2 |
| no events, now | 6/6/6/6/1 | 6/6/6/6/1 |

Nobody is eliminated in any of the four and nobody nears half the map; Threx
falls on turn 14. (With the Confederacy's luck on top — see "Luck" under the Rim
— the 100-turn board with events is 6/6/5/5/3 and Threx holds to turn 18.) Drajk still raids for 696 over thirty turns against 745
unguarded, so its doctrine pays. `tests/balance.test.ts`, which plays the
30-turn run with events, passes. The rally is what reading might was for, and it
now turns a war — see *"An occupied homeland rallies"*.

**A rival is read as the fog shows it to the reader.** `effectiveStats` takes
`seenBy`: an unexposed operative's debuff counts only for the power that runs
it — what the player's Factions panel already showed — so a bot sizing an attack
on a world its own operative is weakening counts the weakness, and nobody else's
operative leaks. The persona's stat line uses the same cut. A caught operative
stops working at all, so it was never part of the question.

The SIGINT purchase reads effective guile too, as `maxAgentsFor` does; that
moved nothing. `pnpm fleetlab` plays no bots and is unchanged. Bot ops are
journaled, so no save replays differently.

### What two powers agree without a channel

`brokeredAccords` in `initiative.ts`. **Every treaty in the game came out of a
transcript, and every transcript has the player in it** — so two NPCs could
fight and never make peace, and goods could reach a power only if the player
handed them over. Right for the player, whose consent lives in a channel; it
left the half of the galaxy the bots run unable to agree anything at all, and
three of the journal-version-12 mechanics invisible to the harness.

Two agreements between NPC powers, decided by rule and applied in `endTurn`
after the bots as **engine batches with no actor** — the rule read both parties,
so neither one's guard speaks for the pair:

- **An exchange of goods** between two powers on good terms
  (`EXCHANGE_STANDING`, 20, both ways), each handing the other its stock, each
  with its best partner only. **An exchange and never a gift**, because the
  Combine's sheet refuses to give anything away for nothing — goods worth
  nothing to their makers changing hands both ways is consideration on both
  sides. On the opening board only the Combine and the Confederacy clear it.
- **A peace** in a war gone quiet: no battle for `ENVOYS_QUIET_TURNS`, neither
  with a fleet under way at the other. A ceasefire for `BOT_PEACE_TURNS` (8),
  which leaves a truce. **A bot does not make a peace its own compulsions bar**
  — `Compulsion.barsPeaceWith`, authored on the Vigil's *"no accommodation with
  pirates, smugglers or the Nars"* as `['drajk', 'ojjul']`, because only the
  seed can turn that prose into ids. The first version made the peace anyway
  and charged `COMPULSION_BREACH_DISSENT`, and measured it: wars go quiet within
  five turns, so the Vigil made that peace four times in thirty turns and
  finished at 62 dissent against 34. A doctrine bot paying to defy its own sheet
  for nothing it can name is not following its doctrine. A player or a
  model-driven reaction still can, through the arbiter, at the price.

And two covert rules every bot carries, added in `proposeFor` beside the
post-filters so a bot added later inherits them:

- **`sabotage`** — at war with a power holding a working fixture, a bot with
  `BOT_SABOTEUR_RESERVE` (four missions) in hand and a free operative slot
  recruits and sends a saboteur in one batch, which an NPC may: the
  recruitment-alone rule is the player's action economy. One at a time, aimed at
  the best working fixture nearest home, moved on when it is wrecked, recalled
  when nothing is left. The bots ran no operatives at all before this.
- **`mend`** — a bot repairs its most damaged fixture, one programme at a time,
  with three repairs' worth in hand. Without it sabotage would be a permanent
  wreck rather than a priced cost.

**Measured by ablation**, each rule switched off in turn over 30 and 100 turns:

| | 30 turns | 100 turns |
|---|---|---|
| none (control) | 6/6/5/6/2 | 6/6/5/5/3 |
| all three | **6/6/6/5/2** | **5/6/5/5/4** |
| without sabotage | 6/6/5/6/2 | 6/6/6/5/2 |

Sabotage is what moves the board — over 100 turns 62 saboteurs are sent, 53
points of damage done, 25 operatives caught, and the Combine alone sends 21 at
the Vigil, which spends 1,960 credits mending its academy. Exchanges run for the
first five turns, until Drajk's raiding sours the Combine on it. Peace never
fires in 30 turns, because every war there is the Vigil's against a power it
will not make peace with; from turn 38 it fires fourteen times, between Drajk
and the Combine, Meridian and the Combine, and Meridian and the Vigil. Nobody is
eliminated and every property `tests/balance.test.ts` asserts holds. The
no-events control is unchanged at 6/6/6/6/1.

### Exhaustion: a power weighs every war it is in

`exhaustion` in `leverage.ts`. The bots made peace only on a war gone quiet,
never on a losing one. A per-war ledger of losses was the first idea and the
wrong one: a power fighting three enemies may have to settle with one in order
to hold against the others, and no single war's account can show that. So the
check reads the whole position from the board, and nothing new is recorded:

- **Outmatched**: its enemies' fighting weight together, on the board and under
  way, is at least `EXHAUSTION_RATIO` (2) times its own. Two to one is the odds
  at which a fleet breaks off.
- **Broke**: it runs at a loss with less than `EXHAUSTION_RUNWAY_TURNS` (5) of
  that loss in savings.

An exhausted NPC **sues the strongest enemy it can settle with**, meaning one
whose compulsions and its own allow the peace and neither has a fleet under way
at the other. It pays `EXHAUSTION_INDEMNITY_SHARE` (a quarter) of its treasury
through `terms.payment` and keeps its other wars. If both sides are spent, the
weaker pays. A quiet war still ends even, with nothing paid. The persona reads
the same check: an exhausted power's `concessionBudget` rises by half against
an enemy it is at war with.

**The ratio was swept, and 1.5 is past a cliff.** That is the ratio a bot yields
an ultimatum at, and with it the Vigil reads as outmatched on turn 3, because it
is at war with most of the board. It settles with Meridian, turns on the
Confederacy, and reaches eight worlds to the Confederacy's two by turn 100.
From 2 up, all four harness boards (30 and 100 turns, with and without events)
are the 5/5/6/5/4 they were before. In those runs exhaustion fires twice, both
times the Vigil suing Meridian, on turns 4 and 13, with an indemnity.

> Building it found that `recruit_agent` built its record as a literal, with
> `name` second where a record that has round-tripped a save puts it eighth. The
> parity test, which compares a live world with its rebuild byte for byte, had
> never seen a recruited operative; with bots recruiting it failed on the same
> operative in a different key order. The record goes through `AgentSchema` now,
> the rule fixtures already follow.

## The Rim moves on its own: random events

Item 124. Ten events, like a TTRPG's, that land in the advance-turn tick and
touch one power or several: six hazards and four boons. What an event does to
the world is decided and applied by the reducer; a Haiku call only rewrites the
sentence that tells the player about it; and the UI draws each one as a card, the
way a veto is drawn, so it cannot scroll past unread.

`src/domain/events.ts` holds the shapes and constants and is a leaf, because
`state.ts` builds its schema from it and `trade.ts` reads a storm through it.
`src/domain/pulse.ts` decides whether something happens and what, and returns a
plan. `applyRimEvent` in the reducer carries the plan out, since carrying it out
is changing the world and that has one home.

### Every event is a mechanic that already exists

| event | eligible when | what it does | weighted toward |
|---|---|---|---|
| **ion storm** | a world carries trade | closes its lanes for 1–3 turns, as a blockade nobody declared | lane volume through the world |
| **derelict** | a power has ships over unaligned ground | an asset where it was found: salvage, speculative blueprints, or another power's stranded crew | tons present |
| **unrest** | a power holds a world that is not content with it (before journal 17: one that was never its own) | half the garrison lost; at none, and no fleet overhead, the world slips to unaligned | what the world pays its occupier |
| **border incident** | two powers have ships within a jump | `BORDER_INCIDENT_COST` (8) standing lost each way | pairs already cool |
| **shortage** | a kind of goods is held and wanted | `SHORTAGE_FACTOR` (1.5) on what every buyer would pay, for 3 turns | how many powers want it |
| **mutiny** | dissent at `MUTINY_DISSENT` (25) | 5% of the fleet walks, through the insolvency attrition path | dissent |
| **rich seam** | a power holds a paying world | 3 turns of that world's own income, once | the poorest net |
| **volunteers** | a garrison below its ceiling | up to 4 raised, `raise_garrison` without the order | a rival in orbit or a jump out |
| **free captains** | a power holds a world | a battleship and two escorts at its best world, unbilled | the smallest fleet |
| **envoys of peace** | two powers at war with no battle for 5 turns | `ENVOYS_GOODWILL` (10) regained each way | the longest-quiet wars |

Hazards lean on the powerful and boons on whoever is behind — the Rally principle
(item 123), so luck is a brake on the leader rather than a second engine.

**A storm is a blocker, not a rule.** `severedBy` adds `STORM_BLOCKER` beside the
blockaders on a stormbound world, and everything else follows from code that
already exists: `runsBlockade` lets a smuggler through any blockade, so the
smuggler runs the storm; a `trade_accord` names no weather, so it exempts nobody;
and the disposition interdiction costs are charged off orders, which a storm has
none of, so nobody resents weather. The map and the Trade panel draw a storm
where they draw a blockade.

**A shortage is read, never written.** `assetWorthTo` and `assetWorthRangeTo`
take a factor, and `shortageFactor` supplies it where worth is read — the prompts'
asset blocks and the Assets tab. Writing the multiplier into `valuePerUnit` would
mean dividing it back out when the shortage ends, and missing every row split,
traded or minted in between. Only the catalogue's stuff group can run short;
people, paper and fixtures cannot.

**Unrest is the third way a world changes hands**, after an arrival and a
cession (a world joining a power is the fourth — see *"Worlds with a view of
their own"*), and like them it is the reducer's alone. A world slips only with no
garrison left **and** no ship of its holder overhead, and the rising becomes its
militia — *unaligned is not undefended*.

**A rich seam is the one event that mints money**, which is why it is a multiple
of what the world already pays rather than a figure.

**Envoys need a record the game did not keep.** `WorldState.lastClash` is the
last turn each pair fought, written from the tick's battle reports: every
attacker against every defender and the world's holder. A battle report is not
stored, and recovering the fact from the log's prose would be parsing a sentence.

### Half the turns, and never two in one

The weights sum to **0.5** (`RIM_EVENT_RATE`), and that total is the chance a
turn carries an event at all: `rollD20(turn, 'rim:fires')` at 11 or better. A
second, 400-value draw picks which kind among those eligible, by weight,
renormalised over that set; a third picks the target within the kind. Independent
chances per event would allow two events in one turn and let the rate drift as
eligibility moved. A kind rests `RIM_KIND_COOLDOWN` (4) turns after it fires, and
a power singled out rests `RIM_POWER_COOLDOWN` (3).

Every event is recorded on `WorldState.rimEvents` with its plain line and a
`visibleTo`, and logged under the `rim` kind with the same scope. A power's own
affairs — its mutiny, its windfall, its find — reach it and whoever holds or has
ships at the world; a storm, a border incident and a shortage are public. The
served view, `worldAsSeenBy` and the briefing all cut by that rule.

Pinned to `JOURNAL_VERSION` **10** (`LegacyRules.randomEvents`), so an older
journal's ticks pass without events and without `lastClash`. All 12 saved
campaigns replay identically. `pnpm fleetlab` ticks with events off: its arena
strips the galaxy out, and volunteers landing mid-trial would be noise.

### Luck: what the Rim tends to bring one power

`Faction.luck` is a power's own weights for the ten events, used in place of
`RIM_EVENT_WEIGHT` whenever an event would single it out. **It must total the
galaxy's 0.5** (`RimLuckSchema`), so luck changes *what* happens to a power and
not how often the Rim moves — the d20 reads `RIM_EVENT_RATE` and nothing else.
`luckFavouring(kind, weight)` writes one: that kind at `weight`, the rest of the
total shared evenly.

The Confederacy is the only lucky power: free captains at **0.23**, the other
nine at 0.03 each. Captains with no flag drift toward the power that asks the
fewest questions.

**The pulse leans rather than branches.** Each candidate counts at its
subject's weight for the kind over the galaxy's — averaged over the powers an
event names, 1 for one that names nobody — and that lean scales both the kind's
weight and the target draw within it. So a lucky power's favoured event is
likelier to be the turn's event *and* likelier to land on it. With no luck on
the board every lean is exactly 1 and the draw is bit-for-bit the one before
luck existed; a test holds the pulse to the old algorithm written out.

Measured over the harness, with and without:

| | Drajk's events | free captains among them | free captains to anyone |
|---|---|---|---|
| 100 turns, before | 12 | 3 | 3 |
| 100 turns, lucky | 15 | **8** | 10 |
| 300 turns, before | 33 | 8 (24%) | 14 |
| 300 turns, lucky | 39 | **23 (59%)** | 31 |

Above the 46% the weights alone would give (0.23 of 0.5), because free captains
lean toward the smallest fleet — Drajk's — while unrest, volunteers and the
derelict rarely have Drajk to choose at all. It finds Drajk a little more often
in total for the same reason. It also takes Drajk's hazards down: no mutiny in
300 turns against two, border incidents 8 → 5. The board at 30 turns is
unchanged at 6/6/5/6/2; at 100 it is 6/6/5/5/3, the Confederacy a world up,
and Threx holds to turn 18. Seeded at `JOURNAL_VERSION` 11 (`createSeedState`'s
`luck`), so an older journal rebuilds a Confederacy with none.

### A sandbox, for looking at one event

Waiting for a particular event in a real campaign is waiting on a d20, a
cooldown and a board that happens to make it eligible. A **sandbox** campaign
fires one chosen kind every turn instead — no d20, no cooldowns, aimed at the
player whenever a candidate is — on an opening board `primeRimSandbox` sets up so
the event can happen to them: escorts over unclaimed ground for a derelict, two
occupied worlds for unrest, dissent at 60 for a mutiny, and so on.

**It is isolated by construction.** The kind lives on the journal's seed entry,
beside `maxTurns`, so it replays; a campaign without it takes exactly the path
it always did, and all 15 saves replay byte-identically with the sandbox code
present. The server saves a sandbox as `sandbox_<kind>` whatever name the
request asked for, so it can never overwrite a campaign being played. Chosen on
the faction picker, and labelled in the top bar. Some kinds run dry after a few
turns — garrisons back at their ceiling, a war thawed into peace — which is the
mechanic working.

### Measured, and the split does not decide the board

`pnpm balance [turns] --no-events` is the control. Swept over the hazard/boon
split with the total fixed at 0.5:

| hazards / boons | 30 turns | 100 turns |
|---|---|---|
| control (no events) | 6/6/5/6/2 | 6/6/5/6/2 |
| 0.50 / 0.00 | 6/6/5/6/2 | 6/6/5/6/2 |
| 0.40 / 0.10 | 6/6/4/6/3 | 6/6/5/6/2 |
| 0.35 / 0.15 | 6/6/4/6/3 | 6/6/4/6/3 |
| **0.30 / 0.20** (0.05 each) | **6/6/4/6/3** | **6/6/4/6/3** |
| 0.25 / 0.25 | 6/6/5/6/2 | 6/6/5/6/2 |
| 0.20 / 0.30 | 6/6/5/6/2 | 6/6/6/6/1 |

At every split the board is within one world of the control, and that world is
always the marginal one between the Combine and the Confederacy — the discrete
question that swamps the arithmetic, as it did for `MONOPOLY_BONUS`. Events
colour a campaign without deciding it, which was the bar, so the weights stay at
0.05 each. Every property `tests/balance.test.ts` asserts holds throughout.

That sweep was run before the bots read might and before Drajk was lucky. Now
the default board is **6/6/6/5/2** at 30 turns (5/6/5/5/4 at 100), against a
control of 6/6/6/6/1 both ways — see *"a doctrine reads its own might"*, "Luck"
below, and *"What two powers agree without a channel"*, whose sabotage moved it
from 6/6/5/6/2 and 6/6/5/5/3.

**The harness is blind to two of the ten.** Over 100 turns it fires border
incidents 13 times, rich seams 9, shortages, envoys and storms 8 each, unrest 6,
free captains 4, mutiny 3 — and **no derelict and no volunteers**, because the
bots rarely park on unaligned ground and a garrison is back at its ceiling by the
time the pulse runs. Both fire in played campaigns, where fleets sit over neutral
worlds and garrisons are fought down.

### The flavour line: after the fact, and never waited for

`dressRimEvent` rewrites the plain line in the setting's voice
(`prompts/event-flavour.md`, the `event_flavour` call kind on the flavour tier).
**Never state**: it is not journaled and replay never calls it — the epilogue's
position. **Never waited for**: the event is decided in the tick, which runs
after the reactions, so the call cannot run alongside them; `GameSession`
returns the turn with the plain line and fires the call without awaiting it, and
the dressed line reaches the briefing and the feed card on the next state push.
Measured: 2.1s and $0.0016 a call, on the turns that have an event.

**No number the plain line lacks.** `flavourKeepsTheFacts` refuses a line with a
number — in digits, spelled out or as an ordinal, "sixty-three" read as 63
and "the ninth" as 9 — that the plain line does not contain, and the plain
line stands. A number is the likeliest
invented fact and the likeliest believed; anything subtler is the prompt's job,
and the plain line is always printed beneath the flavour, so a line that slips
through is colour beside the fact rather than instead of it.

**So a plain line states its totals.** Free captains listed *"1 battleship, 2
escorts"* and Haiku reliably wrote *"three hulls"*, which the guard refused
every time — the one event that almost never got its flavour line, for a number
that was true. It says *"3 hulls (1 battleship, 2 escorts)"* now. Teaching the
guard to add up the plain line instead would let a flavour line total any two
figures in it, which is a looser rule than the fact needed.

### Surfaced like a veto

`RimEventCard` puts the event in the feed after End Turn, amber for a hazard and
green for a boon, with the flavour line over the plain one; the briefing lists it
under **The Rim**, above the battles, with any storm or shortage still in force.
The briefing's copy is derived from `state.rimEvents`, so it survives a resume.
A card keeps its flavour line when the next turn's briefing replaces the one it
arrived on, because the line is written onto the feed message itself.

**Art only where the user approved it.** Each kind gets a pixel scene drawn in
`src/ui/art/rim.ts` — rendered at feed size and larger and approved by eye
before it is committed, one at a time (`docs/todo.md` 124). `RIM_ART_KINDS`
lists the approved ones; `RimEventArt` renders nothing for any other kind, the
fallback `OutcomeArt` keeps. All ten are approved: **ion storm** — a storm cloud with
a bolt coming down onto a dashed lane that stops beneath it; **derelict** — a
hulk broken in two, lit where a scout's searchlight lands on it, because a spot
of lit metal is what makes a cone read as light rather than a smear.
**Unrest** — four figures with torches and fists, silhouetted against a horizon
the fires have lit, before a contemporary garrison post flying the occupier's
banner. It took four drafts: a ten-person crowd merged into a skyline, a castle
put it in the wrong century, and a figure touching the post's wall flattened the
distance between them. Redrawn in the 2026-12-19 audit with firelight along
each figure's top edge, because at feed size four black figures against a dark
sky merged into slabs.
**Border incident** — an escort each side of a buoyed border line, cool against
warm, trading fire across it. The ships are the order of battle's own escort:
`ESCORT_GLYPH` in `src/ui/glyphs.ts` is the one definition, rendered as SVG paths
by `EscortIcon` and rasterised at 16 pixels for the scene, the smallest size at
which its swept wings stay wings. A bolt has a bright head and a fading tail so
it says which way it flies.
**Shortage** — a rack with one crate left and pale marks where the rest stood,
beside a price board whose line climbs into its top corner. The line stays inside
the frame: drawn past it, it read as a mistake rather than as off the scale. The
card's line says "50% more", never "half as much again", which is correct and
reads as a cut.
**Mutiny** — a formation of escorts heading right, and two of its own in the same
colours turned left, drives burning red, trails leading back to the line they
left. The same hull is the point: that is what makes it a mutiny and not an
enemy. Drawn from the escort glyph at 14 pixels, the smallest that keeps its
pointed nose; at 12 it was a bar.
**Rich seam** — the ground cut away under a lattice derrick with a lit hut, its
shaft striking a pocket of gold nuggets, and a mine cart on the surface heaped
with ore. A cutaway because the event is underground. A vein running the width
of the frame (the 2026-12-19 redraw replaced it) read as a line of fire, not as
ore; the cart says wealth before anything else is read.
**Volunteers** — the counterpart to unrest in the same language: the same
contemporary post at dawn, door open and lit, the holder's own banner, and a
queue of six people of different heights and skin tones on one ground line, the
first already in kit in the doorway. Legs are drawn together throughout; a wide
stance read as a different, squatter figure.
**Free captains** — the squadron the event delivers, a battleship and two
escorts, each in another navy's livery, burning in toward the System panel's own
earthlike world. The battleship is `BATTLESHIP_GLYPH`, the row icon's outline
before the battle-screen sprites, at 26 pixels, a capital beside 14-pixel escorts. A
third escort was tried in its place and rejected: the art should match the
event, not the other way round. Every hull is shaded lit above and dark below,
and each livery carries an accent — a crimson band, a yellow nose, rust wings —
because three flat greys read as one navy (2026-12-19 redraw).
**Envoys of peace** — the border incident's counterpart, as volunteers is
unrest's: the same buoyed line and the same two sides' escorts, closer, nothing
fired, a white flag over each, and the buoys gone from red to green.

## A batch is a transaction

`applyOps` prices each op on its own. That is right when ops are independent —
moving ships here and there — and wrong for the common case where they are one
action's parts, and one playtest found the same gap three times:

- a **suborn** is a take and a give, and `subornLimit` sat inside the
  `adjust_ships` case, so one declaration split by hull class was trimmed
  correctly three times and still took five crews against a ceiling of two;
- a **purchase** is a cession and a price, and only the price was capped —
  `terms.territory` moved worlds in full while `MAX_NARRATIVE_CREDITS` trimmed
  the payment to 240, so **seven worlds changed hands for 1,200 credits against
  13,950 agreed**, at zero action points;
- a **commission** is an order that debits and a narrative charge beside it, and
  the cap trimmed the duplicate and then applied it anyway — 1,440 paid for
  1,200 credits of hulls.

The fix is one rule, not three patches: **a cap belongs to the declaration.**
`billConstruction` and `capSelfInflictedLosses` already treat the batch as the
unit; this is the same move for money and for crews. A batch-scoped ledger
carries what has been spent against each cap, so a ceiling cannot be multiplied
by saying the same thing more times.

> The next three paragraphs describe journals before version 23, and the
> engine's own actorless batches: since then a model writes a move as a
> `fleet_movement` and a build as `build_ships`, and cannot reach
> `adjust_ships` at all — see "Ships change by intent". The machinery stays so
> an old campaign replays as it was played.

**And a squadron moved is the squadron that arrives.** `adjust_ships -N` spends
the loss order and `+N` mints the class named, which defaults to `battleship` —
so the obvious way to write a reposition scrapped escorts at the origin and
commissioned battleships at the destination. `billConstruction` charged the
difference correctly, and that is what made it invisible: the money was right and
the fleet was wrong, under a narrative saying the squadron had sailed.

A batch-scoped pool records which classes actually came off — diffed from the
stack, since `takeShipsAt` spends the loss order and stops at what is there — and
an addition that named **no** class draws from it in loss order before minting
anything. Only the surplus past that is a genuine build. Whether a class was
named is read off the **raw** op, because `hull` carries a `.default`, so the
parsed value cannot tell "the model asked for battleships" from "the model said
nothing", and only the second may be reinterpreted.

A suborned crew brings its hull the same way: the removal records under the
suborner too, so turning three escorts delivers three escorts rather than three
battleships bought at battleship rates.

**One squadron described twice is one squadron.** `adjust_fleet` commissions and
bases at the best holding; `adjust_ships` puts hulls at a named world — and a
model describing one squadron reaches for both, so six lifters arrived as
twelve, billed as twelve, under a narrative that said six. Neither op is wrong
in isolation, which is why nothing caught it. Within a batch they are one
commissioning: a placement **moves** what was just built, and only the surplus
past it is a genuine addition. Two `adjust_fleet` programmes are still two, and
two different hull classes are still two.

> The first fix skipped the relocation when the placement named the system the
> hulls were already based at, on the reasoning that moving something to where
> it is does nothing. That is the *common* case — `adjust_fleet` bases at the
> best holding, which is exactly the world a model then names — so it counted
> the squadron twice inside its own fix. Removing unconditionally makes both
> cases uniform.

**A duplicate can only be recognised after the mechanisms have run**, so
`refundDuplicateCharges` is a post-pass beside `billConstruction` rather than a
test inside the op. The cap's own comment always named both cases — *"either
duplicating one of those or inventing a sum outright"* — and answered only the
second. Trimming an invented sum is still right, and still happens; a trimmed
duplicate on top of a real bill is a second charge for one purchase. Only
charges are refunded, since a windfall beside a purchase is not the duplicate
case.

### And a declaration cannot make money either

The other half took a playtest to find. Crediting **somebody else** already
needed a payer; crediting **yourself** was exempt, on the stated grounds that
"the fiction paying you is a real thing and `MAX_NARRATIVE_CREDITS` is what
bounds it". The cap bounds one batch, and a power declares every turn — so what
it bounded was the *rate* of invention rather than the fact of it.

Measured: two NPC reactions "sold" one 60-crate lot back and forth across three
turns, crediting the seller each time and debiting no buyer, and the galaxy
ended about **600 credits richer on a lot worth at most 480** — twice the thing,
out of nowhere, by describing a sale nobody paid for. It is the asset rules'
own line broken from the other side: *"it becomes credits only when a power
actually pays"*.

A positive `adjust_credits` from a `model` batch is now deferred with the rest
and funded out of what that declaration actually paid out, whoever it names.
Conservation rather than prohibition: write both halves and the money moves.
What is closed is the shape with no counterparty at all — and every honest
route is untouched, because each has a payer. An accord has the buyer's consent
and its debit in one transcript; a toll, a raid and an `income_penalty`
operative all take money from a treasury that had it.

### Money is written as a payment or a cost

`docs/design-2026-10-17-intent-ops.md` §2, journal version 25. Every rule in
this section exists because `adjust_credits` was a signed number on any faction
and the reducer had to work out what it meant: whether a credit was a windfall
or the other half of a payment, whether a debit was a cost or a theft. A model
now writes `pay` — from one power to another — or `spend` — the actor's money to
nobody on the board — and **nothing a model writes credits the power writing
it**. Both run through one money path in the reducer (`credit`), so
conservation, the declaration's cap and the duplicate-charge ledger are applied
exactly as before; an accord's `pay` is the conserved, uncapped transfer
`moveConserved` already made. `adjust_credits` left `ModelOpSchema`. What is
left where a model chooses a figure of money is a commitment's
`incomePerTurn`, still held to its caps.

### An accord may move money; a declaration may not

`adjust_credits` is refused when it takes credits out of a faction that is not
the actor — correctly, for a declared action: that is looting a treasury by
narration, and the honest routes are an `income_penalty` operative, a toll or a
raid. Applied to an **accord** it blocked the one direction that matters. A
450-credit settlement agreed with an NPC could not be written down at all, and
both sides left the table believing the money had moved.

Extraction is the one pass that has read a transcript, so it is the one place
the other party's consent exists — the same argument that makes `form_treaty`
extraction-only. Its credit movements are now held back and settled together
through `moveConserved`, the helper `terms.payment` already used: a debit with a
matching credit moves money, a credit on its own mints it and is dropped, and a
payer who agreed to more than it holds pays what it holds with the receipts
trimmed pro-rata. Deferred rather than applied in place because whether an entry
is a transfer or an invention is a property of the **whole batch**, not of the
op.

### A one-time price needed a home, and that is why a world cost 240

The two halves of item 58 are each individually defensible: a cession needs the
other party's consent, and narrative money is capped because a mechanism should
own its price. Together they are a market where one side is priced and the other
is not — and the reason is that **a one-time payment had nowhere to live.**
`incomePerTurn` is recurring, `incomeShares` is a claim on a named system, and a
commitment's `incomePerTurn` is deliberately non-directional. So a negotiated
purchase could only be written as narrative credits, and narrative credits are
capped.

`terms.payment` is the fourth money mechanism, moved by `settleTreatyPayment`
from the same two places `cedeTerritory` is called — because the cession and its
price are two halves of one transaction and calling one without the other is the
defect.

**It carries no ceiling, and does not need one.** It is a *transfer*: conserved
to zero, and bounded by what the payer actually holds. A term that pays somebody
from nobody is dropped, exactly as a non-conserving `incomePerTurn` is; a payer
who agreed to more than it has pays what it has and the receipts are trimmed
pro-rata to match, the same shape as `billConstruction` delivering what was paid
for. Only a flow that creates value needs a cap — a transfer cannot invent a
credit, so what needs guarding is its conservation, not its size.

## Suborning crews

A playtest produced a Nar corvette defecting to Drajk on a natural 20 — a good
outcome, and exactly what `OUTCOME_GUIDANCE` names as a critical-success bonus.
The problem was that the guard was incidental. `adjust_ships` let a model
decrement **any** faction's ships at **any** system: the same op shape moved
thirty hulls across the galaxy with no roll and no presence, and the pure
vandalism version (`-12`, no counterpart) cost nothing at all.

`transfer_control` is reducer-only precisely so a model cannot talk itself into
owning a distant system. Fleets had no equivalent protection, which is the
thing systems are won with.

Two rules now, both in the reducer:

- **Presence.** `canSubornAt` — ships in the system, ships **one jump out**, or
  an unexposed agent. The adjacency clause is the load-bearing one: requiring
  ships *in* the system meant you had to win the orbital battle first, so
  suborning was something you did to a power you had already beaten — the same
  inversion that made commerce raiding useless to the weak.
- **Magnitude from a stat contest.** `subornLimit` is the suborner's `guile`
  modifier minus the target's `resolve` modifier, plus one. Not a constant:

| suborner → | meridian | vigil | ojjul | freeworlds | drajk |
|---|---|---|---|---|---|
| **meridian** | — | 0 | 2 | 0 | 1 |
| **vigil** | 2 | — | 1 | 0 | 0 |
| **ojjul** | 6 | 2 | — | 1 | 4 |
| **freeworlds** | 3 | 0 | 2 | — | 1 |
| **drajk** | 4 | 0 | 3 | 0 | — |

Nobody can suborn the Iron Vigil (resolve 17) or the Free Worlds (19); the
Nars at guile 18 are the best at it; Meridian's resolve 9 is a real
vulnerability. All derived, no tuning constants.

Over-asking is **trimmed with a note**, not rejected, on the same principle as
`billConstruction`. Hulls that change sides are charged at the same
`CREDITS_PER_TON` the yards charge — bought, not captured — so a defection
network is not a free shipyard pointed at a rival, and turning three escorts is
not the bill for turning three battleships. The **limit** stays in hulls: a crew
is a crew whatever it stands on, and denominating it in tons would have been a
silent 4x nerf dressed up as consistency. Cheapest hulls change sides first —
which of their ships defect is not the suborner's choice.

**Suborning is not combat.** No battle is fought, the garrison is untouched,
and the world does not change hands; the price is paid in standing instead —
`SUBORN_DISPOSITION_COST` (6) per hull with the victim and
`SUBORN_REPUTATION_COST` (2) with every onlooker. Priced identically to the
agent route, because two paths to one outcome that cost differently means only
the cheaper one is ever used. It was previously the only hostile act in the
game that cost nothing at all.

The `defection` agent mission (`crew_defection` effect) is the standing version:
it turns crews every turn under the same limit, costs the victim 6 disposition
per hull, and reports finding "no takers" against a resolute power.

From journal version 23 a declaration turns crews with `suborn_crews`
(`fromFactionId` names whose), under the same two rules and the same prices,
and `adjust_ships` is not the model's to write — see "Ships change by intent".

## Ships change by intent, and the reducer picks the mechanism

`build_ships`, `suborn_crews`, `scuttle_ships` and a `fleet_movement`, journal
version 23 (`LegacyRules.shipIntents`). Found by a playtest move that came back
rejected with *"drajk's crews will not be suborned by vigil — their resolve is
beyond its guile"*. The resolution call had written an invented casualty on the
defender as `adjust_ships`, the reducer read a take of another power's hulls as
suborning, the suborning refused, and an atomic batch took the move down with
it. `adjust_ships` was one op for five intents — build, move, suborn, scuttle
and a casualty nobody fought — and the reducer guessed which from signs and
owners. The same shape let a natural 1 on a move between a power's own worlds
scuttle an escort (playtest 2026-10-15, B16).

- **The model states an intent; the reducer does the arithmetic.**
  `adjust_ships` and `adjust_fleet` stay as the reducer's ship arithmetic, and
  are refused (`reducer_only`) from any model or extraction batch with an
  actor. Actorless batches — the engine, a test building a board — and older
  journals keep them. Losses are the battle's, or a saboteur's `hull_damage`;
  no op a model writes takes another power's hulls except `suborn_crews`.
- **A move is one intent, whatever its length.** A `fleet_movement` one jump
  between two worlds the mover holds, with nobody's ships over the target but
  its own and its guests' (`movesAtOnce`), lands in the batch. Anything else
  sails a turn a jump and is settled on arrival: an attack, a voyage, a sweep
  of a squatter. There was briefly a separate `redeploy_ships` for the first
  case, and it was folded in: two move ops made the model pick a mechanism, and
  a wrong pick — a redeploy refused because a rival hull had turned up at the
  target — sank the whole declaration. Control is the reducer's alone and
  deterministic, so it can decide at the moment the batch applies, and replay
  decides the same way.

**Why a short move lands at once at all**, which is narrower than it looks. The
tick pays income first, then resolves arrivals, then reads regard, and a
holder's ships landing on a world in the same tick as an attack fight in that
battle. So a one-jump move that sails differs from one that lands in two ways
only: one income settlement, and whether the rest of the turn sees the ships
there — the player's second action, which can sail on from the new world, and
every bot deciding after. The second is what matters: `guardFronts` deters by
the attacking bot reading the guard on the board, and a guard still under way
deters nobody. Measured with every move sailing: Drajk loses Threx by turn 10
and the board is 5/6/6/5/3 at 30 and 100 turns with events, 5/7/6/5/2 at 100
without. With one jump landing at once it is **5/5/6/5/4** at 30 and 100 with
events and at 30 without, and **5/6/6/5/3** at 100 without — the Vigil takes
one Confederacy world between turns 50 and 100.

**And a bot tells an attack from massing by where it goes.** `pursue` walks a
doctrine's targets and stops at the first one it can strike, and it treated any
`issue_order` as the strike — right while massing was `adjust_ships`, and wrong
once massing became a movement: every bot stopped at its first target and only
massed, and in a quiet twelve-turn campaign no power took a world off another.
`strikes` reads whether the movement goes onto ground the mover does not hold.

The arbiter prices moving a power's own ships, building and scuttling as
`trivial` (`prompts/appraisal.md`): nobody resists a shuffle inside your own
territory, and what a fleet meets on arrival is the battle's to decide.

### applyOps now knows who is asking

`applyOps(state, ops, source, actor?)`. Some guards depend on *who*, not merely
on whether a model asked. The actor is recorded in the journal so replay stays
exact; it is optional, so journals written before the guard existed still
replay — reproducing what happened rather than retroactively rejecting it.

### And by which path

`OP_PATHS` in `ops.ts`, `docs/design-2026-10-17-intent-ops.md` §7, journal
version 25. A declared action, an NPC's reaction and a bot's turn all arrived as
source `model` with an actor, and the reducer could not tell them apart — while
they are bounded very differently before they get there: the player by the
arbiter, the roll and two actions a turn; a bot by its post-filters; a reaction
by nothing but the reducer. So every batch now carries its **path** —
`declared`, `reaction`, `bot`, `accord`, `engine` or `cheat` — on the staged
batch and the journal entry, beside `source`, and `OP_PATHS` says which paths
may write each op. It is typed over every op name, so a new op does not compile
until it is given its paths, and its `accord` column is held equal to
`EXTRACTION_ALLOWED` by a test. An off-path op is rejected `wrong_path`. An old
journal entry has no path and is checked against nothing.

- **Player only:** `lay_groundwork` (its whole price is the action point),
  `create_asset` (bounded by the ruling and the roll), `set_doctrine` (an NPC's
  doctrine is authored).
- **The engine only:** `adjust_dissent`. The engine's charges — a refusal, a
  defiance, an objection to an accord, a counterparty's breach — are staged on
  the `engine` path in batches of their own; a defiance used to ride inside the
  declaration's batch and now stands apart, so it lands on the attempt whatever
  became of the order.
- **Regard, by direction:** a declaration moves how another power sees the
  actor (the payoff of an influence check), a reaction or a bot moves its own
  view. The other direction on each path was a model narrating the wrong side's
  feelings.
- **A reaction honours its own paper.** `honourTreaties`, the bots' filter, now
  runs on a reaction before it commits: an attack, blockade or raid on a power
  it holds a pact, truce, trade accord or contract with is held back — shown as
  held back — unless the order names that power in `breaks`. Measured before:
  a reaction from the Vigil attacked a pact partner and the reducer simply
  priced the betrayal. The price is unchanged; `breaks` only proves it was
  meant.

**`adjust_dissent` and `spawn_event` left `ModelOpSchema`** (§6). Dissent is the
engine's to charge, and 27 of the 37 in the saves were the engine's own;
`spawn_event` duplicated `log_narrative` and escaped `markNotesPrivate`. Both
stay in `OpSchema` for the engine, the bots' rationale line and old journals,
and `spawn_event` stays on the accord allowlist only so old accords replay.
Measured: 229 bot batches over 100 turns on the bot path, none refused; all
saves replay byte-identically; the harness boards do not move.

## War ethics have mechanical force

`warEthic` had **no mechanical reader anywhere** for the whole life of the
project — only the prompt serializer. That is why nobody noticed two factions
shared `defensive`, why `expansionist` sat unused, and why the Ojjul Nar
Combine carried a label that was precisely inverted. Exactly the `tradeEthic`
story before it: the axis was flavour, so its errors were invisible.

**`mercenary` is gone.** It meant *"fights for payment; war is a service sold"* —
the seller. The Combine's doctrine is *"let other powers spend their fleets for
you"*, its red line is *"will not fight its own war where a proxy could be
hired"*, and its might is **9**, the lowest in the game. It funds wars; it has
never had an army to sell. `profiteer` replaces it.

| ethic | faction | mechanic |
|---|---|---|
| `expansionist` | Meridian | `EXPANSIONIST_TERRITORY_BONUS` per world held, applied to **all** its territory income — expansion compounds. Conquest also consolidates: it pays `EXPANSIONIST_LIFT_SHARE` of a landing's troop losses, so more lift survives and the occupying garrison is larger |
| `defensive` | Arkane | its garrison fights at `DEFENSIVE_GARRISON_BONUS` of its size, and costs the attacker accordingly. Only the real garrison can be destroyed — the bonus buys resistance, not extra troops |
| `opportunist` | Drajk | `OPPORTUNIST_MIGHT_BONUS` against a target **weakened** (garrison below half its ceiling) or **distracted** (its holder at war with someone else). Nothing in a fair fight |
| `crusading` | Iron Vigil | **does not break off**, attacking or defending. Wins engagements it should have fled and loses fleets it should have saved |
| `profiteer` | Ojjul Nar | `PROFITEER_INCOME_PER_WAR` from every war it is *not* in; at war itself it forfeits all of that **and** pays `PROFITEER_WAR_PENALTY` per war |

Two are deliberately double-edged. A doctrine that is purely an advantage is
not a doctrine, it is a bonus.

**Whose doctrine applies in a coalition** is a real question, because `bestMod`
takes the best modifier on each side and a doctrine is not a stat that can be
borrowed. It is read off the **largest contingent**, so a one-ship junior
partner cannot decide that nobody is allowed to retreat.

### The profiteer's two doctrines are in tension, and that is the point

`warProfitFor` flips sign the moment the Combine is in a war, which makes
*"will not fight its own war"* a line the ledger agrees with rather than one the
model has to be trusted to remember. It also collides productively with its
trade doctrine: `TOLL_RESENTMENT` means tolling everyone gradually turns them
against it. Measured over 30 harness turns, the Combine's own disposition toward
the Iron Vigil ends at −75 — a war — which turns +40 a turn into −40. It gets
rich by taxing everyone, and being resented by everyone is what eventually costs
it the peace it profits from.

> `expansionist` was assigned to Meridian rather than Arkane on purpose. Both
> were `defensive`, and an income-based expansionism suits *"Commerce is
> sovereignty"*; Arkane is the defensive faction par excellence — *"take no
> master"*, *"will never accept occupation"* — and giving it an expansion-pays
> mechanic would have contradicted its whole sheet.

## Commanders: a named officer on one side of one battle

`src/domain/command.ts`. A battle between two rival powers resolves as
arithmetic, and a name on it is the cheapest thing that makes it a story. Each
power carries one; `commanderFor` picks the senior active officer by battles
fought, so a power's best-known name keeps turning up and losing one costs
something a player can feel.

**Archetypes with generated names, and the split is the whole design.** The same
division of labour as `ASSET_ARCHETYPES`: the table decides what a kind of thing
is like, and generation only ever touches identity. A commander's *effect* comes
from a closed list of three; their name, and nothing else, is procedural.
Generated *effects* is the failure this codebase closes everywhere — a leader
whose bonus is invented is a leader whose bonus can be invented favourably,
which is `onComplete` before `boundPayloadsToOutcome`. So a hundred campaigns
produce a hundred different Grand Admirals and not one new rule.

**The first draft claimed one archetype per phase of a battle, and that was a
tidy story the code does not support**: `attackMod` is read by the orbital
exchange *and* by the landing, since `assault` is troops scaled by it. A combat
test flipped and said so. The framing was corrected rather than the arithmetic
contorted to protect it — what actually distinguishes the three is the **shape**
of the help:

| archetype | shape | what it does |
|---|---|---|
| `lineofbattle` | small, unconditional | `COMMANDER_MIGHT` on the might modifier, which every fight reads |
| `gunnery` | large, conditional on a **class** | multiplies the opening salvo by `COMMANDER_STRIKE_BONUS`, so they are worth a great deal to a power that builds torpedo boats and nothing to one that brought none |
| `convoy` | large, conditional on **losing** | `COMMANDER_WITHDRAW_RELIEF` points off the retreat loss — worth nothing until the day you have to run |
| `assault` | large, conditional on **taking ground** | `COMMANDER_ASSAULT` multiplies the troops the lift arm lands, so it decides conquests and does nothing in a battle with no landing in it |

### There is a fourth school because the third could not fire

`gunnery` is conditional on a class that **one power in five builds**. The bots
buy torpedo boats for Drajk and nobody else — a screen is a defensive purchase,
and preying on fleets it could never beat in orbit is the whole of the
Confederacy's doctrine — so for the other four powers a third of every roster
had a battle effect that was structurally incapable of doing anything. The draw
was uniform over the schools and read `buildBias` nowhere.

The fix has two halves and needs both:

- **A school for the landing**, which every power reaches for. A fourth school
  is what lets the draw take `gunnery` away from powers that would never use it
  without leaving a hole where it was.
- **A weighted draw**. `RARE_SCHOOL_WEIGHT` is 1 against `COMMON_SCHOOL_WEIGHT`
  8, so the mismatched school is **4%, not 0%** — a Meridian leader who decides
  to build boats should be able to find an ordnance officer eventually, and a
  branch no power can ever reach is the same dead code the table exists to
  remove. Mirrored rather than special-cased: `assault` is the rare one for
  Drajk, whose sheet says *"never hold ground worth besieging"*. The weights
  total 25, which divides the draw's 400 values exactly, so unlike the name
  stocks this carries no residual bias at all.

**Attacker's only**, and that is the honest version rather than a gap. A
defender has no lift phase, and the one thing an officer could do for them on
the ground is make the garrison fight above its size — which is
`DEFENSIVE_GARRISON_BONUS`, Arkane's entire doctrine and not a commander's to
duplicate. The same constraint that shaped the original three.

**The seeded school is dealt, not drawn.** `SEED_SCHOOL` in the scenario
authors one per power, because `successorArchetype` means a power fights its
whole campaign in the school it opens with — so a seeded draw is one sample and
a bad one does not correct itself. Drawn off a single `'seed'` salt it dealt
**four `convoy` officers out of five**: a legal sample from a correct
distribution, and four powers indistinguishable on the one axis this mechanic
exists to differentiate. Each power now opens with the school whose passive is
not wasted on it — Meridian the line (`+resolve` patches the seed's stated
vulnerability of 9), the Vigil and Arkane the landing (`convoy` is *dead* for a
`crusading` power that never breaks off), the Combine the convoy (upkeep relief
is money, which is what that power is), and Drajk gunnery alone.

**And the journals played before it replay as they were played.** Four schools,
the weighted draw and the dealt seed all change who a power appoints — name
included, since a title is the school — so `LegacyRules.fourSchools`, pinned to
`JOURNAL_VERSION` 7, rebuilds an older campaign's seed and draws from the
original three schools with the original arithmetic. Ported from the unmerged
`no-star-wars` branch, which versioned nothing; without the pin every one of the
48 saves would have come back with different officers.

Each is a **ladder indexed by veterancy** rather than a single figure — see "A
death has to cost something" below for the values and for why.

That is a better set than one-per-phase: they are not substitutes, so which one
you want depends on the fleet you build and the war you are losing.

**None of the three duplicates a war ethic**, which was the real constraint.
`crusading` already refuses to break off and `opportunist` already takes a
conditional might bonus, so a commander who did either would flatten a doctrine
rather than add to one — the same argument that prices suborning against the
`defection` agent. The withdrawal is the clearest case: the retreat loss is a
band **nothing else in the game touches**. A screen changes *which* hulls are
spent getting clear, not how many; a stance changes whether you run at all.

**Read off the largest contingent**, exactly as doctrine is, so a one-ship
junior partner's officer does not run the coalition.

### They sail with a fleet, and command only the battle they are at

An officer has a location, and it decides everything: `Commander.atSystemId`
while they are standing somewhere, `PendingOrder.officers` while they are under
way. Two fields rather than one because they answer different questions, and
the split is **the same convention their ships already follow** — a fleet under
way is in `order.force` and not in `system.ships`, and `shipsInTransit` derives
from `pendingOrders`. A person in transit belongs to the voyage.

An attacker's officer is the one who **sailed**; a defender's is whoever is
standing on the world. Before this, a power's single commander fought every
engagement it had, simultaneously, wherever they were.

### An officer is a unit of the fleet

Item 122, and the end state for officers: **a unit of the fleet that weighs
nothing** — it sails, shows and falls with the hulls it stands beside, the way a
freighter does — with a passive and a battle effect, **named by a family name
nobody else in the campaign carries**.

**A unit in behaviour, stored as the named record.** A fleet is anonymous counts
and an officer is a person with a record, so `officer: 1` in a `ShipStack` would
be two records that must agree about who it is. The roster stays the one source
of truth for who and where; every behaviour of a unit is built on it:

- **Sailing.** `issue_order.officers` names them — a family name is enough, and a
  fleet carries several — guarded three ways: yours, active, and standing at the
  origin. One who fails is **left behind with a note** and the fleet still sails.
  When the **whole port** sails (`force` omitted) everyone standing there goes
  with it, exactly as every hull does; a partial force takes only whom it names.
  A movement with no hulls is already refused, so an officer never sails alone.
- **Showing.** The state document lists them beside the hulls on each world and
  gives every officer's location — only the senior one's was given, so naming any
  other to a fleet was a guess. The System panel draws them in the row of the
  hulls they stand beside, the map marks them with the star-in-circle, and a
  battle's order of battle lists them per side and under Losses.
- **Falling.** Last in the loss order, as the flagship: an officer falls exactly
  when **nothing they fought with is left** — every hull destroyed, or a
  withdrawal that got nothing clear. One standing on a world their power holds
  when it is over is **ashore** — a defender with the garrison that held, an
  attacker with the troops that took it — and does not fall with the ships.

**Zero tons, and no weight either.** Tons are integers and drive cost, upkeep,
the income contest and suborning, and an officer already has `COMMANDER_COST`
and `COMMANDER_UPKEEP`. The reason freighters carry 0.01 weight — a side of
nothing reads as "nothing to fight" — does not arise while an officer rides
with hulls. So an officer standing on a world contests no income, blocks no
landing and anchors no suborning, which is decision 3 falling out of the storage
choice rather than being guarded.

**A fleet can stand guard without landing.** `move` takes `land: false`
(`PendingOrder.holdLanding`): the fleet holds the orbit and its lift stays
aboard, so over a world nobody holds it takes station — a world's protection
want, not a conquest — and records no `invasion_launched`. It was missing, and
the Combine's line against a war of conquest correctly refused a "peacekeeping"
fleet that carried lifters: sent as it was, it would have stormed Var Hollow,
which then rose against it at −80. The refusal now says how to stand guard
instead, and the arbiter, resolution and counsellor prompts know the
difference. **Standing guard is peaceful, so another power's orbit needs its basing rights**
(journal version 32, `guardNeedsBasing`): sent without landing over a world a
power holds that you are not at war with, a fleet is refused, and the order
spends no action; at war it is an attack in orbit that lands nobody. The
player's own declared moves are no longer refused this way from journal
version 41: they sail and are asked on arrival (see *"A fleet is asked whether
it attacks"*). And a
fleet with no lift arriving over a militia nobody else orbits takes station
rather than being reported as a battle (`stationAlone`). **Landing is an action of its own**: the Fleets tab's
and Command tab's move buttons draft a move *without landing* for a fleet
carrying lift, and a fleet over a world its power does not hold gets a
**land** button — a move of it onto the world it stands over, the assault from
an orbit you hold.

**Every hull is in a fleet, as in Stellaris, and a lone officer's is a
courier** (`fleets.ts`). A fleet has a `kind` — `line`, `listener`,
`freighter` or `courier` — fixed when it is numbered, and each kind is numbered
on its own, so the 3rd Battle Squadron is the third warfleet whatever the
listeners are called. A listener or a freighter is a one-ship fleet of its own
(`SOLO_CLASSES`): built, seeded and landed that way, and in a warfleet only once
its power merges it in. An officer standing at a world who commands no fleet
there keeps a **courier** (`settleCouriers`): a hull class of its own — 1 ton,
0.01 weight, first in the loss order — in a one-ship fleet they command. It is
given up when they take a command and raised again when they stand down. It is
the officer's passage rather than the navy, so it is **never in the `ships`
index**: it contests no income, holds no orbit, is never built
(`NAVY_CLASSES`), billed or charged upkeep (`navyTons`). Sent alone
(`move_officer`, or moving the courier by name) it is an ordinary
`fleet_movement` of `{ courier: 1 }`, met and fought on arrival: over ground
their power holds the officer comes down with the garrison when it is shot
away, and anywhere else they fall with it. Measured: the harness board is
unchanged at 5/5/6/5/4, and over 40 bot turns no hull stands outside a fleet
and no listener or freighter rides in a warfleet.

**Everything that sails is a fleet** (journal version 35,
`LegacyRules.adhocForcesAreFleets`). A move written as a `force` rather than a
fleet is formed into one, at no cost: every fleet wholly inside the force is
merged into the senior of them, which lends its name, and the rest is split off
the fleets it draws on. It keeps its identity where it lands. A `force` beside
a named fleet, and smaller than it, is split off that fleet — it was ignored,
and a reaction that wrote four and four of the 1st Pack sailed six and six,
leaving Vergesse empty (bughunt 2026-10-29). The bots' massing alone still goes
as a detachment that rejoins the senior fleet, or their constant moves would
multiply fleets without end.

**Being present is what risks you; commanding is what helps.** Every officer on
the field falls if their contingent does, while only the senior officer of the
largest contingent applies their effects. Where they end up is tracked per
contingent through `onField`, so a coalition's officers fall back down their
**own** paths rather than all landing on one world. Two readings changed with
the unit model: an officer aboard a fleet that arrived **without attacking** — a
holder reinforcing, a guest under basing rights — defends with everyone ashore,
where they were counted as an attacker; and **every** officer of a defending
power standing on the world is on the field, not only the first one found.

**The die was the wrong instrument, measured.** The rule this replaced took an
officer on a roll of 1–4 after any defeat — a fifth of defeats, whatever the
fleet around them suffered — and over a hundred bot turns it took nobody at all.
It could also take one whose squadron came home intact while sparing one whose
contingent was annihilated on a side that "won". Now: 100 bot turns, 19
engagements against 16 and one officer captured against none; 30 turns, 13
against 11. `pnpm balance 30` and `pnpm fleetlab` are unchanged.

`JOURNAL_VERSION` is **8**, with three flags — `officerUnits` (the list and
whole-port boarding), `uniqueFamilies` (below) and the battle rule
`officersFallWithFleet` — and a journal's `issue_order.commanderId` is read as a
one-name `officers` list at every version. All 12 saves replay identically.

> Two bugs, both the same bug. `resolveBattle` returns from ten places and the
> **unopposed walk-in is above all of them**, so an officer who took an empty
> world was never registered at all — left in transit, at no system, on a voyage
> that had already ended. And `cancel_order` has its own ship-return path, whose
> comment already says *"splicing the order out without this quietly destroyed
> the fleet it was carrying"* — and it destroyed the officer the same way.
> Registration now happens before the first exit, and a campaign-long invariant
> check (no active officer is ever at no system and on no order) runs clean over
> thirty turns.

> **A third exit stranded one, and it is the commonest.** Moving a fleet
> between your own worlds takes the friendly-arrival path, which returns before
> any officer is put on the board — so an officer who sailed home was at no
> system and on no voyage, permanently. Measured in a playtest: a Brigadier was
> lost that way on turn 5 and every later invasion sailed under nobody, with no
> op able to place them again. They are placed there now **without** `finish`,
> which is the distinction: `finish` counts a battle and rolls for death, and
> nothing was fought.

**An officer is named the way a person names one.** `issue_order` matched ids
only, and the resolution call writes what a player says — `commanderId: "Marcia
Galba"` three turns running in one playtest — so every one of them was dropped
with *"no such officer"* while the narrative went on claiming the officer was
aboard. It resolves through `resolveCommander`, the same lookup the knife uses,
scoped to the power's own roster so a name that could only mean a rival's
officer resolves to nobody. The three guards that follow — yours, active, at the
origin — are unchanged, and a name that fails one still drops with its note.

**The bots name their officer too**, when they are standing at the port a sortie
leaves from. Without that, giving their a location would have made commanders a
**player-only mechanic** — the thing 102 was explicitly built to avoid — since
the bots drive four of the five powers. Measured exactly that way before it was
added: every officer on the board finished thirty turns at zero engagements,
where the same run had produced 3/2/1/0/0. It is deliberately not a reason to
*move* them: the bots pick a port for the fleet, not for the officer.

Their **passives** are theirs wherever they are, because they run the power's
establishment; only the battle effect needs their present.

**Doctrine still picks who it is** when nobody is named, and a player naming one
is the whole of officer assignment.

### A roster of five, and what it costs to keep one

`recruit_commander` appoints an officer to a world you hold, up to
`MAX_ACTIVE_COMMANDERS` (5). Ordinary rather than extraction-only: appointing
your own officers needs nobody else's agreement, the same argument that makes
`settle_debt` ordinary while `establish_debt` is not.

**Upkeep is the right instrument now, and it was the wrong one before.** The
argument against it when a death was free was that upkeep bounds a roster you
can *stockpile*, and a power could never hold two officers — so there was
nothing to stockpile and a per-turn charge was noise. Recruitment is exactly the
change that makes the premise true, so `COMMANDER_UPKEEP` arrives with the thing
it was always the answer to, on its own `Ledger` line because a power cuts hulls
by laying them up and cuts this by having fewer officers.

**Only the senior officer's passive applies.** One person runs the
establishment; the rest command battles. Without that rule five convoy officers
would be −70% fleet upkeep, and the passive would stop being a reason to keep a
*good* officer and become a reason to keep *five*.

**Officers come off the Lists, and only by appointment** (journal version 20,
`LegacyRules.officerLists`). Every power keeps one officer of each school
waiting (`listedOfficers`, `stockOfficerLists`, status `listed` — standing
nowhere, drawing no pay, nobody's mark), and `recruit_commander` names one
(`officer`) or a school (`school`) to send its first. A new officer costs
`COMMANDER_COST`; one who has served (`commissioned`) — handed home from
captivity, which puts them straight back on the Lists — comes back for nothing.
**Nobody is put in post any other way**: when a power's last officer falls it
fights without one until it appoints, which is what the tick's successor used to
paper over. The school is a **choice** now, so the weighted draw below no longer
decides anything in a new campaign: the rare school was weighted down only
because an unlucky roll left a power paying for an officer whose battle effect
could never fire, and nobody picks one by accident. The bots hire the line
first, then the school their fleet gives work to (assault with lift, gunnery
with torpedo boats), then convoy. Measured: all four boards unchanged at
5/5/6/5/4.

**Before the Lists, a hire rolled a school and a successor inherited one.**
Hiring is where a power changes what it is good at, and inheritance is where an
institution carries on — if a hire inherited too, a power would be locked to its
opening archetype for a whole campaign.

> The draw had to be fixed to make that fair. `rollD20` returns 1–20, so a
> single roll taken `% 3` lands 7/7/6 and **`convoy` came up 30% against 35%** —
> tolerable when a power had one officer for a whole campaign, and not once
> recruitment draws five, because the under-drawn archetype is the one carrying
> the largest passive. Two rolls give 400 values and a residual bias of a
> quarter of a percent.

**The bots keep a roster too** — one officer, plus one per three worlds held —
because a cap of five that only the player ever reaches is a cap on nothing.
Sized off territory rather than treasury, since officers are bought for fronts.
This is the third time the same omission has been caught in this mechanic; the
first two were battle presence and assignment.

### Taken alive

An officer who falls is killed **or captured**, evenly, on a seeded roll of their
own (`officerTakenAlive`) — their own rather than the battle's, since two
officers lost in one battle are two fates. It was the battle's roll split inside
its loss band, `1–2` killed and `3–4` taken, until item 122 made the fall a
matter of the fleet rather than the die. A capture needs a **captor**, so a
fleet driven off by an unaligned world's militia is killed instead — ground with
no flag over it does not run a prison.

A captured officer becomes an `Asset` of kind `officer` in the victor's hands,
held at the world where they were taken, so they travel with it when it changes
hands. From there they need **no second mechanism**: they are ransomed, traded,
ceded or won back exactly as any other asset is; handed home they go back on
their own power's Lists with their record intact (before version 20,
`recruit_commander` with a `fromAssetId` put them back in post and spent the
asset).
Worth most to the power that lost them — the same claim `prisoners` makes, scaled
by veterancy, because the officer a power actually wants back is the one whose
ladder took engagements to climb.

`Asset.commanderId` is a **pointer, not a copy**: copying would make the roster
and the warehouse two sources of truth about the same woman, and the one who
came home would be whichever the code happened to read.

Only your own come back. Turning somebody else's admiral is a far larger idea
and nothing here should make it look built. A captured officer counts against no
cap and draws no pay, which is what lets a power that lost one appoint a
replacement — and what makes getting their back a real bargain rather than a
formality.

### And what you do with them costs, or buys, standing

Assets were tradeable from the start and **moving one moved nobody's opinion**:
a power could sell another's admiral to their worst enemy, or question one and
throw them away, and only credits changed. The same defect `COERCION_RESENTMENT`
exists for — an act that is plainly an insult, priced at nothing.

| act | whose person they are thinks of the holder | every onlooker |
|---|---|---|
| handed home | `REPATRIATION_GOODWILL` (+25) | — |
| sold to anyone else | `TRAFFICKING_RESENTMENT` (−15) | `TRAFFICKING_REPUTATION_COST` (−4) |
| questioned | `INTERROGATION_RESENTMENT` (−20) | — |

**Returning somebody is worth more than taking them cost**, because a
repatriation is a choice and a capture was a battle — which is what makes a
prisoner a diplomatic instrument rather than a scoreboard. Only **people** — an
asset with a `commanderId` or `agentId`; a hold of anonymous crews names nobody,
and nobody resents the sale of people it cannot name. A world stormed with a
prisoner on it is a conquest, not a sale, and moves nothing.

**Both routes a person changes hands by**: `transfer_asset` and a treaty's
`terms.assets`. The original build (on an unmerged branch) priced only the
first, and a ransom is most naturally written as a treaty — a rule on one route
makes the other the free one. `JOURNAL_VERSION` is **7** for this, pinned by
`LegacyRules.peopleStanding`.

### People, on both sides of the fog

An officer and an operative are the same kind of thing once they are caught, and
the machinery now says so.

**Both are named, from the same stock.** An operative gets a given and family
name and **no title** — a title here names a school of command and an operative
commands nothing; what they have instead is a `cover`, which is the thing a
rival actually sees. Names reach the System panel and the model's own block,
where the operative line had been printing a raw `ownerFactionId` — the same
leak item 104 closed two lines above it in the same file.

**A family name is a person, for the whole campaign.** Full names used to be
unique by luck — `unusedName` redrew up to 24 times and then gave the collision
back — while `resolveCommander` makes a tie resolve to nobody, so a clash never
handed a fleet to the wrong officer: it dropped the assignment. Since item 122
the **family name** is the component that identifies someone, and nobody else
alive, held or ever named in the campaign carries it, officers and operatives
alike. That is what lets a player write *"Galba"* and be understood.

`drawPerson` **walks** rather than redraws: the hash picks where to start — where
the old draw would have landed, so the seed's names and most early ones are
unchanged — and the stock is walked to the first free family, so a clash is
impossible rather than unlikely. Stocks grew from ten family names a power to
thirty, measured against what a campaign names: the Combine named seven people
in ten turns, most of them operatives. Past the stock, two families are **joined
into one word** — *Galbavarro*, not *Galba-Varro*, because the matcher splits on
a hyphen and *"Galba"* would then tie between the two, the exact failure this
exists to remove.

"Never reused" needs a record, and `WorldState.familiesUsed` is it: operatives
are spliced out of `agents` when recalled or spent, so current state alone
cannot say a name was ever taken. A journal from before it draws the old way.

**A burned operative is taken, not merely flagged.** Exposure used to set a
boolean: the line closed, the person evaporated, and the power that caught them
held nothing to show for it. They become an `operative` asset held at the world
where they were caught, worth `OPERATIVE_RANSOM` to the power that ran them and
`OFFICER_LEVERAGE` to everybody else — ransomed, traded, ceded or questioned
with no second mechanism for any of it.

`Asset.agentId` is the twin of `commanderId` and deliberately a **second field
rather than one generalised `personId`**: the two are identical in the warehouse
and completely different on the way out, since an officer goes back into post
through `recruit_commander` and an operative back into the field through
`deploy_agent`. One pointer would need disambiguating by `kind` at every read.

**Spending a prisoner is interrogating them**, and what it makes is paper.
`consume_asset` on either kind removes the person and mints a `dossier` worth
`INTERROGATION_SHARE` of what they were worth. That is the only shape this could
take without becoming the operative mechanic at none of its cost: a dossier
grants **no visibility at all**, because the fog is a snapshot rather than a
memory and a power that wants to see what a rival is building buys an operative.
A prisoner who granted `watchedSystems` would be sight with no upkeep, no cap
and nothing to burn.

**A captured officer is worth something to everyone.** `officerRansom` writes a
real figure for every power, not just the one that lost them — otherwise
`serializeTheirAssets`, which filters a counterparty's shelf by what the *viewer*
would pay, hides them from every third party and they cannot be bargained over
at all. Home pays for the person; everybody else pays for the leverage.

### The knife, and the stat contest it is judged by

**`assassination` can be aimed at a person.** It could not be, which made
*"assassinate their Iron Marshal"* admissible, priced, rolled — and then it
damaged some hulls while the officer went on commanding battles. The inert
success this codebase closes everywhere else.

**The model names the person; code does the lookup.** `Commander.name` stores
the title baked in — *"Iron Marshal Marcia Galba"* — and a player writes *"Marcia
Galba"*, *"M. Galba"* or *"Marshal Galba"*. `targetCommanderId` was passed
through as an id, so every one of those matched no record: the attempt was
admissible, priced, rolled, and then the officer went on commanding battles.
Worse, the arbiter had never been shown that such a person exists —
`commanderLine` renders only the **viewer's own** officers, so no rival's name
reached any prompt in the game, and `targetCommanderId` appeared in no prompt
file at all. A name a model has not been given is a name it has to invent.

Both halves are closed. `serializeFactions` now carries each other power's
roster — name, school and where they are standing, which is the half that
decides whether the knife finds them — and that is no fog leak, since an
officer's name and school are already on the Command tab for every power because
they are a fact about a fleet rather than about a plan. And `resolveCommander`
does the matching in **code**, the same division of labour as
`classifyPrinciple`: the model is good at judgement and unreliable at lookup, so
it names the person and the reducer resolves it. Every content token of the
query must be answered — partial credit is what would let *"Galba"* land on
whoever merely shares a title with the one Galba — an initial answers a given
name, and **a tie resolves to nobody**, because two officers a query fits
equally is a query that has identified neither. Unresolvable is dropped with a
note rather than rejected, the same shape as a fleet naming an officer it cannot
carry: the operative still goes out, aimed at the power rather than at a person.
`Appraisal.covert[].target` carries the name through the fallback routing too,
which otherwise built a `deploy_agent` aimed at nobody.

`Agent.targetCommanderId` names them, and two things bound it. They must be
**standing at the operative's system** when the attempt resolves, so an officer
who has sailed is one the knife does not find — the location model is the
counterplay rather than a new stat. And killing takes `ASSASSINATION_KILL_ROLL`
(17+) on a roll of its **own**, which is forced rather than careless: the
operation's success test reads the bottom of the d20 (`roll * 5 <=
successChance`) and this has to read the top, so one roll cannot carry both.
Long odds on top of 150 credits, a slot against `maxAgentsFor`, one attempt
either way and a 45% catch rate — a commander is the most concentrated thing on
the board now that a veteran is worth three points of might, and a reliable way
to remove one would make every other use of an operative a mistake.

**`agentSuccessChance` reads `effectiveStats` on both sides**, which it did not.
It read the base sheet while `subornLimit` two functions away reads the
effective one — the same contest between the same two numbers, judged by
different figures. So terrain, dissent, a rival's `stat_debuff` and an officer's
passive all reached the suborning contest and **none of them reached the spy
contest**: a power whose institutions had stopped following it recruited spies
exactly as well as one at peace. Precisely the defect `effectiveStats` was
introduced to fix for the d20, left behind in the one other place two stats are
compared.

### An operative has a record too, and a face that can be photographed

A burned operative was permanently burned, so ransoming one home bought a person
you owned and could not employ. Two fields close it, and they pull against each
other on purpose:

- **`operations`** — one per successful resolution, so a watcher who sits for
  ten turns has ten and a saboteur caught on its second attempt has one. That
  asymmetry is the point: the operative who survives is the one who gets good.
  It scales `successChance`, because that is the figure **code computes** here;
  the `effect` magnitude is model-chosen and capped, so scaling it would hand a
  model a lever on its own payoff.
- **`timesCaught`** — permanent, and it never decays.

Thresholds are **4 and 10** against a commander's 2 and 5, because the two
accrue at completely different rates: a galaxy fights four battles in thirty
turns and a posted watcher resolves an operation every turn. A ladder is only
meaningful denominated in what a campaign actually contains — the lesson the
commander thresholds learned by being unreachable.

**A capture costs exactly the whole ladder**, so a veteran ransomed home is worth
precisely what a stranger is worth and a second capture puts them below one.
That is a rule a player can hold in their head, and it is the decision the round
trip is for.

> It was a flat 12 first, which is a number rather than a rule, and it produced
> the **opposite** of the intent at the top of the range. `successChance` clamps
> at 95, so a strong power's ladder is mostly cut off by the ceiling — and a
> veteran caught once came out at 90 against a fresh operative's 86. Being
> captured made them *better*. Tying the penalty to the ladder makes the
> cancellation exact at every pairing, clamp or no clamp, and a test pins it at
> both ends of the range.

**Operatives come off the Lists, and only by recruiting** (journal version 22,
`LegacyRules.agentLists`), the third roster to work the way officers and
notables do. Every power keeps `AGENT_LIST_SIZE` waiting — one of each class
(`ListedAgentSchema`, `stockAgentLists`): standing nowhere, drawing no upkeep,
taking no slot, and seen by nobody else — `worldAsSeenBy` sends a power its own
Lists alone. A **recalled** operative goes back on them with their record, where
a recall used to remove the person; one **handed home** from captivity does the
same the moment their power holds them, with no slot needed, since the slot is
taken when they are recruited again. So recruiting is the one way onto the
books, and the choice it offers is a veteran's ladder against a fresh face the
enemy has never photographed. **No fee**, either way: the mission is what is
priced. A record of its own rather than an `Agent` with a flag, because every
reader of `state.agents` — the tick, the ledger, the fog, the slot count — means
someone on the books. A recruit takes a fresh `mintId` each stint: an
operative's rolls are seeded on its id, and Lists-style ids reseeded every
recruit's dice and froze the harness board at 6/4/6/5/4 for a reason that was
not in the rules. With fresh ids all four boards stay 5/5/6/5/4.

**And every operative has a class** (`AGENT_CLASSES`): **ghosts** come away with
something — sight, money, a thing (surveillance, embezzlement, larceny); **agitators** stir the many
from a distance — a rumour, a forged letter, a crowd (subversion, discord,
incitement); **sparrows** win over one person face to face — a captain, a
notable, a lover (defection, seduction); **wetworkers** break things
(sabotage, assassination, kidnapping). `MISSION_CLASS` files each mission, and is a
`Record`, so a mission added later fails the typecheck until it is given a class
by that rule. A class runs its own missions at `CLASS_SUCCESS_SHIFT` (+10) success
and `CLASS_EXPOSURE_SHIFT` (1) less exposure, never below one in twenty, and
anyone else's at −10 and one more (`classFit`, `exposureRiskOf`). The Lists keep
**one of each class** waiting, the shape the officers' Lists have; `recruit_agent`
takes a class (`agentClass`) or a name, and a send that names nobody goes to the
nearest idle operative of the mission's class first. The bots recruit the class
their mission wants, and a test holds every operative a bot runs to its own
class. An operative with no class — recruited before them — has no modifier, so
older campaigns play as they did. `agentClass` sits before the fields written
onto a live operative later, because replay compares key order. The harness
boards stay 5/5/6/5/4.

**Before the Lists, an operative handed home went back on the books by itself** (journal
version 20, `operativesComeHome`), awaiting orders, at the world they were held
on if their power holds it and its best world otherwise — the rule the Lists
follow for notables. It **clears `exposed`** — a face the enemy caught is not a
person who has stopped existing — charges no `AGENT_COST`, since the ransom was
the cost and they are already trained, and still needs a free slot under
`maxAgentsFor`, because the ceiling is about how many lines you can run rather
than how many people you have hired: one that does not fit waits in the
warehouse until a slot opens, and so does one whose power holds no world. Before
version 20 it took a `recruit_agent` with `fromAssetId`, which still works.
Officers do the same: one handed home goes back on the officers' Lists.

**A person has one record, and their fate is a choice** (journal version 22,
`LegacyRules.oneRecordPerPerson`; `docs/design-2026-10-16-ruling-schema.md`). A
playtest moved a kidnapped notable by writing `consume_asset` on him — which
questioned him out of play — and `create_asset` of a generic prisoner with his
name. So `consume_asset` refuses a person (an anonymous, divisible haul of crews
is still spent in lots), and a person's fate is `decide_fate`: `interrogate` as
before, `release` home with `REPATRIATION_GOODWILL`, `execute` — an officer
lost, an operative off the books, a notable removed as a killing removes one, at
`EXECUTION_RESENTMENT` (40) with their power, `EXECUTION_REPUTATION_COST` (5)
with everyone else and `HEAT_EXECUTION` (8), half the last two for someone with
no roster record — or `relocate` to another of the holder's worlds by a path
through its own space. And `create_asset` refuses one individual whose family
name anyone in the campaign has carried (`personOnRoster`, read off
`familiesInUse`): family names are never reused, so that is the existing person,
named in the refusal. Somebody new — an informant, a defector — is still
creatable.

**Every batch of a declaration is held to its ruling**, the first and any
correction alike: `holdToRuling` applies the sends, sways, commitments and
prizes rules below, and keeps what they stamp whether or not they dropped
anything. The caller kept their output only when something was dropped, so a
clean success swayed three powers by the model's 9 rather than the band's 6, and
nine declared commitments carried no ruled mechanism; and a correction call's
batch went to staging through none of them (playtest 2026-10-18).

**A declaration spends only what the player put at stake** (`spendsAsSaid`): a
`consume_asset` of a thing the player's words do not name — by id, or by every
word of its kind — is left out, said. And **work that pays for itself carries no
income charter**: a fixture, a development, a build or a levy beside an
`establish_commitment` drops the commitment, since founding a factory once also
minted a 12-a-turn charter for it (bughunt 2026-10-28). Only a dropped income is
told to the player; a dropped record goes without a word. A `scuttle_ships` is
the same: struck off only when the player's words say scuttle, scrap or strike
off — a critical failure on laying down boats scuttled a freighter.

**Sends are the ruling's.** A resolution call may fill in a send the arbiter
ruled (the cover, the effect) and never add one: `sendsAsRuled` drops any
`deploy_agent` or `lay_groundwork` that matches no covert or groundwork part, and
the note names the route. An act whose words name one of the actor's own
operatives (`ownOperativeNamed`, by family) and comes back ruled with neither is
put back to the arbiter once; if it stands, the act is overt and nobody is sent.

**And you cannot question your own people.** `consume_asset` on a person your own
power ran would have you file what they gave up and sell yourself intelligence
about your own network — reachable the moment a round trip existed, and
incoherent rather than merely unbalanced.

### Officers are they/them

Their names are generated, so there is nobody for a pronoun to be about: a
commander is whoever the hash produced this campaign, and writing them as "she"
made a claim the generator never makes. The five faction **leaders** are the
opposite case — authored, with pronouns stated on their own sheets — and
`naming.test.ts` pins those separately. A test pins this one too, because it is
exactly the kind of convention that decays: the next person to write a paragraph
about a commander will reach for a pronoun, and nothing else would notice.

**And it is held in code, because the prompts did not hold it.** Every prompt
that writes people says officers, operatives and notables are they/them, and
the counsellor went on writing "his" and "she" of them for twenty loops of
playtest. `theyThem` (`src/domain/pronouns.ts`) runs on every model reply in
`callStructured`: a gendered pronoun in a sentence that names a generated
person — a stock name, an officer's title, or a role such as "governor" — or
that follows one with nobody else named, becomes they/them, with the verb after
it agreed. A sentence naming a leader is left alone, since a leader's pronouns
are on their sheet. Each rewrite is traced as `normalized: ['pronouns']`.

> **The board moves, and it is a cliff rather than a gradient.** Bots keeping two
> officers instead of one diverts roughly 420 credits a power over thirty turns
> from hulls to officers, and the Vigil — buying at 0.85 appetite — feels it
> most: the run read 5/4/5/4/4 for a while, with its late conquests failing.
> Sweeping `COMMANDER_COST` from 100 to 200 gave that same board every time and
> 300 reverted it, since nobody could afford to hire at all. It then went back
> to **3/6/5/4/4** on an unrelated fix to the archetype draw. Both boards satisfy
> every property the balance test asserts, and neither is evidence the mechanic
> is neutral — the discrete question of whether one marginal conquest happens
> swamps the arithmetic, exactly as it did for `MONOPOLY_BONUS`. `pnpm fleetlab`
> is byte-identical throughout.

**Reported like a doctrine, in its own list.** `BattleReport.commandersFired`
names only officers who actually changed something, and it is separate from
`doctrinesFired` because they are different kinds of fact: a doctrine is what a
power IS and is true of every battle it fights, where an officer is who happened
to be aboard this one. That convention caught a real bug — the first version
credited a `convoy` officer in a battle nobody lost, and the note is now pushed
from `bleed`, on use.

**They fall with their contingent** — see "An officer is a unit of the fleet".
That was a roll on the battle's own seeded d20 after a defeat
(`COMMANDER_LOSS_ROLL`, still used to replay journals before version 8), on the
argument that a death roll on every engagement would churn the roster faster
than a player could learn a name; tying the fall to the fleet keeps that
property without the die. Before version 20 `tickTurn` appointed a replacement
— a different person, with a new name and no battles; now the power appoints one
off its Lists or fights without — and the dead stay on the roster, since a
power's history of commanders is worth more than the bytes of removing them.

### A death has to cost something, and for a while it paid out

The replacement also **re-rolled the archetype**, and that made losing an
officer free in the only sense that matters: the successor was exactly as good,
one turn later, at no charge. Worse than free, in fact — a power whose yards
built torpedo boats and whose doctrine had dealt it a `convoy` officer was
better off losing them, two times in three. The one mechanically live consequence
of the death mechanic paid out on average.

`battles` was already being counted and had **no mechanical reader at all**: two
display strings and a sort that is a no-op while a power holds one officer. So
what a defeat destroyed was a name and a counter.

**Upkeep is the wrong instrument here**, which is worth stating because it is
the obvious one. Upkeep bounds a roster you can stockpile, and the appointment
loop skips any power that already has an active officer — so a power can never
hold two, there is nothing to stockpile, and a per-turn charge against incomes
of 87–300 would be noise. A replacement fee is worse: an appointment the power
never chose, billed to it anyway. What needed fixing was never the replacement's
**price** but its **quality**.

Two changes, and they are halves of one idea:

- **A successor inherits the speciality.** It reads as the institution rather
  than the person — a power that fights its wars in the line goes on fighting
  them in the line, and the officer it promotes is the one that school produced.
  It also removes the free re-roll.
- **The record is worth something.** `veterancyOf` puts an officer on one of
  three steps and each archetype's own effect scales with it, so what a defeat
  costs is the `battles` behind them — a thing that takes turns of winning to
  build and **cannot be bought back at any price**.

| step | at | `lineofbattle` | `gunnery` | `convoy` | `assault` |
|---|---|---|---|---|---|
| untested | 0–1 | +1 might | +40% salvo | −8% withdrawal | +15% ashore |
| seasoned | 2–4 | +2 | +60% | −12% | +25% |
| veteran | 5+ | +3 | +80% | −16% | +35% |

`COMMANDER_ASSAULT` is sized against the might modifier it sits beside rather
than picked: the landing is already `troops * (1 + attackMod / 20)`, so a
veteran `lineofbattle` officer's +3 might is +15% on the same quantity. A
veteran here is more than twice that, which is the "large and conditional"
shape, and the price is that it does nothing whatever in a battle with no
landing in it.

**Three ladders rather than one multiplier**, and that is not a style
preference: might is integer-valued with a base of 1, so a shared ×1.5/×2 scale
rounds to 1, 2, 2 and the middle step buys nothing. Exactly the defect that
shipped a 100% discount wearing a 50% label when a one-hull lift loss was
halved — where the granularity cannot carry a fraction, the fraction is not the
thing to write down. Scaling each archetype's own effect also keeps the three
distinct, where a flat might bonus for veterancy would make every officer partly
a `lineofbattle` officer and flatten the one archetype whose claim is that its
help is small and unconditional.

A veteran at the cap is worth **more than any doctrine's might bonus**, which
revises a claim this section used to make. That claim is right about a *fresh*
officer and wrong about a veteran, and the distinction is the point of having a
ladder at all: a doctrine is given, and this is the one thing on the field a
power builds by winning. It also takes five engagements and is destroyed by a
single bad defeat, which no doctrine ever is.

**The thresholds were swept, and the first guess was dead on arrival.** 4 and 10
read like modest numbers and are unreachable: `pnpm balance 30` fights **four
battles in the whole galaxy over thirty turns**, and the busiest officer on the
board ends the run at 3. At 4/10 not one power ever leaves step 0 — and the
harness would have reported that as a clean pass, because a mechanic that never
fires moves nothing. A war here is rare and decisive rather than continuous,
which is a fact about the map and the 2:1 break-off band rather than about the
bots, so the ladder has to be denominated in the engagements a campaign actually
contains. At 2/5 it fires once in the harness — Meridian's Adrienne Vance is
seasoned by turn 24 and takes +2 might into the defence of Corvid, and still
loses it, so the board is unchanged at 3/6/5/4/4 with the 58/42 mix.

A **model-driven** campaign is far busier than the bots, which is the case the
thresholds are really for: replaying `classes_playtest`, twelve turns of a
played campaign put Meridian's officer on **ten** engagements and the Vigil's on
eight — two veterans at the cap, against a bot galaxy where nobody reaches five.

The ladder is shown where it can be acted on: the Command tab says what **this**
officer is worth and how far off the next step they are, because a cost a player
cannot read coming is a cost they cannot weigh. `COMMANDER_ARCHETYPES[].effect`
quotes no number any more — it used to say *"fights a point harder"*, which
stopped being true the moment a record could make it two.

### A name is three parts, and one of them is the school

Names are per faction and shaped differently per faction, because five powers
that should never be mistaken for one another is a rule this project applies to
voice, ethics, red lines and build bias, and a generated name that could belong
to any of them would be the one place it lapsed. Built on `rollD20`'s hash, so a
replayed campaign appoints the same people — a roster that differed between a
campaign and its replay would break `verifyReplay` on a string comparison.

A given name, a family name and a **title**, drawn independently. Ten given
names against thirty families, where the first version paired a first name with
an epithet and read as the same handful of characters recurring.

**The title is the archetype, said out loud.** One per school per power, so a
Commodore and an Iron Marshal are visibly different appointments and a player
learns what a school is called before learning what it does. It is not a leak —
an officer's archetype is already on the Command tab for every power, and it is
a fact about a fleet rather than about a plan. It also does the work inheritance
needs: a successor holds the same school and therefore the same title, so the
continuity of the institution is legible in the name while the person is plainly
somebody new.

| | `lineofbattle` | `gunnery` | `convoy` | `assault` | leader |
|---|---|---|---|---|---|
| Meridian | Operations Executive | Senior Director | Comptroller | Acquisitions Director | Chief Executive |
| Iron Vigil | Iron Marshal | Commodore | Rear Admiral | Brigadier | Grand Admiral |
| Ojjul Nar | Underboss | Second Elder | Hand of the Family | Enforcer | First Elder |
| Arkane | Fleetwarden | Gunwarden | Lanewarden | Fieldwarden | Highwarden |
| Drajk | Korvan Lord | Packmaster | Quartermaster | Swordmaster | Huntmaster |

The landing titles hold each power's own convention: the company *acquires* a
world, the Vigil's army rank sits beside its flag ranks, the Combine's is the
one office in its column that is a job rather than a thing you are owed, Arkane
adds the warden whose charge is ground rather than lanes, and Drajk keeps the
`-master` suffix on the corsair who actually crosses onto the deck.

They ladder off `Faction.title`, which is what makes an officer placeable
without the name: the Combine's Second Elder is **family** rather than staff,
and Arkane's wardens and Drajk's masters are each a suffix that power owns
outright. That last rule had to be enforced rather than assumed — a
Quartermaster sat in the Arkane column first, and `-master` is Drajk's the way
`-warden` is Arkane's, so it read as the wrong faction's officer. Moving it
turned out better than neutral: on a raiding crew a quartermaster is *elected*
and answers to the hold rather than the captain, which is the Confederacy's
structure exactly.

The Combine wears its title **behind** the house name and everyone else in
front, because an office there is something you are owed rather than something
you are called — and because *"Hand of the Family Miral Nar Halq"* does not
parse.

**Twenty given names and sixty families from journal version 22**
(`LegacyRules.widerNames`, `createSeedState`'s `widerNames`), because the Lists
name people a power has not used yet — an officer of each school, a notable or
more for every estate, three operatives — and a family is never used twice, so
thirty ran out inside a long campaign and every later name was two families
joined. Twenty still divides the d20. Read from a scope (`withNameStock`) that
`applyOps`, `tickTurn` and the seed set from the journal's version, rather than
threaded through every caller, the way the reducer scopes its own legacy
switches; an older journal draws from the first ten and the first thirty, so
its people keep their names. The new names follow each stock's shape and share
no family across stocks, which a test holds.

**Ten given names a power, because the die has twenty faces.** There were
eight, and `rollD20 % 8` draws the first four 3 times in 20 and the other four
twice, so a power's first four names came up half as often again as the rest.
Every Drajk operative in one campaign was a Voss. Ten divides twenty, so each
name is now drawn twice in twenty, and the fix is two names a power rather than
a change to the draw. Opening officers change with it (the Vigil's Brigadier is
Cornelia Galba, not Marcia). A journal from before version 19 draws from the
first eight (`LEGACY_GIVEN_NAMES`, `LegacyRules.tenGivenNames` and
`createSeedState`'s `tenGivenNames`), so its people keep their names and an
order naming one still finds them.

### And what they are worth on a turn with no battle

Each archetype also has a passive, and the sizes run **opposite to how
conditional its battle effect is**. The problem being answered is `convoy`:
worth nothing at all until the turn you have to run, so on any turn a player is
choosing an officer it reads as the weak pick, right up to the campaign where it
isn't. A conditional effect needs an unconditional counterweight or nobody takes
it.

| archetype | in battle | out of it | at the cap |
|---|---|---|---|
| `lineofbattle` | always | **+resolve** — their crews do not come apart, so `subornLimit` against the power falls | +3 |
| `gunnery` | only with boats | **+industry** — they run the establishment that makes the guns | +3 |
| `convoy` | only when losing | **−% fleet upkeep**, the largest standing charge any power carries | −14% |
| `assault` | only when landing | **+influence** — an army in being is leverage at a table, which is the claim `COERCION_RESENTMENT` already makes from the other side | +3 |

**Neither stat passive is might**, which is the one constraint that shapes the
set: `bestMod` reads `effectiveStats().might`, so a might passive would pay an
officer twice for the same battle. All three are **read where they are used**
rather than applied on the tick — the rule `commitmentFlow`, `assetYield` and
the agent effects all follow, because a per-turn mutation compounds instead of
recurring.

Measured at turn 30 of the harness, every passive fires for every power: the
Vigil's convoy officer takes upkeep from 490 to 441, and Meridian's line officer
takes resolve from 9 to 11 — which matters, because resolve 9 is the seed's
stated vulnerability and this is what patches it. The board is unchanged at
3/6/5/4/4 with the 58/42 mix.

> **`lineofbattle`'s passive was occupation relief first, and it was worth
> exactly nothing.** *Discipline is what holds ground that is not yours* is a
> better sentence than the one that replaced it, and it measured at **zero
> credits for every power holding a line officer** over thirty turns, because
> three of the four occupy no foreign ground at all. Same failure as the first
> veterancy thresholds and caught the same way — by checking that the mechanic
> fired rather than that the board was unchanged. A passive conditional on
> conquest is not a passive.
>
> **`assault`'s was extra garrison regrowth first, and it failed the same
> measurement.** `+1..3` on `GARRISON_REGROWTH` for every world the power holds
> is a landing officer's obvious trade, and over thirty harness turns it moved
> the board by **3 garrison for one power and zero for the other four** —
> including Arkane, which opens with an officer of that very school. Structural
> rather than unlucky: regrowth is clamped to `garrisonMax` and garrisons sit AT
> their ceiling almost always, so a faster rate only does anything in the few
> turns after a fight. The clamp that made a per-turn mutation safe is the same
> clamp that made it inert. That is the third catch of this exact shape, and the
> lesson is the same each time — a stat passive cannot fail that way, because
> `effectiveStats` is read by every check in the game. Measured on the opening
> board, all four now move a real number: Meridian resolve 9→10, the Vigil
> influence 6→7, Arkane influence 10→11, Drajk industry 8→9, and the Combine's
> upkeep down 6%.

Four existing tests broke on the passives and all four were right to: they pinned
`effectiveStats` and `ledgerFor` against a faction's **base** stats, and those
now compose a commander term as well as terrain and dissent. Each was isolated by
clearing `commanders` rather than by adjusting its expected value, so each still
pins one rule; the interactions are pinned separately.

## The court: estates, seats and notables

`docs/design-2026-10-07-seats.md`; `src/domain/estates.ts` (the shapes, the
sheets and the numbers — a leaf, as `events.ts` is), `src/domain/seats.ts`
(everything that reads the whole world) and `src/ui/court.ts` (the Court tab
as data). Journal version 20. A third class of person beside officers and
operatives: commanders command fleets, operatives work unseen, and nobody ran a
world.

**A power's institutions stay what they were.** The Trade Council, the fleet
commanders, the old cousins, the councils and the captains are the bodies the
sheets already name refusing a leader; they stand behind each power's two
strongest stats, dissent is their voice, and nothing here moves them. Beside
them each power has **three estates**, one behind each of its three weakest
base stats — Meridian's Standards & Practices (resolve), Security Directorate
(might) and Creatives (guile); the Vigil's Blue Bloods, Intelligentsia and
Complex; the Combine's Made Men, Blood Nars and Spice Cartel; Arkane's
Shipbreakers, Bards & Poets and Sentinels; Drajk's Open Hand, Salt Compact and
Sixteenth. A test holds that no estate sits on a power's top two.

**Favour is a straight modifier, by one table.** −100 to 100: +1 on the
estate's stat from 40, +2 from 80, −1 at −40, −2 at −80, read in
`effectiveStats` after the rally and before dissent. On a peak a buff would
widen every gap and mostly be lost to the 20 cap; on a weakness it lands, and
softens it without erasing it — the Vigil's influence goes from 6 to 8 at most.
It drifts a tenth of the gap a turn toward a baseline: `SEAT_FAVOUR` (20) per
seat above a fair share (a third of the power's seats, read continuously),
`GRANT_FAVOUR` (20) per grant, −10 per seat on a world that resents its
holder. A **stipend** is a grant at `GRANT_COST` (15) a turn, three grants an
estate; revoking one costs `REVOKED_FAVOUR` (15) at once. This is a purchase
that patches a weakness, which the fixture design made a war aim instead: it is
bounded at +2, paid every turn, and seats are zero-sum among the three.

**Every world has a governor's seat, and a hub a chancellor's beside it**
(`Notable.seat`, 0 and 1; the two act alike) — each held by a named person whose
own facts are their estate and their spouse. A notable acts on its world
by its estate's favour: from 40 it lifts the world's regard for its holder
`NOTABLE_REGARD` (4) a turn; at −40 it keeps back half the world's income
(`Ledger.withheld`, lost to everyone) and lowers it as much; at −80, on a world
not content, it lets the world go through `secede` — no new way for a world to
change hands. On a hub each does half. An independent world's notable belongs
to no estate, drawn from a sixth name stock (`RIM_STOCK`).

**A notable is in exactly one place** (`whereabouts`): seated, on its power's
**Lists**, held at another court as an asset, or living on an independent world
it married into. The Lists are the notables waiting for a seat; they are not
gameplay entities — no operative can reach them — and every seat a power fills
comes off them. `settleCourt`, run after every batch and every tick, keeps the
shape: one of a power's own people it holds goes back on its Lists, and an
estate with nobody listed has someone put forward.

**A seat on a power's world is never filled for it.** The opening board seats
everyone; after that an empty seat — a conquest, a killing, a world grown into
a hub — stands at None, doing nothing, until `seat_estate` appoints someone
off the Lists. That was decided against auto-appointment so a killing and a
conquest cost an action to repair. **And the estate feels it**: whenever one of
its notables leaves a seat on its own power's world, for any reason — replaced,
taken prisoner in a conquest, sent home by a cession, killed, carried off, left
behind when the world rises — its favour falls `SEAT_VACATED_FAVOUR` (15) at
once, whoever caused it, logged to that power alone. One rule rather than a
charge at each cause: `inOffice` records who holds office before each batch and
each tick, and `vacatedSeats` charges every seat emptied since, so a way of
losing a seat added later is charged without anybody remembering to. Journal
version 22 (`LegacyRules.seatLossCostsFavour`); the harness boards stay
5/5/6/5/4. Taking a full seat sends the sitter back to
the Lists and costs the world `RESEAT_REGARD`; a married notable's seat cannot
be taken. **Conquest takes whoever sits the world prisoner**, held there by the
conqueror — so retaking the world frees them onto the Lists, and the
foreign-notable mechanic the first build had is gone. A **cession** sends them
home to the ceder's Lists; **secession** leaves them speaking for the world
alone. An independent world's notable is turned out on a conquest, and an
independent world's empty seat is always refilled — nobody appoints for it.

**Marriage is between notables** — the player has no house. The bond is
`Notable.spouseId`, set on both. Between powers it is a `marriage` treaty
(`terms.spouses`): **one spouse seated, the other off the other party's
Lists**, who goes to live at the seated spouse's world as that court's **ward**
(`terms.ward`, worked out by the engine). A peace, a truce if signed at war, a
grant to each estate at no credits, and the seated spouse's world adds
`MARRIAGE_REGARD` (30) to its baseline toward the in-laws — the ward sits
nowhere, so the pull runs one way: the giver's payoff for handing over a
hostage. **The ward is surety** (`fateWhenBrokenBy`): if the giver breaks the
match or attacks the court, the court keeps the ward prisoner; if the court
breaks it, the ward is gone from play; if the seated spouse dies or their
affair is published, the ward goes home; if the ward's own affair is published,
the court keeps them. **While the match stands the ward is not the court's to
dispose of** (`wardBond`): no `transfer_asset`, no treaty `terms.assets`, no
loan — a playtest sold one to a third power with the marriage still live, and
sold one back and broke the match in the same batch, which lost them from play.
Questioning one is still allowed, because that is the court betraying the
match and `consume_asset` breaks it as such. Journal version 22
(`LegacyRules.wardsStay`). A ward held counts as leverage in the giver's
`concessionBudget` (`wardsHeld`). Into an independent world it is
`propose_marriage`, a notable off your Lists who goes to live there
(`Notable.livesAt`), which the world accepts at a standing of
`MARRIAGE_CONSENT_REGARD` (40); they come home when the world joins anyone, and
are a conqueror's prisoner if it is taken by force. Treaties and bonds are
reconciled each tick as a backstop.

**A notable can be held** — `Asset.notableId`, the third twin of `commanderId`
and `agentId`, under the same people-standing prices — and goes home onto their
own power's Lists the moment that power holds them, by ransom or by retaking the
world they are held on. **Three missions reach one**: subversion turns a
notable against its holder (`turn_notable`); `seduction` (80 credits,
sabotage's exposure) warms its world to the seducer and after three turns
proves an **affair**, a secret that voids the marriage it betrays when
published — and a ward living at a court can be seduced there too; assassination
kills one, on the 17+ roll officers take, and a power's seat stands empty
after. **No promotion**: officers, notables and operatives never cross rosters,
and that is enforced **in code** — `seat_estate`, `recruit_commander` and
`recruit_agent` take only from their own power's own Lists, and a test pins it.
It was a prompt rule first, and a playtest (2026-10-16) watched it over-fire:
it refused every jailbreak and kidnapping as "crossing a roster". The arbiter
is now told the code holds the line and that taking, freeing or holding a
person is ordinary covert work.

**The bots keep a court** — `keepCourt` fills empty seats first, moves a seat
to an estate gone resentful, and pays its weakest estate up to two stipends
while standing income covers four times them; the Combine (guile 16) works on
rivals' notables away from their home ground; courting powers marry into worlds
that will have them; two NPCs on good terms wed their unhappy estates'
notables. **Measured**: all four harness boards stay 5/5/6/5/4, as they were.
The first seducer rule took in every power at guile 14 and cost the
Confederacy two worlds at 100 turns; at 16 the boards are back.
`pnpm balance [turns] --no-seats` is the control. The Lists, empty seats and
marriage-as-hostage left all four boards at 5/5/6/5/4 too.

## A commander decides whether the world is worth the fleet

`set_stance` — `hold` never breaks off, `stand` breaks at two to one (the
default, and what every campaign was played under), `withdraw` breaks the moment
it is outmatched. A standing order to your **whole navy** — one setting for every
fleet, never per world or squadron, and every text that describes it says so —
rather than a change of what the power believes, so it costs no dissent; it is
declared like any action.
Shown beside each power's totals on the Fleets tab. Your own faction only, and `crusading` overrides all three — the Iron Vigil
cannot be ordered to run.

It was built as the **second objective** item 74 says a defender needs, and it
did not work. Swept over every defending composition at two budget ratios and
scored on holding *and* on force preserved, a pure battle line wins every metric
under every stance. The reason generalises 74's rule rather than escaping it: a
withdrawal costs a fixed **fraction of tonnage**, and `bleed` spends the loss
order — so a screen does not reduce what is lost, it changes which hulls absorb
it. **Protecting a percentage of your own weight is still measured in weight.**

It ships because it is a choice a commander should have and it is honestly
documented, not because it solved anything. See items 74, 76 and 77.

## Combat

A faction has **no stored fleet strength**. Its navy is `sum(system.ships[f])`
plus anything in transit — see `fleetStrengthOf`. There was briefly a global
pool *and* per-system ships, which meant two navies that never met: one that
fought, one that collected income. There is now one.

A `fleet_movement` order carries a `force` drawn from the origin, so you send
part of your navy rather than all of it. In-transit ships still count toward the
total, and a cancelled or interrupted movement returns them.

### Two phases, on arrival

1. **Fleet battle** — committed force vs the defender's ships in the system.
   Might modifies the exchange and the seeded d20 swings it. A side outmatched
   2:1 **breaks off**, losing 10–35% (derived from the same roll) and falling
   back — the defender to the nearest world it holds (its richest anywhere
   before journal version 44), the attacker one jump down its path. **A surviving defending fleet means no landing happens at all.**
2. **Ground assault** — only once the orbitals are clear, and only if there is
   lift aboard. Garrisons are dug in and **cannot retreat**, so this resolves
   either way: the world falls, or the landing is thrown back. See "A world is
   taken by the lift arm" above.

Garrisons regrow by `GARRISON_REGROWTH` per turn toward `system.garrisonMax`,
costing neither hulls nor credits, because ground forces are raised locally.
That is what stops conquest being permanently cheap.

All of it is deterministic — one seeded d20 per battle — so campaigns replay
exactly.

### The player's battles are fought in rounds

`docs/design-2026-12-07-combat.md`, journal version 40. A battle the player
is in is fought in up to `MAX_ROUNDS` (3) rounds in orbit (`battle-rounds.ts`),
each on its own roll. Every other battle keeps the single exchange above, and so do
the balance harness and `pnpm fleetlab`, where every power is a bot. Sides,
pacts, the salvo, the landing, officers and the report are one code path;
only the orbital step differs.

- **Positions.** Each class stands in the van, the line, a flanking wing or the
  reserve. Classes are placed by what they do, read off their spec rather than
  their name: the screen in the van, the armed in the line, the rest held back.
- **Opening.** The attacker comes direct, round the flank or at standoff. The
  defender answers blind, and each answer beats one approach (`COUNTER_EDGE`).
- **Each round.** Press or pull back, aim at the line, the heaviest hulls or the
  transports, commit the reserve, or withdraw. An uncommitted reserve escapes a
  withdrawal whole, and a crusader cannot withdraw.
- **A salvo the round the boats are engaged** (journal version 43,
  `BattleRules.strikeWhenEngaged`, `docs/design-2026-12-11-classes.md` §1).
  There is no strike before the fleets close. Each position's boats fire once
  a battle: the line in round 1, a flanking wing in round 2, a reserve the
  round it is committed. A salvo goes past whatever is left of the enemy's
  engaged escorts at that moment (`pastScreenOf`), lands before a side can
  break off that round, and is the whole of a standoff's range round. A
  gunnery officer multiplies it.
- **Then the ground.** Take the world, or hold over it.
- **Who gives the orders.** The player gives a side its orders when theirs is
  the largest contingent, their officer leads it, or every other contingent on
  it is sworn to them. Otherwise `battlePolicy`'s pieces fill in by doctrine,
  with a seeded mixed opening.

**The tick can stop** (`BattleNeedsOrders`). `beginEndTurn` journals what was
declared and what the powers did; `finishEndTurn` re-runs the tick from the
committed world with the choices so far, and stops at the first one missing.
The session carries the stop (`SessionSnapshot.combat`), `POST /api/battle`
answers it, and the tick entry records the choices (`battles`), so a fought
battle replays exactly. `POST /api/endturn` stops only when asked (`fight`).

**Rounds are more decisive than the single roll**, measured by
`scripts/calibrate-rounds.mjs`, which fights the same battles both ways with
no choices made. Even fights match: at 10 to 10 battleships the attacker takes
the world 18% of the time on one roll and 15% in rounds. Clear advantages do
not: at 15 to 10, 38% on one roll and 100% in rounds. One roll lets a bad die
keep a beaten defender in orbit, where rounds spread the luck. No setting of
the fire rate or the round count closes that gap.

### The other side speaks before first blood

Phase 3 of `docs/design-2026-12-07-combat.md`. Before the salvo of a battle
the player commands, the tick stops at a **parley** (`BattleNeed` `parley`).
`parleyOffers` decides which of five terms the other side would take — fight;
they withdraw (if outmatched past their break-off ratio); you withdraw; pay
them to leave (a price off their tonnage and share of the power, closed for a
defender by a red line against `tribute_paid`, since buying off an attacker is
paying to be left alone and paying a defender out of its own orbit is not —
`paid_for_peace` names the side that takes the money, so it is never the
payer's line — and charged as a compulsion); surrender the
world (an outmatched holder of low resolve facing troops half again its
dug-in garrison). Each closed term carries its reason. The session writes the
speech (`parley` call kind, flavour tier, told in the third person who
attacks, who defends and who holds the place, held to `plainParley`'s numbers
and those the speaker's own voice is written with, the plain line on
failure), and `POST /api/battle` takes the term. A
withdrawal costs nothing, a payment is a transfer, and a surrender is a
cession with the garrison standing.

**A side that leaves under terms leaves clean** (journal version 44,
`BattleRules.termsLeaveClean`; adversarial playtest 2026-12-13):

- **A defender paid or talked off the field lands no transports.** The
  emergency landing still ran after it left, so Meridian, paid 356 to leave
  Torrek Anchorage, put 36 troops on a world of 9 and kept the hulls as well.
- **The price is the price asked.** A larger figure was taken up to the
  treasury and logged as named: an uncapped gift to an enemy. The log says
  what moved, and the route refuses any other figure.
- **A compulsion that bars accommodating the payee is charged.** The Vigil's
  "no accommodation with pirates, smugglers or the Nars" (its
  `barsPeaceWith`) paid Drajk off the field for nothing. The offer names the
  line (`ParleyOffer.costs`), and paying charges `COMPULSION_BREACH_DISSENT`.
- **A defender withdrawing goes to its nearest world**, richest among equals,
  in every battle. It went to its richest world anywhere, six jumps in one
  tick. The harness boards do not move.

**A choice the battle would ignore is refused** (`battleOrderRefusal` in
`session.ts`): a payment other than the price, a class the side does not
have, a formation with nothing armed engaged, a withdrawal by a side that
may not withdraw, and committing an empty or spent reserve. The view counts
the troops aboard at every stop, not only the ground's; a range round says
which side had boats to fire, or that neither did; and a storming names the
transports that put the garrison ashore beside those lost breaking it.

**Every battle says how it ended** (`BattleReport.end`): `contest` (uncontested,
terms, either side withdrew or was destroyed, stalemate), `ground` (taken,
surrendered, thrown back, held, no lift, force spent, or none) and the parley's
`terms`. The design's §8 has the table of which go together.

### A fleet is asked whether it attacks

Journal version 41 (`BattleRules.approachStop`, `LegacyRules.playerChoosesOnArrival`).
Whether a player's fleet sent over a world held by a power they are not at war
with meant to fight was read off the order: its lifters, and whether the words
said "without landing". The Combine's "strike their line over Vantic, without
landing, not a conquest" was refused as an invasion, then refused again for
want of basing rights (bughunt 2026-12-09). Words are too brittle a thing to
decide an act of war on, so it is asked instead:

- **At declaration** the player's move simply sails. It is not refused for
  want of basing rights, and records no `invasion_launched` for the lines to
  read.
- **On arrival**, before any pact is broken or anything is fired, the tick
  stops at an **approach** (`BattleNeed` `approach`, `SideChoices.approach`):
  **attack** — the battle runs, and a pact or truce it breaks is priced as
  before, said on the screen (`EngagementView.breaks`) — or **stand off**: no
  battle, and the fleet stays in the orbit, free to sail on. A fleet that
  stood off is not drawn into a third power's attack the same turn. War, basing
  rights or the player's own world skip the stop. Unasked (End Turn without
  fighting), a fleet sent to stand guard stands off and any other attacks.
- **Where troops would go down**, a line against conquest is read
  (`conquestLine`): a red line keeps the player's troops aboard, said in the
  log — on a militia nobody holds as in a battle — and a compulsion lets them
  land and charges `COMPULSION_BREACH_DISSENT`.

Per contingent, not per side: an ally leading the attack does not decide
whether the player's own fleet joins it. Bots and reactions keep the rules
they had.

**The ground stop says when a world taken would rise** (`holdWarning`,
`holdAfterTaking` in `regard.ts`): what holding it down would need once a
conquest has set its regard to `CONQUEST_REGARD`, against the fleet over it.
Threx was stormed with one troop ashore and rose the same tick, unwarned
(bughunt 2026-12-09). Read-only, so nothing replays differently.

**A salvo needs something to hit** (journal version 42,
`BattleRules.strikeNeedsTarget`): a side with no hulls in the orbit is not
fired on, where an empty orbit was reported as a strike with "the defenders
lose 0".

### The battle screen

Phase 4 of `docs/design-2026-12-07-combat.md`. End Turn asks to fight, and
the turn stops at each battle the player commands. The screen
(`screenMode` `combat`) takes the stage and the top of the side panel until
the battle is settled:

- **`BattleStage`** draws both sides in their bands, the defence with the
  world behind it. While drawing up, each class of the player's is a button
  that moves it to the next band.
- **Each class is a sprite there** (`src/ui/art/units.ts`, `UnitSprite`): 48×24,
  one frame for every class, nosed toward the enemy. Plating is steel leaning
  toward the power's colour, with accents in the colour itself, and a blue
  power's canopies are amber so they do not vanish into its plating. The
  battleship carries a railgun turret and a low railgun forward, the torpedo
  boat its torpedoes on pylons, the lifter an open bay of soldiers over a
  lowered ramp, the freighter stacked containers, the listener a dish with its
  feed on an arm, the courier the officer's star. The row icons everywhere else
  are the same sprite averaged down to the row's size at the screen's own pixel
  density (`unitIcon`, `UnitIcon`, `HullIcon`), so a row and the stage show one
  ship. One-colour outlines traced from the sprites were tried first: five of
  the seven classes could not be told apart at 12px.
- **`BattlePanel`** asks for whatever the stop needs: the parley's terms, the
  opening, a round's posture, fire, reserve and withdrawal, or take or hold.
- **`src/ui/battlescreen.ts`** holds all of it as data, and is tested.

**Every ending is shown before the next battle.** A stop carries the player's
battles already settled that turn (`EngagementView.settled`), and each report
says which side the player commanded (`BattleReport.commanded`). The client
shows each once, and the last ones off the landed turn's briefing.

### Battles are reported, not just narrated

`resolveBattle` computed the seeded roll, both might modifiers, the powers the
2:1 break-off test compares, the retreat loss percentage, proportional
per-contingent losses, the dug-in garrison value and the assault total — and
flattened all of it into one sentence. The player saw *"Fleets engage over
Kalzir: Meridian loses 24, defenders lose 20"* and could not tell which phase
decided it, what the roll was, or what was left standing. `TurnReport.arrivals`
carried that prose and **the browser never read it at all**.

That got worse when war ethics gained mechanical force, because four doctrines
now change battles and none of them were observable. `src/domain/battle.ts`
defines a `BattleReport`; `resolveBattle` returns `{ note, report }`, so the log
keeps its prose and the UI gets the arithmetic. `doctrinesFired` names only the
doctrines that **changed** something — a crusading power never asked to retreat
does not appear.

An **order of battle** heads the expanded card: who brought what, as
`<ship> x N` and `<tracked gun> x N` for the garrison, with the same pairs again
under Losses. The numbers were already there, spread through the phase breakdown
as before/after pairs; this is the same information as a *shape*, so you can see
whether a landing failed because the fleet was spent or because the garrison was
simply too deep, without subtracting in your head.

The glyphs are inline SVG in `web/src/components/BattleIcons.tsx`, inheriting the
faction colour through `currentColor`. They took four passes, and the failures
are the point: at 18px only the *outline* survives, so a wedge hull with engine
pods read as a flat lozenge with two detached bars, a barrel on a round carriage
read as a lollipop (and its ring-wheel version as a magnifying glass — the
barrel looked like a handle), a bare triangle read as a play button, and vertical
fins read as a four-pointed star. What works is a silhouette whose outline is
already the object: swept wings make a dart rather than a cross, and tracks with
road wheels say "tracked vehicle" at any size. The wheels are holes cut with
`evenodd`, not shapes painted in the panel colour, so the glyph survives being
drawn on any background.

The block is a single column, not two. The side panel is ~310px wide whatever the
window is doing, so side-by-side truncated names to "Drajk Co…" — and a container
that narrow cannot be rescued by a viewport media query, because the viewport is
not what is narrow.

Shaped as an **engagement made of rounds**, each stamped with its turn, rather
than a flat record of one exchange. Combat resolves in a single tick today and
whether it should stay that way is unsettled, so if it later spans turns the
rounds append and `status` stays `'ongoing'` — schema and renderer unchanged. A
richer resolver changes the producer, not this.

Nothing is stored on `WorldState`: a report is derived from a tick that already
happened and the journal can regenerate it, so persisting it would be a second
source of truth. The cost is that `briefingFromState` has no battles on a
resumed campaign, which is what a resumed player had before anyway.

> Two things this caught immediately, both invisible in prose. The attacker's
> "before" was being read from the target system, where a fleet still in transit
> reads as zero — so the first version reported a fleet of **0** attacking.
> Rounds now carry per-round deltas, and a test asserts the last round's numbers
> equal what the board actually holds.

## Op vocabulary

Defined in `src/domain/ops.ts`. Two schemas, deliberately:

- **`ModelOpSchema`** — what a model may emit.
- **`OpSchema`** — the full set, including ops only the reducer originates.

| op | notes |
|---|---|
| `transfer_control` | **reducer-only** — absent from `ModelOpSchema` entirely |
| `cheat` | **menu-only** — accepted from the `cheat` source alone, in batches of nothing else; see "A cheat menu" |
| `adjust_disposition` | clamped to −100..100; self-disposition rejected. **The engine's** from journal version 28 (an accord's from 25 to 27) — a declaration writes `sway` or `gift`, a reaction or an accord `regard` or `gift` |
| `sway` | an influence check that worked moves how `whom` sees the actor, by `SWAY_BY_BAND` (3, 6, 10). The engine sizes it; nothing on another stat or a failure |
| `regard` | a reacting power's own view, or either party's in an accord, by a reason from a closed list priced in `REGARD_BECAUSE` (slight −4 … broken promise −12; deference +3 … aid +6). In an accord: once a direction, no warmth beside a treaty or without a deal, never aid |
| `gift` | credits given, which buy the receiver's regard at `GIFT_RATE` (20 a point, 10 at most) |
| `build_ships` | lay down hulls of a `hull` class at a world you hold (`systemId`, or your best): what this turn's yards have room for now, the rest paid now and queued at the run rate, aborted with its outlay lost if the world is lost. Before journal version 36, `programme: true` made a hidden yard programme |
| `suborn_crews` | turn `count` of another power's crews where they stand; presence and `subornLimit` |
| `scuttle_ships` | strike off hulls of your own at a world; the named class first |
| `adjust_fleet` | **reducer arithmetic** from journal version 23 — refused from a model batch with an actor. Floors at 0; `hull` picks the class the yards lay down |
| `adjust_ships` | **reducer arithmetic** from journal version 23, as `adjust_fleet`. Before it: `hull` picks the class — which to build, and which of *your own* to move; taking another power's is suborning, and spends their loss order |
| `adjust_credits` | floors at 0. **Not the model's** from journal version 25 — money is `pay` or `spend`; an accord keeps it only so old accords replay |
| `pay` | `factionId` pays `to` an `amount`, through the one money path. A declaration pays only out of the actor's treasury, held to the declaration's cap; an accord may name either party and is conserved and uncapped |
| `spend` | the actor's credits to nobody on the board — a bribe, a hire, materials |
| `set_doctrine` | 1–240 chars; may move `warEthic`/`tradeEthic` and retire lines, charged in dissent; actor's own faction only |
| `set_toll_policy` | who pays to cross your space; free, actor's own faction only. An accord may only **lift** a toll — adding one is `declared_only`. `forTurns` / `whileTreaty` make a lift temporary |
| `consume_asset` | spend, release or destroy a thing you hold; draws an instrument's `uses` or stuff's `quantity`. Never a promissory note, and from journal version 22 never a person |
| `relocate_asset` | a portable thing you hold, to another of your worlds through your own space |
| `decide_fate` | a person you hold: `interrogate` (a dossier), `release` (home), `execute`, or `relocate` between your own worlds through your own space |
| `play_note` | call in a promissory note you hold from another power; refused in war or when what it gives is already in force |
| `establish_obligation` | **extraction-only** — a favour owed; binds the debtor, always weak |
| `call_obligation` | holder only; `sign` a non-aggression pact, ceasefire or trade accord, or `support` an ultimatum of yours |
| `repudiate_obligation` | debtor only; priced like breaking a pact |
| `release_obligation` | holder lets the debtor off; declarable, and reachable from an accord as one side's price |
| `assign_obligation` | **extraction-only** — the holder sells a weak favour to the power across the table |
| `publish_dossier` | spend proof a watcher found: the subject loses standing with everyone |
| `blackmail` | spend proof a watcher found for a strong hook |
| `issue_ultimatum` | a public demand with a deadline; refused across a peace or a truce |
| `back_ultimatum` | a third power declares for a side |
| `concede_ultimatum` | the target gives way; also reachable from the target's own accord |
| `withdraw_ultimatum` | issuer only |
| `post_bounty` | your own credits into escrow against another power; trimmed to the treasury, topped up by posting again |
| `withdraw_bounty` | poster only; what is left comes back, the grievance stays. Never a merchants' bounty |
| `issue_order` | **the engine's** from journal version 25 — a model writes work as its own op (below). See Duration; optional `onComplete` payload, paid at issue. `force` is a count (drawn proportionally) or a named composition. `dark` runs a `commerce_raiding` order unowned — see "Running dark". A `fleet_movement` one jump between two worlds you hold, with no rival over the target, lands at once |
| `move` | ships of yours somewhere: `force`, `officers`, `breaks`. Becomes a `fleet_movement` |
| `fortify` · `raise_garrison` · `develop` | a world's ceiling, troops or value, by `magnitude`; each becomes its order and payload |
| `found_fixture` · `repair_fixture` | a fixture of a catalogue `kind` raised, or mended, on a world |
| `send_envoy` | court a world; two turns unless told otherwise |
| `blockade` · `raid` · `sweep` | interdiction and counter-intelligence on a world; `raid` takes `dark` |
| `cancel_order` | returns the unspent part of an `onComplete` payload |
| `interrupt_order` | rejected when the order is not interruptible; **somebody else's** order also needs ships at its origin or target |
| `extend_order` | rejected for movement |
| `accelerate_order` | spends credits, drops one Fibonacci bucket, min 1; rejected for movement |
| `form_treaty` | **extraction-only** — absent from `ModelOpSchema`; a treaty needs the other party's consent. `exclusive` forecloses another of that type with anyone else. A `coalition` must name `terms.against`; no other type may |
| `restructure_debt` | **extraction-only** — new terms need the creditor's agreement; keeps the id, the balance and the history |
| `establish_commitment` | optional `incomePerTurn`, trimmed to `MAX_COMMITMENT_INCOME`. A declared income is chartered on `systemId` (a world the power holds, else its richest) and pays at most a quarter of it |
| `dissolve_commitment` | returns the goodwill **and** charges `COMMITMENT_BREAKING_COST` with each bound party, and heat; onlookers only at three or more, and never the parties |
| `break_treaty` | a party only, and only a treaty still in force (journal version 24); priced in `acts.ts`. `factionId` names the breaker when it is not the actor — from an accord only |
| `establish_debt` | **extraction-only** — a principal that depletes; trimmed to `MAX_DEBT_PRINCIPAL` |
| `establish_loan` | **extraction-only** — a thing that comes back: hulls, credits or a portable asset. Never a world, never a fixture |
| `return_loan` | borrower only; the hulls really leave its stacks |
| `repudiate_loan` | borrower only; keeping it, priced like breaking a pact |
| `forgive_loan` | lender only; what was lent becomes the borrower's |
| `forgive_debt` | creditor only; writes off the balance and buys goodwill |
| `recruit_commander` | appoint an officer off your Lists — `officer` by name, or `school` for its first — to a world you hold, up to five. An action of its own |
| `recruit_agent` | take an operative off your Lists (`agent` by name, `agentClass`, or the first) onto the books at a world you hold, awaiting orders. An action of its own. Before version 22 a new face, and `fromAssetId` brought a captured one home |
| `recall_agent` | withdraw an operative of yours; from version 22 they go back on your Lists with their record |
| `deploy_agent` | send an operative already on the books on a mission; they travel three jumps a turn. `targetNotable` aims a seduction, a subversion or an assassination at a notable |
| `grant_stipend` · `revoke_stipend` | pay one of your estates 15 a turn, or stop; three grants an estate |
| `seat_estate` | appoint someone off your Lists (`notable`, or an `estate`'s first listed) to a seat on a world you hold; `office` picks governor or chancellor. An empty seat is filled; a full one's sitter goes back on the Lists |
| `propose_marriage` | marry a notable off your Lists into a world that answers to nobody, where they go to live; it accepts at a standing of 40 |
| `spawn_event` | |
| `log_narrative` | |

### Why `transfer_control` is reducer-only

Control of a system changes **only** when a `fleet_movement` order physically
arrives. This is enforced three times over: the op is not in the model's schema,
the reducer rejects it from a `'model'` source, and arrival resolution is the
sole caller. A model cannot talk itself into owning a system across the galaxy.
(A cession moves a world under a signature, and unrest can leave one to nobody —
see "The Rim moves on its own". Neither is reachable from a model either.)

Rejection codes: `unknown_op`, `schema_invalid`, `reducer_only`,
`unknown_faction`, `unknown_system`, `unknown_order`, `unknown_commitment`,
`unknown_treaty`, `unknown_agent`, `commitment_conflict`, `no_presence`,
`unreachable_target`, `missing_duration`, `insufficient_credits`,
`not_interruptible`, `illegal_value`, `doctrine_refusal`, `needs_consent`,
`declared_only`, `unknown_debt`, `unknown_loan`, `unknown_obligation`,
`unknown_demand`, `unknown_bounty`, `already_void`, `treaty_conflict`.

---

## Duration: two sources, strictly separate

### 1. Deterministic — fleet movement

Cost is **computed**, never estimated: one turn per jump on the shortest
hyperlane path (BFS, neighbours visited in sorted order so ties break
identically on replay). One jump inside the mover's own territory takes none —
it lands in the batch (`movesAtOnce`, journal version 23) — **once a batch**: a
move out of a world the same batch just landed on sails, or a chain of one-jump
moves crosses three jumps in a turn (`oneJumpOnce`, journal version 26). A move
from a world to itself is not a no-op: it is the assault from an orbit you
already hold, one turn.

If a model returns `durationTurns` for a `fleet_movement` order, it is
**discarded**, recomputed, and the discard is logged to `eventLog` and to the
returned notes.

### 2. Estimated — everything else

The model proposes a duration from **1, 2, 3, or 5** turns — Zod-enumerated, so
any other value is a schema rejection and a retry. Buckets coarsen as they
lengthen because estimate uncertainty grows with scope; there is no 4.

**Nothing takes longer than 5 turns.** A campaign runs for tens of turns, so a
21-turn programme was work whose result the player never lived to see — it read
as a dead end rather than a long game. The scale was rescaled rather than
truncated: 5 is now the ceiling that a shipyard or a capital-ship programme
occupies, not a shortened version of a longer scale.

The order's `type` **is** its duration category, so the two taxonomies cannot
drift apart. Categories: `courier`, `decree`, `political_maneuver`, `espionage`,
`counter_intelligence`, `blockade`, `treaty_ratification`, `garrison_raising`,
`fortification`, `refit`, `retooling`, `construction_infrastructure`,
`capital_ship_construction`, `industrial_conversion`.

**Anti-drift, in three parts:**

1. `prompts/duration-rubric.md` — anchored examples per bucket (1 = a courier
   run; 3 = raising a planetary garrison; 8 = building a shipyard; 21 =
   converting a sector's industrial base). Loaded into every prompt that
   estimates.
2. **Category floors enforced in code**, not in the prompt — `CATEGORY_FLOORS`
   in `src/domain/duration.ts`. Capital-ship construction cannot resolve as 1
   however the order is phrased. Clamping is **upward only**, and every clamp is
   logged (`kind: 'clamp'`) so the rubric can be tuned from real cases.
3. Estimates are set **once at issue time** and never re-rolled per turn.

A prompt can be argued out of its own rules; code cannot. That is why the floors
live in TypeScript.

**A ship programme's category is decided by its hull** (item 121,
`commissionCategory`). Three categories deliver `commission_ships`, at floors of
5, 2 and 3, and nothing said which a class wants: a playtest filed *"commission
two escorts"* as `capital_ship_construction` and waited five turns, while a
battleship filed as a `refit` was laid down in two — the capital floor phrased
around. A battleship is always capital ship construction; a lighter hull filed
there is re-filed as a `refit`; a lighter hull in `retooling` is a longer
programme chosen on purpose and stands. Re-filed and said, never re-estimated:
the new floor still clamps upward from what the model proposed. Pinned to
`JOURNAL_VERSION` **11** (`hullFilesTheOrder`), because `pt117_raw` holds exactly
the escorts that took five turns.

### Work is its own op

`docs/design-2026-10-17-intent-ops.md` §1, journal version 25. `issue_order`
carried fourteen categories, an optional payload and an estimated duration, and
the reducer read the act out of the combination. In the saved campaigns 31 of
the 111 non-movement orders that were not raids carried no payload and completed
doing nothing — courier runs, decrees, an envoy without a `court`, fortifications
that fortified nothing — and one envoy declaration staged a bare manoeuvre, a
fleet movement nobody asked for and a stipend.

So a model writes the work, and the reducer files it. `move`, `fortify`,
`raise_garrison`, `develop`, `found_fixture`, `repair_fixture`, `send_envoy`,
`blockade`, `raid`, `sweep`, and before journal version 36 `build_ships` with
`programme: true`. **One
conversion, `orderFor` in `ops.ts`**, turns each into the order it means — the
category, the payload, the default duration — and the reducer runs that through
the `issue_order` case unchanged, so every bound on an order (the floors, the
price, the presence a payload needs, the fog) holds for work by construction.
Every reader of a batch reads work through the same function: payload bounding,
the fog's public test, the covert test, the bots' treaty and standing filters.
`issue_order` left `ModelOpSchema` and is the engine's alone (`OP_PATHS`); the
bots write work too.

- **Every piece of work is its payload, so a failure starts nothing.** An order
  stripped of its payload ran its course doing nothing; work that failed is not
  begun and costs nothing, and a partial delivers half. A `move`, `blockade`,
  `raid` and `sweep` carry no payload and still go out on a failure — a failed
  attack must still be issued.
- **A duration is the kind's own** unless the model sets one: the category
  floor, and two turns for an envoy, because every envoy in the saves was
  estimated at two against a floor of one.
- **`label`, `onInterrupt`, `interruptible` and `visibility` stay** on every
  piece of work: models set a label on 112 of 132 orders, `partial` on 33 and a
  visibility on 19.
- **There is no work that does nothing.** A courier run, a decree, a bare
  manoeuvre and `espionage` left the model's vocabulary; an act with no
  mechanism is a `log_narrative`.
- **A yard programme takes berths** (`LegacyRules.programmeBerths`). It
  bypassed `yardCapacityFor` entirely — twelve hulls a programme, delivered in
  the tick outside `billConstruction`, any number at once. A programme now takes
  its tonnage from the declaration's berths when it starts, trimmed to what
  fits, and an open build in the same declaration gets what is left. From
  journal version 36 there are no programmes: see *"One way to build ships"*.

Measured: all saves replay byte-identically, the four harness boards do not
move, and the bots' twelve order shapes are work ops.

### 3. What a finished order does — `onComplete`

For most of this project's life, **completing an order changed nothing at all.**
Non-movement completion ran a `logEvent` and a report entry and stopped. Twelve
of the fifteen duration categories had no reader anywhere outside
`duration.ts`: `garrison_raising` raised no garrison, `fortification` fortified
nothing, `industrial_conversion` converted nothing. A probe ran four kinds of
work to completion and found strategic value, income and garrison identical to a
world where no order was ever issued — the garrison movement it *did* see was
passive `GARRISON_REGROWTH`, which is why the tests compare a payload against
**the same order without one** rather than against the starting state.

The consequence was that economic development was the one strategy in the game
with no mechanical existence, and `durationTurns` meant nothing for those twelve
categories: an effect had to be emitted up front (making the duration theatre)
or never land at all.

An order now carries an optional `onComplete` payload — `src/domain/development.ts`
for the bounds and pricing, `OrderEffectSchema` in `state.ts` for the shape:

| kind | does | allowed on |
|---|---|---|
| `develop_system` | +1–2 `strategicValue`, and at 7 the world **becomes a trade hub** | `construction_infrastructure`, `industrial_conversion`, `retooling` |
| `raise_garrison` | garrison up now, to the world's ceiling | `garrison_raising`, `fortification` |
| `fortify` | `garrisonMax` up — capacity regrowth can never add | `fortification`, `construction_infrastructure` |
| `commission_ships` | hulls of a named `hull` class delivered at the target on completion, priced by displacement | `capital_ship_construction`, `refit`, `retooling` |
| `found_fixture` | a fixture of a named `fixtureKind` raised on the world, if its ground supports it and its slot is free | `construction_infrastructure`, `industrial_conversion`, `retooling` |
| `repair_fixture` | sabotage damage taken off a fixture on a world you hold | `construction_infrastructure`, `industrial_conversion`, `retooling` |
| `court` | an envoy: the target world's standing with the sender up 5 a point plus its influence | `political_maneuver` |

The seven remaining categories carry **no** payload on purpose: `espionage`
lands as `deploy_agent`, `treaty_ratification` as `form_treaty`, and `blockade`
and `commerce_raiding` are read live off `pendingOrders` by `trade.ts` while they
run. A payload there would be a second mechanism competing with one that works.

#### What survives a change of hands

A programme can complete on a world its owner no longer holds, and
`applyOrderEffect` checks `stillOurs` in **all four** branches. What differs is
the policy, and the split is a rule rather than an accident:

| effect | when the world has changed hands |
|---|---|
| `develop_system` | **lands** — *"the works now serve whoever holds the world"* |
| `fortify` | **lands** — *"they defend whoever takes the world next"* |
| `found_fixture` | **lands**, held by whoever holds the world — a power that loses a world mid-build has built its conqueror a factory |
| `repair_fixture` | **lands** — the fixture is mended for whoever holds the world now |
| `raise_garrison` | **withheld** — the levy disperses |
| `commission_ships` | **withheld** — the yards were lost with the world and the hulls with them |

**Ground improvements stay where they were built; people and hulls do not.** A
wall does not care who is standing behind it, and a survey does not un-survey
itself — but a levy raised for one flag does not muster for the next, and a hull
still on the slipway belongs to whoever holds the slipway.

It was filed as an asymmetry to fix, on the reading that `commission_ships`
checked and `fortify` did not. Both check; only their answers differ, and the
answers are right. Written down here so it stays a decision.

#### Why this is not "the model rewrites state, on a delay"

A payload a model picks freely is a model choosing its own payoff. Four bounds,
all in code:

1. **The vocabulary is closed** — four kinds, all arithmetic on one system.
   Nothing here can transfer control or reach another faction.
2. **The category must permit the kind.** This is the link that did not exist:
   the order's type is already its duration category, so a development payload
   inherits a development category's floor and cannot land in one turn however
   the action is phrased. A `courier` run cannot develop a world.
3. **Magnitude is capped** per kind and over-asking is **trimmed with a note**,
   the same shape as `billConstruction`.
4. **It is paid for at issue time.** The treasury is debited when the order goes
   out, so a payoff cannot exceed what the faction could afford to commission,
   and an interrupted programme has real money sunk in it.

#### A fifth bound: the check that carried the payload

The four bounds above are all about *magnitude*, and none of them knows whether
the action worked — `applyOps` has never been told the check, so
`OUTCOME_GUIDANCE`'s "a failure emits the ops for what the attempt COST and NOT
the ops for the thing the player wanted" was a promise made in a prompt and
nowhere else. Seen live as Arkane: a `fortification` action failed its
`industry` check, the narrative said the walls stood exactly as thick as that
morning, and the batch contained the cost **and** the three-turn order, labelled
"(stalled)". That one was harmless only because it carried no payload. Measured
with one: a `develop_system +1` at sek-2, emitted in a batch the player was told
was a failure, crosses `HUB_THRESHOLD` five turns later and takes Meridian's net
from 309 to **519, permanently**, with zero rejections.

This is the combat leak running the other way — there the model fabricated
losses on a failure, here it banks gains on one — and the fix is the same shape.
`boundPayloadsToOutcome` is applied in `stageWithCorrection`, which knows the
band, **to the correction batch as well as the first**, since a retry that
re-emitted the payload would otherwise be the hole:

| band | payload |
|---|---|
| `critical_success` · `success` | untouched |
| `partial` | halved, floored, minimum 1 — "a reduced result and a bill" never enforced the reduced half |
| `failure` · `critical_failure` | stripped, with a note |

The **order itself is never dropped**, only its payload: a failed attack must
still be issued, which is the whole of the combat fix. And stripping happens
before the reducer prices the payload, so a stripped payload is never charged
for — the price exists to bound the payoff, and with no payoff there is nothing
to bound. Charging for a commission never placed would invent a cost the player
was never quoted; what a failed attempt costs is whatever the resolution call
emits for it.

A sixth guard closes a hole the value-based pricing below opened: the payload
requires the faction to **hold the target or have ships over it**, the same
presence line interdiction and suborning draw. Because the price is the *actor's*
marginal income, a development on a rival's world costs the floor — the actor
gains nothing from it — while the rival keeps the improvement. Presence makes
that unreachable rather than merely unwise.

Recalling your own order (`cancel_order`) returns the materials not yet cut
into, pro-rata — the same principle that brings a recalled fleet's ships home. An
`onInterrupt: 'partial'` refunds the unspent portion; `'cancel'` means the work
was destroyed rather than stood down, so the money is sunk and the note says so.

#### Development is priced from what it is worth, not per point

The first pricing attempt was a flat 80 credits per point of `strategicValue`,
reasoned from territory income: a point pays `INCOME_PER_STRATEGIC_POINT` (7) a
turn, so 80 is an eleven-turn payback. **That was wrong by a factor of
twenty-five**, because `strategicValue` also sets route volume and at
`HUB_THRESHOLD` a world *becomes a hub*, opening a lane to every other hub at
once. Measured on the seed, one point is worth:

```
drajk  ilv-7  3->4    +7/turn    an ordinary world, slightly better
ojjul   ilv-2  9->10  +13/turn    already a hub; more volume on its lanes
free   ark-4  6->7   +36/turn    becomes a hub, but a poorly connected one
merid  sek-2  6->7  +209/turn    becomes a hub in the middle of everything
```

A 30-turn reinvestment run at the flat price took Meridian's net from 283 to 952
for 1,120 credits of total spend — payback under two turns, and permanent.

`developmentCost` now computes the marginal income of the exact development
proposed, on the actual board, and charges `DEVELOPMENT_PAYBACK_TURNS` (12) of
it, floored at `MIN_DEVELOPMENT_COST`. Routes are pure and derived, so this is
ordinary arithmetic and replays exactly; it needs no per-case tuning constant,
the same way `subornLimit` and `successChance` need none. The same run now costs
7,968 credits over seven programmes, leaves the treasury behind a hoarding
control until about turn 25, and reaches its ceiling because `strategicValue`
caps at 10 per system — bounded, not exponential.

> **What the probe cannot model:** nobody attacks these bots. A power that spends
> twenty turns cash-poor to triple its income is taking a risk the harness has no
> way to price, the same caveat that makes it overstate the Nars' runaway.

Because pricing is nonlinear, affordability is walked down a point at a time
rather than divided — the second point of a development can cost many times the
first if it is the one that crosses into hub status.

---

## Turn loop

There are exactly **two kinds of action**: general actions, and diplomatic
chats. Both are *declared* while time is paused and both land on the **next
timestamp**. Time advances only on `:endturn`.

### Two actions a turn

`ACTION_POINTS_PER_TURN` is **2**, held on `Campaign` and reset by the same
thing that clears the staged batches. Without a limit there is no reason to ever
end a turn except to let orders tick, so a player could resolve a dozen actions
against a frozen board while every NPC waited politely.

Deliberately **not** in `WorldState`. It is a pacing rule about the player's
turn, not a fact about the galaxy: no faction has action points, nothing in the
reducer reads them, and putting them in state would push them through the
schema, every save file and every replay for no benefit. It is counted as
*declarations* rather than staged batches, because a correction pass stages a
second batch and a refusal stages one of its own — `stagedCount` would charge
two points for one order and a point for being told no.

Which outcomes spend one is the part that matters:

| outcome | spends |
|---|---|
| an ordinary action, however it rolls | yes |
| your institutions **refuse** it | **yes** — a free retry would let a player probe their own red lines all day |
| the arbiter rules it **inadmissible** | no — the world never let you attempt it |
| the arbiter **redirects** it to a channel | no — a redirect is not an act, and charging would make it feel like a penalty for asking |

The check runs before the arbitration call, so discovering you are out of turn
costs nothing. Diplomacy is unmetered: a channel already blocks the command line
and End Turn, which is its own pacing.

### Declaring (time paused)

1. Player types free text, or a `:`/`/` command.
2. **Resolution call** — rules + serialized state + action → `{narrative, ops}`.
3. Ops are **staged**, not applied. Rejections surface *now* (with one bounded
   correction call) so a malformed op can be fixed while there is still
   something to do about it.
4. NPCs stay silent. Nothing has happened yet.

### Landing (`:endturn`)

1. Every staged batch is applied to committed state, in declaration order, and
   journaled.
2. **Reaction call** — the powers the turn **involved**, three at most,
   respond **once**, to the whole settled turn rather than piecemeal to each
   action. Involved means named by the player's ops, or holding or standing
   over a world they reached (`involvedFactions`); it used to fill every seat
   from adjacency and strong feeling, so enemies the turn never reached
   answered it, and that was mostly noise. A power with no stake is played by
   its doctrine instead. Skipped entirely when nothing was staged
   (`committed.applied > 0`) or nobody was reached, so ending a turn to let
   orders tick costs **nothing at all** — which is what makes a long campaign
   affordable: a 27-turn playtest cost $6.77 because most of its turns were
   free. Each faction's
   prompt block contains only the orders **it can observe**, so long projects
   are worth hiding and worth raiding.
3. Income is paid to every faction, every pending order ticks, and whatever
   completes resolves. Orders started this turn therefore do not immediately
   progress.
4. **The briefing updates automatically** (`src/engine/briefing.ts`): treasury and
   net income, what completed, what is under way with a progress bar and ETA,
   what completes *next* turn, and any enemy project you can observe. The
   player should never have to go looking to discover that a shipyard is one
   turn from finishing — multi-turn work only lands as a decision if its state
   is in front of you when you decide. In the browser it is a persistent panel,
   not a line that scrolls away.

Arrivals are the only source of `transfer_control`. Resolution runs through
`resolveBattle`, which is deterministic — the only randomness is `rollD20(turn,
salt)`, so replay reproduces every engagement exactly.

### Battles are fought by coalitions, not duels

Landings are grouped **by target system**, so everything arriving at one world
in one turn fights a single battle rather than a queue of duels.

- **Sides.** Every faction landing this turn is an attacker and their forces
  add. The safe default on the other side: *anyone already present who is not
  attacking defends*, so an uncommitted third party's ships count for the
  defender rather than watching from orbit. A holder reinforcing its own world
  is not an invasion — those ships simply land.
- **Phase 1, the orbitals.** Coalition against defenders, with the best `might`
  modifier on each side, weighed in battleship-equivalents. A side outmatched
  2:1 breaks off and loses 10–35% of its **tonnage** getting clear — defenders
  scatter to their own nearest holdings, attackers fall back down each
  contingent's own path. Otherwise both sides trade losses, charged to each
  contingent as a fraction of what it brought, spent in loss order and
  redirected past the screen by whatever torpedo boats are firing. **A defending
  fleet that can still shoot means no landing is attempted at all** — a fleet
  with no combat weight cannot deny an orbit, and is destroyed where it lies.
- **Phase 2, the ground.** Only once the orbitals are clear, and fought by the
  troops the lift arm lands — a coalition with no transports wins the space over
  a world and takes nothing. Garrisons are dug-in ground troops and **cannot
  retreat**, so this is fought to a decision.
- **Spoils.** A world stormed goes to whoever put the **most troops ashore**,
  not to whoever brought the most ship — a partner who escorted the convoy and
  landed nobody has not taken the world. One walked into unopposed goes to the
  largest tonnage, since nobody landed anything. Ties break on faction id.
  Junior partners' ships stay in orbit, which leaves the world contested and
  splits its income.

**Unaligned is not undefended.** The seed gives neutral worlds garrisons of
2–5, and they fight a landing exactly as a faction's world would. An earlier
version skipped the ground phase whenever `controllerFactionId` was null, which
made every neutral in the galaxy a free pickup *and* handed the conqueror the
militia it had never fought. A world with nobody in orbit and nobody on the
ground is the only thing taken unopposed.

### Two states

| | |
|---|---|
| `campaign.committed` | the journal's truth; only `commitTurn`, `commit` and `tick` advance it |
| `campaign.state` | committed **plus staged** — what the UI draws and what prompts read |

The preview exists so that declaring two actions in one turn cannot spend the
same credits twice, and so the player sees the consequence of a declaration
immediately. Because `applyOps` is pure, replaying the staged batches against
committed state at commit time reproduces the preview exactly — asserted in
`tests/replay.test.ts`.

Staged actions are deliberately **not** in the journal. They travel in the
session snapshot the browser holds, and in a save file's `session.json`, so a
reload or a save mid-turn keeps them. `:staged` lists them and `:discard`
clears them.

### Discard withdraws an order, never an attempt

Discard used to drop a batch and rebuild the preview from committed state, which
**refunded everything the declaration cost while the action point stayed
spent**. Measured: credits 3400 → 3600 and dissent 8 → 0 after a discard. So a
bad roll was free to erase, and so was a refusal — the free probing of your own
red lines that charging a point for a refusal exists to prevent.

`StagedBatch.binding` names why a batch cannot be withdrawn:

| binding | what it is |
|---|---|
| `rolled` | the dice were thrown; keeping the good bands and discarding the bad ones is a reroll |
| `refused` | a refusal *is* its charge, with no order inside to withdraw |
| `charge` | an objection priced on an accord, which stands even if the accord goes |
| `record` | an engine row such as the arbiter's ruling — every `engine` batch |
| `attached` | part of an accord's `group` — the other power's charge for signing it — withdrawn with the accord and never alone |

What stays withdrawable is an **accord**: unrolled, and still the player's to
walk away from before the turn lands. Its objection charge is a separate batch
and stays. Withdrawing it writes a `record` line into the conversation it came
from, so the other power does not go on believing in it. The panel hides the × on a binding row and says why, and "withdraw
all" appears only when something can go — a button that could only ever leave
the list untouched reads as broken.

---

## Diplomacy

`/talk <faction>` opens a persistent channel with its own message history and a
persona prompt built from that faction's doctrine, disposition and position.
Past transcripts are replayed into the persona, so factions remember.

**The hard boundary:** chat does not advance the turn and emits **no ops**. The
diplomacy schema has no `ops` field at all — the boundary is structural, not an
instruction a model could be talked out of.

**A faction can ask to talk.** `openChannel` is set in exactly one place,
reachable only from a player POST, so for most of this project's life **only one
of the five powers could ever start a conversation** — a complete consent
mechanism that four of the powers it exists to bind could not invoke.

A reaction may now carry an `approach`: an opening line and the subject. It is
an **invitation, not a channel**. It appears in the turn the player has just
ended, when they cannot act anyway, and they open the channel themselves if they
want it — because a channel disables the command line and End Turn, so opening
one unbidden would hijack a turn the player did not choose to spend. It rides on
the reaction rather than costing a call of its own: the NPC is already speaking
at exactly the right moment, and asking separately would pay twice for one
thought.

### Consent is a recorded position, not an inference

`DiplomacyReplySchema` was `{ reply: string }`, so a counterparty's consent
existed only as prose — and `extractAgreements` both **read** the transcript and
**asserted** what was in it, with nothing comparing the two. A playtest moved
three worlds, one of them the map's greatest junction, off a conversation whose
counterparty had said *"Oridin, no — garrison standing, no world changes
hands"*; two of the three were never asked for at all.

**Another interpreter cannot close that.** A checker shown the transcript plus a
plausible reading is handed the conclusion and asked to agree with it — the
exact confirmation bias `verifyBreachRelevance` is shaped to avoid, and personas
are measurably agreeable under pressure besides. Adding a pass cannot fix a
missing record.

So the record is made instead. A reply carries `concessions` alongside its
prose: what **this** power is giving up, stated forward as it speaks, with its
own sheet and state loaded. Not ops — the "chat emits no ops" boundary is
unchanged, and `/endtalk` still does the work. `groundInConcessions` is the
enforcement half, and extraction stops being a judge and becomes a **matcher**:
the same split as `classifyPrinciple`, where the model names the line and code
does the lookup.

Three properties follow, and each answers something a checker could not:

- **The power conceding resolves its own vague words.** *"The Sennex lane is
  yours"* names no system, and nothing downstream can turn that into ids without
  guessing — but the power saying it knows what it holds and what it meant. So
  `systems` is resolved at the moment of the offer.
- **Only terms that cost the counterparty are grounded.** Giving your own world
  away, paying your own credits, taking on your own debt binds nobody else, and
  requiring a record there would turn every one-sided concession into a dead
  promise — the exact bug class this exists to end.
- **It is recorded per MESSAGE, not at `/endtalk`.** That is what makes the open
  `kind` vocabulary safe rather than reckless: a term the persona wrote down too
  generously is on screen while the conversation is still open, so either party
  can strike it before it binds. `retractions` do that in character — *"my clerk
  had Oridin in the draft; he had heard the lane and written the world"* — so a
  misreading reads as a translation failure between two powers, which is what it
  is in the fiction, rather than as the machine correcting itself in front of
  the player. An error the game can narrate costs nothing.

**A red line is flagged where it is approached, not at signature.** The same
per-message pass appraises the player's own concessions through
`appraiseAgreement`, so a line lands as a visible blocker in the turn the player
walks toward it. It still refuses the whole accord if it is standing when the
channel closes — a deal that needs you to cross a red line is no deal — but
there is now a conversation left in which to steer around it, where before the
whole negotiation was lost after both sides had said yes. A blocker goes through
the relevance check first, and goes when the concession it stands on is
retracted (playtest 2026-10-18: a payment made *for* open lanes was blocked by
"will not close a lane", and a retracted handover still refused the accord).
A line code reads off the accord's acts (`lineReadByCode`) raises no blocker:
the Vigil paying rent for hired hulls was ruled "being bought", and the whole
accord refused (bughunt 2026-10-29).

What this does **not** establish: a persona that records a concession
contradicting its own prose is still possible. But that is a contradiction
inside one message, on screen, in the turn it happens — which is the difference
between a bug you can find and the one this replaced.

On `/endtalk`, a **separate extraction call** reads the transcript and says
which recorded concessions were agreed; the engine builds every transfer they
name from the record, and extraction writes only the terms that have no field
(see *"What code knows, code decides"* §2–3). It is the **only** pass that may emit
`form_treaty`: a treaty binds a power that is not the actor, and a transcript is
the only place that power's consent exists. A treaty asked for as an ordinary
declared action is redirected here rather than rolled for. An NPC may promise anything in dialogue; only the
extraction pass produces ops. Those ops are **staged like any other action**, so
a treaty lands on the same timestamp as everything else declared this turn
rather than jumping the queue. Transcripts live beside the journal, not inside
world state — they are conversation history, not world facts.

Extraction is deliberately conservative: a rejected offer, an unanswered offer,
and a conditional promise all produce nothing. Deception still counts as agreed
— betrayal is a later move, not a reason to void the deal.

---

## Prompts

Versioned `.md` files under `prompts/`, never inline strings, so a prompt change
is a reviewable diff that can be replayed against a recorded campaign.

| File | Used by |
|---|---|
| `resolution.md` | resolving player actions |
| `reaction.md` | NPC responses |
| `diplomacy-persona.md` | in-channel dialogue (emits no ops) |
| `extraction.md` | turning a transcript into ops |
| `duration-rubric.md` | appended to every prompt that estimates duration |
| `advisor.md` | the counsellor at the leader's shoulder |
| `event-flavour.md` | the line a random event is dressed in, after the fact |
| `reconcile.md` | a story rewritten to what landed, when the two differ |
| `flavor.md` | Haiku-tier colour text |

### Prompt contract

Every state-changing call returns:

```jsonc
{ "narrative": "2-4 sentences", "ops": [ /* ModelOpSchema */ ] }
```

Reactions wrap this as `{ "reactions": [{ "factionId", "narrative", "ops" }] }`.

Three layers of defence against malformed output:

1. **The schema is in the prompt.** `z.toJSONSchema(..., { io: 'input' })` is
   inlined into the system prompt, and the user message ends by repeating that
   the answer is the object alone. Nothing enforces it while the model writes.
2. **A lenient read.** `readReply` takes the first JSON object in the reply —
   out of a fence, or after prose that told the story first — and, only when the
   strict parse fails, `dropNulls` reads `null` as absent and `trimToLimits`
   cuts text to its cap and drops an op that sends no ships. Each is recorded on
   the trace as `normalized`, so what the transport is leaning on stays visible.
3. **Zod re-validation** with up to **2 retries**, feeding the exact validation
   error back into the prompt. Only this layer catches semantic problems — an
   unknown faction id, a duration off the scale — that no JSON schema can
   express.

**This used to be structured output** (`outputFormat: { type: 'json_schema' }`),
which enforces shape at generation time and returns through an end-turn tool —
a second agentic round trip that re-sends the whole context. It was traded away
on measurement, not on principle (`docs/todo.md` 117). The same ten-turn script
both ways, after every model-facing schema was made to accept every honest
answer:

| | structured | raw JSON |
|---|---|---|
| retries | appraisal 12%, reaction 7%, resolution 5% | **none, in any call kind** |
| schema misses the SDK retried inside a call | 84 | 0 |
| declared action p50 | 44.6s | **15.8s** |
| end of turn p50 | 16.3s | 10.7s |
| cost | $7.11 | **$4.90** |
| accords closed | 3 treaties, 1 commitment | the same |

The rule was fixed before the run: raw becomes the default if no call kind fails
outright and none retries more than ten points above structured. The run before
this one failed it — resolution +14, extraction +25, diplomacy +13 — and every
failure was a reply the game could not *read* rather than one it disagreed
with: prose before the object, a fence, `null` for "none", a note ten characters
over its cap, a fleet sent with `force: 0`. Layer 2 exists because of that run.
`PAXGALACTICA_RAW_JSON=0` restores structured output, for comparison runs.

---

## Model routing

`src/model/router.ts` is the only place tiering lives. One edit changes it. The
table below is the subscription's (`TIERS`); the keyed providers use the same
`ROUTES` with their own tables beside it — see "Paying with a key".

| Call | Tier | Model |
|---|---|---|
| resolution, reaction, diplomacy, extraction, advisor | `reasoning` | `claude-sonnet-5` |
| breach relevance | `flavor` | `claude-haiku-4-5-20251001` |
| event flavour | `flavor` | `claude-haiku-4-5-20251001` |
| reconcile | `flavor` | `claude-haiku-4-5-20251001` |
| flavour text | `flavor` | `claude-haiku-4-5-20251001` |

Every call is single-shot JSON with `tools: []` and `settingSources: []`, so no
agentic loop runs and the developer's own `CLAUDE.md`/settings never leak into
campaign output.

### Why `maxTurns` is not 1

Under `outputFormat: json_schema` the SDK returns the result through an
**end-turn tool** — a `tool_use`/`tool_result` carrier — and that costs an
agentic round trip of its own. A budget of 1 leaves no room for the model to
write anything before the carrier, so calls die with *"Reached maximum number of
turns (1)"*; in practice this fired constantly during diplomacy, where replies
are longest. Raw JSON answers in one turn, but the budget is kept for
`PAXGALACTICA_RAW_JSON=0`, where it is still needed. The tiers allow 6 (reasoning) and 4 (flavour). Nothing can run away,
because `tools: []` means no real tools exist.

Transient failures — turn-budget overruns, overload, a dropped stream — consume
the same retry budget as a schema violation. Only `NotLoggedInError` is fatal on
the first attempt, since retrying it cannot help.

---

## Campaign archives

A campaign can be exported from the browser as a single `.tar.gz` and resumed
from a terminal on any machine:

```bash
pnpm resume ~/Downloads/mycampaign-2026-08-09-14-02.tar.gz
```

That verifies the archive, installs it into `saves/`, and starts the server
with the campaign already loaded — the round trip is one command, not a save
file to hand-place.

| | |
|---|---|
| UI | a **Save** button in the topbar, plus `:save`; **Load a save file** on the title screen |
| CLI | `pnpm resume <file>` · `--as <name>` · `--no-serve` · `--inspect` |
| HTTP | `POST /api/campaign/export` · `POST /api/campaign/import` |

**Contents** — `manifest.json` (name, turn, player, export time, format
version), `campaign.json` (the same save file the game already writes),
`session.json` when there is a turn in progress, and a `README.txt` so the file
explains itself without the game.

**The archive is transport, not a second source of truth.** Inside is the
journal, and the journal is the campaign. That is what makes an archive
*verifiable*: `unpackCampaign` replays it from turn 0 before anything is
written, so a corrupt file is refused rather than landing half-adopted. Every
failure is a sentence written for someone holding a file they hope is a save —
"that file is not gzip-compressed", not a stack trace.

**The turn in progress rides beside the journal, never in it.** `session.json`
carries the staged declarations, action points spent, an open channel and the
briefing (`TurnInProgressSchema`), so a game saved mid-turn opens mid-turn.
`campaign.json` stays committed-only, which is what `pnpm resume` and replay
read; an archive written before `session.json` existed loads as the start of
its turn, and one whose `session.json` does not parse loads the same way rather
than being refused, because the journal is the campaign.

`src/engine/tar.ts` is a hand-rolled ustar reader/writer, about 120 lines. The
alternative was a dependency in the trust path of a file the user is invited to
hand back to the game, for a slice of the format that is genuinely small. It is
verified against system `tar`, and the reader rejects `..` in a path even
though it only ever returns entries in memory.

---

## Balancing: doctrine bots, not spreadsheets

`src/balance.ts` plays five bots — one per faction, each following its declared
doctrine as literally as the mechanics allow — against the real reducer with no
model calls. `pnpm balance 30` prints income, territory and standing over time.

Balancing against turn-0 ledgers was measuring the opening position rather than
the game. What matters is whether a doctrine *pays when played*, and the
harness caught four things staring at ledgers never would:

- **Raiding earned Drajk exactly 0 over thirty turns.** Raiding required ships
  *in* the target, so the poorest power could only prey on powers it had
  already beaten in orbit — the precise inversion of what commerce raiding is
  for. Raids now run from one jump out; blockades still have to sit on the
  system. That distinction is the fix.
- **Every bot ground down to a net of ~0 with a huge fleet**, because they
  bought hulls whenever they could afford to. That was the bots being stupid,
  but it hid the economy completely. They now buy toward a fleet their income
  carries.
- **The extortionist ran away** — 302/turn and an untouchable treasury —
  because tolling cost it nothing politically. `TOLL_RESENTMENT` now bleeds
  disposition with every power it taxes, so the Combine gets rich and everyone
  it squeezes gradually decides something should be done about it.
- **`ENDPOINT_SHARE` was the real lever, not `TOLL_RATE`.** Sweeping both over
  played 30-turn runs, the toll rate barely moved anything (it is ~20 credits
  of a 280 lane income); shifting value from transit hops to hub endpoints
  spread it over eight hubs held 2/2/2/1/1 instead of concentrating it on the
  Ilvenn spine.

`tests/balance.test.ts` asserts the properties rather than the numbers —
nobody eliminated, nobody holding half the map, trade between 20% and 50% of
income, and each doctrine's signature mechanic actually earning something.
Loose bounds on purpose: a tight assertion on a balance number is a test people
learn to ignore.

**What the harness cannot model:** the bots read disposition now — see *"a
doctrine is not blind, either"* — to choose between targets, to refuse one they
are on good terms with, to trade goods, to let a quiet war end and to sue for
peace in a war they cannot carry. They sign coalitions too (see *"Allies
answer"*), but on this board no pair that qualifies ever forms. The Nars still
finish hated by everyone, and the powers that hate them are never warm enough
with each other to bind, so the harness still overstates their runaway.

It also runs the bots through `proposeFor` rather than calling them raw, which is
the path `endTurn` takes. That is not a detail: calling `BOTS[id]` directly
skipped every post-filter, so the harness was the one place `honourTreaties` had
never executed in thirty turns of play.

---

## Composition: does the mix decide anything?

`src/fleetlab.ts`. `balance.ts` asks whether a *doctrine* pays, across a whole
galaxy. This asks a narrower question the same way: **at equal credits, which
composition wins?** Every attacker mix against every defender mix, over four
garrisons, five rolls and three holder doctrines — 73,500 battles in 18 seconds
through the real reducer, on a two-system arena with the galaxy stripped out
(6.6ms a battle becomes 0.3ms).

It exists because the question kept being answered with one-off scripts, and a
one-off script answered it **wrong three times running**: once from a single
seeded roll, once from a single defender — the Vigil, whose `crusading` makes it
the one doctrine where a screen is decisive — and once from a control that was
equal in tonnage while being unequal in fighting weight. Three dimensions are
swept for exactly that reason, each having already flipped a conclusion.

**An attacker needs local superiority or the question is not well posed.** At
equal credits the defender holds essentially every battle and no composition can
be told from another; the default is 3,600 against 1,200 plus a garrison.

The measured answer is that composition decides **both sides**, but by a very
different margin:

| side | best fleet | rate | margin over the best 1–2 class fleet |
|---|---|---|---|
| attacker | `battleship:12 escort:24 torpedo_boat:48 lifter:16` | 54% | **+1.6 points** |
| defender | `battleship:9 escort:6 lifter:10` | 85% | **+1.4 points** |

> **Both margins narrowed when the exchange stopped rounding losses up**, and
> the attacker's side moved a long way: it read `escort:24 torpedo_boat:72
> lifter:16` at **64%** with a **10.4**-point margin while `Math.ceil` stood.
> That figure was inflated by the bug rather than measuring the classes — the
> rounding fell on the DEFENDER too, destroying it faster than its weight
> deserved, and an attacker's whole case is how much defence it removes. What
> survives is the property the harness exists to test: the best fleet on both
> sides still carries three or four classes, a no-lift fleet still takes
> nothing (`no_lift` 59–75%), and the two failure modes that make the mix a
> decision are both still on the board. `pnpm balance 30` is unmoved at
> 3/6/5/4/4, so the campaign-level board did not follow the arena.

A line-heavy attacker fails by losing its transports (`no_lift`); a screen-heavy
one fails by never clearing the orbit (`no_landing`). Two failure modes of
different kinds is what makes the mix a decision rather than a ratio to solve
once, and a test pins it.

**The defender's half was reported as a pure battle line for most of this
project, and that was an artefact of the grid rather than a result.** Lift was
derived from the rest of the composition, so every fleet in the sweep carried
enough of it to saturate the effect — `no_lift` was 0.0% in every single row,
which is the tell. With lift on its own axis the rule that explains the
attacker's side explains the defender's too: **a screen pays exactly when it
protects something whose loss is not measured in weight.** A lifter has
essentially no orbital weight, so losing one costs no fighting power and costs
the objective — on defence, the garrison it would have become in the lift phase.
The margin is thin because a defender's second objective is smaller than an
attacker's, not because it has none.

## Deterministic replay

`src/engine/journal.ts` records every op batch and every tick. `replay()`
rebuilds state from turn 0 by re-running the reducer — **no model calls**.

`Campaign.verifyReplay()` compares live state against replayed state and is
asserted in the test suite. This is what makes prompt changes evaluable: run the
same journal before and after a prompt edit and compare the worlds produced.

**It compares canonical forms.** `replay` returns its world through
`WorldStateSchema.parse`, which writes every object's keys in schema order,
while the live world keeps whatever order the reducer's literal used — so an
operative built as `{ id, name, ownerFactionId, … }` compared unequal to the
same operative replayed as `{ id, ownerFactionId, …, name }`, and **every
campaign with a live operative failed the check while holding an identical
world**. The live side is parsed too now. Records are untouched by the parse —
`z.record` keeps insertion order — so the stack-order defect `normaliseStack`
closed is still caught.

Determinism depends on three things, all tested:

- Order ids derive from turn + sequence, never a clock or RNG.
- BFS visits neighbours in sorted order.
- Arrival combat is arithmetic, not chance.

---

## Architecture: server and browser

```
browser (web/)                    server (src/server/)            engine
─────────────────                 ────────────────────            ──────
React + Vite          ──POST──▶   handleStateless             ──▶  Campaign
  renders state       session +     restore GameSession            applyOps
  posts intents       intent        dispatch(method,path,body)     tickTurn
  holds the session               ├─ model calls (src/model/)
  (IndexedDB)         ◀─NDJSON─   progress… state… result, session'
```

**The client renders and posts intents; it never computes game state.** The
reducer is the only thing allowed to, and it lives server-side.

### The server is stateless; the browser holds the campaign

`src/server/stateless.ts`. The server used to keep one `GameSession` for the
life of the process, which cannot survive Cloud Run: instances are disposable
and consecutive requests land wherever they land. Now every request carries a
`SessionSnapshot` — the save file, the committed world, the staged batches,
action points spent, the open channel and the last briefing — and the server
rebuilds a session from it, runs the route through the same `dispatch` as
always, and streams the next snapshot back. `GameSession` and the engine are
unchanged; only where they get their state from moved. See `docs/cloud-run.md`.

- **Cheating is not a concern, by decision.** The browser can edit what it
  sends, and it holds the unredacted world. This is a single-player game played
  for fun; the fog stops a player seeing rivals by *playing*, not by opening
  devtools.
- **`committed` rides along so a request need not replay** (~300ms at turn
  100). It is trusted only from the build that wrote it (`BUILD_ID`, Cloud
  Run's `K_REVISION`, or the server's start time locally); any other build
  replays the journal, because a new revision may have changed the rules.
- **One response, streamed.** Progress, reactions and state pushes go out as
  NDJSON lines on the POST that caused them, then `result`, then `session` —
  last, because it can trail the result by the event-flavour call. A separate
  SSE connection cannot work when it and the POST may be on different
  instances.
- **Gzip both ways.** The browser compresses requests with the built-in
  `CompressionStream`; the server gzips the stream when accepted. Measured:
  ~20 KB a request at turn 3, ~37 KB for a state push at turn 100.
- **The client runs one call at a time** (`web/src/api.ts`), because each sends
  the snapshot the previous one returned; two in flight would fork the
  campaign. That replaced the server's busy guard.
- **A save file is the campaign archive**, now with an optional `session.json`
  beside the journal, so a game saved mid-turn opens mid-turn. `pnpm resume`
  ignores it. The current session is also kept in IndexedDB, so a reload
  resumes.

### Why the split falls where it does

`src/model/` **must** stay on the server: it spawns the Claude Code binary and
injects a subscription OAuth token. That token never reaches the browser, is
never embedded in client JavaScript, and is never served as a file.

`src/domain/` is pure and shared. The browser imports it directly — the same
`applyOps`-adjacent helpers (`ledgerFor`, `systemIncome`, `effectiveStats`,
`treatiesFor`) that the server uses to compute state are used by the client to
*display* it, so the two can never disagree about what a number means.

### The contract

`src/api/contract.ts` is Zod-first and imported by both sides, so there is
exactly one definition of every message. A drift becomes a type error rather
than an undefined field three components deep. Domain schemas are imported,
never restated: if `WorldState` gains a field, it appears in the contract
automatically.

| route | purpose |
|---|---|
| `POST /api/campaign` | the whole `CampaignView`; **409 `no_campaign`** with no session |
| `POST /api/campaign/new` · `/resume` | start, or load from this server's `saves/` |
| `POST /api/campaign/export` · `/import` | write a save file / read one back |
| `GET /api/factions` | playable powers + saved campaigns — the one route with no session |
| `POST /api/action` | declare — resolves now, lands on `:endturn` |
| `POST /api/advisor` | ask your own counsellor; costs an action point |
| `POST /api/endturn` | commit, react, tick |
| `POST /api/staged/discard` | all, or one by `index` |
| `POST /api/talk/:id` · `/api/endtalk/:id` | dialogue, then extraction |

Every route but `/api/factions` is a POST whose body is `{ session, body }`
(`RequestEnvelopeSchema`) and whose answer is an NDJSON stream
(`StreamLineSchema`).

### Server rules

- **Binds to 127.0.0.1 by default.** This process spends real money and has
  no authentication. `PAXGALACTICA_HOST=0.0.0.0` opens it — the container image
  sets that — and auth is deliberately deferred.
- **No CORS headers**, deliberately. A permissive policy would let any page in
  the browser drive a game that costs money.
- **No campaign in the process.** Each request builds its own `GameSession`
  from the snapshot it carries, so any number of players and instances can
  share one server. `PAXGALACTICA_STORE=memory` stops it mirroring saves to
  `saves/`, for a container whose disk is RAM.
- **The busy guard is per request now**, and ordering is the client's job: it
  queues its own calls.
- **`dispatch(method, path, body)` is the testable seam** — no `req`/`res`, so
  the whole API is exercised without binding a port.
- Path traversal is blocked in three places: campaign names, faction ids in
  URLs, and static file paths.
- **`serveStatic` answers `HEAD` as well as `GET`.** It didn't for the whole
  life of the server — the caller only reached it on `method === 'GET'`, so a
  `HEAD` for any built asset (a bundle chunk, a portrait, one of the outcome
  images) fell through to the API router and came back a JSON 404 instead of
  the file's real headers. HEAD is the standard way to validate a cached
  resource, and some browsers and extensions send one ahead of an `<img>` GET,
  so a file that loaded fine on GET could still read as a broken image. Found
  by chasing a live report of exactly that against `negotiation.jpeg`. Fixed by
  writing the same headers and skipping only the body.

### The event log is the biggest thing in a campaign

443 entries in 12 turns on a real save — ~37 a turn — and **89KB of a 146KB
state, 61% of the world**. Two consequences, both fixed and both cheap:

- **It was shipped whole on every state push.** `pushState()` has eight call
  sites — every action, every end-turn, every message in a channel — so ~220KB
  of history the client already held was re-sent several times a turn.
  `CampaignView` now carries `eventLogFrom`/`eventLogTotal`: a full read sends
  everything, a push sends the last `LOG_PUSH_TAIL` entries, and `spliceLog`
  reassembles on the client so every consumer still sees a complete log. An
  index is a sound cursor because the visible log is **append-only and
  order-stable** — `visibleTo` is fixed per entry — so no sequence number and no
  schema change. Measured: the pushed payload is flat at 77KB where it was 238KB
  at turn 90 and unbounded.
- **It was deep-cloned on every batch.** `clone` is
  `JSON.parse(JSON.stringify(state))`, and the log is the majority of what it
  copies — while being the one part of the world a batch can only *add* to:
  every writer goes through `logEvent`, which pushes, and nothing edits an entry
  once it exists. `cloneState` copies the array (a push must not reach the
  caller's world) and **shares the entries**. Measured at a 90-turn log,
  `applyOps` goes from 1.372ms to 0.263ms. A test asserts the invariant rather
  than the timing: mutate an entry in the returned world and the input must be
  unchanged, which fails the moment somebody starts editing an entry in place.
- **It was drawn whole on every render**, and `[...shown].reverse()` copied the
  entire array to display twenty entries. `digestLog` slices before reversing.

`src/ui/logview.ts` holds both, pure and tested, for the same reason `layout.ts`
and `portrait.ts` are: there is no DOM in the suite, so logic living inside a
component is logic nothing checks.

> Fixing the first found that `view()` had gone through `observeOrders` alone
> for its whole life: `pendingOrders` was redacted and the log beside it was
> not, while `intel.ts` says an `intel` entry is private *because* "the event
> log is shipped to the browser whole". `worldAsSeenBy` does both halves and had
> no caller outside the tests. Fog is a property of the whole payload, which is
> the lesson that module already records — and it was still only half applied.

### Browser client

`web/`, built by Vite to `dist/web`, which the server serves when present.

- **Map** — SVG, from `src/ui/layout.ts`. That module returns a unit-width
  space (`x` 0–1, `y` 0–`aspect`) so the geometry is testable without a DOM.
  Lanes inside one power's territory take its colour; borders stay grey. Zoom,
  pan, click-to-select, hover tooltips, sector filter, fleets drawn along their
  path with an ETA.
  `MIN_ASPECT`/`MAX_ASPECT` stop a nearly-collinear sector (the Ilvenn Fringe)
  collapsing to a hairline or a tall one becoming a column.
- **Fleets** — every hull by system, with a section for the rows that matter
  most: worlds where presence and ownership differ. Presence is not ownership
  here — a fleet parked in a neutral or rival system collects income, contests
  it, blockades lanes and can suborn crews without owning anything — and
  nothing else in the UI answered "where are my ships, and whose are sitting on
  mine". Hulls in a system their owner does not hold are marked `*`.
  (Class is `.fleet-panel`, not `.fleets` — the SVG map layer already owns that.)
- **Panels** — Factions (a portrait thumbnail ringed in the faction's colour,
  stat bars, ethics, disposition, `talk`), System (ships and income *per
  faction*, **operatives here**, lanes, orders), **Command** (who takes each
  power's next battle), **Agents** (the network — see below), Orders
  (progress + ETA), Treaties (terms, turn limits, wars), Log (filterable — `rejection`
  and `clamp` entries are debugging gold, so they are filterable rather than
  hidden).

  **Command is its own tab because it was confusing as a line in Factions.** An
  officer began as a line under each faction's ethics chips, and *"fights a
  point harder, everywhere"* sitting directly beneath `expansionist` and
  `free trade` reads as another doctrine — a claim about what the power **is**,
  which is exactly what the chips above it are for. It is not: it is a fact
  about a fleet, and about a person who may not be there next turn. Placed
  beside Fleets rather than beside Factions for the same reason, and the roster
  is the other half of it — a faction row has space for one line, and the
  interesting thing about a commander is the record: engagements fought, when
  they were appointed, and who came before them.

  **Agents is its own tab for the same reason Command is.** Operatives were
  listed flat under the treaties and per world on the System tab. Neither
  showed how many slots were in use, which were still travelling, which stood
  idle on the books, or that one of yours was a prisoner somebody could ransom
  back. The tab now sorts them (`agentRoster` in `src/ui/agentroster.ts`):
  - **yours, by state:** at work, on the way, awaiting orders, and caught,
    with the power holding a caught one and where;
  - **rivals' operatives you have discovered**, by owner;
  - **your counter-intelligence sweeps**;
  - **slots in use:** read from the served effective guile, for the reason
    `CampaignView.effective` exists, with the upkeep they cost.

  Recruiting, and giving orders to an idle operative, put a sentence on the
  command line rather than acting, since each is an action the arbiter rules
  on. The list left the Treaties tab, so each operative appears in one place;
  the System tab keeps its per-world list.

  **Court is its own tab** (`courtView` in `src/ui/court.ts`): each estate's
  favour as a bar, the stat it moves, its seats against a fair share, grants
  and drift; the seats costing you; marriages, who lives at whose court as a
  ward, and the worlds that would take a match; who of yours is held and whom
  you hold. **Lists is the tab beside it**: the empty seats on your worlds,
  each with an appoint button per estate (the ground's starred), and every
  estate's notables waiting. The System tab shows a world's seats as
  *Governor:* and *Chancellor:* — *None* when empty, with an appoint button —
  and the briefing's **Court** group says when a seat stands empty. The Lists
  tab toggles to **Officers**: one of each school waiting, new (a commission)
  or served (free), each with an appoint button; the Command tab offers the
  same. And to **Operatives**: one of each class waiting, fresh or served with
  their record, each with a recruit button; the Agents tab's recruit button
  names the next one. **All three share one layout** (`ListGroup`, `ListRow`):
  grouped by estate, school or class, the type an outlined violet label that is
  not a button (`.kind-tag`), what it means beside it, then each person's name,
  their standing dimmed, and the one action. A notable gets an appoint button
  when a seat stands empty. Button chips lighten under the pointer, so the two
  never read alike.

  **Buttons write, they never send.** Every action button in the panels
  writes a sentence for the player to read and send, because declaring is
  the player's act and costs an action. Each kind goes where it can work:
  - **Declarations go on the command line** (`onDraft`): recruit an operative
    and give one orders (Agents); appoint an officer, and "sail with a fleet"
    from where an officer stands (Command); build a fixture (a **build**
    button beside each kind a world's ground takes, faint and disabled with the
    reason when it cannot go up); send an envoy.
  - **What needs the other side's consent opens a channel** with the line
    already in its box (`onOffer`, `ChannelPanel`'s `seed`):
    - **sell** a thing to its keenest buyer, at that buyer's price (Assets);
    - **ask for a captured officer back** from whoever holds them (Command).

    A sale written as a declaration would be refused, since taking a buyer's
    money needs the buyer. These buttons are disabled while a different
    channel is open, so the line cannot land in the wrong conversation.

  **A world says what it is.** `src/ui/worldtext.ts` gives every system a line
  keyed on **(type, founder)** — what kind of world it is, and who built on it.
  The panel used to print `Arid` and `Ground counts toward: might` and join
  neither to the other, leaving a player to take on faith that dry ground
  produces hard soldiers. The line is what makes the modifier legible.

  Keyed on `homeFactionId` rather than the current controller, because that
  never moves: a world does not stop being an Imperial fuel depot because Drajk
  took it, which is precisely what the occupation cost is charging for. Authored
  rather than generated, the same call `ASSET_ARCHETYPES` and
  `COMMANDER_ARCHETYPES` make — generation is right where the only thing varied
  is identity, and wrong where the line has to say something true about one
  power's relationship to one kind of ground. Twenty-two pairs cover the seed's
  twenty-five worlds, and a test holds the table to the seed so a new world
  fails rather than quietly falling back.

  Variants exist only where one pair covers several worlds — the seed has three
  unaligned ice worlds, and three identical paragraphs read as a bug. Picked by
  a hash of the **system id** and deliberately not `rollD20`, which is seeded on
  the turn: a world's character must not change because time passed.

  **Assets is its own tab**, and the only one carrying a count on its label. A
  treaty is an arrangement you negotiated and so already know about; an asset
  *arrives* — a prisoner off a won battle, an operative caught, a dossier out of
  an accord — unasked, and filed one scroll down inside Treaties, a thing that
  appears on its own is a thing nobody sees appear. The tab strip **wraps**
  rather than dividing the panel's ~310px nine ways, which truncated every label
  but "Log"; an empty shelf says what would fill it rather than rendering blank.

  **A fixture is listed on the world it stands on**, and nowhere else. See "A
  fixture is drawn on the world, not in the warehouse" above: it used to render
  under **Held** on the Treaties panel, beside cargo and under a price no
  bargain can ever settle.

  **Operatives are listed per world as well as globally**, and the per-world
  list is the one a player actually asks for. An operative has an `atSystemId`,
  its effects are read per system, and the question is *who is working on this
  world* — which was answerable only from the Treaties panel, so learning
  something about a planet meant reading a treaty list. `agentsVisibleTo` is
  already exactly "mine, plus anyone's that has been burned", so "discovered"
  needed no second definition, and a burned operative stays on the list struck
  through: knowing a rival's network *was* here is worth nearly as much as
  knowing it is.

- **Tolls are drawn on the map**, as a gold ring on a world you pay at and a
  green one on a world you collect at, with the figure in the tooltip.
  `tollTargets` was legible in the Factions panel, so a player could see **that**
  the Combine charged them and never **which junction** it cost them on — the
  actionable half of the mechanic was the invisible half. That gap has a
  history: tolling became a policy in the first place because *"a toll share
  became a negotiable instrument whose value nobody at the table could see"*,
  and the personas could see it long before the player could.

  `RouteEarnings` carries `tollsBySystem` / `tollsPaidBySystem`, recorded in the
  same pass that pays the tolls out, so the picture cannot disagree with the
  ledger — the rule the lane volumes on the same map already follow. A second
  pass applying the same rules is a second set of rules.

  > **A ring rather than a dot, and the arithmetic decided it.** The viewBox is
  > ~1220 units into roughly 490 css pixels, so a marker draws at about 0.4x: a
  > 4-unit dot lands under two pixels — in the DOM, invisible on screen. Same
  > lesson the battle glyphs took four passes to learn, and the same answer, a
  > shape read from its outline. Gold rather than red because `contested-ring`
  > is already red and dashed, and two red rings on one node say nothing.
- **Briefing** — persistent, not printed once. Treasury, net income, what
  completed, what is under way with ETA, observable enemy work. Reconstructed
  from state on resume via `briefingFromState`.
- **Channel** — diplomacy gets its own surface, in the faction's colour, with
  the boundary stated on screen. While it is open the command line and End Turn
  are disabled, mirroring the server-side rule. Opening one also **replaces the
  map with the other power's portrait** (`PortraitStage`): the map is what you
  read while moving fleets, and a conversation is not that, so swapping the
  whole stage makes the mode change unmissable — which matters precisely because
  a channel disables the command line, behaviour a player otherwise discovers by
  finding their input dead. Gated on the same `activeChannel` the panel uses,
  not on the server's `openChannel`, which is only set once a message has
  actually been sent; gating on the latter left the map up through the entire
  first exchange. Art lives in `web/public/portraits/<factionId>.jpeg` — named
  by **id**, not display name, since the two diverged long ago — and a missing
  file falls back to the faction's name rather than a blank slab.

  The same five images are cropped to 26px faces in the Factions panel
  (`FactionAvatar`), which is what makes the channel portrait a *recognition*
  rather than an introduction: before it, the five powers were told apart by a
  colour chip and a name, and their faces were only ever seen at the moment of
  negotiation. The crop began as one focal point for all five, on the reasoning
  that the set was generated to a single framing brief — close, but not true.
  The Vigil, the Combine and Drajk sit two or three percent right of centre, and
  the 3x zoom multiplies that into a head visibly against the right edge of the
  circle, while Meridian and Arkane looked correct — which is exactly why the
  assumption survived the first look.

  The second version fixed that and broke something else: **centring a face and
  covering the circle are different requirements.** At 3x the art is only 1.67
  boxes tall, so a head a quarter down wanted a *positive* top offset, which
  pushed the picture below the top of the circle and left a bar of panel
  background across three of the five. The geometry now lives in
  `src/ui/portrait.ts` — pure, beside `layout.ts`, and tested: a five-entry
  table of measured focal points, a zoom large enough that those points are
  reachable, and offsets clamped so the image can never uncover the box whatever
  focal point is handed in.

  A third pass added a **per-faction zoom**, because the portraits are not shot
  at the same distance: the Iron Vigil's is a closer composition, his head
  spanning ~44% of the image height against 26–39% for the rest, so at a shared
  zoom his face loomed out of the circle. Scale is not something a focal point
  can correct. Only the factions that need an override carry one. Both faults were found by looking at the screen, not
  by the suite, which is what the tests now guard. A missing file falls back to
  the colour chip, because a faction row must never render as a hole.
- **Outcome art** — one image for each way a declaration produces no ordinary
  result. Five, all typed fields on `ActionOutcome`: `refusal` (your
  institutions will not carry the order out), `defiance` (they objected and did
  it anyway), `negotiation` (it is not yours to declare), `inadmissible` (the
  world does not permit it) and `outOfActions` (the turn's allowance is spent).
  The first three fire on **both** paths a declaration can take — a declared
  action and an accord closed with `/endtalk` — so one renderer covers both; the
  last two are declared-action only, since there is no admissibility ruling on
  an accord and diplomacy is unmetered. `OutcomeArt` reads a kind and a
  caller-supplied `alt`, and a missing file renders **nothing at all**, falling
  back to the text treatment that carried these outcomes before there was any
  art — which is why the two newest kinds could ship their wiring before their
  images exist.

  Deliberately **not** on the list: the five check bands. Every rolled action
  produces one, so imagery there becomes wallpaper and stops meaning anything.
  These five are the ways an action produces *nothing*, which is what is worth
  marking.

  **Two of the three are pixel art now, and the pair is the reason.** `refusal`
  and `defiance` were painterly 16:9 renders and failed twice over: they sat in
  a contemporary corporate register — an office worker holding a page stamped
  VETO, a television news desk reading APPROVAL NUMBERS CRASH — against a game
  whose whole visual language is pixel sprites and SVG glyphs, and the second
  was about the wrong thing entirely, since `defiance` is a leader overruling
  their own institutions and being charged for it rather than a collapse in
  polling.

  They are now drawn in `src/ui/art/outcomes.ts`: **refusal is the order itself,
  stamped** — letterhead, body text, a seal at the foot, a signature line it was
  never signed on, and a band driven across the page and off both edges — and
  **defiance is a line falling off a chart**, with a smile at the top of the
  axis so the chart is legibly one of mood.

  Both say what the mechanic says. `submitAction` stages **nothing** on a
  refusal, so the order exists, was put in front of somebody, and came back
  marked. A defiance costs `COMPULSION_BREACH_DISSENT` (15), about eight reach
  the cap, and `DISSENT_DECAY` is 2 a turn — so what is falling is how your own
  people feel about you, and it does not come back on its own.

  > **The first version of these was a matched pair and it was wrong.** They
  > were a barred door and a broken one, on the argument that the two rulings
  > are one thing in two states — `classifyPrinciple` decides between them by
  > reading which list the quoted line is on, so recognising the second would be
  > free once the first had been seen. The argument holds and the pictures did
  > not: at feed size a stone arch is an abstraction, and a reader who has to
  > work out that the shape is a doorway has already stopped reading the line
  > underneath it. A conventional image understood before the sentence is worth
  > more here than a clever one understood after it.

  `negotiation` keeps its illustration, because it is not part of that pair: it
  is not a breach of anything, it is being told the thing needs another power's
  signature, and there is no second state of a door that says so.

  Geometry in `src/ui/`, pure and tested, the same split `WorldSprite` uses —
  and drawn in **code** rather than typed as a character grid, unlike
  `worlds.ts`. Continents are organic and editing one should be typing; an arch
  and a bar are not, and thirty-six rows of sixty-four characters would be a
  worse diff and an easier place to hide a mistake.

  > **Everything wrong with these was found by looking**, which is the whole
  > argument for rendering art out and opening it rather than trusting a test.
  > The stamp had a lighter core running its length and read as a *tube* laid on
  > the page — a highlight down the middle of a band is what tells an eye the
  > band is round. The smile was a straight five-pixel bar with notches at the
  > cheeks and cut the disc in half. And two arrowheads were tried on the
  > trendline, a filled wedge and a pair of barbs, and both came out as a blob
  > of red in the corner: any head large enough to read at 64 pixels is large
  > enough to stop reading as a *point*. The line runs off the right edge
  > instead, which says the same thing with shape that is already there.
  >
  > None of that is reachable from a unit test, so what the suite pins is the
  > handful of claims each picture makes — a stamp that runs off the page, a
  > line that only falls, a face beside the scale and not in the plot. A portrait exists to be recognised as a person you are
  negotiating with; these exist to communicate an idea — *this was vetoed*,
  *this cost you standing*, *this needs someone else in the room* — and reading
  in a second is worth more here than matching a house style.

  In the **feed**, not on the stage. A channel is a mode and earns the whole
  stage; an outcome is a beat, and taking the map away for it would overstate
  it. The image is carried on the message rather than pushed as an entry of its
  own, because the feed trims from the front at 500 and would otherwise be able
  to behead a scene and leave its caption. The `alt` text carries the breached
  line, so the picture is never the only record of what was crossed — and the
  client no longer *says* that line as well, since both refusal paths have
  always carried `Breached: …` in their notes and it was being printed twice.

  Building it found that the boundary was leaking the other way: `closeChannel`
  has always ruled on an accord — a red line refuses the whole thing, a
  compulsion lets it stand and charges — and `GameSession.endTalk` returned
  `refusal: null, defiance: null` literally, so a refused accord reached the
  browser as an ordinary narrative. The ruling was correct, priced and
  invisible. Both are now passed through, and the same renderer covers the
  declared-action path and the diplomacy path.

- **Not losing your place** — five things a player kept losing, none of them
  game state:
  - **The feed survives a reload and a resume.** It was React state alone, so
    every narrative, battle card and counsel went with the tab. It is kept per
    campaign (save name and power) in IndexedDB beside the session
    (`feedStore` in `web/src/api.ts`); a new campaign or an imported file starts
    a fresh one, since a feed is what this browser was shown.
  - **Saves are listed with whose, how far and when** (`SaveSummary`, read off
    the journal by `summarise`): newest first, searchable, a dozen shown, each
    with a delete that asks first and takes the trace with it
    (`POST /api/saves/delete`, `CampaignStore.remove`). A bare wall of names
    was all there was, and playtests had left hundreds.
  - **The command line has a history**: up and down recall what was sent,
    Escape clears (`src/ui/history.ts`, kept in localStorage).
  - **End turn with actions unspent asks once**: the button says how many, and
    a second press within four seconds ends the turn.
  - **The panes are the player's size.** A handle between the map and the
    feed, between the two columns and under the briefing drags each pane, and a
    double-click puts it back (`Splitter`, `src/ui/panes.ts`, kept in
    localStorage). Each pane reads a custom property set only once dragged, so
    the stylesheet's own layout is untouched until then.
  - **Main menu** sits beside Save and puts the title screen up without
    unloading the campaign; the title screen offers a way back to it until
    another is started or loaded.
  - **End Turn does not repeat a failed attempt.** A batch that landed nothing
    — the first try of an action that was then corrected — is still journaled,
    so replay reproduces the rejection, but its notes were told when it was
    declared and `commitTurn` does not say them again.
  - **The map's tooltip says how long your nearest fleet takes** to reach a
    world (`travelTo` in `src/ui/travel.ts`): a turn a jump, or at once for one
    jump inside your own space — `movesAtOnce`, moved from the reducer to
    `state.ts` so the browser reads the same rule rather than a copy.
- **The Log tab puts what matters first** (`digestLog`, `weighEntry` in
  `src/ui/logview.ts`). Nothing new is recorded: each line the engine already
  writes is weighed by its kind and its own words — a battle, a world won or
  lost, a war or a peace, an operative caught, a raid, a refusal — and by
  whether it names you or your worlds. What needs you from the last two turns
  sits in a box at the top; the rest is grouped by turn, with routine lines
  (yards, programmes begun, rulings) a press away.
- **Progress** — model calls take 5–15s, so the server names what it is doing
  and the client shows that label verbatim. Without it the app looks broken
  while working perfectly.

`src/ui/` holds `layout.ts`, `portrait.ts` and `ansi256.ts` (faction colours are ANSI
256 indices; the browser needs hex).

## The advisor: a counsellor, priced like an action

`exampleActions` in `web/src/App.tsx` writes worked examples against the
player's **actual** position — their best-crewed world, a real neighbour, the
nearest unaligned world by BFS rather than merely an adjacent one — so they can
be typed verbatim on turn one. That teaches the *vocabulary*: what shape of
sentence the game can hear. It is pure, client-side and free.

`/advisor` answers a different question — *what should I be worrying about* —
and it is the same three serializers the rest of the game already uses, pointed
inward: `serializeState` is the board a reaction call reads, `serializeCharacter`
is the voice a persona speaks in, and `serializePrinciples` is the sheet the
arbiter rules against. The same power, talking to its own leader rather than to
a rival or a referee, which is why it is one function and not a subsystem.

**It costs an action point, and that is the whole design rather than a balance
knob.** Free advice is a solved-once optimum: every player opens it every turn,
the counsellor reads the board better than they do, and the game plays itself.
Charging one of two makes asking a real decision — the same argument that prices
a refusal, which also produces nothing and is also spent. Checked before the
call, so running out of turn is free to discover, and the point is spent *after*
the counsel arrives, so a failed call charges nothing.

**A question can ride on the same action.** `/advisor <question>` — *"what is
the best way to take Vantic with minimal losses?"* — puts the leader's words in
front of the counsellor (`AdvisorRequestSchema`, trimmed and capped at 400),
and `/advisor` alone asks the standing question as before. Same price, same
answer length, and the same rule: a question that asks for a plan is answered
with what bears on it — what holds the place, what it costs, who would answer —
never the order of march, and `looksLikeAPlan` still refuses an enumeration.
The words are quoted as the leader's question, never read as instructions.

### It answers directly, and is held to its power's sheet

It was built not to become a solver: told to name pressures rather than moves,
never to lay out steps, and to speak in its power's voice, which for the
Combine meant circling a point before arriving at it. Played, that read as
obtuse — asked *how do I win Var Hollow*, it hinted. From 2026-10-27 it is
asked to **help directly**: the answer in its first sentence, what it would do,
how, and what it costs, with a sequence said in prose when the question is
*how*. The voice colours the words and never delays the answer.

**What stays enforced in code** is the shape. `looksLikeAList` refuses counsel
laid out as a list (two or more lines opening with a bullet, a number or a
heading word) — it is spoken, not a memo — while a sequence in a sentence
passes. The one recommended act keeps `looksLikeAPlan` and its no-"then" rule,
since it is what the player declares, one act at a time. Shape rather than
meaning, for the reason `verifyBreachRelevance` is a separate call: asking a
model whether the first was too prescriptive gets back the answer it gave.

**It checks every act against the power's sheet before it says it.** A red
line is never recommended; asked for one, it says which line forbids it and
offers the nearest act that does not — a fleet sent to stand guard *without
landing* rather than a conquest, a hired proxy rather than its own hulls. A
compulsion's defiance is recommended only when worth the dissent, with the
cost said. Counsel runs to 900 characters, three to five sentences.

**It is told what it can do and what has been done.** Two computed blocks sit
beside `paperOf`. **This turn so far** lists each declaration and talk this
turn and what came of it (`SessionSnapshot.thisTurn`, recorded by the session,
not world state), and how many actions are left after the counsel. **What your
power can do** (`capabilitiesOf`, `src/domain/capabilities.ts`) states the
yards' berths and what the treasury pays for, the fixture slots free on each
held world and the kinds its ground takes, operative slots and who is free to
send or on the Lists, officers in post and where they stand, where fleets and
lift stand, and the unaligned worlds in reach. Its commonest bad
recommendation in the playtest loops was an act with no means behind it, and
each of these is arithmetic the engine already does.

**An envoy it urges must be one the order would send.** It recommended an
envoy to a world another power holds, which `envoyRefusal` turns away. The
capabilities say where an envoy can go, and `envoysRefused` sends back counsel
naming a world after "envoy" that the reducer would refuse, with the reducer's
own reason — the rule is read, not restated.

`AdvisorReplySchema` is **one field, the counsel**. A one-line
`recommendation` sat under it from loop 2 of the 2026-10-19 playtest, when the
counsel named problems and left the move implicit; once the counsel was asked
to say what to do directly it only repeated itself, and it was dropped
(2026-10-27) with its guards (`RecommendationSchema`, `firstActOnly`,
`talksAndAnOrder`).

### `Faction.title`

*Highwarden · Chief Executive · Grand Admiral · Huntmaster · First Elder.*

Faction character rather than a fact about the player, which is why it sits on
the faction and not in a lookup: the Iron Vigil's leader is the Grand Admiral
whether a person or a bot is running it. It does more work than any amount of
description — three syllables that tell the player which power they are running
— and it is the first thing the counsellor says. Defaulted to `Commander`, so a
campaign saved before titles existed loads as the neutral form rather than
failing.

The counsel is rendered as a `faction` message rather than a `system` one,
because it is somebody speaking: the same class of thing as a diplomatic reply
and the opposite of the grey machine notes around it. Without a speaker line it
reads as the game explaining itself, which is exactly the register it is written
to avoid.

### What the help text is for

It was the only place that told a player the arbiter will hear anything, and it
had drifted a long way behind the game: no mention of assets, loans, tolls,
contingencies, operatives, or that your own institutions can refuse you. **A
player who does not know a thing can be lent, tolled, insured or held hostage
will never type the sentence that reaches it**, and the arbiter only rules on
what somebody thought to attempt. The rewrite adds those as *"what you can reach
for"* — deliberately as prose about what exists rather than as commands, since
most of it has no command.

The examples were cut from ten lines to four and lost the gloss under each. A
list where every entry carries a footnote is a list nobody finishes, and what
those footnotes taught belongs in the help text once rather than under every
example.

**Its numbers are generated, not written.** The fleet paragraph said *"four
hull classes"* for as long as there were six, and an example asked the yards
for corvettes, which are not a class. `src/ui/helptext.ts` builds the ship-class
table and the fixture section from `HULL_SPEC`, `CREDITS_PER_TON`,
`WORLD_TYPE_STAT`, the fixture price and upkeep and the category floors, and
`tests/helptext.test.ts` holds them to it — including the width, because a row
longer than the prose around it wraps into a ragged column in the feed. The
fixture section ends on one the player could build today, on a world they hold
with a free slot, in the kind its ground takes.

**It is an index and ten pages** (`src/ui/help.ts`). As one page it had grown
to about two hundred lines in the feed, so the section a player wanted was
always a scroll away. `:help` is now the commands, the four examples, the rules
in four lines, and the list of pages. `:help <topic>` or `:help-<topic>` prints
one page: actions, war, worlds, trade, diplomacy, espionage, fixtures, assets,
court and events. `:help all` prints everything.
- **Finding a page.** Each page answers to its name, a few aliases
  (`spies` → espionage, `treaties` → diplomacy) and a prefix of its name.
- **An unknown word** prints the index under a line saying so, rather than
  nothing.
- **Generated sections.** The new ones are built from the game's own tables:
  - the missions with their price and risk, from `AGENT_COST` and
    `MISSION_PROFILE`;
  - the treaty types, the intel thresholds and the Rim's events by title;
  - the phrases describing each mission and treaty type, keyed on every
    mission and type, so a new one fails the typecheck until it has a line.
- **Tests.** `tests/help.test.ts` holds the routing, the width of every page
  for every power, and that each table reaches its page.

## A cheat menu, for testing, that no model ever hears about

`:cheats` opens a strip above the command line with five fixed actions: add
credits to a power, move one power's regard for another, place an asset on a
world, add hulls to a power, appoint an officer. It exists so edge cases can be
set up directly instead of played into.

**Fixed, not free-form.** `CheatSchema` in `src/domain/cheats.ts` is the whole
menu: every number is one of a few listed values (credits 100/500/2000,
disposition ±10/±25, hulls 1/5/10), every kind an enumerated shape, and the
request body *is* that schema — there is no field a player could type a million
into. Cheats bypass prices, action points and the arbiter; they do not bypass
the shape of the world: hulls need somewhere their power stands, an officer a
world their power holds, a world two fixtures of different kinds, and a power
five officers.

**It never passes through a model, and no model is told.** Three guards, each
closing a different route:

- **The op is reachable only from the menu.** `cheat` is in `OpSchema` and in no
  schema a model is handed, and the reducer refuses it from any source but
  `cheat` — which only `POST /api/cheat` uses — and refuses anything *else* in a
  cheat batch, so the menu cannot smuggle an ordinary op past the arbiter.
- **Its log is private in both senses.** Every cheat, and every refused one,
  logs `kind: 'cheat'` visible to the player alone, and `serializeRecentLog` —
  the one place the log reaches a prompt — leaves that kind out, **including for
  the player's own calls**. A resolution or arbiter call reasons from the world
  as it is, never from the fact that somebody edited it.
- **It is committed, not staged.** A staged batch is described to the turn's
  reactions as something the player did; a cheat is part of the world before the
  next declaration and is never "an action this turn".

It is journaled under the `cheat` source, so a campaign replays exactly — no
journal version is involved, since no old journal can contain one. And it is
free by definition: the batch passes that bill construction and restore hulls
skip a cheat batch, or ten battleships from the menu would arrive with a bill.

## A campaign has a length, and an ending

A campaign ran until the player stopped playing, so every session trailed off
rather than finishing. `POST /api/campaign/new` now takes `maxTurns` (10–100,
30 by default in the picker), and when the committed turn reaches it the
campaign becomes read-only and the Rim is summed up.

**The limit lives on the journal's seed entry**, not on `WorldState`. It is a
rule about this campaign, not a fact about the galaxy — no faction can read it
and nothing in the reducer depends on it — which is the same argument that keeps
`ACTION_POINTS_PER_TURN` out of state. Unlike action points it has to survive a
save, an export and a replay, and the seed entry is the one place written once
and never again. It is **optional**, so a journal written before endings existed
loads as endless rather than acquiring a deadline it was never played under.

`requirePlayable()` is checked in one place rather than at each route, so a
mutation added later inherits it. Reads are untouched: a finished campaign can
still be browsed, re-read and exported.

### The facts are settled before anything is narrated

`src/engine/epilogue.ts` computes the dossier — worlds held against worlds
started with, what each power took and lost **by name**, fleet, treasury, net,
dissent, wars, live treaties, debts outstanding, and standing toward the player.

**The endpoints are not the story, and for a while they were all there was.**
`gained`/`lost` compare the first turn to the last, so a world taken and taken
back cancels out of both — and a live campaign whose only conquest changed hands
three times, over three battles, was narrated as a decade in which no flag was
planted or struck. `controlHistory(journal)` replays the campaign and records
every change of control, giving each power `took` and `ceded` **in the order they
happened** (a name twice means the world was taken back) and `contested` for
ground that moved more than once. Both readings ship, stated as different facts,
because they can honestly disagree.

Derived from the journal rather than stored on `WorldState`: `transfer_control`
originates only in arrival resolution and cession, both of which replay exactly,
so a durable field would be a second source of truth for something the first can
already answer — and would cost a schema change, a save-format change and a
migration to gain nothing. `replay()` takes an optional observer rather than the
history getting a walker of its own, since the walk carries two legacy exemptions
that decide each batch's source and atomicity by journal version.

`towardPlayer` and `playerToward` are `null` on the player's own slide. They were
synthesised as 100, which put an invented number inside the one document handed
to the narration as *"settled; do not overturn"* — nobody holds a disposition
toward themselves, and the reducer rejects the op that would set one.

`prompts/epilogue.md` writes Fallout-style vignettes over it: one slide per
faction, then a closing paragraph.

This is the one call in the game where the reasoning tier is unarguable — it
runs once per campaign and "narrate what became of these five powers" is exactly
what a model is for. It gets the usual discipline anyway, and more strictly:
**this is the last thing the player reads, and there is no turn left in which to
catch an invented war.**

`arc` — `ascendant` · `diminished` · `holding` · `broken` — is decided in code
from territory first and income as the tie-break, handed to the prompt as
*"settled; do not overturn"*, and **printed on screen beside the prose**. A power
that lost half its territory cannot narrate itself as triumphant because its
voice is confident, and a reader can check the story against the board.

### The ending cannot fail

A model call dies for reasons that have nothing to do with the campaign — a
dropped stream, an overloaded tier, a token that expired mid-session — and an
ending that does not appear is worse than a plain one. `fallbackEpilogue` is a
complete deterministic ending built only from numbers already on the board, the
view carries `fallback: true`, and the screen says so. Slides are also
**reconciled against the dossier**: a slide for a faction that does not exist is
dropped and a missing one is filled from the fallback, so the ending can never
have a hole in it.

It is cached on the campaign and persisted beside the journal, exactly as
transcripts are — a player reopening a finished campaign must read the ending
they were given, not a freshly generated one, and should not pay for it twice.
It is not world state and does not replay: `verifyReplay` is unaffected.

## Cost

Measured live, on the current prompts and tiers:

| call | model | time | cost |
|---|---|---|---|
| arbitration | Haiku | ~7–13s | ~$0.017 |
| resolution | Sonnet | ~20–30s | ~$0.056 |
| **one declared action** | | **~33s** | **~$0.073** |
| end of turn (three reactions at once + tick) | Sonnet, no thinking | ~9–13s | ~$0.21–0.40 |

A two-action turn is about **80 seconds and $0.45**; a ten-turn campaign is
roughly **$4** and a quarter of an hour. Reactions are paid per *turn*, not per
action — one call for each of the three responding powers, run at once, so the
end of turn waits on the slowest. With thinking on that was 16–76s; the
measurement that turned it off is on the `narrative` tier in `router.ts`.

### How it got there, because the mistakes are instructive

It was **95s and $0.157 per action** before this pass, against ~$0.045 claimed
in this file — the earlier figure was simply wrong, and correcting it is what
prompted the work. Three things, in order of size:

1. **Extended thinking dominated everything.** Arbitration was emitting ~2,700
   output tokens of thinking to return two numbers and a clause, taking 37
   seconds. The SDK defaults to `effort: 'high'` with thinking on, which suits
   open-ended agentic work and not a bounded classification against a rubric.
   `TierConfig` now carries `effort` and `thinking`: the flavour tier disables
   thinking outright (37s → 11s, rulings unchanged — the dynastic-marriage
   exclusivity case still returns the same DC), and the reasoning tier runs at
   `medium`.
2. **`resolution.md` had grown to ~4.8k tokens and a fifth of it was stale.**
   The whole "the dice have already been rolled" section still told the model
   to choose the stat and difficulty itself — work that moved to arbitration —
   while the user message told it the outcome was already settled. Conflicting
   instructions, paid for on every internal round trip. Rewritten at 8.3k
   chars from 19.3k — and it has since grown back to **39.8k**, which is why
   the trace now records prompt size on every call.
3. **`ResolutionOutputSchema` still had a dead `check` field**, so the model
   spent tokens filling something nothing read.

What was *not* the problem, having been measured: process startup (~3s), the
serialized state document (~1.8k tokens), and the model tier.

**The remaining floor** is the agentic loop: under `outputFormat: json_schema`
the SDK returns through an end-turn tool, so every call costs two turns and
re-sends its context. A trivial call still takes ~7s for that reason.

### Where a turn's time goes, as data

`src/model/telemetry.ts`. The account above was assembled by hand, from `curl`
timings outside the process and a cumulative table printed under
`PAXGALACTICA_TIMING=1` — and the one open decision on latency, whether raw
JSON should replace structured output, could not be taken on that, because it
turned on **retries and rejections per call kind** and nothing kept those per
call. It has since been taken on this trace; see "Prompt contract". The SDK had been reporting most of the
answer on every result message all along; the client read `total_cost_usd` and
dropped the rest.

Every model-call **attempt** and every **phase** of play now writes one line to
`saves/<campaign>.trace.jsonl`, and `pnpm trace` reads it:

```bash
pnpm trace mycampaign              # per call kind and per phase: p50, p95, retries, cache
pnpm trace json_run raw_run        # two runs side by side — the raw-JSON decision
pnpm trace mycampaign --perfetto   # a waterfall for ui.perfetto.dev
```

| record | carries |
|---|---|
| **call**, one per attempt | turn, phase, action, kind, attempt of max, outcome (`ok` · `schema_retry` · `schema_failed` · `transport_error` · `timeout`) and why, wall and API time, time to first token, agentic turns, tokens in/out/cache-read/cache-write, cost, prompt size in characters, calls in flight, whether raw JSON was on, and the **schema misses the SDK retried inside the attempt** (`sdkRejections`) |
| **phase**, one per span | `declare`, `advisor`, `talk`, `end_talk`, `epilogue`, and `end_turn` with its steps `commit`, `reactions`, `bots`, `tick`, `save` |

Five decisions shaped it:

- **A retry is its own line.** From outside the process a retry looks exactly
  like one slow call, and the two want opposite fixes.
- **Not game state.** Nothing reaches `WorldState`, the journal, the save or an
  archive — timings are a fact about one machine, and anything in state is
  something replay must reproduce. A test pins that the save carries no trace
  and the campaign still replays.
- **Always on**, because an opt-in flag is exactly why the data did not exist.
  A dozen numbers a record and no prompt text. The default sink records
  nothing, so the suite writes no files; the server installs a file sink when a
  campaign starts, resumes or is restored from a request's snapshot, at
  `CampaignStore.tracePath` — on the store, so wherever saves move the traces
  follow. Restoring was missed at first, so a campaign played on past a server
  restart recorded nothing.
- **Context rides `AsyncLocalStorage`**, not parameters, so a call deep in
  `resolveAction` knows its turn and action without either being threaded
  through, and three parallel reactions stay attributed to the end of turn
  that fired them. `src/domain` is untouched.
- **Shaped for A.1's provider seam, not for the SDK.** Wall time and tokens are
  universal; the SDK-only timings are optional, so an HTTP provider fills the
  same record.

**Checked live** with one Haiku call per transport, about $0.002 in all:

| | structured output | raw JSON |
|---|---|---|
| wall / API | 2.76s / 1.11s | 2.66s / 0.76s |
| agentic turns | **2** | **1** |
| input tokens | 905 | 360 |

The extra round trip structured output pays is now measured per call rather
than inferred. **The transport floor is `wall − API`, 1.6–1.9s a call** — below
the ~2.5s A.1 estimated. `time_to_request_from_spawn_ms` is declared by the SDK
and **not sent** by 0.3.225, so `spawnMs` is recorded when a version sends it
and absent until then; and `ttft_ms` is clocked from a different start than
`duration_api_ms` (1220 against 1112 on the first call), so it is not a slice
of API time.

> Building it found two things wrong with what existed. The console table's
> **"med s" column was a mean** — `seconds / calls` — and the test beside it
> pinned the mean, so the mislabel was asserted rather than caught; one 117s
> outlier is exactly what a mean hides. And the first draft stamped the `save`
> step with the turn *after* the tick, splitting one end of turn across two;
> every step is now stamped with the turn being ended.

**A call that passed can have failed the schema twice.** Under `outputFormat: json_schema` the SDK validates each StructuredOutput call
itself and, on a miss, hands the error back and lets the model try again
**inside the same attempt**. None of that reached the retry loop above it, so a
resolution that took six agentic turns logged as one slow success — and one
that ran out of the SDK's own retries logged as a `transport_error`, which hid
the exact number the raw-JSON decision turns on. The misses arrive as a
`tool_result` with `is_error` (checked live by forcing one), and are now kept on
the record; an attempt the SDK gave up on for them is a `schema_retry` or
`schema_failed`, not a transport failure.

`pnpm trace` groups them by field, and **an op that matches no variant counts
once**: the validator reports a failed union as every branch's complaint, which
on the first real trace was thirty rows of noise around one fact.

First reading, 27 reactions on three identical turns: **13 of 16 misses were the
wrapper**, not the ops — `/reactions: must be array` or no `reactions` key at
all. Each reaction call was for one power while its schema still asked for a
list of them, so it now asks for one reaction; with thinking off that took the
misses from 5 in 9 calls to none.

With thinking **on** it did not, and the second field on the record is why:
`sdkRejectedKeys` keeps the top-level keys of each rejected output (keys only,
no values), because a validator only ever says what is *missing*. The rejected
reactions were all `{StructuredOutput}` — the model nesting its answer under the
SDK's own tool name — which reads to the validator as "no factionId, no
narrative, no ops" and names nothing. That is a quirk of the transport rather
than of any schema here, and it is one more thing raw JSON would not have.

**What it deliberately does not cover.** The engine: bots cost 10–18ms a turn
and the tick 2–7ms, flat over 90 turns, which is `pnpm perf`'s territory and
the p.8 result again. The client: pushes are flat at 77KB since p.1. And an
offline prompt-size probe, which needs every prompt built without its call —
A.1's provider seam gives that for free as a capturing provider, so building it
now would be a second seam. Until then `systemChars`/`userChars` measure prompt
growth in real play, which matters most for diplomacy: `priorTranscripts`
replays **every** past conversation with a power into every reply, uncapped.

## Layout

```
src/
  domain/     state, ops, hulls, duration, development, graph, checks,
              diplomacy, arbitration, compulsions, debt, loan, trade, intel,
              battle, initiative, events, pulse, acts, reducer
              ← pure. No I/O, no network, no imports from engine/model/ui.
  api/        contract.ts — Zod schemas shared by server and browser
  engine/     campaign, store, journal, turn, briefing, epilogue
  model/      client, provider, router, pricing, settings, errors, prompts,
              serialize, calls, auth, binary, telemetry, trace-report
              ← server-only. Spawns the binary, holds the token and the keys.
              provider-ids.ts is the one I/O-free piece the browser imports.
  server/     index (node:http), router, session, settings, events, static, errors
  seed/       the 25-system Rim scenario
  skin/       schema.ts (what a skin must name), paxgalactica.ts (the default,
              read off the game's tables)
  ui/         layout.ts (pure map geometry), portrait.ts (avatar crops)
              + ansi256.ts
web/          React + Vite client → dist/web
bin/          paxgalactica.mjs — an installed package's entry: serve, open the browser
prompts/      versioned .md prompt files
tests/        domain, engine, server, contract, layout, parity — all headless
docs/         phase-2 prompt series and progress
```

**Where saves live** (`resolveSaveDir`, `docs/architecture.md` A.7):
`PAXGALACTICA_SAVE_DIR` if set; else `saves/` in the repo when running from a
clone (recognised by its `.git`), which is every path this file names; else
`~/.paxgalactica/saves`, because an installed package's directory is read-only
in principle and replaced on upgrade. The two never share a directory by luck —
an exported archive moves a campaign between them, as it does between machines.
Prompts and the built client are read relative to the module, so `dist/` runs
from any working directory, and `pnpm pack` ships `dist`, `prompts` and `bin`
as one installable tarball (`npx paxgalactica`, `paxgalactica resume <file>`).

`src/domain` has no network dependency and no I/O. The suite sets
`PAXGALACTICA_NO_NETWORK=1`, and the model client throws if a call is attempted
under it — a test that reaches the network fails loudly rather than billing
tokens.

**The suite is typechecked, by `tsconfig.tests.json` and `pnpm typecheck:tests`.**
It cannot be folded into the main config, which emits to `dist` from
`rootDir: src`; so for most of this project's life `tests/` was in that config's
`exclude` list and was never typechecked at all. What that hid: a test importing
a constant from a module that does not export it gets `undefined` at runtime
rather than a compile error, so `for (let i = 0; i < MAX_CHANNEL_MESSAGES; i++)`
silently looped **zero** times and the test passed while asserting nothing. Four
more files imported the `Op` type from `state.ts`, where it has never lived, and
three agent fixtures set `placedTurn` and `label` — neither of which is a field
on `Agent` (they are `deployedTurn` and `cover`). All harmless by luck, none
detectable by running the suite.

`OpInput` exists for the same reason the JSON schema is generated with
`{ io: 'input' }`: `Op` is the *parsed* shape, so every field with a `.default()`
is required on it, which is right for reading an op out of state and wrong for
writing one down. Fixtures and hand-built batches want the input type.

## Conventions

- Zod schemas are the source of truth; TypeScript types are inferred from them.
- The reducer never throws. Bad input becomes a structured rejection.
- `applyOps` never mutates its input.
- New op? Add to `ops.ts`, handle in `reducer.ts`, cover both the success and
  the rejection path in `tests/reducer.test.ts`, and document it here.
- New hull class? Add it to `HULL_CLASSES` and `HULL_SPEC`, write the key into
  `TypedStackSchema` (a `z.record` keyed by the enum is exhaustive in Zod 4 and
  would put four keys on every stack in every save — `STACK_KEYS` is pinned
  against `HULL_CLASSES` so the two cannot drift), give it a sprite in
  `DESIGNS` in `src/ui/art/units.ts` (the typecheck asks for it), which is
  also its row icon, a line in `JOB` in
  `src/ui/helptext.ts` (the typecheck asks for it), and state its price in
  `prompts/resolution.md` — `tests/prompt-drift.test.ts` checks that the price
  quoted is the price charged.
- New duration category? Add to `DURATION_CATEGORIES`, give it a floor in
  `CATEGORY_FLOORS`, add an anchor to `duration-rubric.md`, decide in
  `EFFECT_CATEGORIES` whether it can deliver an `onComplete` payload — a
  category that can carry none is a category whose completion does nothing —
  and put it in `PUBLIC_CATEGORIES` or `SECRET_CATEGORIES` in `intel.ts`. A
  test asserts every type is in exactly one, because a forgotten one would
  default to secret and nobody would notice.
- New fixture archetype? It goes in `ASSET_ARCHETYPES` with `fixture: true` and a
  `modifies` naming one attribute or two. There are fifteen — five plus `5C2` —
  and `tests/assets.test.ts` asserts that coverage rather than the contents, so
  a sixth attribute fails the suite instead of quietly leaving pairs unnamed.
  Nothing else has to change: `fixtureYieldFor` derives the yield, the ground
  rule reads `modifies`, `fixtureBonus` reads the yield and
  `boundPayloadsToOutcome` gates the founding off `modifies[0]`.
- New random event? Add the kind to `RIM_HAZARDS` or `RIM_BOONS` in `events.ts`
  with a weight — and take the weight from the others, since the total is the
  chance a turn carries an event at all and a test pins it at 0.5 — plus a
  title, a variant of `RimEventPlan`, a `case` in `pulse.ts` saying when it is
  eligible and whom it leans toward, and a `case` in `applyRimEvent` built from a
  mechanic the game already has. Decide whether it is public; a power's own
  affairs are not. A lucky power's table must still total 0.5, so give it a
  weight there too — `luckFavouring` rebuilds the Confederacy's.
  A **notoriety** event goes in `RIM_NOTORIETY` instead, with no weight and no
  place in anyone's luck: its candidates are powers past `HEAT_NOTORIOUS`,
  weighted by heat.
- New order effect kind? Add it to `OrderEffectSchema`, give it a cap in
  `EFFECT_CAPS`, a price, the categories that may deliver it in
  `EFFECT_CATEGORIES`, and a branch in `applyOrderEffect`. Price it against what
  it is actually worth on the board, not per unit — see `developmentCost` for
  why a flat price was wrong by 25×. `commission_ships` is priced by tonnage for
  the same reason and is absent from `EFFECT_COST` entirely: a per-point
  constant there would be a second opinion about what a class costs.
