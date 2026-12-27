import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { collectRanked } from "@/collector/collect";
import { KeyRefused, riotSource, Stopped, type RankedSource } from "@/collector/riot";
import type { MatchData } from "@/games/sheet";
import { openForReading, openStore, unpackSheet, type GameStore } from "@/games/store";
import { buildMatch, buildTimeline } from "../games/build";

const FOCUS = { mid: ["ahri", "akali", "orianna"], bot: ["ezreal"] };
let dir: string;
let store: GameStore;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flc-games-"));
  store = openStore(dir);
});
afterEach(() => store.close());

/** A pretend Riot with a few players and their games. It stops the run once everything was asked for. */
function fakeRiot(o: { challengers?: Record<string, number>; pages?: Record<string, string[]>; games: Record<string, string[]>; matches: MatchData[]; lead?: object; asked?: string[]; stopAfter?: number }): RankedSource {
  let calls = 0;
  const ask = (what: string) => {
    if (++calls > (o.stopAfter ?? 400)) throw new Stopped();
    o.asked?.push(what);
  };
  return {
    ladder: async (_, tier) => (ask(tier), tier === "CHALLENGER" ? Object.entries(o.challengers ?? {}).map(([puuid, lp]) => ({ puuid, lp })) : []),
    page: async (_, tier, division, page) => (ask(`${tier} ${division} ${page}`), (o.pages?.[`${tier} ${division} ${page}`] ?? []).map((puuid) => ({ puuid, lp: 10 }))),
    matchIds: async (_, puuid) => (ask(`ids ${puuid}`), o.games[puuid] ?? []),
    match: async (_, id) => (ask(`match ${id}`), o.matches.find((m) => m.metadata.matchId === id)),
    timeline: async (_, id) => (ask(`timeline ${id}`), buildTimeline(30, o.lead)),
  };
}
const run = (source: RankedSource, extra: Partial<Parameters<typeof collectRanked>[0]> = {}) =>
  collectRanked({ source, store, focus: FOCUS, servers: ["br"], currentPatch: "16.24", ...extra });
const rows = (sql: string) => {
  const db = openForReading(dir)!;
  const found = db.prepare(sql).all().map((r) => ({ ...r }));
  db.close();
  return found;
};

