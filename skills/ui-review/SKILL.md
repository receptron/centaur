---
name: ui-review
description: Check screens against the UI design principles before a human looks at them — open the running app and drive each screen (a three-second look, Tab through to the end, trigger an error, press the main action, enlarge the text), read the screen code for what is checkable statically, and report findings under eight viewpoints (consistency, understandable without reading, words and switches, feedback and errors, layout, accessibility, wayfinding, not making users work or lose input), each with a screenshot or file:line as evidence and the smallest fix. Proposes a CLAUDE.md screen rule or an a11y lint rule for any finding that repeats. Report only; it does not change the UI. Use when the user asks to review a screen, a UI, a design or a PR that changes what users see ("画面を確認して", "UI をレビューして", "is this screen usable"), or from /godmode when a change touches what a user sees.
argument-hint: "[URL | PR number | screen file or route — default: the screens the current branch changes]"
---

# Is this screen usable without explanation?

An agent builds screens one at a time, and each is right on its own: the drift shows only side by
side — "Register" here, "Save" there. And "looks fine" is not a review. This skill holds screens to
`${CLAUDE_PLUGIN_ROOT}/docs/ui-design.md`: eight viewpoints and a checklist. Read it first; the
viewpoint numbers below are its sections.

The rule that makes the report worth reading: **every finding carries evidence** — a screenshot, an
accessibility-snapshot excerpt, a console line or a `file:line` — and a check that could not be
run is reported as **not checked**, never as passed.

Reply in the user's language. Do not change the UI here: a fix is a separate change.

## 1. Decide which screens

- A URL: that screen, plus the screens its main action leads to.
- A PR or the current branch: `gh pr diff <n> --name-only` or `git diff <base>...HEAD --name-only`.
  Keep the files that render UI (components, pages, templates, styles, i18n strings) and map each
  to the screens and routes that show it. A shared component reaches every screen that uses it —
  include one of each kind.
- Add **one unchanged screen with the same kind of action** (another form, another list) for
  comparison: consistency is judged across screens, not within one.

List the screens, the route of each, and the state it needs (logged in, an item to edit, an empty
list) before starting.

## 2. Check them live

Start the app the way the repository says (README, `package.json` scripts) and confirm the process
you are talking to is this checkout — something already answering on the port is not evidence.
Use whatever browser tool the session has (the Playwright MCP's `browser_*` tools, Claude in
Chrome, or a Playwright script). A tool that is listed may still fail to launch its browser — an
MCP server configured for another machine's browser path is common — so fall back to a Playwright
script (`chromium.launch()`, `page.keyboard.press("Tab")`, `page.evaluate`) before giving up.
With no working browser, say so, skip to step 3, and mark every live item **not checked**.

For each screen, in this order:

1. **Screenshots** at a desktop width and a phone width. Save them; they are the evidence.
2. **The three-second look** (viewpoint 2). From the screenshot alone, before reading any code,
   write one line saying what the screen is for and what its main action is. If you cannot, that
   is the first finding.
3. **Collect the words.** Take the accessibility snapshot (`browser_snapshot`) and list every
   button, link and setting label by its accessible name. Across all the screens, group the names
   that do the same thing: more than one word for one action is a consistency finding
   (viewpoint 1); "OK", "Yes", "Submit", a negative setting label, or an unnamed button is a words
   finding (viewpoints 3 and 6).
4. **Tab through to the end** (viewpoint 6). Press Tab repeatedly from the top, noting where focus
   lands each time. A control focus never reaches, a focus you cannot see, or a trap you cannot
   Tab out of is a finding.
5. **Press the main action** (viewpoint 4). Something on screen must change right away. Then try
   to undo it. A confirmation dialog on a routine action is a finding; so is an irreversible one
   without it.
6. **Trigger an error** (viewpoints 4 and 8). Submit empty, then submit a value in a different but
   valid format (full-width digits, a hyphenated phone number, spaces around an email). Where does
   the error appear, does it say how to fix it, is the typed input still there, and was the
   valid-but-different format accepted?
7. **Enlarge the text** (viewpoint 6) — browser zoom to double, or the root font size doubled.
   Overflowing or overlapping text is a finding.
