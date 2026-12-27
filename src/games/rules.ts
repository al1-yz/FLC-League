import type { Lane } from "../content/domain.ts";

/** The minute lanes are compared at (D28.5). */
export const GAP_MINUTE = 15;

/** A lane at least this far apart, in any one of these, is a Stomp (D28.5). */
export const STOMP_LIMITS = { gold: 1500, cs: 40, xp: 1500 } as const;

export type Gaps = { gold: number; cs: number; xp: number };

export function isStomp(gaps: Gaps): boolean {
  return (Object.keys(STOMP_LIMITS) as (keyof Gaps)[]).some((k) => Math.abs(gaps[k]) >= STOMP_LIMITS[k]);
}

/** Solo queue games more than this many Patches old are deleted (D28.18). */
export const PATCHES_KEPT = 3;

/** How many Patches ago a Patch was. Riot ships about 24 a year, so a new season continues the count. */
export function patchesAgo(patch: string, current: string): number {
  const [major, minor] = patch.split(".").map(Number);
  const [currentMajor, currentMinor] = current.split(".").map(Number);
  return (currentMajor - major) * 24 + (currentMinor - minor);
}

export const SERVERS = [
  { id: "br", name: "Brazil" },
  { id: "euw", name: "EU West" },
  { id: "kr", name: "Korea" },
] as const;
export type Server = (typeof SERVERS)[number]["id"];

export type Tier = "CHALLENGER" | "GRANDMASTER" | "MASTER" | "DIAMOND" | "EMERALD";

/** The rank filters of statistics (FR-030). */
export const TIER_GROUPS = [
  { id: "emerald", name: "Emerald", tiers: ["EMERALD"] },
  { id: "diamond", name: "Diamond", tiers: ["DIAMOND"] },
  { id: "master", name: "Master+", tiers: ["MASTER", "GRANDMASTER", "CHALLENGER"] },
] as const satisfies { id: string; name: string; tiers: Tier[] }[];
export type TierGroup = (typeof TIER_GROUPS)[number]["id"];

/** Below this many games a figure is "insufficient data", never a number (I8). */
export const MINIMUM_GAMES = 100;
/** Patches combined at most, when the newest one alone has too few games (D3.10). */
export const PATCHES_POOLED = 3;

export type Difficulty = 1 | 2 | 3 | 4 | 5;
/** Statistical Difficulty from a win rate between 0 and 1 (D28.14). */
export const difficultyOf = (winRate: number): Difficulty => (winRate >= 0.53 ? 1 : winRate >= 0.51 ? 2 : winRate >= 0.49 ? 3 : winRate >= 0.47 ? 4 : 5);

export type FocusChampions = Record<Lane, string[]>;
