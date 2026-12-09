# Data design: what to decide before an agent stores anything

This is the reference `/data-design` designs and reviews against. It is an English rendering of the
series
[データ設計の基礎 — 何を記録するかを決める](https://singularitysociety.github.io/societys_statement/development/data_design/README.html)
(Singularity Society), copied here with its author's permission. Each section links its source
chapter (Japanese), which carries the worked example (a small hair salon's bookings), the figures,
the commands run against sample data, and the citations — RFC 8259 and RFC 3339, Martin Fowler's
patterns, AWS and Google Firestore design guidance, Stripe on payment states and idempotency,
GitHub on secrets, SQLite, GitLab's 2017 incident report, Kleppmann's *Designing Data-Intensive
Applications* and Karwin's *SQL Antipatterns*.

Screens and code can be regenerated as often as you like. Accumulated data cannot: six months of
bookings in the wrong shape keep growing in the wrong shape. And an agent fills every gap it is
not told about with something plausible, differently each time. What follows is what to decide
once, write down, and hold every change to. It applies whatever the store — a JSON file, SQLite,
a hosted database.

## The three watchwords

| watchword | means |
|---|---|
| **Decide from the questions** | record what the screens show and what someone will later ask; nothing is kept "just in case" |
| **One fact, one place** | a value is written once; everything else points at it by ID or computes it |
| **Write it down, then hold to it** | the shape lives in one document the agent reads every time, and every save passes one gate that checks it |

## Part 1 — Decide what to record

### 1. Work back from screens and questions — [ch. 1](https://singularitysociety.github.io/societys_statement/development/data_design/01-questions-first.html)

List every screen and what it shows, then every question someone will ask later ("sales by
month", "who has not come back in three months", "how many no-shows"). Each question names the
records it needs; a question no record can answer is a missing record. A field no screen or
question uses needs a written reason before it is added.

- Do not save the input form as it stands: design from the list, then build the form.
- Do not delete what a question still needs: a finished booking changes state, it is not removed.
- If a question distinguishes two cases (cancelled vs. no-show), the record distinguishes them.

### 2. Separate things from events — [ch. 2](https://singularitysociety.github.io/societys_statement/development/data_design/02-things-and-events.html)

*Things* last (customers, menu items, staff). *Events* happen at a time (bookings, payments). An
event is its own record pointing at the things it involves; it is not written into them.

- No "last booking date" or "this month's sales" on a thing — count the events.
- No `booking1`, `booking2` fields — events are an open-ended list.
- An event keeps both when it happens and when it was recorded.

### 3. Identity — [ch. 3](https://singularitysociety.github.io/societys_statement/development/data_design/03-identity.html)

Decide what makes two records the same: never a name or an email. Give each record an ID that
does not change when its contents do, and point at records by ID.

- Names and emails are display fields and changeable fields, never keys.
- An ID is never reused, even after the record is gone.

### 4. Relationships — [ch. 4](https://singularitysociety.github.io/societys_statement/development/data_design/04-relationships.html)

Every link is one-to-one, one-to-many or many-to-many. Decide which first; that decides where it
is written.

- Several values of one kind are a list, not a comma-separated string or `phone1`, `phone2`.
- What keeps growing and is looked at on its own is a separate record pointing back by ID, not
  nested inside its parent.
- Many-to-many is one link table, written in one place — not a list on each side. A small app
  that only ever looks one way may keep a one-sided list (`menuIds` on staff); move to a link
  table when it starts looking both ways.

### 5. One fact in one place (normalisation) — [ch. 5](https://singularitysociety.github.io/societys_statement/development/data_design/05-normalization.html)

Write each fact once. Two copies drift the first time only one is edited, and nobody can tell
which is right. A display copy is allowed only with a written rule: which one is the source, and
when the copy is refreshed.

### 6. States and transitions — [ch. 6](https://singularitysociety.github.io/societys_statement/development/data_design/06-states.html)

An event moves through states (tentative → confirmed → visited / cancelled / no-show). Write the
list of states and the table of allowed moves before building.

- One `status` field with values from the list — not `isConfirmed`, `isCancelled`, `isVisited`.
- Stored values are fixed codes (`confirmed`), separate from display labels.
- A move not in the table is not saved; terminal states move nowhere.
- Keep when (and why) each move happened.

### 7. Current value or history — [ch. 7](https://singularitysociety.github.io/societys_statement/development/data_design/07-history.html)

For each field ask: when the source changes, should past records change with it? If not, copy the
value into the event at the time it happens (the price on the booking). If the change itself
matters, keep the values as a dated list instead of overwriting. Do not copy everything: a phone
number on a booking should follow the customer.

### 8. Store it or compute it — [ch. 8](https://singularitysociety.github.io/societys_statement/development/data_design/08-derived.html)

Do not store what can be computed: birth date, not age; line items, not a total; count the visits,
do not keep a counter. A stored computed value (for speed) needs a written source and a way to
rebuild it. What was actually paid is not derived — it belongs to the payment record.

### 9. Ownership — [ch. 9](https://singularitysociety.github.io/societys_statement/development/data_design/09-ownership.html)

For each kind of record decide who created it, who may see it, who may change or delete it, and
write the owner into the record (`customerId`, `createdBy`, `createdAt`, and a tenant such as
`shopId` even while there is only one). These are the hardest fields to add later. A local app
only one person uses needs no permission mechanism yet — only the owner fields. Once the app is
public or has several users, who may do what is a table enforced on the server or database side,
not by hiding buttons. `updatedBy` is not a history;
if the history matters, keep a change log.

## Part 2 — Write the shape down and hold to it

### 10. The data model document — [ch. 10](https://singularitysociety.github.io/societys_statement/development/data_design/10-schema-doc.html)

Everything in Part 1 goes into one file, `docs/data-model.md`, and the agent's instructions say:
follow it, and change it first. Template:

```markdown
# Data model

## Customer (data/customers.json)

| field | type | required | example | notes |
|---|---|---|---|---|
| id | string | yes | "c_001" | prefix c_. Never changes |
| name | string | yes | "Hanako Yamada" | display only; never used to identify |
| phones | list | no | [{ "label": "mobile", "number": "090-1111-2222" }] | 0 or more |
| birthDate | date | no | "1992-05-20" | age is computed, not stored |
| shopId | string | yes | "shop_01" | which shop |
| createdAt | date-time | yes | "2026-12-01T09:12:00+09:00" | |

## Booking (data/reservations.json)

| field | type | required | example | notes |
|---|---|---|---|---|
| id | string | yes | "r_0001" | |
| shopId | string | yes | "shop_01" | which shop |
| customerId | string | yes | "c_001" | a customer's id |
| staffId | string | yes | "s_01" | a staff member's id |
| startAt | date-time | yes | "2026-12-10T10:00:00+09:00" | with offset |
| status | code | yes | "confirmed" | one of the states below |
| items | list | yes | [{ "menuId": "m_cut", "name": "Cut", "price": 3300 }] | 1 or more; name and price copied at booking time |
| createdBy / createdAt | | yes | "s_01" / "2026-12-01T09:12:00+09:00" | who created it and when |
| updatedBy / updatedAt | | no | "s_02" / "2026-12-02T18:30:00+09:00" | who last changed it and when (ch. 9) |
| version | integer | yes | 1 | 1 on create, +1 on every save (ch. 19) |

## Booking states

tentative → confirmed → visited
confirmed → cancelled / no_show
tentative → cancelled
visited, cancelled and no_show are terminal.

## Copied and computed

- items[].name and items[].price are copies at booking time; never updated.
- Age, booking total and visit count are not stored; computed when used.

## Who may do what

(the table from ch. 9)

## Change log

- 2026-12-01 first version
```

The **example** column does the most work: one real value says more than a paragraph. Keep a
machine-readable twin (JSON Schema, or Zod at the save gate) and change both together.

### 11. Values — [ch. 11](https://singularitysociety.github.io/societys_statement/development/data_design/11-values.html)

JSON has no money type and no date type, so decide:

| kind | rule | not |
|---|---|---|
| money | integers in the smallest unit (yen, cents); rounding decided before saving | `3630.0000000000005` |
| date-time | RFC 3339 with an offset: `"2026-12-10T10:00:00+09:00"` | `"12/10 10:00"` |
| IDs, phone numbers, postcodes | strings | `9011112222` |
| absent | decide once: field omitted = not asked yet, `null` = asked, none | `""`, `null` and missing mixed |

### 12. One save gate — [ch. 12](https://singularitysociety.github.io/societys_statement/development/data_design/12-validation.html)

A JSON file accepts anything. Every write goes through one function per kind of record (the
"gate", e.g. `saveReservation`), which checks the record against the model and refuses to save
if it does not match. Checks in each form are not enough: scripts and imports bypass forms. The
gate returns every problem, not the first. Its tests prove wrong records are refused, not only
that right ones are saved.

## Part 3 — Look at it and check it

### 13. See the structure — [ch. 13](https://singularitysociety.github.io/societys_statement/development/data_design/13-visualize-structure.html)

Draw the shape as an ER diagram in Mermaid text, kept beside the model and regenerated with it.
Do not trust the intended diagram: extract the fields and counts actually present (`jq`) and
compare. Only the shape and sample data go to outside sites, never real records.

### 14. See the contents — [ch. 14](https://singularitysociety.github.io/societys_statement/development/data_design/14-view-data.html)

Do not read raw JSON. Pretty-print and fold it, turn the fields you care about into a table, or
have the agent build a read-only viewer. A spreadsheet is for looking only — edits go back
through the gate. Know how many records there should be and check the table has them.

### 15. Check the contents — [ch. 15](https://singularitysociety.github.io/societys_statement/development/data_design/15-check-data.html)

A machine asks the same seven questions of every record:

| # | question | catches |
|---|---|---|
| 1 | how many records of each kind | too many, too few, vanished records |
| 2 | how many records fill each field, and which fields the model does not list | missing required fields, a renamed field |
| 3 | any value outside its list | `"Confirmed"` next to `"confirmed"` |
| 4 | does every reference point at something that exists | a booking for a deleted customer |
| 5 | anything duplicated that must be unique | double registration, a double-booked slot |
| 6 | any impossible combination | a booking with no items, a move out of a terminal state |
| 7 | does every stored computed value match its source | a stale stored total |

Build them into one read-only script (`scripts/check.mjs`) that lists every problem and says "no
problems" otherwise. Before trusting it, run it on samples with problems planted in them: it must
find every one. Shared emails are reported as "for a human to check", not as errors. Run it after
hand edits, before and after a shape change, after restoring a backup, and on a schedule. Each
problem found is also added to the gate, so it cannot come back.

## Part 4 — Grow it without breaking it

### 16. Migration — [ch. 16](https://singularitysociety.github.io/societys_statement/development/data_design/16-migration.html)

Changing the shape means changing the data already stored, not only the code. Order: back up,
check, migrate, check again (counts and rules). A migration is a small program, safe to run twice,
never hand edits. A rename goes in three steps: expand (add the new, write both), migrate (move
the data, read the new), contract (remove the old).

### 17. Deletion — [ch. 17](https://singularitysociety.github.io/societys_statement/development/data_design/17-deletion.html)

For each kind of record decide: delete it, or mark it deleted. Ask three questions: does anything
point at it, could someone ask for it back, must this information truly be erased?

- A menu item a booking points at is marked, and hidden from new bookings — not deleted.
- A leaving customer has their personal fields erased; the ID and their bookings stay.
- Mark with `deletedAt` (when), not `isDeleted: true`.
- Excluding deleted records happens in one read function, not on every screen.
- A cancelled booking changes state; it is not deleted.

### 18. Safe writes — [ch. 18](https://singularitysociety.github.io/societys_statement/development/data_design/18-safe-write.html)

A crash halfway through rewriting a file leaves a file nothing can read. Write the whole content
to a temporary file, `fsync`, then `rename` over the original. Split files by kind, and by month or
by record as they grow, so one broken file does not take everything with it. Copy before hand
edits; check after.

### 19. Concurrency and repeats — [ch. 19](https://singularitysociety.github.io/societys_statement/development/data_design/19-concurrency.html)

- Two writers: the second silently erases the first. Give records a `version`; refuse to save if
  it changed since the read (optimistic locking), and tell the losing side.
- Read, check, write (is the slot free? then book) happens one at a time inside the gate.
- The same request twice must have the effect of one: give each request a one-time key
  (idempotency).
- IDs made in two places are random, not sequential.

### 20. Privacy, secrets, backup — [ch. 20](https://singularitysociety.github.io/societys_statement/development/data_design/20-privacy-backup.html)

Decide what goes into git (the model, sample data) and what never does (real personal data — in
`.gitignore` — and keys, in `.env`). A key that reached git is revoked and replaced first; deleting
it from history is not enough. Backups go elsewhere, automatically, for a decided period — and a
backup exists only once it has been restored and the restored data checked.

## Part 5 — With an agent

### 21. Instructions and checklist — [ch. 21](https://singularitysociety.github.io/societys_statement/development/data_design/21-ai-review.html)

Whatever is not written down is decided on the spot. Two things carry the decisions: an
instruction block the agent reads every time, and a checklist for receiving its changes. When
receiving one, do not read all the code — look at how the **shape** and the **data** changed.

#### The `CLAUDE.md` data block

The block points at `docs/data-model.md` and never copies its contents (two copies drift — ch. 5).
Start with *Shape* and *Values*; add the rest as the app grows.

```markdown
## Data

### Shape
- The shape of the data follows docs/data-model.md. Do not add fields it does not list
- To add, rename or retype a field, change docs/data-model.md first
- Field names match docs/data-model.md exactly
- Every record has an ID that never changes; records point at each other by ID, never by name
- One fact in one place. Computable values (totals, age) are not stored
- State is one status field; allowed moves are the table in docs/data-model.md
- Values that must not change later (the price at booking time) are copied into the event

### Values
- Money is an integer in the smallest unit; no decimals
- Date-times are "2026-12-10T10:00:00+09:00" (with offset)
- IDs and phone numbers are strings, never numbers
- "Not asked yet" omits the field; "none" is null

### Saving
- Only the save gates (saveReservation etc.) write to data/; nothing else writes there
- A gate checks the record against docs/data-model.md and refuses to save if it does not match
- Saves happen one at a time; nothing interleaves between read, check and write
- Write to a temporary file, fsync, then rename over the original
- Check the record's version; if it changed since the read, do not save
- Before deleting, check docs/data-model.md for whether that kind is deleted or marked

### Changing the shape
- Copy data/ and run the check (scripts/check.mjs) before starting
- Migrate the stored data with a program that is safe to run twice
- Run the check again afterwards

### Personal data and keys
- data/ and .env are not committed; samples live in sample-data/
- Real data is never pasted into outside sites or conversations
- API keys never go into JSON or code
```

#### The checklist

**Before asking for a change**
- [ ] Does it change the shape? If so, decide first how `docs/data-model.md` changes
- [ ] Is there a copy of `data/`?

**Receiving the change**
- [ ] Did `docs/data-model.md` change, and is the diff what was intended?
- [ ] Did the shape change without `docs/data-model.md` changing?
- [ ] If the shape changed, is there a migration for the stored data?
- [ ] Does the check pass on a copy of `data/`? If the check itself changed, does it still find every planted problem?
- [ ] Is there any new write to `data/` outside the gates?
- [ ] Do new fields follow the value rules (money, date-time, IDs, absent)?

**With a diagram**
- [ ] If the shape changed, was the ER diagram regenerated, and are the links what was intended?

**Routinely**
- [ ] Does the check run on a schedule?
- [ ] When was a restore last practised?

To have the agent explain instead of reading the diff:

```text
Explain how the shape of the data and the contents of data/ changed in this change,
in the words of the tables in docs/data-model.md. No explanation of the code.
Say how the old data was migrated, or that it was not.
```

"No migration" or "docs/data-model.md was not changed" in the answer is where to fix.

## Appendix — moving to a database — [appendix A](https://singularitysociety.github.io/societys_statement/development/data_design/apx-a-database.html)

Stay with files while one or a few people use the app on one machine. Signals it is time to move
(SQLite is the easy next step — it competes with `fopen()`, not with server databases): several
people writing at once, the data leaving the one machine because the app is public, saves getting
slow as the files grow, or searches for "only these records" getting slow.

Data built this way (IDs, one fact in one place, fixed value rules) moves into tables almost as
it is, and the database takes over what was built by hand:

| built by hand | in the database |
|---|---|
| IDs (ch. 3) | PRIMARY KEY |
| the gate's "required" (ch. 12) | NOT NULL |
| the gate's "only listed values" (ch. 6) | CHECK |
| the gate's "no two bookings in one slot" | UNIQUE |
| the check's broken references (ch. 15) | FOREIGN KEY |
| safe writes (ch. 18) | transactions |
| version numbers (ch. 19) | transactions, row locks |

New things to watch: indexes for what is searched, N+1 queries, row-level permissions enforced in
the database, and never building SQL from outside text (SQL injection).
