import type { DatabaseSync } from "node:sqlite";
import type { Lane, MatchupKey } from "../content/domain.ts";
import { GAP_MINUTE, STOMP_LIMITS, type Gaps, type Server, type Tier } from "./rules.ts";
import type { GameSheet } from "./sheet.ts";
import { proIdOf } from "./pro-id.ts";
import { openForReading, unpackSheet } from "./store.ts";
import { matchupStatistics, opponentDifficulty, pooledWinRate, sortPatches, type MatchupStatistics, type OpponentDifficulty, type StatisticsFilter, type WinRate } from "./statistics.ts";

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
  /** Missing when Riot had no minute-by-minute data. */
  gaps?: Gaps;
  /** The minute the gaps were taken at, when the game ended before 15. */
  minute?: number;
  /** Which limits made it a Stomp. */
  passed: (keyof Gaps)[];
  /** The champion the user played, when this is their own game; those carry no rank. */
  playedAs?: string;
  tier?: Tier;
  /** False when the rank is that of the player the game was found through. */
  exactTier: boolean;
  lp?: number;
  /** Whose LP it is. */
  lpOf?: string;
};
export type GameList = { total: number; games: GameRow[] };

/** A pro game in a list, seen from the champion being viewed. */
export type ProRow = {
  id: string;
  date: string;
  patch: string;
  won: boolean;
  /** Missing when the game has no minute-by-minute data. */
  gaps?: Gaps;
  minute?: number;
  /** Yours first. */
  players: [string, string];
  teams: [string, string];
  tournament: string;
  pageUrl: string;
  videoUrl?: string;
};
export type ProList = {
  /** Reference players' games: the first group with any game of this Matchup. */
  reference: ProRow[];
  /** The names whose games are shown, and those of higher priority without one. */
  shown: string[];
  missing: string[];
  others: ProRow[];
  total: number;
};

/** One game with everything known about it, from the side of the champion being viewed (index 0). */
export type GameDetail = {
  id: string;
  date: string;
  patch: string;
  minutes: number;
  won: boolean;
  server?: Server;
  tier?: Tier;
  exactTier: boolean;
  playedAs?: string;
  lp?: number;
  lpOf?: string;
  pro?: Pick<ProRow, "players" | "teams" | "tournament" | "pageUrl" | "videoUrl">;
  sheet?: GameSheet;
};
export type LastRun = { endedAt: string; lanes: number };

const LIST_SIZE = 50;
const GAPS = ["gold", "cs", "xp"] as const;
const IS_STOMP = `(${GAPS.map((g) => `abs(${g}) >= ${STOMP_LIMITS[g]}`).join(" OR ")})`;
/** The first limit passed, gold before CS before XP, decides who was ahead in a Stomp. */
const DECIDING = `CASE WHEN abs(gold) >= ${STOMP_LIMITS.gold} THEN gold WHEN abs(cs) >= ${STOMP_LIMITS.cs} THEN cs ELSE xp END`;

type StoredGame = {
  match_id: string; a: string; date: string; patch: string; server: Server; winner: 0 | 1;
  gold: number; cs: number; xp: number; gap_minute: number; tier: Tier | null; lp: number | null; lp_of: string | null; tier_exact: number | null;
  /** Which side the user played, in their own games. */
  mine: 0 | 1 | null;
};

type StoredPro = { player_a: string; player_b: string; team_a: string; team_b: string; tournament: string; page_url: string; video_url: string | null };

/** Side 0 is champion A, side 1 is champion B; the viewed champion comes first. */
type Side = 0 | 1;
const first = <T>([a, b]: [T, T], side: Side): [T, T] => (side === 0 ? [a, b] : [b, a]);
const turn = (gaps: Gaps, side: Side): Gaps => (side === 0 ? gaps : { gold: -gaps.gold, cs: -gaps.cs, xp: -gaps.xp });
const proOf = (g: StoredPro, side: Side) => ({
  players: first([g.player_a, g.player_b], side),
  teams: first([g.team_a, g.team_b], side),
  tournament: g.tournament,
  pageUrl: g.page_url,
  ...(g.video_url && { videoUrl: g.video_url }),
});
const turnSheet = (s: GameSheet, side: Side): GameSheet =>
  side === 0
    ? s
    : {
        teams: first(s.teams, 1), gold: first(s.gold, 1), cs: first(s.cs, 1), xp: first(s.xp, 1), teamGold: s.teamGold.map((g) => -g), levels: first(s.levels, 1),
        bought: first(s.bought, 1), sold: first(s.sold, 1), skills: first(s.skills, 1), kills: s.kills, runes: first(s.runes, 1), spells: first(s.spells, 1),
      };

