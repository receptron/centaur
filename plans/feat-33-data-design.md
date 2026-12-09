# feat #33 — /data-design

## Problem

An agent decides the shape of stored data on the spot, one screen at a time, and the drift
accumulates in the data, which unlike screens cannot be regenerated. Centaur checks screens
(`/ui-review`) but nothing checks data. The series *データ設計の基礎* (Singularity Society) gives the
modelling steps, the one-page data model, the value rules and a review checklist for AI-made changes.

## Decisions (from the user)

- Make the series' modelling and design a Centaur skill.
- The series may be copied: its author is the user (as with the UI series behind `/ui-review`).

## Approach

- `docs/data-design.md` — the series in English, one section per chapter linking the Japanese
  source; the `docs/data-model.md` template, the `CLAUDE.md` data block, the seven checks, the
  review checklist.
- `skills/data-design/SKILL.md`, two modes:
  - **design** — from screens and questions to `docs/data-model.md` and a Mermaid ER diagram,
    walking chapters 1–11; asks the user only what the code and the request cannot settle.
  - **review** — a change or PR against the model: document moved with the shape, value rules,
    one save gate, migration, deletion, safe writes, concurrency; the seven data checks on a copy
    of the data or the samples. Findings with `file:line`. Report only.
- `/godmode` runs review mode when a change touches the shape of stored data.
- Help skill map, README (en/ja), site skills and godmode pages (en/ja).

## Out of scope

- Database-specific design beyond appendix A's summary.
- Writing check scripts or migrations in the target repository from review mode.
