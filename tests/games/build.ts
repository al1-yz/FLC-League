import type { MatchData, TimelineData } from "@/games/sheet";

type Lead = { gold?: number; cs?: number; xp?: number };
const POSITIONS = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];

/** An invented match: blue side is players 1–5, red side 6–10. Mid is 3 vs 8, Bot is 4 vs 9. */
export function buildMatch(o: { id: string; mid: [string, string]; bot?: [string, string]; patch?: string; minutes?: number; blueWins?: boolean; players?: Record<number, string>; remake?: boolean; date?: string }): MatchData {
  const bot = o.bot ?? ["Jinx", "Caitlyn"];
  const champions = ["Garen", "LeeSin", o.mid[0], bot[0], "Nami", "Darius", "Vi", o.mid[1], bot[1], "Thresh"];
  return {
    metadata: { matchId: o.id },
    info: {
      gameVersion: `${o.patch ?? "16.24"}.700.1`,
      gameDuration: (o.minutes ?? 30) * 60 + 20,
      gameCreation: Date.parse(`${o.date ?? "2026-12-20"}T12:00:00Z`),
      participants: champions.map((championName, i) => ({
        participantId: i + 1,
        puuid: o.players?.[i + 1] ?? `secret-${o.id}-${i + 1}`,
        championName,
        teamId: i < 5 ? 100 : 200,
        teamPosition: POSITIONS[i % 5],
        win: i < 5 === (o.blueWins ?? true),
        gameEndedInEarlySurrender: o.remake ?? false,
        summoner1Id: 4,
        summoner2Id: 14,
        perks: { styles: [{ style: 8200, selections: [{ perk: 8229 }] }, { style: 8300, selections: [{ perk: 8304 }] }] },
      })),
    },
  };
}

/** A timeline where blue's mid laner is ahead by `lead` from minute 1 on, and everyone else is even. */
export function buildTimeline(minutes: number, lead: Lead = {}, events: Record<string, unknown>[] = []): TimelineData {
  const frame = (m: number) => ({
    participantFrames: Object.fromEntries(
      Array.from({ length: 10 }, (_, i) => {
        const ahead = i + 1 === 3 && m > 0;
        return [String(i + 1), {
          totalGold: 500 + m * 300 + (ahead ? (lead.gold ?? 0) : 0),
          xp: m * 400 + (ahead ? (lead.xp ?? 0) : 0),
          level: Math.min(18, 1 + Math.floor(m / 2)),
          minionsKilled: m * 7 + (ahead ? (lead.cs ?? 0) : 0),
          jungleMinionsKilled: 1,
        }];
      }),
    ),
    events: [] as never[],
  });
  const frames = Array.from({ length: minutes + 2 }, (_, m) => frame(m));
  frames[0].events = events as never[];
  return { info: { frames } } as TimelineData;
}
