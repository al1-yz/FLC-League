import { readFileSync } from "node:fs";
import { join } from "node:path";

export type Result = { ok: true } | { ok: false; reason: string };

export const date = (now: Date) => now.toISOString().slice(0, 10);
export const currentPatch = (dir: string): string =>
  (JSON.parse(readFileSync(join(dir, "catalog", "catalog.json"), "utf8")) as { currentPatch: string }).currentPatch;
