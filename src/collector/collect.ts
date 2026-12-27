import type { Lane } from "../content/domain.ts";
import { isStomp, PATCHES_KEPT, patchesAgo, type FocusChampions, type Server, type Tier } from "../games/rules.ts";
import { isRemake, lanesOf, patchOf, readLane, type LaneMeeting } from "../games/sheet.ts";
import type { GameRank, GameStore } from "../games/store.ts";
import { KeyRefused, Stopped, type RankedPlayer, type RankedSource } from "./riot.ts";

export type RunSummary = {
  /** Matches read from Riot. */
  read: number;
  /** Lanes kept, per Focus Champion. */
  kept: Record<string, number>;
  lanes: number;
  stomps: number;
  challenger: number;
  deleted: number;
  problems: string[];
};

/** How far back a player's games are looked for, and how many of them are read per visit. */
const DAYS_BACK = 28;
const GAMES_PER_PLAYER = 20;
/** After this many failures in a row, a server is left for the next run. */
const GIVE_UP_AFTER = 5;

const DIVISIONS = ["I", "II", "III", "IV"];

/**
 * Reads ranked games until the source says stop (research R2). On each server it alternates between
 * two kinds of players: Challengers, highest LP first, and one player of each lower bracket in turn,
 * carrying on where the last run stopped.
 */
export async function collectRanked(options: {
  source: RankedSource;
  store: GameStore;
  focus: FocusChampions;
  servers: readonly Server[];
  currentPatch: string;
  /** Games with a user note, never deleted. */
  noted?: { game: string; lane: Lane }[];
  /** The user's own identifier: their games are collected apart and never counted (I20). */
  own?: string;
  now?: Date;
  onProgress?: (summary: RunSummary) => void;
}): Promise<RunSummary> {
  const { source, store, focus, servers, currentPatch, now = new Date() } = options;
  const since = new Date(now.getTime() - DAYS_BACK * 86_400_000);
  const summary: RunSummary = { read: 0, kept: {}, lanes: 0, stomps: 0, challenger: 0, deleted: 0, problems: [] };

  async function readMatch(server: Server, id: string, foundThrough: Tier, ranks: Map<string, { tier: Tier; lp: number }>) {
    const match = await source.match(server, id);
    if (!match || (options.own && match.info.participants.some((p) => p.puuid === options.own))) return;
    const patch = patchOf(match);
    const meetings = isRemake(match) || patchesAgo(patch, currentPatch) > PATCHES_KEPT ? [] : lanesOf(match);
    const studied = meetings.filter((m) => m.champions.some((c) => focus[m.lane].includes(c)));
    const timeline = studied.length ? await source.timeline(server, id) : undefined;

    const rankOf = (m: LaneMeeting): GameRank => {
      const known = m.players
        .flatMap((p, side) => (p.puuid && ranks.has(p.puuid) ? [{ ...ranks.get(p.puuid)!, champion: m.champions[side] }] : []))
        .sort((x, y) => TIER_ORDER.indexOf(x.tier) - TIER_ORDER.indexOf(y.tier) || y.lp - x.lp);
      return known.length ? { ...known[0], exact: true } : { tier: foundThrough, exact: false };
    };
    const games = studied.map((m) => ({ game: readLane(match, m, timeline), rank: rankOf(m) }));
    store.addRanked(
      { matchId: id, patch, server },
      games,
      meetings.map((m) => ({ meeting: m, winner: m.players[0].win ? 0 : 1, tier: rankOf(m).tier })),
    );

    summary.read++;
    for (const { game, rank } of games) {
      summary.lanes++;
      for (const c of game.champions.filter((c) => focus[game.lane].includes(c))) summary.kept[c] = (summary.kept[c] ?? 0) + 1;
      if (game.gaps && isStomp(game.gaps)) summary.stomps++;
      if (rank.tier === "CHALLENGER") summary.challenger++;
    }
    options.onProgress?.(summary);
  }

  async function readPlayer(server: Server, player: RankedPlayer, tier: Tier, ranks: Map<string, { tier: Tier; lp: number }>) {
    for (const id of await source.matchIds(server, player.puuid, since, GAMES_PER_PLAYER)) if (!store.has(id)) await readMatch(server, id, tier, ranks);
  }

  async function readServer(server: Server) {
    const ranks = new Map<string, { tier: Tier; lp: number }>();
    const ladders = {} as Record<"CHALLENGER" | "GRANDMASTER" | "MASTER", RankedPlayer[]>;
    for (const tier of ["CHALLENGER", "GRANDMASTER", "MASTER"] as const) {
      ladders[tier] = await source.ladder(server, tier);
      for (const p of ladders[tier]) ranks.set(p.puuid, { tier, lp: p.lp });
    }
    // Diamond and Emerald alternate, so even a short run reaches every rank.
    const brackets = [
      ...DIVISIONS.flatMap((division) => (["EMERALD", "DIAMOND"] as const).map((tier) => pagedBracket(store, source, server, tier, division))),
      ladderBracket(store, server, "MASTER", ladders.MASTER),
      ladderBracket(store, server, "GRANDMASTER", ladders.GRANDMASTER),
    ];
    const challengers = [...ladders.CHALLENGER];
    let failures = 0;
    for (let turn = 0; ; turn++) {
      const challenger = challengers.shift();
      const bracket = brackets[turn % brackets.length];
      try {
        if (challenger) await readPlayer(server, challenger, "CHALLENGER", ranks);
        const player = await bracket.next();
        if (player) {
          await readPlayer(server, player, bracket.tier, ranks);
          bracket.done();
        }
        if (!challenger && !player && brackets.every((b) => b.empty)) return;
        failures = 0;
      } catch (error) {
        if (error instanceof Stopped || error instanceof KeyRefused) throw error;
        const problem = `${server.toUpperCase()}: ${(error as Error).message}`;
        if (!summary.problems.includes(problem)) summary.problems.push(problem);
        if (++failures >= GIVE_UP_AFTER) {
          summary.problems.push(`${server.toUpperCase()}: gave up after ${GIVE_UP_AFTER} failures in a row. The next run continues from here.`);
          return;
        }
      }
    }
  }

  const outcomes = await Promise.allSettled(
    servers.map((server) =>
      readServer(server).catch((error) => {
        if (error instanceof Stopped || error instanceof KeyRefused) throw error;
        summary.problems.push(`${server.toUpperCase()}: ${(error as Error).message}`);
      }),
    ),
  );
  const refused = outcomes.find((o) => o.status === "rejected" && o.reason instanceof KeyRefused);
  if (refused) throw new KeyRefused();
  summary.deleted = store.deleteOld(currentPatch, options.noted);
  return summary;
}

