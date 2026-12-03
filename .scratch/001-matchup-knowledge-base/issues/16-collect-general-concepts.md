# 16: Collect three General Concepts

**What to build:** Claude collects credited, paraphrased Insights for Wave Management, Lane Priority and Roaming from approved Sources into the PRIVATE Content Repository; the user reviews them. Orianna vs Syndra's Sections link to them and their "Applied in" lists work. Spec: SC-002.

**Blocked by:** #10, #14

**Status:** done

- [x] Three concepts have credited Insights without Patch
- [x] "Applied in" links from Orianna vs Syndra work both ways
- [x] ~~Every Insight reviewed by the user~~ (dropped, D25.3)
- [x] Content exists only in the private Content Repository

## Comments

- 2026-11-11 (Claude): Not started, for the same reason as #15. The app side is ready: `concepts/<id>.yaml` and `config/section-concepts.yaml` load and link.
- 2026-12-03 (Claude): Done. Collected 2026-12-02 (14 concepts, not just three, each with an article since D25.1). `config/section-concepts.yaml` now maps power-spikes, recall-plan, early-game, mid-game, late-game, trading-patterns and cooldown-windows to their concepts, so every concept page lists where it is applied and every Matchup Section links back. Review step dropped (D25.3).
