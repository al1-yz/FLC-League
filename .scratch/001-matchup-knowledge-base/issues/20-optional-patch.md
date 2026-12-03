# 20: Insights don't need a Patch

**What to build:** `patch` becomes optional on Matchup, champion and Archetype Matchup Insights (D23.6). When present it must still look like `16.22`. An Insight without a Patch is never marked as possibly outdated, sorts after Insights with a Patch, and shows its noted date with no Patch label. General Concept Insights still must not carry one. Amendment to feature 001 (D23.6, supersedes the Insight part of D4.3 / R-PATCH).

**Blocked by:** none

**Status:** done (awaiting user review)

- [x] An Insight without `patch` loads with no issue; a malformed `patch` is still R-PATCH
- [x] No Patch → not outdated, no Patch label, sorted after those with a Patch
- [x] Content format guide and spec updated

## Comments

- 2026-12-02 (Claude): Implemented test-first. `patch` is optional; a malformed one is still R-PATCH. No Patch: not outdated, no Patch label, sorted last. Old tests that required a Patch were changed to test a malformed Patch instead. Spec FR-012/FR-020 and the content contract amended.
