# feat #16 — /issue-draft: a questioning phase for decisions that depend on each other

## Problem

`/issue-draft` presents its decisions once. When one answer changes which questions make sense
next, a single batch either asks questions that may not apply or leaves them out, and `/godmode`
settles what is left by its most conservative reading.

## Decisions

- A phase inside `/issue-draft`, not a separate skill. `/godmode` keeps its single question batch.
- Opt-in: run when the user asks for it, or offered when exploration finds decisions that depend on
  each other. Not offered when `/godmode` runs `/issue-draft`.

## Approach

Between exploring and drafting: treat the open decisions as a tree, ask each round only the
questions whose prerequisites are answered, each with a recommended answer worded so "yes" accepts
it; look facts up instead of asking them; stop when every decision is made or deferred by the user, restate both and
get a yes. The decisions go into the issue body as decided.

## Out of scope

- Changing `/godmode` or `/mortal`.

## Verification

- `claude plugin validate .` and `node scripts/check-help.mjs` pass.
- The site builds.
