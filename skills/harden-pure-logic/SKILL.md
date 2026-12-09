---
name: harden-pure-logic
description: Clear the untested logic out of a repository, one target at a time — survey what is untested, reach it (moving it only when it cannot be reached where it is), prove any move changed nothing, and land it with tests that go red. Use when the user says "add more tests", "extract the pure functions and test them", "raise the coverage", "harden this module", or asks for a campaign across a module rather than one change. Covers picking targets by what breaks rather than by what is easy, the four ways past a type that blocks the test, the verification ladder each tranche owes, and what goes in the public repo versus the issue tracker. For the hazards of any individual move use /refactor-safely; for the review loop use /codex-cross-review.
---

# /harden-pure-logic — put the untested logic of a repository under tests

A campaign, not a change. The unit is a **tranche**: one coherent target, one PR, one review
loop, merged before the next starts. Ten tranches run this way beat one PR that touches ten
things, and not because they are smaller — because each one's claim is separately provable and
separately revertible.

The loop below was measured over a long campaign on a live commercial service. Every rule in it
cost something.

## What you are optimising for

> **reach it without changing it > move it verbatim and prove the text is identical > extract it
> with an honest type and prove the behaviour > a costed no**

The list is in cost order and the first entry is the one people skip. A test that needed no
production change cannot regress anything — there is no diff to review, no equivalence to argue,
no second reviewer needed. Reach for a move only when you have established the code cannot be
reached where it is.

**Coverage is not the goal and must not be the metric.** The goal is *"this decision now goes red
when someone breaks it"*. A sweep optimising a percentage will find you font sizes and margins.

## Step 1 — survey, and rank by what breaks

Do this once for the whole campaign; it is what makes the tranche order defensible.

```bash
# every exported symbol with no test naming it
for f in $(find src -name '*.ts'); do
  for n in $(grep -oE "^export (const|function) [a-zA-Z0-9_]+" "$f" | awk '{print $NF}'); do
    grep -rqlw "$n" test/ || echo "$f  $n"
  done
done

# what each candidate file drags in — the heavy edge is the whole story
grep -E "^import" <file> | grep -vE "type|\./|\.\./"
```

Then rank. **Not by size, and not by how easy the test would be.** By what is wrong if the code
is wrong:

1. **Money** — a price, a discount, a tax split, anything printed on a receipt or sent to a
   payment provider.
2. **A boundary** — a path or an id that separates one account's data from another's; a
   permission check; anything that decides *whose* data is read.
3. **Input validation at a trust edge** — what an API accepts before the value reaches storage.
4. **A rule written twice** — the same computation in two places with nothing linking them.
5. **Everything else.**

And a standing exclusion: **presentation data is not logic.** Font sizes, margins, colours,
border flags. A mutation sweep will report them as gaps; they are not. Say so once and move on.

## Step 2 — for each target, establish whether it has to move at all

Read the file's imports, not the function. A pure rule is untestable for exactly one reason
nine times out of ten: **something else in the same file has a heavy import**, and importing the
file runs it.

Ask, in order:

1. **Can a harness reach it as it stands?** Framework-scoped APIs, implicit stores and ambient
   values are usually all installable from a test. Build that harness once, keep it in
   `test/helpers/`, and every later target that touches the same framework is free.
   → `/refactor-safely` § *Reaching the code without moving it at all*
2. **If not, can the pure part move verbatim?** Cut the text, paste it into a new file, fix the
   imports, repoint the callers. Do not re-export from the old location. **Then prove the moved
   text is byte-identical** against the pre-move version — that is the entire equivalence
   argument, and it is a two-line script.
3. **If the rule is tangled into a loop or a callback, extract it** with a parameter type that
   says what actually arrives, and prove it the way `/refactor-safely` says to prove any lift.
4. **Otherwise, a costed no.** What it would buy, what the risk is, what would have to be
   established first. File it. Move to the next target.

### When a type is what blocks you

The commonest wall is not the code, it is a declaration narrower than reality — and you discover
it because the test cannot express the input the code plainly handles. The tell is a **guard
defending against a shape the type says cannot exist**.

Four ways out, in preference order, with the evidence each one owes:
→ `/refactor-safely` § *A declaration narrower than reality is what blocks the test*

Correcting a declaration is usually right and usually cheap: types are erased, so nothing emitted
changes. Prove that rather than asserting it — compile before and after and diff the emitted
output — and if the project has a template-aware checker CI does not run, run it yourself and
compare the counts both ways.

## Step 3 — the verification ladder

Each tranche owes the rungs its change actually reaches. Skipping one is a decision to state, not
an omission to leave silent.

| rung | owed when | what it is |
|---|---|---|
| tests go red | always | mutate each rule the tests claim to cover; every one turns a test red |
| equivalence | anything moved or rewritten | old code verbatim beside new, generated inputs, whole results compared |
| harness verified | whenever equivalence was claimed | mutate **each edited line**; a zero means a blind generator *or* an equivalent mutation, and you must say which |
| tracked-tree | any test importing outside the usual tree | `git archive HEAD` plus the setup CI itself runs |
| timezone | anything deriving a date, weekday or formatted time | the suite under zones on both sides of the date line |
| the app | a change every request or caller passes through | start it and drive the real path |

**Commit before you mutate anything**, every time. The restore step does not distinguish your
mutation from your uncommitted work.

## Step 4 — the record, and where findings go

Three artefacts per tranche, and they are not interchangeable:

- **The PR body** — what changed, how equivalence was established, and an *Items to Confirm*
  section naming the judgement calls a human should check. Never a figure: say what moved and
  name the command, not the number.
- **The plan file** — the same, durable, in the repo.
- **The issue tracker** — *everything about a defect*. Reproduction, reachability, what breaks.

That last split is not bookkeeping. **On a public repository running a live service, a defect you
have found and not yet fixed is a disclosure**, and a PR body is the wrong place for it. Write
"the points to confirm are recorded in <tracker>#N" and nothing else. The same applies to plan
files, commit messages and code comments — all of them ship.

Pinning the behaviour in a test is fine. *Explaining what an attacker would do with it* is not.

## Step 5 — review, and when it is needed

- **Tests only, no production change** → no second reviewer. This is most of a good campaign.
- **Anything that touches production code, including a type** → cross-review, every time.
  → `/codex-cross-review`

In a long campaign the review rounds cluster on the tranches that moved code, and they find two
things repeatedly: **coverage gaps on paths you did not know were live**, and **non-determinism in
your own tests**. Both are worth the rounds. What is not worth a round is prose, so say in the
brief that prose findings are severity N unless believing the sentence would cause a wrong change.

## Stop conditions

A campaign ends when the remaining targets are all one of:

- **reachable only with a real browser, device or network** — a DOM measurement, a push
  registration, a PDF renderer;
- **a thin wrapper with no decision in it** — four lines forwarding arguments to an SDK;
- **behind a costed no** you have already filed.

Say which of the three each remaining item is. A campaign that reports "done" without that list
is one nobody can resume.
