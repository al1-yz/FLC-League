import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/content";
import { answerQuestion, askQuestion, deleteGame, deleteQuestion, gameNotes, logGame, masterGoal, saveGameNote, setGoal } from "@/user-data";

/** Tickets 25–28: practice goals, the game log, open questions and cooldowns (D26, D27). */
let dir: string;
const KEY = "mid/orianna--syndra";
const kb = () => loadKnowledgeBase(dir).kb;
const day = (d: string) => new Date(`${d}T12:00:00Z`);
const phase = (id: string) => kb().goals().find((g) => g.phase === id)!;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flc-practice-"));
  cpSync("tests/content/fixtures/baseline", dir, { recursive: true });
});

describe("Practice goals", () => {
  it("keeps one current goal per phase, in phase order", () => {
    expect(kb().goals()).toEqual([
      { phase: "early", label: "Early game", history: [] },
      { phase: "mid", label: "Mid game", history: [] },
      { phase: "late", label: "Late game", history: [] },
    ]);
    expect(setGoal(dir, { phase: "early", text: " Hit level 2 first. " }, day("2026-12-01"))).toEqual({ ok: true });
    expect(phase("early").current).toMatchObject({ text: "Hit level 2 first.", setAt: "2026-12-01", mastered: false });
    expect(phase("mid").current).toBeUndefined();
  });

  it("a mastered or replaced goal becomes history, newest first", () => {
    setGoal(dir, { phase: "early", text: "First" }, day("2026-12-01"));
    masterGoal(dir, phase("early").current!.id, day("2026-12-05"));
    expect(phase("early").current).toBeUndefined();
    setGoal(dir, { phase: "early", text: "Second" }, day("2026-12-05"));
    setGoal(dir, { phase: "early", text: "Third" }, day("2026-12-09"));
    expect(phase("early").current?.text).toBe("Third");
    expect(phase("early").history.map((g) => [g.text, g.mastered, g.endedAt])).toEqual([
      ["Second", false, "2026-12-09"],
      ["First", true, "2026-12-05"],
    ]);
  });

  it("rewording a goal the day it was set leaves no history, unless a game already used it", () => {
    setGoal(dir, { phase: "mid", text: "Ward frist" }, day("2026-12-01"));
    setGoal(dir, { phase: "mid", text: "Ward first" }, day("2026-12-01"));
    expect(phase("mid").history).toEqual([]);
    logGame(dir, KEY, { playedAs: "orianna", goals: [{ goal: phase("mid").current!.id, result: "met" }] }, day("2026-12-01"));
    setGoal(dir, { phase: "mid", text: "Something else" }, day("2026-12-01"));
    expect(phase("mid").history.map((g) => g.text)).toEqual(["Ward first"]);
  });

  it("refuses an empty goal, an unknown phase and mastering a past goal", () => {
    expect(setGoal(dir, { phase: "early", text: "  " })).toMatchObject({ ok: false });
    expect(setGoal(dir, { phase: "loading", text: "x" })).toMatchObject({ ok: false });
    expect(masterGoal(dir, "nope")).toMatchObject({ ok: false });
  });

  it("a link to a General Concept that doesn't exist is dropped", () => {
    setGoal(dir, { phase: "late", text: "Group", concept: "gone" });
    expect(phase("late").current).not.toHaveProperty("concept");
  });
});

describe("Game log", () => {
  it("keeps every game of the same Patch, newest first, with goal results and the plan", () => {
    setGoal(dir, { phase: "early", text: "Hit level 2 first." }, day("2026-12-01"));
    const goal = phase("early").current!.id;
    logGame(dir, KEY, { playedAs: "orianna", goals: [{ goal, result: "missed" }], plan: "execution-wrong" }, day("2026-12-02"));
    logGame(dir, KEY, { playedAs: "orianna", goals: [{ goal, result: "met" }], plan: "worked" }, day("2026-12-02"));
    const games = kb().matchup(KEY, "orianna").games;
    expect(games.map((g) => [g.plan, g.goals])).toEqual([
      ["Plan worked", [{ phase: "Early game", text: "Hit level 2 first.", result: "Met" }]],
      ["Execution was wrong", [{ phase: "Early game", text: "Hit level 2 first.", result: "Missed" }]],
    ]);
    expect(games[0]).toMatchObject({ patch: "16.22", date: "2026-12-02", playedAs: { name: "Orianna" } });
    expect(deleteGame(dir, games[0].id)).toEqual({ ok: true });
    expect(kb().matchup(KEY, "orianna").games).toHaveLength(1);
  });

  it("adds nothing when only the Verdict was given, and refuses unknown values", () => {
    expect(logGame(dir, KEY, { playedAs: "orianna", goals: [] })).toEqual({ ok: true });
    expect(logGame(dir, KEY, { playedAs: "zed", goals: [], plan: "worked" })).toMatchObject({ ok: false });
    expect(logGame(dir, KEY, { playedAs: "orianna", goals: [], plan: "luck" })).toMatchObject({ ok: false });
    expect(logGame(dir, KEY, { playedAs: "orianna", goals: [{ goal: "nope", result: "met" }] })).toMatchObject({ ok: false });
    expect(kb().matchup(KEY, "orianna").games).toEqual([]);
  });
});

