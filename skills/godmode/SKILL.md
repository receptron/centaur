---
name: godmode
description: Centaur's full-auto mode. `/godmode issue 124` takes a GitHub issue all the way to a merged PR — read it, ask every open question in ONE batch up front, then plan, implement, prove, open the PR, run the cross-model review loop and CI, and merge only when every gate holds. `/godmode pr 88` drives an existing PR to mergeable (every review finding answered, CI green). `/godmode "fix the login screen"` turns a request into an issue first, then drives it. Use when the user types /godmode, or asks to take an issue or PR "all the way" without stopping. For the same flow with a confirmation before every step, see /mortal.
argument-hint: "issue <n> | pr <n> | \"<request>\""
---

# /godmode — fast AND correct, all the way to merge

The user hands over a piece of work and expects to be asked once, then to come back to a merged PR.
Every stop after the question batch costs them a context switch, so this mode stops later only for
the cases in **When to stop**.

**God, but careful.** Speed comes from not stopping; correctness comes from the gates. Nothing merges
on an argument: behaviour preservation is proved by running old and new side by side, every decision
is broken once to prove a test notices, review findings must carry evidence, and CI is green on the
exact head that merges. Invoking `/godmode` is the user's explicit permission to branch, commit,
push, open the PR and — when every gate holds — merge it with a merge commit. It is not permission
for anything in **When to stop**.

The user's rules (`~/.claude/CLAUDE.md`, `~/.claude/rules/`, the repo's `CLAUDE.md`) apply throughout
and win over anything here. Reply in the user's language.

## Requirements

- **Required:** Claude Code with this plugin; the GitHub CLI `gh`, logged in (`gh auth status`), on a
  GitHub repository you can push to. Without `gh` the issue and PR flow cannot run: say so and stop.
- **Recommended:** the Codex CLI (`npm i -g @openai/codex`, then `codex login`), plus GNU `timeout`
  for calling it safely (on macOS `brew install coreutils`). With it the review is
  a second, different model; without it a fresh Claude subagent reviews — independent of the author,
  but sharing the model's blind spots. Say which one this run uses at the start of Phase 7.
