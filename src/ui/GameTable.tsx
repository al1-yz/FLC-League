import Link from "next/link";
import { GAP_MINUTE, SERVERS, STOMP_LIMITS, type GameRow, type Gaps, type ProRow } from "@/games";
import { playerName, signed } from "@/ui/format";

const GAPS = [
  { id: "gold", label: "Gold" },
  { id: "cs", label: "CS" },
  { id: "xp", label: "XP" },
] as const;

export const TIERS = { CHALLENGER: "Challenger", GRANDMASTER: "Grandmaster", MASTER: "Master", DIAMOND: "Diamond", EMERALD: "Emerald" };

/** Collected games of a Matchup, from the side of `you`. Gaps that passed a Stomp limit stand out. */
export function GameTable({ label, games, you, nameOf, href, noteOf }: { label: string; games: GameRow[]; you: string; nameOf: (id: string) => string; href: (id: string) => string; noteOf: (id: string) => string | undefined }) {
  return (
    <div className="overflow-x-auto">
      <table className="matchup-table w-full text-left tabular-nums" aria-label={label}>
        <thead>
          <tr>
            <th scope="col">{you}</th>
            {GAPS.map((g) => (
              <th key={g.id} scope="col" className="!text-right">{g.label} at {GAP_MINUTE}</th>
            ))}
            <th scope="col">Rank</th>
            <th scope="col">Server</th>
            <th scope="col">Patch</th>
            <th scope="col">Played</th>
          </tr>
        </thead>
        <tbody>
          {games.map((g) => (
            <tr key={g.id}>
              <td className="!text-ink">
                <GameLink href={href(g.id)} won={g.won} />
                {g.minute !== undefined && <span className="block text-xs text-ink-faint">ended early, gaps at {g.minute} min</span>}
                <Note text={noteOf(g.id)} />
              </td>
              <GapCells gaps={g.gaps} />
              <td>
                {g.playedAs ? (
                  <span className="text-lavender-200">Your game<span className="block text-xs text-ink-faint">you played {nameOf(g.playedAs)}</span></span>
                ) : (
                  g.tier && `${g.exactTier ? "" : "~ "}${TIERS[g.tier]}`
                )}
                {g.lp !== undefined && g.lpOf && (
                  <span className="block text-xs text-ink-faint">{g.lp.toLocaleString("en-US")} LP · {nameOf(g.lpOf)}</span>
                )}
              </td>
              <td>{SERVERS.find((s) => s.id === g.server)?.name}</td>
              <td>{g.patch}</td>
              <td className="whitespace-nowrap">{g.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Pro games of a Matchup. The first player named is the one on the viewed champion. */
export function ProTable({ label, games, you, opponent, href, noteOf }: { label: string; games: ProRow[]; you: string; opponent: string; href: (id: string) => string; noteOf: (id: string) => string | undefined }) {
  return (
    <div className="overflow-x-auto">
      <table className="matchup-table w-full text-left tabular-nums" aria-label={label}>
        <thead>
          <tr>
            <th scope="col">{you}</th>
            <th scope="col">Players</th>
            {GAPS.map((g) => (
              <th key={g.id} scope="col" className="!text-right">{g.label} at {GAP_MINUTE}</th>
            ))}
            <th scope="col">Tournament</th>
            <th scope="col">Patch</th>
            <th scope="col">Played</th>
            <th scope="col">Video</th>
          </tr>
        </thead>
        <tbody>
          {games.map((g) => (
            <tr key={g.id}>
              <td className="!text-ink">
                <GameLink href={href(g.id)} won={g.won} />
                {g.minute !== undefined && <span className="block text-xs text-ink-faint">ended early, gaps at {g.minute} min</span>}
                <Note text={noteOf(g.id)} />
              </td>
              <td>
                <span className="text-ink">{playerName(g.players[0])}</span> vs {playerName(g.players[1])}
                <span className="block text-xs text-ink-faint">{you} · {g.teams[0]} vs {opponent} · {g.teams[1]}</span>
              </td>
              <GapCells gaps={g.gaps} />
              <td>
                <a href={g.pageUrl} target="_blank" rel="noreferrer" className="hover:text-ink">{g.tournament}</a>
              </td>
              <td>{g.patch}</td>
              <td className="whitespace-nowrap">{g.date}</td>
              <td>{g.videoUrl && <a href={g.videoUrl} target="_blank" rel="noreferrer" className="text-blush-300 hover:text-ink">Watch ↗</a>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Gaps that passed a Stomp limit stand out. */
function GapCells({ gaps }: { gaps?: Gaps }) {
  if (!gaps) return <td colSpan={3} className="text-right text-xs !text-ink-faint">no minute data</td>;
  return GAPS.map(({ id }) => (
    <td key={id} className={`text-right ${Math.abs(gaps[id]) >= STOMP_LIMITS[id] ? "!text-blush-300" : ""}`}>{signed(gaps[id])}</td>
  ));
}

const GameLink = ({ href, won }: { href: string; won: boolean }) => (
  <Link href={href} className="underline decoration-ink-faint/50 underline-offset-4 hover:text-blush-300">{won ? "Won the game" : "Lost the game"}</Link>
);
const Note = ({ text }: { text?: string }) => (text ? <span className="mt-1 block max-w-xs text-xs italic text-lavender-200">{text}</span> : null);
