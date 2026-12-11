---
name: ui-review
description: Check screens against the UI design principles before a human looks at them — name the least-informed person the screens are for and judge as them; open the running app and drive each screen (a three-second look, Tab through to the end, trigger an error, press the main action, enlarge the text), walking a screen that changes while used — a tutorial, wizard, exercise or game — state by state, read the screen code for what is checkable statically, and report findings under eight viewpoints (consistency, understandable without reading, words and switches, feedback and errors, layout, accessibility, wayfinding, not making users work or lose input), each with a screenshot or file:line as evidence and the smallest fix. Proposes a CLAUDE.md screen rule or an a11y lint rule for any finding that repeats. Report only; it does not change the UI. Use when the user asks to review a screen, a UI, a design or a PR that changes what users see ("画面を確認して", "UI をレビューして", "is this screen usable"), or from /godmode when a change touches what a user sees.
argument-hint: "[URL | PR number | screen file or route — default: the screens the current branch changes]"
---

# /ui-review — is this screen usable without explanation?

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

**Name who the screens are for — the least-informed person among their intended users** — in one
line at the top of the report: a beginner mode's user, a customer rather than the operator, someone
who has never seen the product. Every judgement below is made as that person, not as you: you know
the domain and have read the code, so a label, a log line or a first step that is obvious to you is
evidence of nothing. If the product has a beginner or guided mode, that mode's user is the answer.

**Note whether the screen changes while it is used** — a tutorial, a guided exercise, a wizard, a
game, a live dashboard. If it does, step 11 below walks it, and the section *Screens that change as
the user works* in `docs/ui-design.md` applies.

## 2. Check them live

**Only against an instance nothing real depends on.** Drive a local or test instance with test
data and a test account — never production, a shared staging others are using, or the user's own
account, even when the argument is a URL. Before pressing any action or submitting any form, ask
what it does beyond this screen: sending a message or email, charging money, publishing,
deleting data that is not disposable test data, calling an external service. If it does, do not
press it: mark that check **not checked**, name the action, and check what can be checked without
firing it (its label, its confirmation, whether an undo is offered). A URL you cannot confirm is a
disposable instance gets the screenshot, word and Tab checks only.

Start the app the way the repository says (README, `package.json` scripts) and confirm the process
you are talking to is this checkout — something already answering on the port is not evidence.
Use whatever browser tool the session has (the Playwright MCP's `browser_*` tools, Claude in
Chrome, or a Playwright script). A tool that is listed may still fail to launch its browser — an
MCP server configured for another machine's browser path is common — so fall back to a Playwright
script (`chromium.launch()`, `page.keyboard.press("Tab")`, `page.evaluate`) before giving up.
With no working browser, say so, skip to section 3, and mark every live item **not checked**.

For each screen, in this order:

1. **Screenshots** at a desktop width and a phone width. Save them; they are the evidence.
2. **The three-second look** (viewpoint 2), as the person named in section 1 — on the first
   screen and on the first screen of each new state. From the screenshot alone, before reading any
   code, write down three things; a summary sentence that you could write is not the test:
   - **What that person reads.** Every word and figure visible, each marked *known* or *not
     known* to that person. Mark as not known: a domain or product term, an abbreviation, and a
     label of one or two words that does not name the thing it measures or acts on ("Set",
     "Inside", "Qty" — set what? inside what?). Each not-known word is a words finding
     (viewpoint 3), even when you understood it.
   - **What happened and what to do,** in that person's own words, using only the words marked
     known. If it cannot be said without a not-known word, that is a finding.
   - **The first press.** Which element is the most prominent on the screen (size, colour,
     position), and which one the task needs pressed first. If they differ, or the control is not
     next to the value it changes, that is a finding (viewpoints 2 and 5).
3. **Collect the words.** Take the accessibility snapshot (`browser_snapshot`) and list every
   button, link and setting label by its accessible name. Across all the screens, group the names
   that do the same thing: more than one word for one action is a consistency finding
   (viewpoint 1); "OK", "Yes", "Submit", a negative setting label, or an unnamed button is a words
   finding (viewpoints 3 and 6). Then read **every other word on screen** the same way — headings,
   display labels, status lines, values with units, and the data the screen shows (log lines,
   table cells): an abbreviation, an internal term, or a line whose meaning that person could not
   tell (an error or an intrusion that looks like any other row) is a words finding.
4. **Tab through to the end** (viewpoint 6). Press Tab repeatedly from the top, noting where focus
   lands each time. A control focus never reaches, a focus you cannot see, or a trap you cannot
   Tab out of is a finding.
5. **Press the main action** (viewpoint 4), within the rule at the top of this section. Something
   on screen must change right away. Then try
   to undo it. A confirmation dialog on a routine action is a finding; so is an irreversible action
   with serious consequences (lost work, a large cost) that has neither a confirmation nor an undo.
