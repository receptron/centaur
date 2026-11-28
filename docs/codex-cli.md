# Running the Codex CLI from an agent

Every skill that calls `codex exec` (`/codex-cross-review`, `/codex-local-review`, and `/godmode`
through them) shares these rules. Each one was learned from a run that hung, returned nothing, or
returned something that looked like a clean review and was not.

The dangerous failures are the SILENT ones. An empty answer reads as "no findings". A reviewer that
could not run the tests reports "no findings" too. Every rule below turns one silent failure into
an exit code or a line you can read.

## Set up once

- Install and log in: `npm i -g @openai/codex`, then `codex login`. A ChatGPT plan or an OpenAI API
  key both work. Check with `command -v codex`.
- `codex exec` reads the prompt from its argument. Pass a long prompt as `"$(cat prompt.txt)"`.
- **`timeout` is GNU coreutils** and is not on a stock macOS. Check with
  `command -v timeout || command -v gtimeout`. On macOS, `brew install coreutils` provides it
  (sometimes only as `gtimeout` — use that name then). If neither exists and cannot be installed,
  give the tool call itself a time limit instead (in Claude Code, the Bash tool's `timeout`), and
  say in the review that the shell-level timeout was not available.

## The call shape that does not hang

```bash
TIMEOUT=$(command -v timeout || command -v gtimeout)   # GNU coreutils; see "Set up once"
"$TIMEOUT" 2400 codex exec --sandbox workspace-write \
  -c 'sandbox_workspace_write.network_access=true' \
  "$(cat prompt.txt)" < /dev/null > raw.txt 2> err.txt
echo "exit=$?"
```

Every part is there for a reason:

| part | without it |
|---|---|
| `< /dev/null` | When stdin is not a terminal (any agent tool call), codex prints `Reading additional input from stdin...` to stderr and **waits forever**. It was once seen at 0% CPU for hours, and `\| tail` on the output hid the line. |
| `"$TIMEOUT" <seconds>` | A hang never ends, and nothing tells you. With it, a hang becomes an exit code. |
| run in the background when long | A real review round can run past ten minutes. Killed at a tool's foreground time limit, it leaves a **zero-byte** transcript, which looks exactly like a round that found nothing. Use the agent's own background mode (in Claude Code, the Bash tool's `run_in_background`, which notifies you on exit) — not a trailing `&` nothing waits for. |
| `> raw.txt 2> err.txt` | stdout is written at the END, so an empty `raw.txt` mid-run says nothing. Hangs, refusals and model errors show up in `err.txt`. Read it whenever a call is silent for longer than it should be. |
| `-c 'sandbox_workspace_write.network_access=true'` | `--sandbox workspace-write` alone has NO network. Measured: the test runner exits 1, socket bind exits 1, `curl` to GitHub returns 000, and `gh` cannot connect. The review still ends with a verdict — about code it could not run, and one it cannot post. |

For a read-only review that only needs to read the code, `--sandbox read-only` is enough. The other
rules still apply.

## Before relying on a review, prove the sandbox can run things

Ask codex, with no review, to run each test suite (one command per suite — a backend and a frontend
suite fail independently), the typecheck, a socket bind and a request to `api.github.com`, and to
report each exit code. Then try a delete in its sandbox. Anything it could not run makes every claim
that depends on it **UNVERIFIED**. Run those checks yourself, and say so in the review.

## Things that return nothing, or the wrong thing

- **Outside a trusted git directory, codex refuses.** `err.txt` says
  `Not inside a trusted directory and --skip-git-repo-check was not specified.`, and stdout is empty.
  When the work is genuinely outside a repository (a scratch directory, a naming question), add
  `--skip-git-repo-check`. Inside a repository, run from the repository instead.
- **A model the CLI or the account will not accept** leaves stdout empty and a 400 in `err.txt`. No
  model name is safe to hard-code: a pinned model has been refused by a newer CLI, and later by a
  ChatGPT-plan account. Probe with the configured default first. If it fails, read `err.txt` and
  retry with `--model <one it accepts>`. Use whatever passed for the rest of the session.
- **Deleting files can be refused by policy** even when everything else passes. Then never let codex
  run a mutation sweep: its restore fails, and every later count measures leftover mutations, not
  the code. Run the mutations yourself.
- **Codex reads the working tree, not a snapshot.** Keep one review in flight per working tree, and
  never `git checkout` while a review or a test suite is running. Also merge the default branch into
  the branch first: a stale branch produces findings that are true of the branch and false of
  `main`.
- **Its posted verdict can be missing.** It may land as an issue comment or as a PR review, or not
  be posted at all (network, rate limit). Look in both places, and relay the stdout verbatim when it
  did not post.
- **A follow-up question is another call.** To have codex judge a rebuttal, make a separate call with
  the same shape and "do not post anything". Then post that exchange yourself, because nothing else
  records it.
