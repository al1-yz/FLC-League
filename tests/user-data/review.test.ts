import { cpSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/content";
import * as userData from "@/user-data";
import { approveInsight, flagConflict, rejectInsight } from "@/user-data";

let dir: string;
const KEY = "mid/orianna--syndra";
const MATCHUP_FILE = "matchups/mid/orianna--syndra.yaml";

const kb = () => loadKnowledgeBase(dir).kb;
const section = (id: string) => kb().matchup(KEY, "orianna").groups.flatMap((g) => g.sections).find((s) => s.id === id)!;
const read = (file: string) => readFileSync(join(dir, file), "utf8");

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flc-review-"));
  cpSync("tests/content/fixtures/review", dir, { recursive: true });
});

describe("Unreviewed Insights", () => {
  it("lists every Claude-collected Insight not yet approved, with subject, Section, Source and Patch (FR-035)", () => {
    const items = kb().unreviewed();
    expect(items.map((i) => i.id).sort()).toEqual(
      ["az-trade-1", "os-early-1", "os-runes-2", "os-trade-1", "os-trade-2", "syndra-trait-1"].sort(),
    );
    expect(items.find((i) => i.id === "os-trade-1")).toMatchObject({
      subject: { kind: "matchup", key: KEY, label: "Orianna vs Syndra", href: "/mid/matchup/orianna--syndra" },
      section: { id: "trading-patterns", title: "Trading patterns" },
      source: { id: "coach-curtis", name: "Coach Curtis" },
      patch: "16.22",
    });
    expect(items.find((i) => i.id === "syndra-trait-1")).toMatchObject({
      subject: { kind: "champion", key: "syndra", label: "Syndra", href: "/opponents/syndra" },
    });
    expect(items.find((i) => i.id === "syndra-trait-1")?.section).toBeUndefined();
  });

  it("badges Unreviewed Insights where they are shown", () => {
    const trading = section("trading-patterns").insights;
    expect(trading.every((i) => i.unreviewed)).toBe(true);
    expect(section("runes").insights.find((i) => i.id === "os-runes-1")?.unreviewed).toBe(false);
    expect(kb().opponent("syndra").insights[0].unreviewed).toBe(true);
  });
});

describe("approveInsight", () => {
  it("removes the badge everywhere, and it stays removed after a restart", () => {
    expect(approveInsight(dir, "os-trade-1")).toEqual({ ok: true });

    expect(kb().unreviewed().map((i) => i.id)).not.toContain("os-trade-1");
    expect(section("trading-patterns").insights.find((i) => i.id === "os-trade-1")?.unreviewed).toBe(false);
    expect(kb().matchupsFor("orianna", "mid").find((m) => m.key === KEY)?.unreviewed).toBe(3);
    expect(read("me/review.yaml")).toContain("os-trade-1");
  });

  it("refuses unknown and already-reviewed Insights", () => {
    expect(approveInsight(dir, "nope")).toEqual({ ok: false, reason: expect.stringContaining("no longer exists") });
    expect(approveInsight(dir, "os-runes-1")).toEqual({ ok: false, reason: expect.stringContaining("already reviewed") });
    approveInsight(dir, "os-trade-1");
    expect(approveInsight(dir, "os-trade-1")).toEqual({ ok: false, reason: expect.stringContaining("already reviewed") });
  });
});

