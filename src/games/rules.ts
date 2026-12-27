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
export type FocusChampions = Record<Lane, string[]>;
