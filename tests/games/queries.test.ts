import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { openGames } from "@/games";
import type { Server, Tier } from "@/games/rules";
import { lanesOf, readLane } from "@/games/sheet";
import { openStore } from "@/games/store";
import { buildMatch, buildTimeline } from "./build";

let dir: string;
const KEY = "mid/orianna--syndra";
beforeEach(() => (dir = mkdtempSync(join(tmpdir(), "flc-queries-"))));

/** Syndra (blue) leads Orianna by `lead`; blue wins. */
function add(id: string, lead: object, rank: { tier?: Tier; lp?: number } = {}, server: Server = "br") {
  const store = openStore(dir);
  const match = buildMatch({ id, mid: ["Syndra", "Orianna"] });
  const [mid] = lanesOf(match);
  store.addRanked({ matchId: id, patch: "16.24", server }, [{ game: readLane(match, mid, buildTimeline(30, lead)), rank: { tier: "CHALLENGER", exact: true, champion: "syndra", ...rank } }], []);
  store.close();
}
const ids = (list: { games: { id: string }[] }) => list.games.map((g) => g.id);

describe("Lists of games", () => {
  it("are empty before anything was collected", () => {
    const games = openGames(dir);
    expect(games.stomps(KEY, "orianna")).toEqual({ total: 0, games: [] });
    expect(games.lastRun()).toBeUndefined();
  });

  it("show each game from the viewed champion's side", () => {
    add("BR1_1", { gold: 1600, cs: 10, xp: 200 });
    const games = openGames(dir);
    expect(games.stomps(KEY, "orianna").games[0]).toMatchObject({ won: false, gaps: { gold: -1600, cs: -10, xp: -200 }, passed: ["gold"], tier: "CHALLENGER" });
    expect(games.stomps(KEY, "syndra").games[0]).toMatchObject({ won: true, gaps: { gold: 1600, cs: 10, xp: 200 } });
  });

  it("a game is a stomp or a close Challenger game, never both", () => {
    add("BR1_1", { gold: 1499, cs: 39, xp: 1499 });
    add("BR1_2", { gold: 100, cs: 40 });
    const games = openGames(dir);
    expect(ids(games.challenger(KEY, "orianna"))).toEqual(["BR1_1"]);
    expect(ids(games.stomps(KEY, "orianna"))).toEqual(["BR1_2"]);
  });

  it("order Challenger games by LP and leave lower ranks out", () => {
    add("BR1_1", {}, { lp: 900 });
    add("KR_1", {}, { lp: 1800 }, "kr");
    add("BR1_2", {}, { tier: "GRANDMASTER", lp: 700 });
    const games = openGames(dir);
    expect(ids(games.challenger(KEY, "orianna"))).toEqual(["KR_1", "BR1_1"]);
    expect(ids(games.challenger(KEY, "orianna", { server: "br" }))).toEqual(["BR1_1"]);
  });

  it("order stomps by any gap and filter them by who was crushed", () => {
    add("BR1_1", { gold: 3000, cs: 5 });
    add("BR1_2", { gold: 1700, cs: 60 });
    add("BR1_3", { gold: 200, cs: -45 });
    const games = openGames(dir);
    expect(ids(games.stomps(KEY, "orianna"))).toEqual(["BR1_1", "BR1_2", "BR1_3"]);
    expect(ids(games.stomps(KEY, "orianna", { order: "cs" }))).toEqual(["BR1_2", "BR1_3", "BR1_1"]);
    // In the third game Orianna was 45 CS ahead, which is what made it a stomp.
    expect(ids(games.stomps(KEY, "orianna", { lane: "ahead" }))).toEqual(["BR1_3"]);
    expect(ids(games.stomps(KEY, "syndra", { lane: "ahead" }))).toEqual(["BR1_1", "BR1_2"]);
  });
});
