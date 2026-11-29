# docs #18 — debugging methodology: from a reproduced bug to its cause

## Problem

`docs/debugging-methodology.md` covers whether a report is real and how to shape the fix, but not
how to get from a reproduced bug to its cause without guessing.

## Approach

A section between *Is the report real?* and *Shaping the fix*: a loop that goes red before any
hypothesis; minimise the repro; several ranked, falsifiable hypotheses; one probe per prediction
with tagged temporary logs; a baseline first for performance; check a forced red; close the loop.
The pointer in `rules/core.md` names the new topic.

## Out of scope

- A separate debugging skill.

## Verification

- `node scripts/check-rules.mjs` and `claude plugin validate .` pass.
