import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import { parse } from "yaml";
import type { z } from "zod";
import { readList } from "../user-data/files";
import type { MasteryRecord, MeNoteRecord, VerdictRecord } from "../user-data";
import {
  GOAL_RESULTS,
  PHASES,
  PLAN_OUTCOMES,
  type GameRecord,
  type GoalRecord,
  type Phase,
  type QuestionRecord,
} from "../user-data/practice";
import { SECTION_GROUPS, SECTIONS, sectionsFor, type ChampionId, type Lane, type MatchupKey } from "./domain";
import {
  RANK_FILTERS,
  archetypesFile,
  catalogFile,
  championFile,
  articlePart,
  attachedGame,
  conceptFile,
  conflictEntry,
  focusChampionsFile,
  referencePlayersFile,
  looseArchetypeMatchupFile,
  looseInsight,
  looseTerm,
  looseMatchupFile,
  sectionConceptsFile,
  sourceFile,
  thirdPartyReference,
} from "./schemas";

type Insight = z.infer<typeof looseInsight> & { link: string };
type Reference = z.infer<typeof thirdPartyReference>;
type Conflict = z.infer<typeof conflictEntry>;
type Matchup = { lane: Lane; champions: [ChampionId, ChampionId]; insights: Insight[]; references: Reference[]; conflicts: Conflict[] };

/** "you" = about the Focus Champion being viewed, "opponent" = about the other side, "shared" = both. */
export type Side = "you" | "opponent" | "shared";

/** One credited Source of an Insight, with its own link (D24.1). */
export type CreditView = { source: { id: string; name: string }; link: string; locator?: string };

export type InsightView = Omit<Insight, "source" | "alsoCredited"> & {
  source: { id: string; name: string };
  /** Sources credited after the first one; empty for a single-source Insight (D24.1). */
  alsoCredited: CreditView[];
  side: Side;
  /** From a Patch older than the current one (FR-020). Never set without a Patch (D23.6). */
  outdated: boolean;
};

/** What an Insight is about: a Matchup, a champion, an Archetype Matchup or a General Concept. */
export type SubjectRef = { kind: "matchup" | "champion" | "archetype-matchup" | "concept"; key: string; label: string; href: string };

export type MatchupView = {
  key: MatchupKey;
  lane: Lane;
  perspective: ChampionId;
  /** Perspective champion first, Opponent second. */
  champions: [ChampionView, ChampionView];
  /** The other champion, when both are Focus Champions of this Lane (FR-017). */
  switchTo?: ChampionId;
  /** The user's latest Verdict and earlier ones, newest first (FR-022a). */
  verdict?: { latest: Verdict; history: Verdict[] };
  groups: { id: string; title: string; sections: SectionView[] }[];
  /** Hand-recorded Third-party References, each shown on its own and never combined (FR-036, I9). */
  references: ReferenceView[];
  /** Base cooldowns of both champions, perspective first (D27.6); empty until the Catalog has them. */
  cooldowns: [SpellView[], SpellView[]];
  /** The user's logged games on this Matchup, newest first (D27.1). */
  games: GameView[];
  /** The user's questions, open ones oldest first, then answered ones newest first (D27.5). */
  questions: { open: QuestionView[]; answered: QuestionView[] };
};

/** One ability's base cooldown at each rank, in seconds; empty when Riot's data lists none. With `charges`, it is the delay between casts. */
export type SpellView = { key: "Q" | "W" | "E" | "R"; name: string; cooldowns: number[]; charges?: number };
export type GameView = { id: string; date: string; patch: string; playedAs: ChampionView; plan?: string; goals: { phase: string; text: string; result: string }[] };
export type QuestionView = { id: string; text: string; section?: { id: string; title: string }; askedAt: string; answer?: string; answeredAt?: string };

type GoalView = { id: string; text: string; setAt: string; endedAt?: string; mastered: boolean; concept?: { id: string; name: string } };
/** A game phase with the user's current practice goal and earlier ones, newest first (D27.2, D27.4). */
export type GoalPhaseView = { phase: Phase; label: string; current?: GoalView; history: GoalView[] };

export type ReferenceView = {
  id: string;
  source: { id: string; name: string };
  link: string;
  forChampion: ChampionView;
  /** e.g. "Emerald+". */
  rankFilter: string;
  /** "Patch 16.22" or "Patches 16.20–16.22". */
  patches: string;
  games: number;
  recorded: string;
  /** Present only with at least 100 games (I8). */
  figures?: { label: string; value: string }[];
  /** "insufficient data (N games)", in place of the figures (FR-037). */
  insufficient?: string;
};

/** A General Concept Insight: patch-independent, so no Patch and no outdated flag (I2). */
export type ConceptInsightView = Omit<ChampionInsightView, "patch" | "outdated">;

/** A named strategy in a General Concept article, with everyone who names it (D25.2). */
export type TermView = { id: string; name: string; credits: CreditView[] };

/** One entry of a General Concept's References: a Source and every link the concept draws on (D25.1). */
export type ConceptReference = { source: { id: string; name: string }; links: { link: string; locators: string[] }[] };

export type AttachedGame = { game: string; lane: Lane; date: string; title: string; as?: string; source: { id: string; name: string }; link: string; locator?: string; note: string };

export type ConceptView = {
  id: string;
  name: string;
  summary?: string;
  /** The concept in our own words (D25.1); empty until it is written. Paragraphs are split; [[term-id]] markers stay in the text; lines starting with "- " stay on their own line as list items. */
  article: { heading?: string; paragraphs: string[] }[];
  terms: TermView[];
  /** Every Source credited by the concept's Insights and terms, by name. */
  references: ConceptReference[];
  /** Pro games to see it in, newest first (D28.8). */
  games: AttachedGame[];
  /** Newest noted first. */
  insights: ConceptInsightView[];
  meNotes: { id: string; text: string; createdAt: string; updatedAt: string }[];
  /** Pairs of conflicting Insight ids, shown side by side (D24.3). */
  conflicts: [string, string][];
  /** Matchup Sections that apply this concept and have content (FR-033). */
  appliedIn: { matchup: MatchupKey; label: string; section: { id: string; title: string }; href: string }[];
};

