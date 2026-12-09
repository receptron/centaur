# Quality

Maintained by [ever-better](https://github.com/isamu/ever-better). Numbers are rendered from
`.ever-better/state.json`; edits outside the notes block are overwritten on the next run.

- Phase: **drain**
- Frozen: 2026-12-09T04:30:48.568Z
- Open violations: **0**
- Rules improved since the ceiling: **0**
- Everything is at or below its ceiling.

## Worklist

Top to bottom. An unattended run works this list and nothing else.

- [x] **P0 diagnose** — taken 2026-12-09T04:31:40.921Z
- [ ] **P1 bootstrap** — 4 gap(s) still open
- [x] **P2 freeze** — frozen 2026-12-09T04:30:48.568Z
- [x] **P3 drain** — backlog empty
- [ ] **P4 tighten** — add the next rule tier, then freeze and drain again
- [ ] **P5 duplication and dead code** — report-only scans; extraction is judgment, not a threshold

## Ratchet

Ceiling is the count at the last freeze. It may fall and must never rise.

No rule violations recorded yet. Run `ever-better freeze`.

## Other counters

| Counter | Ceiling | Now |
| --- | ---: | ---: |
| eslint:warnings | 0 | 0 |

## Outstanding

### bootstrap

- [ ] **No TypeScript** — Types are the cheapest rule set there is, and the type-aware lint tier cannot run without them. `ever-better migrate --all` converts the repo and prices the type errors.
- [ ] **No formatter** — Formatting must land before linting starts, or the first drain PR is a diff nobody can read.
- [ ] **Nothing would notice a committed credential** — The one check with no baseline: a leaked key is already public, so it gates from the first run. GitHub's own push protection is a repository setting and cannot be seen from here, so ignore this if that is on.
- [ ] **Missing package scripts: format, build, typecheck** — CI runs scripts, not commands. A gate with no script behind it cannot be enforced.

### drain

- [ ] **No CLAUDE.md / AGENTS.md** — Draining is done by agents. Rules that live only in your head produce a different fix every session.

### tighten

- [ ] **No dead-code detection** — knip reports unused exports and files. Report-only at first; a counter later.

### split

- [ ] **No duplication detection** — jscpd is what turns 'this feels repetitive' into a number that can only go down.

### review

- [ ] **CI does not run on macos, windows** — Path handling and file watching break per platform, and only per platform.

## Notes

<!-- ever-better:notes:start -->
_Anything written between these markers survives a re-render._
<!-- ever-better:notes:end -->
