import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { gunzipSync, gzipSync } from "node:zlib";
import type { Lane } from "../content/domain.ts";
import { PATCHES_KEPT, patchesAgo, type Server, type Tier } from "./rules.ts";
import type { GameSheet, LaneGame, LaneMeeting } from "./sheet.ts";

export const gamesFile = (contentDir: string) => join(contentDir, "games", "games.db");

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS seen (match_id TEXT PRIMARY KEY, patch TEXT NOT NULL) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS game (
    match_id TEXT, lane TEXT, a TEXT NOT NULL, b TEXT NOT NULL, kind TEXT NOT NULL,
    server TEXT, patch TEXT NOT NULL, date TEXT NOT NULL, minutes INTEGER NOT NULL, winner INTEGER NOT NULL,
    gold INTEGER, cs INTEGER, xp INTEGER, gap_minute INTEGER,
    tier TEXT, lp INTEGER, lp_of TEXT, tier_exact INTEGER,
    PRIMARY KEY (match_id, lane)
  );
  CREATE INDEX IF NOT EXISTS game_a ON game (lane, a, b, patch);
  CREATE INDEX IF NOT EXISTS game_b ON game (lane, b, a, patch);
  CREATE TABLE IF NOT EXISTS sheet (match_id TEXT, lane TEXT, data BLOB NOT NULL, PRIMARY KEY (match_id, lane));
  CREATE TABLE IF NOT EXISTS lane_result (
    match_id TEXT, lane TEXT, a TEXT NOT NULL, b TEXT NOT NULL, patch TEXT NOT NULL, server TEXT NOT NULL, tier TEXT NOT NULL, winner INTEGER NOT NULL,
    PRIMARY KEY (match_id, lane)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS pro (
    match_id TEXT, lane TEXT, player_a TEXT NOT NULL, player_b TEXT NOT NULL, team_a TEXT, team_b TEXT,
    tournament TEXT NOT NULL, page_url TEXT NOT NULL, video_url TEXT, PRIMARY KEY (match_id, lane)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS own (match_id TEXT PRIMARY KEY, lane TEXT, side INTEGER) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS cursor (server TEXT, bracket TEXT, page INTEGER NOT NULL, position INTEGER NOT NULL, PRIMARY KEY (server, bracket)) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS run (started_at TEXT PRIMARY KEY, ended_at TEXT NOT NULL, summary TEXT NOT NULL) WITHOUT ROWID;
`;

/** Whose rank a game carries: the laner's own when it is known, else that of the player it was found through. */
export type GameRank = { tier: Tier; lp?: number; champion?: string; exact: boolean };
/** A tournament game, whose players may be named (D28.16). Pairs are for champion A and champion B. */
export type ProInfo = { players: [string, string]; teams: [string, string]; tournament: string; pageUrl: string; videoUrl?: string };
export type ProGame = Pick<LaneGame, "matchId" | "lane" | "champions" | "patch" | "date" | "minutes" | "winner" | "gaps" | "sheet"> & { pro: ProInfo };
export type Cursor = { page: number; position: number };

/** Opens the file for the app: nothing is created, and `undefined` means nothing was collected yet. */
export function openForReading(contentDir: string): DatabaseSync | undefined {
  const path = gamesFile(contentDir);
  return existsSync(path) ? new DatabaseSync(path, { readOnly: true }) : undefined;
}

export const packSheet = (sheet: GameSheet) => gzipSync(JSON.stringify(sheet));
export const unpackSheet = (data: Uint8Array) => JSON.parse(gunzipSync(data).toString("utf8")) as GameSheet;

/** The write side of `games.db` (ADR 0005), used by the collecting command only. */
export function openStore(contentDir: string) {
  mkdirSync(join(contentDir, "games"), { recursive: true });
  // The folder ignores itself: collected games never go into version control.
  writeFileSync(join(contentDir, "games", ".gitignore"), "*\n");
  const db = new DatabaseSync(gamesFile(contentDir));
  db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);

  const statements = {
    has: db.prepare("SELECT 1 FROM seen WHERE match_id = ?"),
    see: db.prepare("INSERT OR IGNORE INTO seen VALUES (?, ?)"),
    game: db.prepare("INSERT OR IGNORE INTO game VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"),
    sheet: db.prepare("INSERT OR IGNORE INTO sheet VALUES (?, ?, ?)"),
    result: db.prepare("INSERT OR IGNORE INTO lane_result VALUES (?, ?, ?, ?, ?, ?, ?, ?)"),
    dropGame: db.prepare("DELETE FROM game WHERE match_id = ? AND lane = ?"),
    hasSheet: db.prepare("SELECT 1 FROM sheet WHERE match_id = ? AND lane = ?"),
    pro: db.prepare("INSERT OR REPLACE INTO pro VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"),
    cursor: db.prepare("SELECT page, position FROM cursor WHERE server = ? AND bracket = ?"),
    moveCursor: db.prepare("INSERT OR REPLACE INTO cursor VALUES (?, ?, ?, ?)"),
    run: db.prepare("INSERT OR REPLACE INTO run VALUES (?, ?, ?)"),
  };
  const transaction = <T>(work: () => T): T => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = work();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  };

  return {
    has: (matchId: string) => Boolean(statements.has.get(matchId)),

    /** Stores one ranked match at once, so stopping never leaves half of it. */
    addRanked(match: { matchId: string; patch: string; server: Server }, games: { game: LaneGame; rank: GameRank }[], results: { meeting: LaneMeeting; winner: 0 | 1; tier: Tier }[]) {
      transaction(() => {
        statements.see.run(match.matchId, match.patch);
        for (const { game: g, rank } of games) {
          statements.game.run(
            g.matchId, g.lane, ...g.champions, "solo", match.server, g.patch, g.date, g.minutes, g.winner,
            g.gaps?.gold ?? null, g.gaps?.cs ?? null, g.gaps?.xp ?? null, g.gaps?.minute ?? null,
            rank.tier, rank.lp ?? null, rank.champion ?? null, rank.exact ? 1 : 0,
          );
          if (g.sheet) statements.sheet.run(g.matchId, g.lane, packSheet(g.sheet));
        }
        for (const { meeting, winner, tier } of results)
          statements.result.run(match.matchId, meeting.lane, ...meeting.champions, match.patch, match.server, tier, winner);
      });
    },

    hasOwn: (matchId: string) => Boolean(db.prepare("SELECT 1 FROM own WHERE match_id = ?").get(matchId)),

    /**
     * Marks a match as the user's own and keeps their Lane, if any. Whatever was stored about it as a
     * normal game goes away, because own games are never counted (I20). `side` is the champion they played.
     */
    addOwn(match: { matchId: string; patch: string; server: Server }, mine?: { game: LaneGame; side: 0 | 1 }) {
      transaction(() => {
        statements.see.run(match.matchId, match.patch);
        for (const table of ["game", "sheet", "lane_result"]) db.prepare(`DELETE FROM ${table} WHERE match_id = ?`).run(match.matchId);
        db.prepare("INSERT OR REPLACE INTO own VALUES (?, ?, ?)").run(match.matchId, mine?.game.lane ?? null, mine?.side ?? null);
        if (!mine) return;
        const { game: g } = mine;
        statements.game.run(
          g.matchId, g.lane, ...g.champions, "own", match.server, g.patch, g.date, g.minutes, g.winner,
          g.gaps?.gold ?? null, g.gaps?.cs ?? null, g.gaps?.xp ?? null, g.gaps?.minute ?? null, null, null, null, null,
        );
        if (g.sheet) statements.sheet.run(g.matchId, g.lane, packSheet(g.sheet));
      });
    },

    hasSheet: (matchId: string, lane: Lane) => Boolean(statements.hasSheet.get(matchId, lane)),

    /** Stores a pro game, replacing what was known about it: details can arrive in a later run. */
    addPro(g: ProGame) {
      transaction(() => {
        statements.dropGame.run(g.matchId, g.lane);
        statements.game.run(
          g.matchId, g.lane, ...g.champions, "pro", null, g.patch, g.date, g.minutes, g.winner,
          g.gaps?.gold ?? null, g.gaps?.cs ?? null, g.gaps?.xp ?? null, g.gaps?.minute ?? null, null, null, null, null,
        );
        const { players, teams, tournament, pageUrl, videoUrl } = g.pro;
        statements.pro.run(g.matchId, g.lane, ...players, ...teams, tournament, pageUrl, videoUrl ?? null);
        if (g.sheet) statements.sheet.run(g.matchId, g.lane, packSheet(g.sheet));
      });
    },

    cursor: (server: Server, bracket: string): Cursor => (statements.cursor.get(server, bracket) as Cursor | undefined) ?? { page: 1, position: 0 },
    moveCursor: (server: Server, bracket: string, { page, position }: Cursor) => void statements.moveCursor.run(server, bracket, page, position),

    /** Deletes solo queue games more than three Patches old, except those in `keep` (FR-008). */
    deleteOld(currentPatch: string, keep: { game: string; lane: Lane }[] = []): number {
      const patches = (db.prepare("SELECT DISTINCT patch FROM seen").all() as { patch: string }[])
        .map((p) => p.patch)
        .filter((p) => patchesAgo(p, currentPatch) > PATCHES_KEPT);
      const kept = new Set(keep.map((k) => `${k.game}/${k.lane}`));
      return transaction(() => {
        let deleted = 0;
        for (const patch of patches) {
          const old = db.prepare("SELECT match_id, lane FROM game WHERE kind = 'solo' AND patch = ?").all(patch) as { match_id: string; lane: string }[];
          for (const g of old.filter((g) => !kept.has(`${g.match_id}/${g.lane}`))) {
            db.prepare("DELETE FROM game WHERE match_id = ? AND lane = ?").run(g.match_id, g.lane);
            db.prepare("DELETE FROM sheet WHERE match_id = ? AND lane = ?").run(g.match_id, g.lane);
            deleted++;
          }
          db.prepare("DELETE FROM lane_result WHERE patch = ?").run(patch);
          db.prepare("DELETE FROM seen WHERE patch = ?").run(patch);
        }
        return deleted;
      });
    },

    saveRun: (startedAt: Date, endedAt: Date, summary: unknown) => void statements.run.run(startedAt.toISOString(), endedAt.toISOString(), JSON.stringify(summary)),
    close: () => db.close(),
  };
}
export type GameStore = ReturnType<typeof openStore>;