export type SectionView = {
  id: string;
  title: string;
  /** Current-Patch Insights first, then older ones (FR-020). */
  insights: InsightView[];
  /** Pairs of conflicting Insight ids, shown side by side (FR-021). */
  conflicts: [string, string][];
  /** Power spikes only: Insights grouped by level, then item, then the rest (FR-016). */
  spikeGroups?: { label: string; insights: InsightView[] }[];
  /** General Concepts this Section applies, from config/section-concepts.yaml (FR-019). */
  concepts: { id: string; name: string }[];
  /** The user's own notes on this Section (FR-023). */
  meNotes: { id: string; text: string; createdAt: string; updatedAt: string }[];
};

/** A Verdict, with the mastery its champion was at on the day it was recorded (D22.10). */
export type Verdict = Omit<VerdictRecord, "matchup"> & { mastery?: number };

/** The user's mastery of a Focus Champion: the latest entry, then earlier ones newest first (D22.10). */
export type MasteryView = { current?: { level: number; date: string }; history: { level: number; date: string }[] };

export type ChampionView = { id: ChampionId; name: string; icon?: string; splash?: string; skin?: string };

export type FocusChampion = { id: ChampionId; name: string; lane: Lane };

export type ChampionProfile = ChampionView & {
  primaryArchetype?: string;
  secondaryArchetype?: string;
  species?: string;
};

/** A champion-level Insight (no Section or side), e.g. a general power curve (FR-032). */
export type ChampionInsightView = Omit<InsightView, "section" | "about" | "side" | "spike" | "recall" | "pattern">;

export type OpponentView = ChampionProfile & {
  insights: ChampionInsightView[];
  /** Pairs of conflicting champion Insight ids, shown side by side (D24.3). */
  conflicts: [string, string][];
  matchups: { key: MatchupKey; lane: Lane; other: ChampionView }[];
};

export type ArchetypeMatchupView = {
  key: string;
  lane: Lane;
  archetypes: { id: string; name: string; champions: ChampionView[] }[];
  insights: ChampionInsightView[];
  /** Existing Matchups between champions of the two Archetypes (by Primary Archetype). */
  matchups: MatchupKey[];
};

export type MatchupSummary = {
  key: MatchupKey;
  lane: Lane;
  opponent: ChampionView;
  opponentArchetype?: string;
  /** Latest Verdict difficulty, if any (FR-029). */
  verdict?: number;
  insights: number;
  /** Template Sections with at least one Insight or Me note, out of all Sections of the Lane. */
  coverage: { covered: number; total: number };
};

export type KnowledgeBase = {
  currentPatch(): string;
  /** Every Catalog champion, for the Matchup search (FR-031). */
  champions(): ChampionView[];
  champion(id: ChampionId): ChampionView;
  profile(id: ChampionId): ChampionProfile;
  matchupsFor(focus: ChampionId, lane: Lane): MatchupSummary[];
  focusChampions(lane: Lane): FocusChampion[];
  /** Groups of reference players, by priority (D28.7). */
  referencePlayers(lane: Lane): string[][];
  /** Names from the Catalog; the id itself when it isn't known. */
  itemName(id: number): string;
  runeName(id: number): string;
  spellName(id: number): string;
  mastery(champion: ChampionId): MasteryView;
  /** The user's practice goals, one entry per phase in order (D26.1). */
  goals(): GoalPhaseView[];
  matchup(key: MatchupKey, perspective: ChampionId): MatchupView;
  opponent(id: ChampionId): OpponentView;
  archetypeMatchup(key: string): ArchetypeMatchupView;
  archetypeMatchups(): { key: string; lane: Lane; names: [string, string]; insights: number }[];
  concepts(): { id: string; name: string; summary?: string; insights: number }[];
  concept(id: string): ConceptView;
};

/** One rejected entry or file: where it is, which load rule it breaks, and why (FR-009). */
export type ValidationIssue = { file: string; entryId?: string; rule: string; message: string };
export type ValidationReport = { issues: ValidationIssue[] };

const QUOTE_LIMIT = 200;
/** Below this many games a statistic is "insufficient data", never a number (I8). */
const MIN_SAMPLE = 100;
const RANK_LABELS = { emerald_plus: "Emerald+", diamond_plus: "Diamond+", master_plus: "Master+" } as const;

function comparePatch(a: string, b: string): number {
  const [a1, a2] = a.split(".").map(Number);
  const [b1, b2] = b.split(".").map(Number);
  return a1 - b1 || a2 - b2;
}
const PATCH_FORMAT = /^\d+\.\d+$/;

/** Newest Patch first; Insights without a Patch come last (D23.6). */
function newestPatchFirst(a: { patch?: string }, b: { patch?: string }): number {
  if (a.patch && b.patch) return comparePatch(b.patch, a.patch);
  return a.patch ? -1 : b.patch ? 1 : 0;
}

function readYaml(path: string): unknown {
  return parse(readFileSync(path, "utf8"));
}

function yamlFiles(dir: string): string[] {
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".yaml")).sort() : [];
}

function sentenceCount(text: string): number {
  return (text.trim().match(/[.!?](\s|$)/g) ?? []).length;
}

