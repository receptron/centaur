# UI design: what to check on a screen an agent built

This is the reference `/ui-review` checks against. It is an English rendering of the series
[UI設計の基礎 — 読まなくても分かる画面の作り方](https://singularitysociety.github.io/societys_statement/development/ui_design/README.html)
(Singularity Society), copied here with its author's permission. Each section links its source
chapter (Japanese), which carries the examples, the figures and the citations — NN/g, WCAG 2.2,
the Japanese Digital Agency design system, Apple's HIG, GOV.UK, NIST SP 800-63B.

An agent can build a screen, but whether the screen is usable is a judgement, and without a
yardstick the judgement is "looks fine". The principles below are decades old and hold whatever
the visual style.

## The three watchwords

| watchword | means |
|---|---|
| **Be consistent** | the same meaning has the same look, the same place and the same word |
| **Understandable without reading** | a glance says what can be done here. Fewer words, not no words |
| **Do not mix positive and negative** | setting labels are all "Do X"; "Receive notifications" is not next to "Don't receive email" |

## The eight viewpoints

Check them in this order. Each is one chapter of the source.

### 1. Consistency — [ch. 1](https://singularitysociety.github.io/societys_statement/development/ui_design/01-consistency.html)

The same meaning looks the same everywhere; different meanings look different. Four things must
agree across screens: **words**, **look**, **place** and **behaviour** — plus the platform's own
conventions (outer consistency).

| avoid | instead | broken |
|---|---|---|
| "Register" on the list, "Save" on the edit screen, "Confirm" in settings | "Save" everywhere | words |
| the primary button is sometimes blue, sometimes green | one primary colour; secondary buttons outlined | look |
| Delete sits at the right edge on one screen, the left on another | dangerous actions always in the same place | place |
| some fields save the moment you type, others need a button | one saving model for the whole service | behaviour |
| × means "go back to the previous screen" in this app only | × closes; going back is the browser's or OS's job | outer |

Agents break this one most: each screen is right alone and wrong beside the others. Shared
components and an agreed list of action verbs are the cure.

### 2. Understandable without reading — [ch. 2](https://singularitysociety.github.io/societys_statement/development/ui_design/02-self-evident.html)

Three means: put **signifiers** where the action is (what can be pressed looks pressable),
**do not rely on memory** (show what the user needs instead of asking them to recall it), and
**put a word beside every icon**.

| avoid | instead |
|---|---|
| five lines of "how to use this page" at the top | fix the labels and the order so no instructions are needed |
| a toolbar of eight icons, meaning shown on long-press | a short word under each icon; drop the unused ones |
| "Enter the application number shown on the previous screen" | show the number again; do not make them type it |
| every input error collected at the top of the page | each error beside its field |
| a "?" icon on every row to explain the setting | a setting name that needs no explanation |

**The three-second test:** shown the screen for three seconds, can a first-time viewer say what it
is for? (A heuristic of the series, not a cited method.)

### 3. Words and switches — [ch. 3](https://singularitysociety.github.io/societys_statement/development/ui_design/03-labels-switches.html)

Short words, positive form, the user's own vocabulary — no internal or technical terms.

- **Positive labels.** "Auto-save" on, not "Disable auto-save" off; "Show ads" off, not "Hide ads"
  on; "Confirm before deleting", not "Don't skip confirmation". A negative label makes on mean off.
- **Buttons are verbs that say the result.** Not "OK" / "Yes" / "No": "Delete reservation" /
  "Keep", "Save and close" / "Close without saving", "Send application" rather than a bare "Send".
- **Pick the control by when it takes effect.** A **switch** only for a two-way choice that
  applies the moment it flips; a **checkbox** for any number of options, applied with the form's
  submit; **radio buttons** for exactly one of several (a select when there are many). A checkbox
  for a single yes/no question is wrong — use radio buttons.
- **Labels sit above the field.** A placeholder example is not a label: it vanishes as soon as
  typing starts.

### 4. Show state, prevent mistakes — [ch. 4](https://singularitysociety.github.io/societys_statement/development/ui_design/04-feedback-errors.html)

- **Feedback**: every press changes something visible right away — a spinner, a toast, the item
  appearing.
- **Control**: the user can undo. "Note deleted — Undo" beats a confirmation before every delete.
- **Constraints**: make the wrong input impossible rather than reporting it afterwards.
- **Error messages**: next to the field, in plain words, with how to fix it; the input stays.
- **Confirmation only for serious consequences** — destroying work, large costs. A dialog on
  routine actions trains people to click through it. When one is shown, its buttons are result
  verbs ("Delete", "Keep").

### 5. Layout and quantity — [ch. 5](https://singularitysociety.github.io/societys_statement/development/ui_design/05-layout.html)

- **Proximity** (Gestalt): related things close together, unrelated things apart.
- **Fitts's law**: frequent targets big and near; dangerous ones away from them.
- **Hick's law**: more choices, slower decisions — cut the options.
- **One primary action per screen.**

Squint at the screen: how many blocks, and what stands out most? Too many blocks, or two things
competing to be the main one, means the layout needs work.

### 6. Usable by everyone — [ch. 6](https://singularitysociety.github.io/societys_statement/development/ui_design/06-accessibility.html)

1. **Not by colour alone** — state also shown by text, icon or shape.
2. **Contrast** — at least 4.5:1 for normal text, 3:1 for large text (WCAG 1.4.3).
3. **Text can grow** — enlarged text does not overflow or overlap (WCAG 1.4.4).
4. **Keyboard only** — every action reachable with Tab and operable with Enter / Space
   (WCAG 2.1.1), with a visible focus ring (WCAG 2.4.7). No hover-only menus; no removed focus
   outline; no text styled to look like a button instead of a real button.
5. **Images and icons have text** — alt text, or an accessible name on an icon-only button.

Try it: operate the whole flow with the Tab key only. Where you get stuck or lose track of where
you are is what to fix.

### 7. Do not get them lost — [ch. 7](https://singularitysociety.github.io/societys_statement/development/ui_design/07-wayfinding.html)

- **Show where they are and how far along**: step *n* of *m* in a multi-screen procedure; a
  visible "working" state while something processes; an empty screen that says what goes there
  and how to start.
- **No in-screen "Back" button.** A screen has several ways in (the list, search, a link in an
  email), so "Back" means a different place to each user; going back is the browser's job. If a
  link is needed, name the destination: "To orders", "To settings".
- **Match the picture in the user's head**: the concepts they already have, controls laid out
  like what they control, no hidden modes.
- **Little at first, depth on demand**: rarely used settings folded under "Advanced"; good
  defaults filled in.
- **Novices and experts both**: shortcuts for the experienced; help short and where it is needed.

Try it, on every screen, as a first-time user: *Where am I? What do I do next? Can I go back?*

### 8. Do not make them work, do not make them lose — [ch. 8](https://singularitysociety.github.io/societys_statement/development/ui_design/08-no-extra-work.html)

- **Do not ask** what the system knows (the address from the postcode, the age from the birth
  date), and do not ask the same thing twice. Let them pick a result instead of typing a value.
- **Accept generously**: do not reject input for its format — full-width vs half-width
  characters, hyphens, spaces; normalise it on the system's side. State the conditions before the
  error, not in it.
- **Do not lose their input**: what they typed is theirs. Auto-save, or keep the input when a save
  fails.
- **Login and sign-up habits to drop**:

| avoid | instead |
|---|---|
| a password field with no way to see what was typed | a show / hide toggle |
| "Email address (again, to confirm)" | ask once; show it back so it can be corrected |
| paste blocked on the password field | allow paste and password managers |
| "8+ characters with upper case, a digit and a symbol" | a minimum length, and reject common passwords |
| a forced password change every 90 days | change only when a compromise is suspected |
| "Wrong password" (reveals which half was wrong) | do not reveal whether the name or the password was wrong |

## Screens that change as the user works

*Additions beyond the source series.* They come from comparing a review against what a real
first-time user stumbled over, on a screen that changes while it is used — a tutorial, a guided
exercise, a wizard, a live dashboard, a game. The eight viewpoints still apply; these say what
they mean once the screen moves.

**Read as the least-informed person it is for.** Decide who that is before judging anything: the
beginner mode's user, the customer rather than the operator. Someone who knows the domain reads
an abbreviation ("Qty", "Cfg"), a short label or a raw log line as plain; the person the screen is for does not. Every
word counts — headings, display labels, status text and data shown on screen, not only buttons.
Data shown raw to that person carries its meaning in plain words beside it: a log line that
records a failure or an intrusion is marked as one and says what it means.

**Keep the frame still.** The set of tabs, panels and controls, and their places, stay the same as
the task moves on. A control that cannot be used yet stays where it is, disabled, and says why
when pressed or focused; it does not disappear and reappear. Hick's law (viewpoint 5) is about
designing fewer options — not about hiding the ones that exist, one state at a time: a screen that
rearranges itself is a hidden mode (viewpoint 7).

**Always say the next step — where, and why.** A guided flow shows one line, always in the same
place: what to do next, naming the place exactly ("the Billing tab, then Add card"), with a short reason.
When there is nothing to do, it says so and what to watch. The place it names is marked (a
highlight on the next tab or button). The first action is the most obvious thing on the screen.

**Keep every promise the screen makes.** A pointer ("check the logs", "see History") leads to
something that is there when followed. The next-step line is right in every state — the second
round, the retry, the path where something went wrong — not only on the first run through.

**Show the user's own hand.** What the user did appears in the same history, log or timeline as
what others and the system did, at its time, so cause and effect can be followed. A press that is
too early is answered beside the control with what is still missing — never silently ignored.

**Open things where they were asked for.** A disclosure ("Show details") opens right below its
trigger, which then says it can close it ("Hide details") and exposes its state
(`aria-expanded`). One work area is open at a time: starting another action closes the first.

**Do not lose their place.** A selection, an open tab, an expanded row or a scroll position
survives an update to the data around it.

**Make what demands action unmistakable.** A state that needs action now (an alarm, an outage, a
deadline) stands out by more than colour — an effect on the display itself, a word, a shape — and
any motion respects the user's reduced-motion setting.

**Explain controls a newcomer cannot guess.** Where a control's purpose is not evident to that
person, a short description appears on hover *and* on keyboard focus. Prefer a better label first
(viewpoint 2); a description is for what a label cannot carry.

## The checklist

**Words**
- [ ] Buttons are verbs that say what happens
- [ ] Setting labels are all positive ("Do X")
- [ ] No technical or internal terms anywhere on screen — buttons, headings, labels, status text, data — read as the least-informed person it is for
- [ ] Field labels sit above the field; no placeholder standing in for one

**Look and layout**
- [ ] The same action has the same word, colour and place on every screen
- [ ] What can be pressed looks pressable, and is distinguishable from what cannot
- [ ] Every icon has a word beside it
- [ ] One primary button per screen; dangerous actions kept apart
- [ ] No "Back" button; navigation links name their destination

**Operation**
- [ ] Something on screen changes right after every press
- [ ] Actions can be undone; only an irreversible one with serious consequences (lost work, a large cost) asks for confirmation
- [ ] Errors appear beside the field, with how to fix them; the input is kept
- [ ] A multi-screen procedure shows which step this is
- [ ] Frequent fields have defaults; rarely used settings are folded away
- [ ] Nothing the system knows, or already asked, is asked again
- [ ] No input rejected for its format; the system normalises it
- [ ] Work in progress is not lost (auto-save, or input kept)
- [ ] Passwords can be shown and pasted; the email address is asked once

**Everyone**
- [ ] State is never shown by colour alone
- [ ] The whole flow works with the Tab key alone
- [ ] Images and icons have a text alternative
- [ ] Motion respects the reduced-motion setting

**Screens that change as the user works**
- [ ] Tabs, panels and controls keep their set and place in every state; unavailable ones stay, disabled, and say why
- [ ] A next-step line is always visible, naming the place and a reason — also when there is nothing to do
- [ ] The place the next step names is marked; the first action is the most obvious thing on screen
- [ ] Every pointer the screen gives leads to something that is there; the next step is right in every state, not only the first run
- [ ] The user's own actions appear in the same history as everyone else's; a too-early press is answered beside the control
- [ ] A disclosure opens below its trigger, shows open/closed, and only one work area is open at a time
- [ ] A selection, open tab or scroll position survives an update
- [ ] A state that demands action stands out by more than colour; raw data shown to a newcomer says what it means

## Rules worth writing down — a `CLAUDE.md` block

A spoken reminder is forgotten in the next conversation. Rules that should hold on every screen
belong where the agent reads them every time — the project's `CLAUDE.md`:

```markdown
## Screen rules

- Button labels are verbs that say the result ("OK" and "Yes" are not used)
- Setting labels are positive ("Do X"); no negatives, no double negatives
- Every icon has a word beside it; an icon-only button has a text alternative
- Error messages appear beside the field, with how to fix it
- Confirmation dialogs only for irreversible actions with serious consequences (lost work, a large cost)
- State is never shown by colour alone; text contrast at least 4.5:1
- Buttons, fields and headings use the shared components; no per-screen copies
- One primary button per screen. Saving is either auto-save or a Save button, decided once; a Save button is always bottom right
- A procedure split over several screens shows how many steps there are and which one this is
- Rarely used settings are folded under "Advanced"; frequent fields have defaults
- Never ask for what the system can work out (address from postcode, age from birth date), or for the same thing twice
- Never reject input for its format or character width; normalise it on the system's side
- Password fields have a show toggle and allow paste and password managers; the email address is asked once
- No in-screen "Back" button (the ways in multiply later); a navigation link names its destination ("To orders")
```

What a machine can decide belongs in lint rather than in a request:
[eslint-plugin-jsx-a11y](https://www.npmjs.com/package/eslint-plugin-jsx-a11y) for React,
[eslint-plugin-vuejs-accessibility](https://www.npmjs.com/package/eslint-plugin-vuejs-accessibility)
for Vue, and Chrome's [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview)
accessibility audit for the rendered page. When the same finding comes up twice, that is the cue
to make it a rule: fix the rule first, then the screen.