describe("rejectInsight", () => {
  it("deletes only that entry from its collected file, keeping the rest of the file as it was", () => {
    const before = read(MATCHUP_FILE);
    expect(rejectInsight(dir, "os-trade-2")).toEqual({ ok: true });

    const after = read(MATCHUP_FILE);
    const removed = before.slice(before.indexOf("  - id: os-trade-2"), before.indexOf("  # Early game notes"));
    expect(after).toBe(before.replace(removed, ""));
    expect(kb().unreviewed().map((i) => i.id)).not.toContain("os-trade-2");
    expect(section("trading-patterns").insights.map((i) => i.id)).toEqual(["os-trade-1"]);
  });

  it("removes the Conflicts it belongs to, and the other Insight is shown normally", () => {
    flagConflict(dir, "os-trade-1", "os-trade-2");
    expect(rejectInsight(dir, "os-runes-2")).toEqual({ ok: true });

    expect(read(MATCHUP_FILE)).not.toContain("os-c-runes");
    expect(read(MATCHUP_FILE)).not.toContain("os-runes-2");
    expect(section("runes").conflicts).toEqual([]);
    expect(section("runes").insights.map((i) => i.id)).toEqual(["os-runes-1"]);

    rejectInsight(dir, "os-trade-2");
    expect(read("me/conflicts.yaml")).not.toContain("os-trade-2");
    expect(section("trading-patterns").conflicts).toEqual([]);
    expect(loadKnowledgeBase(dir).report.issues).toEqual([]);
  });

  it("deletes champion-level Insights too", () => {
    expect(rejectInsight(dir, "syndra-trait-1")).toEqual({ ok: true });
    expect(kb().opponent("syndra").insights).toEqual([]);
    expect(read("champions/syndra.yaml")).toContain("primaryArchetype: control-mage");
  });

  it("refuses to delete reviewed or user-collected Insights", () => {
    approveInsight(dir, "os-trade-1");
    expect(rejectInsight(dir, "os-trade-1")).toEqual({ ok: false, reason: expect.stringContaining("Only Unreviewed") });
    expect(rejectInsight(dir, "os-runes-1")).toEqual({ ok: false, reason: expect.stringContaining("Only Unreviewed") });
    expect(read(MATCHUP_FILE)).toContain("os-trade-1");
  });
});

describe("flagConflict", () => {
  it("links two Insights of the same Matchup Section, shown side by side from then on (I17)", () => {
    expect(flagConflict(dir, "os-trade-1", "os-trade-2")).toEqual({ ok: true });
    expect(section("trading-patterns").conflicts).toEqual([["os-trade-1", "os-trade-2"]]);
    expect(read(MATCHUP_FILE)).not.toContain("os-trade-1, os-trade-2");
  });

  it("refuses across Sections, across subjects, duplicates and self-links, with a reason", () => {
    expect(flagConflict(dir, "os-trade-1", "os-early-1")).toEqual({ ok: false, reason: expect.stringContaining("same Section") });
    expect(flagConflict(dir, "os-trade-1", "az-trade-1")).toEqual({ ok: false, reason: expect.stringContaining("same Matchup") });
    expect(flagConflict(dir, "os-trade-1", "syndra-trait-1")).toEqual({ ok: false, reason: expect.stringContaining("same Matchup") });
    expect(flagConflict(dir, "os-trade-1", "os-trade-1")).toEqual({ ok: false, reason: expect.stringContaining("two different") });
    expect(flagConflict(dir, "os-runes-2", "os-runes-1")).toEqual({ ok: false, reason: expect.stringContaining("already") });
    expect(flagConflict(dir, "os-trade-1", "nope")).toEqual({ ok: false, reason: expect.stringContaining("no longer exists") });
  });
});

describe("Ownership", () => {
  it("offers no operation that edits external Insight text (FR-027)", () => {
    expect(Object.keys(userData).filter((name) => typeof (userData as Record<string, unknown>)[name] === "function").sort()).toEqual(
      ["approveInsight", "deleteMeNote", "flagConflict", "recordMastery", "recordVerdict", "rejectInsight", "saveMeNote"].sort(),
    );
  });

  it("keeps approvals and user Conflicts under me/, and the collected file untouched", () => {
    const before = read(MATCHUP_FILE);
    approveInsight(dir, "os-trade-1");
    flagConflict(dir, "os-trade-1", "os-trade-2");
    expect(read(MATCHUP_FILE)).toBe(before);
    expect(readdirSync(join(dir, "me")).sort()).toEqual(["conflicts.yaml", "review.yaml"]);
  });
});

describe("US5 independent test", () => {
  it("approve 3, reject 1, flag 1 pair, restart: the result holds", () => {
    approveInsight(dir, "os-trade-1");
    approveInsight(dir, "os-early-1");
    approveInsight(dir, "syndra-trait-1");
    rejectInsight(dir, "az-trade-1");
    flagConflict(dir, "os-trade-1", "os-trade-2");

    const restarted = loadKnowledgeBase(dir).kb;
    expect(restarted.unreviewed().map((i) => i.id).sort()).toEqual(["os-runes-2", "os-trade-2"]);
    expect(restarted.matchupsFor("akali", "mid")).toEqual([expect.objectContaining({ key: "mid/akali--zed", insights: 0 })]);
    expect(section("trading-patterns").conflicts).toEqual([["os-trade-1", "os-trade-2"]]);
  });
});
