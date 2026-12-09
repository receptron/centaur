---
name: decompose-function
description: Take a large or complex function apart, one region at a time, without changing behaviour by accident. Use when a lint bound (max-lines-per-function, complexity, cognitive-complexity), a review, or your own reading says a function is too big — or when the user says "decompose this function", "this is too long, break it up", "split this function", "extract this block", "clear the ratchet entry". Covers the phase/frame model, how to pick the next region, the move catalogue, the adjacency invariants a split silently breaks (suspension, continuity, shared answers), re-pointing source-text guards that fail OPEN, and the per-tranche loop with its stop conditions. For proving equivalence in general — deletions, unifications, regex rewrites, lint sweeps — use /refactor-safely.
argument-hint: "[file and function name]"
---

# /decompose-function — split a long function without changing what it does

A big function is taken apart **one region per change**, and each change carries the same
obligation: *say what the region was, show that moving it changed nothing, and leave the next
person a better question than the one you found.*

This is the loop, the moves, and the six things a split breaks that a green suite cannot see.

---

## 0. The model: phases over a shared frame

Stop thinking "too many lines". A long function is:

| | |
|---|---|
| **Phases** | contiguous regions, each with a job you can name as a noun phrase — *open the session*, *decide which harness*, *write the env the child inherits* |
| **The frame** | everything the phases share: locals, refs, `this`, module globals, `process.env`, a response socket, the clock |
| **Seams** | per phase: what it READS from the frame, what it WRITES back — and the invariants that hold only because the phases are **adjacent** |

Extraction converts frame access into a signature:

- **inputs → parameters.** Mechanical, cheap.
- **outputs → the return value.** Cheap at one. At *n*, you are re-attaching *n* wires by hand at a
  site where dropping one often still type-checks.
- **adjacency invariants → nothing.** They have no home after the move. **These are what kill you.**

> **A decomposition most often breaks an ORDERING or a SHARING that was true only because the code
> was adjacent.** Adjacency is an invariant nobody wrote down.

So the whole method compresses to one sentence:

> **Make the adjacency invariant explicit and checkable FIRST. Then move the code.**

### Extraction cost is the count of cells the region writes

Measured on one long loop body, three adjacent regions:

| region | captures | cells written that outlive it | cost |
|---|---|---|---|
| A | many | **0** | lifts as-is; nothing threaded |
| B | many | **1** | one value returned, assigned at the call site |
| C | many | **4** | four write-backs — **and dropping one still type-checked**, silently discarding data |

Region C is not hard because it is long. It is hard because four mutable cells outlive it.
**Count the writes before you estimate anything else.**

### What you are optimising for, in order

> **a decision made testable** > a block moved with its behaviour **proved** > a block moved with
> its behaviour **argued** > **a costed no**

The last is a real option and **it beats the third**. When you cannot establish that a lift
preserves behaviour, do not lift it: report it costed — what it would buy, what the risk is, what
would have to be established first — and move on. That report is a deliverable. The next person
reads it instead of rediscovering it.

*"The bound cleared"* is not on the list. A lint bound is a smoke alarm: it tells you where to
look, never what good looks like. A function cut at an arbitrary seam has bought a number and not a
rule anyone can call.

---

## 1. The loop

**One tranche = one region = one PR.** Repeat until a stop condition fires (§4).

### Step 1 — Survey the regions, do not trust the finding's wording

The finding names a *function*. It does not name the region to take. Enumerate candidates
independently:

- Read the function start to end and write down each phase as a noun phrase. If you cannot name a
  region, it is not a region yet.
- For each: count the cells it writes that are read afterwards; note whether its path reaches an
  `await`; note whether anything outside calls what it calls.
- Rank by **(rule made testable) ÷ (cells written)**, not by line count.

Two cheap wins to check before any real lift:

- **A nullable re-read.** A complexity counter charges `?.` per token, so one nullable checked at
  every use is charged once per use. Reading it off a defaulted parameter or `x ?? {}` costs one and
  answers identically — both short-circuit on exactly `null` and `undefined`. That is a rename, not
  a refactor, and it is where to look first when a count is much larger than the function feels.
  Keep whole-object passes on the original binding, so a callee that tells `undefined` from `{}`
  still sees what it saw.
