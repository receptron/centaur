# docs: investigate a report from the symptom first, then answer-check (#50)

## Change

- `rules/core.md` → *Debugging*: one item after "establish the issue is REAL" — investigate someone
  else's report from the symptom alone, read their diagnosis only after your own conclusion, then
  answer-check and state where they were right, wrong, and what they could not see.
- `docs/debugging-methodology.md` → *Is the report real?*: the reasons — anchoring on the reporter's
  theory, and what the answer-check recovers (their intent and expectation; a wrong guess marks
  where the product misled them).

## Decisions

- The rule says the order and the output; the reasons live in the doc, as the other items do.
- Placed in centaur rather than the personal CLAUDE.md, where it was first proposed
  (isamu/claude#37, closed): centaur's rules are the ones setup copies, and #37 also carried rules
  that have since been reversed.
- `rules/` changed, so the release notes must say `/centaur:setup update` is needed.
