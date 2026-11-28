# Centaur — continuous learning and automation

## Continuous learning

When learning something worth remembering, MUST first choose the destination:

- **Rules / workflows / coding standards** (apply to all future work) → a CLAUDE.md or a rule file, kept concise and actionable. MUST confirm with the user before adding
- **Depth behind a rule** — methodology, case studies, platform traps → a doc, linked from the rule
- **A repeatable multi-step procedure** → a skill
- **Facts about the user, feedback/corrections, or project context** not derivable from code or git history → memory

After completing a task (PR merge, command completion), MUST review the session: if the user gave corrections, redirections, or repeated instructions, evaluate whether they indicate a missing rule, a fact worth persisting, or a candidate for a new skill — and propose saving it.

## Automation proposals

When the same instruction or pattern is given 2+ times in a session, MUST recognise the repetition and propose automation — a check that enforces it (lint, test, type, CI) first, then a rule, a **skill/command** for a parameterizable action, or a **script** for a complex multi-step operation. MUST explain the trade-offs, let the user decide, and confirm it works as expected afterwards.
