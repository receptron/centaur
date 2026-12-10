# Debugging methodology

Referenced from CLAUDE.md → Debugging Approach. Read before a non-trivial bug hunt (a symptom with several possible causes, a bug that repeats across call sites, a retry mechanism, a per-branch repro, or judging another repo's state).

## Is the report real?

Settle this BEFORE designing anything, in this order, and record the answer:

1. Does it **reproduce**? A repro you can run is the only cheap evidence — everything below is what you fall back to when there isn't one.
2. If it does not reproduce, is the line **reachable**? Grep the **producer** of the input, not only the handler, and name the caller that supplies it. A correct diagnosis of an unreachable path still costs a full PR and a reviewer's day (cases → [`issue-filing.md`](issue-filing.md)).
3. Is the behaviour actually **wrong**, or only different from what the report expected? A deliberate asymmetry, a documented limitation, a stale expectation, and a test asserting yesterday's contract all look exactly like bugs from the outside.

- Findings phrased as **shape** — "possible race", "may be null", "unbounded loop" — are claims about how the code looks, not about what production does. Bot reviews and your own skim both produce these in volume. MUST convert each into a concrete chain (entry point → caller → input value) or classify it as not established.
- A failing test proves a disagreement between test and code, not that the **code** is the wrong half. MUST check the test's own assumption before editing source.
- **Symptom first, the reporter's diagnosis after.** Their suspected cause is a hypothesis, not evidence: read it first and the search anchors on their file, their line, their theory, so the real cause has to overcome that head start. The answer-check afterwards is not a formality — the reporter knows what they were doing and what they expected, the half you cannot reconstruct, and each wrong guess marks a place where the product misled a real person. Report that place too, as a defect of its own when it is one.
- When the issue is real but the reported CAUSE is wrong, MUST say both. Fixing the reported cause closes the report and leaves the bug live.
- "Not reproducible" / "unreachable" is a **result**, and MUST be reported with what was checked and what could not be — never dropped silently, or the next person re-runs the same investigation from zero.

## From a reproduced bug to its cause

Reading code to build a theory before there is a way to test it is the failure this section
prevents. The order is: a loop, a smaller repro, several hypotheses, one probe per prediction.

- **A loop that goes red comes first.** MUST NOT form a hypothesis until there is ONE command that
  has already been run and that (a) drives the real code path, (b) asserts the symptom the report
  describes — not "did not crash", and not a different failure that happens to be nearby, (c) gives
  a verdict you can trust — the same one every run for a deterministic bug, a measured baseline
  rate for a flaky one (below), and (d) is quick enough to re-run after every change,
  ideally seconds. Build it at the cheapest seam that still reaches the bug: a failing test, a
  script against the running server, a CLI run diffed against a known-good output, a headless
  browser script, a captured request replayed in isolation, or old and new versions run side by
  side. When the bug arrived between two known states, `git bisect run` drives that command across
  revisions — the speed requirement is for one run of the command, not for the whole bisect.
  - A flaky bug needs a reproduction RATE, not a clean repro: loop it, add load, narrow the timing
    window until it fails often enough to debug against. Then run the same batch several times and
    record the failure rate and how far it varies between batches — that is the baseline. A change
    counts only when its rate falls outside that spread; a rate inside it is no result, so run more
    batches or raise the rate rather than read it.
  - If no loop can be built, MUST say what was tried and ask for what would make one possible
    (access to the environment that shows it, a captured log or payload, temporary instrumentation)
    — not proceed on a guess.
- **Then make it small.** Remove inputs, callers, config and steps one at a time, re-running the loop
  after each, until every remaining part is needed for it to go red. Each part removed is one less
  suspect, and the minimal repro is what becomes the regression test. Keep the reported input
  verbatim as a separate case (see *Shaping the fix*).
- **Several hypotheses, ranked, each falsifiable.** Write down several candidate causes before
  testing any — the first plausible one anchors everything after it. Each MUST state its
  prediction: "if X is the cause, changing Y makes the failure go away" (or "changing Z makes it
  worse"). A cause with no prediction is not a hypothesis yet. Show the ranked list to the user when
  they are present: they often know which one was just deployed, or already ruled out.
- **One probe per prediction, one variable at a time.** A debugger breakpoint beats ten log lines;
  logs go at the boundaries that tell the hypotheses apart, never "log everything and grep". Tag
  every temporary log with a unique marker (`[dbg-4f2a]`) so `grep` finds all of them before the
  commit — untagged debug output ships.
- **A performance regression is measured, not logged.** Take a baseline with the same harness
  first, then bisect or change one thing at a time against it.
- **A red that was forced is checked.** When the loop only went red after editing code or a
  fixture, diff against a clean copy to confirm the edit actually landed before trusting the red
  (`/mutation-check` carries the traps).
- **Close the loop.** After the fix: the original, unminimised loop is green, the regression test
  fails without the fix and passes with it, no tagged log remains, and the commit or PR names the
  hypothesis that turned out to be right — so the next person starts from the cause, not the
  symptom.

## Shaping the fix

- Before writing it, MUST answer: which layer **owns** this rule, what other inputs reach the same branch, and what would have to be true for this to be the only affected site. The call-site sweep below is the mechanical half of that question; this is the design half.
- Prefer moving the rule into **one pure function** over patching N call sites: the fix then has a name, a signature, and a place its tests can reach without booting the app. Purity boundaries and dependency injection → [`testing.md`](testing.md).
- MUST pin the originally reported input **verbatim** as one of the cases, so the report stays answerable months later.
- The abnormal side gets the attention, but the side that breaks silently is the **normal** one — a fix almost always adds a rejection or a normalisation. MUST test that previously-valid inputs still pass, not only that the bad input is now caught.
- MUST cover the abnormal side with inputs the caller can actually produce (a truncated file, an empty array from an API that "always" returns one, `undefined` from an optional field), not only types that could never arrive.

## Bug-hunt rules

- When one error symptom has MULTIPLE root causes (a "bug family"), MUST map every case into a matrix (symptom × layer × platform / layout / config) and fix + regression-test EACH case — never patch only the one that happened to reproduce, leaving the siblings live. Keep the matrix as a committed doc so the cases can't silently regress.
- A bug found at ONE call site is a report about a RULE, not about that line. NEVER fix only the site that surfaced. MUST first sweep the whole codebase for every place the same rule is decided — grep the operation, not the symptom (path joins, separator handling, encoding/escaping, timezone/date math, ID normalisation, comparison + sort keys, unit conversion, retry/timeout policy, permission checks) — then classify each hit as: (a) same bug → fix, (b) same rule already hand-rolled correctly → candidate to absorb, (c) deliberately different → leave, with the reason recorded. MUST then ask explicitly: **can this rule become ONE shared function?** If yes, extract it and route the call sites through it instead of repeating the fix. Two or more hand-rolled copies of the rule is proof the helper was already needed.
  - MUST report the sweep with counts before choosing scope (N sites found / M actually broken / K must-not-touch), so widening vs. staging the change is the user's call, not an assumption.
  - The classification matters as much as the fix: sites that look identical but are host-internal (containment checks, comparisons against a host-shaped value) MUST be left alone — "normalise everything the grep matched" trades one bug for another.
- When adding a retry / auto-recovery / replay mechanism, MUST adversarially review it (a dedicated review pass or sub-agent) for the classic failure modes BEFORE shipping: double-execution of side effects on replay, abort/cancel handling during any wait, and over-broad error matching that triggers false-positive retries.
- When a bug reproduces DETERMINISTICALLY on one branch/commit but not another (e.g. works on `main`, breaks on a feature branch), the cause is in the code path that branch changed — NOT the environment. MUST bisect to the differing code path and REPRODUCE the actual failure in isolation (a minimal script hitting that path) BEFORE proposing environmental explanations (build/Vite cache, `node_modules`, package versions). Do not offer cache/reinstall theories for a deterministic per-branch repro.
- Before judging ANOTHER repository's state (is this implemented? does this API exist?), MUST `git fetch` and read against `origin/<default-branch>` — never the local working copy, which may sit on a stale branch dozens of commits behind. "grep found nothing" means "not in the commit I am looking at", NOT "not implemented".
- MUST NOT take an error string, status label, or log line at face value when it is the only evidence. Get the primary value first (the actual variable, API return, or stored record). A message that lumps distinct states together — e.g. reporting a dismissed permission prompt as "denied" — sends the diagnosis hunting for something that was never there.
