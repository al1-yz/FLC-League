import { describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/content";

/** D25.1–D25.2: General Concepts as one text in our words, named strategies signed inline, References at the end. */
const { kb, report } = loadKnowledgeBase("tests/content/fixtures/article");
const concept = kb.concept("recall-timing");

describe("General Concept articles", () => {
  it("splits each part into paragraphs and keeps the optional heading", () => {
    expect(concept.article).toEqual([
      { paragraphs: ["Recalls are planned before the game.", "A **cannon wave** is slow to clear, which is why the [[seven]] works."] },
      { heading: "Buying", paragraphs: ["Spend it all."] },
    ]);
  });

  it("credits a named strategy to everyone who names it, each with a link", () => {
    expect(concept.terms).toEqual([
      {
        id: "seven",
        name: "7-minute recall",
        credits: [
          { source: { id: "vid", name: "Video Coach" }, link: "https://example.com/v1", locator: "1:05" },
          { source: { id: "coach-b", name: "Coach B" }, link: "https://example.com/b2" },
        ],
      },
    ]);
  });

  it("lists every Source of the Insights and terms as References, by name, links merged and timestamps in order", () => {
    expect(concept.references).toEqual([
      { source: { id: "coach-a", name: "Coach A" }, links: [{ link: "https://example.com/a1", locators: [] }] },
      { source: { id: "coach-b", name: "Coach B" }, links: [{ link: "https://example.com/b1", locators: [] }, { link: "https://example.com/b2", locators: [] }] },
      { source: { id: "vid", name: "Video Coach" }, links: [{ link: "https://example.com/v1", locators: ["0:20", "1:05"] }] },
    ]);
  });

  it("reports terms that break the Source rules, repeat an id or lack a name", () => {
    const of = (id: string) => report.issues.filter((i) => i.file === "concepts/broken.yaml" && i.entryId === id).map((i) => i.rule);
    expect(of("no-time")).toEqual(["R-SRC"]);
    expect(of("ok")).toEqual(["R-ID"]);
    expect(of("no-name")).toEqual(["R-SHAPE"]);
    expect(kb.concept("broken").terms.map((t) => t.name)).toEqual(["Fine"]);
  });

  it("reports article parts that name an undefined term or have no text, and keeps the rest", () => {
    const rules = report.issues.filter((i) => i.file === "concepts/broken.yaml" && !i.entryId).map((i) => i.rule);
    expect(rules).toEqual(["R-ARTICLE", "R-SHAPE"]);
    expect(kb.concept("broken").article).toEqual([{ paragraphs: ["Uses [[ok]] only."] }]);
  });

  it("nothing else in the fixture is reported", () => {
    expect(report.issues.every((i) => i.file === "concepts/broken.yaml")).toBe(true);
  });
});
