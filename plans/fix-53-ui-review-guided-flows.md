# fix: ui-review reads as the least-informed user and walks changing screens (#53)

## Why

An exam built from a real UI PR (the user's instructions as the answer key) showed a blind
`/ui-review` finding one of eighteen points on the pre-PR screen, and praising the hiding of
controls the user had asked to keep. Causes and the list of missing principles are in #53.

## Change

- `docs/ui-design.md`
  - New section after the eight viewpoints: *Screens that change as the user works* — marked as
    additions beyond the source series, whose chapters stay as rendered.
  - Viewpoint 5 keeps Hick's law; the new section says what it does not license (hiding per state).
  - Checklist: a group for the new section; "No technical or internal terms" widened to every
    word on screen.
- `skills/ui-review/SKILL.md`
  - Section 1: name the least-informed intended user (a beginner mode is the default answer).
  - Section 2: the three-second look and the word collection read as that user, over headings,
    display labels, status text and log lines too; a new step walks the flow state by state and
    records, at each change, what is happening / what next / where / why, and the checks of the
    new section.
  - The three-second look lists every visible word as known / not known to that person (terse
    labels that do not name their object count as not known) and compares the most prominent
    element with the first action needed.
  - The walk opens and closes every control that reveals an area, whatever it is called; a failing
    row is a finding.

## Measuring

Re-run the same exam blind on the same pre-PR commit and grade with the same key. The key is also
what the change was written from, so a better score is necessary, not sufficient; the principles
are written for any screen, and a second unrelated screen is the honest test (not in this PR).
