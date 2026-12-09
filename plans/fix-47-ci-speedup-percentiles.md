# fix #47 — /ci-speedup: medians hide the tail; queues need a control

## Problem

0.1.6 shipped two claims drawn from a small, median-only sample: that moving a slow OS off PRs can
raise the total, and that queues rising on untouched runners show the organisation's limit. A
re-measurement over every run in the same window, split by whether each run contains the change and
checked against a second repository, showed the median flat, the p75 sharply lower, and the same
queue rise in the control.

## Change

- `skills/ci-speedup/SKILL.md`: the two claims replaced; measuring and proving now ask for the p75
  beside the median, a split by whether runs contain the change, and a control.
- `skills/ci-speedup/scripts/ci-timing.sh`: a summary line with the total's median, p75 (nearest
  rank) and max.
