# gatecrasher: holding a change against the app's written access policy

[gatecrasher](https://github.com/receptron/gatecrasher) keeps an application's intended
authorization in the repository — `.gatecrasher/model.json` (roles, entities, ownership),
`surface.json` (every entry point and the role × entity × action **cells** it performs) and
`policy.json` (each cell's decision: `allow`, `deny`, `conditional` or `undecided`) — and judges a
change against it. Centaur uses it when it is there and changes nothing when it is not, the same way
it treats Codex.

Without it, `/godmode` has nothing to hold an auth or permission change against, so it stops on
every one. With it, the gatecrasher plugin and Node 24+, it stops only when access widens or the change cannot be shown to keep the
policy.

## What is available

Check all three, quietly, at the start of the phase that needs them:

| check | how |
|---|---|
| the repository has a policy | `.gatecrasher/` exists at the repository root |
| the plugin is installed | `/gatecrasher:review` is among the skills this session can invoke |
| Node is new enough for the CLI | `node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 24 ? 0 : 1)'` exits 0 |

The CLI, when Centaur calls it directly, is `npx -y gatecrasher@0.1 <command>`, pinned to the minor
because a 0.x CLI may change between minors. It is published to npm even where gatecrasher's own
README says otherwise; `npm view gatecrasher version` is the check. Run it in the target repository. Inside a checkout of
gatecrasher itself, `npx` resolves the local, unbuilt package and fails with
`gatecrasher: command not found` — run it from a copy instead.

| command | exit codes |
|---|---|
| `validate` | `0` valid (warnings, such as an `undecided` cell, do not fail); `1` an error — or a warning too, with `--strict` |
| `cells --base origin/<base> --json --fail-on-uncovered` | `0` every changed file that can define an entry point is mapped; `2` one is not (`uncoveredFiles`). `--files <path> ...` takes the paths directly instead of `--base` |

`<base>` is the branch the change will merge into: for an open PR its `baseRefName`
(`gh pr view <PR> --json baseRefName -q .baseRefName`), which is not always the default branch;
before a PR exists, the branch this one was cut from.

`cells` prints `entries` (the entry points the change touches), `cells` (every role's cell for them,
with its decision), `effects` (indirect operations) and `uncoveredFiles`.

## In `/godmode`: the three cases

Run this on **every** change in a repository that has `.gatecrasher/`, not only on changes that
look auth-related: a shared helper, a serializer or a query builder can change who reaches what
without mentioning auth. It runs twice: in Phase 5 on the branch, to catch a problem before the
PR opens, and in Phase 7 on the PR itself — `/godmode pr <n>` starts there — for the verdict that
counts.

**1. `.gatecrasher/` present, plugin installed, Node ≥ 24** — run `/gatecrasher:review`:

- **Phase 5, on the branch:** `/gatecrasher:review origin/<base>`, naming the base the branch was
  cut from. Always pass it: with no argument the skill compares against `origin/main`, which is
  wrong for a `master` default or a release branch.
- **Phase 7, on the PR:** `/gatecrasher:review <PR>`, which reads the PR's own `baseRefName`.

A verdict counts only when its base is the PR's `baseRefName` and its head is the sha that will
merge. The skill validates the documents, maps the diff to cells, checks policy changes for
widening, and judges each affected cell. Its reply leads with **blocking / not blocking**.

- **Not blocking**: the auth/permission part of **When to stop** does not apply. Record the verdict
  and the cells reviewed under Verification in the PR body. Secrets and billing still always stop.
- **Blocking**: each blocking finding is fixed in the PR (then reviewed again) or becomes an Item to
  Confirm marked `[human]`. A widened cell is always `[human]`, however it is explained.
- The verdict counts only for the sha it was given on. A push after it sends the change back for
  another `/gatecrasher:review`, as a push sends it back for another review round.

**2. `.gatecrasher/` present, but the plugin is missing or Node is older than 24** — stop as
`/godmode` always did for auth and permission changes. Attach what can run: `validate` and
`cells --json --fail-on-uncovered` output when Node ≥ 24, and in the stop report name what was
missing and the command that adds it (`/plugin install gatecrasher@gatecrasher`, or a newer Node).
Do not judge the cells in Centaur's place; that judgement is the plugin's.

**3. No `.gatecrasher/`** — stop as before for auth and permission changes, and add one line to the
stop report: `/gatecrasher:init` writes the app's intended access policy down once, after which
such changes are checked against it instead of stopping every time. Never run `init` for the user:
it asks them what the policy should be.

## What `/godmode` may change in `.gatecrasher/`

- **Mapping is allowed.** A new or moved entry point that performs cells the policy already decides
  is listed in `surface.json` in the same PR; `validate` and `/gatecrasher:review` check it.
- **Intent is not.** A new or changed decision in `policy.json`, a new role, a removed default, or an
  entry marked `inert` or `disabled` is the user's call: write it in the PR if the issue asked for
  it, and mark it `[human]`.
- `/gatecrasher:review` writes `.gatecrasher/findings/<date>-pr-<n>.json`. Commit it only when the
  repository already tracks files under `.gatecrasher/findings/`; otherwise leave it untracked and
  name it in the PR body.
