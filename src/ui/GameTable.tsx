import { GAP_MINUTE, SERVERS, STOMP_LIMITS, type GameRow } from "@/games";

const GAPS = [
  { id: "gold", label: "Gold" },
  { id: "cs", label: "CS" },
  { id: "xp", label: "XP" },
] as const;

const signed = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toLocaleString("en-US");
const TIERS = { CHALLENGER: "Challenger", GRANDMASTER: "Grandmaster", MASTER: "Master", DIAMOND: "Diamond", EMERALD: "Emerald" };

/** Collected games of a Matchup, from the side of `you`. Gaps that passed a Stomp limit stand out. */
export function GameTable({ label, games, you, nameOf }: { label: string; games: GameRow[]; you: string; nameOf: (id: string) => string }) {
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
                {g.won ? "Won the game" : "Lost the game"}
                {g.minute !== undefined && <span className="block text-xs text-ink-faint">ended early, gaps at {g.minute} min</span>}
              </td>
              {GAPS.map(({ id }) => (
                <td key={id} className={`text-right ${Math.abs(g.gaps[id]) >= STOMP_LIMITS[id] ? "!text-blush-300" : ""}`}>{signed(g.gaps[id])}</td>
              ))}
              <td>
                {g.exactTier ? "" : "~ "}
                {TIERS[g.tier]}
                {g.lp !== undefined && g.lpOf && (
                  <span className="block text-xs text-ink-faint">{g.lp.toLocaleString("en-US")} LP · {nameOf(g.lpOf)}</span>
                )}
              </td>
              <td>{SERVERS.find((s) => s.id === g.server)?.name}</td>
              <td>{g.patch}</td>
              <td>{g.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
