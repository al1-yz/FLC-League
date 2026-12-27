import type { DatabaseSync } from "node:sqlite";
import type { MatchupKey } from "../content/domain.ts";
import { GAP_MINUTE, STOMP_LIMITS, type Gaps, type Server, type Tier } from "./rules.ts";
import { openForReading } from "./store.ts";

export type GameOrder = keyof Gaps;
/** `ahead`: the champion being viewed led in the gap that made the game a Stomp. */
export type LaneFilter = "ahead" | "behind";

/** One game in a list, seen from the champion being viewed: a positive gap is theirs. */
export type GameRow = {
  id: string;
  date: string;
  patch: string;
  server: Server;
  won: boolean;
  gaps: Gaps;
  /** The minute the gaps were taken at, when the game ended before 15. */
  minute?: number;
  /** Which limits made it a Stomp. */
  passed: (keyof Gaps)[];
  tier: Tier;
  /** False when the rank is that of the player the game was found through. */
  exactTier: boolean;
  lp?: number;
  /** Whose LP it is. */
  lpOf?: string;
};
export type GameList = { total: number; games: GameRow[] };
export type LastRun = { endedAt: string; lanes: number };

const LIST_SIZE = 50;
const GAPS = ["gold", "cs", "xp"] as const;
const IS_STOMP = `(${GAPS.map((g) => `abs(${g}) >= ${STOMP_LIMITS[g]}`).join(" OR ")})`;
/** The first limit passed, gold before CS before XP, decides who was ahead in a Stomp. */
const DECIDING = `CASE WHEN abs(gold) >= ${STOMP_LIMITS.gold} THEN gold WHEN abs(cs) >= ${STOMP_LIMITS.cs} THEN cs ELSE xp END`;

type StoredGame = {
  match_id: string; a: string; date: string; patch: string; server: Server; winner: 0 | 1;
  gold: number; cs: number; xp: number; gap_minute: number; tier: Tier; lp: number | null; lp_of: string | null; tier_exact: number;
};

/** Answers questions about collected games. Everything is empty until something was collected. */
export function openGames(contentDir: string) {
  function read<T>(empty: T, query: (db: DatabaseSync) => T): T {
    const db = openForReading(contentDir);
    if (!db) return empty;
    try {
      return query(db);
    } finally {
      db.close();
    }
  }

  function list(matchup: MatchupKey, perspective: string, where: string, order: string, server?: Server): GameList {
    const [lane, pair] = matchup.split("/");
    const [a, b] = pair.split("--");
    // Gaps are stored as A minus B; from B's side every sign turns around.
    const sign = perspective === a ? 1 : -1;
    const filter = `lane = ? AND a = ? AND b = ? AND gold IS NOT NULL ${server ? "AND server = ?" : ""} AND ${where.replaceAll(":sign", String(sign))}`;
    const values = [lane, a, b, ...(server ? [server] : [])];
    return read({ total: 0, games: [] }, (db) => {
      const { total } = db.prepare(`SELECT count(*) total FROM game WHERE ${filter}`).get(...values) as { total: number };
      const games = db.prepare(`SELECT * FROM game WHERE ${filter} ORDER BY ${order}, date DESC, match_id LIMIT ${LIST_SIZE}`).all(...values) as StoredGame[];
      return {
        total,
        games: games.map((g) => ({
          id: g.match_id,
          date: g.date,
          patch: g.patch,
          server: g.server,
          won: (g.winner === 0) === (perspective === a),
          gaps: { gold: g.gold * sign, cs: g.cs * sign, xp: g.xp * sign },
          ...(g.gap_minute < GAP_MINUTE && { minute: g.gap_minute }),
          passed: GAPS.filter((k) => Math.abs(g[k]) >= STOMP_LIMITS[k]),
          tier: g.tier,
          exactTier: Boolean(g.tier_exact),
          ...(g.lp !== null && { lp: g.lp }),
          ...(g.lp_of !== null && { lpOf: g.lp_of }),
        })),
      };
    });
  }

  return {
    /** Challenger games whose lane stayed close, highest LP first (FR-017). */
    challenger: (matchup: MatchupKey, perspective: string, { server }: { server?: Server } = {}) =>
      list(matchup, perspective, `kind = 'solo' AND tier = 'CHALLENGER' AND NOT ${IS_STOMP}`, "lp DESC", server),

    /** Games where one laner got crushed, biggest gap first (FR-018). */
    stomps: (matchup: MatchupKey, perspective: string, { server, order = "gold", lane }: { server?: Server; order?: GameOrder; lane?: LaneFilter } = {}) =>
      list(matchup, perspective, `${IS_STOMP}${lane ? ` AND (${DECIDING}) * :sign ${lane === "ahead" ? ">" : "<"} 0` : ""}`, `abs(${order}) DESC`, server),

    lastRun: () =>
      read<LastRun | undefined>(undefined, (db) => {
        const run = db.prepare("SELECT ended_at, summary FROM run ORDER BY started_at DESC LIMIT 1").get() as { ended_at: string; summary: string } | undefined;
        return run && { endedAt: run.ended_at, lanes: (JSON.parse(run.summary) as { lanes: number }).lanes };
      }),
  };
}
