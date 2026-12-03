import { describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/content";

describe("Third-party References in the Statistics Section", () => {
  const { kb, report } = loadKnowledgeBase("tests/content/fixtures/rich");
  const references = kb.matchup("mid/akali--zed", "akali").references;

  it("shows Source, link, rank filter, Patch, games and recorded date (FR-036)", () => {
    expect(references.find((r) => r.id === "ref-akali")).toEqual({
      id: "ref-akali",
      source: { id: "stats-site", name: "Stats Site" },
      link: "https://example.com/stats/akali-vs-zed",
      forChampion: expect.objectContaining({ id: "akali", name: "Akali" }),
      rankFilter: "Emerald+",
      patches: "Patch 16.22",
      games: 412,
      recorded: "2026-11-10",
      figures: [
        { label: "Win rate", value: "48.9%" },
        { label: "Gold diff @15", value: "-120" },
      ],
    });
  });

  it("labels a patch range as a range", () => {
    expect(references.find((r) => r.id === "ref-range")).toMatchObject({ rankFilter: "Diamond+", patches: "Patches 16.20–16.22" });
  });

  it("replaces every figure with insufficient data below 100 games (I8)", () => {
    const small = references.find((r) => r.id === "ref-small")!;
    expect(small.figures).toBeUndefined();
    expect(small.insufficient).toBe("insufficient data (37 games)");
    expect(JSON.stringify(small)).not.toContain("62.1");
    expect(JSON.stringify(small)).not.toContain("71%");
  });

  it("keeps each Reference separate: one entry per Reference, never a combined figure (I9)", () => {
    expect(references.map((r) => r.id)).toEqual(["ref-akali", "ref-range", "ref-small"]);
  });

  it("rejects a Reference about a champion outside the Matchup", () => {
    expect(report.issues).toContainEqual(expect.objectContaining({ file: "matchups/mid/akali--zed.yaml", entryId: "ref-stranger", rule: "R-ABOUT" }));
  });

  it("a Matchup without References has none", () => {
    expect(kb.matchup("mid/akali--orianna", "akali").references).toEqual([]);
  });
});
