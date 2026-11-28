# Remove /gh-review-loop and /codex-local-review (#9)

## Problem

The maintainer judged both skills unnecessary in Centaur ("いらないものがある /gh-review-loop /codex-local-review").

## Approach

- Delete `skills/gh-review-loop/` and `skills/codex-local-review/`.
- Bot-comment triage keeps its principles in `docs/pr-bot-review.md`; `/godmode` Phase 7, `/pr-merge-tidy`, `/pr-babysit` and `/dep-upgrade-safe` point at that doc instead of the skill.
- Cross-model review is `/codex-cross-review` only; `rules/core.md` and `docs/codex-cli.md` drop the local-diff variant.
- Remove both rows from README, README.ja and the docs site skill pages.

## Out of scope

- Past CHANGELOG entries and plans stay as written: they record what shipped then.

## Verification

- `grep` finds no reference outside CHANGELOG and plans.
- `node scripts/check-rules.mjs` and the site build pass.
