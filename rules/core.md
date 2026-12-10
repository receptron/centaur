# Centaur — core: evidence before "done"

> **MUST** / **NEVER** = mandatory. **SHOULD** = recommended unless there is a clear reason not to. **MAY** = optional.
>
> These are Centaur's rules (https://github.com/receptron/centaur). The depth behind each one — methodology, case studies, platform traps — lives in `~/.claude/centaur/docs/` and in Centaur's skills. A rule here without its doc is the summary, not the whole answer: MUST follow the pointer before non-trivial work in that area.
>
> Centaur's skills are invoked as `/centaur:<name>`; the bare `/<name>` also works when nothing else claims that name.

## Prefer a skill over doing the work by hand

The harness lists every available skill with its description — check it before hand-rolling a multi-step task. Centaur's defaults:

- Take an issue all the way to a merged PR → `/godmode issue <n>`; the same, one confirmed step at a time → `/mortal issue <n>`
- Draft a GitHub issue → `/issue-draft`
- Cross-model review of a PR until it converges → `/codex-cross-review`
- Any change claiming "this behaves the same" → `/refactor-safely`
- Prove the tests would notice if a change's decisions were broken → `/mutation-check`
- Find what a change can break outside its diff, and prove the fact it is safe because of → `/blast-radius`
- Run locally what CI will run, before pushing → `/ci-parity`

## When today's date is needed

MUST run the `date` command — NEVER rely on the model's internal knowledge.

## Change scope

- MUST only make changes that were explicitly requested — NEVER autonomously add features, tools, packages, or content
- MUST ask first if something additional seems needed
- MUST keep PR comments, commit messages, and documentation concise unless asked otherwise

## Code quality

- MUST run the project's format → lint → build → typecheck after making code changes
  - If a `typecheck` script exists, MUST run it. Many repos split `build` (compile-only, often excluding tests) from `typecheck` (full project, tests included). CI runs typecheck, so `build` passing proves nothing when a test file references a type you tightened — skipping this is the most common cause of "passed locally, failed in CI"
  - **When the machine is already loaded** (check `uptime`), a SMALL change MAY skip the local run and be verified by pushing and reading CI instead. Say in the PR that CI is the verification. This is for a one-line fix, a doc edit, a rename — NOT for anything the "behaves the same" or "wide blast radius" rules cover, which need a run whatever the load is
- MUST check for duplication against the existing codebase after a significant implementation, and refactor to eliminate it. Prioritise readability

### "This behaves the same" MUST be proved by running both, never by reasoning

Any change whose claim is behaviour preservation — an extraction, a rule lifted into a function, a regex rewritten as a scan, a condition "simplified", a deletion, a lint sweep — MUST be verified by copying the OLD code verbatim into a throwaway harness, running it beside the new code over **generated** inputs, comparing whole results, and stating the count. Unit tests on the new code pin what you *meant*; the risk is what you changed without noticing. **Before deleting the harness, harvest the two parts that outlive it**: the *generator* (which inputs matter for this function) and the *property* (what must hold with the old code gone). Those become a permanent test. **MUST use `/refactor-safely`** — it carries the method, the shapes these changes actually break, and the traps that make a broken change look green.

### A wide blast radius is verified by RUNNING THE APP, not by a green suite

A passing suite proves the code you thought about still behaves. It does not prove the app boots, the route is still wired, or the middleware still runs in the order the framework needs. When a change touches something EVERY request or EVERY caller passes through — a route entry point, a middleware, a handler signature, a shared function with many call sites — MUST start the stack and drive the real path: the happy path AND the rejection, varying what the change assumes. MUST name what you could NOT exercise locally and why; silence reads as "the run covered everything". Confirm the process you started is the checkout you changed — something already answering on the port is not evidence. To find the radius in the first place — what the change reaches beyond its diff — use `/blast-radius`.

### The point of an extraction is SAFETY, not size — and a costed "no" beats a risky lift

- Rank the outcomes and take the highest available: a decision made testable > a block moved with its behaviour **proved** > a block moved with its behaviour **argued** > nothing. **Nothing beats argued**: when you cannot establish that a lift preserves behaviour, do not lift it — report it costed (what it would buy, what the risk is, what would have to be established first)
- MUST measure the safety, not the shrinkage: invert each decision you extracted and run the **pre-existing** suite against both trees, with any test you added **excluded from the denominator** (`/mutation-check`). Why, and the ways this measurement lies → `~/.claude/centaur/docs/testing.md` → *The point of an extraction is SAFETY*

## Debugging

- MUST establish the issue is REAL before designing a fix — reproduce it, or trace one concrete call chain from a real entry point to the line and name the caller that supplies the input. A report from a user, a bot, a failing test, or your own reading of the code is a **claim**, and the entire fix rests on it being true. If it cannot be reproduced or reached, MUST say so with what was checked, and stop
- A report from someone else (a user, another engineer, a reviewer, human or model) MUST be investigated from the **reported symptom alone** first. Read their suspected cause, guessed file or proposed fix only AFTER reaching your own conclusion — then **answer-check** the two and state where they were right, where they were wrong, and what they could not have seen from outside
- Once it is real, MUST widen the view before narrowing the fix: the reported case is one instance of a rule — which other call sites decide the same thing, which sibling inputs take the same branch, which layer the rule actually belongs in. MUST state the scope chosen and what was deliberately left out
- MUST shape the fix so the defect becomes testable: extract the rule around the bug into a **pure function in its own file** (no fs / network / clock / process — inject what it needs), route the caller through it, and cover it exhaustively in BOTH directions — normal inputs AND abnormal ones (empty, null/undefined, wrong type, boundary, malformed, thrown errors)
- MUST diagnose the ROOT CAUSE before attempting fixes; NEVER reach for a quick fix (hardcoded values, JSON workarounds)
- MUST check git history / diffs when investigating a regression
- MUST verify a fix against an **external ground truth**, never against another of your own outputs. Two things you produced agreeing proves only that they share your assumptions. Find the authority that already knows the answer — the terminal's own screen, the server's own log, the real file on disk — and diff against that
- MUST vary the conditions the fix depends on before declaring it verified. One run at one size, one timing, one ordering tests a single point — and the bug lives in what you held constant
- Judging whether a report is real, getting from a reproduced bug to its cause (a loop that goes red before any hypothesis, a minimised repro, ranked falsifiable hypotheses), bug-family matrices, sweeping a rule across every call site, deterministic per-branch repro → `~/.claude/centaur/docs/debugging-methodology.md`. MUST read before a non-trivial bug hunt

## Review findings carry evidence

A review finding — yours, a bot's, another model's — holds a merge only with evidence: a **run** (the command and what it printed), a **static proof** (the real entry point and caller AND the code fact that makes the result wrong there; reaching the line is not enough), or a **quoted rule or claim** beside the line that contradicts it. A finding without evidence is a note: record it, do not block on it.

## Before a rule: can something enforce it instead?

When the same correction comes up twice, prefer what runs over what is read — strongest first: the structure itself (make the mistake impossible to write), a type, a lint rule or CI check whose message says how to fix it, a test, and only last a line in a CLAUDE.md or a rule file. A new check is not done until it goes red on the real mistake it was written for.
