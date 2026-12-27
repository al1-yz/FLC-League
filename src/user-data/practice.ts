import { randomUUID } from "node:crypto";
import { sectionsFor, type Lane } from "../content/domain";
import { readList, writeList } from "./files";
import { currentPatch, date, type Result } from "./shared";

/** Game phases a practice goal can belong to, in order (D26.1, after Veigar v2's timeline method). */
export const PHASES = [
  { id: "early", label: "Early game" },
  { id: "mid", label: "Mid game" },
  { id: "late", label: "Late game" },
] as const;
export type Phase = (typeof PHASES)[number]["id"];

export const GOAL_RESULTS = [
  { id: "met", label: "Met" },
  { id: "partly", label: "Partly met" },
  { id: "missed", label: "Missed" },
] as const;
export type GoalResult = (typeof GOAL_RESULTS)[number]["id"];

/** Coach Mysterias: when a game plan fails, was it the plan or the execution? (D26.2) */
export const PLAN_OUTCOMES = [
  { id: "worked", label: "Plan worked" },
  { id: "plan-wrong", label: "Plan was wrong" },
  { id: "execution-wrong", label: "Execution was wrong" },
] as const;
export type PlanOutcome = (typeof PLAN_OUTCOMES)[number]["id"];

/** A practice goal for the user's role (D27.2). Without `endedAt` it is the phase's current goal. */
export type GoalRecord = { id: string; phase: Phase; text: string; concept?: string; setAt: string; endedAt?: string; mastered?: boolean };
/** What happened in one game, beyond the Verdict (D27.1). */
export type GameRecord = {
  id: string;
  matchup: string;
  playedAs: string;
  patch: string;
  date: string;
  goals?: { goal: string; result: GoalResult }[];
  plan?: PlanOutcome;
};
/** A question on a Matchup: open until it has an answer (D26.3, D27.5). */
export type QuestionRecord = { id: string; matchup: string; section?: string; text: string; askedAt: string; answer?: string; answeredAt?: string };

const has = (list: readonly { id: string }[], id: string) => list.some((x) => x.id === id);

/**
 * Sets the current goal of a phase. The goal it replaces stays as history, unless it was set today
 * and no game used it yet: then it was just being reworded.
 */
export function setGoal(dir: string, input: { phase: string; text: string; concept?: string }, now = new Date()): Result {
  const text = input.text.trim();
  if (!has(PHASES, input.phase)) return { ok: false, reason: "A goal belongs to the early, mid or late game." };
  if (!text) return { ok: false, reason: "A goal can't be empty." };
  const today = date(now);
  const goals = readList<GoalRecord>(dir, "goals.yaml");
  const old = goals.find((g) => g.phase === input.phase && !g.endedAt);
  if (old && old.text === text && (old.concept ?? "") === (input.concept ?? "")) return { ok: true };
  const used = old && readList<GameRecord>(dir, "games.yaml").some((game) => game.goals?.some((g) => g.goal === old.id));
  const kept = old && old.setAt === today && !used
    ? goals.filter((g) => g !== old)
    : goals.map((g) => (g === old ? { ...g, endedAt: today, mastered: false } : g));
  const goal: GoalRecord = { id: randomUUID(), phase: input.phase as Phase, text, ...(input.concept && { concept: input.concept }), setAt: today };
  writeList(dir, "goals.yaml", [...kept, goal]);
  return { ok: true };
}

/** Marks a current goal as mastered, which frees its phase for the next one. */
export function masterGoal(dir: string, id: string, now = new Date()): Result {
  const goals = readList<GoalRecord>(dir, "goals.yaml");
  if (!goals.some((g) => g.id === id && !g.endedAt)) return { ok: false, reason: "That goal is no longer current." };
  writeList(dir, "goals.yaml", goals.map((g) => (g.id === id ? { ...g, endedAt: date(now), mastered: true } : g)));
  return { ok: true };
}