- **A `let` filled by the block underneath it.** That is a function waiting to be named (§2.1).

### Step 2 — Cost the top candidates; write the no down

Cost two or three, not one. For each, state in one line: what leaves, what the call site keeps,
which invariant the move puts at risk, and what would have to be established to make it safe.

If the honest answer is *no*, that is the tranche. Record it where the finding lives (the ratchet
note, the issue, the plan file) and say **what question the refusal leaves open** — because the next
person's job is to answer that question, not to re-derive the refusal.

> For a finding already marked KEEP, the productive question is never *is the refusal reasonable*.
> It is **what did the refusal leave open**, answered by measuring — usually by attempting the lift
> on a branch you then throw away.

### Step 3 — Find the guards BEFORE you touch anything

This step is skipped more than any other and it is where the cost of the change actually lives.

```bash
# every test that names the file
grep -rln "<fileBasename>" test/ tests/ src/ --include='*.test.*'
# every test that names an identifier you are about to move or rename — AS A STRING
grep -rn "'<identifier>'\|\"<identifier>\"" test/ tests/ src/
```

Sort the hits into two kinds:

- **Behavioural** — calls the code. Moves with it, breaks loudly if you get it wrong. Fine.
- **Source-text** (censuses, wiring guards, `indexOf` windows, `toContain`, AST scans, collectors).
  **These fail OPEN.** A lift MOVES the anchor rather than breaking it, and the guard goes
  *vacuously green* — still running, still passing, checking nothing.

Real shapes this has taken:

- A rename left a guard finding nothing; both its cases passed on vacuity.
- A collector recognised assignments, properties and calls but not `const x = …`, and lost sight of
  an append the moment it moved into a helper.
- A scan asserted its caller-set was non-empty. One of the two callers walked out with a lift and
  **every case stayed green**, over half the population.

**Rule: a source-text guard must derive its population, never carry it written down.** *"Every
module in this directory that calls X must be one this guard reads"* survives a move; a hardcoded
list does not. And a census over a directory should **throw** on an empty read rather than answer
with a short list — an empty input set passing is indistinguishable from clean.

### Step 4 — Write the missing guard against the UNMODIFIED code

If the adjacency invariant you identified in §0 has no test, write one **now**, on `main`'s shape,
where it passes.

