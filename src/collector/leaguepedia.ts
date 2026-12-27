import { createHash } from "node:crypto";
import type { Lane } from "../content/domain.ts";
import type { MatchData, TimelineData } from "../games/sheet.ts";
import type { ProGame } from "../games/store.ts";
import { Stopped } from "./riot.ts";

/** A pro game as Leaguepedia lists it, before its details are read. `detailsId` is missing when it has none. */
export type ListedProGame = Omit<ProGame, "gaps" | "sheet"> & { detailsId?: string };

/** What the collector needs from Leaguepedia. Tests give it recorded answers. */
export type ProSource = {
  /** Games of a champion in a Lane, newest first: every top league, and `players` in any league. */
  games(o: { champion: { id: string; name: string }; lane: Lane; since: Date; players: string[] }): Promise<ListedProGame[]>;
  /** The full record of a game, in Riot's own format. */
  details(detailsId: string): Promise<{ match: MatchData; timeline: TimelineData } | undefined>;
};

const API = "https://lol.fandom.com/api.php";
const PAGE = 500;
/** The API is offered as a courtesy, so requests are spaced out. */
const PAUSE = 1_500;

type Row = Record<string, string>;
const quote = (text: string) => `"${text.replaceAll('"', "")}"`;

/** Client Patches are numbered by year (26.20), Riot's data ten lower (16.20). */
const patchFrom = (client: string) => {
  const [year, minor] = client.split(".").map(Number);
  return `${year > 20 ? year - 10 : year}.${minor}`;
};

export function leaguepediaSource(championIdOf: (name: string) => string | undefined, signal: AbortSignal, overrides: { fetch?: typeof fetch; sleep?: (ms: number) => Promise<void> } = {}): ProSource {
  const request = overrides.fetch ?? fetch;
  const sleep = overrides.sleep ?? ((ms: number) => new Promise<void>((resolve, reject) => {
    const stop = () => (clearTimeout(timer), reject(new Stopped()));
    const timer = setTimeout(() => (signal.removeEventListener("abort", stop), resolve()), ms);
    signal.addEventListener("abort", stop, { once: true });
  }));

  async function get<T>(params: Record<string, string>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      if (signal.aborted) throw new Stopped();
      await sleep(PAUSE);
      let problem = "Leaguepedia could not be reached";
      try {
        const response = await request(`${API}?${new URLSearchParams({ format: "json", ...params })}`, { signal, headers: { "User-Agent": "lol-study-tool/1.0" } });
        const body = response.ok ? ((await response.json()) as T & { error?: { code: string } }) : undefined;
        if (body && !body.error) return body;
        problem = `Leaguepedia answered ${body?.error?.code ?? response.status}`;
      } catch (error) {
        if (signal.aborted || error instanceof Stopped) throw new Stopped();
      }
      if (attempt >= 4) throw new Error(problem);
      await sleep(attempt * 20_000);
    }
  }

  return {
    async games({ champion, lane, since, players }) {
      const role = lane === "mid" ? "Mid" : "Bot";
      const rows: Row[] = [];
      for (let offset = 0; ; offset += PAGE) {
        const { cargoquery } = await get<{ cargoquery: { title: Row }[] }>({
          action: "cargoquery",
          limit: String(PAGE),
          offset: String(offset),
          tables: "ScoreboardPlayers=A,ScoreboardPlayers=B,ScoreboardGames=SG,Tournaments=T,MatchScheduleGame=G",
          join_on: "A.GameId=B.GameId,A.GameId=SG.GameId,SG.OverviewPage=T.OverviewPage,A.GameId=G.GameId",
          fields:
            "A.Link=player,B.Link=opponent,B.Champion=opponentChampion,A.Team=team,B.Team=opponentTeam,A.PlayerWin=won,SG.GameId=gameId," +
            "SG.Tournament=tournament,SG.OverviewPage=page,SG.Patch=patch,SG.Gamelength_Number=minutes,SG.DateTime_UTC=date,SG.RiotPlatformGameId=details,G.Vod=video",
          where:
            `A.Champion=${quote(champion.name)} AND A.Role="${role}" AND B.Role="${role}" AND A.Side<>B.Side AND SG.DateTime_UTC>"${since.toISOString().slice(0, 10)}"` +
            ` AND (T.TournamentLevel="Primary"${players.length ? ` OR A.Link IN (${players.map(quote).join(",")})` : ""})`,
          order_by: "SG.DateTime_UTC DESC",
        });
        rows.push(...cargoquery.map((r) => r.title));
        if (cargoquery.length < PAGE) break;
      }
      const seen = new Set<string>();
      return rows.flatMap((r): ListedProGame[] => {
        const opponent = championIdOf(r.opponentChampion);
        // A champion the Catalog doesn't know yet, a mirror, or the same game listed twice.
        if (!opponent || opponent === champion.id || seen.has(r.gameId)) return [];
        seen.add(r.gameId);
        const isA = champion.id.localeCompare(opponent) < 0;
        const pair = <T>(mine: T, theirs: T): [T, T] => (isA ? [mine, theirs] : [theirs, mine]);
        return [{
          matchId: r.details || `pro-${createHash("sha1").update(r.gameId).digest("hex").slice(0, 12)}`,
          ...(r.details && { detailsId: r.details }),
          lane,
          champions: pair(champion.id, opponent),
          patch: patchFrom(r.patch),
          date: r.date.slice(0, 10),
          minutes: Math.floor(Number(r.minutes)),
          winner: (r.won === "Yes") === isA ? 0 : 1,
          pro: {
            players: pair(r.player, r.opponent),
            teams: pair(r.team, r.opponentTeam),
            tournament: r.tournament,
            pageUrl: `https://lol.fandom.com/wiki/${encodeURI(r.page.replaceAll(" ", "_"))}`,
            ...(/^https?:\/\//.test(r.video) && { videoUrl: r.video }),
          },
        }];
      });
    },

    async details(detailsId) {
      const { query } = await get<{ query: { pages: { title: string; revisions?: { slots: { main: { content: string } } }[] }[] } }>({
        action: "query",
        formatversion: "2",
        prop: "revisions",
        rvprop: "content",
        rvslots: "main",
        titles: `V5 data:${detailsId}|V5 data:${detailsId}/Timeline`,
      });
      const contentOf = (timeline: boolean) => {
        const text = query.pages.find((p) => p.title.endsWith("/Timeline") === timeline)?.revisions?.[0].slots.main.content;
        try {
          return text && JSON.parse(text);
        } catch {
          return undefined;
        }
      };
      const [info, timeline] = [contentOf(false), contentOf(true)];
      if (!info?.participants || !timeline?.frames) return undefined;
      // The one difference from Riot's own answer: the summoner spells have other names.
      for (const p of info.participants) {
        p.summoner1Id ??= p.spell1Id;
        p.summoner2Id ??= p.spell2Id;
      }
      return { match: { metadata: { matchId: detailsId }, info }, timeline: { info: timeline } };
    },
  };
}
