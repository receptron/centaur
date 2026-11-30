# feat #17 — /blast-radius

## Problem

`rules/core.md` asks for a run of the app when a change has a wide blast radius, but nothing says
how to find what a change can break beyond its diff. Callers are the easy part; the breakage sits
where a symbol search stops.

## Decisions

- A separate skill, invocable by the model so other skills can use it. Report only, no fixes.
- Not wired into `/godmode` in this PR.

## Approach

Read the change, including what it does that the diff does not say; name the one fact it is safe
because of; follow it past where grep stops; grade each fact on an evidence ladder (asserted →
line → failure path walked → run against real code → reproduced in the app); prove the fact the
change rests on with a run; report risks, what was cleared, and the cheapest check before merge.

## Out of scope

- Calling it from `/godmode` or `/mortal`.

## Verification

- `claude plugin validate .`, `node scripts/check-help.mjs`, `node scripts/check-rules.mjs` pass.
- The site builds.
