# 13: Third-party References in Statistics

**What to build:** The Matchup Statistics Section shows hand-recorded Third-party References with Source and link, rank filter, Patch or labeled patch range, games and date recorded. Fewer than 100 games shows "insufficient data (N games)" instead of figures. References are never combined with each other or with own statistics, and own statistics are explicitly "not available". Spec: US9, FR-036–FR-039, I7–I9.

**Blocked by:** #04

**Status:** done (awaiting user review)

- [x] Reference shows Source, link, rank filter, Patch or range, games, recorded date
- [x] Below 100 games shows "insufficient data (N games)"
- [x] No figure ever combines two References or own statistics
- [x] Own statistics shown as "not available"

## Comments

- 2026-11-11 (Claude): The Statistics Section shows one card per Third-party Reference: champion, rank filter, Patch or patch range, figures, Source link, games and recorded date. Below 100 games the view carries no figures at all, only the text insufficient data (N games). References are never aggregated. Own statistics read Not available. A Reference whose `forChampion` is not one of the two champions is rejected (R-ABOUT).
