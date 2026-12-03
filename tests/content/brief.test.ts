import { cpSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/content";
import { briefOf } from "@/content/brief";
import { recordVerdict, saveMeNote } from "@/user-data";

const entry = (id: string, section: string, about: string, claim: string, extra = "") =>
  `  - { id: ${id}, section: ${section}, about: ${about}, claim: "${claim}", source: coach-a, link: "https://example.com/${id}", patch: "16.22", noted: 2026-11-10, collectedBy: user${extra} }\n`;

function contentDir() {
  const dir = mkdtempSync(join(tmpdir(), "flc-brief-"));
  cpSync("tests/content/fixtures/rich", dir, { recursive: true });
  writeFileSync(
    join(dir, "matchups/mid/akali--zed.yaml"),
    "lane: mid\nchampions: [akali, zed]\ninsights:\n" +
      entry("win-1", "win-conditions", "akali", "Akali wins by roaming after shoving.") +
      entry("win-2", "win-conditions", "zed", "Zed wins by killing Akali before 6.") +
      entry("spike-zed-3", "power-spikes", "zed", "Zed's level 3 all-in.", ", spike: { level: 3 }") +
      entry("spike-akali-6", "power-spikes", "akali", "Akali's level 6.", ", spike: { level: 6 }") +
      entry("spike-zed-6", "power-spikes", "zed", "Zed's level 6.", ", spike: { level: 6 }") +
      entry("spike-zed-9", "power-spikes", "zed", "Zed's level 9.", ", spike: { level: 9 }") +
      entry("cd-zed-w", "cooldown-windows", "zed", "Trade when Zed's shadow is down.") +
      entry("cd-akali", "cooldown-windows", "akali", "Akali is weak without her shroud.") +
      entry("rune-akali", "runes", "akali", "Conqueror for the extended trades.") +
      entry("rune-zed", "runes", "zed", "Zed takes Electrocute.") +
      entry("spells-akali", "summoner-spells", "akali", "Ignite to secure the level 6 kill.") +
      "conflicts:\n  - { id: c-win, insights: [win-1, win-2] }\n",
  );
  return dir;
}

describe("Before the game", () => {
  it("picks win conditions, both sides' first spikes, cooldowns to punish and your build, as Akali", () => {
    const dir = contentDir();
    const brief = briefOf(loadKnowledgeBase(dir).kb.matchup("mid/akali--zed", "akali"));

    expect(brief.winConditions.map((p) => p.id)).toEqual(["win-1", "win-2"]);
    expect(brief.winConditions.every((p) => p.disputed)).toBe(true);
    expect(brief.theirSpikes).toEqual([
      expect.objectContaining({ id: "spike-zed-3", label: "Level 3", source: "Coach A", disputed: false }),
      expect.objectContaining({ id: "spike-zed-6", label: "Level 6" }),
    ]);
    expect(brief.yourSpikes.map((p) => p.id)).toEqual(["spike-akali-6"]);
    expect(brief.punish.map((p) => p.id)).toEqual(["cd-zed-w"]);
    expect(brief.build.map((p) => p.id)).toEqual(["rune-akali", "spells-akali"]);
    expect(brief.verdict).toBeUndefined();
  });

  it("follows the perspective: as Zed, Akali's spikes are the ones to respect", () => {
    const brief = briefOf(loadKnowledgeBase(contentDir()).kb.matchup("mid/akali--zed", "zed"));
    expect(brief.theirSpikes.map((p) => p.id)).toEqual(["spike-akali-6"]);
    expect(brief.punish.map((p) => p.id)).toEqual(["cd-akali"]);
    expect(brief.build.map((p) => p.id)).toEqual(["rune-zed"]);
  });

  it("brings your latest Verdict and your two most recent notes", () => {
    const dir = contentDir();
    recordVerdict(dir, "mid/akali--zed", { difficulty: 4, confidence: "high", notes: "Respect level 3." });
    saveMeNote(dir, { matchup: "mid/akali--zed", section: "early-game" }, "Old note.", undefined, new Date("2026-11-01T12:00:00Z"));
    saveMeNote(dir, { matchup: "mid/akali--zed", section: "kill-windows" }, "Newest note.", undefined, new Date("2026-11-10T12:00:00Z"));
    saveMeNote(dir, { matchup: "mid/akali--zed", section: "runes" }, "Middle note.", undefined, new Date("2026-11-05T12:00:00Z"));

    const brief = briefOf(loadKnowledgeBase(dir).kb.matchup("mid/akali--zed", "akali"));
    expect(brief.verdict).toMatchObject({ difficulty: 4, notes: "Respect level 3." });
    expect(brief.yourNotes).toEqual([
      expect.objectContaining({ section: "Kill windows", text: "Newest note." }),
      expect.objectContaining({ section: "Runes", text: "Middle note." }),
    ]);
  });

  it("is empty, not broken, for a Matchup with no content", () => {
    const brief = briefOf(loadKnowledgeBase("tests/content/fixtures/rich").kb.matchup("mid/akali--orianna", "akali"));
    expect(brief).toEqual({ winConditions: [], theirSpikes: [], yourSpikes: [], punish: [], build: [], yourNotes: [] });
  });
});
