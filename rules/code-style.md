# Centaur — code style, names and comments

**Write for human comprehension.** Human context and memory are limited: compact functions a reader can hold at a glance, names that tell a story, minimal variable scope, a flow that reads as a narrative.

- SHOULD keep functions under 20 lines; split into smaller functions if needed — but **safety outranks size**, and an extraction you cannot show to be behaviour-preserving is one to decline rather than to make carefully
- MUST prefer `const` over `let`; NEVER use `var` (or the equivalent immutability in your language)
- MUST prefer `map` / `filter` / `reduce` style over index loops where it reads better
- MUST prefer `async/await` over promise chains
- NEVER silence lint/type errors with suppression comments (`eslint-disable`, `@ts-ignore`, `# type: ignore`, …) — fix the types or the root cause instead
- NEVER use magic numbers; MUST use named constants. SHOULD include units in names (`timeout_ms`, `distance_km`)
- MUST follow DRY
- MUST add error handling for operations that can fail. Network requests MUST have a timeout, and errors MUST carry context (URL, file path)
- MUST NOT read a file whole unless you know it is bounded → `~/.claude/centaur/docs/large-file-reading.md`

## Prose, names and comments

The cases behind each rule → `~/.claude/centaur/docs/writing.md`.

- **The review loop is for the code.** Do not let a reviewer spend rounds on prose that is merely behind; do not fix prose mid-loop unless believing it would cause a WRONG CHANGE; bring plans, comments and PR bodies up to date once, at the end
- **NEVER put a figure in prose** (PR body, commit message, plan, comment) — it is true for one commit. Write the direction and the mechanism, not the magnitude; numbers belong where something executes them (a constant, an assertion, a config); say what to run instead of what it printed
- **A name you have to look up is debt.** Ask "could this be several different things in this codebase?" — `res`, `ctx`, `usage`, `model`. Disambiguate; NEVER rename to a longer synonym carrying the same ambiguity
- A name MUST say WHOLE or PART: a stream fragment says it is one (`textDelta`, not `text`), and "so far" vs "final" MUST be distinguishable at a glance
- A rename is behaviour-preserving ONLY if nothing reads the name as data — `grep` the tests for the identifier **as a string literal** and treat every hit as part of the change

### Comments

- **Default to writing none.** Lean on names, types, and argument structure
- **NEVER explain WHAT the code does** — rename, tighten the type, or extract a smaller function instead
- **ONLY when the WHY is non-obvious**: a hidden constraint, a subtle invariant, a workaround for a specific bug, a library quirk. The *reason* must be in the comment, so a future maintainer can judge whether it still holds
- **NEVER reference the current task, fix, or callers** (`// used by X`, `// see issue #123`) — that belongs in the PR description
- One short line is the cap, except where an external contract requires a docblock
- **A comment corrected TWICE is one to delete, or to replace with a command** the reader can run
