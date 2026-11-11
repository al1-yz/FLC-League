import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/content";
import { saveMeNote } from "@/user-data";

const FIXTURE = "tests/content/fixtures/rich";

describe("General Concepts", () => {
  const { kb, report } = loadKnowledgeBase(FIXTURE);

  it("lists every General Concept by name", () => {
    expect(kb.concepts()).toEqual([
      { id: "tempo", name: "Tempo", insights: 0 },
      { id: "wave-management", name: "Wave Management", summary: expect.stringContaining("minion wave"), insights: 2 },
    ]);
  });

  it("shows credited Insights with their noted date and no Patch (I2)", () => {
    const concept = kb.concept("wave-management");
    expect(concept.insights).toEqual([
      expect.objectContaining({ id: "wm-slow-push", source: { id: "coach-b", name: "Coach B" }, noted: "2026-11-10", unreviewed: true }),
      expect.objectContaining({ id: "wm-freeze", source: { id: "coach-a", name: "Coach A" }, noted: "2026-11-08", unreviewed: false }),
    ]);
    expect(concept.insights.every((i) => !("patch" in i) && !("outdated" in i))).toBe(true);
  });

  it("rejects a General Concept Insight that carries a Patch", () => {
    expect(report.issues).toContainEqual(expect.objectContaining({ file: "concepts/wave-management.yaml", entryId: "wm-patched", rule: "R-PATCH" }));
  });

  it("derives Applied in from the Section-to-concept map: Matchup Sections with content", () => {
    expect(kb.concept("wave-management").appliedIn).toEqual([
      { matchup: "mid/akali--zed", label: "Akali vs Zed", section: { id: "trading-patterns", title: "Trading patterns" }, href: "/mid/matchup/akali--zed#trading-patterns" },
    ]);
  });

  it("an empty General Concept is a gap, not an error", () => {
    expect(kb.concept("tempo")).toMatchObject({ name: "Tempo", insights: [], meNotes: [], appliedIn: [] });
  });

  it("Matchup Sections link to their General Concepts", () => {
    const sections = kb.matchup("mid/akali--zed", "akali").groups.flatMap((g) => g.sections);
    expect(sections.find((s) => s.id === "early-game")?.concepts).toEqual([
      { id: "wave-management", name: "Wave Management" },
      { id: "tempo", name: "Tempo" },
    ]);
    expect(sections.find((s) => s.id === "overview")?.concepts).toEqual([]);
  });

  it("reports unknown Sections and concepts in the map", () => {
    expect(report.issues.filter((i) => i.file === "config/section-concepts.yaml").map((i) => i.entryId).sort()).toEqual(["all-in-windows", "not-a-section"]);
    expect(kb.matchup("mid/akali--zed", "akali").groups.flatMap((g) => g.sections).find((s) => s.id === "all-in-windows")?.concepts).toEqual([]);
  });

  it("Me notes can be added on a General Concept, and a Section with only a Me note counts as applied", () => {
    const dir = mkdtempSync(join(tmpdir(), "flc-concept-"));
    cpSync(FIXTURE, dir, { recursive: true });
    saveMeNote(dir, { concept: "tempo" }, "Recall on a crashed wave.", undefined, new Date("2026-11-11T12:00:00Z"));
    saveMeNote(dir, { matchup: "mid/akali--zed", section: "early-game" }, "Shove level 1.");

    const concept = loadKnowledgeBase(dir).kb.concept("tempo");
    expect(concept.meNotes).toEqual([expect.objectContaining({ text: "Recall on a crashed wave.", createdAt: "2026-11-11" })]);
    expect(concept.appliedIn.map((a) => a.section.id)).toEqual(["early-game"]);
  });

  it("Unreviewed General Concept Insights reach the review list without a Patch", () => {
    const item = kb.unreviewed().find((i) => i.id === "wm-slow-push");
    expect(item).toMatchObject({ subject: { kind: "concept", key: "wave-management", label: "Wave Management", href: "/concepts/wave-management" } });
    expect(item?.patch).toBeUndefined();
  });
});
