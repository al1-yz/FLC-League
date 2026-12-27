# Contract: Module Interfaces (002)

## Command

```
npm run games:collect                     → one hour, all servers
npm run games:collect -- --minutes 480    → e.g. overnight
npm run games:collect -- --only pro       → pro games only
```

Prints progress per server and ends with the summary of FR-010. Ctrl+C ends it cleanly. It never
prints the key, the Riot ID or a player's name. Settings come from `.env.local`: `RIOT_API_KEY`
(required), `RIOT_ID` (optional).

## Games module (read side, used by the app)

```ts
openGames(contentDir): Games                       // works, empty, when nothing was collected

games.lists(matchup, perspective, {server?, order?, lane?}): GameLists   // pro, challenger, stomps, yours
games.sheet(gameId, perspective): GameSheetView | undefined
games.statistics(matchup, perspective, {tier?, patch?, server?}): MatchupStatistics
games.difficulties(champion, lane): Map<ChampionId, Difficulty>          // table and radial graph
games.archetypeFigure(archetypeMatchup): Figure
games.lastRun(): RunSummary | undefined
```

- `Figure` = `{ value, games, patches }` or `{ insufficient: true, games }`. Nothing under 100 games can reach the UI as a number.
- **Hides**: SQL, compression, which side is A or B, Patch pooling, limits of a stomp.

## Games module (write side, used by the command)

```ts
store.has(matchId): boolean
store.add(game, sheet?, laneResults): void         // one transaction per match (SC-008)
store.deleteOld(currentPatch, keep: gameIds): number
```

## Sheet builder (pure)

```ts
readGame(match, timeline?, roles?): { games, laneResults }
```

The same function reads Riot and Leaguepedia data. Tested with recorded, anonymised games.

## UserData module (added)

```ts
saveGameNote(dir, game, text): Result
deleteGameNote(dir, gameId): Result
```
