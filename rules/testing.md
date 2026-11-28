# Centaur — testing

- SHOULD use the platform's native runner by default (for Node.js, `node:test` and `node:assert`); if the project already uses another runner (vitest, jest, pytest…), MUST follow the existing one
- MUST mock external APIs — tests MUST run without API keys
- Unit-test pattern checklist, golden tests, and the **designing-for-testability** rules → `~/.claude/centaur/docs/testing.md`. MUST read before writing or refactoring tests
- A generated-input suite too slow for every PR MAY run on a schedule instead — but only with a **named route for failures** (an issue filed automatically, or a person it stops) and a **printed seed**. Without the first it is a red job everyone learns to ignore; without the second "it failed last night" is unreproducible
- Cross-platform CI (Linux/Windows/macOS matrix, path and URL portability) → `~/.claude/centaur/docs/cross-platform-ci.md`; Windows-only traps → `~/.claude/centaur/docs/windows-gotchas.md`. MUST read before debugging a Windows failure
- PR CI (push → last required check) SHOULD finish in **under 10 minutes**. When it doesn't, measure the critical path, then split: lint/typecheck/build once, shard the tests, run the slow platform test-only on PRs with the wide run daily, skip docs-only changes inside the job (never `paths-ignore` on a required check) → `~/.claude/centaur/docs/cross-platform-ci.md`
