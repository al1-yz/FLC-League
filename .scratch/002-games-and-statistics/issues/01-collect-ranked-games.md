# 01: Collect ranked games

**What to build:** `npm run games:collect` reads ranked games from BR, EUW and KR into `games.db`, one hour by default, and continues where it stopped (US1, FR-001–FR-005, FR-007–FR-012).

**Blocked by:** none

**Status:** ready-for-agent

- [ ] A game sheet from a match and its timeline
- [ ] Store without duplicates; old Patches deleted unless noted
- [ ] Three servers in parallel within Riot's limits
- [ ] Stops at the time limit, on Ctrl+C and on a refused key, keeping what it has
- [ ] No player name or identifier stored or printed
