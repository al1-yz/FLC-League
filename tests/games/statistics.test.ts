import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { openGames } from "@/games";
import { difficultyOf } from "@/games/rules";
import { lanesOf, readLane } from "@/games/sheet";
import { matchupStatistics, opponentDifficulty, type CountedGame } from "@/games/statistics";
import { openStore } from "@/games/store";
import { buildMatch, buildTimeline } from "./build";

/** `n` games of which the first `wins` were won. */
const games = (n: number, wins: number, o: Partial<CountedGame> = {}): CountedGame[] =>
  Array.from({ length: n }, (_, i) => ({ patch: "16.24", server: "br", tier: "EMERALD", minutes: 32, won: i < wins, gaps: { gold: 200, cs: 4, xp: -100 }, gapMinute: 15, ...o }));

describe("Matchup statistics", () => {
  it("show nothing under 100 games, only how many there are", () => {
    const s = matchupStatistics(games(99, 60), "16.24");
    expect(s.winRate).toEqual({ insufficient: true, games: 99 });
    expect(s.gaps.gold).toEqual({ insufficient: true, games: 99 });
    expect([s.difficulty, s.margin]).toEqual([undefined, undefined]);
  });

  it("show the win rate, its margin, the average gaps and each game length on its own", () => {
    const s = matchupStatistics([...games(100, 48), ...games(20, 20, { minutes: 14, gapMinute: 14 })], "16.24");
    expect(s.winRate).toEqual({ value: 68 / 120, games: 120 });
    expect(s.margin).toBeCloseTo(0.0887, 3);
    expect(s.gaps).toEqual({ gold: { value: 200, games: 100 }, cs: { value: 4, games: 100 }, xp: { value: -100, games: 100 } });
    expect(s.byLength.map((l) => [l.label, l.winRate])).toEqual([
      ["Under 25 min", { insufficient: true, games: 20 }],
      ["25–30 min", { insufficient: true, games: 0 }],
      ["30–35 min", { value: 0.48, games: 100 }],
      ["Over 35 min", { insufficient: true, games: 0 }],
    ]);
  });

  it("combine two and then three Patches only when the newest has too few games", () => {
    const [now, last, before, old] = ["16.24", "16.23", "16.22", "16.21"].map((patch, i) => games([100, 60, 50, 500][i], 30, { patch }));
    expect(matchupStatistics([...now, ...last], "16.24")).toMatchObject({ patches: "16.24", winRate: { games: 100 } });
    expect(matchupStatistics([...now.slice(0, 50), ...last, ...before], "16.24")).toMatchObject({ patches: "16.23–16.24", winRate: { games: 110 } });
    expect(matchupStatistics([...now.slice(0, 10), ...last, ...before, ...old], "16.24")).toMatchObject({ patches: "16.22–16.24", winRate: { games: 120 } });
    // The oldest Patch never fills in.
    expect(matchupStatistics([...now.slice(0, 10), ...old], "16.24").winRate).toEqual({ insufficient: true, games: 10 });
    expect(matchupStatistics(old, "16.24", { patch: "16.21" }).winRate).toMatchObject({ games: 500 });
  });

  it("filter by rank and server", () => {
    const all = [...games(100, 50), ...games(120, 90, { tier: "GRANDMASTER", server: "kr" })];
    expect(matchupStatistics(all, "16.24", { tier: "master" }).winRate).toEqual({ value: 0.75, games: 120 });
    expect(matchupStatistics(all, "16.24", { server: "br" }).winRate).toEqual({ value: 0.5, games: 100 });
    expect(matchupStatistics(all, "16.24", { tier: "diamond" }).winRate).toEqual({ insufficient: true, games: 0 });
  });
});

describe("Statistical Difficulty", () => {
  it("follows the win rate", () => {
    expect([0.53, 0.529, 0.51, 0.49, 0.489, 0.47, 0.469].map(difficultyOf)).toEqual([1, 2, 2, 3, 4, 4, 5]);
  });

  it("needs 100 games and combines Patches the same way", () => {
    expect(opponentDifficulty([{ patch: "16.24", games: 60, wins: 25 }, { patch: "16.23", games: 40, wins: 20 }], "16.24")).toEqual({ difficulty: 5, winRate: 0.45, games: 100, patches: "16.23–16.24" });
    expect(opponentDifficulty([{ patch: "16.20", games: 400, wins: 25 }], "16.24")).toEqual({ insufficient: true, games: 0 });
  });

  it("comes out the same from the collected games, whichever side is viewed", () => {
    const dir = mkdtempSync(join(tmpdir(), "flc-stats-"));
    const store = openStore(dir);
    for (let i = 0; i < 100; i++) {
      const match = buildMatch({ id: `BR1_${i}`, mid: ["Syndra", "Orianna"], blueWins: i < 54 });
      store.addRanked({ matchId: `BR1_${i}`, patch: "16.24", server: "br" }, [{ game: readLane(match, lanesOf(match)[0], buildTimeline(30, { gold: 300 })), rank: { tier: "EMERALD", exact: false } }], []);
    }
    store.close();
    const read = openGames(dir);
    expect(read.difficulties("orianna", "mid")).toEqual({ syndra: { difficulty: 5, winRate: 0.46, games: 100, patches: "16.24" } });
    expect(read.difficulties("syndra", "mid").orianna).toMatchObject({ difficulty: 1, winRate: 0.54 });
    expect(read.statistics("mid/orianna--syndra", "orianna")).toMatchObject({ winRate: { value: 0.46 }, difficulty: 5, gaps: { gold: { value: -300 } }, available: ["16.24"] });
  });

  it("between Archetypes counts every collected Lane of their champions, in both orders", () => {
    const dir = mkdtempSync(join(tmpdir(), "flc-arch-"));
    const store = openStore(dir);
    const lanes = (n: number, champions: [string, string], wonByFirst: number, from: number) => {
      for (let i = 0; i < n; i++) store.addRanked({ matchId: `BR1_${from + i}`, patch: "16.24", server: "br" }, [], [{ meeting: { lane: "mid", champions, players: [] as never }, winner: i < wonByFirst ? 0 : 1, tier: "EMERALD" }]);
    };
    lanes(60, ["akali", "orianna"], 40, 0);
    lanes(40, ["syndra", "zed"], 30, 100);
    lanes(50, ["akali", "zed"], 50, 200);
    store.close();
    const read = openGames(dir);
    expect(read.winRateBetween("mid", ["akali", "zed"], ["orianna", "syndra"])).toEqual({ winRate: 0.5, games: 100, patches: "16.24" });
    expect(read.winRateBetween("mid", ["akali"], ["orianna"])).toEqual({ insufficient: true, games: 60 });
    expect(read.winRateBetween("bot", ["akali", "zed"], ["orianna", "syndra"])).toEqual({ insufficient: true, games: 0 });
    expect(read.winRateBetween("mid", [], ["orianna"])).toEqual({ insufficient: true, games: 0 });
  });
});
