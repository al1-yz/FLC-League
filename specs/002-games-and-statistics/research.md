# Research: Games and Statistics (002)

Facts about the sources are in `docs/research/data-sources.md` (d). This file holds the design decisions.

## R1 — Where collected games live
- **Decision**: SQLite through `node:sqlite`, sheets compressed in their own table, file ignored by git.
- **Rationale**: measured with 100,000 generated games; see ADR 0005.
- **Alternatives considered**: YAML/JSON, `better-sqlite3`, committing the file.

## R2 — Which games to read
- **Decision**: each run, per server: (1) the user's own recent games, on their server; (2) every Challenger player's recent games; (3) Emerald to Grandmaster players, page by page, from where the last run stopped. Known match IDs are skipped before they are read. A timeline is read only when a Lane has a Focus Champion.
- **Rationale**: the lists come first because they are useful at once; the rest of the hour builds statistics. Skipping timelines saves roughly half of the requests for other games.
- **Alternatives considered**: searching by champion (the API can't); starting from players who often play a Focus Champion (faster, but it would bias win rates towards specialists).

## R3 — Rank and LP of a game
- **Decision**: a match carries no rank. The full Challenger, Grandmaster and Master ladders are read once per run and kept in memory. If a laner is on one, the game gets that laner's rank and LP, exactly. Otherwise it gets the rank of the player it was found through, marked as approximate (FR-005). A **Challenger game** is one where at least one of the two laners is in Challenger.
- **Rationale**: exact for the list that is ordered by LP, at the cost of three requests per server.
- **Alternatives considered**: one request per player for their rank, about ten times the cost.

## R4 — Staying within the limits
- **Decision**: one request budget per server, 20 per second and 100 per two minutes, plus Riot's own "wait" answers. The three servers run at the same time.
- **Rationale**: measured; the servers are limited separately.

## R5 — Pro games
- **Decision**: ask Leaguepedia for games by Focus Champion and role, then fetch the stored game data for those that have it. The same code builds the sheet as for ranked games, but Lanes come from Leaguepedia's roles.
- **Rationale**: the stored data has the same format as the Riot API; its own positions were wrong in the game opened.
- **Alternatives considered**: Oracle's Elixir files (no per-minute data; a possible fallback for games without details).

## R6 — First back
- **Decision**: the first shop visit after the starting items, that is, the first purchase after 1:30.
- **Rationale**: the timeline records purchases, not recalls. A death also leads to a shop visit, so it is labelled "first back or death".

## R7 — Keeping enough for feature 003
- **Decision**: every sheet keeps item purchases with times, the gap per minute, the team gold gap per minute, all ten champions and the result.
- **Rationale**: "win rate after finishing an item" must be compared at a similar gold gap, or a lead is mistaken for the item's effect (D29.1).
