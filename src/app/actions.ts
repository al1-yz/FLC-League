"use server";

import { revalidatePath } from "next/cache";
import { contentDir } from "@/content/config";
import { masterGoal, setGoal } from "@/user-data";

/** Practice goals, edited on the home page (D27.4). */
export async function setGoalAction(formData: FormData) {
  setGoal(contentDir(), {
    phase: String(formData.get("phase")),
    text: String(formData.get("text") ?? ""),
    concept: String(formData.get("concept") ?? "") || undefined,
  });
  revalidatePath("/", "layout");
}

export async function masterGoalAction(formData: FormData) {
  masterGoal(contentDir(), String(formData.get("id")));
  revalidatePath("/", "layout");
}
