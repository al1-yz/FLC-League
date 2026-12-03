# 19: Conflicts in General Concept and champion files

**What to build:** A General Concept file and a champion file may carry `conflicts: [{id, insights: [a, b]}]`, like a Matchup file (D24.3). Both Insights must be valid and in the same file. The General Concept page and the champion (Opponent) page show each Conflict's two Insights side by side, apart from the other notes, like a Matchup Section does. Amendment to feature 001 (D24.3, D24.5).

**Blocked by:** none

**Status:** done (awaiting user review)

- [x] `conflicts` in concept and champion files are validated (R-CONFLICT): two different, valid Insights of the same file
- [x] General Concept and champion pages show Conflicts side by side
- [x] Content format guide documents the new `conflicts` lists

## Comments

- 2026-12-02 (Claude): Implemented test-first. Conflicts in concept and champion files must link two different, valid Insights of that file (R-CONFLICT). Shown side by side under "Coaches disagree" on both pages. The review page can also flag a Conflict inside a General Concept or champion (FR-025 amended). In the real content, the recall Conflict (Mysterias vs Veigar v2) linked an Insight in `power-spikes`; that Insight was moved into `recall-timing`, keeping its id, so the Conflict is inside one file.
