/**
 * Refreshes the Catalog from Riot's Data Dragon into the Content Repository (FR-001).
 * The only code in LoLMechs that uses the network. Run with: npm run catalog:refresh
 *
 * Writes <content>/catalog/catalog.json (with every champion's base ability cooldowns per rank,
 * D26.4), icons/<id>.png for every champion, and splash/<id>.jpg for each Focus Champion and every
 * champion in a Matchup file, using the skin named in config/skins.yaml (default skin otherwise).
 *
 * Data Dragon's splash art is at most 1215x717. For a sharper background, put a high-resolution copy
 * of the same art in <content>/splash-hd/<id>.jpg (or .png, .webp); it is resized to at most
 * 3840 px wide and used instead. See docs/content-format.md.
 */
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import sharp from "sharp";

/** Backgrounds never need more than 4K; larger originals are scaled down to keep pages fast. */
const HD_WIDTH = 3840;

const DATA_DRAGON = "https://ddragon.leagueoflegends.com";

type DDChampion = { id: string; name: string; image: { full: string } };
type DDSkin = { num: number; name: string };
type DDSpell = { name: string; cooldown: number[]; maxammo?: string };
type DDRuneTree = { id: number; name: string; slots: { runes: { id: number; name: string }[] }[] };

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return (await response.json()) as T;
}

async function download(url: string, path: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  await writeFile(path, Buffer.from(await response.arrayBuffer()));
}

async function readYaml<T>(path: string, fallback: T): Promise<T> {
  return existsSync(path) ? ((parse(await readFile(path, "utf8")) as T) ?? fallback) : fallback;
}

/** Runs tasks with a small concurrency limit, to stay polite to the CDN. */
async function inBatches<T>(items: T[], size: number, task: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(task));
}

async function main() {
  const contentDir = process.env.LOLMECHS_CONTENT_DIR || process.argv[2];
  if (!contentDir) throw new Error("Set LOLMECHS_CONTENT_DIR (or pass the content directory as an argument).");

  const catalogDir = join(contentDir, "catalog");
  await mkdir(join(catalogDir, "icons"), { recursive: true });
  await mkdir(join(catalogDir, "splash"), { recursive: true });

  const [version] = await getJson<string[]>(`${DATA_DRAGON}/api/versions.json`);
  const patch = version.split(".").slice(0, 2).join(".");
  const cdn = `${DATA_DRAGON}/cdn/${version}`;

  const champions = Object.values(
    (await getJson<{ data: Record<string, DDChampion> }>(`${cdn}/data/en_US/champion.json`)).data,
  );
  // One file with every champion's abilities, instead of one request per champion.
  const abilities = (await getJson<{ data: Record<string, { spells: DDSpell[] }> }>(`${cdn}/data/en_US/championFull.json`)).data;
  const spellsOf = (id: string) =>
    abilities[id].spells.slice(0, 4).map((spell, i) => {
      // All zeros means Data Dragon has no value: a passive, or a gap in its data (e.g. Veigar W).
      const cooldowns = spell.cooldown.some((seconds) => seconds > 0) ? spell.cooldown : [];
      // For abilities with charges the value is the delay between casts, not the recharge time, which
      // Data Dragon lacks. It also claims charges for some normal abilities (LeBlanc R), hence the limit.
      const charges = Number(spell.maxammo);
      return { key: "QWER"[i], name: spell.name, cooldowns, ...(charges > 1 && Math.max(...cooldowns, 0) <= 5 && { charges }) };
    });
  const items = (await getJson<{ data: Record<string, { name: string }> }>(`${cdn}/data/en_US/item.json`)).data;
  const summonerSpells = (await getJson<{ data: Record<string, { key: string; name: string }> }>(`${cdn}/data/en_US/summoner.json`)).data;
  const runeTrees = await getJson<DDRuneTree[]>(`${cdn}/data/en_US/runesReforged.json`);

  const focus = await readYaml<Record<string, string[]>>(join(contentDir, "config", "focus-champions.yaml"), {});
  const focusIds = new Set(Object.values(focus).flat());
  // Opponents get splash art too, for the Matchup page background.
  for (const lane of ["mid", "bot"]) {
    const dir = join(contentDir, "matchups", lane);
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".yaml"))) for (const id of file.slice(0, -5).split("--")) focusIds.add(id);
  }
  const wantedSkins = await readYaml<Record<string, string>>(join(contentDir, "config", "skins.yaml"), {});

  await inBatches(champions, 8, (c) =>
    download(`${cdn}/img/champion/${c.image.full}`, join(catalogDir, "icons", `${c.id.toLowerCase()}.png`)),
  );

  const splashes = new Map<string, string>();
  const hdSizes = new Map<string, string>();
  for (const c of champions.filter((c) => focusIds.has(c.id.toLowerCase()))) {
    const id = c.id.toLowerCase();
    const detail = await getJson<{ data: Record<string, { skins: DDSkin[] }> }>(
      `${cdn}/data/en_US/champion/${c.id}.json`,
    );
    const skins = detail.data[c.id].skins;
    const wanted = wantedSkins[id];
    let skin = skins.find((s) => s.name.toLowerCase() === wanted?.toLowerCase());
    if (wanted && !skin) {
      console.warn(`  ! Skin "${wanted}" not found for ${c.name}. Available: ${skins.map((s) => s.name).join(", ")}`);
    }
    skin ??= skins[0];
    const target = join(catalogDir, "splash", `${id}.jpg`);
    const hd = ["jpg", "jpeg", "png", "webp"].map((ext) => join(contentDir, "splash-hd", `${id}.${ext}`)).find((p) => existsSync(p));
    if (hd) {
      const { width, height } = await sharp(hd).metadata();
      await sharp(hd).resize({ width: HD_WIDTH, withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toFile(target);
      hdSizes.set(id, `${Math.min(width ?? 0, HD_WIDTH)}px wide, from ${width}x${height} in splash-hd/`);
    } else {
      await download(`${DATA_DRAGON}/cdn/img/champion/splash/${c.id}_${skin.num}.jpg`, target);
    }
    splashes.set(id, skin.name === "default" ? c.name : skin.name);
  }

  const catalog = {
    currentPatch: patch,
    dataDragonVersion: version,
    refreshedAt: new Date().toISOString().slice(0, 10),
    champions: champions
      .map((c) => {
        const id = c.id.toLowerCase();
        return {
          id,
          name: c.name,
          icon: `icons/${id}.png`,
          spells: spellsOf(c.id),
          ...(splashes.has(id) && { splash: `splash/${id}.jpg`, skin: splashes.get(id) }),
        };
      })
      .sort((a, b) => a.id.localeCompare(b.id)),
    items: Object.entries(items).map(([id, item]) => ({ id, name: item.name })),
    summonerSpells: Object.values(summonerSpells).map((s) => ({ id: s.key, name: s.name })),
    runes: runeTrees.flatMap((tree) => [
      { id: String(tree.id), name: tree.name },
      ...tree.slots.flatMap((slot) => slot.runes.map((r) => ({ id: String(r.id), name: r.name }))),
    ]),
  };
  await writeFile(join(catalogDir, "catalog.json"), `${JSON.stringify(catalog, null, 2)}\n`);

  console.log(`Catalog updated to ${patch} (Data Dragon ${version}): ${champions.length} champions, ${splashes.size} splash arts.`);
  for (const [id, skin] of splashes) console.log(`  ${id}: ${skin} (${hdSizes.get(id) ?? "Data Dragon, 1215px wide"})`);
}

main().catch((error) => {
  console.error(`Catalog refresh failed: ${error.message}`);
  process.exit(1);
});
