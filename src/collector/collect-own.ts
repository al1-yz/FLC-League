import type { Lane } from "../content/domain.ts";
import type { Server } from "../games/rules.ts";
import { isRemake, lanesOf, patchOf, readLane, type LaneGame } from "../games/sheet.ts";
import type { GameStore } from "../games/store.ts";
import { KeyRefused, Stopped, type OwnSource } from "./riot.ts";

export type OwnSummary = { read: number; kept: number; problems: string[] };

/** The user plays on Brazil (D28.9). */
export const OWN_SERVER: Server = "br";
const GIVE_UP_AFTER = 5;

/** Who the user is, held in memory only. The Riot ID never goes into a message. */
export async function findOwn(source: OwnSource, riotId: string): Promise<string | undefined> {
  const at = riotId.lastIndexOf("#");
  return at > 0 && at < riotId.length - 1 ? source.account(OWN_SERVER, riotId.slice(0, at).trim(), riotId.slice(at + 1).trim()) : undefined;
}

/** Reads the user's own ranked games, newest first, and keeps those they played in the Mid or Bot Lane (FR-020). */
export async function collectOwn(options: { source: OwnSource; store: GameStore; puuid: string; maxGames: number }): Promise<OwnSummary> {
  const { source, store, puuid, maxGames } = options;
  const summary: OwnSummary = { read: 0, kept: 0, problems: [] };
  let failures = 0;
  try {
    const waiting = (await source.history(OWN_SERVER, puuid)).filter((id) => !store.hasOwn(id));
    for (const id of waiting.slice(0, maxGames)) {
      try {
        const match = await source.match(OWN_SERVER, id);
        if (!match) continue;
        const meeting = isRemake(match) ? undefined : lanesOf(match).find((m) => m.players.some((p) => p.puuid === puuid));
        let mine: { game: LaneGame & { lane: Lane }; side: 0 | 1 } | undefined;
        if (meeting) mine = { game: readLane(match, meeting, await source.timeline(OWN_SERVER, id)), side: meeting.players[0].puuid === puuid ? 0 : 1 };
        store.addOwn({ matchId: id, patch: patchOf(match), server: OWN_SERVER }, mine);
        summary.read++;
        if (mine) summary.kept++;
        failures = 0;
      } catch (error) {
        if (error instanceof Stopped || error instanceof KeyRefused) throw error;
        if (!summary.problems.includes((error as Error).message)) summary.problems.push((error as Error).message);
        if (++failures >= GIVE_UP_AFTER) break;
      }
    }
  } catch (error) {
    if (error instanceof KeyRefused) throw error;
    if (!(error instanceof Stopped)) summary.problems.push((error as Error).message);
  }
  return summary;
}