/** Adds a game to the log. A game with nothing answered beyond the Verdict adds no entry. */
export function logGame(
  dir: string,
  matchup: string,
  input: { playedAs: string; goals: { goal: string; result: string }[]; plan?: string },
  now = new Date(),
): Result {
  if (!matchup.split("/")[1]?.split("--").includes(input.playedAs)) return { ok: false, reason: `${input.playedAs} is not in this Matchup.` };
  if (input.plan && !has(PLAN_OUTCOMES, input.plan)) return { ok: false, reason: "Unknown plan outcome." };
  const known = readList<GoalRecord>(dir, "goals.yaml");
  if (input.goals.some((g) => !has(known, g.goal) || !has(GOAL_RESULTS, g.result))) return { ok: false, reason: "Unknown goal or result." };
  if (!input.plan && !input.goals.length) return { ok: true };
  const game: GameRecord = {
    id: randomUUID(),
    matchup,
    playedAs: input.playedAs,
    patch: currentPatch(dir),
    date: date(now),
    ...(input.goals.length && { goals: input.goals as GameRecord["goals"] }),
    ...(input.plan && { plan: input.plan as PlanOutcome }),
  };
  writeList(dir, "games.yaml", [...readList<GameRecord>(dir, "games.yaml"), game]);
  return { ok: true };
}

export function deleteGame(dir: string, id: string): Result {
  const games = readList<GameRecord>(dir, "games.yaml");
  if (!has(games, id)) return { ok: false, reason: "That game is no longer in the log." };
  writeList(dir, "games.yaml", games.filter((g) => g.id !== id));
  return { ok: true };
}

export function askQuestion(dir: string, matchup: string, text: string, section?: string, now = new Date()): Result {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, reason: "A question can't be empty." };
  if (section && !has(sectionsFor(matchup.split("/")[0] as Lane), section)) return { ok: false, reason: `Unknown Section: ${section}.` };
  const question: QuestionRecord = { id: randomUUID(), matchup, ...(section && { section }), text: trimmed, askedAt: date(now) };
  writeList(dir, "questions.yaml", [...readList<QuestionRecord>(dir, "questions.yaml"), question]);
  return { ok: true };
}

export function answerQuestion(dir: string, id: string, answer: string, now = new Date()): Result {
  const trimmed = answer.trim();
  if (!trimmed) return { ok: false, reason: "An answer can't be empty." };
  const questions = readList<QuestionRecord>(dir, "questions.yaml");
  if (!has(questions, id)) return { ok: false, reason: "That question no longer exists." };
  writeList(dir, "questions.yaml", questions.map((q) => (q.id === id ? { ...q, answer: trimmed, answeredAt: date(now) } : q)));
  return { ok: true };
}

export function deleteQuestion(dir: string, id: string): Result {
  const questions = readList<QuestionRecord>(dir, "questions.yaml");
  if (!has(questions, id)) return { ok: false, reason: "That question no longer exists." };
  writeList(dir, "questions.yaml", questions.filter((q) => q.id !== id));
  return { ok: true };
}

/** "What decided it?" on one collected game (D28.12). The collector keeps noted games when it deletes old ones. */
export type GameNoteRecord = { game: string; lane: Lane; matchup: string; date: string; text: string; updatedAt: string };

export const gameNotes = (dir: string) => readList<GameNoteRecord>(dir, "game-notes.yaml");

/** Saves the note of a game; an empty text deletes it. */
export function saveGameNote(dir: string, note: Pick<GameNoteRecord, "game" | "matchup" | "date" | "text">, now = new Date()): Result {
  const lane = note.matchup.split("/")[0] as Lane;
  const others = gameNotes(dir).filter((n) => n.game !== note.game || n.lane !== lane);
  const text = note.text.trim();
  writeList(dir, "game-notes.yaml", text ? [...others, { ...note, lane, text, updatedAt: date(now) }] : others);
  return { ok: true };
}
