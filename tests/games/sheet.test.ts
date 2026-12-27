import { describe, expect, it } from "vitest";
import { isStomp, patchesAgo } from "@/games/rules";
import { isRemake, lanesOf, readLane } from "@/games/sheet";
import { buildMatch, buildTimeline } from "./build";

const read = (match = buildMatch({ id: "BR1_1", mid: ["Syndra", "Orianna"] }), timeline = buildTimeline(30, { gold: 800, cs: 12, xp: 500 })) =>
  readLane(match, lanesOf(match)[0], timeline);

describe("Reading a lane", () => {
  it("orders the champions as a Matchup does, whichever side they played", () => {
    const game = read();
    expect(game).toMatchObject({ lane: "mid", champions: ["orianna", "syndra"], patch: "16.24", date: "2026-12-20", minutes: 30, winner: 1 });
    // Syndra is ahead, so A (Orianna) minus B is negative.
    expect(game.gaps).toEqual({ gold: -800, cs: -12, xp: -500, minute: 15 });
  });

  it("keeps the gap per minute and leaves out the closing frame", () => {
    const { sheet } = read();
    expect(sheet!.gold[0]).toHaveLength(31);
    expect(sheet!.gold[1][10] - sheet!.gold[0][10]).toBe(800);
    expect(sheet!.teamGold[10]).toBe(-800);
    expect(sheet!.teams[0]).toEqual(["orianna", "darius", "vi", "caitlyn", "thresh"]);
  });

  it("compares a game that ended before 15 minutes at its last full minute", () => {
    const game = read(buildMatch({ id: "BR1_1", mid: ["Syndra", "Orianna"], minutes: 12 }), buildTimeline(12, { gold: 2500 }));
    expect(game.gaps).toMatchObject({ gold: -2500, minute: 12 });
  });

  it("reads items without undone purchases, skills, levels and the laners' kills", () => {
    const at = (s: number, type: string, rest: object) => ({ type, timestamp: s * 1000, ...rest });
    const { sheet } = read(undefined, buildTimeline(30, {}, [
      at(5, "ITEM_PURCHASED", { participantId: 8, itemId: 1056 }),
      at(6, "ITEM_PURCHASED", { participantId: 8, itemId: 1001 }),
      at(7, "ITEM_UNDO", { participantId: 8, beforeId: 1001, afterId: 0 }),
      at(9, "ITEM_PURCHASED", { participantId: 1, itemId: 1054 }),
      at(400, "ITEM_SOLD", { participantId: 8, itemId: 1056 }),
      at(401, "ITEM_UNDO", { participantId: 8, beforeId: 0, afterId: 1056 }),
      at(10, "SKILL_LEVEL_UP", { participantId: 3, skillSlot: 1 }),
      at(80, "SKILL_LEVEL_UP", { participantId: 3, skillSlot: 3 }),
      at(80, "LEVEL_UP", { participantId: 3, level: 2 }),
      at(200, "CHAMPION_KILL", { killerId: 3, victimId: 8, assistingParticipantIds: [2] }),
      at(300, "CHAMPION_KILL", { killerId: 0, victimId: 8 }),
      at(350, "CHAMPION_KILL", { killerId: 1, victimId: 6 }),
    ]));
    expect(sheet!.bought).toEqual([[[5, 1056]], []]);
    expect(sheet!.sold).toEqual([[], []]);
    expect(sheet!.skills).toEqual([[], [1, 3]]);
    expect(sheet!.levels).toEqual([[], [80]]);
    expect(sheet!.kills).toEqual([[200, "syndra", "orianna", ["leesin"]], [300, null, "orianna", []]]);
    expect(sheet!.runes[0]).toEqual([8229, 8304]);
  });

  it("without a timeline there are no gaps and no sheet", () => {
    const match = buildMatch({ id: "BR1_1", mid: ["Syndra", "Orianna"] });
    const game = readLane(match, lanesOf(match)[0]);
    expect(game.gaps).toBeUndefined();
    expect(game.sheet).toBeUndefined();
  });

  it("leaves out a mirror lane, and can be told who played where", () => {
    const match = buildMatch({ id: "BR1_1", mid: ["Ahri", "Ahri"] });
    expect(lanesOf(match).map((l) => l.lane)).toEqual(["bot"]);
    expect(lanesOf(match, new Map([[1, "mid"], [6, "mid"]])).map((l) => l.champions)).toEqual([["darius", "garen"]]);
  });

  it("recognises a remake", () => {
    expect(isRemake(buildMatch({ id: "1", mid: ["Ahri", "Zed"], minutes: 3 }))).toBe(true);
    expect(isRemake(buildMatch({ id: "1", mid: ["Ahri", "Zed"], minutes: 16 }))).toBe(false);
  });
});

describe("Rules", () => {
  it("one of 1,500 gold, 40 CS or 1,500 XP makes a stomp, on either side", () => {
    expect(isStomp({ gold: 1499, cs: 39, xp: 1499 })).toBe(false);
    expect(isStomp({ gold: 1500, cs: 0, xp: 0 })).toBe(true);
    expect(isStomp({ gold: 1200, cs: -40, xp: 0 })).toBe(true);
    expect(isStomp({ gold: 0, cs: 0, xp: -1500 })).toBe(true);
  });

  it("counts Patches across a new season", () => {
    expect(patchesAgo("16.21", "16.24")).toBe(3);
    expect(patchesAgo("16.24", "17.1")).toBe(1);
  });
});
