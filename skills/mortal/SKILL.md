---
name: mortal
description: Centaur's step-by-step mode — the same flow as /godmode (understand, ask, plan, implement, prove, PR, review, merge) but it stops for the user's go-ahead before every phase and before every commit, push and merge. Use when the user types /mortal, wants to watch or steer each step, is trying Centaur for the first time, or the work touches something they want to approve piece by piece.
argument-hint: "issue <n> | pr <n> | \"<request>\""
---

# /mortal — the same flow, one confirmed step at a time

`/mortal` runs exactly the phases of `/godmode` — read `${CLAUDE_PLUGIN_ROOT}/skills/godmode/SKILL.md`
and follow it — with one difference: **nothing moves forward without the user's yes.**

## The difference, precisely

- **Before each phase**, say in two or three lines what the phase will do and what it will touch,
  then wait for the go-ahead. The user may answer "go", change the plan, or stop.
- **Before every `git commit`**, show the files and the message. **Before every `git push`, PR
  creation, review round and merge**, ask.
- **At the end of each phase**, show what it produced: the plan file, the diff, the commands run and
  what they printed, the review verdict.
- The gates do not change. A step the user approves still has to pass them: proving "behaves the
  same" by running both, breaking each decision once, findings with evidence, CI green on the head
  that merges. `/mortal` makes the user the pace-setter, not a way around the proof.

## When to suggest switching

If the user approves several phases in a row without changes, offer once: "`/godmode` would run the
rest without stopping, and still stop for anything only you can decide." Never switch on your own.
