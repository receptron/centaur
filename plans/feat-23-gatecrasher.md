# feat #23 — gatecrasher as an optional companion

## Problem

`/godmode` stops before merging on any change to auth or permissions, because it has nothing to
hold such a change against. gatecrasher writes the app's intended authorization into
`.gatecrasher/` and judges a diff against it — the evidence the blanket stop lacks.

## Decisions (from the user)

- Stop only when access widens: with `.gatecrasher/` and a clean `/gatecrasher:review`, `/godmode`
  continues to merge; a widening, an unmapped entry point or a blocking finding is `[human]`.
- The relaxed stop needs the gatecrasher **plugin** (so `/gatecrasher:review` judges the cells).
  With only the CLI, or Node < 24, stop as today with the CLI output attached. Centaur does not
  re-implement gatecrasher's judgement.
- No `.gatecrasher/`: stop as today, and suggest `/gatecrasher:init` in one line. Never run it.
- Scope: `/godmode` (and `/mortal` through it), `/blast-radius`, `/centaur:help`, README and site.

## Approach

- `docs/gatecrasher.md` holds the whole procedure: detection, the three cases, the CLI call
  (`npx -y gatecrasher@0.1`, Node ≥ 24), what `/godmode` may edit in `.gatecrasher/` itself
  (`surface.json` mapping of already-decided cells) and what it may not (`policy.json` decisions),
  and where the findings file goes. The skills point to it.
- `/godmode`: run it for every change in a repo with `.gatecrasher/`, not only changes that look
  auth-related — in Phase 5 on the branch, and in Phase 7 on the PR against its `baseRefName`; the
  verdict must be on the sha that merges (Phase 8); narrow the
  auth/permissions part of **When to stop**. Secrets and billing still always stop.
- `/blast-radius`: `gatecrasher cells` lists the entry points and cells a change reaches.
- `/centaur:help`: an optional check row and a route for "who can access what". The Skill map is
  not touched — it lists Centaur's own skills only (`scripts/check-help.mjs`).

## Out of scope

- ever-better, chaff, scoria (separate issues).
- Bundling or vendoring gatecrasher.

## Verification

- `claude plugin validate .`, `claude plugin validate .claude-plugin/marketplace.json`,
  `node scripts/check-rules.mjs`, `node scripts/check-help.mjs` pass; the site builds.
- The CLI commands named in `docs/gatecrasher.md` run as written against gatecrasher's own example.
