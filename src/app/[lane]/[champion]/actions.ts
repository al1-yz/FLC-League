"use server";

import { revalidatePath } from "next/cache";
import { contentDir } from "@/content/config";
import { recordMastery } from "@/user-data";

/** Records today's mastery of a Focus Champion (D22.10). */
export async function recordMasteryAction(formData: FormData) {
  recordMastery(contentDir(), String(formData.get("champion")), Number(formData.get("level")));
  revalidatePath("/", "layout");
}