describe("Collecting ranked games", () => {
  it("keeps lanes with a Focus Champion, with the laner's own LP, and counts every lane for Archetypes", async () => {
    const summary = await run(fakeRiot({
      challengers: { top: 1500 },
      pages: { "EMERALD II 1": ["emerald-player"] },
      games: { top: ["BR1_1"], "emerald-player": ["BR1_2", "BR1_3"] },
      matches: [
        buildMatch({ id: "BR1_1", mid: ["Syndra", "Orianna"], players: { 8: "top" } }),
        buildMatch({ id: "BR1_2", mid: ["Zed", "Ahri"], bot: ["Ezreal", "Jhin"] }),
        buildMatch({ id: "BR1_3", mid: ["Zed", "Lux"] }),
      ],
      lead: { gold: 1600 },
    }));
    expect(summary).toMatchObject({ read: 3, lanes: 3, stomps: 2, challenger: 1, problems: [], kept: { orianna: 1, ahri: 1, ezreal: 1 } });
    expect(rows("SELECT match_id, lane, a, b, tier, lp, lp_of, tier_exact FROM game ORDER BY match_id, lane")).toEqual([
      { match_id: "BR1_1", lane: "mid", a: "orianna", b: "syndra", tier: "CHALLENGER", lp: 1500, lp_of: "orianna", tier_exact: 1 },
      { match_id: "BR1_2", lane: "bot", a: "ezreal", b: "jhin", tier: "EMERALD", lp: null, lp_of: null, tier_exact: 0 },
      { match_id: "BR1_2", lane: "mid", a: "ahri", b: "zed", tier: "EMERALD", lp: null, lp_of: null, tier_exact: 0 },
    ]);
    expect(rows("SELECT count(*) n FROM lane_result")).toEqual([{ n: 6 }]);
  });

  it("never reads or counts a game twice, in one run or the next", async () => {
    const o = { challengers: { p: 900, q: 800 }, games: { p: ["BR1_1"], q: ["BR1_1"] }, matches: [buildMatch({ id: "BR1_1", mid: ["Akali", "Zed"] })] };
    const asked: string[] = [];
    expect((await run(fakeRiot({ ...o, asked }))).read).toBe(1);
    expect((await run(fakeRiot({ ...o, asked }))).read).toBe(0);
    expect(asked.filter((a) => a === "match BR1_1")).toHaveLength(1);
  });

  it("asks for a timeline only when a Focus Champion was in its lane", async () => {
    const asked: string[] = [];
    await run(fakeRiot({ challengers: { p: 900 }, games: { p: ["BR1_1"] }, matches: [buildMatch({ id: "BR1_1", mid: ["Zed", "Lux"], bot: ["Orianna", "Jhin"] })], asked }));
    expect(asked).not.toContain("timeline BR1_1");
  });

  it("continues each bracket where the last run stopped", async () => {
    const pages = { "EMERALD I 1": ["e1", "e2", "e3"] };
    const games = { e1: ["BR1_1"], e2: ["BR1_2"], e3: [] };
    const matches = [buildMatch({ id: "BR1_1", mid: ["Akali", "Zed"] }), buildMatch({ id: "BR1_2", mid: ["Akali", "Lux"] })];
    const first: string[] = [];
    await run(fakeRiot({ pages, games, matches, asked: first, stopAfter: 40 }));
    const visited = first.filter((a) => a.startsWith("ids ")).length;
    const second: string[] = [];
    await run(fakeRiot({ pages, games, matches, asked: second, stopAfter: 40 }));
    expect(visited).toBeGreaterThan(0);
    expect(second.find((a) => a.startsWith("ids "))).toBe(`ids e${(visited % 3) + 1}`);
  });

  it("keeps what it has when stopped, and names a refused key", async () => {
    const o = { challengers: { p: 900 }, games: { p: ["BR1_1", "BR1_2"] }, matches: [buildMatch({ id: "BR1_1", mid: ["Akali", "Zed"] }), buildMatch({ id: "BR1_2", mid: ["Akali", "Zed"] })] };
    // Three ladders, one list of games, one match and its timeline; the second match is never read.
    expect((await run(fakeRiot({ ...o, stopAfter: 6 }))).read).toBe(1);
    expect(rows("SELECT match_id FROM game")).toEqual([{ match_id: "BR1_1" }]);
    const refusing = { ...fakeRiot(o), ladder: async () => { throw new KeyRefused(); } };
    await expect(run(refusing)).rejects.toBeInstanceOf(KeyRefused);
  });

  it("reports a server that keeps failing and still finishes the others", async () => {
    const good = fakeRiot({ challengers: { p: 900, a: 5, b: 4, c: 3, d: 2, e: 1 }, games: { p: ["BR1_1"] }, matches: [buildMatch({ id: "BR1_1", mid: ["Akali", "Zed"] })] });
    const source: RankedSource = { ...good, matchIds: async (server, ...rest) => { if (server === "kr") throw new Error("Riot answered 503 (asia)"); return good.matchIds(server, ...rest); } };
    const summary = await run(source, { servers: ["br", "kr"] });
    expect(summary.read).toBe(1);
    expect(summary.problems).toEqual(["KR: Riot answered 503 (asia)", expect.stringMatching(/^KR: gave up/)]);
  });

  it("deletes solo queue games more than three Patches old, except noted ones", async () => {
    const old = (id: string, patch: string) => buildMatch({ id, mid: ["Akali", "Zed"], patch });
    await run(fakeRiot({ challengers: { p: 900 }, games: { p: ["BR1_1", "BR1_2", "BR1_3"] }, matches: [old("BR1_1", "16.20"), old("BR1_2", "16.20"), old("BR1_3", "16.21")] }), { currentPatch: "16.20" });
    const summary = await run(fakeRiot({ games: {}, matches: [] }), { noted: [{ game: "BR1_2", lane: "mid" }] });
    expect(summary.deleted).toBe(1);
    expect(rows("SELECT match_id FROM game ORDER BY match_id")).toEqual([{ match_id: "BR1_2" }, { match_id: "BR1_3" }]);
    expect(rows("SELECT match_id FROM sheet ORDER BY match_id")).toEqual([{ match_id: "BR1_2" }, { match_id: "BR1_3" }]);
  });

  it("stores no player identifier, and the folder keeps itself out of version control", async () => {
    await run(fakeRiot({ challengers: { "secret-top": 900 }, games: { "secret-top": ["BR1_1"] }, matches: [buildMatch({ id: "BR1_1", mid: ["Akali", "Zed"], players: { 3: "secret-top" } })] }));
    for (const file of readdirSync(join(dir, "games"))) expect(readFileSync(join(dir, "games", file), "latin1")).not.toContain("secret-");
    const [{ data }] = rows("SELECT data FROM sheet") as { data: Uint8Array }[];
    expect(JSON.stringify(unpackSheet(data))).not.toContain("secret-");
    expect(readFileSync(join(dir, "games", ".gitignore"), "utf8")).toBe("*\n");
    expect(existsSync(join(dir, "games", "games.db"))).toBe(true);
  });
});

