# Centaur — git safety

- NEVER run `git commit`, `push`, `merge`, `rebase`, or similar without explicit user permission. Read-only operations (`git status`, `git diff`, `git log`) MAY be run freely
- MUST **check the current branch** before making changes; if it differs from expected, ask the user which to use
- MUST **create a feature branch** before starting implementation work — and MUST `git fetch` first, checking `git log HEAD..origin/<default-branch>`. Branch only from an up-to-date base: work built on a stale mainline has to be relocated wholesale. "The repo looked fine when I read it" is not evidence — the working copy can be stale
- NEVER push directly to the default branch — MUST open a PR, and MUST confirm the target branch first
- NEVER use `git add .` or `git add <directory>` — add files individually
- NEVER delete untracked files
- NEVER use `git rebase`. MUST merge PRs with a merge commit (`--merge`) — NEVER squash
- NEVER `git push --force`. `--force-with-lease` is permitted only on a feature branch you just pushed yourself, after a local `git commit --amend` or similar — it aborts safely if anyone else pushed. NEVER force-push, any variant, to the default branch or a shared branch
- MUST use commit prefixes: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`
- SHOULD commit after each meaningful change
- "create a PR" MUST be read as CREATE a pull request, not merge it
