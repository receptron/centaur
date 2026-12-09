# feat #39 — /repo-protect

## Goal

Ship the personal `repo-protect` skill with the plugin, so the "never push to main" rule is
enforced by GitHub rather than only stated.

## Approach

- Rewritten from the personal copy rather than copied, because the copy could loosen protection:
  classic protection is one whole-object `PUT`, and its example sent `required_status_checks: null`,
  which drops checks already required. The page maps the `GET` shape to the `PUT` shape field by
  field and sends the stricter of current and wanted, keeping required checks pinned to their app
  and the review dismissal restrictions and bypass allowances.
- Classic protection only, stated as such; rulesets are shown, not edited (the copy said "prefer
  rulesets" with no ruleset example).
- Two profiles chosen by who reviews: a required review blocks a solo maintainer's every merge,
  `/godmode`'s included, because GitHub does not count an author's own approval. The solo profile
  requires a PR with zero approvals and includes admins.
- Linear history is never turned on: it forbids the merge commits centaur merges with.
- Listed in the help map, both READMEs and both site skill pages.

## Not verified

Not applied to a live repository in this change: it is an outward-facing setting. The `GET` on this
repository was read (404, unprotected; no rulesets).
