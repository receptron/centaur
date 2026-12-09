---
name: issue-draft
description: Turn a rough idea into a well-structured GitHub issue — explore the code, enumerate design options, surface the decisions needed, then file with gh issue create. When the decisions depend on each other, it can first question the user in rounds until every decision is made or the user has explicitly left it open. Use when the user dumps a half-formed feature/bug idea and says "think this through and file an issue", "make this an issue", "turn this into an issue", "issue first", or asks to be grilled or questioned on a plan before it becomes an issue ("grill me", "詰めて"). Issue only — never start implementing.
argument-hint: "[the idea, in your own words]"
---

# /issue-draft — turn a rough idea into an issue worth implementing

Think a rough idea through and file it as a GitHub issue.

## Steps

1. **Explore first.** Read the relevant code area (components, state,
   persistence, existing similar features) before writing a word.
   The issue must reflect how the code actually works today.
2. **Question, if the decisions depend on each other** — see
   [Questioning in rounds](#questioning-in-rounds). Run it when the user
   asked for it. Offer it (one yes/no question) when exploring found
   decisions whose answers change which other questions make sense.
   Otherwise go straight to the draft.
3. **Draft** in the user's language (the language they wrote the idea in):
   - Problem statement / motivation — what's awkward or missing today
   - Current behavior (with `file:line` anchors where useful)
   - 2–4 design alternatives with trade-offs (e.g. auto-sort vs manual
     drag reorder), including a recommendation
4. **Decisions needed** — an explicit checklist of what the user must
   decide before implementation. Present this to the user BEFORE filing;
   anticipate the "so what do I actually need to decide?" question.
   Decisions settled in step 2 go in as **Decisions (made)**, in the
   user's words, and are not asked again.
5. **File**: `gh issue create --title "..." --body "..."` with labels if
   the repo uses them. Return the URL.
6. **Stop.** Do not start implementing — that's a separate request
   (global workflow: issue → plan → implementation).

## Questioning in rounds

A single batch of questions cannot ask what depends on an answer it has
not heard yet. This phase asks in rounds instead, until every decision
that changes what gets built is either made or explicitly left open by
the user.

- **Map the decisions.** List every open decision and, for each, which
  other decisions must be settled before it can be asked sensibly.
- **Ask only what can be asked now.** A round holds every question whose
  prerequisites are already answered. A question that depends on one
  still open in this round waits for a later round. Use AskUserQuestion,
  up to four questions per call, several calls back to back for one round.
- **Recommend an answer for each.** The recommended option first, marked
  `(Recommended)`, with the reason in its description, so accepting the
  recommendation is one click.
- **Look facts up; ask only for decisions.** What the code, the docs, git
  history or a command can answer is never put to the user. When a
  question needs a fact, find it first (a subagent when the search is
  wide); only questions that depend on that fact wait for it.
- **Re-map after every round.** An answer can settle a decision, open new
  ones, or make some irrelevant — drop those rather than asking them.
- **Done when every decision is made or deferred.** A decision the user
  explicitly leaves open ("decide later", "skip") is deferred: it is no
  longer asked, and it goes in **Decisions needed**, not into a guess.
  When nothing is left but made and deferred decisions, restate both in
  a few lines and get a yes before drafting.

Not offered when `/godmode` runs this skill: `/godmode` asks everything in
one batch by design, and shows the draft there.

## Notes

- Multiple ideas in one dump → propose splitting into separate issues,
  confirm the split with the user first.
- If an existing open issue covers it, link/update that instead of duplicating
  (`gh issue list --search "..."`).
