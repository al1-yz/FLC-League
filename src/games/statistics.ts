import { difficultyOf, GAP_MINUTE, MINIMUM_GAMES, PATCHES_POOLED, patchesAgo, TIER_GROUPS, type Difficulty, type Gaps, type Server, type Tier, type TierGroup } from "./rules.ts";

/** A number with the games behind it, or only how many there are when they are too few (I8). */
export type Figure = { value: number; games: number } | { insufficient: true; games: number };

export type MatchupStatistics = {
  /** "16.24" or "16.22–16.24"; missing when nothing was collected. */
  patches?: string;
  /** Between 0 and 1. */
  winRate: Figure;
  /** Half the width of the 95% range around the win rate, between 0 and 1. */
  margin?: number;
  difficulty?: Difficulty;
  /** Average gaps at 15 minutes, of games that lasted that long. */
  gaps: Record<keyof Gaps, Figure>;
  byLength: { label: string; winRate: Figure }[];
};
export type StatisticsFilter = { tier?: TierGroup; patch?: string; server?: Server };
/** A solo queue game, from the side of the viewed champion. */
export type CountedGame = { patch: string; server: Server; tier: Tier; minutes: number; won: boolean; gaps?: Gaps; gapMinute?: number };

const LENGTHS = [
  { label: "Under 25 min", from: 0, to: 25 },
  { label: "25–30 min", from: 25, to: 30 },
  { label: "30–35 min", from: 30, to: 35 },
  { label: "Over 35 min", from: 35, to: Infinity },
];

const figure = (total: number, games: number): Figure => (games < MINIMUM_GAMES ? { insufficient: true, games } : { value: total / games, games });

/** Newest first. */
export const sortPatches = (patches: Iterable<string>, newest = [...patches].reduce((x, y) => (patchesAgo(x, y) > 0 ? y : x), "0.0")) =>
  [...new Set(patches)].sort((x, y) => patchesAgo(x, newest) - patchesAgo(y, newest));

/**
 * The Patches to combine: the newest alone when it has enough games, else the last two, else the last
 * three (FR-029). `counts` are games per Patch; `newest` is the newest Patch collected for any Matchup.
 */
export function pool(counts: Map<string, number>, newest: string): string[] {
  for (let size = 1; ; size++) {
    const patches = sortPatches([...counts.keys()].filter((p) => patchesAgo(p, newest) < size && patchesAgo(p, newest) >= 0), newest);
    if (size === PATCHES_POOLED || patches.reduce((sum, p) => sum + counts.get(p)!, 0) >= MINIMUM_GAMES) return patches;
  }
}

export const patchRange = (patches: string[]) => (patches.length > 1 ? `${patches.at(-1)}–${patches[0]}` : patches[0]);

/** Every figure of one Matchup; only solo queue games may be passed in (I20). */
export function matchupStatistics(all: CountedGame[], newest: string, { tier, patch, server }: StatisticsFilter = {}): MatchupStatistics {
  const tiers: readonly Tier[] | undefined = TIER_GROUPS.find((g) => g.id === tier)?.tiers;
  const matching = all.filter((g) => (!tiers || tiers.includes(g.tier)) && (!server || g.server === server) && (!patch || g.patch === patch));
  const counts = new Map<string, number>();
  for (const g of matching) counts.set(g.patch, (counts.get(g.patch) ?? 0) + 1);
  const patches = patch ? [...counts.keys()] : pool(counts, newest);
  const games = matching.filter((g) => patches.includes(g.patch));

  const winRateOf = (list: CountedGame[]) => figure(list.filter((g) => g.won).length, list.length);
  const lasted = games.filter((g) => g.gaps && g.gapMinute === GAP_MINUTE);
  const average = (k: keyof Gaps) => figure(lasted.reduce((sum, g) => sum + g.gaps![k], 0), lasted.length);
  const winRate = winRateOf(games);
  return {
    ...(patches.length && { patches: patchRange(patches) }),
    winRate,
    ...("value" in winRate && { margin: 1.96 * Math.sqrt((winRate.value * (1 - winRate.value)) / winRate.games), difficulty: difficultyOf(winRate.value) }),
    gaps: { gold: average("gold"), cs: average("cs"), xp: average("xp") },
    byLength: LENGTHS.map(({ label, from, to }) => ({ label, winRate: winRateOf(games.filter((g) => g.minutes >= from && g.minutes < to)) })),
  };
}

/** A win rate over combined Patches. */
export type WinRate = { winRate: number; games: number; patches: string } | { insufficient: true; games: number };

export function pooledWinRate(perPatch: { patch: string; games: number; wins: number }[], newest: string): WinRate {
  const patches = pool(new Map(perPatch.map((p) => [p.patch, p.games])), newest);
  const counted = perPatch.filter((p) => patches.includes(p.patch));
  const games = counted.reduce((sum, p) => sum + p.games, 0);
  if (games < MINIMUM_GAMES) return { insufficient: true, games };
  return { winRate: counted.reduce((sum, p) => sum + p.wins, 0) / games, games, patches: patchRange(patches) };
}

/** What the table and the radial graph show about one Opponent. */
export type OpponentDifficulty = { difficulty: Difficulty; winRate: number; games: number; patches: string } | { insufficient: true; games: number };

export function opponentDifficulty(perPatch: { patch: string; games: number; wins: number }[], newest: string): OpponentDifficulty {
  const found = pooledWinRate(perPatch, newest);
  return "winRate" in found ? { difficulty: difficultyOf(found.winRate), ...found } : found;
}
