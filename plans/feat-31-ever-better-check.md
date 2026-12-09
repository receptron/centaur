# Run ever-better check on centaur's own code (#31)

`ever-better diagnose` on centaur reported that CI never runs `ever-better check`. centaur ships
ever-better but did not hold its own code to it.

## Scope: minimal

- Root `package.json` (private): ESLint, `@eslint/js`, `globals`; scripts `ever-better`, `lint`, `test`.
- `eslint.config.mjs`: `@eslint/js` recommended over every JavaScript file ESLint finds (`.js`,
  `.mjs`, `.cjs`), so hand-written JS added anywhere later is linted too; Node globals and module
  syntax are set for `.mjs`. Today that is `scripts/`, `tools/chaff/`, `test/`. Ignored:
  `tools/ever-better/` (generated, held by its sync check) and `site/` (its own package).
- `ever-better freeze` → `.ever-better/state.json`, `eslint-suppressions.json`, `QUALITY.md`.
  The baseline is zero: the code had no violations under the recommended set.
- `diagnose --write` records the diagnosis in the same files.
- `validate.yml`: `yarn install --frozen-lockfile`, `yarn lint`, `yarn ever-better check --no-write`,
  and `yarn test` in place of the raw `node --test`.

Not done: Prettier, vitest, knip, and the workflows `ever-better bootstrap` would write. One of
them, `codex-review.yml`, is a GitHub-side review bot, which the review rule forbids.

## Decisions

- `check` runs through a package script (`yarn ever-better check`), not `node …/cli.ts check`.
  diagnose detects the gate with `/ever-better\s+check/` over the workflow text, so the direct call
  left the gap reported although the step ran.
- `--no-write`: CI must not rewrite the ledger.
- A root `.gitignore` with `node_modules/`; there was none, because nothing at the root installed.

## Verification

- `yarn ever-better check --no-write` exits 0 on the branch; an injected `no-unused-vars` in
  `tools/chaff/risen.mjs` or `scripts/check-help.mjs` makes it exit 1, naming the file and line.
- From a clean `node_modules`: `yarn install --frozen-lockfile && yarn lint && yarn ever-better
  check --no-write && yarn test`.
- `diagnose` no longer reports the CI gate gap.
