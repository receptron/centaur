# docs #41 — consistent skill pages, an easier help and install path

## Goal

Make Centaur easier to pick up: the same shape on every hand-written skill page, a help skill that
reaches every skill and shows what to type, and install / update / remove where a reader looks first.

## Approach

- Hand-written skills only; `ever-better*` and `chaff` are copied from upstream and held by their
  sync checks.
- Every page: a `name:` equal to its folder, one opening heading `# /<name> — <what it does>`, and an
  `argument-hint` where the skill takes an argument (only where the page already defines it).
- help: three copyable examples on the overview screen; the first question's options reach design,
  screens, quality tooling, branch protection and skill tuning; the Design row moved next to Plan;
  the Node 22.18 check names `/skill-gepa`; a section with the install, update and remove commands.
- README / README.ja: Install moved to the top with a pointer to the requirements, plus Update or
  remove. The site's getting-started pages gain the plugin update command and a remove tab.
- Update uses `/plugin marketplace update centaur` then `claude plugin update centaur@centaur`
  (the CLI's own command, run with `!`); removal is `/centaur:setup remove` then
  `claude plugin uninstall centaur@centaur`.

## Not in this change

Renaming any skill.
