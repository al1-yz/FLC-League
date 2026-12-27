# Collected games live in a local SQLite file, everything written by people stays YAML (feature 002)

**Status**: accepted, 2026-12-27

Feature 002 collects about 3,000 lanes per hour and must answer questions over 100,000 of them in under a second. They go in one SQLite file, `<content repo>/games/games.db`, read and written with Node's built-in `node:sqlite`. The file is ignored by git: it is collected data that can be fetched again, and it changes too much for version control. Everything a person writes (game notes, attached games, reference players) stays in YAML files, as ADR 0004 decided.

## Considered Options
- YAML or JSON files, as in feature 001: no way to order, filter and count 100,000 games fast enough without building a database by hand.
- The `better-sqlite3` package: mature, but a native binary, and this project has already lost one of those on Windows (`npm ci` note in the README).
- Committing the database to the private repository: both computers would share it, but every run adds a whole new copy to the history.

## Consequences
- The project now lives on one computer (D28.20), so nothing needs syncing. `games.db` has no backup: losing it costs collecting time, not anything the user wrote.
- `node:sqlite` still prints an "experimental" warning in Node 24. All access goes through one module, so replacing it would touch one folder.
- Measured with 100,000 generated games: one Matchup's statistics 2 ms, all Opponents of a champion 77 ms, about 220 MB. Sheets must be in their own table: kept with the figures, the same overview took over 1 s.
