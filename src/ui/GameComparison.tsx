import type { GameSheet } from "@/games";
import { CompareChart } from "@/ui/CompareChart";
import { signed } from "@/ui/format";
import { clock, firstBackOf, KEY_LEVELS, LANING, Timeline, visits, type Names } from "@/ui/GameSheet";

type Side = { label: string; sheet: GameSheet };

/** The studied champion in two games of the same Matchup; both sheets have it first (FR-026). */
export function GameComparison({ mine, reference, names }: { mine: Side; reference: Side; names: Names }) {
  const both = [mine, reference] as const;
  const lines = (read: (s: GameSheet) => number[]) => [
    { label: mine.label, values: read(mine.sheet) },
    { label: reference.label, values: read(reference.sheet) },
  ] as [{ label: string; values: number[] }, { label: string; values: number[] }];
  const shops = both.map((g) => visits(g.sheet.bought[0]));
  const time = (s?: number) => (s === undefined ? "–" : clock(s));
  const gapAt = (minute: number, pair: [number[], number[]]) => (minute < pair[0].length ? signed(pair[0][minute] - pair[1][minute]) : "ended");
  const rows = [
    ...KEY_LEVELS.map((level) => ({ label: `Level ${level}`, values: both.map((g) => time(g.sheet.levels[0][level - 2])) })),
    { label: "First back or death", values: shops.map((s) => time(firstBackOf(s))) },
    { label: "Gold ahead of the opponent at 10", values: both.map((g) => gapAt(10, g.sheet.gold)) },
    { label: "Gold ahead of the opponent at 15", values: both.map((g) => gapAt(15, g.sheet.gold)) },
    { label: "Runes", values: both.map((g) => g.sheet.runes[0].map(names.rune).join(", ") || "–") },
    { label: "Summoner spells", values: both.map((g) => g.sheet.spells[0].map(names.spell).join(", ")) },
    { label: "First 11 skill points", values: both.map((g) => g.sheet.skills[0].slice(0, 11).map((k) => "QWER"[k - 1]).join(" ") || "–") },
  ];
  return (
    <>
      <section aria-label="Both games per minute" className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
        <CompareChart title="Gold" lines={lines((s) => s.gold[0])} />
        <CompareChart title="CS" lines={lines((s) => s.cs[0])} />
        <CompareChart title="XP" lines={lines((s) => s.xp[0])} />
      </section>
      <section className="mt-12 overflow-x-auto">
        <table className="matchup-table w-full text-left tabular-nums" aria-label="Timings and setup in both games">
          <thead><tr><td className="w-56" /><th scope="col" className="w-2/5">{mine.label}</th><th scope="col">{reference.label}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}><th scope="row">{r.label}</th>{r.values.map((v, i) => <td key={i} className={i ? "" : "!text-ink"}>{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </section>
      <div className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
        {both.map((g, i) => {
          const items = shops[i].map((v): [number, string] => [v.at, v.items.map(names.item).join(", ")]);
          return (
            <section key={g.label} aria-label={`${g.label} purchases`}>
              <h2 className="sheet__title">{g.label} bought</h2>
              <Timeline early={items.filter(([at]) => at <= LANING)} late={items.filter(([at]) => at > LANING)} none="Nothing." />
            </section>
          );
        })}
      </div>
    </>
  );
}
