# feat #37 — /skill-gepa and /skill-fixtures

## Goal

Ship the GEPA skill tuner and its fixture writer with the plugin, so any centaur user can improve a
skill against test cases and adopt a rewrite only when it wins on cases it never trained on.

## Approach

- Copy both skills from the personal copies they started as. The pages keep their method; only the
  paths change, to `${CLAUDE_PLUGIN_ROOT}/tools/skill-gepa`.
- The engine goes to `tools/skill-gepa/`, beside `tools/ever-better/`, and runs from TypeScript
  source like it (Node 22.18+): relative imports end in `.ts`, `tsx` is dropped, and the one
  parameter property becomes a plain field so type stripping can run it. `tsconfig` turns on
  `erasableSyntaxOnly`, so the type checker refuses anything plain Node cannot run.
- Its one runtime dependency, `yaml`, stays in its own `package.json`; the skill installs it once.
- CI installs it, typechecks and runs its tests.
- Listed in the help skill map, both READMEs (skill table and requirements) and both site skill
  pages. Not wired into `/godmode`: tuning a skill is not a step of building an app.

## Not in this change

- Retiring the personal copies (the on-hold duplicate retirement).
- A real tuning run: a nested `claude -p` is unavailable until the weekly limit resets. The
  spend-nothing plan step was run against `/data-design` and correctly refused for lack of fixtures.
