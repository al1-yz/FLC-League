import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { beforeEach, describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/content";
import { recordMastery, recordVerdict } from "@/user-data";

/** Ticket 22: mastery per Focus Champion (D22.10). */
let dir: string;
const kb = () => loadKnowledgeBase(dir).kb;
const day = (d: string) => new Date(`${d}T12:00:00Z`);

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flc-mastery-"));
  cpSync("tests/content/fixtures/baseline", dir, { recursive: true });
});

describe("Mastery", () => {
  it("starts unset", () => {
    expect(kb().mastery("orianna")).toEqual({ history: [] });
  });

  it("is saved to me/mastery.yaml; the latest entry is current and earlier ones are history", () => {
    expect(recordMastery(dir, "orianna", 4, day("2026-11-01"))).toEqual({ ok: true });
    expect(recordMastery(dir, "orianna", 6, day("2026-12-01"))).toEqual({ ok: true });
    expect(recordMastery(dir, "akali", 2, day("2026-12-01"))).toEqual({ ok: true });

    expect(parse(readFileSync(join(dir, "me", "mastery.yaml"), "utf8"))).toEqual([
      { champion: "orianna", level: 4, date: "2026-11-01" },
      { champion: "orianna", level: 6, date: "2026-12-01" },
      { champion: "akali", level: 2, date: "2026-12-01" },
    ]);
    expect(kb().mastery("orianna")).toEqual({
      current: { level: 6, date: "2026-12-01" },
      history: [{ level: 4, date: "2026-11-01" }],
    });
  });

  it("a second entry on the same day replaces the first", () => {
    recordMastery(dir, "orianna", 4, day("2026-12-01"));
    recordMastery(dir, "orianna", 5, day("2026-12-01"));
    expect(kb().mastery("orianna")).toEqual({ current: { level: 5, date: "2026-12-01" }, history: [] });
  });

  it("accepts whole levels from 1 to 10 for Focus Champions only", () => {
    expect(recordMastery(dir, "orianna", 0)).toEqual({ ok: false, reason: expect.stringContaining("1 to 10") });
    expect(recordMastery(dir, "orianna", 11)).toEqual({ ok: false, reason: expect.stringContaining("1 to 10") });
    expect(recordMastery(dir, "orianna", 5.5)).toEqual({ ok: false, reason: expect.stringContaining("1 to 10") });
    expect(recordMastery(dir, "syndra", 5)).toEqual({ ok: false, reason: expect.stringContaining("Focus Champion") });
  });

  it("each Verdict shows the mastery held on its date by the champion it is viewed as", () => {
    recordMastery(dir, "orianna", 3, day("2026-11-01"));
    recordVerdict(dir, "mid/orianna--syndra", { difficulty: 4, confidence: "low", notes: "" }, day("2026-11-10"));
    recordMastery(dir, "orianna", 7, day("2026-11-20"));

    const verdict = kb().matchup("mid/orianna--syndra", "orianna").verdict;
    expect(verdict?.latest).toMatchObject({ difficulty: 4, mastery: 3 });
  });

  it("a Verdict recorded before any mastery shows none", () => {
    recordVerdict(dir, "mid/orianna--syndra", { difficulty: 2, confidence: "high", notes: "" }, day("2026-11-10"));
    recordMastery(dir, "orianna", 7, day("2026-11-20"));
    expect(kb().matchup("mid/orianna--syndra", "orianna").verdict?.latest.mastery).toBeUndefined();
  });
});
