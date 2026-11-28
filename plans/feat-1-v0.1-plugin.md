# feat: Centaur v0.1 — the plugin (#1)

## Goal

Package the evidence-first workflow as a Claude Code plugin anyone can install, choosing which rules
they load.

## Decisions

- **The repo is both the plugin and its marketplace.** `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` sit side by side. The plugin entry's `source` is `"."`, the form
  the docs give for the root. Install with:
  - `/plugin marketplace add receptron/centaur`
  - `/plugin install centaur@centaur`
- **Rules are copied, not loaded by the plugin.** Claude Code does not load a plugin's `CLAUDE.md`.
  So:
  - the rules are modules under `rules/`;
  - `/centaur:setup` copies the chosen ones to `~/.claude/rules/centaur-<module>.md`, which load
    every session;
  - setup records what it wrote in `~/.claude/centaur/installed.json` (path → sha256). It touches
    only those paths, and only while their hash is unchanged. A file the user edited, or one that
    merely shares the `centaur-` prefix, is never overwritten or deleted without asking (Codex
    round 1).
  - It renders and verifies everything in a staging directory first, backs up what it replaces, and
    restores the backup if the swap fails.
- **Depth docs go to `~/.claude/centaur/docs/`, not `rules/`.** Everything in `rules/` loads every
  session. The docs are read on demand, and `${CLAUDE_PLUGIN_ROOT}` is substituted only in skill
  bodies, not in rule files. So the rules point at a fixed path setup fills.
- **The package manager is a choice.** `rules/package-manager.md` holds `{{PM}}`, `{{PM_ADD}}`,
  `{{PM_REMOVE}}` and `{{PM_PUBLISH}}`, and setup substitutes them. Skills detect the manager from the lockfile.
- **`/godmode` and `/mortal` are the entry points.** `/godmode` is `auto-drive` generalised, plus
  routing for `issue` / `pr` / free text. `/mortal` is the same flow with a yes before every step.
- **Codex is optional.** Without the `codex` CLI, the review loop uses a fresh Claude subagent as
  the reviewer — never the agent that wrote the code.
- **Merging is gated, and allowed only under `/godmode`.** `/godmode` merges when every gate holds:
  - a clean review round on the current head;
  - CI green;
  - every bot comment answered;
  - no `[human]` item open.

  Every other skill asks before merging.

## Not in v0.1

- Skills tied to one app or person: the MulmoTerminal/MulmoClaude skills, release announcements,
  branch-protection presets.
- The docs site, which is milestone 2.

## Verify

- `claude plugin validate .` and `claude plugin validate .claude-plugin/marketplace.json`, both in CI.
- `node scripts/check-rules.mjs`, in CI: no personal references in `rules/` or `skills/`, and the
  package-manager placeholders are present.
- A real install in a scratch Claude Code config: add the marketplace, install, run
  `/centaur:setup`, and check that the files land and load.
