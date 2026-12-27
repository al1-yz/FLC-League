# 04: Pro games

**What to build:** Collect pro games from Leaguepedia and show the Pro list, reference players first (US2, FR-006, FR-016, FR-024).

**Blocked by:** 03

**Status:** done

- [x] Reference players in `config/reference-players.yaml`
- [x] Last 12 months, credited, video link when there is one
- [x] Games without minute data say what is missing

## Comments

Done 2026-12-27. `tests/collector/pro.test.ts`, `tests/e2e/games.spec.ts`. Every top league is listed plus the reference players in any league. `config/reference-players.yaml` holds groups by priority: Chovy alone for Mid, then Faker, Knight and Bdd. Details are read for 400 games per run, reference players first. No Leaguepedia login was needed.
