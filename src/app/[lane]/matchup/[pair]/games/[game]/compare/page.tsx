import Link from "next/link";
import { notFound } from "next/navigation";
import { loadKnowledgeBase } from "@/content";
import { contentDir } from "@/content/config";
import { openGames } from "@/games";
import { EtherealScene } from "@/ui/EtherealScene";
import { playerName } from "@/ui/format";
import { GameComparison } from "@/ui/GameComparison";
import { Tint } from "@/ui/Tint";

export const dynamic = "force-dynamic";

/** One of the user's games next to a pro or Challenger game of the same Matchup and champion (FR-026). */
export default async function ComparePage({ params, searchParams }: { params: Promise<{ lane: string; pair: string; game: string }>; searchParams: Promise<{ with?: string }> }) {
  const { lane, pair, game: id } = await params;
  const { with: chosen } = await searchParams;
  if (lane !== "mid" && lane !== "bot") notFound();
  const { kb } = loadKnowledgeBase(contentDir());
  const games = openGames(contentDir());
  const sides = pair.split("--");
  const playedAs = games.game(id, lane, sides[0])?.playedAs;
  const mine = playedAs && sides.includes(playedAs) ? games.game(id, lane, playedAs) : undefined;
  if (!playedAs || !mine?.sheet) notFound();
  const you = kb.champion(playedAs);
  const opponent = kb.champion(sides.find((s) => s !== playedAs)!);

  const since = new Date();
  since.setFullYear(since.getFullYear() - 1);
  const pro = games.pro(`${lane}/${pair}`, playedAs, { groups: kb.referencePlayers(lane), since: since.toISOString().slice(0, 10) });
  const choices = [
    ...[...pro.reference, ...pro.others].filter((g) => g.gaps).map((g) => ({ id: g.id, label: `${playerName(g.players[0])}, ${g.tournament}`, date: g.date, won: g.won })),
    ...games.challenger(`${lane}/${pair}`, playedAs).games.map((g) => ({ id: g.id, label: `Challenger${g.lp === undefined ? "" : `, ${g.lp.toLocaleString("en-US")} LP`}`, date: g.date, won: g.won })),
  ];
  const picked = choices.find((c) => c.id === chosen) ?? choices[0];
  const reference = picked && games.game(picked.id, lane, playedAs)?.sheet;
  const base = `/${lane}/matchup/${pair}/games/${id}`;

  return (
    <Tint image={you.splash} className="relative">
      <EtherealScene image={you.splash} opponent={opponent.splash} focus="75% 22%" />
      <div className="legible mx-auto max-w-7xl px-10 pt-14 pb-24">
        <p className="reveal text-[0.85rem] uppercase tracking-[0.4em] text-ink-muted">Compare</p>
        <h1 className="reveal mt-3 text-4xl font-light uppercase tracking-[0.2em] text-ink md:text-5xl">
          {you.name} <span className="text-blush-400">vs</span> {opponent.name}
        </h1>
        <p className="reveal mt-3 text-ink-muted">Your game of {mine.date}, which you {mine.won ? "won" : "lost"}{picked && `, next to ${picked.label}, ${picked.date}, ${picked.won ? "won" : "lost"}`}.</p>
        <p className="reveal mt-6"><Link href={`${base}?as=${playedAs}`} className="glass-pill">← Your game</Link></p>

        {choices.length > 1 && (
          <form className="mt-8 flex flex-wrap items-center gap-2">
            <label htmlFor="with" className="text-sm text-ink-faint">Compare with</label>
            <select id="with" name="with" key={picked.id} defaultValue={picked.id} className="field max-w-full">
              {choices.map((c) => <option key={c.id} value={c.id}>{c.label}, {c.date}, {c.won ? "won" : "lost"}</option>)}
            </select>
            <button type="submit" className="glass-pill">Show</button>
          </form>
        )}
        {picked && reference ? (
          <GameComparison
            mine={{ label: "You", sheet: mine.sheet }}
            reference={{ label: picked.label, sheet: reference }}
            names={{ champion: (c) => kb.champion(c).name, item: kb.itemName, rune: kb.runeName, spell: kb.spellName }}
          />
        ) : (
          <p className="mt-10 max-w-2xl text-ink-muted">No pro or Challenger game with minute-by-minute data has been collected for this Matchup yet. Run <code className="text-ink">npm run games:collect</code> to look for more.</p>
        )}
      </div>
    </Tint>
  );
}
