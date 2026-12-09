---
name: ci-speedup
description: Bring a repository's PR CI under 10 minutes, measured from push to the last required check, and keep merges from stalling behind the runner queue. Measure where the time goes first: queue time and run time, then the critical-path job and its slow steps. Then apply the fixes in order of cost and risk, and prove each one with before/after run data. Use when the user says "CI を速くして", "CI 遅い", "CI 高速化", "PR が CI 待ちで詰まる", or when a PR's checks take longer than 10 minutes.
argument-hint: "[owner/repo] — default: the current repository"
---

# /ci-speedup — PR CI under ten minutes, measured before and after

The rules and the reference workflows are in `${CLAUDE_PLUGIN_ROOT}/docs/cross-platform-ci.md` → *Keep PR CI
under 10 minutes*. Read it first. This skill is the procedure around it: what to measure, in what
order to change things, and how to prove each change helped.

## 1. Measure, and split queue time from run time

CI time is two numbers, and each one has its own fix. Never change a workflow on a guess.

Start with the script in this skill. It needs `gh` and `jq`.

```bash
bash "${CLAUDE_PLUGIN_ROOT}/skills/ci-speedup/scripts/ci-timing.sh" <owner/repo> <workflow-file> [count] [event]
```

It prints three tables:
- per run: queue, run and total time, plus the job that finished last;
- per job: median queue and run time;
- the runs that are **not finished yet**, with each one's age.

Read the last table every time. A job stuck in the queue for hours never completes, so the first two
tables never show it. A summary built from completed runs looks healthy at exactly the moment merges
are blocked.

