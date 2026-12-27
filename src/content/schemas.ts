import { z } from "zod";
import { SECTIONS } from "./domain.ts";

const sectionIds = SECTIONS.map((s) => s.id) as [string, ...string[]];

export const sourceFile = z.object({
  name: z.string(),
  kind: z.enum(["official", "third-party-statistic", "coaching"]),
  medium: z.enum(["video", "article", "podcast", "data", "other"]),
  homeLink: z.url(),
});

export const matchupInsight = z.object({
  id: z.string(),
  section: z.enum(sectionIds),
  about: z.string(),
  claim: z.string(),
  quote: z.string().optional(),
  source: z.string(),
  link: z.url(),
  locator: z.string().optional(),
  patch: z.string(),
  noted: z.string(),
  collectedBy: z.enum(["claude", "user"]),
});

export const matchupFile = z.object({
  lane: z.enum(["mid", "bot"]),
  champions: z.tuple([z.string(), z.string()]),
  insights: z.array(matchupInsight).default([]),
});

export const catalogFile = z.object({
  currentPatch: z.string(),
  dataDragonVersion: z.string().optional(),
  refreshedAt: z.string(),
  champions: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      icon: z.string().optional(),
      splash: z.string().optional(),
      skin: z.string().optional(),
      /** Base cooldowns per rank, in seconds (D26.4). Missing in Catalogs refreshed before 2026-12. */
      spells: z
        .array(z.object({ key: z.enum(["Q", "W", "E", "R"]), name: z.string(), cooldowns: z.array(z.number()), charges: z.number().optional() }))
        .default([]),
    }),
  ),
  items: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
  runes: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
  /** Flash, Teleport and the rest. Missing in Catalogs refreshed before 2026-12-27. */
  summonerSpells: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
});

/** Reference players per Lane, in groups: the next group counts only when nobody above has a game (D28.7). */
export const referencePlayersFile = z.object({
  mid: z.array(z.array(z.string())).default([]),
  bot: z.array(z.array(z.string())).default([]),
});

export const focusChampionsFile = z.object({
  mid: z.array(z.string()).default([]),
  bot: z.array(z.string()).default([]),
});

export const archetypesFile = z.array(z.object({ id: z.string(), name: z.string() }));

export const championFile = z.object({
  primaryArchetype: z.string().optional(),
  secondaryArchetype: z.string().optional(),
  species: z.string().optional(),
  insights: z.array(z.record(z.string(), z.unknown())).default([]),
  conflicts: z.array(z.record(z.string(), z.unknown())).default([]),
});

/** Loose shapes used while validating (D20.1): rules are checked explicitly and reported, not thrown. */
export const looseMatchupFile = z.object({
  lane: z.string(),
  champions: z.tuple([z.string(), z.string()]),
  insights: z.array(z.record(z.string(), z.unknown())).default([]),
  references: z.array(z.record(z.string(), z.unknown())).default([]),
  conflicts: z.array(z.record(z.string(), z.unknown())).default([]),
});

/** An extra credit on an Insight (D24.1); checked with the same Source rules as the first credit. */
export const looseCredit = z.object({ source: z.string(), link: z.string().optional(), locator: z.string().optional() });

/** When to recall, on Recall plan Insights (D22.2): a level, a wave, or both. */
export const recallTag = z
  .object({ level: z.number().int().min(1).max(18).optional(), wave: z.string().optional() })
  .refine((r) => r.level !== undefined || r.wave !== undefined, { message: "a recall tag needs a level or a wave" });

/** The shape of a trade, on Trading patterns Insights (D22.6); the claim says why it works. */
export const patternTag = z.object({ setup: z.string(), trade: z.string(), followUp: z.string() });

export const looseInsight = z.object({
  id: z.string(),
  section: z.string(),
  about: z.string(),
  claim: z.string(),
  quote: z.string().optional(),
  source: z.string(),
  link: z.string().optional(),
  locator: z.string().optional(),
  patch: z.string().optional(),
  noted: z.string(),
  collectedBy: z.enum(["claude", "user"]),
  spike: z.union([z.object({ level: z.number().int().min(1).max(18) }), z.object({ item: z.string() })]).optional(),
  alsoCredited: z.array(looseCredit).optional(),
  recall: recallTag.optional(),
  pattern: patternTag.optional(),
});

export const RANK_FILTERS = ["emerald_plus", "diamond_plus", "master_plus"] as const;

export const thirdPartyReference = z.object({
  id: z.string(),
  source: z.string(),
  link: z.url(),
  forChampion: z.string(),
  rankFilter: z.string(),
  patches: z.union([z.string(), z.object({ from: z.string(), to: z.string() })]),
  games: z.number().int().nonnegative(),
  winRate: z.number().optional(),
  extra: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
  recorded: z.string(),
});

export const conflictEntry = z.object({ id: z.string(), insights: z.tuple([z.string(), z.string()]) });

export const looseArchetypeMatchupFile = z.object({
  lane: z.string(),
  archetypes: z.tuple([z.string(), z.string()]),
  insights: z.array(z.record(z.string(), z.unknown())).default([]),
});

export const conceptFile = z.object({
  name: z.string(),
  summary: z.string().optional(),
  insights: z.array(z.record(z.string(), z.unknown())).default([]),
  conflicts: z.array(z.record(z.string(), z.unknown())).default([]),
  article: z.array(z.record(z.string(), z.unknown())).default([]),
  terms: z.array(z.record(z.string(), z.unknown())).default([]),
  games: z.array(z.record(z.string(), z.unknown())).default([]),
});

/** A pro game that shows a General Concept (D28.8). `as` is the champion to look at. */
export const attachedGame = z.object({
  game: z.string().min(1),
  lane: z.enum(["mid", "bot"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().min(1),
  as: z.string().optional(),
  source: z.string(),
  link: z.string().optional(),
  locator: z.string().optional(),
  note: z.string().optional(),
});

/** One part of a General Concept article (D25.1): an optional heading and our own text, paragraphs split by a blank line. */
export const articlePart = z.object({ heading: z.string().optional(), text: z.string().min(1) });

/** A named strategy (D25.2): signed inline wherever the article writes [[id]]. */
export const looseTerm = z.object({
  id: z.string(),
  name: z.string().min(1),
  source: z.string(),
  link: z.string().optional(),
  locator: z.string().optional(),
  alsoCredited: z.array(looseCredit).optional(),
});

/** Section id → General Concept ids (FR-019). */
export const sectionConceptsFile = z.record(z.string(), z.array(z.string()));
