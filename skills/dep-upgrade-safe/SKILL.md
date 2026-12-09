---
name: dep-upgrade-safe
description: Upgrade one or a few npm packages safely with breaking-change research and code migration. Use when the user pastes outdated-package rows (`npm outdated`, `yarn upgrade-interactive`, `pnpm outdated`: "name 2.1.4 ❯ 3.1.4"), names a package to bump ("I want to upgrade X — any breaking changes?", "is it safe to update X?", "check the changelog for X"), especially major-version bumps. For a bulk minor/patch refresh plus audit, run the package manager's own update and audit commands instead.
argument-hint: "<package name, or rows pasted from npm/yarn/pnpm outdated>"
---

# /dep-upgrade-safe — upgrade a package with its breaking changes checked

Research-first upgrade of specific packages, with migration and runtime verification.

## Package manager

Use the project's own manager, detected from the lockfile at the repo root — never switch
managers, and never create a second lockfile:

| lockfile | manager | upgrade | remove | outdated |
|---|---|---|---|---|
| `package-lock.json` | npm | `npm install <pkg>@<version>` | `npm uninstall <pkg>` | `npm outdated` |
| `yarn.lock` | yarn | `yarn add <pkg>@<version>` | `yarn remove <pkg>` | `yarn outdated` |
| `pnpm-lock.yaml` | pnpm | `pnpm add <pkg>@<version>` | `pnpm remove <pkg>` | `pnpm outdated` |
| `bun.lockb` / `bun.lock` | bun | `bun add <pkg>@<version>` | `bun remove <pkg>` | `bun outdated` |

Add `-D` (`--save-dev` for npm) when the package is a devDependency. Scripts below are written
as `<pm> run <script>`; yarn, pnpm and bun also accept `<pm> <script>`.

## Steps

1. **Parse the request**: package name(s) + current → target version
   (accept pasted outdated / upgrade-interactive rows from any manager). Classify each as
   major / minor / patch.
2. **Check usage first.** Grep the codebase for actual imports/usages.
   If a package is unused, propose REMOVAL instead of upgrade
   (the manager's remove command) and stop there for that package.
3. **Research breaking changes** (major bumps, or minors with a reputation):
   - Fetch the changelog / GitHub releases / migration guide for the
     TARGET version — verify API signatures against the target, never
     assume old APIs still work (global rule)
   - List each breaking change with whether this codebase is affected
4. **Known migration recipes** (verify against current docs before applying):
   `@vueuse/head` → `unhead`, pinia 2→3, vue-router 4→5, ESLint 9 flat
   config, vue-cli → vite, TS deprecations (`moduleResolution: node10`, `baseUrl`).
5. **Apply** with the manager's upgrade command from the table (never edit
   package.json by hand),
   migrate affected code, no `as` casts / no `eslint-disable` to silence errors —
   fix types properly.
6. **Verify**:
   - the repo's `format`, `lint`, `build` scripts (+ `typecheck` if defined),
     e.g. `npm run lint && npm run build && npm run typecheck`
   - Run tests
   - **Launch the dev server / drive the app** — vite optimizer and runtime
     errors do not show at build time. Load it in a real browser and check it
     renders with no console errors.
7. **PR**: unique feature branch, and include the investigation results in
   the PR body: breaking changes found,
   affected/not-affected judgment, migration applied.
8. Hand off to CI watching (/ci-fix) and bot-review triage (`${CLAUDE_PLUGIN_ROOT}/docs/pr-bot-review.md`).
