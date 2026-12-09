# feat #25 — /ui-review

## Problem

`/godmode` stops for "how a UI looks" with nothing to check against, and screens built one at a
time drift apart. The series *UI設計の基礎* (Singularity Society) gives eight review viewpoints and a
checklist for screens an AI built.

## Decisions (from the user)

- A Centaur skill named `/ui-review`.
- The series may be copied: its author is the user.
- It does all four: checks the running screens, checks the screen code, proposes rules for what
  repeats, and is called from `/godmode`.

## Approach

- `docs/ui-design.md` — the principles in English, one section per viewpoint with links to the
  Japanese source chapters, the checklist, and the `CLAUDE.md` screen-rules template.
- `skills/ui-review/SKILL.md` — scope the screens, check them live (any browser tool the session
  has; without one, say so and mark the live items unchecked), check the code, report findings
  per viewpoint with evidence, propose rules for repeats. Report only.
- `/godmode` Phase 5 runs it when the change touches what a user sees and attaches the report to
  the PR; the `[human]` stop for how a UI looks stays.
- Help skill map, README (en/ja), site skills and godmode pages (en/ja).

## Out of scope

- Fixing what it finds (a separate change with its own proof).
- Installing a11y lint plugins in the target repo (proposed only).

## Verification

- `claude plugin validate .`, `node scripts/check-help.mjs`, `node scripts/check-rules.mjs`, site
  build.
- Run the skill's live and code checks once against a real screen and keep the output.