export function loadKnowledgeBase(contentDir: string): { kb: KnowledgeBase; report: ValidationReport } {
  const issues: ValidationIssue[] = [];
  const report = (file: string, rule: string, message: string, entryId?: string) =>
    issues.push({ file, rule, message, ...(entryId !== undefined && { entryId }) });

  const catalog = catalogFile.parse(JSON.parse(readFileSync(join(contentDir, "catalog", "catalog.json"), "utf8")));
  const inCatalog = (id: ChampionId) => catalog.champions.some((c) => c.id === id);
  /** Changes whenever the catalog is refreshed, so browsers never keep a replaced image. */
  const version = encodeURIComponent(catalog.dataDragonVersion ?? catalog.currentPatch);
  const champion = (id: ChampionId): ChampionView => {
    const c = catalog.champions.find((c) => c.id === id);
    return {
      id,
      name: c?.name ?? id,
      icon: c?.icon && `/catalog/${c.icon}?v=${version}`,
      splash: c?.splash && `/catalog/${c.splash}?v=${version}-${encodeURIComponent(c.skin ?? "default")}`,
      skin: c?.skin,
    };
  };

  const referencesPath = join(contentDir, "config", "reference-players.yaml");
  const references = referencePlayersFile.safeParse(existsSync(referencesPath) ? (readYaml(referencesPath) ?? {}) : {});
  if (!references.success) report("config/reference-players.yaml", "R-SHAPE", `Not a valid list of reference players: ${references.error.issues[0]?.message}`);
  const focus = focusChampionsFile.parse(readYaml(join(contentDir, "config", "focus-champions.yaml")));

  const archetypesPath = join(contentDir, "config", "archetypes.yaml");
  const archetypes = existsSync(archetypesPath) ? archetypesFile.parse(readYaml(archetypesPath)) : [];
  const archetypeName = (id?: string) => archetypes.find((a) => a.id === id)?.name;

  // Champion profiles (R-ARCH): unknown Archetypes and a secondary equal to the primary are dropped.
  const profiles = new Map<ChampionId, z.infer<typeof championFile>>();
  const championInsights = new Map<ChampionId, Insight[]>();
  for (const file of yamlFiles(join(contentDir, "champions"))) {
    const where = `champions/${file}`;
    const parsed = championFile.safeParse(readYaml(join(contentDir, "champions", file)));
    if (!parsed.success) {
      report(where, "R-SHAPE", `Not a valid champion profile: ${parsed.error.issues[0]?.message}`);
      continue;
    }
    const profile = { ...parsed.data };
    for (const key of ["primaryArchetype", "secondaryArchetype"] as const) {
      if (profile[key] && !archetypeName(profile[key])) {
        report(where, "R-ARCH", `"${profile[key]}" is not in the approved Archetype list.`);
        delete profile[key];
      }
    }
    if (profile.secondaryArchetype && profile.secondaryArchetype === profile.primaryArchetype) {
      report(where, "R-ARCH", "The Secondary Archetype must differ from the Primary Archetype.");
      delete profile.secondaryArchetype;
    }
    profiles.set(basename(file, ".yaml"), profile);
  }

  const sources = new Map<string, { id: string; name: string; medium: string }>();
  for (const file of yamlFiles(join(contentDir, "sources"))) {
    const id = basename(file, ".yaml");
    const parsed = sourceFile.safeParse(readYaml(join(contentDir, "sources", file)));
    if (parsed.success) sources.set(id, { id, name: parsed.data.name, medium: parsed.data.medium });
    else report(`sources/${file}`, "R-SRC", `Not a valid Source: ${parsed.error.issues[0]?.message}`);
  }

  const seenIds = new Set<string>();

  /** Every credit needs a known Source and a link, and video Sources a timestamp (I1, D24.1). */
  const checkCredits = (where: string, entryId: string, credits: { source: string; link?: string; locator?: string }[]) => {
    for (const credit of credits) {
      const source = sources.get(credit.source);
      if (!source) report(where, "R-SRC", `Source "${credit.source}" does not exist.`, entryId);
      else if (!credit.link) report(where, "R-SRC", `Every credit needs a link (missing for "${credit.source}").`, entryId);
      else if (source.medium === "video" && !credit.locator) report(where, "R-SRC", `Video Sources need a timestamp (locator), missing for "${credit.source}".`, entryId);
    }
  };

  /** Checks shared by every external Insight: id, every credit's Source and link, Patch, quote (I1–I3, D24.1). */
  const checkCommon = (where: string, i: Omit<z.infer<typeof looseInsight>, "section" | "about">, patch: "optional" | "forbidden" = "optional") => {
    if (seenIds.has(i.id)) report(where, "R-ID", `Insight id "${i.id}" is already used.`, i.id);
    checkCredits(where, i.id, [i, ...(i.alsoCredited ?? [])]);
    if (patch === "forbidden") {
      if (i.patch) report(where, "R-PATCH", "General Concept Insights are patch-independent and must not carry a Patch.", i.id);
    } else if (i.patch !== undefined && !PATCH_FORMAT.test(String(i.patch))) report(where, "R-PATCH", "A Patch, when given, looks like 16.22.", i.id);
    if (i.quote && (i.quote.length > QUOTE_LIMIT || sentenceCount(i.quote) > 1))
      report(where, "R-QUOTE", `Quotes are limited to one sentence of at most ${QUOTE_LIMIT} characters.`, i.id);
  };

  /** Conflicts written in a General Concept or champion file: two different, valid Insights of that file (D24.3). */
  const fileConflicts = (where: string, rawConflicts: Record<string, unknown>[], list: Insight[]): Conflict[] => {
    const found: Conflict[] = [];
    for (const raw of rawConflicts) {
      const entryId = typeof raw.id === "string" ? raw.id : undefined;
      const shaped = conflictEntry.safeParse(raw);
      if (!shaped.success) {
        report(where, "R-CONFLICT", "A Conflict links exactly two Insight ids.", entryId);
        continue;
      }
      const [x, y] = shaped.data.insights.map((id) => list.find((i) => i.id === id));
      if (!x || !y || x === y) report(where, "R-CONFLICT", "A Conflict must link two different, valid Insights of this file.", shaped.data.id);
      else found.push(shaped.data);
    }
    return found;
  };
  const championConflicts = new Map<ChampionId, Conflict[]>();

  for (const [id, profile] of profiles) {
    const where = `champions/${id}.yaml`;
    const list: Insight[] = [];
    for (const raw of profile.insights) {
      const entryId = typeof raw.id === "string" ? raw.id : undefined;
      const shaped = looseInsight.omit({ section: true, about: true, spike: true, recall: true, pattern: true }).safeParse(raw);
      if (!shaped.success) {
        report(where, "R-SHAPE", `Malformed Insight: ${shaped.error.issues[0]?.path.join(".")} ${shaped.error.issues[0]?.message}`, entryId);
        continue;
      }
      const before = issues.length;
      checkCommon(where, shaped.data);
      if (issues.length > before) continue;
      seenIds.add(shaped.data.id);
      list.push({ ...shaped.data, section: "", about: id } as Insight);
    }
    championInsights.set(id, list);
    championConflicts.set(id, fileConflicts(where, profile.conflicts, list));
  }
  const matchups = new Map<MatchupKey, Matchup>();

  for (const folder of ["mid", "bot"] as const) {
    for (const file of yamlFiles(join(contentDir, "matchups", folder))) {
      const where = `matchups/${folder}/${file}`;
      const parsed = looseMatchupFile.safeParse(readYaml(join(contentDir, "matchups", folder, file)));
      if (!parsed.success) {
        report(where, "R-SHAPE", `Not a valid Matchup file: ${parsed.error.issues[0]?.message}`);
        continue;
      }
      const { lane, champions, insights: rawInsights, references: rawReferences, conflicts: rawConflicts } = parsed.data;

      // File-level rules: a broken file is dropped whole.
      if (lane !== "mid" && lane !== "bot") {
        report(where, "R-LANE", `Lane "${lane}" is not supported; only mid and bot.`);
        continue;
      }
      if (lane !== folder) {
        report(where, "R-LANE", `Lane "${lane}" does not match the folder "${folder}".`);
        continue;
      }
      const [a, b] = champions;
      const sorted = [a, b].sort();
      if (a === b || basename(file, ".yaml") !== `${sorted[0]}--${sorted[1]}`) {
        report(where, "R-PAIR", `A Matchup needs two different champions, in a file named "${sorted[0]}--${sorted[1]}.yaml".`);
        continue;
      }
      const missing = champions.filter((c) => !inCatalog(c));
      if (missing.length) {
        report(where, "R-CHAMP", `Unknown champion(s): ${missing.join(", ")}. Refresh the Catalog or fix the id.`);
        continue;
      }
      if (!champions.some((c) => focus[lane].includes(c))) {
        report(where, "R-FOCUS", `Neither ${a} nor ${b} is a Focus Champion of ${lane}.`);
        continue;
      }

      // Entry-level rules: only the broken entry is dropped.
      const allowedSections = new Set<string>(sectionsFor(lane).map((s) => s.id));
      const insights: Insight[] = [];
      for (const raw of rawInsights) {
        const entryId = typeof raw.id === "string" ? raw.id : undefined;
        const shaped = looseInsight.safeParse(raw);
        if (!shaped.success) {
          report(where, "R-SHAPE", `Malformed Insight: ${shaped.error.issues[0]?.path.join(".")} ${shaped.error.issues[0]?.message}`, entryId);
          continue;
        }
        const i = shaped.data;
        const before = issues.length;
        checkCommon(where, i);
        if (!allowedSections.has(i.section)) report(where, "R-SECTION", `Section "${i.section}" does not exist in the ${lane} template.`, i.id);
        else if (i.spike && i.section !== "power-spikes") report(where, "R-SECTION", "Only Power spikes Insights can name a level or item spike.", i.id);
        else if (i.recall && i.section !== "recall-plan") report(where, "R-SECTION", "Only Recall plan Insights can carry a recall tag.", i.id);
        else if (i.pattern && i.section !== "trading-patterns") report(where, "R-SECTION", "Only Trading patterns Insights can carry a trade pattern.", i.id);
        if (i.about !== "both" && !champions.includes(i.about))
          report(where, "R-ABOUT", `"about" must be ${a}, ${b} or both.`, i.id);
        if (issues.length > before) continue;
        seenIds.add(i.id);
        insights.push(i as Insight);
      }

      const references: Reference[] = [];
      for (const raw of rawReferences) {
        const entryId = typeof raw.id === "string" ? raw.id : undefined;
        const shaped = thirdPartyReference.safeParse(raw);
        if (!shaped.success) {
          report(where, "R-SHAPE", `Malformed Third-party Reference: ${shaped.error.issues[0]?.path.join(".")} ${shaped.error.issues[0]?.message}`, entryId);
          continue;
        }
        const r = shaped.data;
        const before = issues.length;
        if (!sources.has(r.source)) report(where, "R-SRC", `Source "${r.source}" does not exist.`, r.id);
        if (!champions.includes(r.forChampion)) report(where, "R-ABOUT", `"forChampion" must be ${a} or ${b}.`, r.id);
        if (!(RANK_FILTERS as readonly string[]).includes(r.rankFilter))
          report(where, "R-RANK", `Rank filter "${r.rankFilter}" is below Emerald; statistics cover Emerald+ only.`, r.id);
        if (issues.length === before) references.push(r);
      }

      const conflicts: Conflict[] = [];
      for (const raw of rawConflicts) {
        const entryId = typeof raw.id === "string" ? raw.id : undefined;
        const shaped = conflictEntry.safeParse(raw);
        if (!shaped.success) {
          report(where, "R-CONFLICT", "A Conflict links exactly two Insight ids.", entryId);
          continue;
        }
        const [x, y] = shaped.data.insights.map((id) => insights.find((i) => i.id === id));
        if (!x || !y || x === y) report(where, "R-CONFLICT", "A Conflict must link two different, valid Insights of this Matchup.", shaped.data.id);
        else if (x.section !== y.section) report(where, "R-CONFLICT", `Conflicting Insights must share a Section ("${x.section}" ≠ "${y.section}").`, shaped.data.id);
        else conflicts.push(shaped.data);
      }

      matchups.set(`${lane}/${basename(file, ".yaml")}`, { lane, champions: [a, b], insights, references, conflicts });
    }
  }

  // Archetype Matchups (FR-034): authored Insights per Archetype pair and Lane.
  const archetypeMatchups = new Map<string, { lane: Lane; archetypes: [string, string]; insights: Insight[] }>();
  for (const folder of ["mid", "bot"] as const) {
    for (const file of yamlFiles(join(contentDir, "archetype-matchups", folder))) {
      const where = `archetype-matchups/${folder}/${file}`;
      const parsed = looseArchetypeMatchupFile.safeParse(readYaml(join(contentDir, "archetype-matchups", folder, file)));
      if (!parsed.success) {
        report(where, "R-SHAPE", `Not a valid Archetype Matchup file: ${parsed.error.issues[0]?.message}`);
        continue;
      }
      const { lane, archetypes: pair, insights: rawInsights } = parsed.data;
      if (lane !== folder) {
        report(where, "R-LANE", `Lane "${lane}" must be mid or bot and match the folder "${folder}".`);
        continue;
      }
      const unknown = pair.filter((a) => !archetypeName(a));
      if (unknown.length) {
        report(where, "R-ARCH", `Not in the approved Archetype list: ${unknown.join(", ")}.`);
        continue;
      }
      const sorted = [...pair].sort();
      if (pair[0] === pair[1] || basename(file, ".yaml") !== `${sorted[0]}--${sorted[1]}`) {
        report(where, "R-PAIR", `An Archetype Matchup needs two different Archetypes, in a file named "${sorted[0]}--${sorted[1]}.yaml".`);
        continue;
      }
      const list: Insight[] = [];
      for (const raw of rawInsights) {
        const entryId = typeof raw.id === "string" ? raw.id : undefined;
        const shaped = looseInsight.omit({ section: true, about: true, spike: true, recall: true, pattern: true }).safeParse(raw);
        if (!shaped.success) {
          report(where, "R-SHAPE", `Malformed Insight: ${shaped.error.issues[0]?.path.join(".")} ${shaped.error.issues[0]?.message}`, entryId);
          continue;
        }
        const before = issues.length;
        checkCommon(where, shaped.data);
        if (issues.length > before) continue;
        seenIds.add(shaped.data.id);
        list.push({ ...shaped.data, section: "", about: "both" } as Insight);
      }
      archetypeMatchups.set(`${lane}/${sorted[0]}--${sorted[1]}`, { lane, archetypes: [sorted[0], sorted[1]], insights: list });
    }
  }

  // General Concepts (FR-033): patch-independent fundamentals.
  type Term = z.infer<typeof looseTerm>;
  type ArticlePart = z.infer<typeof articlePart>;
  const concepts = new Map<string, { name: string; summary?: string; insights: Insight[]; conflicts: Conflict[]; article: ArticlePart[]; terms: Term[]; games: AttachedGame[] }>();
  for (const file of yamlFiles(join(contentDir, "concepts"))) {
    const where = `concepts/${file}`;
    const id = basename(file, ".yaml");
    const parsed = conceptFile.safeParse(readYaml(join(contentDir, "concepts", file)));
    if (!parsed.success) {
      report(where, "R-SHAPE", `Not a valid General Concept file: ${parsed.error.issues[0]?.message}`);
      continue;
    }
    const list: Insight[] = [];
    for (const raw of parsed.data.insights) {
      const entryId = typeof raw.id === "string" ? raw.id : undefined;
      const shaped = looseInsight.omit({ section: true, about: true, spike: true, recall: true, pattern: true }).safeParse(raw);
      if (!shaped.success) {
        report(where, "R-SHAPE", `Malformed Insight: ${shaped.error.issues[0]?.path.join(".")} ${shaped.error.issues[0]?.message}`, entryId);
        continue;
      }
      const before = issues.length;
      checkCommon(where, shaped.data, "forbidden");
      if (issues.length > before) continue;
      seenIds.add(shaped.data.id);
      list.push({ ...shaped.data, section: "", about: "both" } as Insight);
    }
    // Named strategies (D25.2): each is credited like an Insight.
    const terms: Term[] = [];
    for (const raw of parsed.data.terms) {
      const entryId = typeof raw.id === "string" ? raw.id : undefined;
      const shaped = looseTerm.safeParse(raw);
      if (!shaped.success) {
        report(where, "R-SHAPE", `Malformed term: ${shaped.error.issues[0]?.path.join(".")} ${shaped.error.issues[0]?.message}`, entryId);
        continue;
      }
      const before = issues.length;
      if (terms.some((t) => t.id === shaped.data.id)) report(where, "R-ID", `Term id "${shaped.data.id}" is already used in this file.`, shaped.data.id);
      checkCredits(where, shaped.data.id, [shaped.data, ...(shaped.data.alsoCredited ?? [])]);
      if (issues.length === before) terms.push(shaped.data);
    }
    // Pro games that show the concept (D28.8): 2023 or later, credited, and always with a note.
    const games: AttachedGame[] = [];
    for (const raw of parsed.data.games) {
      const entryId = typeof raw.game === "string" ? raw.game : undefined;
      const shaped = attachedGame.safeParse(raw);
      if (!shaped.success) {
        report(where, "R-SHAPE", `Malformed game: ${shaped.error.issues[0]?.path.join(".")} ${shaped.error.issues[0]?.message}`, entryId);
        continue;
      }
      const before = issues.length;
      const g = shaped.data;
      if (!g.note?.trim()) report(where, "R-GAME", "An attached game needs a note on what to look at.", g.game);
      if (g.date < "2023-01-01") report(where, "R-GAME", `An attached game must be from 2023 or later, not ${g.date}.`, g.game);
      checkCredits(where, g.game, [g]);
      if (issues.length === before) games.push({ ...g, note: g.note!.trim(), link: g.link!, source: { id: g.source, name: sources.get(g.source)!.name } });
    }
    // The article (D25.1): our own text; every [[term]] it names must be a valid term of this file.
    const article: ArticlePart[] = [];
    parsed.data.article.forEach((raw, index) => {
      const shaped = articlePart.safeParse(raw);
      if (!shaped.success) {
        report(where, "R-SHAPE", `Article part ${index + 1} needs a text (and an optional heading).`);
        return;
      }
      const unknown = [...shaped.data.text.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1]).filter((t) => !terms.some((x) => x.id === t));
      if (unknown.length) report(where, "R-ARTICLE", `Article part ${index + 1} names terms this file doesn't define: ${unknown.join(", ")}.`);
      else article.push(shaped.data);
    });
    concepts.set(id, { name: parsed.data.name, summary: parsed.data.summary, insights: list, conflicts: fileConflicts(where, parsed.data.conflicts, list), article, terms, games });
  }

  // Section → General Concepts (FR-019). Unknown Sections or concepts are reported and ignored.
  const sectionConcepts = new Map<string, string[]>();
  const mapPath = join(contentDir, "config", "section-concepts.yaml");
  if (existsSync(mapPath)) {
    const parsed = sectionConceptsFile.safeParse(readYaml(mapPath) ?? {});
    if (!parsed.success) report("config/section-concepts.yaml", "R-SHAPE", "Expected a map of Section id to a list of General Concept ids.");
    else
      for (const [section, ids] of Object.entries(parsed.data)) {
        if (!SECTIONS.some((s) => s.id === section)) {
          report("config/section-concepts.yaml", "R-CONCEPT", `Section "${section}" does not exist in the Matchup template.`, section);
          continue;
        }
        const unknown = ids.filter((id) => !concepts.has(id));
        if (unknown.length) report("config/section-concepts.yaml", "R-CONCEPT", `Unknown General Concept(s): ${unknown.join(", ")}.`, section);
        sectionConcepts.set(section, ids.filter((id) => concepts.has(id)));
      }
  }

  const verdicts = readList<VerdictRecord>(contentDir, "verdicts.yaml");
  const meNotes = readList<MeNoteRecord>(contentDir, "notes.yaml");
  const goals = readList<GoalRecord>(contentDir, "goals.yaml");
  const games = readList<GameRecord>(contentDir, "games.yaml");
  const questions = readList<QuestionRecord>(contentDir, "questions.yaml");
  const labelOf = (list: readonly { id: string; label: string }[], id: string) => list.find((x) => x.id === id)?.label ?? id;
  const spellsOf = (id: ChampionId): SpellView[] => catalog.champions.find((c) => c.id === id)?.spells ?? [];
  /** Oldest first; malformed entries are skipped. */
  const masteryLog = readList<MasteryRecord>(contentDir, "mastery.yaml")
    .filter((m) => m && typeof m.champion === "string" && Number.isInteger(m.level) && m.level >= 1 && m.level <= 10 && m.date)
    .map((m) => ({ ...m, date: String(m.date) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  /** The level held on a day: the latest entry on or before it. */
  const masteryOn = (champion: ChampionId, day: string) => masteryLog.filter((m) => m.champion === champion && m.date <= day).at(-1)?.level;
  const creditsOf = (i: Insight): CreditView[] =>
    (i.alsoCredited ?? []).map((c) => {
      const { id, name } = sources.get(c.source)!;
      return { source: { id, name }, link: c.link!, ...(c.locator && { locator: c.locator }) };
    });
  const creditOf = (c: { source: string; link?: string; locator?: string }): CreditView => {
    const { id, name } = sources.get(c.source)!;
    return { source: { id, name }, link: c.link!, ...(c.locator && { locator: c.locator }) };
  };
  /** Sources by name, each with its links in first-seen order and their timestamps in time order. */
  const referencesOf = (entries: Insight[]): ConceptReference[] => {
    const bySource = new Map<string, Map<string, Set<string>>>();
    for (const credit of entries.flatMap((e) => [creditOf(e), ...creditsOf(e)])) {
      const links = bySource.get(credit.source.id) ?? new Map<string, Set<string>>();
      const locators = links.get(credit.link) ?? new Set<string>();
      if (credit.locator) locators.add(credit.locator);
      links.set(credit.link, locators);
      bySource.set(credit.source.id, links);
    }
    const seconds = (l: string) => l.split(":").reduce((t, p) => t * 60 + Number(p), 0);
    return [...bySource.entries()]
      .map(([id, links]) => ({
        source: { id, name: sources.get(id)!.name },
        links: [...links.entries()].map(([link, locators]) => ({ link, locators: [...locators].sort((a, b) => seconds(a) - seconds(b)) })),
      }))
      .sort((x, y) => x.source.name.localeCompare(y.source.name));
  };
  const isOutdated = (i: Insight) => Boolean(i.patch) && comparePatch(i.patch!, catalog.currentPatch) < 0;

  const toChampionInsight = (i: Insight): ChampionInsightView => {
    const { section: _s, about: _a, spike: _sp, recall: _r, pattern: _p, ...rest } = i;
    const { id, name } = sources.get(i.source)!;
    return { ...rest, source: { id, name }, alsoCredited: creditsOf(i), outdated: isOutdated(i) };
  };

  const subjectRef = (kind: SubjectRef["kind"], key: string): SubjectRef => {
    if (kind === "champion") return { kind, key, label: champion(key).name, href: `/opponents/${key}` };
    if (kind === "concept") return { kind, key, label: concepts.get(key)!.name, href: `/concepts/${key}` };
    const [lane, pair] = key.split("/");
    const [a, b] = pair.split("--");
    return kind === "matchup"
      ? { kind, key, label: `${champion(a).name} vs ${champion(b).name}`, href: `/${lane}/matchup/${pair}` }
      : { kind, key, label: `${archetypeName(a)} vs ${archetypeName(b)}`, href: `/archetypes/${key}` };
  };

  /** A Matchup without a content file still exists if it is a valid pair with a Focus Champion (FR-031). */
  const matchupOrEmpty = (key: MatchupKey): Matchup | undefined => {
    const found = matchups.get(key);
    if (found) return found;
    const [lane, pair] = key.split("/");
    const [a, b] = pair?.split("--") ?? [];
    if ((lane !== "mid" && lane !== "bot") || !a || !b || a === b || [a, b].sort()[0] !== a) return undefined;
    if (!inCatalog(a) || !inCatalog(b) || !(focus[lane].includes(a) || focus[lane].includes(b))) return undefined;
    return { lane, champions: [a, b], insights: [], references: [], conflicts: [] };
  };
  const latestVerdict = (key: MatchupKey) =>
    verdicts.filter((v) => v.matchup === key).sort((x, y) => comparePatch(y.patch, x.patch))[0];

  const kb: KnowledgeBase = {
    currentPatch: () => catalog.currentPatch,
    champion,
    profile(id) {
      const p = profiles.get(id);
      return {
        ...champion(id),
        primaryArchetype: archetypeName(p?.primaryArchetype),
        secondaryArchetype: archetypeName(p?.secondaryArchetype),
        species: p?.species,
      };
    },
    champions: () => catalog.champions.map((c) => champion(c.id)),
    matchupsFor(focusId, lane) {
      const keys = new Set([
        ...matchups.keys(),
        ...verdicts.map((v) => v.matchup),
        ...meNotes.flatMap((n) => ("matchup" in n.target ? [n.target.matchup] : [])),
        ...questions.map((q) => q.matchup),
      ]);
      return [...keys]
        .map((key) => [key, matchupOrEmpty(key)] as const)
        .filter((entry): entry is readonly [string, Matchup] => Boolean(entry[1]))
        .filter(([, m]) => m.lane === lane && m.champions.includes(focusId))
        .map(([key, m]) => {
          const opponentId = m.champions[0] === focusId ? m.champions[1] : m.champions[0];
          return {
            key,
            lane,
            opponent: champion(opponentId),
            opponentArchetype: archetypeName(profiles.get(opponentId)?.primaryArchetype),
            verdict: latestVerdict(key)?.difficulty,
            insights: m.insights.length,
            coverage: (() => {
              const sections = sectionsFor(lane);
              const covered = sections.filter(
                (s) =>
                  m.insights.some((i) => i.section === s.id) ||
                  meNotes.some((n) => "matchup" in n.target && n.target.matchup === key && n.target.section === s.id),
              ).length;
              return { covered, total: sections.length };
            })(),
          };
        })
        .sort((x, y) => x.opponent.name.localeCompare(y.opponent.name));
    },
    opponent(id) {
      const { insights: _, ...profile } = { ...kb.profile(id), insights: undefined };
      const allKeys = new Set([...matchups.keys(), ...verdicts.map((v) => v.matchup)]);
      return {
        ...profile,
        insights: (championInsights.get(id) ?? [])
          .map(toChampionInsight)
          .sort(newestPatchFirst),
        conflicts: (championConflicts.get(id) ?? []).map((c) => c.insights),
        matchups: [...allKeys]
          .map((key) => [key, matchupOrEmpty(key)] as const)
          .filter((entry): entry is readonly [string, Matchup] => Boolean(entry[1]) && entry[1]!.champions.includes(id))
          .map(([key, m]) => ({ key, lane: m.lane, other: champion(m.champions[0] === id ? m.champions[1] : m.champions[0]) })),
      };
    },
    archetypeMatchup(key) {
      const [lane, pair] = key.split("/") as [Lane, string];
      const ids = (pair ?? "").split("--");
      if ((lane !== "mid" && lane !== "bot") || ids.length !== 2 || ids.some((a) => !archetypeName(a)))
        throw new Error(`Unknown Archetype Matchup: ${key}`);
      const members = (archetype: string) =>
        catalog.champions
          .filter((c) => profiles.get(c.id)?.primaryArchetype === archetype)
          .map((c) => champion(c.id));
      const [a, b] = ids.map(members);
      const between = (m: Matchup) =>
        (a.some((c) => c.id === m.champions[0]) && b.some((c) => c.id === m.champions[1])) ||
        (a.some((c) => c.id === m.champions[1]) && b.some((c) => c.id === m.champions[0]));
      return {
        key,
        lane,
        archetypes: ids.map((id, i) => ({ id, name: archetypeName(id)!, champions: [a, b][i] })),
        insights: (archetypeMatchups.get(key)?.insights ?? []).map(toChampionInsight).sort(newestPatchFirst),
        matchups: [...matchups.entries()].filter(([, m]) => m.lane === lane && between(m)).map(([k]) => k),
      };
    },
    archetypeMatchups() {
      return [...archetypeMatchups.entries()].map(([key, am]) => ({
        key,
        lane: am.lane,
        names: [archetypeName(am.archetypes[0])!, archetypeName(am.archetypes[1])!] as [string, string],
        insights: am.insights.length,
      }));
    },
    mastery(id) {
      const mine = masteryLog.filter((m) => m.champion === id).map(({ level, date }) => ({ level, date })).reverse();
      return mine.length ? { current: mine[0], history: mine.slice(1) } : { history: [] };
    },
    goals() {
      return PHASES.map(({ id: phase, label }) => {
        const mine = goals
          .filter((g) => g.phase === phase)
          .map((g): GoalView => ({
            id: g.id,
            text: g.text,
            setAt: g.setAt,
            ...(g.endedAt && { endedAt: g.endedAt }),
            mastered: Boolean(g.mastered),
            // A concept that no longer exists just loses its link.
            ...(g.concept && concepts.has(g.concept) && { concept: { id: g.concept, name: concepts.get(g.concept)!.name } }),
          }));
        const current = mine.find((g) => !g.endedAt);
        return { phase, label, ...(current && { current }), history: mine.filter((g) => g.endedAt).reverse() };
      });
    },
    referencePlayers: (lane) => (references.success ? references.data[lane] : []),
    itemName: (id) => catalog.items.find((i) => i.id === String(id))?.name ?? `Item ${id}`,
    runeName: (id) => catalog.runes.find((r) => r.id === String(id))?.name ?? `Rune ${id}`,
    spellName: (id) => catalog.summonerSpells.find((s) => s.id === String(id))?.name ?? `Spell ${id}`,
    focusChampions(lane) {
      return focus[lane].map((id) => ({ id, name: champion(id).name, lane }));
    },
    concepts() {
      return [...concepts.entries()]
        .map(([id, c]) => ({ id, name: c.name, ...(c.summary && { summary: c.summary }), insights: c.insights.length }))
        .sort((x, y) => x.name.localeCompare(y.name));
    },
    concept(id) {
      const c = concepts.get(id);
      if (!c) throw new Error(`Unknown General Concept: ${id}`);
      const appliesTo = [...sectionConcepts.entries()].filter(([, ids]) => ids.includes(id)).map(([section]) => section);
      const noted = meNotes.flatMap((n) => ("matchup" in n.target ? [n.target] : []));
      const keys = [...new Set([...matchups.keys(), ...noted.map((n) => n.matchup)])].sort();
      return {
        id,
        name: c.name,
        ...(c.summary && { summary: c.summary }),
        insights: c.insights
          .map((i) => {
            const { patch: _p, outdated: _o, ...rest } = toChampionInsight(i);
            return rest;
          })
          .sort((x, y) => String(y.noted).localeCompare(String(x.noted))),
        conflicts: c.conflicts.map((x) => x.insights),
        games: [...c.games].sort((x, y) => y.date.localeCompare(x.date)),
        article: c.article.map((part) => ({
          ...(part.heading && { heading: part.heading }),
          paragraphs: part.text.split(/\n\s*\n/).map((p) => p.replace(/[ \t]*\n\s*(?!- )/g, " ").replace(/[ \t]*\n\s*(?=- )/g, "\n").trim()).filter(Boolean),
        })),
        terms: c.terms.map((t) => ({ id: t.id, name: t.name, credits: [creditOf(t), ...creditsOf(t as unknown as Insight)] })),
        references: referencesOf([...c.insights, ...(c.terms as unknown as Insight[])]),
        meNotes: meNotes
          .filter((n) => "concept" in n.target && n.target.concept === id)
          .map(({ id, text, createdAt, updatedAt }) => ({ id, text, createdAt, updatedAt })),
        appliedIn: keys.flatMap((key) => {
          const m = matchupOrEmpty(key);
          if (!m) return [];
          return sectionsFor(m.lane)
            .filter((s) => appliesTo.includes(s.id))
            .filter((s) => m.insights.some((i) => i.section === s.id) || noted.some((n) => n.matchup === key && n.section === s.id))
            .map((s) => ({
              matchup: key,
              label: subjectRef("matchup", key).label,
              section: { id: s.id, title: s.title },
              href: `${subjectRef("matchup", key).href}#${s.id}`,
            }));
        }),
      };
    },
    matchup(key, perspective) {
      const m = matchupOrEmpty(key);
      if (!m) throw new Error(`Unknown Matchup: ${key}`);
      const opponent = m.champions[0] === perspective ? m.champions[1] : m.champions[0];
      const bothFocus = m.champions.every((c) => focus[m.lane].includes(c));
      const itemName = (id: string) => catalog.items.find((item) => item.id === id)?.name ?? `Item ${id}`;

      const toView = (i: Insight): InsightView => {
        const { id, name } = sources.get(i.source)!;
        return {
          ...i,
          source: { id, name },
          alsoCredited: creditsOf(i),
          side: i.about === "both" ? "shared" : i.about === perspective ? "you" : "opponent",
          outdated: isOutdated(i),
        };
      };

      return {
        key,
        lane: m.lane,
        perspective,
        champions: [champion(perspective), champion(opponent)],
        ...(bothFocus && { switchTo: opponent }),
        cooldowns: [spellsOf(perspective), spellsOf(opponent)],
        games: games
          .filter((g) => g.matchup === key)
          .reverse()
          .map((g) => ({
            id: g.id,
            date: g.date,
            patch: g.patch,
            playedAs: champion(g.playedAs),
            ...(g.plan && { plan: labelOf(PLAN_OUTCOMES, g.plan) }),
            goals: (g.goals ?? []).flatMap(({ goal, result }) => {
              const record = goals.find((x) => x.id === goal);
              return record ? [{ phase: labelOf(PHASES, record.phase), text: record.text, result: labelOf(GOAL_RESULTS, result) }] : [];
            }),
          })),
        questions: (() => {
          const mine = questions
            .filter((q) => q.matchup === key)
            .map(({ matchup: _, section, ...q }): QuestionView => {
              const found = sectionsFor(m.lane).find((s) => s.id === section);
              return { ...q, ...(found && { section: { id: found.id, title: found.title } }) };
            });
          return {
            open: mine.filter((q) => !q.answer),
            answered: mine.filter((q) => q.answer).sort((a, b) => b.answeredAt!.localeCompare(a.answeredAt!)),
          };
        })(),
        ...(() => {
          const mine = verdicts
            .filter((v) => v.matchup === key)
            .map(({ matchup: _, ...v }) => {
              const level = masteryOn(perspective, String(v.recordedAt));
              return level === undefined ? v : { ...v, mastery: level };
            })
            .sort((a, b) => comparePatch(b.patch, a.patch));
          return mine.length ? { verdict: { latest: mine[0], history: mine.slice(1) } } : {};
        })(),
        references: m.references.map((r) => {
          const { id, name } = sources.get(r.source)!;
          const enough = r.games >= MIN_SAMPLE;
          return {
            id: r.id,
            source: { id, name },
            link: r.link,
            forChampion: champion(r.forChampion),
            rankFilter: RANK_LABELS[r.rankFilter as keyof typeof RANK_LABELS],
            patches: typeof r.patches === "string" ? `Patch ${r.patches}` : `Patches ${r.patches.from}–${r.patches.to}`,
            games: r.games,
            recorded: String(r.recorded),
            ...(enough
              ? {
                  figures: [
                    ...(r.winRate !== undefined ? [{ label: "Win rate", value: `${r.winRate}%` }] : []),
                    ...Object.entries(r.extra ?? {}).map(([label, value]) => ({ label, value: String(value) })),
                  ],
                }
              : { insufficient: `insufficient data (${r.games} games)` }),
          };
        }),
        groups: SECTION_GROUPS.map((g) => ({
          id: g.id,
          title: g.title,
          sections: sectionsFor(m.lane)
            .filter((s) => s.group === g.id)
            .map((s) => {
              const insights = m.insights.filter((i) => i.section === s.id).map(toView).sort(newestPatchFirst);
              const ids = new Set(insights.map((i) => i.id));
              const view: SectionView = {
                id: s.id,
                title: s.title,
                insights,
                conflicts: m.conflicts.filter((c) => ids.has(c.insights[0])).map((c) => c.insights),
                concepts: (sectionConcepts.get(s.id) ?? []).map((id) => ({ id, name: concepts.get(id)!.name })),
                meNotes: meNotes
                  .filter((n) => "matchup" in n.target && n.target.matchup === key && n.target.section === s.id)
                  .map(({ id, text, createdAt, updatedAt }) => ({ id, text, createdAt, updatedAt })),
              };
              if (s.id === "power-spikes") {
                const byLevel = new Map<number, InsightView[]>();
                const byItem = new Map<string, InsightView[]>();
                const general: InsightView[] = [];
                for (const i of insights) {
                  if (i.spike && "level" in i.spike) byLevel.set(i.spike.level, [...(byLevel.get(i.spike.level) ?? []), i]);
                  else if (i.spike && "item" in i.spike) byItem.set(i.spike.item, [...(byItem.get(i.spike.item) ?? []), i]);
                  else general.push(i);
                }
                view.spikeGroups = [
                  ...[...byLevel].sort(([a], [b]) => a - b).map(([level, list]) => ({ label: `Level ${level}`, insights: list })),
                  ...[...byItem].map(([item, list]) => ({ label: itemName(item), insights: list })),
                  ...(general.length ? [{ label: "General", insights: general }] : []),
                ];
              }
              return view;
            }),
        })),
      };
    },
  };

  return { kb, report: { issues } };
}