8. **Colour and contrast** (viewpoint 6). Run an accessibility audit if one is available
   (Lighthouse, or axe injected into the page). Otherwise compute the contrast of body text and
   buttons from `getComputedStyle`. Any state shown by colour alone (a red border with no text) is a
   finding.
9. **Where am I** (viewpoint 7). Can the screen answer *Where am I? What next? How do I leave?*
   An in-screen "Back" button, a multi-step flow with no step indicator, a blank empty state, or a
   silent wait is a finding.
10. **The console.** Uncaught errors and failed requests during all of the above are findings,
    whatever they look like on screen.

## 3. Check the code

Read the files from step 1 for what is decidable statically. These searches find candidates; each
hit is read before it becomes a finding (an `outline: none` with a `:focus-visible` ring beside it
is fine). Quote the globs — `--include='*.vue'` — and skip `node_modules` and build output: an
unquoted `--include=*.vue` is expanded by zsh and the search fails before it runs.

| looking for | candidate search | viewpoint |
|---|---|---|
| "OK" / "Yes" buttons, bare "Submit" | `grep -rnE '>(OK\|Yes\|No\|Submit\|はい\|いいえ)<' <ui dirs>` and the i18n files | 3 |
| negative setting labels | labels or i18n strings containing `Disable`, `Don't`, `Hide`, `Turn off`, `しない`, `無効`, `非表示` | 3 |
| a checkbox for one yes/no question; a switch that only applies on Save | the switch / checkbox components and where their value is saved | 3 |
| placeholder used as a label | inputs with a `placeholder` and no `<label>`, `aria-label` or `aria-labelledby` | 3 |
| icon-only buttons without a name | buttons whose only child is an icon or `<svg>`, with no `aria-label` | 2, 6 |
| confirmation on routine actions | `confirm(`, dialog components opened before saves or edits | 4 |
| paste blocked, password never shown | `onPaste` / `@paste` / `onpaste` with `preventDefault`, a password field with no visibility toggle, a second email field | 8 |
| in-screen Back | `history.back`, `router.back`, `navigate(-1)`, buttons labelled "Back" / `戻る` | 7 |
| removed focus outline | `outline: none` / `outline: 0` / `focus:outline-none` without a replacement focus style | 6 |
| one-off copies of shared parts | a button or input styled inline instead of using the shared component | 1 |

If the repository lints with eslint-plugin-jsx-a11y or eslint-plugin-vuejs-accessibility, run the
lint and fold its output in as evidence.

## 4. Report

One report, in this order:

- **Screens** — each with its route, the state it was checked in, and its screenshots.
- **Findings by viewpoint** (1 to 8), each with:
  - **severity** — *blocks* (someone cannot finish the task: a keyboard trap, lost input, an
    unreadable control), *hurts* (it slows or misleads), *polish*;
  - **where** — screen and screenshot, or `file:line`;
  - **evidence** — what you saw or ran;
  - **the smallest fix**, in the screen's own words ("Save" on all three screens), not "improve the
    labels".
- **The checklist** from `docs/ui-design.md`, each line marked passed, failed (with the finding)
  or **not checked** (with why).
- **Not checked** — what could not be exercised (no browser tool, a state you could not reach, a
  real device) so nobody reads silence as a pass.

## 5. Propose rules for what repeats

A finding that appears twice — two screens, or a second time across reviews — should become a rule
so it is checked every time instead of asked for again:

- **A `CLAUDE.md` line** from the screen-rules block in `docs/ui-design.md`, if the project's
  `CLAUDE.md` does not already have it. Quote the line to add and the findings it would have
  prevented.
- **A lint rule** when a machine can decide it (an unnamed button, a missing label, a missing alt):
  the a11y plugin and the rule name.

Propose them; do not write them. Changing a project's rules is the user's call.

## From `/godmode`

When `/godmode` runs this for a change that touches what a user sees:

- Run steps 1 to 4 on the changed screens before the PR opens, and put the report in the PR under
  Verification, with the screenshots.
- *blocks* and *hurts* findings in the change's own screens are fixed in the PR before it opens; a
  finding in a screen the change did not touch is recorded, not fixed.
- The `[human]` item for how the UI looks stays. The report is what the human checks against: list
  the screenshots and the checklist lines marked **not checked**.
