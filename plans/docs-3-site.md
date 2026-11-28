# docs: the Centaur documentation site (#3)

## Decisions

- **Astro + Starlight in `site/`, with its own package.** Starlight gives locales, a localised
  sidebar, search (Pagefind) and an edit link without custom code. Pages are MDX using Starlight's
  Astro components (Card, Steps, Tabs, Aside).
- **English at the root, Japanese under `/ja/`.** Every page exists in both. Internal links are
  locale-specific (`/centaur/…` and `/centaur/ja/…`).
- **Link to the source, do not copy it.** The Rules and Skills pages describe each module and
  skill for people and link to the file on GitHub, so the site cannot drift from what ships.
- **GitHub Pages via Actions** (`.github/workflows/site.yml`). It builds on PRs that touch `site/`,
  and on `main` it builds and deploys. Pages is enabled with `build_type=workflow`, at
  https://receptron.github.io/centaur/ — the `homepage` already in `plugin.json`.
- **Japanese follows the house rule.** No English word dropped mid-sentence; only typeable strings
  (commands, paths, skill names, git terms) stay in English.

## Verify

- `yarn build` in `site/`: every page in both locales builds.
- A local preview, driven with a browser:
  - home, rules and godmode in both languages render;
  - every internal link from those pages returns 200;
  - there are no console errors.