const TIER_ORDER: Tier[] = ["CHALLENGER", "GRANDMASTER", "MASTER", "DIAMOND", "EMERALD"];

/** One rank bracket, visited one player at a time. `done` remembers the place for the next run. */
type Bracket = { tier: Tier; empty: boolean; next(): Promise<RankedPlayer | undefined>; done(): void };

/** The top ladders are read whole, so the place is just a position; at the end it starts over. */
function ladderBracket(store: GameStore, server: Server, tier: Tier, players: RankedPlayer[]): Bracket {
  let { position } = store.cursor(server, tier);
  return {
    tier,
    empty: players.length === 0,
    next: async () => players[position % (players.length || 1)],
    done: () => store.moveCursor(server, tier, { page: 1, position: (position = (position + 1) % players.length) }),
  };
}

function pagedBracket(store: GameStore, source: RankedSource, server: Server, tier: "DIAMOND" | "EMERALD", division: string): Bracket {
  const name = `${tier} ${division}`;
  let cursor = store.cursor(server, name);
  let players: RankedPlayer[] | undefined;
  const bracket: Bracket = {
    tier,
    empty: false,
    async next() {
      players ??= await source.page(server, tier, division, cursor.page);
      if (cursor.position >= players.length) {
        // Past the last player of a page: the next page, or the first again after an empty one.
        const wasEmpty = players.length === 0;
        cursor = { page: wasEmpty ? 1 : cursor.page + 1, position: 0 };
        players = await source.page(server, tier, division, cursor.page);
        if (!players.length && !wasEmpty) {
          cursor = { page: 1, position: 0 };
          players = await source.page(server, tier, division, 1);
        }
      }
      bracket.empty = players.length === 0;
      return players[cursor.position];
    },
    done() {
      cursor = { ...cursor, position: cursor.position + 1 };
      store.moveCursor(server, name, cursor);
    },
  };
  return bracket;
}
