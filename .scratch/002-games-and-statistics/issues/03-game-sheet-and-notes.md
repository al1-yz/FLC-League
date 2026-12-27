# 03: Game sheet and notes

**What to build:** A page for one game with gaps per minute, timings, builds and kills, and a "What decided it?" note (US4, FR-022, FR-023, FR-025).

**Blocked by:** 02

**Status:** done

- [x] Gold, CS and XP charts
- [x] Levels, first back, items, runes, spells, skill order, lane kills
- [x] Note saved in `me/game-notes.yaml` and shown in the list

## Comments

Done 2026-12-27. `tests/collector/pro.test.ts`, `tests/user-data/practice.test.ts`, `tests/e2e/games.spec.ts`. The chart starts at 15:00 and follows the pointer; purchases and kills after 15:00 are folded away. Summoner spell names were added to `catalog:refresh`.
