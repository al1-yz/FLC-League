# Quickstart & Validation: Games and Statistics (002)

Interfaces: [contracts/modules.md](contracts/modules.md). Fields: [data-model.md](data-model.md).

## Setup

`.env.local` has `RIOT_API_KEY`, and `RIOT_ID="name#tag"` for own games (the quotes matter: `#` starts a comment without them). Then:

```bash
npm run games:collect -- --minutes 5
npm run dev
```

## Validation scenarios

| # | Scenario | Expected | Covers |
|---|---|---|---|
| V1 | `npm test` | All suites pass, with a hand-calculated set of games | SC-005 |
| V2 | Collect for 5 minutes, twice | Both summaries show new games and nothing is stored twice | US1 |
| V3 | Press Ctrl+C during a run | It ends cleanly and the games so far are in the app | SC-008 |
| V4 | Collect with a wrong key | Stops at once, says where to replace it, doesn't print it | US1 |
| V5 | Open Orianna vs Viktor → Games → Pro | At least 5 games by the reference players, then other pros | US2, SC-006 |
| V6 | Stomps, order by CS | Biggest CS gap first; a 40 CS game under 1,500 gold is in the list | US3 |
| V7 | Open a sheet, write a note, reload | Note kept, and shown in the list | US4 |
| V8 | Statistics of a Matchup under 100 games | "Insufficient data" and no difficulty | US5 |
| V9 | Collect for one hour | At least 2,000 lanes, under 30 MB | SC-001, SC-002 |
| V10 | Search `games.db` and both repositories for the Riot ID, the key and player IDs | Nothing found | SC-007 |
| V11 | Disconnect the network | Every page works | SC-009 |
| V12 | `npm run test:e2e` | All flows pass | E2E |