const newestPatch = (db: DatabaseSync) => sortPatches((db.prepare("SELECT DISTINCT patch FROM game WHERE kind = 'solo' UNION SELECT DISTINCT patch FROM lane_result").all() as { patch: string }[]).map((p) => p.patch))[0] ?? "0.0";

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
    const filter = `lane = ? AND a = ? AND b = ? ${server ? "AND server = ?" : ""} AND ${where.replaceAll(":sign", String(sign))}`;
    const values = [lane, a, b, ...(server ? [server] : [])];
    return read({ total: 0, games: [] }, (db) => {
      const { total } = db.prepare(`SELECT count(*) total FROM game WHERE ${filter}`).get(...values) as { total: number };
      const games = db.prepare(`SELECT game.*, own.side mine FROM game LEFT JOIN own ON own.match_id = game.match_id AND own.lane = game.lane WHERE ${filter.replaceAll("lane = ?", "game.lane = ?")} ORDER BY ${order}, date DESC, game.match_id LIMIT ${LIST_SIZE}`).all(...values) as StoredGame[];
      return {
        total,
        games: games.map((g) => ({
          id: g.match_id,
          date: g.date,
          patch: g.patch,
          server: g.server,
          won: (g.winner === 0) === (perspective === a),
          ...(g.gold !== null && { gaps: { gold: g.gold * sign, cs: g.cs * sign, xp: g.xp * sign } }),
          ...(g.gold !== null && g.gap_minute < GAP_MINUTE && { minute: g.gap_minute }),
          passed: GAPS.filter((k) => Math.abs(g[k]) >= STOMP_LIMITS[k]),
          ...(g.mine !== null && { playedAs: [a, b][g.mine] }),
          ...(g.tier && { tier: g.tier }),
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
      list(matchup, perspective, `gold IS NOT NULL AND kind = 'solo' AND tier = 'CHALLENGER' AND NOT ${IS_STOMP}`, "lp DESC", server),

    /** Games where one laner got crushed, biggest gap first (FR-018). */
    stomps: (matchup: MatchupKey, perspective: string, { server, order = "gold", lane }: { server?: Server; order?: GameOrder; lane?: LaneFilter } = {}) =>
      list(matchup, perspective, `kind IN ('solo', 'own') AND ${IS_STOMP}${lane ? ` AND (${DECIDING}) * :sign ${lane === "ahead" ? ">" : "<"} 0` : ""}`, `abs(${order}) DESC`, server),

    /** The user's own games, newest first, at any rank (FR-020). */
    yours: (matchup: MatchupKey, perspective: string) => list(matchup, perspective, "kind = 'own'", "date DESC"),

    /** Pro games since a day, reference players first (FR-016). */
    pro(matchup: MatchupKey, perspective: string, { groups, since }: { groups: string[][]; since: string }): ProList {
      const [lane, pair] = matchup.split("/");
      const [a, b] = pair.split("--");
      const side = perspective === a ? 0 : 1;
      const rows = read<ProRow[]>([], (db) =>
        (db.prepare("SELECT * FROM game JOIN pro USING (match_id, lane) WHERE lane = ? AND a = ? AND b = ? AND kind = 'pro' AND date >= ? ORDER BY date DESC, match_id").all(lane, a, b, since) as (StoredGame & StoredPro)[]).map((g) => ({
          id: g.match_id,
          date: g.date,
          patch: g.patch,
          won: g.winner === side,
          ...(g.gold !== null && { gaps: turn({ gold: g.gold, cs: g.cs, xp: g.xp }, side) }),
          ...(g.gold !== null && g.gap_minute < GAP_MINUTE && { minute: g.gap_minute }),
          ...proOf(g, side),
        })),
      );
      // Only a reference player on the viewed champion is a reference; on the other side it is one more pro game.
      const group = groups.findIndex((names) => rows.some((r) => names.includes(r.players[0])));
      const shown = group < 0 ? [] : groups[group];
      // Below, a reference player on the opponent's champion comes first: that is the lane to survive.
      const rank = (r: ProRow) => {
        const at = groups.findIndex((names) => names.includes(r.players[1]));
        return at < 0 ? groups.length : at;
      };
      const isReference = (r: ProRow) => shown.includes(r.players[0]);
      return {
        reference: rows.filter(isReference),
        shown: shown.filter((name) => rows.some((r) => r.players[0] === name)),
        missing: groups.slice(0, group < 0 ? undefined : group).flat(),
        others: rows.filter((r) => !isReference(r)).sort((x, y) => rank(x) - rank(y)),
        total: rows.length,
      };
    },

    game(id: string, lane: Lane, perspective: string): GameDetail | undefined {
      return read<GameDetail | undefined>(undefined, (db) => {
        const g = db.prepare("SELECT game.*, pro.*, own.side mine FROM game LEFT JOIN pro USING (match_id, lane) LEFT JOIN own ON own.match_id = game.match_id AND own.lane = game.lane WHERE game.match_id = ? AND game.lane = ?").get(id, lane) as (StoredGame & { b: string; minutes: number } & Partial<StoredPro>) | undefined;
        if (!g || (perspective !== g.a && perspective !== g.b)) return undefined;
        const side = perspective === g.a ? 0 : 1;
        const stored = db.prepare("SELECT data FROM sheet WHERE match_id = ? AND lane = ?").get(id, lane) as { data: Uint8Array } | undefined;
        return {
          id,
          date: g.date,
          patch: g.patch,
          minutes: g.minutes,
          won: g.winner === side,
          ...(g.server && { server: g.server }),
          ...(g.tier && { tier: g.tier }),
          exactTier: Boolean(g.tier_exact),
          ...(g.lp !== null && { lp: g.lp }),
          ...(g.lp_of !== null && { lpOf: g.lp_of }),
          ...(g.mine !== null && { playedAs: [g.a, g.b][g.mine] }),
          ...(g.player_a && { pro: proOf(g as StoredPro, side) }),
          ...(stored && { sheet: turnSheet(unpackSheet(stored.data), side) }),
        };
      });
    },

    /** Our own figures of a Matchup, from solo queue games only (FR-027), and the Patches that can be asked for. */
    statistics(matchup: MatchupKey, perspective: string, filter: StatisticsFilter = {}): MatchupStatistics & { available: string[] } {
      const [lane, pair] = matchup.split("/");
      const [a, b] = pair.split("--");
      const side = perspective === a ? 0 : 1;
      return read({ ...matchupStatistics([], "0.0"), available: [] }, (db) => {
        const rows = db.prepare("SELECT patch, server, tier, minutes, winner, gold, cs, xp, gap_minute FROM game WHERE kind = 'solo' AND lane = ? AND a = ? AND b = ?").all(lane, a, b) as (StoredGame & { minutes: number })[];
        const games = rows.map((g) => ({
          patch: g.patch,
          server: g.server,
          tier: g.tier!,
          minutes: g.minutes,
          won: g.winner === side,
          ...(g.gold !== null && { gaps: turn({ gold: g.gold, cs: g.cs, xp: g.xp }, side), gapMinute: g.gap_minute }),
        }));
        return { ...matchupStatistics(games, newestPatch(db), filter), available: sortPatches(games.map((g) => g.patch)) };
      });
    },

    /** How often one group of champions beats another in a Lane, from every collected solo queue game (FR-033). */
    winRateBetween(lane: Lane, mine: string[], theirs: string[]): WinRate {
      if (!mine.length || !theirs.length) return { insufficient: true, games: 0 };
      return read<WinRate>({ insufficient: true, games: 0 }, (db) => {
        const marks = (list: string[]) => list.map(() => "?").join(",");
        const rows = db
          .prepare(
            `SELECT patch, count(*) games, sum(won) wins FROM (
               SELECT patch, winner = 0 won FROM lane_result WHERE lane = ? AND a IN (${marks(mine)}) AND b IN (${marks(theirs)})
               UNION ALL SELECT patch, winner = 1 won FROM lane_result WHERE lane = ? AND b IN (${marks(mine)}) AND a IN (${marks(theirs)})
             ) GROUP BY patch`,
          )
          .all(lane, ...mine, ...theirs, lane, ...mine, ...theirs) as { patch: string; games: number; wins: number }[];
        return pooledWinRate(rows, newestPatch(db));
      });
    },

    /** A pro game attached to a General Concept, once it was collected (FR-036). */
    attached(game: string, lane: Lane): { id: string; champions: [string, string]; sheet: boolean; videoUrl?: string } | undefined {
      return read<{ id: string; champions: [string, string]; sheet: boolean; videoUrl?: string } | undefined>(undefined, (db) => {
        const g = db.prepare("SELECT a, b, gold IS NOT NULL sheet, video_url FROM game JOIN pro USING (match_id, lane) WHERE match_id = ? AND lane = ?").get(proIdOf(game), lane) as
          | { a: string; b: string; sheet: number; video_url: string | null }
          | undefined;
        return g && { id: proIdOf(game), champions: [g.a, g.b], sheet: Boolean(g.sheet), ...(g.video_url && { videoUrl: g.video_url }) };
      });
    },

    /** Statistical Difficulty against every Opponent met, by Opponent id (FR-032). */
    difficulties(champion: string, lane: Lane): Record<string, OpponentDifficulty> {
      return read({}, (db) => {
        const rows = db
          .prepare(
            `SELECT CASE WHEN a = :me THEN b ELSE a END opponent, patch, count(*) games, sum((winner = 0) = (a = :me)) wins
             FROM game WHERE kind = 'solo' AND lane = :lane AND (a = :me OR b = :me) GROUP BY opponent, patch`,
          )
          .all({ me: champion, lane }) as { opponent: string; patch: string; games: number; wins: number }[];
        const newest = newestPatch(db);
        return Object.fromEntries([...Map.groupBy(rows, (r) => r.opponent)].map(([opponent, perPatch]) => [opponent, opponentDifficulty(perPatch, newest)]));
      });
    },

    lastRun: () =>
      read<LastRun | undefined>(undefined, (db) => {
        const run = db.prepare("SELECT ended_at, summary FROM run ORDER BY started_at DESC LIMIT 1").get() as { ended_at: string; summary: string } | undefined;
        return run && { endedAt: run.ended_at, lanes: (JSON.parse(run.summary) as { lanes: number }).lanes };
      }),
  };
}
