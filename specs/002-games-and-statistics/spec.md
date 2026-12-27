# Feature Specification: Games and Statistics

**Feature Branch**: `002-games-and-statistics`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Games and statistics (feature 002 of FLC). Collect ranked games and pro games; a Games page per Matchup with pro, Challenger, stomp and own games; game sheets instead of replays; our own statistics and a statistical difficulty." Authoritative inputs: `docs/discovery/decisions.md` (Round 12, D28.x), `docs/domain/model.md`, `CONTEXT.md`, `docs/research/data-sources.md` (d), `.specify/memory/constitution.md`.

Terms such as Matchup, Stomp, Reference Game, Game Sheet, Own Game and Statistical Difficulty are defined in `CONTEXT.md`. Invariants `I1`–`I21` refer to `docs/domain/model.md`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Collect games when I want fresh ones (Priority: P1)

The user starts collecting, leaves it running, and stops thinking about it. It gathers recent ranked games of the Focus Champions on Brazil, EU West and Korea, ends after an hour, and says what it found. The next run carries on from there.

**Why this priority**: Every other story needs games. It also has a hard outside limit: Riot restricts how fast games can be read, so the way it runs shapes everything else.

**Independent Test**: Start a run with a short time limit, let it end, and start another. The second adds new games, repeats none, and both report what they collected.

**Acceptance Scenarios**:

1. **Given** a valid Riot key, **When** the user starts collecting without options, **Then** it runs for one hour, covers all three servers, and ends with a summary: games read, games kept per Focus Champion, and stomps found.
2. **Given** an earlier run, **When** the user starts another, **Then** it continues from there and no game is stored or counted twice (I21).
3. **Given** a run in progress, **When** the user stops it or the computer loses its connection, **Then** everything collected so far is kept and usable.
4. **Given** an expired or wrong key, **When** the user starts collecting, **Then** it stops at once and says that Riot refused the key and where to replace it, without showing the key.
5. **Given** solo queue games more than three Patches old, **When** a run ends, **Then** they have been deleted, except games with a user note.
6. **Given** the app is open, **When** new games arrive, **Then** they appear without restarting the app.

---

### User Story 2 - See how the best pros played my Matchup (Priority: P1)

Before practising Orianna into Viktor, the user opens that Matchup's Games page and sees the pro games of the last 12 months. Games by Chovy, Faker, Knight and Bdd come first, and other pros' games follow under their own heading.

**Why this priority**: Pro play is the user's main reference for how a Matchup should be played.

**Independent Test**: Collect pro games, open a Matchup that a reference player has played and one that only other pros have played, and check order, headings and credit.

**Acceptance Scenarios**:

1. **Given** Knight and another pro both played Orianna into Viktor this year, **When** the user opens the Pro list, **Then** Knight's games come first and the other pro's are listed below under a separate heading.
2. **Given** a pro game, **When** it is listed, **Then** it shows both players, the tournament, date, Patch, who won, and Leaguepedia as its credited Source.
3. **Given** a pro game with a video link, **When** the user opens it, **Then** the link is offered; without one, nothing suggests that a video exists.
4. **Given** a pro game older than 12 months, **When** the Matchup's Pro list is shown, **Then** the game is not in it.
5. **Given** a Bot Matchup, **When** the Pro list is shown, **Then** Ruler, Viper and Gumayusi are the reference players.
6. **Given** no pro game of this Matchup, **When** the Pro list is shown, **Then** it says so plainly.

---

### User Story 3 - Study stomps and Challenger games (Priority: P1)

The user wants to know what makes this lane collapse, and what it looks like when it stays even at the highest level. The Games page lists the Stomps, ordered by gold, CS or XP gap, and the Challenger games, highest LP first.

**Why this priority**: The stomp finder is the reason this feature was first asked for (D22.9), from Dopa's advice to learn from lopsided games.

**Independent Test**: Load games with known gaps around 1,500 gold, 40 CS and 1,500 XP and known LP, and check which list each appears in and in what order.

**Acceptance Scenarios**:

