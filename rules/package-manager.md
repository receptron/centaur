# Centaur — package manager: {{PM}}

- MUST use **{{PM}}** for JavaScript/TypeScript projects that have no lockfile of another manager; when a project already has another manager's lockfile, MUST follow that project
- MUST add and remove dependencies with the manager (`{{PM_ADD}} <pkg>`, `{{PM_REMOVE}} <pkg>`) instead of editing package.json by hand
- During upgrade work, if a dependency turns out to be unused, MUST propose removing it rather than upgrading it
- **NEVER publish a package yourself** — publishing needs interactive auth (OTP / 2FA) on every run, so it cannot complete in a tool call. MUST print the exact command (`{{PM_PUBLISH}}`) and the directory, hand it to the user, and wait for them to report the result
