# feat #44 — /ci-speedup

## Goal

Ship the personal `ci-speedup` skill with what measurably worked, and what did not, in the CI
history of two real repositories and in current external sources.

## Approach

- Copied, with paths moved to `${CLAUDE_PLUGIN_ROOT}` (the doc is centaur's `docs/cross-platform-ci.md`,
  identical to the personal copy; the script is `skills/ci-speedup/scripts/ci-timing.sh`, run with `bash`).
- Additions, each from one of three read-only investigations (mulmoclaude's and mulmoterminal's
  workflow history with run data, and the web), with the evidence in the PR rather than in the prose:
  - measuring: GitHub's Actions performance metrics; the organisation-wide concurrent-job limit and
    its signature (queue rising on runners nobody touched); a small gating job doubling the longest
    job's queue;
  - concurrency: key the group on the PR number; a main-branch workflow that cancels its own runs
    leaves commits without a result;
  - off the PR path: moving a slow OS helps only when it is the critical path and the queue is not
    the limit; other workflows' path filters can bring the job back; `merge_group` for merge queues;
  - sharding: only the last job; matrix length and divisor together; Vitest blob reports and merged
    coverage; Playwright workers and sharding; measure test-runner settings before keeping them;
  - caching: setup-node auto-caches npm only; define each key once; PR caches are PR-scoped; the
    eslint cache's key and its type-aware caveat; skip unused binary downloads; browser caches
    measured at both ends;
  - guardrails: `timeout-minutes` everywhere, and a failure route for every run moved off PRs.
- Corrections to `docs/cross-platform-ci.md`: GitHub-hosted Windows images already have Defender's
  real-time scan off (turning it off is for self-hosted runners), and setup-node's automatic cache.
