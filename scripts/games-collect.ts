/**
 * Collects ranked games from the Riot API into <content>/games/games.db (feature 002, ADR 0005).
 * Run with: npm run games:collect            one hour, all servers
 *           npm run games:collect -- --minutes 480
 * Ctrl+C stops it; everything collected so far is kept. It never prints the key or a player's name.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "yaml";
import { collectRanked, type RunSummary } from "../src/collector/collect.ts";
import { KeyRefused, riotSource } from "../src/collector/riot.ts";
import { SERVERS, type FocusChampions } from "../src/games/rules.ts";
import { openStore } from "../src/games/store.ts";
import { readList } from "../src/user-data/files.ts";

const REPLACE_KEY = "Copy your personal key from https://developer.riotgames.com into .env.local as RIOT_API_KEY.";

async function main() {
  const { values } = parseArgs({ options: { minutes: { type: "string", default: "60" } } });
  const minutes = Number(values.minutes);
  if (!(minutes > 0)) throw new Error("--minutes must be a number above 0.");
  const contentDir = process.env.LOLMECHS_CONTENT_DIR;
  if (!contentDir) throw new Error("Set LOLMECHS_CONTENT_DIR in .env.local.");
  const key = process.env.RIOT_API_KEY;
  if (!key) throw new Error(`There is no Riot key. ${REPLACE_KEY}`);

  const catalogPath = join(contentDir, "catalog", "catalog.json");
  if (!existsSync(catalogPath)) throw new Error("There is no Catalog yet. Run npm run catalog:refresh first.");
  const { currentPatch } = JSON.parse(readFileSync(catalogPath, "utf8")) as { currentPatch: string };
  const focus = parse(readFileSync(join(contentDir, "config", "focus-champions.yaml"), "utf8")) as FocusChampions;

  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), minutes * 60_000);
  process.once("SIGINT", () => {
    console.log("\nStopping. Everything collected so far is kept.");
    stop.abort();
  });

  const startedAt = new Date();
  let latest: RunSummary | undefined;
  const report = setInterval(() => {
    if (latest) console.log(`  ${Math.round((Date.now() - startedAt.getTime()) / 60_000)} min: ${line(latest)}`);
  }, 60_000);
  const store = openStore(contentDir);
  console.log(`Collecting for ${minutes} min from ${SERVERS.map((s) => s.name).join(", ")}. Ctrl+C stops it.`);
  try {
    const summary = await collectRanked({
      source: riotSource(key, stop.signal),
      store,
      focus,
      servers: SERVERS.map((s) => s.id),
      currentPatch,
      noted: readList(contentDir, "game-notes.yaml"),
      onProgress: (s) => (latest = s),
    });
    store.saveRun(startedAt, new Date(), summary);
    console.log(`\nDone: ${line(summary)}`);
    for (const [champion, games] of Object.entries(summary.kept).sort((a, b) => b[1] - a[1])) console.log(`  ${champion}: ${games}`);
    if (summary.deleted) console.log(`${summary.deleted} games from old Patches were deleted.`);
    for (const problem of summary.problems) console.log(`Problem: ${problem}`);
  } finally {
    clearTimeout(timer);
    clearInterval(report);
    store.close();
  }
}

const line = (s: RunSummary) => `${s.read} games read, ${s.lanes} lanes kept, ${s.stomps} stomps, ${s.challenger} Challenger`;

main().catch((error: unknown) => {
  console.error(error instanceof KeyRefused ? `Riot refused the key. ${REPLACE_KEY}` : (error as Error).message);
  process.exitCode = 1;
});
