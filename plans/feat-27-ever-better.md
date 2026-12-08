# feat #27 — ever-better inside centaur

## Problem

ever-better takes a repository with little quality tooling to one whose quality can only go up
(diagnose → bootstrap → freeze → drain → DRY). It ships as its own plugin plus an npm CLI, so a
centaur user has to find and install it separately.

## Decisions (from the user)

- Copy both the eight skills **and** the CLI source into centaur.
- **The upstream repository stays the source of truth.** centaur's copy is pinned to one upstream
  commit and produced only by a sync script; nothing in it is edited by hand.
- The CLI runs from its TypeScript source under Node's type stripping, with no build step:
  centaur's ever-better skills need **Node 22.18+**.
- scoria is not taken in (it stays an npm tool); chaff is out of scope.

## Approach

- `tools/ever-better/` holds `src/`, `formatters/`, `LICENSE` and `UPSTREAM.json` (repository,
  commit, version). The CLI resolves `formatters/` relative to `src/`, so the layout is kept.
- `scripts/sync-ever-better.mjs <upstream checkout>` refuses a checkout whose HEAD or
  `package.json` version differs from `UPSTREAM.json`, then copies, applying only mechanical
  rewrites:
  - skills: `npx ever-better` → `node "${CLAUDE_PLUGIN_ROOT}/tools/ever-better/src/cli.ts"`;
    a `name:` frontmatter line (centaur's convention); one notice line saying the file is
    generated and needs Node 22.18+.
  - `src/generate/gateWorkflow.ts`: the generated CI calls `npx --yes ever-better@<version>`
    instead of the unpinned latest, so a local check and the target repo's CI judge with the
    same code. The script fails if the pattern it rewrites is not found exactly as expected.
- `--check` regenerates into a temporary directory and fails on any difference, extra file or
  missing file. CI clones upstream at the pinned commit and runs it, so the copy cannot drift.
- The pinned commit must build to the published npm version: checked by building it and
  diffing `dist/` against the npm tarball (command in the PR).
- `/centaur:help` skill map, README / README.ja, site skills pages (en/ja) list the skills.

## Not in scope

- Any change to ever-better's behaviour beyond the version pin in the generated workflow.
- Publishing ever-better from centaur.
- Wiring ever-better into `/godmode` (it is a long multi-PR process of its own).