describe("The Riot client", () => {
  /** A clock that jumps forward instead of waiting. */
  function fakeClock() {
    let time = 0;
    return { now: () => time, sleep: async (ms: number) => void (time += ms) };
  }
  const answer = (status: number, body: unknown = [], headers = {}) => new Response(JSON.stringify(body), { status, headers });

  it("stays under 20 requests a second and 100 in two minutes", async () => {
    const clock = fakeClock();
    const times: number[] = [];
    const source = riotSource("key", new AbortController().signal, { ...clock, fetch: async () => (times.push(clock.now()), answer(200)) });
    for (let i = 0; i < 250; i++) await source.matchIds("br", "p", new Date(0), 20);
    const most = (window: number) => Math.max(...times.map((t) => times.filter((u) => u >= t && u < t + window).length));
    expect(most(1000)).toBeLessThanOrEqual(20);
    expect(most(120_000)).toBeLessThanOrEqual(100);
  });

  it("waits as long as Riot asks, retries failures, and says nothing about the player", async () => {
    const clock = fakeClock();
    const answers = [answer(429, {}, { "retry-after": "7" }), answer(503), answer(200, ["BR1_1"])];
    const source = riotSource("key", new AbortController().signal, { ...clock, fetch: async () => answers.shift()! });
    expect(await source.matchIds("br", "secret-player", new Date(0), 20)).toEqual(["BR1_1"]);
    expect(clock.now()).toBeGreaterThanOrEqual(7000);

    const failing = riotSource("secret-key", new AbortController().signal, { ...fakeClock(), fetch: async () => answer(500) });
    const error = await failing.matchIds("br", "secret-player", new Date(0), 20).catch((e: Error) => e);
    expect(String(error)).toBe("Error: Riot answered 500 (americas)");
  });

  it("knows a refused key and a stopped run", async () => {
    const refused = riotSource("key", new AbortController().signal, { ...fakeClock(), fetch: async () => answer(401) });
    await expect(refused.ladder("br", "CHALLENGER")).rejects.toBeInstanceOf(KeyRefused);
    const stop = new AbortController();
    stop.abort();
    await expect(riotSource("key", stop.signal, { fetch: async () => answer(200) }).ladder("br", "CHALLENGER")).rejects.toBeInstanceOf(Stopped);
  });
});
