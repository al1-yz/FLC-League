/**
 * Strict shapes of every file a writer (Claude or the user) puts in the Content Repository.
 * They are the source of the generated JSON Schema (`npm run schema:generate`) and describe what
 * the loader accepts. Cross-file rules (a Source exists, ids are unique, a champion is in the
 * Catalog…) can't be expressed here; they are listed in docs/content-format.md.
 *
 * Kept free of other project imports besides `./domain.ts`, so Node can run it directly.
 */
import { z } from "zod";
import { SECTIONS } from "./domain.ts";

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/).describe("Lowercase letters, digits and dashes. Insight ids are unique across the whole repository.");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("ISO date, e.g. 2026-11-09.");
const patch = z.string().regex(/^\d+\.\d+$/).describe('Game Patch, quoted so YAML keeps it a string, e.g. "16.22".');
const lane = z.enum(["mid", "bot"]);
const collectedBy = z.enum(["claude", "user"]).describe("Who wrote this entry (claude or user). Informational only.");

/** A Source credited after the first one (D24.1): same rules as source/link/locator. */
const credit = z.strictObject({
  source: id.describe("File name (without .yaml) of a Source under sources/."),
  link: z.url().describe("Where this Source makes the point."),
  locator: z.string().optional().describe("Timestamp. Required when this Source's medium is video."),
});

const insightCommon = {
  id,
  claim: z.string().min(1).describe("The Insight, paraphrased in your own words. Never a transcript."),
  quote: z.string().max(200).optional().describe("Optional verbatim quote: one sentence, at most 200 characters."),
  source: id.describe("File name (without .yaml) of a Source under sources/."),
  link: z.url().describe("Where the claim can be checked."),
  locator: z.string().optional().describe('Timestamp such as "07:42". Required when the Source medium is video.'),
  alsoCredited: z
    .array(credit)
    .optional()
    .describe("Other Sources that make the same point (D24.2). The first Source stays in source/link/locator."),
  noted: date.describe("The day the Insight was collected."),
  collectedBy,
};

const optionalPatch = patch.optional().describe('Optional game Patch, e.g. "16.22" (D23.6). Without one the Insight is never marked outdated.');

export const matchupInsight = z.strictObject({
  ...insightCommon,
  section: z.enum(SECTIONS.map((s) => s.id) as [string, ...string[]]).describe("Matchup Section. support-influence exists only in bot."),
  about: z.string().describe('One of the two champion ids of this Matchup, or "both".'),
  spike: z
    .union([z.strictObject({ level: z.number().int().min(1).max(18) }), z.strictObject({ item: z.string().describe("Item id from the Catalog.") })])
    .optional()
    .describe("Only in the power-spikes Section: the level or item of the spike."),
  recall: z
    .strictObject({ level: z.number().int().min(1).max(18).optional(), wave: z.string().optional().describe('Short text, e.g. "after crashing wave 3".') })
    .optional()
    .describe("Only in the recall-plan Section: when to recall. Give a level, a wave, or both."),
  pattern: z
    .strictObject({ setup: z.string(), trade: z.string(), followUp: z.string() })
    .optional()
    .describe("Only in the trading-patterns Section: the three steps of the trade; the claim says why it works."),
  patch: optionalPatch,
});

export const championInsight = z.strictObject({ ...insightCommon, patch: optionalPatch });

/** General Concepts are patch-independent: no patch field at all. */
export const conceptInsight = z.strictObject(insightCommon);

export const reference = z.strictObject({
  id,
  source: id.describe("A Source of kind third-party-statistic."),
  link: z.url(),
  forChampion: z.string().describe("The champion the figures are for: one of the two champion ids of this Matchup."),
  rankFilter: z.enum(["emerald_plus", "diamond_plus", "master_plus"]).describe("Statistics below Emerald are rejected."),
  patches: z.union([patch, z.strictObject({ from: patch, to: patch })]).describe("One Patch, or a range."),
  games: z.number().int().nonnegative().describe("Sample size. Below 100 the app shows insufficient data instead of the figures."),
  winRate: z.number().min(0).max(100).optional().describe("Percent, e.g. 50.8."),
  extra: z.record(z.string(), z.union([z.string(), z.number()])).optional().describe("Other figures from the same page, label to value."),
  recorded: date.describe("The day the figures were read from the site."),
});

export const conflict = z.strictObject({
  id,
  insights: z.tuple([id, id]).describe("Two different Insight ids of this file. In a Matchup, both must be in the same Section."),
});

