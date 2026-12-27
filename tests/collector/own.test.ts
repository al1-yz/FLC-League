import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { collectRanked } from "@/collector/collect";
import { collectOwn, findOwn } from "@/collector/collect-own";
import { riotSource, Stopped, type OwnSource, type RankedSource } from "@/collector/riot";
import { openGames } from "@/games";
import type { MatchData } from "@/games/sheet";
import { openForReading, openStore } from "@/games/store";
import { buildMatch, buildTimeline } from "../games/build";

let dir: string;
const KEY = "mid/orianna--syndra";
beforeEach(() => (dir = mkdtempSync(join(tmpdir(), "flc-own-"))));

/** The user, "secret-me", is player 8: red side Mid. */
const mine = (id: string, o: Partial<Parameters<typeof buildMatch>[0]> = {}) => buildMatch({ id, mid: ["Syndra", "Orianna"], players: { 8: "secret-me" }, ...o });
function source(matches: MatchData[], asked: string[] = []): OwnSource {
  return {
    account: async (_, name, tag) => (name === "Some Name" && tag === "BR1" ? "secret-me" : undefined),
    history: async () => matches.map((m) => m.metadata.matchId),
    match: async (_, id) => (asked.push(id), matches.find((m) => m.metadata.matchId === id)),
    timeline: async () => buildTimeline(30, { gold: 1700 }),
  };
}
async function own(matches: MatchData[], maxGames = 50, asked?: string[]) {
  const store = openStore(dir);
  const summary = await collectOwn({ source: source(matches, asked), store, puuid: "secret-me", maxGames });
  store.close();
  return summary;
}
const count = (sql: string) => {
  const db = openForReading(dir)!;
  const { n } = db.prepare(sql).get() as { n: number };
  db.close();
  return n;
};

describe("Own games", () => {
  it("are listed newest first with the champion played, at any Patch and without a rank", async () => {
    expect(await own([mine("BR1_1", { patch: "15.3", date: "2025-03-01" }), mine("BR1_2")])).toEqual({ read: 2, kept: 2, problems: [] });
    const yours = openGames(dir).yours(KEY, "orianna");
    expect(yours.games.map((g) => g.id)).toEqual(["BR1_2", "BR1_1"]);
    expect(yours.games[0]).toMatchObject({ playedAs: "orianna", won: false, gaps: { gold: -1700 } });
    expect(yours.games[0].tier).toBeUndefined();
    expect(openGames(dir).game("BR1_2", "mid", "syndra")).toMatchObject({ playedAs: "orianna", won: true });
  });

  it("are read once, a limited number per run, and only Mid and Bot are kept", async () => {
    const asked: string[] = [];
    const matches = [mine("BR1_1"), mine("BR1_2", { players: { 1: "secret-me" } }), mine("BR1_3", { minutes: 3 }), mine("BR1_4")];
    expect(await own(matches, 3, asked)).toMatchObject({ read: 3, kept: 1 });
    expect(await own(matches, 3, asked)).toMatchObject({ read: 1, kept: 1 });
    expect(asked).toEqual(["BR1_1", "BR1_2", "BR1_3", "BR1_4"]);
  });

  it("show as stomps, marked, but never count in statistics, even when they were stored before", async () => {
    const match = mine("BR1_1", { bot: ["Ezreal", "Jhin"] });
    let calls = 0;
    const ladder: RankedSource = {
      ...source([match]),
      ladder: async (_, tier) => (tier === "CHALLENGER" ? [{ puuid: "p", lp: 900 }] : []),
      page: async () => { if (calls++ > 10) throw new Stopped(); return []; },
      matchIds: async () => ["BR1_1"],
    };
    const ranked = async (o: { own?: string }) => {
      const store = openStore(dir);
      await collectRanked({ source: ladder, store, focus: { mid: ["orianna"], bot: ["ezreal"] }, servers: ["br"], currentPatch: "16.24", ...o });
      store.close();
    };
    await ranked({});
    expect([count("SELECT count(*) n FROM game"), count("SELECT count(*) n FROM lane_result")]).toEqual([2, 2]);

    await own([match]);
    expect([count("SELECT count(*) n FROM game"), count("SELECT count(*) n FROM lane_result"), count("SELECT count(*) n FROM sheet")]).toEqual([1, 0, 1]);
    const games = openGames(dir);
    expect(games.stomps(KEY, "orianna").games[0]).toMatchObject({ playedAs: "orianna" });
    expect(games.statistics(KEY, "orianna").winRate).toEqual({ insufficient: true, games: 0 });
    expect(games.difficulties("orianna", "mid")).toEqual({});
  });

  it("are skipped by the ranked collector", async () => {
    const store = openStore(dir);
    let calls = 0;
    await collectRanked({
      source: { ...source([mine("BR1_1")]), ladder: async (_, tier) => (tier === "CHALLENGER" ? [{ puuid: "p", lp: 900 }] : []), page: async () => { if (calls++ > 10) throw new Stopped(); return []; }, matchIds: async () => ["BR1_1"] },
      store, focus: { mid: ["orianna"], bot: [] }, servers: ["br"], currentPatch: "16.24", own: "secret-me",
    });
    store.close();
    expect(count("SELECT count(*) n FROM game") + count("SELECT count(*) n FROM seen")).toBe(0);
  });

  it("are found by Riot ID, which is never stored", async () => {
    expect(await findOwn(source([]), "Some Name#BR1")).toBe("secret-me");
    for (const wrong of ["Some Name", "#BR1", "Name#", "Other#BR1"]) expect(await findOwn(source([]), wrong)).toBeUndefined();
    await own([mine("BR1_1")]);
    for (const file of readdirSync(join(dir, "games"))) expect(readFileSync(join(dir, "games", file), "latin1")).not.toMatch(/secret-|Some Name/);
  });

  it("are asked for page by page, and an error never shows the Riot ID", async () => {
    const urls: string[] = [];
    const client = (answer: (url: string) => Response) =>
      riotSource("key", new AbortController().signal, { sleep: async () => {}, fetch: (async (url: string) => (urls.push(url), answer(url))) as unknown as typeof fetch });
    const paged = client((url) => new Response(JSON.stringify(Array.from({ length: url.includes("start=0&") ? 100 : 7 }, (_, i) => `BR1_${i}`))));
    expect(await paged.history("br", "me")).toHaveLength(107);
    expect(urls[1]).toContain("queue=420&start=100&count=100");
    await expect(client(() => new Response("", { status: 503 })).account("br", "Some Name", "BR1")).rejects.toThrow(/^Riot answered 503 \(americas\)$/);
    expect(await client(() => new Response("", { status: 404 })).account("br", "Some Name", "BR1")).toBeUndefined();
  });
});
