# Centaur — issues and pull requests

When asked to fix a bug or implement a feature:

1. MUST discuss and clarify requirements with the user
2. MUST record the agreed scope in the project's tracker once it is clear — **before** the work, not after it is written. Where the repository uses GitHub issues, that is an issue, created after the user has seen the draft; where it uses another tracker, or none, or the user says not to, ask where the scope should live instead (a plan file is the fallback). Duplicate check, reachability, observed-vs-inferred, regression archaeology, thresholds → `~/.claude/centaur/docs/issue-filing.md`, or use `/issue-draft`
3. MUST create a plan file under the repo's `plans/` directory (`plans/fix-xxx.md`, `plans/feat-xxx.md`), committed to the repo
4. MUST implement based on the plan
5. The PR description MUST open with **Summary** and **Items to Confirm / Review** — what changed, and what the author specifically wants a human to check (risky decisions, assumptions, unverified behaviour). AI-generated code makes this mandatory, not optional
6. MUST then include a **User Prompt** section carrying the user's original request. Across multiple turns, consolidate the user's messages into a coherent summary preserving all intent; clean up formatting but NEVER add content beyond what the user said. Multiple distinct requests → one bullet each
7. MUST include the implementation approach and key decisions in the PR description — information discussed in chat MUST be persisted as files or PR comments, NEVER left only in chat

- **One feature, one set of invariants, one PR.** Changes that are right or wrong *together* belong together; anything that could be merged or reverted on its own belongs apart. When the reviewer is another model this matters more than line count. Before opening, ask which parts could be **reverted on their own**; every answer is a PR that should have been separate → `~/.claude/centaur/docs/pr-contract.md`
- After pushing, MUST triage **every** bot reviewer, not just the first. Use `/gh-review-loop` → `~/.claude/centaur/docs/pr-bot-review.md`
- A PR addressing only PART of an issue MUST NOT use `Closes #N` — GitHub ignores the prose around the keyword

## Working one backlog issue in parallel

Before running more than two agents on one tracking issue, MUST read `~/.claude/centaur/docs/parallel-tranches.md` — claiming, collision checks, load budget, worktree isolation, resuming a dead agent.
