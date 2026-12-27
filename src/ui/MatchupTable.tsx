"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { MatchupSummary } from "@/content";
import type { OpponentDifficulty } from "@/games";

export type Difficulties = Record<string, OpponentDifficulty>;

type Column = { id: string; label: string; value: (m: MatchupSummary, difficulties: Difficulties) => string | number | undefined };

/** Sorted by the exact win rate, hardest last like the Verdict. */
const winRateOf = (d?: OpponentDifficulty) => (d && "winRate" in d ? -d.winRate : undefined);

const COLUMNS: Column[] = [
  { id: "opponent", label: "Opponent", value: (m) => m.opponent.name },
  { id: "archetype", label: "Archetype", value: (m) => m.opponentArchetype },
  { id: "verdict", label: "Your verdict", value: (m) => m.verdict },
  { id: "statistical", label: "Statistical", value: (m, d) => winRateOf(d[m.opponent.id]) },
  { id: "insights", label: "Insights", value: (m) => m.insights },
];

/** The Focus Champion's Matchups, sortable by every column (FR-029). Empty values sort last. */
export function MatchupTable({ matchups, focus, difficulties }: { matchups: MatchupSummary[]; focus: string; difficulties: Difficulties }) {
  const router = useRouter();
  const [sort, setSort] = useState<{ column: string; descending: boolean }>({ column: "opponent", descending: false });
  const rows = useMemo(() => {
    const column = COLUMNS.find((c) => c.id === sort.column)!;
    return [...matchups].sort((a, b) => {
      const x = column.value(a, difficulties);
      const y = column.value(b, difficulties);
      if (x === undefined) return 1;
      if (y === undefined) return -1;
      const order = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return sort.descending ? -order : order;
    });
  }, [matchups, sort, difficulties]);

  return (
    <table className="matchup-table w-full text-left">
      <thead>
        <tr>
          {COLUMNS.map((c) => (
            <th key={c.id} aria-sort={sort.column === c.id ? (sort.descending ? "descending" : "ascending") : "none"}>
              <button
                type="button"
                onClick={() => setSort((s) => ({ column: c.id, descending: s.column === c.id ? !s.descending : false }))}
                className="uppercase tracking-[0.2em] hover:text-ink"
              >
                {c.label}
                {sort.column === c.id && <span aria-hidden="true">{sort.descending ? " ↓" : " ↑"}</span>}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((m) => {
          const href = `/${m.key.replace("/", "/matchup/")}?as=${focus}`;
          return (
          <tr key={m.key} onClick={() => router.push(href)} className="cursor-pointer">
            <td>
              <Link href={href} onClick={(event) => event.stopPropagation()} className="flex items-center gap-3 text-ink hover:text-blush-300">
                {m.opponent.icon ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local Catalog file
                  <img src={m.opponent.icon} alt="" className="size-8 rounded-full" />
                ) : (
                  <span className="size-8 rounded-full bg-stone-600" />
                )}
                vs {m.opponent.name}
              </Link>
            </td>
            <td>{m.opponentArchetype ?? "—"}</td>
            <td className={m.verdict ? "text-blush-300" : ""}>{m.verdict ? `${m.verdict} / 5` : "—"}</td>
            <td className="tabular-nums"><Statistical value={difficulties[m.opponent.id]} /></td>
            <td className="tabular-nums">{m.insights}</td>
          </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Statistical({ value }: { value?: OpponentDifficulty }) {
  if (!value) return <span className="text-ink-faint">no games yet</span>;
  if ("insufficient" in value) return <span className="text-xs text-ink-faint">insufficient data ({value.games} games)</span>;
  return (
    <>
      <span className="text-lavender-200">{value.difficulty} / 5</span>
      <span className="block text-xs text-ink-faint">{(value.winRate * 100).toFixed(1)}% of {value.games.toLocaleString("en-US")} games, {value.patches}</span>
    </>
  );
}