1. **Given** a game whose laners are 1,500 gold apart at 15 minutes, **When** the Stomps list is shown, **Then** the game is in it. The same is true at 40 CS or 1,500 XP. A game below all three limits is not.
2. **Given** the Stomps list, **When** the user orders it by CS or XP gap, **Then** the biggest gap of that kind comes first. Every row shows all three gaps.
3. **Given** the Stomps list, **When** the user picks "I got crushed" or "I crushed them", **Then** only games where their champion was behind or ahead in the gap that made it a stomp remain (gold first, then CS, then XP).
4. **Given** Challenger games of this Matchup, **When** the Challenger list is shown, **Then** it has only games that are not stomps, highest LP first, each with LP and server.
5. **Given** a solo queue game, **When** it is shown anywhere, **Then** no player name appears (I14).
6. **Given** the server filter is set to Brazil, **When** a solo queue list is shown, **Then** only Brazilian games remain.

---

### User Story 4 - Read a game without a replay (Priority: P1)

The user opens a game and reads what happened in the lane: who pulled ahead and when, who reached level 6 first, when each went back and what they bought. They write down what decided it.

**Why this priority**: Replays are out of scope (D28.2), so the game sheet is what makes a listed game worth opening.

**Independent Test**: Open the sheet of one known game and compare every value with the source data.

**Acceptance Scenarios**:

1. **Given** a game with full data, **When** its sheet opens, **Then** it shows, from the perspective of the champion being studied: gold, CS and XP gap for every minute; when each laner reached levels 2, 3, 6 and 11; first back and item order with times; runes, summoner spells and skill order; and kills and deaths of the two laners in lane.
2. **Given** a pro game without minute-by-minute data, **When** its sheet opens, **Then** it shows what is known and says that the rest isn't available for this game.
3. **Given** any game sheet, **When** the user writes a "What decided it?" note, **Then** it is saved, credited to Me, and its first line shows in the game's list row.
4. **Given** a game sheet, **When** it is shown, **Then** it doesn't claim anything the data can't tell, such as wave position or how an ability was aimed.

---

### User Story 5 - See our own numbers for a Matchup (Priority: P2)

The user checks how a Matchup really goes in Emerald and above: how often their champion wins, how far ahead or behind it usually is at 15 minutes, whether longer games help, and a difficulty from 1 to 5. Their own Verdict stays next to it, never mixed in.

**Why this priority**: Requested from the start (D2.3, D3.5) but needs at least 100 games per Matchup, so it becomes useful only after several collecting runs.

**Independent Test**: Load a known set of games just below and just above 100 for two Matchups and compare every figure with a hand calculation.

**Acceptance Scenarios**:

1. **Given** at least 100 games on the current Patch, **When** the statistics are shown, **Then** they give win rate, average gold, CS and XP gap at 15 minutes and win rate by game length, each with its number of games.
2. **Given** fewer than 100 games on the current Patch but at least 100 over the last three, **When** they are shown, **Then** those Patches are combined and labelled as a range.
3. **Given** fewer than 100 games even then, **When** they are shown, **Then** the page says "insufficient data" with the number of games, and there is no Statistical Difficulty (I8).
4. **Given** a win rate of 53%, 51%, 49%, 47% or 46.9%, **When** the Statistical Difficulty is shown, **Then** it is 1, 2, 3, 4 or 5.
5. **Given** a Matchup with a Verdict and a Statistical Difficulty, **When** both are shown, **Then** they are labelled apart and never averaged (I10).
6. **Given** two Archetypes with enough collected games in a Lane, **When** their Archetype Matchup is opened, **Then** the win rate between them is shown with its number of games, instead of "not yet available" (I11, I18).
7. **Given** the radial graph on a Focus Champion page, **When** the user switches to the statistical signal, **Then** Opponents are coloured by Statistical Difficulty, and those without enough games stay neutral.

---

### User Story 6 - Review my own games (Priority: P2)

The user's own games appear next to the pros' and Challengers' for the same Matchup. Their heavy losses are easy to find, because that's where Dopa says to start.

**Why this priority**: The study method starts from one's own losses, but lists of other people's games are already useful without it.

**Independent Test**: Set a Riot ID, collect, and check that only that player's Focus Champion games appear under Yours and that no statistic changes.

