# 06: Statistics and Statistical Difficulty

**What to build:** Win rate, gaps at 15 and win rate by game length per Matchup; difficulty in the table, the graph and the Statistics Section (US5, FR-027–FR-032, FR-034, FR-035).

**Blocked by:** 02

**Status:** done

- [x] Nothing under 100 games; Patches pooled and labelled
- [x] Filters by rank, Patch and server
- [x] The sample-data prototype is removed

## Comments

Done 2026-12-27. `src/games/statistics.ts`, `src/ui/Statistics.tsx`, `tests/games/statistics.test.ts`. The full figures are the Statistics tab of the Games page; the Matchup page shows only win rate and difficulty, to stay short (D28.10). A win rate also shows its 95% margin.
