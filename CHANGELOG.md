# Changelog

## 0.1.9 — 2026-12-12

`/ui-review` judges as the least-informed person a screen is for, and walks screens that change while they are used, state by state.

### Update

```text
/plugin marketplace update centaur
! claude plugin update centaur@centaur
```

Then restart Claude Code and run `/centaur:setup update`: it refreshes `~/.claude/centaur/docs/ui-design.md`, which changed.

### Changed

- **`/ui-review` for guided and changing screens** (#54). `docs/ui-design.md` gains a section, *Screens that change as the user works*: keep the frame still (disabled in place, not hidden per state), an always-visible next step naming the place and a reason, a marked next target, pointers that lead to something real in every state, the user's own actions in the shared history, disclosures that open under their trigger with one open at a time, kept selection and scroll, alarms shown by more than colour, plain meaning for raw data — with checklist lines. `/ui-review` now names the least-informed intended user first and judges as them; the three-second look lists every visible word as known or not known to that person and compares the most prominent element with the first action needed; a new step walks a changing screen state by state and opens and closes every disclosure. Measured with an exam built from a real UI PR: a blind review now finds most of the points the real user raised on the pre-fix screen, where it found almost none, and no longer praises hiding controls (the runs are in #54).

## 0.1.8 — 2026-12-10

A debugging rule for reading someone else's report: the symptom first, the reporter's diagnosis after, then an answer-check between the two.

### Update

```text
/plugin marketplace update centaur
! claude plugin update centaur@centaur
```

Then restart Claude Code and run `/centaur:setup update`: it refreshes `~/.claude/rules/centaur-core.md` and `~/.claude/centaur/docs/debugging-methodology.md`, which changed.

### Added

- **Symptom first, then answer-check** (#51). `rules/core.md` → *Debugging*: a report from someone else — a user, an engineer, a reviewer human or model — is investigated from the reported symptom alone; their suspected cause, guessed file or proposed fix is read only after reaching your own conclusion, and the two are then compared: where they were right, where they were wrong, what they could not have seen. `docs/debugging-methodology.md` → *Is the report real?* gives the reasons: a diagnosis read first anchors the search, and the reporter's wrong guess marks where the product misled them.

## 0.1.7 — 2026-12-10

`/ci-speedup` corrected: a finding in 0.1.6 did not survive a fuller measurement, and the skill now measures the way that caught it.

### Update

```text
/plugin marketplace update centaur
! claude plugin update centaur@centaur
```

Then restart Claude Code. No `/centaur:setup update` is needed: no rule or doc changed.

### Fixed

- **`/ci-speedup`** (#48). 0.1.6 said that moving a slow OS off PRs had raised the total in one repository. Measured over every run in the same window, the median was flat and the p75 fell sharply, and the queue rise appeared in a control repository too. The claim is gone, and moving an OS off PRs is credited when it is on the critical path *or* when its runners are the scarce ones PRs queue behind. The skill now asks for the p75 beside the median, a before/after split by whether each run contains the change, and a control before a queue change is attributed. Changes are ranked by their effect on the measured bottleneck. `ci-timing.sh` prints the total's median, p75 and max.

## 0.1.6 — 2026-12-09

A skill for making PR CI fast without checking less, built from what worked — and what did not — in two real repositories' CI history.

### Update

```text
/plugin marketplace update centaur
! claude plugin update centaur@centaur
```

Then restart Claude Code and run `/centaur:setup update`: it refreshes `~/.claude/centaur/docs/cross-platform-ci.md`, which changed.

### Added

- **`/ci-speedup`** (#45). Measures where PR CI time goes — queue time apart from run time, and the job that finishes last — then fixes in order of cost and risk and proves each change with before/after run IDs. Covers the organisation-wide concurrent-job limit and its signature, a small gating job that doubles the longest job's queue, cancelling superseded runs per workflow, moving a slow OS off PRs only when it is the critical path, `merge_group` for merge queues, sharding only the last job (Vitest and Playwright), cache keys defined once, and a failure route for every run moved off PRs. Ships `scripts/ci-timing.sh`. Never speeds CI up by checking less.

### Changed

- **`docs/cross-platform-ci.md`** (#45): GitHub-hosted Windows images already have Defender's real-time scan off, so turning it off is for self-hosted runners; `setup-node` caches automatically only for npm; the concurrency example uses one group per workflow, so two workflows that copy it no longer cancel each other.

## 0.1.5 — 2026-12-09

Five new skills — data design, screen review, branch protection, and tuning a skill against its own test cases — plus ever-better and chaff bundled in, gatecrasher as an optional companion, and a help skill and README that are easier to start from.

### Update

```text
/plugin marketplace update centaur
! claude plugin update centaur@centaur
```

Then restart Claude Code. No rule changed, so `/centaur:setup update` is not needed for this release. To use `/skill-gepa`, install its one dependency once inside the plugin (the skill says how); repeat that after every update.

### Added

- **`/data-design`** (#34). Models an app's stored data before it is built — things and events, IDs, states, copied or computed values, value rules — into `docs/data-model.md` with an ER diagram and a `CLAUDE.md` data block, and holds later changes to it with seven data checks on a copy of the data. The reference is `docs/data-design.md`.
- **`/ui-review`** (#26). Opens the running screens on a local or test instance and reads their code against eight UI design viewpoints from `docs/ui-design.md`; every finding carries a screenshot or `file:line`, and rules are proposed for what repeats.
- **`/repo-protect`** (#40). Protects the default branch through `gh api` — no force-push, deletion or direct push, PRs required, optionally reviews and CI checks. Builds the payload from the current protection so it only tightens, and asks who reviews before requiring a review a solo maintainer could never give.
- **`/skill-fixtures` and `/skill-gepa`** (#38). Write test cases for a skill, then improve it with GEPA: a stronger model rewrites it from the cases it failed, and a rewrite is adopted only if it beats the original on cases it never saw. The skill is never overwritten; the run is held to a spend cap and the model under test is confined to its folder. Needs Node 22.18+.
- **ever-better** (#28) — eight skills and their CLI, copied at a pinned upstream commit: diagnose what quality tooling a repository lacks, install it, freeze today's violations as a ceiling, and drain it rule by rule. Needs Node 22.18+.
- **`/chaff`** (#30) — the prose linter, pinned to `chaffjs@1.0.0`. `/godmode` runs it on the Markdown a change edits and answers only the findings the change added. Needs Node 24+.
- **gatecrasher as an optional companion** (#24). With the gatecrasher plugin and a policy in the repository, `/godmode` holds every auth or permission change against it and stops only when access widens.

### Changed

- **help, skill pages and README** (#42). help shows copyable examples, reaches every skill from its first question, and answers how to install, update and remove Centaur. Every hand-written skill page opens the same way, with its name and an argument hint. Install, update and remove are at the top of both READMEs.
- Centaur's own code is linted and CI is gated by `ever-better check` (#32).

### Fixed

- **`/data-design` review** (#36) reaches hard deletes (including a filter whose result is saved back), a save gate that checks nothing, and fields outside the model; its search cues are starting points, not the whole search.

## 0.1.4 — 2026-11-30

A skill for what a change breaks outside its diff, a questioning phase for `/issue-draft`, and the debugging doc's missing middle: from a reproduced bug to its cause.

### Update

```text
/plugin marketplace update centaur
/centaur:setup update
```

The second command refreshes `~/.claude/rules/centaur-core.md` (it now names `/blast-radius`) and `~/.claude/centaur/docs/debugging-methodology.md`.

### Added

- **`/blast-radius`** (#20). Names the one fact a change is safe because of, follows it past where a symbol search stops (stored data, config and flags, where a throw is caught, timing, the dependency's own source, other call sites deciding the same rule), and proves it with a run. Each fact is graded asserted, located, walked, run or reproduced. Reports risks with `file:line`, what was cleared, and the cheapest check before merging; it does not fix.
- **Questioning in rounds for `/issue-draft`** (#19). When the decisions depend on each other, it asks in rounds: only what can be asked now, a recommended answer for each, facts looked up rather than asked. It ends when every decision is made or explicitly left open, and open ones go to *Decisions needed*. Runs when asked ("grill me", "詰めて"), is offered when exploring finds dependent decisions, and is not offered under `/godmode`.

### Changed

- **`docs/debugging-methodology.md` gains *From a reproduced bug to its cause*** (#21): a command that goes red before any hypothesis, a minimised repro, several ranked hypotheses that each state a prediction, one probe per prediction with tagged temporary logs, and a baseline failure rate with its spread for a flaky bug. `rules/core.md` points at it and at `/blast-radius`.

## 0.1.3 — 2026-11-29

A front door for people new to Centaur, and skills that find their docs without setup.

### Update

```text
/plugin marketplace update centaur
/centaur:setup update
```

The second command refreshes the copy of `docs/pr-bot-review.md` under `~/.claude/centaur/docs/`. The rules themselves did not change.

### Added

- **`/centaur:help`** (#14). Checks that `gh`, the repository, push access and the rules are ready and says what to type for anything missing; shows on one screen what Centaur does; asks what you want to do; and hands off to the skill that does it, naming it. New users are sent to `/mortal`. A plain-word glossary covers issue, branch, commit, PR, CI, review and merge.
- **`scripts/check-help.mjs`** in CI (#14): fails when a skill has no row in the help map, has two, or a row names a skill that does not exist.

### Fixed

- **Skills read `pr-bot-review.md` from the plugin** (#12). `/pr-merge-tidy`, `/pr-babysit` and `/dep-upgrade-safe` pointed at `~/.claude/centaur/docs/`, which exists only after `/centaur:setup`; they now use `${CLAUDE_PLUGIN_ROOT}/docs/`. `/pr-quality-sweep` now follows the doc too, and the doc names every skill that does.

## 0.1.2 — 2026-11-29

Two skills removed; the bot-review loop now lives in one doc.

### Update

```text
/plugin marketplace update centaur
/centaur:setup update
```

Run the second command even if you changed nothing: the installed `centaur-core.md` and `centaur-issues-prs.md` still name the removed skills until it refreshes them.

### Removed

- **`/gh-review-loop`** and **`/codex-local-review`** (#10).
  - PR review is `/codex-cross-review`.
  - Bot comments are triaged by the loop in `docs/pr-bot-review.md`, which `/godmode`, `/pr-babysit`, `/pr-merge-tidy` and `/dep-upgrade-safe` now point at.

### Changed

- **`docs/pr-bot-review.md` states the loop** the removed skill ran (#10): wait for the reviews of the head you pushed, read top-level comments, inline threads and review bodies before fixing anything, leave late comments to the next pass, and count a bot that did not review as missing, not clean.
- **"Docs-only" excludes Markdown an agent follows** (#10): `CLAUDE.md`, `AGENTS.md`, rule files, `SKILL.md`, and any doc a rule or skill sends the agent to. A PR changing those waits for CI and review like code.

## 0.1.1 — 2026-11-28

Documentation for what Centaur needs, and how it calls Codex safely. No behaviour change in the rules.

### Update

```text
/plugin marketplace update centaur
/centaur:setup update
```

The second command installs the new `docs/codex-cli.md` into `~/.claude/centaur/docs/`.

### Changed

- **Requirements stated up front** in the README, the docs site and `/godmode` (#6).
  - Required: Claude Code and the GitHub CLI `gh`, logged in. `/godmode` now says so and stops when `gh` cannot run the issue and PR flow.
  - Recommended: the Codex CLI, plus GNU `timeout` (`brew install coreutils` on macOS, where it may be `gtimeout`). Without Codex, the review falls back to a fresh Claude subagent.
- **New doc, `docs/codex-cli.md`**: the Codex CLI traps in one place (#6, #7).
  - The call shape that does not hang: `< /dev/null`, a timeout, background runs for long reviews, stdout and stderr to separate files, network enabled in the sandbox.
  - What returns nothing or the wrong thing: outside a git repository, a refused model, deletes blocked by policy, one review per working tree, a missing posted verdict.
- **Every `codex exec` example** in `codex-cross-review` and `codex-local-review` now uses that call shape, and `/godmode` points every call at the doc (#7).

## 0.1.0 — 2026-11-28

The first release: the evidence-first workflow, packaged as a Claude Code plugin.

### Install

```text
/plugin marketplace add receptron/centaur
/plugin install centaur@centaur
/centaur:setup
```

Documentation: https://receptron.github.io/centaur/ (日本語: https://receptron.github.io/centaur/ja/)

### What's in it

- **`/godmode` and `/mortal`** take an issue or PR toward a merge.
  - `/godmode issue <n>` asks once, up front, then plans, implements, proves, opens the PR, runs the review loop and CI. It merges only when every gate holds on one commit: a clean review round, green checks, every bot comment answered, no `[human]` item. The merge is pinned with `--match-head-commit`.
  - `/godmode pr <n>` drives an open PR. `/godmode "<request>"` drafts an issue first.
  - `/mortal` runs the same flow with a yes before every step.
- **Selectable rules.** Eleven modules: core, git, issues-prs, testing, code-style, typescript, vue, docs-maintenance, learning, package-manager, japanese-prose.
  - `/centaur:setup` copies the chosen ones to `~/.claude/rules/`.
  - It records what it wrote (path and sha256), renders and verifies in a staging directory, backs up before replacing, and rolls back on failure.
  - `remove` deletes exactly the recorded files.
- **Skills.**
  - Proving a change: refactor-safely, mutation-check, decompose-function, harden-pure-logic.
  - Reviewing: codex-cross-review, codex-local-review, gh-review-loop. Codex is optional; without it, `/godmode` reviews with a fresh Claude subagent.
  - CI and PR chores: ci-parity, ci-fix, issue-draft, pr-merge-tidy, pr-babysit, pr-quality-sweep, dep-upgrade-safe, js-worktree-setup.
- **Depth docs**: the methodology and case studies the rules point at, installed to `~/.claude/centaur/docs/`.
- **Docs site** in English and Japanese (Astro + Starlight, GitHub Pages).

### Known limits

- Rules copied by `/centaur:setup` do not update with the plugin. Run `/centaur:setup update` after updating.
- Bare `/godmode` works only while no other skill claims the name. Otherwise use `/centaur:godmode`.
- The issue and PR skills assume GitHub and the `gh` CLI.
