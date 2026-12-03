# 21: Recall plan Section, recall and pattern tags

**What to build:** A new Matchup Section **Recall plan** (`recall-plan`) in the Game timeline group, right after Power spikes (D22.2), so Mid has 18 Sections and Bot 19. Its Insights may carry `recall: { level?: 1–18, wave?: short text }` with at least one field. `trading-patterns` Insights may carry `pattern: { setup, trade, followUp }`, all three required (D22.6). A tag on the wrong Section is reported (R-SECTION). The Matchup page shows the recall level/wave and the three pattern steps, and the phase stack draws Recall plan as its own plate between Power spikes and Early game (D22.4). Amendment to feature 001 (D22.2–D22.4, D22.6).

**Blocked by:** none

**Status:** done (awaiting user review)

- [x] `recall-plan` Section exists in both templates, after Power spikes
- [x] `recall` and `pattern` tags are validated and shown
- [x] Recall plan is its own plate in the phase stack
- [x] Content format guide, demo content map (`recall-plan → [recall-timing]`) and spec updated

## Comments

- 2026-12-02 (Claude): Implemented test-first. `recall-plan` follows Power spikes (Mid 18, Bot 19 Sections); `recall` and `pattern` tags validated (R-SHAPE for a bad shape, R-SECTION on the wrong Section) and shown on the Matchup page. The phase stack now draws any number of plates and has five. Added `config/section-concepts.yaml` to the private repo (`recall-plan → [recall-timing]`, `trading-patterns → [trading]`, D22.3); it did not exist before. Demo content has no recall-timing concept, so it is unchanged.
