---
name: repo-protect
description: Protect a GitHub repository's default branch through gh api — no force-push, no deletion, no direct push, changes only through PRs, and optionally required reviews and required CI checks. Shows what is enforced now, proposes a profile that fits who reviews in this repository, shows the exact payload, applies it only after a yes, and verifies with a fresh read. Only ever tightens. Use when the user asks to protect a branch, forbid force-push or direct pushes to main, require PRs, reviews or CI before merging (force push禁止, mainへの直接push禁止, PR必須, review必須, ブランチ保護).
argument-hint: "[owner/repo or URL] — default: the current repository"
---

# /repo-protect — make the default branch accept changes only through a PR

A rule in `CLAUDE.md` says "never push to main"; branch protection makes GitHub refuse it. This
changes a live repository setting, so nothing is applied before the user has seen the payload and
said yes.

## 1. Target and current state

1. Repository: the argument, else `gh repo view --json nameWithOwner,defaultBranchRef,visibility,viewerPermission`.
   Changing protection needs `ADMIN`; with anything less, stop and say so.
2. Read what is enforced now:
   - `gh api repos/{owner}/{repo}/branches/{branch}/protection` — a 404 "Branch not protected" means none.
     A 403 that mentions upgrading means the plan does not offer protection for this repository (a
     private repository on a free plan): stop and say so.
   - `gh api repos/{owner}/{repo}/rulesets` — rulesets apply on top of classic protection. Show any
     that target this branch; this skill does not edit them.
3. Show the user the current state as a checklist in plain words, before proposing anything.

## 2. Who reviews here? — decide before requiring a review

GitHub never counts an author's approval of their own PR. So **a required review in a repository
with one person who merges blocks every merge**, theirs and `/godmode`'s alike, unless admins are
exempt — and an exempt admin can also push straight to the branch, which is what this skill exists
to stop. Ask who reviews, then propose:

| profile | for | PR required | approvals | admins included | CI checks |
|---|---|---|---|---|---|
| **solo** | one person merges (with Codex or Claude as the reviewer) | yes | 0 | yes | if CI exists |
| **team** | someone other than the author can approve | yes | 1 | yes | if CI exists |

Every profile also sets: force-push off, deletion off. Do not turn on required linear history: it
forbids merge commits, and centaur merges with a merge commit.

**CI checks:** list candidates from the default branch's latest commit, from both places a check can
report — check runs (GitHub Actions and other apps), with the app that posted each:
`gh api repos/{owner}/{repo}/commits/{branch}/check-runs --jq '.check_runs[] | "\(.name)\t\(.app.id)"' | sort -u`,
and commit statuses (older integrations):
`gh api repos/{owner}/{repo}/commits/{branch}/status --jq '.statuses[].context' | sort -u`.
Require only the ones the user picks, each check run pinned to the app that posted it; a commit
status has no app, so its entry leaves `app_id` out. A required check that never runs on a PR (a job limited by
`paths`, or one that runs only on `push`) blocks every PR it skips; check each picked name ran on a
recent PR (`gh pr checks <n>`) before requiring it.

## 3. Build the payload — tighten only

Classic protection is set with one `PUT` that **replaces the whole setting**: a field sent as `null`
or left out is turned off. So start from the current state and, for every field, send the stricter
of what is there and what the profile wants. Never send a field weaker than its current value unless
the user explicitly asked to loosen it.

The read and the write use different shapes:

| current state (`GET`) | payload (`PUT`) |
|---|---|
| `required_status_checks.strict`, `.checks[]` (`context`, `app_id`) | `required_status_checks: {"strict": …, "checks": [current entries as they are, plus the picked ones with their app_id]}` — never `contexts`, which drops the app pin (`null` only when neither has any) |
| `required_pull_request_reviews.required_approving_review_count`, `.dismiss_stale_reviews`, `.require_code_owner_reviews`, `.require_last_push_approval` | the same keys inside `required_pull_request_reviews`; the count is the larger one |
| `required_pull_request_reviews.dismissal_restrictions` and `.bypass_pull_request_allowances`, each with `users[].login`, `teams[].slug`, `apps[].slug` | the same two objects inside `required_pull_request_reviews`, as `{"users": […], "teams": […], "apps": […]}`; left out only when they were absent |
| `enforce_admins.enabled` | `enforce_admins: true` |
| `restrictions.users[].login`, `.teams[].slug`, `.apps[].slug` | `restrictions: {"users": […], "teams": […], "apps": […]}`, or `null` when there were none |
| `allow_force_pushes.enabled`, `allow_deletions.enabled` | `false`, `false` |
| `required_linear_history.enabled`, `required_conversation_resolution.enabled`, `lock_branch.enabled`, `block_creations.enabled`, `allow_fork_syncing.enabled` | carried over as they are |

Show the user the final JSON and what each line will enforce, and apply only after a yes:

```bash
gh api -X PUT repos/{owner}/{repo}/branches/{branch}/protection --input payload.json
```

## 4. Verify

Read the protection again with the `GET` from step 1 — not the `PUT`'s reply — and print the
checklist of what is now enforced, next to what was there before. Any field weaker than before is
a failure to report, not a detail.

Then say what this does not cover:

- rulesets, organisation-level rules and the repository's merge-button settings (`allow_squash_merge`
  and the like) are separate settings;
- so are the protection settings with endpoints of their own — required signed commits, the merge
  queue, required deployments — which the `PUT` neither sets nor clears;
- protection binds pushes through GitHub; it does not stop someone with admin rights from changing
  the protection itself.
