import type { Server, Tier } from "../games/rules.ts";
import type { MatchData, TimelineData } from "../games/sheet.ts";

const HOSTS: Record<Server, { platform: string; region: string }> = {
  br: { platform: "br1", region: "americas" },
  euw: { platform: "euw1", region: "europe" },
  kr: { platform: "kr", region: "asia" },
};

/** Riot refused the key: nothing can be collected until the user replaces it. */
export class KeyRefused extends Error {}
/** The run was stopped, by its time limit or by the user. */
export class Stopped extends Error {}

/** `puuid` is only ever held in memory during a run (I14). */
export type RankedPlayer = { puuid: string; lp: number };

/** What the collector needs from Riot. Tests give it recorded answers. */
export type RankedSource = {
  /** A whole top ladder, highest LP first. */
  ladder(server: Server, tier: "CHALLENGER" | "GRANDMASTER" | "MASTER"): Promise<RankedPlayer[]>;
  /** One page of a lower division; empty after the last page. */
  page(server: Server, tier: "DIAMOND" | "EMERALD", division: string, page: number): Promise<RankedPlayer[]>;
  /** A player's newest ranked solo queue games since a day. */
  matchIds(server: Server, puuid: string, since: Date, count: number): Promise<string[]>;
  match(server: Server, id: string): Promise<MatchData | undefined>;
  timeline(server: Server, id: string): Promise<TimelineData | undefined>;
};

/** What reading the user's own games needs. */
export type OwnSource = Pick<RankedSource, "match" | "timeline"> & {
  /** The identifier behind a Riot ID, or `undefined` when there is no such account. */
  account(server: Server, name: string, tag: string): Promise<string | undefined>;
  /** Every ranked solo queue game Riot still lists for a player, newest first. */
  history(server: Server, puuid: string): Promise<string[]>;
};

type Clock = { now: () => number; sleep: (ms: number) => Promise<void> };

/** Keeps requests to one host under a personal key's limits: 20 per second and 100 per two minutes. */
export class Budget {
  private times: number[] = [];
  private clock: Clock;
  constructor(clock: Clock) {
    this.clock = clock;
  }
  async take(): Promise<void> {
    for (;;) {
      const now = this.clock.now();
      // A small margin on both windows, because Riot counts when a request arrives.
      this.times = this.times.filter((t) => t > now - 122_000);
      const lastSecond = this.times.filter((t) => t > now - 1_100);
      if (this.times.length < 100 && lastSecond.length < 20) {
        this.times.push(now);
        return;
      }
      const wait = this.times.length >= 100 ? this.times[0] + 122_000 - now : lastSecond[0] + 1_100 - now;
      await this.clock.sleep(Math.max(wait, 10));
    }
  }
}

export function riotSource(key: string, signal: AbortSignal, overrides: Partial<Clock> & { fetch?: typeof fetch } = {}): RankedSource & OwnSource {
  const clock: Clock = {
    now: overrides.now ?? Date.now,
    sleep: overrides.sleep ?? ((ms) => new Promise((resolve, reject) => {
      const stop = () => (clearTimeout(timer), reject(new Stopped()));
      const timer = setTimeout(() => (signal.removeEventListener("abort", stop), resolve()), ms);
      signal.addEventListener("abort", stop, { once: true });
    })),
  };
  const request = overrides.fetch ?? fetch;
  const budgets = new Map<string, Budget>();

  async function get<T>(host: string, path: string): Promise<T | undefined> {
    const budget = budgets.get(host) ?? new Budget(clock);
    budgets.set(host, budget);
    for (let attempt = 1; ; attempt++) {
      if (signal.aborted) throw new Stopped();
      await budget.take();
      let problem: string;
      try {
        const response = await request(`https://${host}.api.riotgames.com${path}`, { headers: { "X-Riot-Token": key }, signal });
        if (response.ok) return (await response.json()) as T;
        if (response.status === 404) return undefined;
        if (response.status === 401 || response.status === 403) throw new KeyRefused();
        if (response.status === 429) {
          // Riot says how long to wait; this isn't a failure, so it doesn't use up an attempt.
          await clock.sleep((Number(response.headers.get("retry-after")) || 10) * 1000);
          attempt--;
          continue;
        }
        problem = `Riot answered ${response.status}`;
      } catch (error) {
        if (error instanceof KeyRefused || error instanceof Stopped) throw error;
        if (signal.aborted) throw new Stopped();
        problem = "Riot could not be reached";
      }
      // The path can hold a player identifier, so it never goes into a message.
      if (attempt >= 4) throw new Error(`${problem} (${host})`);
      await clock.sleep(2 ** attempt * 1000);
    }
  }

  const QUEUE = "RANKED_SOLO_5x5";
  const byLp = (players: { puuid: string; leaguePoints: number }[] = []) =>
    players.map((p) => ({ puuid: p.puuid, lp: p.leaguePoints })).sort((x, y) => y.lp - x.lp);

  return {
    ladder: async (server, tier) =>
      byLp((await get<{ entries: { puuid: string; leaguePoints: number }[] }>(HOSTS[server].platform, `/lol/league/v4/${tier.toLowerCase()}leagues/by-queue/${QUEUE}`))?.entries),
    page: async (server, tier, division, page) =>
      byLp(await get(HOSTS[server].platform, `/lol/league-exp/v4/entries/${QUEUE}/${tier satisfies Tier}/${division}?page=${page}`)),
    matchIds: async (server, puuid, since, count) =>
      (await get<string[]>(HOSTS[server].region, `/lol/match/v5/matches/by-puuid/${puuid}/ids?queue=420&startTime=${Math.floor(since.getTime() / 1000)}&count=${count}`)) ?? [],
    account: async (server, name, tag) =>
      (await get<{ puuid: string }>(HOSTS[server].region, `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`))?.puuid,
    async history(server, puuid) {
      const ids: string[] = [];
      for (;;) {
        const page = (await get<string[]>(HOSTS[server].region, `/lol/match/v5/matches/by-puuid/${puuid}/ids?queue=420&start=${ids.length}&count=100`)) ?? [];
        ids.push(...page);
        if (page.length < 100) return ids;
      }
    },
    match: (server, id) => get<MatchData>(HOSTS[server].region, `/lol/match/v5/matches/${id}`),
    timeline: (server, id) => get<TimelineData>(HOSTS[server].region, `/lol/match/v5/matches/${id}/timeline`),
  };
}
