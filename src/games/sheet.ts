import type { Lane } from "../content/domain.ts";
import { GAP_MINUTE, type Gaps } from "./rules.ts";

/** The parts of Riot's match and timeline answers this app reads. Leaguepedia stores the same format. */
export type MatchData = {
  metadata: { matchId: string };
  info: {
    gameVersion: string;
    gameDuration: number;
    gameStartTimestamp?: number;
    gameCreation: number;
    participants: MatchParticipant[];
  };
};
export type MatchParticipant = {
  participantId: number;
  puuid?: string;
  championName: string;
  teamId: number;
  teamPosition: string;
  win: boolean;
  gameEndedInEarlySurrender?: boolean;
  summoner1Id: number;
  summoner2Id: number;
  perks?: { styles: { style: number; selections: { perk: number }[] }[] };
};
type Frame = {
  participantFrames: Record<string, { totalGold: number; xp: number; level: number; minionsKilled: number; jungleMinionsKilled: number }>;
  events: TimelineEvent[];
};
type TimelineEvent = {
  type: string;
  timestamp: number;
  participantId?: number;
  itemId?: number;
  beforeId?: number;
  afterId?: number;
  skillSlot?: number;
  level?: number;
  killerId?: number;
  victimId?: number;
  assistingParticipantIds?: number[];
};
export type TimelineData = { info: { frames: Frame[] } };

/** Two values, for champion A and champion B (alphabetical, as in a Matchup). */
type Pair<T> = [T, T];

/** Everything kept about one Lane of one game. Times are in seconds; it never names a player (I14). */
export type GameSheet = {
  /** All ten champions; each laner comes first in their own team. */
  teams: Pair<string[]>;
  /** Per minute, starting at 0:00. */
  gold: Pair<number[]>;
  cs: Pair<number[]>;
  xp: Pair<number[]>;
  /** Team gold of A's side minus B's, per minute. */
  teamGold: number[];
  /** When each level was reached: index 0 is level 2. */
  levels: Pair<number[]>;
  /** [time, item], without purchases that were undone. */
  bought: Pair<[number, number][]>;
  sold: Pair<[number, number][]>;
  /** Ability slots 1–4 in the order they were levelled. */
  skills: Pair<number[]>;
  /** Kills a laner took part in: [time, killer, victim, assists]. No killer: a tower or a minion. */
  kills: [number, string | null, string, string[]][];
  /** Rune ids: main tree first, then second tree. */
  runes: Pair<number[]>;
  spells: Pair<number[]>;
};

/** One Lane of a match: who met whom, before anything is read from the timeline. */
export type LaneMeeting = { lane: Lane; players: Pair<MatchParticipant>; champions: Pair<string> };

export type LaneGame = LaneMeeting & {
  matchId: string;
  patch: string;
  /** Day the game was played. */
  date: string;
  minutes: number;
  /** Which champion's team won: 0 for A, 1 for B. */
  winner: 0 | 1;
  /** A minus B; missing without a timeline. */
  gaps?: Gaps & { minute: number };
  sheet?: GameSheet;
};

const POSITIONS: Record<string, Lane> = { MIDDLE: "mid", BOTTOM: "bot" };
export const championIdOf = (name: string) => name.toLowerCase();

/** A game cancelled in its first minutes teaches nothing and is ignored everywhere. */
export const isRemake = (match: MatchData) =>
  match.info.gameDuration < 300 || match.info.participants.some((p) => p.gameEndedInEarlySurrender && match.info.gameDuration < 600);

export const patchOf = (match: MatchData) => match.info.gameVersion.split(".").slice(0, 2).join(".");

/**
 * The Mid and Bot meetings of a match. `lanes` overrides the recorded positions, which are wrong in
 * tournament games. A Lane without exactly one player per team, or with the same champion twice, is left out.
 */
export function lanesOf(match: MatchData, lanes?: Map<number, Lane>): LaneMeeting[] {
  return (["mid", "bot"] as const).flatMap((lane) => {
    const found = match.info.participants.filter((p) => (lanes ? lanes.get(p.participantId) : POSITIONS[p.teamPosition]) === lane);
    if (found.length !== 2 || found[0].teamId === found[1].teamId) return [];
    const players = found.sort((x, y) => championIdOf(x.championName).localeCompare(championIdOf(y.championName))) as Pair<MatchParticipant>;
    const champions = players.map((p) => championIdOf(p.championName)) as Pair<string>;
    return champions[0] === champions[1] ? [] : [{ lane, players, champions }];
  });
}