- A guard written after the move pins the **new** shape and proves nothing about the old one.
- A guard that passes on both shapes has measured nothing — **break-verify it on the unmodified
  code** by inserting exactly the defect the move would introduce (e.g. `await Promise.resolve()` as
  the region's first statement) and watching it go red with the message it carries.

Then commit it separately, or at least land it first. A guard that arrives in the same diff as the
code it is meant to have protected is an assertion about your intent.

### Step 5 — Pick the move (§2) from what the CALL SITE does, not from the region

The single question that decides which move is legal:

> **On this path, does the call site already `await`?**

Not *does the function contain an await* — does **this path**. Get that wrong and you ship a
suspension (§3.1).

### Step 6 — Move the text verbatim

- The moved body is the **original text**, with mechanical renames only. Let the compiler enumerate
  the renames; bare references (`f(_config)`, `x: _config`) are the ones a first pass misses.
- No "while I'm here" tidying. A cleanup mixed into a move destroys the only cheap proof you have.
- **Prove it is only the control flow that changed**: a multiset of the file's code lines against
  the base, comments stripped, should show *only* the inversion — a `let` and its assignments
  becoming a signature and its returns:

```bash
strip() { grep -vE '^\s*(//|\*|/\*)' "$1" | sed 's/[[:space:]]//g' | grep -v '^$' | sort; }
diff <(git show origin/main:path/to/file.ts | strip /dev/stdin) <(strip path/to/file.ts)
```

Every line in that diff must be accounted for by the inversion. Anything else is a change you did
not mean to make.

### Step 7 — Re-point every source-text guard by what it PROTECTED

Never by where it sat. For each moved anchor ask: *what defect was this window there to catch?*
Then put the window where that defect can now appear — which is sometimes **two** places:

| the case | before | after |
|---|---|---|
| the failure outcome is recorded before the log | one window inside the region | the helper's `catch` |
| the lookup is not gated on a current project | one window, region-internal | the helper's body **plus a new window over the CALL SITE** |
| the host roots know whether the chat is scoped | window opened at a log line | window opened at the call that consumes it |

The second row is the one that quietly weakens: with the region in a function, a gate can now sit
around the **call**, where the old window could not see it. Break-verify each re-pointing — a gate
on the call, a gate inside the helper, a log moved off its decision, a query no longer asked: each
must go red.

If a guard's list of permitted carriers/positions needs the new module added, that is the list
**working**, not the list obstructing.

### Step 8 — Prove the equivalence

Preference order:

1. **Replica differential.** Export the extraction and run it beside a **verbatim copy** of the
   shape it replaced, over the whole branch space (generated inputs, not inputs you chose).
   Compare whole results *and* the arguments passed onward. A test asserting what you now believe
   the answer to be would agree with a wrong inversion; a replica will not.
2. **Drive it.** If it touches a database, a socket, a clock — inject the seam the codebase already
   honours (a `globalThis` client, an injectable `realpath`, a passed `now()`) and call it. Install
   the seam **before the module binds**; a fake set after the static imports is too late.
3. **Verbatim body plus the census** — and then **say out loud that this is what it rests on.**

> **3 is weaker than it feels, and the way it fails is worth memorising.** A census reads SHAPES. An
> early `if (!inputs.available) return ALLOW_EVERYTHING;` is compile-valid, is the right shape, and
> passes every source-text assertion — while turning *"the isolation inputs are missing, so refuse"*
> into *"there is nothing to isolate from, so allow"*. **Only a call can tell.** Fail-closed
> defaults and fail-open defaults are one boolean apart and indistinguishable to text.

When the differential harness dies (half of it is the code you deleted), **harvest the two parts
that outlive it** before deleting: the **generator** (which inputs matter) and the **property**
(what must hold now). Those become the permanent test.

### Step 9 — Mutation sweep

A test that cannot fail is documentation with a green tick. Sweep mechanically, not by reading:

1. Take a **pristine hash** of every file you will mutate.
2. Per mutation: assert the anchor matches **exactly once** in the pristine text.
3. Write the edit, **re-read the file**, assert the OLD text is now **absent** — this is what proves
   the mutation landed *where the claim is* rather than merely somewhere.
4. Assert the edit is **live**, which is a different question from whether it landed (§3.5).
5. Run the gate; read the **exit code**, never the last line and never a `grep` over the output. When
   you need to know WHICH assertion fired, read the **thrown** one — a verbose reporter prints a code
   frame around the failure, neighbouring source lines and their message strings included, so a grep
   for each assertion's text reports that every mutation fired every assertion. Match
   `^\s*AssertionError: (.*)`.
6. Restore, compare the hash back to pristine.
7. Baseline green at both ends, and a **positive control** — one statement that changes nothing —
   stays green.

> A mutation that reports **0 matches** and leaves the suite green reads as *"this is not covered"*
> when it means *"the edit never happened."* That is the failure direction that looks like a
> finding. Step 3 is the whole defence.

Mutations worth running on every decomposition:

- the helper suspends before its first statement (§3.1)
- an `await` slipped between the write and its consumer (§3.2)
- each guard inside the helper dropped; each guard around the call dropped
- each branch's answer swapped
- the value handed on as a **copy** instead of the live object
- the value handed on through an **accessor** that answers differently per read (§3.6)
- the caller handing a freshly built dependency instead of the one it was given
- each census entry / permitted-carrier entry removed
- the derived population narrowed by hand

**Record the GREEN mutations rather than fixing them.** A mutation that changes nothing observable
is telling you the docblock you were about to write is false. Two real cases: *"dispatch before
applying the prompt"* was green because both bodies were `async *` and nothing ran until the
consumer pulled — so the claim became *what the callee RECEIVES*, not the order of the lines; and a
census entry whose removal changed nothing was labelled as the kind of entry it actually is.

### Step 10 — Run the gates, by exit code

Run everything the repo's contributor docs list, and read `$?`. Known liars: a package manager's
footer line survives a failing run; ANSI colour codes defeat `grep -c "error"`; a build comparison
embeds file paths, so two trees built from different directories always differ.

A suite that only transpiles (vitest, ts-jest with isolatedModules) will happily run a test with a
type error. The typecheck is a separate gate; run it.

### Step 11 — Land it, and write the note

- **One region, one PR.** Ask which parts could be reverted on their own; every answer is a separate
  PR.
- The PR says what the region was, which invariant was at risk, how it was checked, and **what was
  NOT proved**.
- **Direction and mechanism, never magnitude.** *"The containment preflight has left the function"*,
  not *"200 → 96"*. A figure in prose is checked by a human who will eventually be you; a figure in
  an assertion is checked by running.
- Update the note beside the bound: say **which half left** and what remains. Drop any figure the
  change just made stale.
- **Do not merge while CI is still pending.** A suspension regression reached `main` exactly that
  way and cost a second PR plus every open branch inheriting a red base.

### Step 12 — Re-enter at Step 1

The survey is re-run, not reused. The region you ranked second may have become first — or may now
lift for free, because the tranche that just landed took its blocker with it.

---

## 2. The move catalogue

### 2.1 `let` + the block that fills it → `const x = f(…)`

The canonical move. The binding becomes a `const`; the block becomes a function that returns it.
Nothing inside moves relative to its neighbours, so only control flow changed — which is what makes
the equivalence *checkable* instead of arguable (Step 6's multiset diff).

Take it whenever you see a cell declared empty and filled underneath: it is a cell anything below
can reassign, which a reader must scan the whole block to rule out.

### 2.2 Absorb the region into a call that is already awaited

**The best move, and the one people forget.** If the region sits beside a call the function already
awaits, push it *into* that call and let it return what the region produced. Order is preserved for
free, and it pays **no** extra suspension.

> Pricing every remaining region as if each must pay its own suspension is an **upper bound, not a
> floor.** One costing declared a bound unreachable by adding up per-region prices; absorbing
> regions into one already-awaited call paid once, and the real floor was far below the claim.
> Do not trust a per-region price as a reason not to try.

### 2.3 Synchronous helper, `await` left at the call site

When the call site does **not** await on some path: the helper must be synchronous and hand back
whatever must be awaited, with the `await` staying at the call site inside the guard that was
already there.

### 2.4 Decide at the call site with a pure predicate

When the call site awaits only *sometimes*: ask the pure question at the call site and let the
helper keep its own guard too. **Asking a pure question twice costs nothing**, and this is the only
shape that preserves "no suspension on the negative path".

```ts
const resolved = looksLikeCommand(prompt) && cwd ? await resolveCommand(prompt, cwd) : prompt;
```

Dropping the `&& cwd` half passes the original case and fails the near-miss. Write both.

### 2.5 Split the I/O from the write: `plan = await compute()`, then `apply(plan)`

When a region does I/O **and then** writes shared state that the very next call consumes, an `async`
helper puts a suspension between the write and its consumer — a race across every concurrent caller
in the process.

Split it: the async half returns a **plan**; a synchronous half applies it; the call site performs
the apply in the same continuation as the consumer.

If the original `try` wrapped the assignments themselves, a throw part-way left earlier writes in
place. Preserve that by gathering **pairs** — one per write — rather than finished values: a throw
stops at the same point, and the synchronous half writes exactly what was gathered.

### 2.6 Hand back through a callback instead of passing the cell

When the region only ever **writes** a ref/cell, pass `onResult(value)` rather than the ref. The
write stays inside the owner, and no mutable object crosses the boundary.

This is sometimes forced: React's compiler rules refuse a ref passed to a function that then mutates
it (*"Modifying a value previously passed as an argument to a hook is not allowed"*) — as an
**error**, not a warning. Measured rather than reasoned: passing refs turned one warning into two
errors; callbacks reported nothing.

Corollary: **keep the region that is the sole reader of a cell at home.** If the `finally` is the
only place a ref is read, leaving it behind means no ref crosses the boundary at all.

### 2.7 The prologue stays; the helper begins at the first `await`

For an `async` region whose first statements are synchronous and order-sensitive (a busy flag, a
listener registration, an event emitted), lifting the **whole** body defers every one of them by a
microtask. Everything still works. Every behavioural test still passes. The flag flips one tick late.

Leave the prologue in place and start the helper exactly where the first `await` always was.

### 2.8 One module per member of a family, and a census that reads the directory

When the region is *n* similar things (hooks, handlers, validators), give each its own module and
add a single module that enumerates the directory and **throws on empty**. Every census then reads
that enumeration, so a file added later cannot land where nothing is looking.

### 2.9 In a component: take a region of the returned tree out as a child

`.tsx` complexity counts the component, so the move is to extract JSX, not logic.

**Safe when the child calls no hook and is declared at MODULE scope** — it has no state a remount
could wipe, and it is the same component type on every render, so React does not remount it. A child
declared **inside** the component is a new type on every render and *does* remount. That distinction
is the whole of it.

### 2.10 Two consumers of one answer → one module that computes it once

Not a size move — a **correctness** move, and the highest-ranked outcome there is.

When one fact governs two consumers thirty lines apart, each consumer's rule may be thoroughly
tested while *"they read the same answer"* is tested nowhere. Diverged, the failures are opposite
and both silent, and every existing case stays green because each half is individually right. Lift
the fact and both consumers into one module whose centrepiece asserts the pairing **over every input
the API accepts**, not over the two anyone would think to write down.

---

## 3. The six invisible costs

### 3.1 Suspension — an `async` helper cannot return without suspending its caller

> In an `async` function, a region that reached **no `await`** on some path now yields one more
> queued microtask before everything after it runs.

It is a behaviour change. It is invisible to a green suite. It is the single most common way a
decomposition ships a regression.

**Write the helper synchronous first and let the measurement decide.** One was written `async`, and
a tick-counting test went up by one because a path through it reached no `await` at all — while the
region absorbed into an already-awaited call on the same day cost nothing. The only thing separating
them is whether the call site was **already awaiting on that path**.

If the codebase has tests that count ticks, they are your friends. If it does not, the guard is:
call the function and **do not await it**, then assert what has already happened — plus a second case
asserting what has *not* yet happened, without which a body that ran to completion synchronously
would satisfy the first and measure nothing.

### 3.2 Continuity — a write and its consumer must stay in one continuation

Process-wide mutable state (`process.env`, a module singleton, a registry) written by the region and
read by the next call cannot have a suspension opened between them: every concurrent caller in the
process shares those keys. The inline code had no such window because its last `await` came
**before** the writes. See move 2.5.

### 3.3 Census vacuity — source-text guards fail open

Covered in Steps 3 and 7. The compressed form: **a guard that reads text goes green when the text
moves.** Derive populations; re-point by what was protected; break-verify the re-pointing.

And the mirror image: a guard whose scan suddenly finds *nothing* (*"the scan found no raw writes at
all"*) is reporting that the carriers walked out — treat it as a finding, not as a list to widen.

### 3.4 The finding MOVES rather than clears

Sometimes the extracted module is **itself** over the bound. Then the lift has relocated the problem,
and putting your own new module on the warn list to make your own new code pass is exactly the edit
the bound exists to make visible.

**That is a stop, not a partial land.** Report the chain — *"clearing this needs three lifts, and the
third wants a reviewer who can drive a real turn"* — and take the costed no.

Beware the shape that looks like an escape and is not: a **builder for a call's argument list** that
takes a dozen parameters and hands back an object the caller forwards. A number bought, and no rule
anyone can call.

---

### 3.5 A mutation that LANDED is not a mutation that RUNS

Steps 2 and 3 answer *"did the text change"*. Nothing yet answers *"does the changed text run"*, and
a sweep whose mutations are inert reports the whole surface as uncovered.

Two shapes, both from one sweep:

- **A duplicate key in an object literal.** A getter added at the top of a call's argument while the
  literal's own shorthand stays further down: **the later property wins**, the getter is never
  consulted, the call is unchanged, and the case stays green. It reads exactly like a hole in your
  guard, and it is a hole in your mutation. TypeScript emits it without complaint.
- **A mutation that breaks the build instead of the behaviour.** `await import(...)` dropped into a
  non-`async` arrow goes red — for a compile error, not for the guard. The same lie in the other
  colour, and an exit code alone cannot tell them apart.

So add one check per mutation that it is live, and one control that is stronger than a positive
control:

- **In an object literal**, `grep` the mutated call for the property name and assert it appears
  **once**.
- **Run the mutation against the version of the test that is SUPPOSED to be blind to it** —
  `git show <sha>:<path>` for the pre-fix file — as well as the new one, in the same command.
  *Old green, new red* is the evidence a hole was real and is closed. New-red alone says nothing
  about the hole; old-green alone means the mutation is inert.
- **Suspect the mutation before the guard.** Whenever a break-verification comes out the comfortable
  way, that is the prior.

### 3.6 A wrapper observes by READING, so an accessor decides what it sees

This is the limit of every capture-by-wrapping guard, and no number of hops closes it. A wrapper
records `arg.thing` and calls through; the real callee destructures `arg.thing` itself. An argument
whose `thing` is a **getter** can answer the wrapper with the live object and the callee with a copy,
so the capture agrees with everyone while the callee works on something nobody else holds.

**The escape is to stop holding a reference at all.** Ask what the callee DID:

- write a sentinel in on the producers' side and assert it reaches the real consumer's **output** —
  the frames on the socket, the rows written, the file on disk
- or assert the callee's own effect is present on the object the rest of the chain uses

**But an effect-based guard has a floor, and you must find it before you trust the mutation.** If a
mutation reproduces the callee's **entire** observable effect, the result behaves identically and it
is not a defect — a guard that reddened it would reject correct code. Measure the effect's whole
extent before calling such a mutation a hole: instrument the real run and diff what the callee
actually changed. One review round turned on exactly this, and the answer was that the callee's
other writes were gated off on the path the harness drove, so there was nothing left to lose.

---

## 4. Stop conditions

Stop the loop — and say which one fired — when:

1. **The bound clears.** Remove the entry; do not leave a note that describes history.
2. **The next region is a costed no.** Write the cost and the open question.
3. **The finding moves** (§3.4).
4. **Nothing renders it.** Before sweeping a file, confirm something reaches it: `grep` for a
   *renderer or caller*, not for an import. A type-only import keeps a file "used"; a test-only
   reader keeps it "used"; dead-code tools that treat tests as entry points will never report it.
   **The tranche written to justify a file can become the thing that hides it.** If it is
   unreachable, say so in the file and stop — do not spend the tranche and do not delete it on your
   own authority.
5. **Someone else is in the file.** Check open PRs by *files touched* and the file's recent history
   on the mainline — a PR merged an hour ago is in neither the open list nor your working tree.
   Re-run that check **immediately before pushing**, not only before starting.

---

## 5. Checklist

Per tranche:

- [ ] Region named as a noun phrase; cells-written counted
- [ ] Two or three candidates costed; the chosen one has a reason beyond size
- [ ] Every test naming the file or the identifier found and sorted into behavioural / source-text
- [ ] The adjacency invariant identified and, if untested, guarded **on the unmodified code** and
      break-verified there
- [ ] Move chosen from what the **call site** does on each path
- [ ] Text moved verbatim; multiset diff shows only the inversion
- [ ] Every source-text anchor re-pointed by what it protected, each re-pointing break-verified
- [ ] Equivalence proved by replica or by driving — or the weaker basis stated out loud
- [ ] Mutation sweep: anchor matches once, old text absent after the write, **the edit is live**
      (§3.5), pristine hash restored, exit codes read and the THROWN assertion named, positive
      control green, green mutations recorded not fixed
- [ ] Any guard that captures by wrapping asked whether an accessor decides what it sees (§3.6)
- [ ] All gates run by exit code, including the typecheck the test runner does not do
- [ ] PR states what was not proved; note beside the bound says which half left; no magnitudes
- [ ] CI green **before** merge
