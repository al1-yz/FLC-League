# Implementation Plan: Games and Statistics

**Branch**: `002-games-and-statistics` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-games-and-statistics/spec.md`

## Summary

A command, `npm run games:collect`, reads ranked games from the Riot API on three servers in
parallel and pro games from Leaguepedia, and reduces each to a compact game sheet in a local SQLite
file. A new **Games module** answers every question the app asks about them: lists, sheets,
statistics, Statistical Difficulty and Archetype figures. A new page per Matchup shows them. Notes,
attached games and reference players are YAML in the content repository, like everything else people
write.

## Technical Context

**Language/Version**: TypeScript, Node 24

**Primary Dependencies**: none new. Node's built-in `node:sqlite` and `node:zlib`; Next.js 16, React 19 and Zod 4 as in feature 001. Charts are plain SVG.

**Storage**: SQLite file `<content repo>/games/games.db`, ignored by git (ADR 0005); YAML for `me/game-notes.yaml`, `config/reference-players.yaml` and games attached to General Concepts

**Testing**: Vitest at the module interfaces with recorded, anonymised API answers; Playwright with a small generated `games.db`

**Target Platform**: Desktop browser on localhost (Windows, Linux)

**Project Type**: Local web application + command-line script

**Performance Goals**: every page < 1 s with 100,000 games (SC-004); 2,000 lanes per hour (SC-001)

**Constraints**: 20 requests per second and 100 per two minutes, per server; app offline at runtime; no solo queue player data stored; no paid service

**Scale/Scope**: up to a few hundred thousand lanes; about 7 KB per sheet, 1.5–2 KB compressed

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How the design complies | Status |
|---|---|---|
| I. Credit & Paraphrase | Every pro game carries its Leaguepedia credit and link; statistics are labelled as our own, from the Riot API | ✅ |
| II. Permitted Data Access Only | Two clients exist, Riot and Leaguepedia's public API, both used only by the command. gol.gg and LoLalytics have none | ✅ |
| III. Honest Statistics | The Games module never returns a figure under 100 games; ranges are labelled; player identifiers live in memory during a run and are never written | ✅ |
| IV. Never Blend Perspectives | Verdict and Statistical Difficulty come from different modules and are shown side by side | ✅ |
| V. Local, $0, Personal | One file on disk, no service. No AI in the app: Claude reads the same file from outside for feature 003 | ✅ |
| VI. Simplicity & Ubiquitous Language | One new module and one command. A database is justified by SC-004 (ADR 0005) | ✅ |
| VII. Test Through Interfaces | The collector takes its two sources as parameters, so tests run it end to end with recorded answers | ✅ |

**Post-design re-check (after Phase 1)**: still passing.

## Project Structure

### Documentation (this feature)

```text
specs/002-games-and-statistics/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── modules.md
│   └── files.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/
├── games/                       # Games module (deep): the only code that knows about games.db
│   ├── store.ts                 # open, migrate, add, delete old
│   ├── sheet.ts                 # match + timeline → Game + GameSheet (pure)
│   ├── queries.ts               # lists, sheet, statistics, difficulty, archetypes
│   └── index.ts
├── collector/                   # used by the command only, never imported by the app
│   ├── riot.ts                  # Riot client with a request budget per server
│   ├── leaguepedia.ts           # pro games, their data and video links
│   └── collect.ts               # what to read next, until time runs out
├── app/[lane]/matchup/[pair]/games/page.tsx            # Pro | Challenger | Stomps | Yours | Statistics
├── app/[lane]/matchup/[pair]/games/[game]/page.tsx     # game sheet, ?with=<game> compares
├── content/                     # + reference players, attached games on concepts
├── user-data/                   # + game notes
└── ui/                          # GameList, GapChart, GameSheet, StatisticsPanel
scripts/games-collect.ts
tests/games/, tests/collector/, tests/e2e/games.spec.ts
```

**Structure Decision**: `collector` writes through `games/store`, and the app reads through
`games/queries`. Neither the app nor the Content module imports `collector`, which keeps the
network out of the app (FR-011).

## Order of work

Each step works on its own and can be tried in the app.

1. Riot collecting for one server, sheets and store, then all three servers and resuming (US1)
2. Games page with Challenger and Stomps (US3)
3. Game sheet and notes (US4)
4. Pro games and reference players (US2)
5. Own games (US6)
6. Statistics and difficulty, then table, graph and Archetypes (US5)
7. Games attached to General Concepts (US7)
8. Comparison (US8)

## Complexity Tracking

| Addition | Why needed | Simpler alternative rejected because |
|---|---|---|
| A database beside the YAML files | Ordering and counting 100,000 games under 1 s (SC-004) | Reading files for each page can't meet it (ADR 0005) |