describe("Questions", () => {
  it("stays open until answered, then stays on the Matchup with its answer", () => {
    askQuestion(dir, KEY, "How do I stop her E?", "early-game", day("2026-12-01"));
    askQuestion(dir, KEY, "Who scales better?", undefined, day("2026-12-02"));
    const { open } = kb().matchup(KEY, "orianna").questions;
    expect(open.map((q) => [q.text, q.section?.title])).toEqual([["How do I stop her E?", "Early game"], ["Who scales better?", undefined]]);

    expect(answerQuestion(dir, open[0].id, "Stand off-angle.", day("2026-12-03"))).toEqual({ ok: true });
    const after = kb().matchup(KEY, "orianna").questions;
    expect(after.open.map((q) => q.text)).toEqual(["Who scales better?"]);
    expect(after.answered).toEqual([expect.objectContaining({ answer: "Stand off-angle.", answeredAt: "2026-12-03", section: { id: "early-game", title: "Early game" } })]);

    deleteQuestion(dir, open[0].id);
    expect(kb().matchup(KEY, "orianna").questions.answered).toEqual([]);
  });

  it("refuses empty text and Sections the Lane doesn't have", () => {
    expect(askQuestion(dir, KEY, " ")).toMatchObject({ ok: false });
    expect(askQuestion(dir, KEY, "x", "support-influence")).toMatchObject({ ok: false });
    expect(answerQuestion(dir, "nope", "x")).toMatchObject({ ok: false });
  });

  it("a Matchup with only a question still shows on the Focus Champion page", () => {
    askQuestion(dir, "mid/orianna--zed", "Is this playable?");
    expect(kb().matchupsFor("orianna", "mid").map((m) => m.key)).toContain("mid/orianna--zed");
  });
});

describe("Cooldowns", () => {
  it("come from the Catalog, the perspective's first; a Catalog without them gives none", () => {
    expect(kb().matchup(KEY, "orianna").cooldowns).toEqual([[], []]);
    const path = join(dir, "catalog", "catalog.json");
    const catalog = JSON.parse(readFileSync(path, "utf8"));
    const spell = { key: "Q", name: "Dark Sphere", cooldowns: [7, 7, 7, 7, 7] };
    catalog.champions = catalog.champions.map((c: { id: string }) => (c.id === "syndra" ? { ...c, spells: [spell] } : c));
    writeFileSync(path, JSON.stringify(catalog));
    expect(kb().matchup(KEY, "orianna").cooldowns).toEqual([[], [spell]]);
    expect(kb().matchup(KEY, "syndra").cooldowns).toEqual([[spell], []]);
  });
});

describe("Notes on a collected game", () => {
  it("are saved once per game, replaced, and deleted when emptied", () => {
    const note = { game: "BR1_1", matchup: KEY, date: "2026-12-20" };
    saveGameNote(dir, { ...note, text: " Bad first back. " }, day("2026-12-27"));
    saveGameNote(dir, { ...note, game: "BR1_2", text: "Other" }, day("2026-12-27"));
    expect(gameNotes(dir)[0]).toEqual({ ...note, lane: "mid", text: "Bad first back.", updatedAt: "2026-12-27" });
    saveGameNote(dir, { ...note, text: "Lost level 2." }, day("2026-12-28"));
    expect(gameNotes(dir).map((n) => n.text).sort()).toEqual(["Lost level 2.", "Other"]);
    saveGameNote(dir, { ...note, text: "  " });
    expect(gameNotes(dir).map((n) => n.game)).toEqual(["BR1_2"]);
  });
});
