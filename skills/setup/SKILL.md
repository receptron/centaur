---
name: setup
description: Install, change or remove Centaur's rules. Lets the user pick which rule modules to load (core, git, issues-prs, testing, code-style, typescript, vue, docs-maintenance, learning, package-manager, japanese-prose), copies the chosen ones into ~/.claude/rules/ as centaur-<module>.md and the depth docs into ~/.claude/centaur/docs/, and backs up anything it replaces. Use when the user runs /centaur:setup, asks to install or update Centaur's rules, or to remove them.
disable-model-invocation: true
argument-hint: "[install | update | remove | status]"
---

# Set up Centaur's rules

A Claude Code plugin cannot load rules by itself, so this skill puts the rules the user chooses where
Claude Code reads them every session: `~/.claude/rules/`. Nothing is written until the user has said
which modules they want and has approved the list of files.

The plugin's own files are under `${CLAUDE_PLUGIN_ROOT}`:

- `${CLAUDE_PLUGIN_ROOT}/rules/<module>.md` — one rule module per file;
- `${CLAUDE_PLUGIN_ROOT}/docs/*.md` — the depth the rules point at.

## 0. Read the argument

- `status` (or no argument and something is already installed): list which `~/.claude/rules/centaur-*.md`
  exist, whether each matches the plugin's current copy (`diff -q`), and stop.
- `remove`: go to **Remove**.
- `install`, `update`, or no argument: continue.

## 1. Ask which modules

Read the first heading of each module so the list reflects what ships. Then ask in ONE question
(AskUserQuestion with `multiSelect: true` when available), with this default selection:

| module | default | what it is |
|---|---|---|
| `core` | on, recommended | evidence before "done": prove "behaves the same" by running both, verify against an external ground truth, reproduce before fixing, review findings carry evidence |
| `git` | on | no force push, no rebase, merge commits, feature branches from an up-to-date base, never `git add .` |
| `issues-prs` | on | issue → plan → PR, the PR contract (Summary, Items to Confirm, User Prompt), triage every bot reviewer |
| `testing` | on | mock external APIs, testability, generated-input suites, PR CI under 10 minutes |
| `code-style` | on | short functions, names that say whole or part, comments only for WHY, no figures in prose |
| `learning` | on | propose rules / skills / checks when a correction repeats |
| `docs-maintenance` | on | keep README and docs in step with the code |
| `typescript` | if they write TypeScript | no `any`, no `as`, type guards, Zod-derived types |
| `vue` | if they write Vue | Composition API, `:key` as identity, utility classes |
| `package-manager` | ask which: npm, yarn, pnpm, bun | which manager to use; never run `npm publish` from the agent |
| `japanese-prose` | off | for users who read replies in Japanese: no English words dropped mid-sentence |

Before asking, check what the user already has (`ls ~/.claude/rules/`, and `~/.claude/CLAUDE.md`) and
point out any module whose subject their own rules already cover, so they do not load two opinions on
one subject. Their own files are never touched.

## 2. Show the plan, then write

List every file that will be written, and every existing `centaur-*.md` that will be replaced or
removed, then get the yes (plan mode's approval, or ask explicitly). Then:

1. Back up every file you will replace or remove to
   `~/.claude/centaur/backups/<UTC timestamp>/` — keep the relative path.
2. For each chosen module, copy `${CLAUDE_PLUGIN_ROOT}/rules/<module>.md` to
   `~/.claude/rules/centaur-<module>.md`. For `package-manager`, replace the placeholders as you copy:

   | manager | `{{PM}}` | `{{PM_ADD}}` | `{{PM_REMOVE}}` |
   |---|---|---|---|
   | npm | npm | `npm install` | `npm uninstall` |
   | yarn | yarn | `yarn add` | `yarn remove` |
   | pnpm | pnpm | `pnpm add` | `pnpm remove` |
   | bun | bun | `bun add` | `bun remove` |

3. Remove any `~/.claude/rules/centaur-*.md` for a module the user turned OFF (it is backed up first).
4. Copy `${CLAUDE_PLUGIN_ROOT}/docs/*.md` to `~/.claude/centaur/docs/`, replacing what is there.
5. Write `~/.claude/centaur/installed.json`: `{ "version": "<plugin version from ${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json>", "modules": [...], "packageManager": "<or null>", "installedAt": "<date -u>" }`.

Verify by listing the written files and diffing each against its source (the package-manager one
after substitution, so check that no `{{` is left in it). Then tell the user:

- the rules load from the NEXT session (start a new one, or run `/clear`);
- `/centaur:setup` again changes the selection, `/centaur:setup update` refreshes the files after a
  plugin update, `/centaur:setup remove` takes them away;
- where the backups are.

## Remove

Show the files that will go — every `~/.claude/rules/centaur-*.md`, `~/.claude/centaur/docs/`, and
`installed.json` — get the yes, back them up to `~/.claude/centaur/backups/<UTC timestamp>/`, then
delete exactly those paths. Never delete a file whose name does not start with `centaur-`, and never
touch the user's own `CLAUDE.md`.