export const files = {
  matchup: z
    .strictObject({
      lane,
      champions: z.tuple([z.string(), z.string()]).describe("The two champion ids, alphabetical, matching the file name <a>--<b>.yaml."),
      insights: z.array(matchupInsight).default([]),
      references: z.array(reference).default([]),
      conflicts: z.array(conflict).default([]),
    })
    .describe("matchups/<lane>/<a>--<b>.yaml"),
  champion: z
    .strictObject({
      primaryArchetype: id.optional().describe("An Archetype id from config/archetypes.yaml."),
      secondaryArchetype: id.optional().describe("Must differ from the primary."),
      species: z.string().optional().describe("Lore species, from a Source."),
      insights: z.array(championInsight).default([]),
      conflicts: z.array(conflict).default([]),
    })
    .describe("champions/<championId>.yaml"),
  concept: z
    .strictObject({
      name: z.string(),
      summary: z.string().optional(),
      insights: z.array(conceptInsight).default([]),
      conflicts: z.array(conflict).default([]),
      article: z
        .array(
          z.strictObject({
            heading: z.string().optional(),
            text: z
              .string()
              .min(1)
              .describe("Our own text, paragraphs split by a blank line. **bold** is allowed; [[term-id]] names a term of this file and shows its credit."),
          }),
        )
        .default([])
        .describe("The concept written as one text in our words (D25.1). Every Source of the Insights and terms is listed under References."),
      terms: z
        .array(
          z.strictObject({
            id,
            name: z.string().min(1).describe('The strategy name as its Source coined it, e.g. "7-minute recall".'),
            source: id.describe("The Source that names it."),
            link: z.url(),
            locator: z.string().optional().describe("Timestamp. Required when the Source's medium is video."),
            alsoCredited: z.array(credit).optional(),
          }),
        )
        .default([])
        .describe("Named strategies (D25.2): the only places the article signs a Source inline."),
      games: z
        .array(
          z.strictObject({
            game: z.string().min(1).describe("Riot's id of the game (LOLTMNT02_488293) or, when it has none, Leaguepedia's GameId."),
            lane,
            date: z.string().describe("Day it was played, YYYY-MM-DD, 2023 or later."),
            title: z.string().min(1).describe('Who played what and where, e.g. "Chovy (Azir) vs Faker (Taliyah), LCK 2024 Spring final".'),
            as: id.optional().describe("The champion to look at."),
            source: id,
            link: z.url(),
            locator: z.string().optional().describe("Timestamp. Required when the Source's medium is video."),
            note: z.string().min(1).describe("What to look at, in our own words."),
          }),
        )
        .default([])
        .describe("Pro games that show the concept (D28.8)."),
    })
    .describe("concepts/<conceptId>.yaml"),
  "archetype-matchup": z
    .strictObject({
      lane,
      archetypes: z.tuple([id, id]).describe("Two different Archetype ids, alphabetical, matching the file name."),
      insights: z.array(championInsight).default([]),
    })
    .describe("archetype-matchups/<lane>/<archA>--<archB>.yaml"),
  source: z
    .strictObject({
      name: z.string(),
      kind: z.enum(["official", "third-party-statistic", "coaching"]),
      medium: z.enum(["video", "article", "podcast", "data", "other"]),
      homeLink: z.url(),
    })
    .describe("sources/<sourceId>.yaml"),
  "focus-champions": z.strictObject({ mid: z.array(z.string()).default([]), bot: z.array(z.string()).default([]) }).describe("config/focus-champions.yaml"),
  "reference-players": z
    .strictObject({ mid: z.array(z.array(z.string())).default([]), bot: z.array(z.array(z.string())).default([]) })
    .describe("config/reference-players.yaml: groups of Leaguepedia player names; a later group counts only when nobody above has a game."),
  archetypes: z.array(z.strictObject({ id, name: z.string() })).describe("config/archetypes.yaml"),
  skins: z.record(z.string(), z.string()).describe("config/skins.yaml: champion id to exact Data Dragon skin name."),
  "section-concepts": z
    .record(z.string(), z.array(id))
    .describe("config/section-concepts.yaml: Matchup Section id to the General Concept ids it applies."),
} as const;

/** Which authoring shape a repository path must follow; undefined for files the app writes itself. */
export function shapeFor(path: string): keyof typeof files | undefined {
  const p = path.replaceAll("\\", "/");
  if (p.startsWith("archetype-matchups/")) return "archetype-matchup";
  if (p.startsWith("matchups/")) return "matchup";
  if (p.startsWith("champions/")) return "champion";
  if (p.startsWith("concepts/")) return "concept";
  if (p.startsWith("sources/")) return "source";
  const config = /^config\/(focus-champions|reference-players|archetypes|skins|section-concepts)\.yaml$/.exec(p);
  return config ? (config[1] as keyof typeof files) : undefined;
}

export function jsonSchemas(): Record<string, unknown> {
  return Object.fromEntries(Object.entries(files).map(([name, shape]) => [name, z.toJSONSchema(shape, { io: "input" })]));
}
