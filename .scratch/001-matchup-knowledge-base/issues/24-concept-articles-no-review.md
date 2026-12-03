# 24: Concept articles, no review, top bar and menu fixes

**What to build:** The user's points before pushing the amendment (D25.1–D25.6):

1. General Concept pages read as one text in our own words, with every Source listed under References at the end, like a paper. A Source is signed inline only for a strategy it named (`terms` + `[[term-id]]`).
2. The top bar's right side follows the navigation style.
3. Only Search stays on the right: no Patch, no review count (a content problem still shows a warning while there is one).
4. No review of collected Insights: Unreviewed badge, review page, approve/reject and user-flagged Conflicts removed. Me notes stay.
5. `matchups/mid/syndra--zed.yaml` deleted.
6. The Lane menus close after picking a champion.

**Blocked by:** none

**Status:** done (awaiting user review)

- [x] `article` and `terms` in concept files, loader, R-ARTICLE, References built from all credits (unit tests in `tests/content/article.test.ts`)
- [x] Concept page renders the article, inline term credits, simple lists and References; falls back to credited Insights without an article (e2e)
- [x] Articles written for all 14 concepts in the Content Repository; 8 named strategies
- [x] Review flow removed (code, tests, fixture); spec FR-024/025/035 removed, FR-026b/033 amended
- [x] Top bar: Search only, same style as the navigation; Lane menu closes after a pick (e2e)
- [x] Syndra–Zed file deleted; content loads with no issues

## Comments

2026-12-03 — Built. 100 unit tests and 21 browser tests pass. The articles follow the Insights closely; the two Conflicts (one more wave before recalling; side-lane freezes in solo queue) are described in the text without names. The coach Insights remain in the concept files as the evidence and still credit their Sources under References.
