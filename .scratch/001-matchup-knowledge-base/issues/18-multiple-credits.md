# 18: Several Sources on one Insight

**What to build:** An Insight may credit more than one Source (D24.1). The first credit stays in `source`/`link`/`locator`; the others go in an optional `alsoCredited: [{source, link, locator}]`. Every extra credit follows the same rules as the first (the Source exists, a link is given, video Sources need a timestamp), and a broken extra credit drops the Insight like a broken first credit. Every page that shows an Insight lists all its credits, each with its own link. The review page lists them too. Single-source Insights are unchanged. Amendment to feature 001 (D24.1, D24.4, D24.5; constitution v1.1.0, Principle I).

**Blocked by:** none

**Status:** done (awaiting user review)

- [x] `alsoCredited` is parsed and validated with the same Source rules as the first credit (R-SRC)
- [x] Matchup, champion, Archetype Matchup and General Concept pages show every credit with its own link
- [x] The review page shows every credit
- [x] Content format guide and JSON Schema document `alsoCredited`

## Comments

- 2026-12-02 (Claude): Implemented test-first (`tests/content/amendment.test.ts`, fixture `amend`). Every credit goes through the same R-SRC checks. A shared `CreditLine`/`CoachNotes` (`src/ui/CoachNote.tsx`) now renders Insights on the Matchup, champion, Archetype Matchup and General Concept pages; the review list names the extra Sources. Format guide, authoring shapes and JSON Schema updated. Real content: 50 Insights carry extra credits and all load.
