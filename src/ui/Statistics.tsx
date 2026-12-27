import type { Figure, MatchupStatistics } from "@/games";
import { signed } from "@/ui/format";

const percent = (n: number) => `${(n * 100).toFixed(1)}%`;
const games = (n: number) => `${n.toLocaleString("en-US")} game${n === 1 ? "" : "s"}`;

/** The short version, on the Matchup page: win rate and Statistical Difficulty (FR-032). */
export function OwnStatistics({ statistics, you }: { statistics: MatchupStatistics; you: string }) {
  const { winRate, difficulty, patches } = statistics;
  return (
    <div>
      <p className="text-[0.82rem] uppercase tracking-[0.3em] text-ink-faint">Own statistics</p>
      {"value" in winRate ? (
        <>
          <p className="mt-3 text-lg text-ink">
            {you} wins {percent(winRate.value)} · difficulty {difficulty} / 5
          </p>
          <p className="mt-1 text-sm text-ink-muted">{games(winRate.games)} · Emerald and above · Patch {patches}</p>
        </>
      ) : (
        <p className="mt-3 text-lg italic text-ink-muted">insufficient data ({games(winRate.games)})</p>
      )}
    </div>
  );
}

/** Every figure we work out ourselves, each with its own number of games (FR-027, FR-028). */
export function StatisticsPanel({ statistics, you, opponent }: { statistics: MatchupStatistics; you: string; opponent: string }) {
  const { winRate, margin, difficulty, gaps, byLength, patches } = statistics;
  return (
    <div className="space-y-10">
      <div>
        {"value" in winRate ? (
          <>
            <p className="text-5xl font-light tabular-nums text-ink">{percent(winRate.value)}</p>
            <p className="mt-2 text-ink-muted">
              {you} wins against {opponent} · Statistical difficulty <span className="text-lavender-200">{difficulty} / 5</span>
            </p>
            <p className="mt-1 text-sm text-ink-faint">
              {games(winRate.games)} · Patch {patches} · give or take {(margin! * 100).toFixed(1)} points: with more games it gets sharper.
            </p>
          </>
        ) : (
          <>
            <p className="text-2xl font-light italic text-ink-muted">insufficient data ({games(winRate.games)})</p>
            <p className="mt-2 max-w-xl text-sm text-ink-faint">
              Figures appear from 100 games on. Run <code className="text-ink">npm run games:collect</code> to add more.
            </p>
          </>
        )}
      </div>
      <div className="grid gap-10 md:grid-cols-2">
        <Figures
          label="Average gap at 15 minutes"
          rows={[
            { label: "Gold", figure: gaps.gold, show: (n) => signed(Math.round(n)) },
            { label: "CS", figure: gaps.cs, show: (n) => signed(Number(n.toFixed(1))) },
            { label: "XP", figure: gaps.xp, show: (n) => signed(Math.round(n)) },
          ]}
        />
        <Figures label="Win rate by game length" rows={byLength.map((l) => ({ label: l.label, figure: l.winRate, show: percent }))} />
      </div>
    </div>
  );
}

function Figures({ label, rows }: { label: string; rows: { label: string; figure: Figure; show: (n: number) => string }[] }) {
  return (
    <table className="matchup-table w-full text-left tabular-nums" aria-label={label}>
      <thead>
        <tr><th scope="col" colSpan={2}>{label}</th><th scope="col" className="!text-right">Games</th></tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row">{r.label}</th>
            <td className={"value" in r.figure ? "!text-ink" : "text-sm italic !text-ink-faint"}>{"value" in r.figure ? r.show(r.figure.value) : "insufficient data"}</td>
            <td className="text-right">{r.figure.games.toLocaleString("en-US")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