/** Reads one Lane of a match into what the app keeps. Without a timeline there are no gaps and no sheet. */
export function readLane(match: MatchData, meeting: LaneMeeting, timeline?: TimelineData): LaneGame {
  const { info } = match;
  const game: LaneGame = {
    ...meeting,
    matchId: match.metadata.matchId,
    patch: patchOf(match),
    date: new Date(info.gameStartTimestamp ?? info.gameCreation).toISOString().slice(0, 10),
    minutes: Math.floor(info.gameDuration / 60),
    winner: meeting.players[0].win ? 0 : 1,
  };
  if (!timeline?.info.frames.length) return game;

  const ids = meeting.players.map((p) => p.participantId) as Pair<number>;
  const both = <T>(read: (id: number, side: 0 | 1) => T): Pair<T> => [read(ids[0], 0), read(ids[1], 1)];
  const byId = new Map(info.participants.map((p) => [p.participantId, p]));
  const championOf = (id: number) => championIdOf(byId.get(id)!.championName);
  // The last frame is the moment the game ended, not a full minute.
  const frames = timeline.info.frames.slice(0, game.minutes + 1);
  const events = timeline.info.frames.flatMap((f) => f.events).sort((x, y) => x.timestamp - y.timestamp);
  const second = (e: TimelineEvent) => Math.round(e.timestamp / 1000);
  const csOf = (f: Frame, id: number) => f.participantFrames[id].minionsKilled + f.participantFrames[id].jungleMinionsKilled;

  const bought: Pair<[number, number][]> = [[], []];
  const sold: Pair<[number, number][]> = [[], []];
  const dropLast = (list: [number, number][], item: number) => {
    const at = list.findLastIndex(([, id]) => id === item);
    if (at >= 0) list.splice(at, 1);
  };
  for (const e of events) {
    const side = ids.indexOf(e.participantId ?? -1);
    if (side < 0) continue;
    if (e.type === "ITEM_PURCHASED") bought[side].push([second(e), e.itemId!]);
    if (e.type === "ITEM_SOLD") sold[side].push([second(e), e.itemId!]);
    // An undo names the item that went back: `beforeId` for a purchase, `afterId` for a sale.
    if (e.type === "ITEM_UNDO") {
      if (e.beforeId) dropLast(bought[side], e.beforeId);
      if (e.afterId) dropLast(sold[side], e.afterId);
    }
  }

  const team = meeting.players[0].teamId;
  const sheet: GameSheet = {
    teams: both((id, side) => [
      meeting.champions[side],
      ...info.participants.filter((p) => p.teamId === byId.get(id)!.teamId && p.participantId !== id).map((p) => championIdOf(p.championName)),
    ]),
    gold: both((id) => frames.map((f) => f.participantFrames[id].totalGold)),
    cs: both((id) => frames.map((f) => csOf(f, id))),
    xp: both((id) => frames.map((f) => f.participantFrames[id].xp)),
    teamGold: frames.map((f) =>
      info.participants.reduce((sum, p) => sum + (p.teamId === team ? 1 : -1) * f.participantFrames[p.participantId].totalGold, 0),
    ),
    levels: both((id) => events.filter((e) => e.type === "LEVEL_UP" && e.participantId === id && e.level! > 1).map(second)),
    bought,
    sold,
    skills: both((id) => events.filter((e) => e.type === "SKILL_LEVEL_UP" && e.participantId === id).map((e) => e.skillSlot!)),
    kills: events
      .filter((e) => e.type === "CHAMPION_KILL" && [e.killerId, e.victimId, ...(e.assistingParticipantIds ?? [])].some((id) => ids.includes(id!)))
      .map((e) => [second(e), e.killerId ? championOf(e.killerId) : null, championOf(e.victimId!), (e.assistingParticipantIds ?? []).map(championOf)]),
    runes: both((id) => byId.get(id)!.perks?.styles.flatMap((s) => s.selections.map((x) => x.perk)) ?? []),
    spells: both((id) => [byId.get(id)!.summoner1Id, byId.get(id)!.summoner2Id]),
  };
  const minute = Math.min(GAP_MINUTE, frames.length - 1);
  const gap = ([a, b]: Pair<number[]>) => a[minute] - b[minute];
  return { ...game, sheet, gaps: { gold: gap(sheet.gold), cs: gap(sheet.cs), xp: gap(sheet.xp), minute } };
}
