# Centaur — TypeScript

- NEVER use `any`; MUST use explicit type definitions
- NEVER use `as` type casts; MUST use type guards instead (`const isXxx = (x: unknown): x is Type => { ... }`)
- MUST use existing utility functions from libraries instead of writing your own
- MUST use `z.infer<typeof schema>` to derive types from Zod schemas; NEVER define duplicate local types
- MUST build strings with array + `push()` + `join()` and `const`, never `let` + `+=`
- MUST separate pure data transformation functions into their own files for reusability and testability → `~/.claude/centaur/docs/testing.md` → *Designing for testability*
- MUST use descriptive format names ("object format" vs "text format"), never "new/legacy"
- MUST verify the correct API signatures for the TARGET version when migrating or upgrading packages — NEVER assume old APIs still work
- MUST use top-level `import` for packages — `await import()` only for conditional/optional dependencies
- NEVER re-export modules unless there is a specific, justified reason
- A type-aware lint rule reporting something that cannot be true, or a dependency whose exports are silently `any`, is an ENVIRONMENT fault, not a code fault → `~/.claude/centaur/docs/typescript-tooling.md`
