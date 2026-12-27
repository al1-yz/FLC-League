import type { GameSheet as Sheet } from "@/games";
import { signed } from "@/ui/format";
import { GapChart } from "@/ui/GapChart";

export type Names = { champion: (id: string) => string; item: (id: number) => string; rune: (id: number) => string; spell: (id: number) => string };

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
export const KEY_LEVELS = [2, 3, 6, 11];
/** Purchases before this are the starting items. */
const START = 90;
/** Purchases closer together than this were one visit to the shop. */
const VISIT = 45;
/** The laning phase; later purchases and kills are folded away. */
export const LANING = 15 * 60;

/** Purchases grouped into visits to the shop, the starting items first. */
export function visits(bought: [number, number][]) {
  const list: { at: number; items: number[] }[] = [];
  let latest = -Infinity;
  for (const [at, item] of bought) {
    if (list.length && (at < START || at - latest <= VISIT)) list[list.length - 1].items.push(item);
    else list.push({ at, items: [item] });
    latest = at;
  }
  return list;
}

/** When a laner first shopped after the start: a recall or a death. */
export const firstBackOf = (list: ReturnType<typeof visits>) => list.find((v) => v.at >= START)?.at;

/** Everything kept about one Lane of one game; `sheet` has the viewed champion first (D28.11). */
export function GameSheet({ sheet, names }: { sheet: Sheet; names: Names }) {
  const [you, opponent] = [names.champion(sheet.teams[0][0]), names.champion(sheet.teams[1][0])];
  const gap = ([a, b]: [number[], number[]]) => a.map((v, i) => v - b[i]);
  const gold = gap(sheet.gold);
  const cs = gap(sheet.cs);
  const xp = gap(sheet.xp);
  const shops = sheet.bought.map(visits);
  const firstBack = shops.map(firstBackOf);
  const both = (read: (side: 0 | 1) => string) => [read(0), read(1)];
  const time = (s?: number) => (s === undefined ? "–" : clock(s));

  const rows = [
    ...KEY_LEVELS.map((level) => ({ label: `Level ${level}`, values: both((s) => time(sheet.levels[s][level - 2])) })),
    { label: "First back or death", values: firstBack.map(time) },
    { label: "Runes", values: both((s) => sheet.runes[s].map(names.rune).join(", ") || "–") },
    { label: "Summoner spells", values: both((s) => sheet.spells[s].map(names.spell).join(", ")) },
    { label: "First 11 skill points", values: both((s) => sheet.skills[s].slice(0, 11).map((k) => "QWER"[k - 1]).join(" ") || "–") },
    { label: "Team", values: both((s) => sheet.teams[s].slice(1).map(names.champion).join(", ")) },
  ];
  const early = sheet.kills.filter(([at]) => at <= LANING);
  const late = sheet.kills.filter(([at]) => at > LANING);

  return (
    <>
      <section aria-label="Gaps per minute" className="mt-10">
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-3">
          <GapChart title="Gold" gaps={gold} you={you} opponent={opponent} />
          <GapChart title="CS" gaps={cs} you={you} opponent={opponent} />
          <GapChart title="XP" gaps={xp} you={you} opponent={opponent} />
        </div>
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-ink-faint hover:text-lavender-200">As a table</summary>
          <table className="matchup-table mt-3 w-full max-w-2xl text-right tabular-nums" aria-label="Gaps per minute">
            <thead><tr><th scope="col">Minute</th><th scope="col">Gold</th><th scope="col">CS</th><th scope="col">XP</th><th scope="col">Team gold</th></tr></thead>
            <tbody>
              {gold.map((g, m) => (
                <tr key={m}><td>{m}</td><td>{signed(g)}</td><td>{signed(cs[m])}</td><td>{signed(xp[m])}</td><td>{signed(sheet.teamGold[m])}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <section aria-label="Timings and setup" className="mt-12 overflow-x-auto">
        <table className="matchup-table w-full text-left tabular-nums" aria-label="Timings and setup">
          <thead><tr><td className="w-48" /><th scope="col" className="w-2/5">{you}</th><th scope="col">{opponent}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}><th scope="row">{r.label}</th>{r.values.map((v, i) => <td key={i} className={i ? "" : "!text-ink"}>{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-3">
        {shops.map((list, side) => (
          <section key={side} aria-label={`${side ? opponent : you} purchases`}>
            <h2 className="sheet__title">{side ? opponent : you} bought</h2>
            <Timeline
              early={list.filter((v) => v.at <= LANING).map((v) => [v.at, v.items.map(names.item).join(", ")])}
              late={list.filter((v) => v.at > LANING).map((v) => [v.at, v.items.map(names.item).join(", ")])}
              none="Nothing."
            />
          </section>
        ))}
        <section aria-label="Kills in the lane">
          <h2 className="sheet__title">Kills they took part in</h2>
          <Timeline early={early.map((k) => [k[0], killText(k, names)])} late={late.map((k) => [k[0], killText(k, names)])} none="None before 15:00." />
        </section>
      </div>
    </>
  );
}

function killText([, killer, victim, assists]: Sheet["kills"][number], names: Names) {
  const help = assists.length ? ` (with ${assists.map(names.champion).join(", ")})` : "";
  return `${killer ? names.champion(killer) : "A tower or minion"} killed ${names.champion(victim)}${help}`;
}

export function Timeline({ early, late, none }: { early: [number, string][]; late: [number, string][]; none: string }) {
  const list = (items: [number, string][]) => (
    <ul className="space-y-2 text-sm">
      {items.map(([at, text], i) => (
        <li key={i} className="flex gap-3"><span className="w-11 shrink-0 text-right tabular-nums text-ink-faint">{clock(at)}</span><span className="text-ink-muted">{text}</span></li>
      ))}
    </ul>
  );
  return (
    <>
      {early.length ? list(early) : <p className="text-sm text-ink-faint">{none}</p>}
      {late.length > 0 && (
        <details className="mt-3">
          <summary className="mb-2 cursor-pointer text-sm text-ink-faint hover:text-lavender-200">After 15:00 ({late.length})</summary>
          {list(late)}
        </details>
      )}
    </>
  );
}
