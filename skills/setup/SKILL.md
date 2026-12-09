---
name: setup
description: Install, change or remove Centaur's rules. Lets the user pick which rule modules to load (core, git, issues-prs, testing, code-style, typescript, vue, docs-maintenance, learning, package-manager, japanese-prose), copies the chosen ones into ~/.claude/rules/ as centaur-<module>.md and the depth docs into ~/.claude/centaur/docs/, and backs up anything it replaces. Use when the user runs /centaur:setup, asks to install or update Centaur's rules, or to remove them.
disable-model-invocation: true
argument-hint: "[install | update | remove | status]"
---

# /centaur:setup — install, update, check or remove Centaur's rules

A Claude Code plugin cannot load rules by itself, so this skill puts the rules the user chooses where
Claude Code reads them every session: `~/.claude/rules/`. Nothing is written until the user has said
which modules they want and has approved the list of files.

The plugin's own files are under `${CLAUDE_PLUGIN_ROOT}`:

- `${CLAUDE_PLUGIN_ROOT}/rules/<module>.md` — one rule module per file;
- `${CLAUDE_PLUGIN_ROOT}/docs/*.md` — the depth the rules point at.

## What setup owns

Setup only ever touches what it wrote itself, and it knows what it wrote from a manifest,
`~/.claude/centaur/installed.json`:

```json
{ "version": "<plugin version>", "modules": ["core", "..."], "packageManager": "pnpm",
  "installedAt": "<date -u>", "files": { "<absolute path>": "<sha256 of what setup wrote>" } }
```

