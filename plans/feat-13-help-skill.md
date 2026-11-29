# feat #13 — /centaur:help

## Problem

No entry point for someone who does not know the skill names. The goal (the maintainer's words):
「初心者でも私と同等の開発ができることがゴールなので、それをサポートできるようにしてね」 —
a beginner should be able to work the way the maintainer does.

## Decisions

- 「全部作って」: build the skill, the check, and the docs in one PR.
- The skill map is a hand-written table in `skills/help/SKILL.md`; `scripts/check-help.mjs` (run in
  `validate.yml`) fails when a skill directory is missing from it or it names a skill that does not exist.
- `/centaur:setup` is `disable-model-invocation`, so help tells the user to type it.
- New users are handed to `/mortal`, never to `/godmode` unless they ask for it by name.

## Approach

1. Check the ground (gh login, GitHub repo, rules installed, Codex, uncommitted work) and report only gaps.
2. One screen: what Centaur does, the flow.
3. One question by goal; hand off with the Skill tool and name the skill.
4. Plain-word glossary for the terms the flow uses.

## Out of scope

- Generating the map from skill descriptions at run time (the check keeps the hand-written one honest).
- Changing any other skill.

## Verification

- `node scripts/check-help.mjs` passes, and fails when a row is removed and when a bogus row is added.
- `claude plugin validate .` and `node scripts/check-rules.mjs` pass.
- The site builds.
