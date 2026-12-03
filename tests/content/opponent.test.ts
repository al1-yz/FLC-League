import { describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/content";

describe("Opponent page", () => {
  const { kb, report } = loadKnowledgeBase("tests/content/fixtures/rich");

  it("shows Archetypes, credited champion-level Insights and every Matchup involving the champion", () => {
    const zed = kb.opponent("zed");

    expect(zed).toMatchObject({ name: "Zed", primaryArchetype: "Assassin" });
    expect(zed.insights).toEqual([
      expect.objectContaining({ id: "zed-curve", source: { id: "coach-a", name: "Coach A" }, patch: "16.22" }),
      expect.objectContaining({ id: "zed-no-patch", outdated: false }),
    ]);
    expect(zed.matchups.map((m) => m.key)).toEqual(["mid/akali--zed"]);
  });

  it("accepts champion Insights without a Patch (D23.6)", () => {
    expect(report.issues.filter((i) => i.file === "champions/zed.yaml")).toEqual([]);
  });

  it("says when a champion has no Archetype yet", () => {
    expect(kb.opponent("orianna").primaryArchetype).toBeUndefined();
  });
});