- **Owned** means: the path is in `files` AND its current sha256 still equals the recorded one.
- A path in `files` whose hash differs was **edited by the user**: never overwrite or delete it
  silently — show the diff and ask (keep theirs, take Centaur's, or leave it unmanaged). "Take
  Centaur's" backs the user's version up first, exactly like an owned file (step 3), so their bytes
  are always recoverable.
- A `centaur-*.md` in `~/.claude/rules/`, or a file under `~/.claude/centaur/docs/`, that is NOT in
  `files` is the user's, whatever its name: never overwrite or delete it. If installing would need
  that path, stop and ask.

Two more checks, before every command (status, install, update, remove) acts on the manifest:

- **Every path in `files` must be one setup could have written**: exactly
  `~/.claude/rules/centaur-<module>.md` for a module in `${CLAUDE_PLUGIN_ROOT}/rules/`, or
  `~/.claude/centaur/docs/<file>.md` for a file in `${CLAUDE_PLUGIN_ROOT}/docs/`. A manifest holding
  any other path, or that does not parse, is not trusted at all: say so, show it, and stop.
- **Every destination must be a regular file or absent** (`[ -L path ]` is false and, when it
  exists, `[ -f path ]` is true). A symlink or anything else at a destination: stop and ask — `cp`
  would write through the link into whatever it points at.

Write each destination by copying to a temporary file in the SAME directory and then `mv -f` onto
the destination: a rename replaces the directory entry, never the target of a link.

**Show where files really land.** `~/.claude/rules`, `~/.claude/centaur` or `docs` may legitimately
be symlinks — many people keep `~/.claude` in a dotfiles repository — so they are not refused. But
before install, update or remove acts, resolve each destination's real parent (`realpath`) and, when
any ancestor is a symlink, put the resolved directory in the plan ("rules will be written to
/path/to/dotfiles/rules/ via the ~/.claude/rules symlink"). The yes covers those real locations;
if the user did not expect them, stop.

**Trust boundary, stated plainly:** `installed.json` lives in the user's own `~/.claude`, so it is
trusted as written by their account — setup cannot tell a manifest it wrote from one the user wrote
by hand. That is why nothing is deleted on the manifest's word alone: `remove` always shows the
exact list and waits for the yes, and every file it deletes is backed up first.

Hash with `shasum -a 256` (macOS) or `sha256sum` (Linux).

## 0. Read the argument

- `status`: for each owned file, say whether it is unchanged since install (hash), and whether it
  matches what this plugin version would write now — render the source first (the package-manager
  substitution below, with the recorded manager), then compare. Report edited and stale files
  separately, and stop.
- `remove`: go to **Remove**.
- `update`: keep the recorded modules and manager, and continue at step 2. Without a readable
  `installed.json` there is nothing recorded to keep: say Centaur is not installed, offer `install`,
  and stop.
- `install`, or no argument: continue at step 1. When `installed.json` exists, show the `status`
  report first, then ask with the recorded selection preselected — this is how a user changes which
  modules are loaded.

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

## 2. Show the plan, then write — staged, so a failure changes nothing

List every file that will be written, replaced or removed (and why), plus any conflict from **What
setup owns**, then get the yes (plan mode's approval, or ask explicitly). Then:

1. **Render into a staging directory**, `~/.claude/centaur/staging/<UTC timestamp>/`, mirroring the
   destination layout:
   - each chosen module `${CLAUDE_PLUGIN_ROOT}/rules/<module>.md` → `rules/centaur-<module>.md`;
     for `package-manager`, replace the placeholders:

     | manager | `{{PM}}` | `{{PM_ADD}}` | `{{PM_REMOVE}}` | `{{PM_PUBLISH}}` |
     |---|---|---|---|---|
     | npm | npm | `npm install` | `npm uninstall` | `npm publish` |
     | yarn | yarn | `yarn add` | `yarn remove` | `yarn npm publish` (Berry) / `yarn publish` (Classic) |
     | pnpm | pnpm | `pnpm add` | `pnpm remove` | `pnpm publish` |
     | bun | bun | `bun add` | `bun remove` | `bun publish` |

   - every `${CLAUDE_PLUGIN_ROOT}/docs/*.md` → `docs/<file>`.
2. **Verify the staging copy before touching anything real**: every chosen module is there, every doc
   is there, and `grep -r '{{' <staging>` finds nothing. Compute each file's sha256. On any failure,
   delete the staging directory and stop — nothing outside it has changed.
3. **Snapshot the pre-run state** in `~/.claude/centaur/backups/<UTC timestamp>/`: a copy of every
   owned or user-edited file you will replace or remove (relative paths kept), the current `installed.json` if any,
   and `created.txt` — the list of every destination that does NOT exist yet and will be created
   (on a first install, that is every destination).
4. **Swap in**: copy each staged file to its destination (`~/.claude/rules/…`,
   `~/.claude/centaur/docs/…`), and delete owned files that are no longer chosen. If any step fails,
   roll back from the snapshot: delete every path listed in `created.txt` that now exists, restore
   every backed-up file, restore the old `installed.json` (or delete the new one when there was
   none), and report the failure — the pre-run state is what remains, on a first install as much
   as on an update.
5. **Write `installed.json` last**, with the new `files` map (absolute destination path → sha256 of
   the staged copy). Delete the staging directory.

Verify by hashing every destination file against the new `files` map. Then tell the user:

- the rules load from the NEXT session (start a new one, or run `/clear`);
- `/centaur:setup` again changes the selection, `/centaur:setup update` refreshes the files after a
  plugin update, `/centaur:setup status` checks them, `/centaur:setup remove` takes them away;
- where the backup is.

## Remove

1. Read `installed.json`. Without it there is nothing setup can prove it owns: say so, list any
   `~/.claude/rules/centaur-*.md` the user may want to delete by hand, and stop.
2. Sort every path in `files` into **owned** (hash unchanged) and **edited** (hash differs or the file
   is gone). Show both lists; for edited files, ask whether to delete them too. Get the yes.
3. Back up everything that will be deleted to `~/.claude/centaur/backups/<UTC timestamp>/`, with the
   manifest.
4. Delete exactly those paths — never a glob, never a directory tree. If any deletion fails, restore
   every already-deleted file from the step-3 backup, keep `installed.json` as it was, and report the
   failure — the installation stays whole. Only after every deletion succeeded, delete
   `installed.json`, then remove `~/.claude/centaur/docs/` and `~/.claude/centaur/` only if they are
   now EMPTY apart from `backups/`.

Never touch a file that is not in `files`, and never the user's own `CLAUDE.md`.
