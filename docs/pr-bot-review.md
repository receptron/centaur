# Triaging PR bot reviews

Every skill that triages bot comments (`/godmode`, `/pr-babysit`, `/pr-merge-tidy`, `/pr-quality-sweep`, `/dep-upgrade-safe`) follows this: the loop
below, and the principles after it.

## The loop, after every push

1. **Wait for the reviews of THIS head.** Bots run asynchronously, so comments read right after a
   push are about the previous commit. Wait for any review workflow run whose `headSha` is the head
   you pushed (`gh run list --branch <branch> --json name,headSha,status`), then allow a short grace
   period for the GitHub Apps that post without a workflow run. A docs-only PR skips this step, and
   nothing waits for CodeRabbit (see below).
2. **Collect all three surfaces before fixing anything** — `gh pr view` shows only some of them:

   ```bash
   gh api repos/<owner>/<repo>/issues/<N>/comments --paginate   # top-level comments
   gh api repos/<owner>/<repo>/pulls/<N>/comments --paginate    # inline review threads
   gh api repos/<owner>/<repo>/pulls/<N>/reviews --paginate     # review bodies and states
   ```

   Keep what bots posted after the previous push (`created_at` / `submitted_at`). Reacting to the
   first bot that lands gives a push per bot, and each push restarts every bot's review.
3. **Triage, fix in one commit, push, and go back to step 1.** A comment that lands after you pushed
   belongs to the next pass; do not amend mid-pass.
4. **A bot that did not review is not a bot that approved.** Record a rate-limited or missing bot as
   missing, not as clean.
5. **Stop** when a pass on an unchanged head brings nothing new to fix.

## Principles

Triage **every** bot reviewer, not just the first one — CodeRabbit (`coderabbitai[bot]`), Sourcery
(`sourcery-ai[bot]`), Codex, plus project-specific reviewers like Socket Security.

- MUST NOT blindly apply suggestions — verify each against the actual codebase; bots disagree, so
  pick the right answer rather than satisfying both mechanically.
- Classify each comment: actionable fix (apply + add tests), valid nitpick (fix if cheap, else note
  as intentional), false positive / outdated (verify and skip with reason), rate-limited (note;
  re-check later).
- MUST commit fixes as `fix: address <bot-name> review comments` (name the specific bot), batched
  into one commit when possible.
- MUST post a follow-up PR comment summarizing what was addressed vs. deliberately skipped, so the
  human reviewer doesn't re-walk the bot threads.

## Don't block on bots — and for docs-only PRs, don't wait at all

- **NEVER wait for CodeRabbit.** It finishes long after the other checks, and its findings on an
  already-finished PR are advisory. Triage whatever it has already posted; never hold a merge for it
  to show up. This applies to every PR, docs or code.
- **A documentation-only PR MUST NOT wait for CI or for any bot** before merging. No source file
  changed, so lint / build / typecheck / tests have nothing to say that reading the diff did not.
  "Docs-only" means the diff touches **only** `docs/`, `*.md`, or images — anything under `src/` /
  `server/` / `common/` / `test/`, or `package.json`, or a workflow, is NOT docs-only however small.
  Neither is Markdown an agent follows as instructions — `CLAUDE.md`, `AGENTS.md`, rule files, any
  `SKILL.md`, and any doc a rule or skill sends the agent to (for Centaur itself: everything under
  `rules/`, `skills/` and `docs/`, this file included): changing it changes behaviour.
- A bot comment that lands anyway and is **actually correct** SHOULD still be fixed — merging fast is
  not a reason to knowingly ship a false statement. Fix it, push, merge; do not re-wait.
- These two cases override "wait until every bot signs off and CI is green". Everywhere else the loop
  above applies.