- Every `codex exec` call follows `${CLAUDE_PLUGIN_ROOT}/docs/codex-cli.md`.
- **Optional:** the [gatecrasher](https://github.com/receptron/gatecrasher) plugin and Node 24+, in
  a repository with a `.gatecrasher/` access policy. With them, an auth or permission change is held against the
  written policy and stops only when access widens; without any of them, such a change always stops. The
  whole procedure is `${CLAUDE_PLUGIN_ROOT}/docs/gatecrasher.md`.
- **Optional:** Node 24+ for checking the documents a change edits with chaff (Phase 5). Without it
  that check is reported as not run.

## Route the argument

| argument | what happens |
|---|---|
| `issue <n>` or an issue URL | the full flow below, from Phase 1 |
| `pr <n>` or a PR URL | Phase 7 onward on that PR: review loop, bot comments, CI, then Phase 8. When the PR changes what users see and carries no `/ui-review` report naming its current head, run `/ui-review` first (Phase 5, step 4) and add the report to the PR. Likewise, when the PR changes the shape of stored data and carries no `/data-design review` report naming its current head, run it first |
| a quoted request | draft an issue from it with `/issue-draft`, show the draft in the Phase 2 question batch, create it on approval, then run the full flow |
| nothing | ask which of the three |

A bare number means the repository of the current checkout
(`gh repo view --json nameWithOwner -q .nameWithOwner`).

## What this mode delegates

This skill orchestrates; the depth lives in the skills it calls. Do not re-implement them:

| step | skill |
|---|---|
| review loop on the PR | `/codex-cross-review` when the `codex` CLI is installed (`command -v codex`); otherwise the same loop with a fresh Claude subagent as the reviewer (see Phase 7) |
| a red CI run | `/ci-fix` |
| running locally what CI will run | `/ci-parity` |
| a change claiming "behaves the same" | `/refactor-safely` |
| proving the tests notice a broken decision | `/mutation-check` |
| tidy after the merge | `/pr-merge-tidy` |
| checking the screens a change touches against the UI design principles | `/ui-review` |
| deciding or checking the shape of stored data a change touches | `/data-design` |
| checking the prose of the documents a change edits | `/chaff` (through `tools/chaff/risen.mjs`) |
| judging the change against the app's access policy, when `.gatecrasher/` exists | `/gatecrasher:review` (see `${CLAUDE_PLUGIN_ROOT}/docs/gatecrasher.md`) |

## Phase 1 — Understand (no questions yet)

1. `gh issue view <N> --json title,body,author,state,labels,comments`. Stop and report if it is
   closed, or if `gh pr list --state all --search "<N> in:body"` shows a PR already working on it.
2. Read the repo's `CLAUDE.md` / `AGENTS.md` / `CONTRIBUTING.md` and every doc they point to for the
   area the issue touches.
3. **Establish the claim.** A bug: reproduce it, or trace one concrete call chain from a real entry
   point to the line, naming the caller that supplies the input. A feature: find where it would
   live and what already does half of it. If a bug cannot be reproduced or reached, say what was
   checked and stop — that IS the result.
4. **Widen.** Which other call sites decide the same thing, which sibling inputs take the same
   branch, which layer the rule belongs in. Note the scope you would choose and what you would
   leave out.

## Phase 2 — Ask everything, once

Collect every question whose answer changes what gets built: direction when the issue offers
options, scope edges found in Phase 1, defaults, names the user will see, anything irreversible. Ask
them in ONE round (AskUserQuestion, up to four questions per call; several calls back to back if
needed, with no work between them). Put the recommended option first, marked `(Recommended)`, with
the reason in its description.

Do NOT ask what the code, the docs or a sensible default already answers. **After the answers, do
not stop again** except for **When to stop**. A follow-up the answers raise is decided by the most
conservative reading and recorded as an Item to Confirm in the PR.

## Phase 3 — Branch and plan

1. `git status --porcelain` and the current branch. A dirty tree or an unmerged feature branch is
   someone's work in progress: ask, do not touch it.
2. `git fetch`, check `git log HEAD..origin/<default>`, and branch from the up-to-date default:
   `fix/<N>-<slug>` for a defect, `feat/<N>-<slug>` for anything new.
3. Write `plans/{fix,feat}-<N>-<slug>.md`: the problem, the Phase 2 decisions in the user's words,
   the approach, what is out of scope, and how it will be verified. Commit it.

## Phase 4 — Implement

- Put the decision the issue is about into a pure function in its own file and route the caller
  through it. Test it in both directions: normal inputs, and empty / malformed / boundary / thrown.
- When the change touches the shape of stored data (a new field or kind of record, how something
  is saved, deleted or migrated), run `/data-design design` on what it adds and change
  `docs/data-model.md` first, in the same PR.
- Commit after each meaningful step, adding files one by one.
- Update README and the docs that describe the changed behaviour, in the same PR.

## Phase 5 — Prove it before the first push

All of these, every time:

1. The repo's format → lint → build → typecheck, and **the full test suite** — or `/ci-parity`.
2. **Break each decision you added** — invert it, delete the call, drop the wiring — and confirm a
   test goes red; restore and confirm the tree is clean (`/mutation-check`). A decision no test
   notices gets a test before the PR opens.
3. **Behaviour preservation is run, not argued.** Any part of the change claiming "same behaviour"
   goes through `/refactor-safely`.
4. **Run the app** when the change sits on a path every request or caller passes through, or the
   issue is about behaviour a user sees. Drive the happy path and the rejection against the process
   you started from this checkout, and name what you could not exercise. When the change touches
   what a user sees, run `/ui-review` on the screens it changes, against a local or test instance
   only — it never fires an action with an effect outside the screen (send, pay, publish, delete
   real data), and reports such an action as not checked: fix the *blocks* and *hurts*
   findings the change introduced, record the ones that were already there, and keep the report
   and the screenshots it took for the PR. With no working browser the report says so and lists
   the live checks as **not checked**; that report is what goes in the PR. When the change touches
   the shape of stored data, run `/data-design review` on the branch: fix the *breaks data* and
   *drifts* findings the change introduced, record the ones that were already there, and keep the
   report for the PR.
5. **Hold it against the access policy** when the repository has `.gatecrasher/`, whatever the change
   looks like: one of the three cases in `${CLAUDE_PLUGIN_ROOT}/docs/gatecrasher.md` → *In `/godmode`*.
6. **Check the documents it edits** when the change adds or edits Markdown (README, docs, a plan):
   `node "${CLAUDE_PLUGIN_ROOT}/tools/chaff/risen.mjs" origin/<base>`. It runs chaff on those files
   as they are on the branch and on the base, and lists only the rules that gained findings, with
   every finding of those rules (the new ones are among them). Fix the
   risen *error* and *warning* findings, or say in the PR why one is wrong for this text (`/chaff`
   has the three choices); *info* findings are listed, not required. Findings already on the base
   are not this change's. Exit 2 means it could not run (Node below 24, no network): say so.

## Phase 6 — The PR

Body, in this order:

- **Summary** — what changed and why.
- **Items to Confirm / Review** — risky decisions, assumptions, anything unverified. Mark each one
  that **only a human can settle** with `[human]`.
- **User Prompt** — the issue link plus the Phase 2 answers in the user's own words.
- Approach and key decisions, and **Verification** — what was run and what it showed, naming the
  command rather than quoting counts. A UI change includes the `/ui-review` report and the
  screenshots it took (or its statement that no browser could run), and the `[human]` item for how
  it looks lists what the review marked **not checked**. A change to the shape of stored data
  includes the `/data-design review` report. A change to Markdown includes the chaff
  result: the risen rules and what was done about each, or that nothing rose, or why it did not run.
- `Closes #<N>` only when the PR resolves the whole issue; otherwise `Refs #<N>`.

Push, open the PR, and comment its link on the issue.

## Phase 7 — Review and CI

1. **Cross-model review to convergence.** With `codex` installed, run `/codex-cross-review <PR>` to
   its exit: one clean round on an unchanged head. Without it, run the same loop with a fresh Claude
   subagent as the reviewer: give it the PR, the head sha and the rules of `/codex-cross-review`'s
   prompt (every finding at once, every site, severity, evidence, a verdict line naming the head),
   and never let the subagent that wrote the code review it.
2. Findings without evidence do not block: record them, answer them, move on.
3. Then read every other bot's comments on the final head, inline threads included, and triage them
   per `${CLAUDE_PLUGIN_ROOT}/docs/pr-bot-review.md`: answer or fix each.
   A fix pushed here sends the PR back to step 1 for its own round.
4. When the repository has `.gatecrasher/`, run `/gatecrasher:review <PR>` on the head that will
   merge (`${CLAUDE_PLUGIN_ROOT}/docs/gatecrasher.md` → *In `/godmode`*); a push after it needs
   another.
5. A push in this phase that changes UI files makes the `/ui-review` report stale: run it again on
   the screens that push touched, so the report names the head that will merge. The same holds
   for the `/data-design review` report and a push that changes the shape of stored data.
6. CI must be green on the head that will merge. A red check goes through `/ci-fix`.
7. If the default branch moved, merge it into the feature branch (never rebase) and let CI run on
   the result.

## Phase 8 — Merge

Only this phase merges — the review loops of Phase 7 return without merging when `/godmode` runs
them. Merge only when ALL hold for one sha, the one you reviewed:

- the last review round on that sha is clean;
- every required check is green on that sha;
- every bot comment is answered;
- when the repository has `.gatecrasher/` and the plugin ran, its last verdict is **not blocking**
  and was given on that sha against the PR's `baseRefName`;
- no Item to Confirm is marked `[human]`.

Immediately before merging, read the PR again (`gh pr view <PR> --json headRefOid,statusCheckRollup`)
and stop if its head is no longer that sha. Then merge with
`gh pr merge <PR> --merge --match-head-commit <sha>` (never squash, never rebase): GitHub refuses the
merge if anything was pushed in between.

Confirm with `gh pr view <PR> --json state,mergedAt` — a merge is never reported from the command's
exit alone.

## Phase 9 — After the merge

1. **Comment on the issue**, in the reporter's language: what changed, how to try it, what was
   verified, and anything still open for them.
2. Switch back to the default branch, pull, and delete the local branch.
3. `/pr-merge-tidy <PR>` to file the plan away.
4. Do not release. Say whether the change is worth a release and let the user ask for it.

## When to stop and ask

Only these, and each stop says exactly what is needed:

- **`[human]` items at merge time** — behaviour only the user can judge or reach (how a UI looks, a
  real device, an external account), a product choice Phase 2 did not settle, anything destructive
  or irreversible, and any change to secrets or billing. A change to auth or permissions stops
  too, unless `/gatecrasher:review` judged it **not blocking** against the repository's
  `.gatecrasher/` policy on the sha that merges (`${CLAUDE_PLUGIN_ROOT}/docs/gatecrasher.md`); a
  widened cell always stops. Stop with the PR green and reviewed, and list what to test and how.
- **The claim does not hold** (Phase 1, step 3).
- **The review concludes the PR should not merge as is** — a split, a different approach, or a
  close. Present the reasoning; the user decides.
- **CI stays red for a reason outside the change.**
- **A conflict with the default branch whose resolution is a judgement call.**

## Report

One report at the end, not per phase: the PR and merge state (checked with `gh`), what was proved
and how, the review outcome, the issue comment link, and anything left open with the reason.
