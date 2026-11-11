"use server";

import { revalidatePath } from "next/cache";
import { contentDir } from "@/content/config";
import { approveInsight, flagConflict, rejectInsight } from "@/user-data";

export type ReviewState = { notice?: string; refusal?: string };

/**
 * One action for the whole review form (FR-024, FR-025): the pressed button says what to do
 * (`approve:<id>`, `reject:<id>` or `flag` with the two ticked Insights). Refusals come back as
 * plain-language reasons.
 */
export async function reviewAction(_previous: ReviewState, formData: FormData): Promise<ReviewState> {
  const [intent, id] = String(formData.get("intent") ?? "").split(/:(.*)/s);
  const dir = contentDir();
  let result: ReturnType<typeof approveInsight>;
  let notice: string;

  if (intent === "approve") [result, notice] = [approveInsight(dir, id), "Approved."];
  else if (intent === "reject") [result, notice] = [rejectInsight(dir, id), "Rejected and deleted from its file."];
  else {
    const picked = formData.getAll("pick").map(String);
    if (picked.length !== 2) return { refusal: `Tick exactly two Insights to flag a Conflict (${picked.length} ticked).` };
    [result, notice] = [flagConflict(dir, picked[0], picked[1]), "Flagged as a Conflict; they now show side by side."];
  }

  revalidatePath("/", "layout");
  return result.ok ? { notice } : { refusal: result.reason };
}
