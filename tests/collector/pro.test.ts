import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { collectPro } from "@/collector/collect-pro";
import { leaguepediaSource, type ListedProGame, type ProSource } from "@/collector/leaguepedia";
import { openGames } from "@/games";
import { openStore } from "@/games/store";
import { buildMatch, buildTimeline } from "../games/build";

let dir: string;
const KEY = "mid/orianna--syndra";
const GROUPS = [["Chovy"], ["Faker", "Bdd"]];
const since = "2025-12-27";
beforeEach(() => (dir = mkdtempSync(join(tmpdir(), "flc-pro-"))));

const listed = (id: string, orianna: string, o: Partial<ListedProGame> = {}): ListedProGame => ({
  matchId: id, detailsId: id, lane: "mid", champions: ["orianna", "syndra"], patch: "16.20", date: "2026-10-01", minutes: 31, winner: 0,
  pro: { players: [orianna, "Showmaker"], teams: ["Gen.G", "Dplus"], tournament: "LCK", pageUrl: "https://lol.fandom.com/wiki/LCK" }, ...o,
});
/** Orianna is blue and leads by 400 gold; the recorded positions are wrong, as in real tournament data. */
function details(id: string) {
  const match = buildMatch({ id, mid: ["Orianna", "Syndra"] });
  for (const p of match.info.participants) p.teamPosition = "";
  return { match, timeline: buildTimeline(30, { gold: 400 }) };
}
async function run(games: ListedProGame[], o: Partial<ProSource> & { maxDetails?: number; attached?: { game: string; lane: "mid" | "bot" }[] } = {}) {
  const asked: string[] = [];
  const store = openStore(dir);
  const source: ProSource = { games: async ({ champion }) => (champion.id === "orianna" ? games : []), find: async () => undefined, details: async (id) => (asked.push(id), details(id)), ...o };
  const summary = await collectPro({ source, store, focus: { mid: ["orianna"], bot: [] }, references: { mid: GROUPS, bot: [] }, championName: (id) => id, maxDetails: o.maxDetails ?? 10, attached: o.attached, now: new Date("2026-12-27") });
  store.close();
  return { summary, asked };
}
const pro = (as = "orianna") => openGames(dir).pro(KEY, as, { groups: GROUPS, since });

describe("Pro games", () => {
  it("show Chovy alone when he played the Matchup, everyone else below", async () => {
    await run([listed("a", "Faker"), listed("b", "Chovy"), listed("c", "Caps")]);
    expect(pro()).toMatchObject({ shown: ["Chovy"], missing: [], reference: [{ id: "b", won: true, gaps: { gold: 400 } }], total: 3 });
    expect(pro().others.map((g) => g.players[0]).sort()).toEqual(["Caps", "Faker"]);
  });

  it("fall back to the next group when Chovy has none", async () => {
    await run([listed("a", "Faker"), listed("c", "Caps")]);
    expect(pro()).toMatchObject({ shown: ["Faker"], missing: ["Chovy"], reference: [{ id: "a" }], others: [{ id: "c" }] });
  });

  it("a reference player on the opponent's champion is not a reference for yours", async () => {
    await run([listed("b", "Chovy")]);
    expect(pro("syndra")).toMatchObject({ reference: [], missing: ["Chovy", "Faker", "Bdd"], others: [{ won: false, players: ["Showmaker", "Chovy"], gaps: { gold: -400 } }] });
  });

  it("below the references, their games on the opponent's champion come first", async () => {
    const against = (id: string, syndra: string, date: string) => ({ ...listed(id, "Caps", { date }), pro: { ...listed(id, "Caps").pro, players: ["Caps", syndra] as [string, string] } });
    await run([against("x", "Nobody", "2026-12-01"), against("y", "Faker", "2026-11-01"), against("z", "Chovy", "2026-10-01")]);
    expect(pro().others.map((g) => g.id)).toEqual(["z", "y", "x"]);
  });

  it("are read in order of priority, and never twice", async () => {
    const games = [listed("c", "Caps", { date: "2026-12-01" }), listed("a", "Faker"), listed("b", "Chovy")];
    expect((await run(games, { maxDetails: 2 })).asked).toEqual(["b", "a"]);
    expect((await run(games)).asked).toEqual(["c"]);
  });

  it("without details are still listed, and are left out of solo queue lists", async () => {
    await run([listed("a", "Chovy", { detailsId: undefined })]);
    expect(pro().reference[0].gaps).toBeUndefined();
    const games = openGames(dir);
    expect(games.game("a", "mid", "orianna")).toMatchObject({ pro: { players: ["Chovy", "Showmaker"] } });
    expect(games.game("a", "mid", "orianna")?.sheet).toBeUndefined();
    expect(games.challenger(KEY, "orianna").total + games.stomps(KEY, "orianna").total).toBe(0);
  });

  it("older than the asked day are not shown", async () => {
    await run([listed("a", "Chovy", { date: "2025-12-01" })]);
    expect(pro().total).toBe(0);
  });

  it("attached to a General Concept are read first, once, at any age, and stay out of the Matchup's list", async () => {
    const old = listed("LOLTMNT01_1", "Chovy", { date: "2023-05-01" });
    const looked: string[] = [];
    const o = { attached: [{ game: "LOLTMNT01_1", lane: "mid" as const }, { game: "Nowhere_1", lane: "mid" as const }], find: async (game: string) => (looked.push(game), game === "LOLTMNT01_1" ? old : undefined), maxDetails: 1 };
    const { summary, asked } = await run([listed("b", "Chovy")], o);
    expect(asked).toEqual(["LOLTMNT01_1"]);
    expect(summary.problems).toEqual([expect.stringContaining('no mid game "Nowhere_1"')]);
    expect(openGames(dir).attached("LOLTMNT01_1", "mid")).toEqual({ id: "LOLTMNT01_1", champions: ["orianna", "syndra"], sheet: true });
    expect(openGames(dir).attached("Nowhere_1", "mid")).toBeUndefined();
    expect(pro()).toMatchObject({ total: 1, reference: [{ id: "b" }] });
    await run([], o);
    expect(looked).toEqual(["LOLTMNT01_1", "Nowhere_1", "Nowhere_1"]);
  });

  it("a failing source is reported, not thrown", async () => {
    const { summary } = await run([listed("a", "Chovy")], { details: async () => { throw new Error("Leaguepedia answered ratelimited"); } });
    expect(summary).toEqual({ listed: 1, detailed: 0, problems: ["Leaguepedia answered ratelimited"] });
    expect(pro().total).toBe(1);
  });
});

