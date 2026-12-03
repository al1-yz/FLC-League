import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/content";
import { SECTIONS, sectionsFor } from "@/content";
import { flagConflict } from "@/user-data";

/** Feature 001 amendment: tickets 18–21 (D22.2–D22.6, D23.6, D24.1–D24.3). */
const { kb, report } = loadKnowledgeBase("tests/content/fixtures/amend");
const issue = (entryId: string) => report.issues.filter((i) => i.entryId === entryId).map((i) => i.rule);
const sections = () => kb.matchup("mid/akali--zed", "akali").groups.flatMap((g) => g.sections);
const insight = (id: string) => sections().flatMap((s) => s.insights).find((i) => i.id === id);

describe("Ticket 18: several Sources on one Insight", () => {
  it("keeps the first credit and lists the others with their own links", () => {
    expect(insight("multi")).toMatchObject({
      source: { id: "coach-a", name: "Coach A" },
      link: "https://example.com/a1",
      alsoCredited: [
        { source: { id: "coach-b", name: "Coach B" }, link: "https://example.com/b1" },
        { source: { id: "vid", name: "Video Coach" }, link: "https://example.com/v1", locator: "3:10" },
      ],
    });
  });

  it("a single-source Insight has no extra credits", () => {
    expect(insight("no-patch")?.alsoCredited).toEqual([]);
  });

  it("an extra credit follows the same Source rules as the first one", () => {
    expect(issue("extra-unknown-source")).toEqual(["R-SRC"]);
    expect(issue("extra-video-no-timestamp")).toEqual(["R-SRC"]);
    expect(issue("extra-no-link")).toEqual(["R-SRC"]);
    for (const id of ["extra-unknown-source", "extra-video-no-timestamp", "extra-no-link"]) expect(insight(id)).toBeUndefined();
  });

  it("General Concept and champion Insights carry extra credits too", () => {
    expect(kb.concept("recall-timing").insights.find((i) => i.id === "rt-stay")?.alsoCredited).toEqual([
      { source: { id: "coach-b", name: "Coach B" }, link: "https://example.com/r1b" },
    ]);
    expect(kb.opponent("akali").insights.find((i) => i.id === "ak-b")?.alsoCredited).toEqual([]);
  });

  it("the review list names every credited Source", () => {
    expect(kb.unreviewed().find((i) => i.id === "multi")?.alsoCredited).toEqual([
      { id: "coach-b", name: "Coach B" },
      { id: "vid", name: "Video Coach" },
    ]);
  });
});

describe("Ticket 19: Conflicts in General Concept and champion files", () => {
  it("a General Concept shows its Conflicts", () => {
    expect(kb.concept("recall-timing").conflicts).toEqual([["rt-stay", "rt-go"]]);
  });

  it("a champion page shows its Conflicts", () => {
    expect(kb.opponent("akali").conflicts).toEqual([["ak-a", "ak-b"]]);
  });

  it("both Insights must be different, valid and in the same file", () => {
    expect(issue("c-missing")).toEqual(["R-CONFLICT"]);
    expect(issue("c-elsewhere")).toEqual(["R-CONFLICT"]);
    expect(issue("c-self")).toEqual(["R-CONFLICT"]);
  });

  it("the user can flag a Conflict inside a General Concept or a champion, not across them", () => {
    const dir = mkdtempSync(join(tmpdir(), "flc-amend-"));
    cpSync("tests/content/fixtures/amend", dir, { recursive: true });
    expect(flagConflict(dir, "rt-plain", "rt-go")).toEqual({ ok: true });
    expect(loadKnowledgeBase(dir).kb.concept("recall-timing").conflicts).toContainEqual(["rt-plain", "rt-go"]);
    expect(flagConflict(dir, "rt-plain", "ak-b")).toEqual({ ok: false, reason: expect.stringContaining("same Matchup, General Concept or champion") });
  });

  it("the review operations see concept and champion Conflicts", () => {
    expect(kb.locate("rt-stay")?.conflictsWith).toEqual(["rt-go"]);
    expect(kb.locate("ak-b")?.conflictsWith).toEqual(["ak-a"]);
  });
});

describe("Ticket 20: Insights don't need a Patch", () => {
  it("an Insight without a Patch loads and is never outdated", () => {
    expect(issue("no-patch")).toEqual([]);
    expect(insight("no-patch")).toMatchObject({ outdated: false });
    expect(insight("no-patch")?.patch).toBeUndefined();
    expect(insight("old-patch")?.outdated).toBe(true);
  });

  it("a malformed Patch is still reported", () => {
    expect(issue("bad-patch")).toEqual(["R-PATCH"]);
  });

  it("Insights without a Patch come after those with one", () => {
    expect(sections().find((s) => s.id === "early-game")?.insights.map((i) => i.id)).toEqual(["current-patch", "old-patch", "no-patch"]);
    expect(kb.opponent("akali").insights.map((i) => i.id)).toEqual(["ak-b", "ak-a"]);
  });

  it("champion Insights without a Patch load too", () => {
    expect(issue("ak-a")).toEqual([]);
    expect(kb.opponent("akali").insights.find((i) => i.id === "ak-a")?.outdated).toBe(false);
  });
});

describe("Ticket 21: Recall plan Section, recall and pattern tags", () => {
  it("Recall plan follows Power spikes in the Game timeline of both Lanes", () => {
    for (const lane of ["mid", "bot"] as const) {
      const ids = sectionsFor(lane).map((s) => s.id);
      expect(ids.indexOf("recall-plan")).toBe(ids.indexOf("power-spikes") + 1);
    }
    expect(SECTIONS.find((s) => s.id === "recall-plan")).toMatchObject({ title: "Recall plan", group: "timeline" });
    expect(sectionsFor("mid")).toHaveLength(18);
    expect(sectionsFor("bot")).toHaveLength(19);
  });

  it("recall tags load with a level, a wave or both", () => {
    expect(insight("recall-ok")?.recall).toEqual({ level: 6, wave: "after crashing wave 3" });
    expect(insight("recall-wave-only")?.recall).toEqual({ wave: "wave 7" });
    expect(insight("recall-plain")?.recall).toBeUndefined();
  });

  it("a recall tag needs a field, a level from 1 to 18 and the Recall plan Section", () => {
    expect(issue("recall-empty")).toEqual(["R-SHAPE"]);
    expect(issue("recall-level-19")).toEqual(["R-SHAPE"]);
    expect(issue("recall-wrong-section")).toEqual(["R-SECTION"]);
  });

  it("trade patterns load with setup, trade and follow-up", () => {
    expect(insight("pattern-ok")?.pattern).toEqual({ setup: "Walk up behind the wave.", trade: "Q then auto.", followUp: "Shroud out when Zed answers." });
  });

  it("a trade pattern needs all three steps and the Trading patterns Section", () => {
    expect(issue("pattern-partial")).toEqual(["R-SHAPE"]);
    expect(issue("pattern-wrong-section")).toEqual(["R-SECTION"]);
  });

  it("the Recall plan Section links to its General Concept", () => {
    expect(sections().find((s) => s.id === "recall-plan")?.concepts).toEqual([{ id: "recall-timing", name: "Recall timing" }]);
  });

  it("nothing else in the fixture is reported", () => {
    const expected = [
      "extra-unknown-source", "extra-video-no-timestamp", "extra-no-link", "bad-patch",
      "recall-empty", "recall-level-19", "recall-wrong-section", "pattern-partial", "pattern-wrong-section",
      "c-missing", "c-elsewhere", "c-self",
    ];
    expect(report.issues.map((i) => i.entryId).sort()).toEqual(expected.sort());
  });
});
