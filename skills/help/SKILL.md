---
name: help
description: Centaur's front door. Says in a few lines what Centaur can do, checks that the ground is ready (gh logged in, a GitHub repository, Centaur's rules installed, Codex optional), asks what the user wants to do, and hands off to the skill that does it — naming the skill so they learn it. Use when the user runs /centaur:help, asks "what can Centaur do", "where do I start", "which skill should I use", says they are new to this, or describes a goal without naming a skill. Explains issue, branch, PR, CI and merge in plain words when the user is unsure.
argument-hint: "[what you want to do]"
---

# /centaur:help — what Centaur does, and which skill does it

The person running this may be new to working with an agent, or to software development itself.
The aim is that they still work the way an experienced developer does — an issue first, a plan,
proof that the change works, a review, a merge — without having to know any skill's name first.

Reply in the user's language. Keep every screen short: they asked for help, not a manual.

## 1. Check the ground

Run these quietly, then report only the gaps, each with the one command that fixes it, plus any
uncommitted work:

| check | how | when it fails |
|---|---|---|
| `gh` is installed | `command -v gh` | blocks the issue and PR flow: install it from https://cli.github.com (on a Mac, `brew install gh`), then check again |
| `gh` is logged in | `gh auth status` | blocks it too: `gh auth login` |
| inside a GitHub repository | `git rev-parse --show-toplevel`, then `gh repo view --json nameWithOwner` | blocks it too: `cd` into the project, or create one on GitHub first |
| allowed to push there | `gh repo view --json viewerPermission` is `ADMIN`, `MAINTAIN` or `WRITE` | blocks opening a PR from a branch here: fork it (`gh repo fork`) or ask the owner for write access |
| Centaur's rules are installed | `~/.claude/centaur/installed.json` exists — a presence check only | missing: the skills work, but the rules that keep the agent honest are not loaded: type `/centaur:setup`. Present: say that `/centaur:setup status` checks each installed file |
| Codex CLI (optional) | `command -v codex` | `/godmode` and `/mortal` review with a fresh Claude instead of a second model; `/codex-cross-review` needs it. Fine to start without |
| gatecrasher (optional) | `.gatecrasher/` exists in the repository, `/gatecrasher:review` is among the skills this session can invoke, and Node is 24 or newer (the predicate in `${CLAUDE_PLUGIN_ROOT}/docs/gatecrasher.md` → *What is available*) | only matters for apps with logins and roles. Without all three, `/godmode` stops on every auth or permission change; with them, only when access widens. On an older Node, say that upgrading it is what is missing. `/plugin install gatecrasher@gatecrasher` after `/plugin marketplace add receptron/gatecrasher`, then `/gatecrasher:init` once per repository. Fine to start without |
| Node 22.18 or newer (for ever-better and skill-gepa) | `node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a*1000+b>=22018?0:1)'` | only the `/ever-better*` skills and `/skill-gepa` need it: their CLIs run from TypeScript source. Say that upgrading Node is what is missing. Fine to start without |
| Node 24 or newer (for chaff) | `node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 24 ? 0 : 1)'` | only `/chaff` and `/godmode`'s check of edited documents need it; without it that check is reported as not run. Fine to start without |
| uncommitted work | `git status --porcelain`, current branch | not a failure: say it is there and that nothing will touch it without asking |

Never install, log in or run `/centaur:setup` for them — say what to type. Put blocking gaps
first. When nothing is missing, say so in one line.

If the user passed what they want as an argument, skip to step 3 with it.

## 2. Show what Centaur does — one screen

Say, in a few lines:

- Centaur makes the agent prove its work before it says "done": run old and new side by side, break
  each decision once to see a test notice, have someone else review, merge only on green CI.
- The usual path is **issue → plan → change → proof → PR → review → merge**. `/mortal` walks it
  with the user, stopping before every step; `/godmode` walks it without asking at each step, and
  still stops for anything only the user can decide.
- Then the goal column of the **Skill map** below, one line per group — not every row.
- Then three lines they can copy, so the names stick:

  ```text
  /mortal "the login button does nothing"     start from a request, confirming each step
  /godmode issue 12                           take issue 12 all the way to a merge
  /data-design review 34                      check PR 34 against the app's data model
  ```

## 3. Ask what they want to do

ONE question (AskUserQuestion), options by goal:

- **Build or fix something** (Recommended when they are new) — go to step 4 with `/mortal`.
- **Plan or design before building** — ask which: turn an idea into an issue (`/issue-draft`),
  decide what the app stores (`/data-design`), check a screen is usable (`/ui-review`).
- **A PR or CI needs attention** — ask which (red CI, review comments, many open PRs, after a merge).
- **Improve or protect what exists** — ask which: refactor, split a function, add tests, upgrade a
  package, raise the repository's quality tooling (`/ever-better`), make `main` accept changes only
  through PRs (`/repo-protect`), check prose (`/chaff`), improve a skill (`/skill-fixtures`, then `/skill-gepa`).