describe("A game sheet", () => {
  it("turns around with the viewed champion", async () => {
    await run([listed("a", "Chovy")]);
    const games = openGames(dir);
    const [mine, theirs] = ["orianna", "syndra"].map((as) => games.game("a", "mid", as)!);
    expect(mine.sheet!.teams[0][0]).toBe("orianna");
    expect(theirs.sheet!.teams[0][0]).toBe("syndra");
    expect(theirs.sheet!.gold[1]).toEqual(mine.sheet!.gold[0]);
    expect(theirs.sheet!.teamGold[15]).toBe(-mine.sheet!.teamGold[15]);
    expect(games.game("a", "mid", "zed")).toBeUndefined();
    expect(games.game("nope", "mid", "orianna")).toBeUndefined();
  });
});

describe("The Leaguepedia client", () => {
  const row = { player: "Chovy", opponent: "Faker", opponentChampion: "Akali", team: "Gen.G", opponentTeam: "T1", won: "No", gameId: "LCK_1", tournament: "LCK 2026", page: "LCK/2026 Season", patch: "26.20", minutes: "32.6", date: "2026-10-01 09:00:00", details: "", video: "" };
  const source = (rows: object[]) =>
    leaguepediaSource((n) => ({ akali: "akali", orianna: "orianna" })[n.toLowerCase()], new AbortController().signal, {
      sleep: async () => {},
      fetch: (async () => new Response(JSON.stringify({ cargoquery: rows.map((title) => ({ title })) }))) as unknown as typeof fetch,
    });
  const ask = (rows: object[]) => source(rows).games({ champion: { id: "orianna", name: "Orianna" }, lane: "mid", since: new Date("2025-12-27"), players: [] });

  it("reads a row into Matchup order, with Riot's Patch number", async () => {
    const [game] = await ask([row, row]);
    expect(game).toMatchObject({ champions: ["akali", "orianna"], winner: 0, patch: "16.20", minutes: 32, date: "2026-10-01", pro: { players: ["Faker", "Chovy"], teams: ["T1", "Gen.G"], pageUrl: "https://lol.fandom.com/wiki/LCK/2026_Season" } });
    expect(game.detailsId).toBeUndefined();
    expect(game.matchId).toMatch(/^pro-[0-9a-f]{12}$/);
  });

  it("finds one game by its name, from blue's side", async () => {
    const found = await source([{ ...row, champion: "Orianna", won: "Yes" }]).find("LCK_1", "mid");
    expect(found).toMatchObject({ champions: ["akali", "orianna"], winner: 1, pro: { players: ["Faker", "Chovy"] } });
    expect(await source([]).find("LCK_1", "mid")).toBeUndefined();
  });

  it("reads a game's details, whose summoner spells have another name", async () => {
    const { match, timeline } = details("a");
    const participants = match.info.participants.map(({ summoner1Id, summoner2Id, ...p }) => ({ ...p, spell1Id: summoner1Id, spell2Id: summoner2Id }));
    const page = (title: string, content: object) => ({ title, revisions: [{ slots: { main: { content: JSON.stringify(content) } } }] });
    const pages = [page("V5 data:a", { ...match.info, participants }), page("V5 data:a/Timeline", timeline.info)];
    const client = (found: object[]) => leaguepediaSource(() => undefined, new AbortController().signal, { sleep: async () => {}, fetch: (async () => new Response(JSON.stringify({ query: { pages: found } }))) as unknown as typeof fetch });
    expect((await client(pages).details("a"))!.match.info.participants[0]).toMatchObject({ summoner1Id: 4, summoner2Id: 14 });
    expect(await client([pages[0], { title: "V5 data:a/Timeline", missing: true }]).details("a")).toBeUndefined();
  });

  it("skips mirrors, unknown champions and repeated rows", async () => {
    expect(await ask([row, row, { ...row, gameId: "2", opponentChampion: "Orianna" }, { ...row, gameId: "3", opponentChampion: "Newcomer" }])).toHaveLength(1);
  });
});