For step-level detail inside a job, including composite actions, use
[ghaperf](https://github.com/suzuki-shunsuke/ghaperf) if it is installed. Without it, use the raw API:

```bash
# Last runs of each PR workflow: when each was created, started and finished
gh run list --workflow <file> --limit 20 --json databaseId,event,createdAt,startedAt,updatedAt,conclusion,headBranch
# Per job: queued (createdAt→startedAt) and ran (startedAt→completedAt)
gh run view <id> --json jobs --jq '.jobs[] | {name, startedAt, completedAt, conclusion}'
# Per step, for the job that finishes last
gh run view <id> --json jobs --jq '.jobs[] | select(.name=="<job>") | .steps[] | {name, startedAt, completedAt}'
```

Measure several runs and take the median and a high percentile (p75), not the best or worst one.
Queueing lives in the tail: a change can leave the median where it was and remove the hour-long
waits, and a median alone would call that change useless. Write down three numbers for the
slowest run in each workflow:
- **queue**: how long its jobs waited for a runner;
- **critical path**: the job that finishes last, and its slowest steps;
- **total**: push to the last required check.

GitHub's own view is **Insights → Actions → Performance metrics → Jobs**, filtered by runner
label: queue time and failure rate per job, with no script. Use it for a first look; use the script
for the run IDs a PR body cites.

**Count the jobs one push starts.** Hosted runners have a concurrent-job limit per account or
organisation, with a much lower one for macOS (`docs.github.com/en/actions/reference/limits`).
Every repository of the organisation draws on it. Past it, jobs wait, and the waits show up on
*every* runner type, including ubuntu jobs that used to start at once. Queue time rising on runners
you did not touch is a hint, not proof: the organisation's load moves from week to week on its own.
Check a control first, such as another repository of the same organisation over the same days. If
its queues rose too, the shared load changed; that does not clear your workflow, but it means the
rise cannot be pinned on it.

**Look for a small job in front of the slowest one.** A `changes` or `setup` job that the longest
job `needs:` makes that job queue twice: once for the small job, once for itself. On a busy day
the double wait can exceed the run. Fold the small job's check into the long job as a step.

Decide which number dominates:
- **Queue dominates.** Many open PRs, superseded heads still running, a scarce runner type (macOS
  on a public repo), or the organisation's concurrent-job limit. Fix the concurrency first
  (step 2). More sharding makes this worse. Taking a scarce runner type off PRs mostly shortens the
  tail, so judge it on the p75, not the median.
- **Run time dominates.** Shorten the critical path (steps 3 to 6). Only the job that finishes last
  is worth speeding up.

## 2. Cancel superseded runs, in EVERY workflow that runs on a PR

```yaml
concurrency:
  group: <workflow-name>-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
```

- Check each workflow file, including the ones that only call a reusable or third-party workflow
  (code scanning, quality scorers, coverage uploads). Those are the ones most often missed, and
  their upload jobs are the ones left queued for hours behind stale heads.
- Do not cancel push-to-main runs that publish something (coverage, badges, releases). The
  expression above keeps them.
- Give each workflow its own group name. Two workflows sharing a group cancel each other.
- Key the group on the PR, so pushes to one PR cancel each other and nothing else:
  `${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}`.
- Check every workflow that also runs on push to `main` (a Windows or "wide" workflow is the usual
  one). With `cancel-in-progress: true` instead of the expression above, each new commit on `main`
  cancels the previous one's run, and those commits never get a result. Count them:
  `gh run list --workflow <file> --branch main --status cancelled`.
- When the workflow calls a reusable workflow (`uses: owner/repo/.github/workflows/x.yml@sha`),
  put the block in the **calling** file. Read the called file with
  `gh api repos/<owner>/<repo>/contents/<path>?ref=<sha>`: if it declares its own `concurrency`
  with the same group, the two cancel each other or deadlock.
- The block cancels only runs started after it merges. Superseded runs already stuck have to be
  cancelled with `gh run cancel`. A run can get wedged on GitHub's side, with the run `queued` and
  a job `in_progress` for hours: then both cancel and `force-cancel` refuse, and only
  `gh run delete` removes it. Deleting is destructive, so ask the user before you do.
- **Prove it:** push two commits in quick succession to a test PR, then check that
  `gh run list --workflow <file> --branch <b>` shows the first run `cancelled`.

## 3. Take work off the PR path that doesn't need to block a merge

- **Coverage** runs on push to main only, not on PRs, if nothing on the PR is gated on it.
- **The wide matrix** (more OSes, older and newer runtimes) runs on push to main plus a daily
  schedule. It MUST have a named route for failures, such as an issue filed automatically.
  Recipe in the doc, §4.
- **Docs-only changes** are skipped inside the job, never with `paths-ignore` on a required check,
  because a skipped required check never reports and blocks the merge.
- **Moving a slow OS to main and a daily run helps when that OS is the critical path, or when its
  runners are the scarce ones PRs queue behind.** Re-measure the total after the move, not just that
  job, and compare the p75 as well as the median: moving a scarce runner off PRs can leave the
  median flat and still cut the long waits sharply. The daily run needs a failure route (see the
  guardrails); without one, the platform is no longer checked by anyone who reads the result.
- **Check the path filters of the other workflows** after moving a job off PRs. A smoke or
  integration workflow with a broad filter (`packages/**`) can quietly put the same runner type
  back on almost every PR.
- **With a merge queue, every required workflow needs `merge_group` in `on:`** besides
  `pull_request`, or the queued merge waits for a check that never reports. The in-job docs skip
  must still run and report on `merge_group`.

## 4. Run platform-independent checks once

Lint, typecheck and build go in one ubuntu job, apart from the tests, and never per OS. See the doc, §2.

## 5. Shard the tests on the critical path

See the doc, §3. When you introduce shards, MUST check that their union is exactly the file list of
one unsharded run. A shard that collects nothing is still green. Cap the shard count by the
runners you have: shards add queue time.

- **Shard only the job that finishes last.** Sharding a suite that was not on the critical path
  shortens that job and leaves the total where it was.
- **The matrix length and the `--shard=i/N` divisor must change together.** If only one changes,
  part of the suite never runs and every shard is green.
- **Vitest** shards by file, so one huge file caps the gain. Set the `blob` reporter in the config
  (the CLI flag replaces the console reporter, and shard logs go silent), merge with
  `vitest --merge-reports` in a final job (`if: ${{ !cancelled() }}`), and enforce coverage
  thresholds only on the merged report (`vitest.dev/guide/improving-performance`).
- **Playwright**: `workers: 1` in CI and parallelism from sharding, blob reports merged the same
  way (`playwright.dev/docs/test-sharding`). `--only-changed` is a heuristic that can miss tests;
  never let it replace the full run.
- **Inside one job, measure test-runner settings before keeping them.** `pool: 'threads'` and
  `isolate: false` are faster only when the suite has no shared module or global state; both have
  broken suites and slowed them down. Declaring `@vitest-environment node` on files that need no
  DOM is a safer saving. A global setup file runs in every worker: measure the suite with and
  without it.

## 6. Cache what installs and builds repeat

- `actions/setup-node` caches automatically only for npm (when `packageManager` says npm); yarn and
  pnpm still need `cache:`. When you cache `node_modules` yourself, set
  `package-manager-cache: false` so the same thing is not cached twice.
- Use setup-node's yarn cache on Linux and macOS for a small tree; for a large one, cache the built
  `node_modules` instead (the doc, §6). On Windows, restoring a large cache can cost more than the
  install it saves, and big caches evict others once the repository passes its cache quota:
  measure the restore step, not only the install.
- **Define each cache key once**, in a composite action or one `env:` value. Two jobs that spell the
  same key separately drift apart, and the hit rate falls without any error.
- A PR can restore caches saved on its base branch, but a cache it saves is visible only to that
  PR. Save the shared caches on push to `main`.
- The eslint cache needs `--cache-strategy content` and a key with the resolved Node version and
  the lockfile hash (the doc, §6). Expect a cold lint on the PRs right after a lockfile change on
  `main`. typescript-eslint does not recommend `--cache` with type-aware rules: a file whose
  imports changed can keep a stale pass. Keep it only if a full uncached lint still runs on `main`.
- Skip binary downloads a job does not use: `ELECTRON_SKIP_BINARY_DOWNLOAD=1` in jobs that never
  launch Electron, `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` where browsers are installed separately.
- Browser caches are a judgement call. Playwright advises against caching its browsers (restoring
  takes about as long as downloading); in practice a cache has cut a slow-download tail without
  moving the median, and a puppeteer cache has changed nothing measurable. Measure both ends.
- On Windows, cache `node_modules` directly, as the doc says. GitHub-hosted Windows images already
  ship with Defender's real-time scan off (`actions/runner-images`,
  `Configure-WindowsDefender.ps1`), so turning it off is for self-hosted runners; never in a
  `pull_request` workflow, which runs code the PR supplied.
