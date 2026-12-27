/**
 * Collects ranked games from the Riot API and pro games from Leaguepedia into <content>/games/games.db (feature 002, ADR 0005).
 * Run with: npm run games:collect            one hour, all servers
 *           npm run games:collect -- --minutes 480
 *           npm run games:collect -- --only pro     (or: ranked)
 * Ctrl+C stops it; everything collected so far is kept. It never prints the key or a player's name.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "yaml";
import { collectRanked, type RunSummary } from "../src/collector/collect.ts";
import { collectOwn, findOwn, type OwnSummary } from "../src/collector/collect-own.ts";
import { collectPro, type ProSummary } from "../src/collector/collect-pro.ts";
import { leaguepediaSource } from "../src/collector/leaguepedia.ts";
import { KeyRefused, riotSource } from "../src/collector/riot.ts";
import { referencePlayersFile } from "../src/content/schemas.ts";
import type { Lane } from "../src/content/domain.ts";
import { SERVERS, type FocusChampions } from "../src/games/rules.ts";
import { openStore } from "../src/games/store.ts";
import { readList } from "../src/user-data/files.ts";

const REPLACE_KEY = "Copy your personal key from https://developer.riotgames.com into .env.local as RIOT_API_KEY.";

/** Each one is a large download, so a run reads a share of them; reference players come first. */
const PRO_DETAILS_PER_RUN = 400;
/** The user's own games share Brazil's limits with the ranked games, so older ones wait for the next run. */
const OWN_GAMES_PER_RUN = 200;

async function main() {
  const { values } = parseArgs({ options: { minutes: { type: "string", default: "60" }, only: { type: "string" } } });
  const minutes = Number(values.minutes);
  if (!(minutes > 0)) throw new Error("--minutes must be a number above 0.");
  if (values.only && values.only !== "pro" && values.only !== "ranked") throw new Error("--only takes pro or ranked.");
  const [ranked, pro] = [values.only !== "pro", values.only !== "ranked"];
  const contentDir = process.env.LOLMECHS_CONTENT_DIR;
  if (!contentDir) throw new Error("Set LOLMECHS_CONTENT_DIR in .env.local.");
  const key = process.env.RIOT_API_KEY;
  if (ranked && !key) throw new Error(`There is no Riot key. ${REPLACE_KEY}`);

  const catalogPath = join(contentDir, "catalog", "catalog.json");
  if (!existsSync(catalogPath)) throw new Error("There is no Catalog yet. Run npm run catalog:refresh first.");
  const { currentPatch, champions } = JSON.parse(readFileSync(catalogPath, "utf8")) as { currentPatch: string; champions: { id: string; name: string }[] };
  const focus = parse(readFileSync(join(contentDir, "config", "focus-champions.yaml"), "utf8")) as FocusChampions;
  const referencesPath = join(contentDir, "config", "reference-players.yaml");
  const references = referencePlayersFile.parse(existsSync(referencesPath) ? parse(readFileSync(referencesPath, "utf8")) : {});

  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), minutes * 60_000);
  process.once("SIGINT", () => {
    console.log("\nStopping. Everything collected so far is kept.");
    stop.abort();
  });

  const startedAt = new Date();
  let latest: RunSummary | undefined;
  let latestPro: ProSummary | undefined;
  const report = setInterval(() => {
    const parts = [latest && line(latest), latestPro && proLine(latestPro)].filter(Boolean);
    if (parts.length) console.log(`  ${Math.round((Date.now() - startedAt.getTime()) / 60_000)} min: ${parts.join(" · ")}`);
  }, 60_000);
  const store = openStore(contentDir);
  console.log(`Collecting for ${minutes} min from ${[...(ranked ? SERVERS.map((s) => s.name) : []), ...(pro ? ["Leaguepedia"] : [])].join(", ")}. Ctrl+C stops it.`);
  try {
    const riot = ranked ? riotSource(key!, stop.signal) : undefined;
    const riotId = process.env.RIOT_ID;
    let ownProblem = riotId ? undefined : "Your own games were not read: there is no RIOT_ID in .env.local.";
    let own: string | undefined;
    if (riot && riotId) {
      own = await findOwn(riot, riotId);
      if (!own) ownProblem = 'Your own games were not read: Riot knows no account with the RIOT_ID in .env.local. It looks like RIOT_ID="Name#TAG".';
    }
    const byName = new Map(champions.map((c) => [c.name.toLowerCase(), c.id]));
    const [summary, proSummary, ownSummary] = await Promise.all([
      riot
        ? collectRanked({
            source: riot,
            own,
            store,
            focus,
            servers: SERVERS.map((s) => s.id),
            currentPatch,
            noted: readList(contentDir, "game-notes.yaml"),
            onProgress: (s) => (latest = s),
          }).catch((error: unknown) => {
            // A refused key ends the whole run at once, pro games included.
            stop.abort();
            throw error;
          })
        : undefined,
      pro
        ? collectPro({
            source: leaguepediaSource((name) => byName.get(name.toLowerCase()), stop.signal),
            store,
            focus,
            references,
            attached: attachedGames(contentDir),
            championName: (id) => champions.find((c) => c.id === id)?.name ?? id,
            maxDetails: PRO_DETAILS_PER_RUN,
            onProgress: (s) => (latestPro = s),
          })
        : undefined,
      riot && own ? collectOwn({ source: riot, store, puuid: own, maxGames: OWN_GAMES_PER_RUN }) : undefined,
    ]);
    store.saveRun(startedAt, new Date(), { lanes: summary?.lanes ?? 0, ...summary, pro: proSummary, own: ownSummary });
    console.log("\nDone.");
    if (summary) {
      console.log(line(summary));
      for (const [champion, games] of Object.entries(summary.kept).sort((a, b) => b[1] - a[1])) console.log(`  ${champion}: ${games}`);
      if (summary.deleted) console.log(`${summary.deleted} games from old Patches were deleted.`);
    }
    if (proSummary) console.log(proLine(proSummary));
    if (ownSummary) console.log(ownLine(ownSummary));
    for (const problem of [...(summary?.problems ?? []), ...(proSummary?.problems ?? []), ...(ownSummary?.problems ?? []), ...(ranked && ownProblem ? [ownProblem] : [])]) console.log(`Problem: ${problem}`);
  } finally {
    clearTimeout(timer);
    clearInterval(report);
    store.close();
  }
}

/** The pro games named in `games` of the General Concept files; the app reports the broken ones. */
function attachedGames(contentDir: string): { game: string; lane: Lane }[] {
  const dir = join(contentDir, "concepts");
  return (existsSync(dir) ? readdirSync(dir) : [])
    .filter((f) => f.endsWith(".yaml"))
    .flatMap((f) => (parse(readFileSync(join(dir, f), "utf8")) as { games?: { game?: unknown; lane?: unknown }[] } | null)?.games ?? [])
    .flatMap((g) => (typeof g?.game === "string" && (g.lane === "mid" || g.lane === "bot") ? [{ game: g.game, lane: g.lane as Lane }] : []));
}

const ownLine = (s: OwnSummary) => `${s.read} of your own games read, ${s.kept} kept (Mid or Bot)`;
const proLine = (s: ProSummary) => `${s.listed} pro games listed, ${s.detailed} new game sheets`;
const line = (s: RunSummary) => `${s.read} games read, ${s.lanes} lanes kept, ${s.stomps} stomps, ${s.challenger} Challenger`;

main().catch((error: unknown) => {
  console.error(error instanceof KeyRefused ? `Riot refused the key. ${REPLACE_KEY}` : (error as Error).message);
  process.exitCode = 1;
});
