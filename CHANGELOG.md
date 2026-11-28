# Changelog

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
