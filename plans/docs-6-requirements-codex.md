# docs: requirements up front, Codex recommended, shared Codex CLI know-how (#6)

## Decisions

- **One requirements table, in four places:** the home page, Getting started, README and
  README.ja.
  - required: Claude Code with a Claude account, and `gh` with a GitHub repository;
  - recommended: the Codex CLI with a ChatGPT/OpenAI account.

  The table says what is weaker without Codex: the reviewer is then a Claude subagent, independent
  of the author but sharing the model's blind spots.
- **Codex moves from "optional" to "recommended"** everywhere: getting started, README, FAQ. The
  product is pitched as a human, Claude and Codex, and its two-model check needs Codex.
- **`docs/codex-cli.md` collects the Codex CLI traps.** It covers:
  - the call shape that does not hang (`< /dev/null`, `timeout`, background runs, `err.txt`);
  - the sandbox network flag;
  - proving the sandbox can run things;
  - the silent failures: outside a trusted git directory → `--skip-git-repo-check`; a refused
    model; deletions refused by policy; one review per working tree; a verdict that was not
    posted.

  `codex-cross-review`, `codex-local-review` and `/godmode` point at it through
  `${CLAUDE_PLUGIN_ROOT}/docs/codex-cli.md`, so it is read even when setup has not copied the docs.
  `--skip-git-repo-check` was missing from every skill until now.
- **The skills state requirements.**
  - `/godmode` gains a Requirements section and says which reviewer a run uses.
  - `codex-cross-review` and `codex-local-review` name Claude Code alongside the Codex CLI.

## Verify

- `claude plugin validate .`, `node scripts/check-rules.mjs`, and `yarn build` in `site/`.
- A sweep for "optional"/「任意」 next to Codex finds nothing.
