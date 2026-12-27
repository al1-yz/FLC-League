import { cpSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/content";

/** FR-036, D28.8: pro games attached to a General Concept, from 2023 on, always with a note. */
const dir = mkdtempSync(join(tmpdir(), "flc-attached-"));
cpSync("tests/content/fixtures/rich", dir, { recursive: true });
const game = (id: string, date: string, more: string) => `  - {game: ${id}, lane: mid, date: "${date}", title: Chovy vs Faker, link: "https://example.com/g"${more}}\n`;
writeFileSync(
  join(dir, "concepts/tempo.yaml"),
  "name: Tempo\ngames:\n" +
    game("A_1", "2023-01-01", ", source: coach-a, as: orianna, note: Watch the wave.") +
    game("A_2", "2024-05-01", ", source: coach-a, note: Watch the recall.") +
    game("A_3", "2022-12-31", ", source: coach-a, note: Too old.") +
    game("A_4", "2024-05-01", ", source: coach-a") +
    game("A_5", "2024-05-01", ", source: nobody, note: No such source.") +
    '  - {game: A_6, lane: top, date: "2024-05-01", title: x, source: coach-a, link: "https://example.com/g", note: n}\n',
);
const { kb, report } = loadKnowledgeBase(dir);

describe("Pro games on a General Concept", () => {
  it("are shown newest first, with their Source", () => {
    expect(kb.concept("tempo").games.map((g) => g.game)).toEqual(["A_2", "A_1"]);
    expect(kb.concept("tempo").games[1]).toEqual({ game: "A_1", lane: "mid", date: "2023-01-01", title: "Chovy vs Faker", as: "orianna", source: { id: "coach-a", name: "Coach A" }, link: "https://example.com/g", note: "Watch the wave." });
  });

  it("are reported and hidden when older than 2023, without a note, or without a valid credit", () => {
    const rules = report.issues.filter((i) => i.file === "concepts/tempo.yaml").map((i) => [i.entryId, i.rule]);
    expect(rules).toEqual([["A_3", "R-GAME"], ["A_4", "R-GAME"], ["A_5", "R-SRC"], ["A_6", "R-SHAPE"]]);
  });
});