**Acceptance Scenarios**:

1. **Given** the user's Riot ID is set, **When** games are collected, **Then** their recent solo queue games on a Focus Champion in its Lane are included, whatever their rank.
2. **Given** one of the user's games was a stomp, **When** the Stomps list is shown, **Then** the game is in it, marked as theirs.
3. **Given** the user's own games, **When** any statistic is calculated, **Then** they are not part of it (I20).
4. **Given** no Riot ID is set, **When** the Yours list is opened, **Then** it explains how to set one, and everything else works.

---

### User Story 7 - Show a General Concept in a real game (Priority: P3)

On the Wave management page, the user or Claude attaches a pro game with a note saying what to look at. It can be older than 12 months, because concepts outlast Patches.

**Why this priority**: Adds real examples to concept pages that already work without them.

**Independent Test**: Attach a 2023 pro game to a concept and check that it shows there, with its note, and in no Matchup's Pro list.

**Acceptance Scenarios**:

1. **Given** a pro game from 2023 or later, **When** it is attached to a General Concept with a note, **Then** the concept page shows it with players, champions, tournament, date and the note, and opens its game sheet.
2. **Given** a pro game from before 2023, **When** it is attached, **Then** it is reported as invalid and not shown.
3. **Given** an attached game without a note, **When** content is loaded, **Then** it is reported as invalid.

---

### User Story 8 - Compare my game with a reference game (Priority: P3)

The user opens their Orianna into Syndra loss, picks Knight's game in the same Matchup, and sees both on the same charts, along with both builds and level timings.

