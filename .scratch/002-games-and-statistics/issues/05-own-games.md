# 05: Own games

**What to build:** The user's solo queue games in the Yours list, never in statistics (US6, FR-020).

**Blocked by:** 03

**Status:** done

- [x] Read through `RIOT_ID`
- [x] Marked in the Stomps list
- [x] Explains how to set the Riot ID when missing

## Comments

Done 2026-12-27. `src/collector/collect-own.ts`, `tests/collector/own.test.ts`. Read from Brazil, 200 games per run, newest first; every Mid and Bot game is kept, with or without a Focus Champion. A match of the user's never enters the lists or figures of either Lane.
