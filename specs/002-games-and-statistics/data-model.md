# Data Model: Games and Statistics (002)

## In `games.db` (collected, can be fetched again)

| Entity | Fields | Rules |
|---|---|---|
| **Game** | matchId, lane, championA, championB (alphabetical, as in a Matchup), kind (`solo`, `pro`, `own`), server?, patch, date, minutes, winner, gold15?, cs15?, xp15? (A minus B), gapMinute, tier?, lp?, lpOf?, tierExact | One per (matchId, lane) (I21). Gaps are empty without minute data. `gapMinute` is 15, or the last full minute of a shorter game |
| **ProInfo** | matchId, lane, playerA, playerB, teamA, teamB, tournament, pageUrl, videoUrl? | Only for `pro` (I14) |
| **Sheet** | matchId, lane, compressed: gold, CS, XP, level per minute for both; team gold gap per minute; purchases, skill points and kills with times; runes, spells; the ten champions | For every Game with a Focus Champion (FR-007) |
| **LaneResult** | matchId, lane, championA, championB, patch, server, tier, winner | Every collected Lane, for Archetype figures (I18) |
| **Cursor** | server, tier, division, page | Where the next run continues |
| **Run** | startedAt, endedAt, games read, kept, stomps, problems | The latest is shown on the Games page |

An own game that was also found as a Challenger or Emerald+ game is stored once, as `own`, and never counts in statistics (I20).

## In YAML (written by people)

| Entity | File | Fields |
|---|---|---|
| **Reference Player** | `config/reference-players.yaml` | lane → list of Leaguepedia names, in order |
| **Attached Game** | `concepts/<id>.yaml`, `games:` | game (match ID), lane, note (required), credited as a Source; date from 2023 on |
| **Game Note** | `me/game-notes.yaml` | game, lane, matchup, date, summary of the game, text, updatedAt |

## Derived, never stored

- **Stomp**: |gold15| ≥ 1,500, or |cs15| ≥ 40, or |xp15| ≥ 1,500. Limits live in one place.
- **Matchup Statistics**: over `solo` games at or above Emerald, current Patch; if under 100 games, the last two, then three.
- **Statistical Difficulty**: from the unfiltered win rate of the viewed champion; none under 100 games.
- **Archetype figure**: LaneResults grouped by both champions' Primary Archetype.

## Life of a solo queue game

```
found ──known?──▶ skipped
  └─ read ──no Focus Champion──▶ LaneResult only
        └─ Game + Sheet + LaneResult ──4th Patch back, no note──▶ deleted
```
