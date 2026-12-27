# 01: Collect ranked games

**What to build:** `npm run games:collect` reads ranked games from BR, EUW and KR into `games.db`, one hour by default, and continues where it stopped (US1, FR-001–FR-005, FR-007–FR-012).

**Blocked by:** none

**Status:** done (awaiting user review)

- [x] A game sheet from a match and its timeline
- [x] Store without duplicates; old Patches deleted unless noted
- [x] Three servers in parallel within Riot's limits
- [x] Stops at the time limit, on Ctrl+C and on a refused key, keeping what it has
- [x] No player name or identifier stored or printed

## Comments

- 2026-12-27 (Claude): First real run, 5 minutes: 562 games read, 341 lanes kept, 0.7 MB. A second run added 4 new games and repeated none. No key, Riot ID or player identifier found in the file. The user's own games are only recognised with ticket 05; until then one found on a ladder counts as any other game.
