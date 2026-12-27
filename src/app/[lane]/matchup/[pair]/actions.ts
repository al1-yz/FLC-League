"use server";

import { revalidatePath } from "next/cache";
import { contentDir } from "@/content/config";
import { answerQuestion, askQuestion, deleteGame, deleteMeNote, deleteQuestion, logGame, recordVerdict, saveGameNote, saveMeNote, type Confidence } from "@/user-data";

/** Server actions for the user's own data on a Matchup or General Concept (FR-022, FR-023). Live reload refreshes other tabs. */
/** "After the game" (D27.1): updates the Verdict, and logs the game when its goals or plan were answered. */
export async function recordGameAction(formData: FormData) {
  const matchup = String(formData.get("matchup"));
  const verdict = recordVerdict(contentDir(), matchup, {
    difficulty: Number(formData.get("difficulty")),
    confidence: String(formData.get("confidence")) as Confidence,
    notes: String(formData.get("notes") ?? ""),
  });
  if (verdict.ok)
    logGame(contentDir(), matchup, {
      playedAs: String(formData.get("playedAs")),
      goals: [...formData.entries()].flatMap(([name, value]) => (name.startsWith("goal:") && value ? [{ goal: name.slice(5), result: String(value) }] : [])),
      plan: String(formData.get("plan") ?? "") || undefined,
    });
  revalidatePath("/", "layout");
}

export async function saveMeNoteAction(formData: FormData) {
  const id = formData.get("id");
  const concept = formData.get("concept");
  saveMeNote(
    contentDir(),
    concept ? { concept: String(concept) } : { matchup: String(formData.get("matchup")), section: String(formData.get("section")) },
    String(formData.get("text") ?? ""),
    id ? String(id) : undefined,
  );
  revalidatePath("/", "layout");
}

export async function deleteMeNoteAction(formData: FormData) {
  deleteMeNote(contentDir(), String(formData.get("id")));
  revalidatePath("/", "layout");
}

export async function deleteGameAction(formData: FormData) {
  deleteGame(contentDir(), String(formData.get("id")));
  revalidatePath("/", "layout");
}

export async function askQuestionAction(formData: FormData) {
  askQuestion(contentDir(), String(formData.get("matchup")), String(formData.get("text") ?? ""), String(formData.get("section") ?? "") || undefined);
  revalidatePath("/", "layout");
}

export async function answerQuestionAction(formData: FormData) {
  answerQuestion(contentDir(), String(formData.get("id")), String(formData.get("answer") ?? ""));
  revalidatePath("/", "layout");
}

export async function deleteQuestionAction(formData: FormData) {
  deleteQuestion(contentDir(), String(formData.get("id")));
  revalidatePath("/", "layout");
}

/** "What decided it?" on a collected game (D28.12); an empty text deletes the note. */
export async function saveGameNoteAction(formData: FormData) {
  const read = (name: string) => String(formData.get(name) ?? "");
  saveGameNote(contentDir(), { game: read("game"), matchup: read("matchup"), date: read("date"), text: read("text") });
  revalidatePath("/", "layout");
}
