---
name: data-design
description: Model an app's stored data before it is built, and hold changes to that model. Design mode works back from the screens and the questions the app must answer to things and events, IDs, relationships, states and their allowed moves, copied-versus-current values, computed values, ownership and value rules (integer money, date-times with an offset, string IDs, one way to say "none"), and writes docs/data-model.md with an ER diagram and the CLAUDE.md data block. Review mode checks a change or PR against the model — the document moved with the shape, every write goes through one save gate, the stored data was migrated, deletion, safe writes, concurrency — and runs the seven data checks (counts, filled fields, listed values, broken references, duplicates, impossible combinations, stale computed values) on a copy of the data or the samples, each finding with file:line or a check's output. Review mode reports only. Use when the user asks to design or model data, a schema or a data model ("データ設計して", "データの形を決めて", "モデリングして"), to review a change that alters what is stored, or from /godmode when a change touches the shape of stored data.
argument-hint: "[design [feature or app] | review [PR number | branch] — default: what the request asks for; otherwise design when there is no docs/data-model.md, review when there is]"
---

# /data-design — what gets stored, and in what shape?

Screens can be regenerated; six months of data in the wrong shape cannot. An agent fills every
gap it is not told about with something plausible — `date` on one screen, `reservedAt` on the
next — and each choice is right on its own. This skill decides the shape once, writes it where
every later change reads it, and holds changes to it. The reference is
`${CLAUDE_PLUGIN_ROOT}/docs/data-design.md`; read it first. Chapter numbers below are its sections.

Reply in the user's language. Never paste real personal data into the conversation, a diagram
site or a PR: work from the shape, counts, and sample or anonymised records.

## 0. Choose the mode and find what exists

