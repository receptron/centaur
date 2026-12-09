# Centaur

**Build software fast AND correct — a human, Claude and Codex playing as one team.**

In chess, a *centaur* is a human and an engine playing together, and it beats either one alone.
Centaur is a Claude Code plugin that brings that to software: rules that make the agent prove its
work instead of arguing it, skills that encode how to do the proving, and one command that takes an
issue all the way to a merged PR whenever every gate holds — and stops for what only you can decide.

```text
/godmode issue 124            # read the issue, ask once, then implement → prove → PR → review → merge
/godmode pr 88                # drive an open PR to mergeable: every finding answered, CI green
/godmode "fix the login page" # turn a request into an issue, then drive it
/mortal issue 124             # the same flow, stopping for your yes before every step
```

## Install

You need Claude Code and a logged-in `gh`; the full list is under [What you need](#what-you-need).

```text
/plugin marketplace add receptron/centaur
/plugin install centaur@centaur
/centaur:setup
```

`/centaur:setup` asks which rule modules you want, then copies them into `~/.claude/rules/`, where
Claude Code loads them every session. Run it again to change the selection, or use
`/centaur:setup remove` to take them away. Your own `CLAUDE.md` is never touched.

| module | what it asks of the agent |
|---|---|
| `core` | evidence before "done": run both versions, verify against an external ground truth, reproduce before fixing |
| `git` | feature branches from an up-to-date base, merge commits, no force push, no `git add .` |
| `issues-prs` | issue → plan → PR, a PR body a reviewer can act on, triage every bot |
| `testing` | mock external APIs, design for testability, aim for CI under ten minutes |
| `code-style` | short functions, names that say what they hold, comments only for WHY |
| `learning` | turn a repeated correction into a check, a rule or a skill |
| `docs-maintenance` | README and docs move with the code |
| `typescript`, `vue` | language and framework rules |
| `package-manager` | npm, yarn, pnpm or bun — you pick |
| `japanese-prose` | for Japanese readers: no English words dropped mid-sentence |

**Recommended:** install the [Codex CLI](https://github.com/openai/codex) (`npm i -g @openai/codex`,
then `codex login`) for the two-model review loop. Without it, `/godmode` reviews with a fresh Claude
subagent instead. The traps of running `codex` from an agent — calls that hang or return nothing — are
collected in [`docs/codex-cli.md`](docs/codex-cli.md).

### Update or remove

```text
/plugin marketplace update centaur           # inside Claude Code: fetch the new version's listing
! claude plugin update centaur@centaur       # install it (the `!` runs a terminal command), then restart Claude Code
/centaur:setup update                        # refresh the rules setup copied; they do not change by themselves
```

To remove Centaur, run `/centaur:setup remove` first (it deletes exactly the files setup wrote,
after showing the list), then `! claude plugin uninstall centaur@centaur`. If you use `/skill-gepa`,
repeat its one-time install after an update: the update replaces the plugin's folder.

## God, but careful

Speed comes from not stopping. Correctness comes from the gates, and `/godmode` never skips them:

- **"Behaves the same" is run, never argued.** The old code is copied into a harness and run beside
  the new code over generated inputs (`/refactor-safely`).
- **Every decision is broken once.** Invert the condition, drop the call, and a test has to go red
  (`/mutation-check`).
- **Review findings carry evidence.** A second reviewer checks the PR (`/codex-cross-review`) — Codex when
  it is installed, otherwise a fresh Claude subagent. A
  finding holds the merge only with a run, a static proof of what is wrong, or a quoted rule it
  breaks.
- **CI is green on the exact PR head that merges**, and the review round that passed was on that same
  head — the merge is refused if anything is pushed in between. Merges use a merge commit. Nothing is force-pushed.
- **It stops for what only you can decide**: how something looks, anything irreversible, auth and
  secrets. With a [gatecrasher](https://github.com/receptron/gatecrasher) access policy in the
  repository, the gatecrasher plugin installed and Node 24+, an auth change that keeps the policy
  goes through; one that widens access still stops.

## What you need

| | what | why |
|---|---|---|
| **required** | [Claude Code](https://docs.claude.com/en/docs/claude-code/overview), with a Claude account (subscription or API) | Centaur is a Claude Code plugin; Claude does the work |
| **required** | the [GitHub CLI](https://cli.github.com/) `gh`, logged in, and a GitHub repository you can push to | the issue → PR → merge flow |
| **recommended** | the [Codex CLI](https://github.com/openai/codex), with a ChatGPT or OpenAI account, and GNU `timeout` (on macOS: `brew install coreutils`) | a second, *different* model reviews every change. Without it a fresh Claude subagent reviews instead — independent of the author, but sharing Claude's blind spots |
| **optional** | the [gatecrasher](https://github.com/receptron/gatecrasher) plugin and Node 24+, for an app with logins and roles | `/gatecrasher:init` writes the app's intended access policy into the repository. With the plugin, Node 24+ and that policy, `/godmode` holds every auth or permission change against that policy and stops only when access widens; without any of them, it stops on every such change |
| **optional** | Node 22.18+ | only for the `/ever-better*` skills, whose CLI runs from TypeScript source |
| **optional** | Node 22.18+ and `yarn` or `npm` | only for `/skill-gepa`: its engine runs from TypeScript source and needs one package installed once |
| **optional** | Node 24+ | only for `/chaff`, and for `/godmode`'s check of the documents a change edits |

## Skills

| skill | what it does |
|---|---|
| `/centaur:help` | not sure where to start: checks your setup, asks what you want to do, and hands off to the skill that does it |
| `/godmode`, `/mortal` | take an issue or PR to a merge — `/godmode` stops only for what you must decide, `/mortal` at every step |
| `/refactor-safely` | prove a refactor preserves behaviour by running old and new side by side |
| `/mutation-check` | prove the tests notice when a decision is broken |
| `/blast-radius` | find what a change can break outside its diff, and prove the fact it is safe because of with a run |
| `/ui-review` | open the running screens and read their code against eight UI design viewpoints; findings with screenshots, and rules proposed for what repeats |
| `/data-design` | design the stored data from the screens and questions (`docs/data-model.md`, an ER diagram, the `CLAUDE.md` data block), or review a change against it and run the seven data checks |
| `/decompose-function` | split a long function safely |
| `/harden-pure-logic` | pull a decision into a pure function and cover it in both directions |
| `/codex-cross-review` | Claude implements, Codex reviews, until one clean round on the commit that merges (needs the Codex CLI; without it `/godmode` uses a fresh Claude subagent) |
| `/ci-parity`, `/ci-fix` | run what CI runs before pushing; fix a red run |
| `/ci-speedup` | bring PR CI under ten minutes: split queue time from run time, find the job that finishes last, fix in order of cost and risk, and prove each change with before/after runs |
| `/issue-draft` | turn a rough idea into an issue worth implementing — on request, questions you in rounds until every decision is made or you leave it open |
| `/pr-merge-tidy`, `/pr-babysit`, `/pr-quality-sweep` | after-merge chores, sweeping open PRs to done, unanswered bot comments |
| `/repo-protect` | make the default branch accept changes only through a PR: no force-push or direct push, and optionally required reviews and CI checks. Only tightens, and asks who reviews before requiring a review a solo maintainer could never give |
| `/dep-upgrade-safe` | upgrade a dependency with its breaking changes researched |
| `/js-worktree-setup` | a JS/TS worktree that builds and tests in seconds |
| `/ever-better` and `/ever-better-*` | take a repository with little quality tooling to one whose quality can only go up: diagnose, install the tooling, freeze today's violations as a ceiling, drain it rule by rule (from [ever-better](https://github.com/isamu/ever-better); needs Node 22.18+) |
| `/chaff` | check prose: long sentences, padding, mixed styles, totals and dates that disagree. `/godmode` runs it on the documents a change edits (from [chaff](https://www.npmjs.com/package/chaffjs), pinned; needs Node 24+) |
| `/skill-fixtures`, `/skill-gepa` | write test cases for a skill, then improve it with GEPA: a stronger model rewrites it from the cases it failed, and a rewrite is adopted only if it beats the original on cases it never saw. Never overwrites the skill (needs Node 22.18+) |

## Where it comes from

Every rule and skill here was written after something went wrong on a real repository. The depth
docs under [`docs/`](docs/) keep the cases: the refactor that looked green and was not, the review
loop that ran for thirty rounds, the Windows path that passed everywhere else.

Documentation: https://receptron.github.io/centaur/ · [日本語](README.ja.md) · License: MIT
