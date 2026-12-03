import { randomUUID } from "node:crypto";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isMap, isScalar, isSeq, parseDocument } from "yaml";
import { loadKnowledgeBase } from "../content/load";
import { readList, writeList } from "./files";
import type { Result } from "./index";

type ConflictRecord = { id: string; insights: [string, string] };

const GONE = "That Insight no longer exists.";

/** Approves an Unreviewed Insight: the approval lives in the user's own data, never in the collected file (I13). */
export function approveInsight(dir: string, insightId: string): Result {
  const found = loadKnowledgeBase(dir).kb.locate(insightId);
  if (!found) return { ok: false, reason: GONE };
  if (!found.unreviewed) return { ok: false, reason: "That Insight is already reviewed." };
  writeList(dir, "review.yaml", [...readList<string>(dir, "review.yaml"), insightId]);
  return { ok: true };
}

/**
 * Rejects an Unreviewed Insight: deletes that single entry from its collected file, along with any
 * Conflict containing it. The rest of the file (other entries, comments, layout) is preserved
 * (FR-024, FR-026b). This is the app's only write outside `me/`.
 */
export function rejectInsight(dir: string, insightId: string): Result {
  const found = loadKnowledgeBase(dir).kb.locate(insightId);
  if (!found) return { ok: false, reason: GONE };
  if (!found.unreviewed) return { ok: false, reason: "Only Unreviewed Insights can be rejected." };

  const path = join(dir, found.file);
  const text = readFileSync(path, "utf8");
  const pruned = cutEntries(text, insightId);
  if (pruned === undefined) return { ok: false, reason: `Couldn't remove that Insight from ${found.file} safely; delete it by hand.` };
  writeFileSync(`${path}.tmp`, pruned);
  renameSync(`${path}.tmp`, path);

  const flagged = readList<ConflictRecord>(dir, "conflicts.yaml");
  if (flagged.some((c) => c.insights.includes(insightId)))
    writeList(dir, "conflicts.yaml", flagged.filter((c) => !c.insights.includes(insightId)));
  return { ok: true };
}

/**
 * Returns the file text without the Insight's entry and the Conflicts naming it. The lines are cut
 * out of the original text (the parsed document only says where they are), so every other byte
 * stays as written. Returns undefined when the layout is one it can't cut cleanly.
 */
function cutEntries(text: string, insightId: string): string | undefined {
  const doc = parseDocument(text);
  if (doc.errors.length || !isMap(doc.contents)) return undefined;
  const lineStart = (offset: number) => text.lastIndexOf("\n", offset - 1) + 1;
  const lineEnd = (offset: number) => {
    if (text[offset - 1] === "\n") return offset;
    const next = text.indexOf("\n", offset);
    return next === -1 ? text.length : next + 1;
  };
  const edits: { from: number; to: number; insert?: string }[] = [];

  const prune = (key: string, doomed: (item: unknown) => boolean): boolean => {
    const pair = doc.contents && isMap(doc.contents) ? doc.contents.items.find((p) => isScalar(p.key) && p.key.value === key) : undefined;
    if (!pair || !isSeq(pair.value) || !isScalar(pair.key) || !pair.key.range) return true;
    const items = pair.value.items.filter(doomed);
    for (const item of items) {
      const range = (item as { range?: [number, number, number] | null }).range;
      // Only block-style entries ("  - …" on their own lines) can be cut by line.
      if (!range || !/^\s*-\s+$/.test(text.slice(lineStart(range[0]), range[0]))) return false;
      edits.push({ from: lineStart(range[0]), to: lineEnd(range[1]) });
    }
    if (items.length && items.length === pair.value.items.length) {
      const keyEnd = text.indexOf(":", pair.key.range[1]) + 1;
      // An emptied list: keep `insights: []`, drop an emptied `conflicts:` key entirely.
      if (key === "insights") edits.push({ from: keyEnd, to: keyEnd, insert: " []" });
      else edits.push({ from: lineStart(pair.key.range[0]), to: lineEnd(keyEnd) });
    }
    return true;
  };

  const cuttable =
    prune("insights", (item) => isMap(item) && item.get("id") === insightId) &&
    prune("conflicts", (item) => {
      const ids = isMap(item) ? item.get("insights") : undefined;
      return isSeq(ids) && ids.items.some((id) => isScalar(id) && id.value === insightId);
    });
  if (!cuttable || !edits.length) return undefined;

  const result = edits.sort((a, b) => b.from - a.from).reduce((t, e) => t.slice(0, e.from) + (e.insert ?? "") + t.slice(e.to), text);
  return parseDocument(result).errors.length ? undefined : result;
}

/**
 * Flags two Insights as a Conflict; refused unless they share a subject (a Matchup and its Section,
 * a General Concept or a champion) (FR-025, I17, D24.3).
 */
export function flagConflict(dir: string, x: string, y: string): Result {
  if (x === y) return { ok: false, reason: "A Conflict needs two different Insights." };
  const { kb } = loadKnowledgeBase(dir);
  const [a, b] = [kb.locate(x), kb.locate(y)];
  if (!a || !b) return { ok: false, reason: GONE };
  if (a.subject.kind === "archetype-matchup" || a.subject.kind !== b.subject.kind || a.subject.key !== b.subject.key)
    return {
      ok: false,
      reason: `A Conflict links two Insights of the same Matchup, General Concept or champion, and these are about ${a.subject.label} and ${b.subject.label}.`,
    };
  if (a.section && b.section && a.section.id !== b.section.id)
    return {
      ok: false,
      reason: `A Conflict links two Insights of the same Section, and these are in ${a.section.title} and ${b.section.title}.`,
    };
  if (a.conflictsWith.includes(y)) return { ok: false, reason: "Those two Insights are already flagged as a Conflict." };
  writeList(dir, "conflicts.yaml", [...readList<ConflictRecord>(dir, "conflicts.yaml"), { id: randomUUID(), insights: [x, y] }]);
  return { ok: true };
}
