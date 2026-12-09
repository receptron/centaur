# CLAUDE.md — working on Centaur itself

Centaur ships as a Claude Code plugin straight from this repository (`/plugin marketplace add
receptron/centaur`). Nothing is published to npm: the root `package.json` and `tools/skill-gepa/package.json`
are private and exist for lint, tests and the bundled engines.

## Versions and releases

Claude Code keeps an installed plugin by its version, so **a change reaches users only when
`.claude-plugin/plugin.json`'s `version` goes up.** Merging to `main` alone is not a release: an
update command run against an unchanged version reports nothing to do.

- Release when something users run has changed — a skill, a rule, a doc a skill reads, a bundled
  tool. Several merged PRs can go out in one release; do not leave them sitting unreleased.
- Versions are `0.1.x` so far, one patch bump per release.
- A release is its own PR, `chore/release-<version>`, changing two files:
  - `.claude-plugin/plugin.json` — the new `version`;
  - `CHANGELOG.md` — a section `## <version> — <date>` with a one-line summary, an **Update** block
    giving the exact commands (and whether `/centaur:setup update` is needed: only when a rule or a
    doc setup copies changed), then **Added** / **Changed** / **Fixed**, each item naming its PR.
- After it merges: an annotated tag `v<version>` on the merge commit, pushed, and a GitHub release
  `Centaur <version>` from it whose notes are that changelog section.
