# feat #29 — chaff inside centaur, and on the documents /godmode edits

## Problem

centaur checks code hard and prose not at all. chaff (npm `chaffjs`) lints prose deterministically:
long sentences, padding, mixed styles, totals and dates that disagree. It ships its own skill.

## Decisions (from the user)

- Copy chaff's skill and pin the npm version. chaff needs its runtime dependencies, so its source
  cannot run from a copy the way ever-better's does.
- `/godmode` runs chaff on the Markdown a change edits, fixes what the change added, and records
  what was already there.

## Approach

- `scripts/sync-chaff.mjs [--check]` packs `chaffjs@<version>` from npm, refuses it when the
  integrity differs from `tools/chaff/UPSTREAM.json`, and writes `skills/chaff/SKILL.md` from the
  tarball's own skill: every `npx chaffjs` / `-p chaffjs` becomes `chaffjs@<version>`, and the sync
  fails if an unpinned call is left. CI runs `--check`.
- The helpers both sync scripts need (counted replace, name and notice, tree comparison) move to
  `scripts/lib/vendor.mjs`. The ever-better sync is behaviour-preserving: run old and new side by
  side over nine perturbations in check and write mode.
- `tools/chaff/risen.mjs <base>` runs chaff on the changed Markdown on the branch and on the base
  (copies keep their paths, because chaff picks the genre from the path) and lists the rules whose
  count rose. Exit 0 nothing rose, 1 something rose, 2 could not run. Generated skills are skipped.
- `/godmode` Phase 5 step 6 calls it; the PR carries the result. Risen *error* and *warning*
  findings are fixed or answered; *info* is listed.
- `scripts/check-rules.mjs` skips generated skills: their upstream links name the author, and the
  sync check already pins their content.
- `/centaur:help` (map row, Node 24 check), README / README.ja, site skills and godmode pages.

## Not in scope

- Running chaff on PR bodies; changing chaff.