What the user asked decides the mode: designing or modelling something (a new app, a new
feature's data) is `design`; checking a change, a PR or the data is `review`. The repository's
state decides only when the request does not:

- `design` (default when there is no data model document): a new app, a new feature that stores
  something, or an app whose shape was never written down.
- `review` (default when there is one): a PR, the current branch, or the data as it stands.

Either way, first find what the repository already says and stores:

- the model document (`docs/data-model.md`, or a schema file, Zod/JSON Schema, ORM models,
  migrations, SQL DDL) — the machine-readable shape, if any, is a second source to compare;
- where data is written: start from the store, not from verbs — the data paths (`data/`, the
  file names in the model) and the store's client or connection — and list every call that writes
  through them. Verbs help find candidates (`writeFile`, `appendFile`, write streams, `INSERT`,
  `.save(`, `.create(`, `insert*`, `bulkWrite`, `replace*`, `upsert`, `.set(`, `.update(`) but a
  project's own repository methods are found only from the store side;
- the stored data itself, or samples (`data/`, `sample-data/`, fixtures, seeds);
- the project's `CLAUDE.md` / `AGENTS.md` data rules.

## 1. Design mode

Work through Part 1 of the reference in order. **Settle from the code and the request what they
settle; ask the user only what is genuinely theirs** — which questions the app must answer later,
whether a past record should follow a changed value, who may see what. Ask those together, in
one round, each with the default you would pick.

1. **Screens and questions** (ch. 1). List each screen and what it shows, then the questions the
   owner will ask later. For each question, the records and fields it needs. A field no screen or
   question needs is left out, or kept with its reason written down.
2. **Things and events** (ch. 2). Sort every record into things (last) and events (happen at a
   time). Events are separate records pointing at things by ID, with both when they happen and
   when they were recorded.
3. **Identity** (ch. 3). An ID for every kind of record: format, prefix, never changed, never
   reused, random when made in more than one place (ch. 19). Names and emails are never keys.
4. **Relationships** (ch. 4). Each link: one-to-one, one-to-many or many-to-many, and therefore
   nested, pointed at by ID, or a link table (a one-sided list is fine while the app only looks
   one way). Repeating values are lists, never `x1`, `x2`.
5. **One fact, one place** (ch. 5). Every fact has one home. Any copy states its source and when
   it is refreshed.
6. **States** (ch. 6). For each event with a lifecycle: the list of stored codes, the table of
   allowed moves, the terminal states, and where the time (and reason) of each move is kept.
7. **Copy or follow** (ch. 7). For each field an event takes from a thing: copied at the time
   (prices) or followed (a phone number). Values whose changes matter become dated lists.
8. **Store or compute** (ch. 8). Totals, ages, counts are computed. A stored computed value has a
   named source and a rebuild.
9. **Ownership** (ch. 9). `createdBy`, `createdAt`, the owner, a tenant key (`shopId`) from the
   start, and a who-may-do-what table — enforced on the server or database side once the app is
   public or has several users; a local single-user app keeps only the owner fields.
10. **Values** (ch. 11). Money, date-times, IDs, absent — the rules from the reference, unless
    the project already has others; then use those and write them down.
11. **Lifecycle decisions** (ch. 16–19). For each kind: deleted or marked (`deletedAt`); which
    records carry a `version`; which requests carry an idempotency key; how files are split.

Then write:

- **`docs/data-model.md`** in the reference's template (ch. 10): one table per kind with field,
  type, required, **example**, notes; the state table; copied and computed; who may do what;
  a change log. Every field has a real example value.
- **An ER diagram** in Mermaid (`erDiagram`) in the same file, generated from the tables (ch. 13).
- **The machine-readable twin** when the project validates (Zod, JSON Schema, DDL) — or, if it
  has none, propose one for the save gate (ch. 12) rather than adding a dependency unasked.
- **The `CLAUDE.md` data block** from the reference, adapted to the project's paths and gate
  names, shown as a proposal. It points at `docs/data-model.md` and never copies its tables.

Show the document, the diagram and the open questions; the user decides. When the app already
holds data in another shape, the design is a migration (ch. 16): say so, and list the expand,
migrate and contract steps instead of rewriting the shape in place.

## 2. Review mode

### Scope

A PR: `gh pr diff <n>`. The branch: `git diff <base>...HEAD`. Keep the files that define, write,
read, migrate or check stored data, plus the model document and any schema. Record the head
commit: a later push makes the report stale.

### Hold the change to the model

For each item, a finding needs `file:line` and the rule it breaks; an item you could not decide
is **not checked**, with why.

The **how** column names starting points, not the whole search. Each hit is read before it
becomes a finding (a search term can match a harmless line), and a case no listed term matches
is still in scope: the rule in the **check** column is what is being reviewed.

| check | how | ch. |
|---|---|---|
| the shape changed and the model document did not, or the reverse | compare fields written/read in the diff with the tables; diff `docs/data-model.md` | 10 |
| field names drift from the document | every field the diff writes or reads, against the tables, exactly | 10 |
| money as a float | arithmetic or `parseFloat` / `toFixed` / `Number(` on price-like fields; non-integer money in samples | 11 |
| date-times without an offset | `toLocaleString`, `new Date().toString()`, hand-built date strings, `"YYYY-MM-DD HH:mm"` formats saved | 11 |
| IDs or phone numbers as numbers | `Number(` / `parseInt(` on them; numeric literals in samples | 11 |
| "none" written several ways | `""`, `null` and missing for the same field | 11 |
| a computed value stored | totals, ages, counts written beside their sources | 8 |
| boolean flags for a state | `isX` fields where a `status` exists or should | 6 |
| a move not in the state table | status assignments, against the table | 6 |
| a value that should have been copied, followed (or the reverse) | the event reading the thing's current value for history | 7 |
| a write outside the gate | every write site from section 0 that does not go through the gate | 12 |
| the gate checks nothing, stops at the first problem, or has no test that refuses bad records | read the gate: does it compare the record with the model (a schema, Zod, field-by-field checks) and collect every problem before refusing? A gate that pushes and writes without looking is the first case. Then the tests: is there one where a malformed record (missing field, value off its list) must be refused? | 12 |
| the shape changed and stored data was not migrated | when the diff adds, renames, retypes or removes a stored field (or a kind of record): look for a migration program in the diff (`migrations/`, `scripts/migrate*`, or the project's own place) that rewrites the stored data, can run twice without changing the result, and is run with the check before and after. Defaults in the reading code instead of a migration are a finding: the old records stay in the old shape | 16 |
| a hard delete of something pointed at; `isDeleted` booleans; deleted-filters per screen | delete sites: where stored records are removed — SQL `DELETE`, `.remove(`, `.delete(`, `.destroy(`, `deleteOne` / `deleteMany`, `unlink` / `rm`, the `delete` operator on a stored record, and in a file store either a `.filter(` whose returned collection is saved in place of the stored one, or a stored collection changed in place by `.splice(`, `.pop(` or `.shift(` and then saved itself; a `.filter(` feeding a screen, an export, a cache or an index is not one. Against the document's deletion rules. Separately, read paths: is "leave out deleted records" written in one read function, or repeated in each screen or query? | 17 |
| a direct overwrite of the data file | writes not going through temp file, `fsync`, `rename` | 18 |
| read-modify-write with no version check; check-then-write outside the gate; repeatable requests with no key; sequential IDs from two places | save paths: a save with no `version` compared; a read, an `if` on what was read, then a write, outside the gate's one-at-a-time section; request handlers that create records with no request key (`idempotencyKey` or similar); IDs built from `max + 1`, a counter or `Date.now()` (a `Date.now()` timestamp field is not an ID) | 19 |
| personal data or keys committed; real data in samples, fixtures or the PR | `git diff --name-only`, `.gitignore`, sample contents | 20 |

### Check the data

When there is data — a copy of `data/`, never the live files — or samples, run the seven
questions from ch. 15:

1. count per kind; 2. how many records fill each field, and any field the model does not list
(a renamed field shows up here); 3. values outside their lists;
4. references to nothing; 5. duplicates of what must be unique; 6. impossible combinations;
7. stored computed values that disagree with their source.

Use the project's check script if it has one; otherwise `jq` (or a throwaway script in the
scratchpad) over the copy. Report counts and IDs, never personal field values. If the change
modified the check script itself, plant one problem of each kind in a copy of the samples and
confirm it finds all of them.

### Report

- **The head** the review ran on.
- **Shape diff** — in the words of the model's tables: what was added, renamed, retyped,
  removed; how the stored data was migrated, or that it was not.
- **Findings**, each with severity — *breaks data* (loss, corruption, unrecoverable drift:
  overwrites, hard deletes of referenced records, an unmigrated shape change), *drifts* (two
  names, float money, a write outside the gate), *polish* — the evidence (`file:line`, or the
  check's output), and the smallest fix in the model's own words.
- **The ch. 21 checklist**, each line passed, failed (with the finding) or **not checked** (why).
- **Not checked** — no data and no samples, a store you could not reach, a check you could not run.

Do not change the code, the data or the document in review mode: a fix is a separate change.

## 3. Propose rules for what repeats

A finding seen twice — two places in one change, or a second review — should become a rule:

- a line of the `CLAUDE.md` data block from the reference, if the project lacks it;
- a check in the project's check script or a refusal in the gate, when a machine can decide it;
- a lint or type rule (an ID type that is a branded string, a `Money` integer type).

Propose them with the findings they would have prevented; do not write them. A project's rules
are the user's call.

## From `/godmode`

When `/godmode` runs this for a change that touches the shape of stored data — a new field, a
new kind of record, a change to how something is saved, deleted or migrated:

- Before implementing, run design mode only on what the change adds, and update
  `docs/data-model.md` in the same change, first. If the repository has no model document, write
  the part the change touches and say the rest is undocumented.
- Before the PR opens, run review mode on the branch and put the report under Verification.
  Fix the *breaks data* and *drifts* findings the change introduced; record pre-existing ones
  without fixing them.
- A later push that changes the shape makes the report stale: run review mode again.
