import type { Lane } from "../content/domain.ts";
import { proIdOf } from "../games/pro-id.ts";
import type { FocusChampions } from "../games/rules.ts";
import { championIdOf, lanesOf, readLane } from "../games/sheet.ts";
import type { GameStore } from "../games/store.ts";
import type { ListedProGame, ProSource } from "./leaguepedia.ts";
import { Stopped } from "./riot.ts";

export type ProSummary = { listed: number; detailed: number; problems: string[] };

const MONTHS_BACK = 12;
const GIVE_UP_AFTER = 5;

/**
 * Lists the pro games of every Focus Champion, then reads their details until the source says stop or
 * `maxDetails` were read: reference players first, by priority, then the newest of everyone else.
 */
export async function collectPro(options: {
  source: ProSource;
  store: GameStore;
  focus: FocusChampions;
  /** Groups of reference players per Lane, by priority. */
  references: Record<Lane, string[][]>;
  /** Games attached to General Concepts, which can be older than the lists (D28.8). */
  attached?: { game: string; lane: Lane }[];
  championName: (id: string) => string;
  maxDetails: number;
  now?: Date;
  onProgress?: (summary: ProSummary) => void;
}): Promise<ProSummary> {
  const { source, store, focus, references, championName, maxDetails, now = new Date(), onProgress } = options;
  const since = new Date(now);
  since.setMonth(since.getMonth() - MONTHS_BACK);
  const summary: ProSummary = { listed: 0, detailed: 0, problems: [] };
  const waiting: { game: ListedProGame; priority: number }[] = [];
  const note = (error: unknown) => {
    if (error instanceof Stopped) throw error;
    const problem = (error as Error).message;
    if (!summary.problems.includes(problem)) summary.problems.push(problem);
  };

  try {
    for (const { game: name, lane } of options.attached ?? []) {
      if (store.hasSheet(proIdOf(name), lane)) continue;
      try {
        const game = await source.find(name, lane);
        if (!game) {
          summary.problems.push(`Leaguepedia has no ${lane} game "${name}", which a General Concept names.`);
          continue;
        }
        store.addPro(game);
        if (game.detailsId) waiting.push({ game, priority: -1 });
      } catch (error) {
        note(error);
      }
    }
    for (const lane of ["mid", "bot"] as const) {
      for (const id of focus[lane]) {
        try {
          for (const game of await source.games({ champion: { id, name: championName(id) }, lane, since, players: references[lane].flat() })) {
            summary.listed++;
            if (store.hasSheet(game.matchId, lane)) continue;
            store.addPro(game);
            const player = game.pro.players[game.champions.indexOf(id)];
            const group = references[lane].findIndex((names) => names.includes(player));
            if (game.detailsId) waiting.push({ game, priority: group < 0 ? Infinity : group });
          }
        } catch (error) {
          note(error);
        }
        onProgress?.(summary);
      }
    }

    waiting.sort((x, y) => (x.priority === y.priority ? y.game.date.localeCompare(x.game.date) : x.priority - y.priority));
    let failures = 0;
    for (const { game } of waiting.slice(0, maxDetails)) {
      try {
        const found = await source.details(game.detailsId!);
        failures = 0;
        if (!found) continue;
        // Positions are wrong in tournament data, so the laners are found by the champions Leaguepedia lists.
        const laners = found.match.info.participants.filter((p) => game.champions.includes(championIdOf(p.championName)));
        const [meeting] = lanesOf(found.match, new Map(laners.map((p) => [p.participantId, game.lane])));
        if (!meeting) continue;
        const { gaps, sheet, minutes } = readLane(found.match, meeting, found.timeline);
        store.addPro({ ...game, gaps, sheet, minutes });
        summary.detailed++;
        onProgress?.(summary);
      } catch (error) {
        note(error);
        if (++failures >= GIVE_UP_AFTER) break;
      }
    }
  } catch (error) {
    if (!(error instanceof Stopped)) throw error;
  }
  return summary;
}
