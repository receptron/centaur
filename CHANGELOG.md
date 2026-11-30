# Changelog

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