6. **Trigger an error** (viewpoints 4 and 8), within the same rule — a valid submission is a real
   submission. Submit empty, then submit a value in a different but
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
11. **Walk it as that person, state by state** — for a screen that changes while it is used.
    Play it from the first screen to the end (and through a second round or a retry, if it has
    one), and stop at **every change of state**. At each stop write one line from the screen
    alone: *what is happening, what do I do next, where exactly, and why.* A stop where any of the
    four is missing is a finding (viewpoint 7). At the same stops check the section *Screens that
    change as the user works* in `docs/ui-design.md`:
    - list the tabs, panels and controls present — **any that appeared, vanished or moved since
      the last stop is a finding**, even when hiding looks tidier (viewpoint 5 is not a licence
      to hide);
    - follow every pointer the screen gives ("check the logs") and confirm the thing is there;
    - press the main control of the *next* step too early: something must say what is missing;
    - after each of your actions, look for it in the screen's history or log;
    - **open and close every disclosure.** First list, at every stop, each control that makes an
      area appear or disappear — whatever it is called ("Open the code", "Details", a panel that
      shows on press, an editor that appears); a control that reveals something *is* a
      disclosure. For each: screenshot it open and note whether the area appeared directly below
      the trigger or somewhere else; whether the trigger's label or `aria-expanded` changed; press
      it again (does it close?); open it, then press a different control (does it close, or stay
      open beside the new task?). Record each as a row in the walk table; **every row that fails
      one of these is a finding** (viewpoints 5 and 7), not only a note in the table;
    - select something (a tab, a row), then let the data update: the selection must survive;
    - the state that demands action (an alarm, a deadline) must stand out by more than colour —
      and with `page.emulateMedia({ reducedMotion: 'reduce' })`, nothing keeps moving.
    Record the walk as a table — stop, the four answers, what changed — in the report.

## 3. Check the code

Read the files from section 1 for what is decidable statically. The searches below find
candidates; each hit is read before it becomes a finding (an `outline: none` with a
`:focus-visible` ring beside it is fine). They are POSIX extended regular expressions, so they
work with the BSD `grep` on macOS as well as GNU `grep`. Quote the globs: an unquoted
`--include=*.vue` is expanded by zsh and the search fails before it runs.

```bash
UI=(src)   # the directories that hold the screens
X=(--exclude-dir=node_modules --exclude-dir=dist --exclude-dir=build)   # arrays: zsh does not word-split a plain $X
# 3: "OK" / "Yes" / bare "Submit" buttons, in markup and in i18n values
grep -rnE '>[[:space:]]*(OK|Yes|No|Submit|はい|いいえ)[[:space:]]*<' "${UI[@]}" "${X[@]}" --include='*.vue' --include='*.tsx' --include='*.jsx' --include='*.html'
grep -rnE "[:=][[:space:]]*[\"']?(OK|Yes|No|Submit|はい|いいえ)[\"']?[[:space:]]*,?$" "${UI[@]}" "${X[@]}" --include='*.ts' --include='*.js' --include='*.json' --include='*.yaml'
# 3: negative setting labels
grep -rnE "(Disable|Don't|Do not|Hide|Turn off|無効|非表示|ない[\"'<])" "${UI[@]}" "${X[@]}" --include='*.vue' --include='*.tsx' --include='*.ts' --include='*.json'
# 4: confirmation dialogs (then check which actions open them)
grep -rnE '\bconfirm\(' "${UI[@]}" "${X[@]}" --include='*.vue' --include='*.ts' --include='*.tsx'
# 7: in-screen Back
grep -rnE 'history\.back|router\.back|navigate\(-1\)|>[[:space:]]*(Back|戻る)[[:space:]]*<' "${UI[@]}" "${X[@]}" --include='*.vue' --include='*.ts' --include='*.tsx'
# 8: paste blocked
grep -rnE 'onPaste|@paste|onpaste' "${UI[@]}" "${X[@]}" --include='*.vue' --include='*.tsx' --include='*.jsx'
# 6: removed focus outline (read each: is there a replacement focus style?)
grep -rnE 'outline:[[:space:]]*(none|0)|focus:outline-none' "${UI[@]}" "${X[@]}" --include='*.vue' --include='*.css' --include='*.scss' --include='*.tsx'
```

What no search finds reliably is read in the components instead:

| looking for | where to read | viewpoint |
|---|---|---|
| a checkbox for one yes/no question; a switch that only applies on Save | the switch / checkbox components and where their value is saved | 3 |
| placeholder used as a label | inputs with a `placeholder` and no `<label>`, `aria-label` or `aria-labelledby` | 3 |
| icon-only buttons without a name | buttons whose only child is an icon or `<svg>`, with no `aria-label` | 2, 6 |
| a password field with no visibility toggle; a second email field | the login and sign-up forms | 8 |
| one-off copies of shared parts | a button or input styled inline instead of using the shared component | 1 |

If the repository lints with eslint-plugin-jsx-a11y or eslint-plugin-vuejs-accessibility, run the
lint and fold its output in as evidence.

## 4. Report

One report, in this order:

- **The head** — the commit the screens were checked on, so a later push can be seen to make the
  report stale.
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

- Run the whole procedure — sections 1 to 4, including every live check in section 2 — on the
  changed screens before the PR opens — or, for `/godmode pr <n>`, before its review loop — and put
  the report in the PR under Verification, with the screenshots it took. A check that could not
  run is listed as **not checked**, never left out; with no working browser, say that no
  screenshots could be taken instead of leaving them out silently.
- A later push that changes UI files makes the report stale: run it again on the screens that push
  touched, so the report in the PR names the head that will merge.
- Fix the *blocks* and *hurts* findings that the change introduced or that its own new behaviour
  needs. A finding that was already there before the change — on a touched screen or not — is
  recorded in the report, not fixed: it is outside the issue's scope.
- The `[human]` item for how the UI looks stays. The report is what the human checks against: list
  the screenshots and the checklist lines marked **not checked**.