A free-text answer is matched against the Skill map. A question about who can read or change what
in their app ("can one customer see another's orders?", "check our permissions") belongs to the
gatecrasher plugin, not to a Centaur skill: `/gatecrasher:init` writes the access policy down,
`/gatecrasher:audit` checks every entry point against it, `/gatecrasher:investigate` answers one
such question. If the plugin is not installed, say how to add it (step 1) and stop there. If nothing fits, say so plainly — do not
stretch a skill to cover it — and offer `/mortal "<their request>"`, which turns any request into an
issue first. Ask at most one follow-up question.

## 4. Hand off

- Invoke the chosen skill with the Skill tool, passing what the user said as its argument. Say in
  one line which skill it is and why, so next time they can type it themselves.
- **`/centaur:setup` cannot be started by the agent** (it changes files in `~/.claude`): tell them
  to type it.
- **New users go to `/mortal`, not `/godmode`.** `/mortal` shows each step and waits for a yes,
  which is how they learn what a good change looks like. Start `/godmode` only when the user
  named it or confirmed it.
- A request without an issue: `/mortal "<request>"` drafts the issue first. An existing issue:
  `/mortal issue <n>`. An open PR: `/mortal pr <n>`.

## Installing, updating, removing

When the user asks how to install Centaur, update it, or take it away, give the commands — they
type them, the agent does not:

| to | type |
|---|---|
| install | `/plugin marketplace add receptron/centaur`, `/plugin install centaur@centaur`, then `/centaur:setup` |
| update | `/plugin marketplace update centaur`, then `! claude plugin update centaur@centaur` and a restart of Claude Code, then `/centaur:setup update` (refreshes the installed rules). A `/skill-gepa` user repeats its one-time install |
| remove | `/centaur:setup remove` first (takes the rules out of `~/.claude`), then `! claude plugin uninstall centaur@centaur` |

A leading `!` runs the rest as a terminal command from inside Claude Code.

## Explaining terms

When the user asks what a word means, or their answer shows they are unsure, explain it in one or
two plain sentences and carry on:

- **issue** — a note on GitHub saying what should change and why. Work starts from one so the
  reason is written down.
- **branch** — a separate copy of the code to change, so the main version stays working.
- **commit** — a saved step of the change, with a message saying what it did.
- **PR (pull request)** — the request to put a branch's changes into the main version, where they
  are reviewed and tested first.
- **CI** — tests GitHub runs on every PR. Green means they passed.
- **review** — someone other than the author reads the change and points out problems.
- **merge** — putting the PR's changes into the main version.

## Skill map

`scripts/check-help.mjs` reads the table right below this paragraph and fails CI when a skill under
`skills/` has no row, or a row's skill column does not name exactly one existing skill. A new skill
gets a row in the same PR.

| goal | skill |
|---|---|
| Start here: find out what to use | `/centaur:help` |
| Start here: install, update, check or remove the rules (type it yourself) | `/centaur:setup` |
| Start here: build or fix something, approving each step | `/mortal` |
| Start here: the same, asking only what you must decide — for when you trust the flow | `/godmode` |
| Plan: turn a rough idea into an issue, questioned in rounds when you want | `/issue-draft` |
| Design: decide what an app stores and in what shape, and check changes against it | `/data-design` |
| Prove: refactor without changing what the code does | `/refactor-safely` |
| Prove: check the tests notice when a decision is broken | `/mutation-check` |
| Prove: find what a change can break outside its diff | `/blast-radius` |
| Prove: check a screen is usable without explanation, before a human looks | `/ui-review` |
| Prove: split a function that is too long | `/decompose-function` |
| Prove: put untested logic under tests | `/harden-pure-logic` |
| Review: have Codex review a PR until it is clean | `/codex-cross-review` |
| CI: run what CI runs, before pushing | `/ci-parity` |
| CI: make PR checks finish in under ten minutes, measured before and after | `/ci-speedup` |
| CI: fix a red CI run | `/ci-fix` |
| PRs: answer every bot comment nobody answered | `/pr-quality-sweep` |
| PRs: take every open PR to done, one by one | `/pr-babysit` |
| PRs: tidy up after a merge | `/pr-merge-tidy` |
| PRs: make the default branch accept changes only through a PR | `/repo-protect` |
| Dependencies: upgrade a package with its breaking changes checked | `/dep-upgrade-safe` |
| Parallel work: a JS/TS worktree that builds in seconds | `/js-worktree-setup` |
| Quality: find what tooling a repository lacks and where to start | `/ever-better` |
| Quality: take a repository all the way, unattended — install, freeze, drain | `/ever-better-run` |
| Quality: check the agent instructions the process depends on, before a first run | `/ever-better-prepare` |
| Quality: install the missing lint, format, test and CI tooling | `/ever-better-bootstrap` |
| Quality: pin today's violations as a ceiling that can only fall | `/ever-better-freeze` |
| Quality: fix one frozen rule at a time, with tests for the bugs it exposes | `/ever-better-drain` |
| Quality: turn duplication into shared functions and dead code into deletions | `/ever-better-dry` |
| Quality: move a JavaScript repository to TypeScript in one pass | `/ever-better-migrate` |
| Writing: check prose — long sentences, padding, mixed styles, totals and dates that disagree | `/chaff` |
| Skills: write the test cases that score a skill | `/skill-fixtures` |
| Skills: improve a skill against its test cases, adopting a rewrite only if it wins on cases it never saw | `/skill-gepa` |