**Why this priority**: The strongest way to use both lists together (Coach Mysterias's review), but it depends on all the lists and sheets before it.

**Independent Test**: Compare two known games and check that every line and timing belongs to the right game.

**Acceptance Scenarios**:

1. **Given** one of the user's games, **When** they choose to compare it, **Then** they can pick any pro or Challenger game of the same Matchup where the same champion was played.
2. **Given** two games are compared, **When** the comparison is shown, **Then** gold, CS and XP of the studied champion in both games share one chart each, clearly labelled, with level timings, backs and item order next to each other.
3. **Given** games of different lengths, **When** they are compared, **Then** the shorter line simply ends.

### Edge Cases

- A game that ends before 15 minutes has no gap at 15. For the Stomps list its gap is taken at its last full minute, and the row says so. It counts in win rate but not in the averages at 15.
- A remake (a game cancelled in its first minutes) is ignored everywhere.
- Two Focus Champions facing each other: the game belongs to one Matchup and can be read from both sides (ADR 0002).
- One game can hold a Focus Champion in both Mid and Bot. Each Lane counts once in its own Matchup.
- Players who swapped lanes: the lanes recorded for the game are used. In pro games Leaguepedia's roles are used, because the game data's own positions were wrong for them.
- A game that qualifies both as Challenger and as a stomp is listed under Stomps only.
- Riot or Leaguepedia is unreachable, or asks to slow down: the run waits and retries, continues with the others, and reports what it couldn't get.
- A new Patch arrives: the statistics of the previous Patch stay visible, labelled, until the new one has enough games.
- A champion that didn't exist in the Catalog when games were collected is reported, and its games are kept until the Catalog is refreshed.
- A note was written on a game that would now be deleted for age: the game and its note stay.

## Requirements *(mandatory)*

### Functional Requirements

**Collecting**

- **FR-001**: The user MUST be able to start collecting with one command. It MUST end by itself after one hour by default, and the user MUST be able to choose another duration or stop it at any time without losing what was collected (D28.4).
- **FR-002**: A run MUST read ranked solo queue games of Emerald and above from Brazil, EU West and Korea, at the same time, within Riot's limits (D3.2, D3.11).
- **FR-003**: Collecting MUST cover every Matchup of every Focus Champion in its Lane. Adding a Focus Champion MUST need no code change.
- **FR-004**: A new run MUST continue from earlier runs, and no game may be stored or counted twice in a Lane (I21).
- **FR-005**: Each solo queue game MUST carry its server, Patch and rank at the time of collecting. A Challenger game is one where at least one of the two laners is in Challenger, and it shows that laner's LP. When a laner's own rank isn't known, the rank of the player the game was found through is used and the app says it is approximate.
- **FR-006**: Collecting MUST also read pro games from Leaguepedia, credited, for the Focus Champions in their Lane (D28.15).
- **FR-007**: A game sheet MUST be kept for every collected game with a Focus Champion, including who played which champion on both teams and the team gold gap per minute, so that later analysis can compare items, timings and results (D28.18, D29.1). Games without a Focus Champion MUST keep only what Archetype figures need.
- **FR-008**: Solo queue games more than three Patches old MUST be deleted, unless the user wrote a note on them. Pro and own games MUST be kept.
- **FR-009**: No solo queue player's name or identifier may be stored or shown (I14). The user's Riot ID and the Riot key MUST live only in local settings, never in either repository, and MUST NOT be shown in output.
- **FR-010**: Each run MUST end with a plain summary, including anything it couldn't collect and why.
- **FR-011**: Collecting MUST be separate from the app. The app MUST keep working fully offline with whatever has been collected (FR-040 of feature 001).
- **FR-012**: Collected games MUST NOT be stored in the public code repository.

**Games page**

- **FR-013**: Every Matchup MUST have a page of its own for games and statistics, linked from the Matchup page and from Before the game. The Matchup page MUST NOT list games itself (D28.10).
- **FR-014**: The page MUST offer four lists, Pro, Challenger, Stomps and Yours, shown one at a time with the number of games in each.
- **FR-015**: Every row MUST show both champions, who won the lane by gold, who won the game, date, Patch, and the gold, CS and XP gap at 15 minutes, all from the perspective of the champion being viewed.
- **FR-016**: The Pro list MUST show games of the last 12 months, newest first: those of the Lane's reference players first, then other pros' under a separate heading (D28.7, D28.8). The reference players MUST be changeable without code.
- **FR-017**: The Challenger list MUST show Challenger games that are not stomps, highest LP first, with LP and server (D28.6).
- **FR-018**: The Stomps list MUST show solo queue and own games where the laners were at least 1,500 gold, 40 CS or 1,500 XP apart at 15 minutes, showing which limits were passed, orderable by gold, CS or XP gap (gold first), and filterable by whether the viewed champion was ahead or behind (D28.5).
- **FR-019**: Solo queue lists MUST be filterable by server.
- **FR-020**: The Yours list MUST show the user's games of this Matchup, newest first, at any rank.
- **FR-021**: An empty list MUST say why it is empty and what would fill it.

**Game sheet**

- **FR-022**: A game sheet MUST show, for the two laners: gold, CS and XP gap per minute; times of levels 2, 3, 6 and 11; first back; items in order with times; runes; summoner spells; skill order; and kills and deaths between or involving them before 15 minutes (D28.11).
- **FR-023**: Data that isn't available for a game MUST be named as unavailable, never shown as zero or left out silently.
- **FR-024**: A pro game's sheet MUST name the players, tournament and date, credit Leaguepedia, and offer the video link when there is one.
- **FR-025**: The user MUST be able to add, change and delete one "What decided it?" note per game. It is the user's own data, credited to Me (D28.12).
- **FR-026**: The user MUST be able to compare one of their own games with a pro or Challenger game of the same Matchup and champion, as in US8 (D28.12).

**Statistics**

- **FR-027**: Each Matchup's statistics MUST show win rate, average gold, CS and XP gap at 15 minutes, and win rate by game length, from solo queue games of Emerald and above only (I7, I20).
- **FR-028**: Every figure MUST show its number of games. Under 100 games it MUST show "insufficient data (N games)" instead of a value (I8). This applies to each game-length group as well.
- **FR-029**: When the current Patch has under 100 games, the last two and then three Patches MUST be combined, labelled as a range (D3.10).
- **FR-030**: Statistics MUST be filterable by rank (Emerald, Diamond, Master and above), Patch and server. The default combines all three servers and all ranks.
- **FR-031**: Statistical Difficulty MUST follow the viewed champion's win rate: 1 at 53% or more, 2 from 51%, 3 from 49%, 4 from 47%, 5 below (D28.14). It uses the unfiltered default, so it means the same everywhere.
- **FR-032**: Statistical Difficulty MUST appear on the Matchup page's Statistics Section, in the Focus Champion's table and as the statistical signal of the radial graph, always apart from the Verdict (I10).
- **FR-033**: Archetype Matchup pages MUST show the win rate between the two Archetypes from all collected games in the Lane, including those without a Focus Champion, by Primary Archetype (I11, I18).
- **FR-034**: Own statistics, pro games and Third-party References MUST never be combined into one figure (I9, I20). References from LoLalytics and gol.gg stay hand-recorded and credited (D28.17).
- **FR-035**: The statistics prototype with sample data MUST be removed once real statistics exist, so sample numbers can't be mistaken for real ones.

**General Concepts**

- **FR-036**: A General Concept MUST accept attached pro games from 2023 or later, each with a required note on what to look at. They are chosen by hand and written in the content, and invalid ones are reported (D28.8).

### Key Entities *(include if feature involves data)*

- **Game**: one Lane of one match: Matchup, server or tournament, date, Patch, length, who won, and the gaps at 15 minutes. It is a solo queue game, a pro game or an own game.
- **Game Sheet**: the detail of a Game: gaps per minute, level times, backs, items, runes, spells, skill order, kills.
- **Reference Player**: a pro whose games come first, for one Lane.
- **Game Note**: the user's "What decided it?" text on one Game.
- **Matchup Statistics**: the figures of one Matchup for a Patch or range, rank and server, each with its number of games.
- **Statistical Difficulty**: 1 to 5, derived from Matchup Statistics.
- **Collecting Run**: when it ran, for how long, what it kept and what failed.
- **Attached Game**: a pro game linked to a General Concept with a note.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A one-hour run keeps at least 2,000 Lanes with a Focus Champion, with no action from the user after starting it.
- **SC-002**: One hour of collecting adds less than 30 MB.
- **SC-003**: From a Matchup page, the user opens a game sheet in at most 3 clicks.
- **SC-004**: Every games, statistics and game sheet page opens in under 1 second with 100,000 collected games.
- **SC-005**: For a test set of games with known results, 100% of lists, gaps and statistics match a hand calculation.
- **SC-006**: Orianna into Viktor and Akali into Annie each show at least 5 pro games of the reference players from the last 12 months.
- **SC-007**: A search of everything collected finds no solo queue player name or identifier, and neither the Riot key nor the Riot ID appears in either repository.
- **SC-008**: Stopping a run at any moment loses at most the game being read.
- **SC-009**: With the network disconnected, every page works as before.

## Assumptions

- In a sample of 174 lanes, 32% reached 1,500 gold, 7% reached 40 CS, 18% reached 1,500 XP and 38% reached at least one. So ordering by gap matters more than the limits. The limits are settings that can be changed in one place.
- "First back" is the first purchase after leaving the starting area, because the data records purchases, not recalls.
- Lane kills and deaths are those before 15 minutes.
- Own games are ranked solo queue only.
- The user's Riot account is on the Brazilian server.
- Game-length groups are under 25, 25–30, 30–35 and over 35 minutes.
- Popular Matchups are expected to need several hours of collecting to reach 100 games, and rare ones may never reach it. That is acceptable: "insufficient data" is an honest answer.
- Leaguepedia may need a free login if its limits get in the way. The user would create that account.
- About a quarter of the reference players' 2026 games have no minute-by-minute data.

**Next feature, not part of this one**: analysing the collected games for a "path to victory" (D29). This feature only makes sure the needed data is kept.

**Out of scope**: replays and video recording; looking up solo queue players' names; Chinese ranked games; filling in the Game Log from own games; automatic collection from gol.gg, LoLalytics or DPM; top, jungle and support.

## Dependencies

- A valid personal Riot key (working since 2026-12-27) and Riot's policies, to be checked again before building (constitution, Governance).
- Leaguepedia's public API, offered without guarantees. If it goes away, collected pro games stay and no new ones arrive.
- Feature 001: Matchup pages, Focus Champion table and radial graph, Archetype Matchup pages, General Concept pages and the Catalog.