- Check that the cache key includes the lockfile hash, and that later runs actually restore it:
  look for `Cache restored` in the logs.

## 7. Prove the result with the same measurement

- Re-run step 1 on the PR that made the change, and again on PRs after it merged.
- Report queue, critical path and total before and after, each with the run IDs it came from. For
  the total, give the median and the p75; the script prints both.
- Split before and after by whether each run's code contains the change, not by date: a PR's own
  runs before the merge already have it. Then compare against a control over the same days (another
  repository of the organisation, or a workflow the change did not touch). If the control moved the
  same way, the shared load changed, and the difference cannot be credited to or blamed on your
  change alone.
- Use enough runs for the tail to mean something; a few runs give a median and no p75 worth
  reading.
- Don't put the figures in prose that outlives the PR (the rule on figures in prose: a number is true for one commit). Commit the commands
  instead, so the next person can re-measure.

## Guardrails

- **Never make CI faster by checking less.** Do not drop a required check, a test, or a matrix leg
  someone depends on, and do not add blind retries. Dropping a matrix leg is the user's decision.
- **Prove the same checks still ran.** After a change, compare the test count, or the shard-union
  file list, with the run before it.
- **Pick at most three changes at a time, ranked by their effect on the bottleneck you measured.**
  When run time dominates, only time saved on the critical path counts. When queueing dominates, a
  job off the critical path can still matter: taking it off PRs frees runners the others wait for.
- **Don't let a change that cuts parallelism lengthen the critical path.** Measure it; don't argue it.
- **The first push of a brand-new branch is not a valid test of a path filter or skip.** There is
  no earlier commit to diff against, so test with a second push.
- **Label-triggered jobs need `labeled` and `unlabeled` in their `types:`.** Otherwise adding the
  label does nothing.
- **Every job gets `timeout-minutes`.** The default is six hours, and a hung job holds a runner and
  a concurrency slot all that time. A cap makes a hang fail fast; it does not fix the hang, so
  count how often it fires.
- **Every scheduled or main-only run needs a named route for failures**, such as an issue filed
  automatically. Moving a check off PRs without one means its failures go unread.

## Merge-gate hazards while CI is being changed

- A PR that conflicts with main gets no `pull_request` runs. Merge main into it first, then wait.
- A check renamed or moved to another workflow, while branch protection still requires the old name,
  never reports, and every PR blocks. Before renaming, read
  `gh api repos/{owner}/{repo}/branches/main/protection`, and update the required checks in the
  same change.
- Keep the shard count in the `env:` block and the `shard:` list in the matrix in step; a matrix
  cannot be computed from env.

## Output

One PR per independent change (concurrency, moving the wide run, sharding). Each PR body gives:
- the measured problem: which number dominated, and the run IDs it came from;
- the change;
- the proof: before/after run IDs, and cancellation or shard-union evidence where it applies.
