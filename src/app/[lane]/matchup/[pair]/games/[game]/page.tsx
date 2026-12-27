import Link from "next/link";
import { notFound } from "next/navigation";
import { loadKnowledgeBase } from "@/content";
import { contentDir } from "@/content/config";
import { openGames, SERVERS } from "@/games";
import { gameNotes } from "@/user-data";
import { EtherealScene } from "@/ui/EtherealScene";
import { GameSheet } from "@/ui/GameSheet";
import { TIERS } from "@/ui/GameTable";
import { playerName } from "@/ui/format";
import { Tint } from "@/ui/Tint";
import { saveGameNoteAction } from "../../actions";

export const dynamic = "force-dynamic";

/** One collected game, on its own page (D28.10, D28.11). */
export default async function GamePage({ params, searchParams }: { params: Promise<{ lane: string; pair: string; game: string }>; searchParams: Promise<{ as?: string; concept?: string }> }) {
  const { lane, pair, game: id } = await params;
  const { as, concept: conceptId } = await searchParams;
  if (lane !== "mid" && lane !== "bot") notFound();
  const { kb } = loadKnowledgeBase(contentDir());
  const sides = pair.split("--");
  const youId = as && sides.includes(as) ? as : sides[0];
  const opponentId = sides.find((s) => s !== youId);
  const game = openGames(contentDir()).game(id, lane, youId);
  if (!opponentId || !game || (game.sheet && game.sheet.teams[1][0] !== opponentId)) notFound();
  const [you, opponent] = [kb.champion(youId), kb.champion(opponentId)];
  const note = gameNotes(contentDir()).find((n) => n.game === id && n.lane === lane);
  const base = `/${lane}/matchup/${pair}/games`;
  const { pro } = game;
  // A game attached to a General Concept can be of champions the user doesn't play: it has no list to go back to.
  const concept = kb.concepts().find((c) => c.id === conceptId);
  const studied = kb.focusChampions(lane).some((c) => sides.includes(c.id));
  const from = concept ? `&concept=${concept.id}` : "";

  const facts = [
    pro ? pro.tournament : game.playedAs ? `Your game as ${kb.champion(game.playedAs).name}` : [SERVERS.find((s) => s.id === game.server)?.name, game.tier && `${game.exactTier ? "" : "~ "}${TIERS[game.tier]}`, game.lp !== undefined && `${game.lp.toLocaleString("en-US")} LP`].filter(Boolean).join(" · "),
    `Patch ${game.patch}`,
    game.date,
    `${game.minutes} minutes`,
    `${you.name} ${game.won ? "won" : "lost"} the game`,
  ].filter(Boolean);

  return (
    <Tint image={you.splash} className="relative">
      <EtherealScene image={you.splash} opponent={opponent.splash} focus="75% 22%" />
      <div className="legible mx-auto max-w-7xl px-10 pt-14 pb-24">
        <h1 className="reveal text-4xl font-light uppercase tracking-[0.2em] text-ink md:text-5xl">
          {you.name} <span className="text-blush-400">vs</span> {opponent.name}
        </h1>
        {pro && (
          <p className="reveal mt-3 text-xl text-ink">
            {playerName(pro.players[0])} <span className="text-ink-faint">({pro.teams[0]})</span> vs {playerName(pro.players[1])} <span className="text-ink-faint">({pro.teams[1]})</span>
          </p>
        )}
        <p className="reveal mt-3 text-ink-muted">{facts.join(" · ")}</p>
        <p className="reveal mt-6 flex flex-wrap gap-3">
          {concept && <Link href={`/concepts/${concept.id}`} className="glass-pill">← {concept.name}</Link>}
          {studied && <Link href={`${base}?as=${you.id}`} className="glass-pill">← All games</Link>}
          {game.playedAs && game.sheet && <Link href={`${base}/${id}/compare`} className="glass-pill">Compare with a reference game</Link>}
          <Link href={`${base}/${id}?as=${opponent.id}${from}`} className="glass-pill">See it as {opponent.name} ⇄</Link>
          {pro?.videoUrl && <a href={pro.videoUrl} target="_blank" rel="noreferrer" className="glass-pill">Watch the game ↗</a>}
          {pro && <a href={pro.pageUrl} target="_blank" rel="noreferrer" className="glass-pill">Leaguepedia ↗</a>}
        </p>

        <form action={saveGameNoteAction} className="mt-10 max-w-3xl">
          <input type="hidden" name="game" value={id} />
          <input type="hidden" name="matchup" value={`${lane}/${pair}`} />
          <input type="hidden" name="date" value={game.date} />
          <label className="sheet__title" htmlFor="game-note">What decided it?</label>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <textarea id="game-note" key={note?.text} name="text" rows={2} defaultValue={note?.text} placeholder="The moment the lane was won or lost, and why." className="field min-w-64 flex-1" />
            <button type="submit" className="glass-pill">Save note</button>
          </div>
          {note && <p className="mt-1 text-xs text-ink-faint">Saved {note.updatedAt}. Empty it and save to delete.</p>}
        </form>

        {game.sheet ? (
          <GameSheet sheet={game.sheet} names={{ champion: (c) => kb.champion(c).name, item: kb.itemName, rune: kb.runeName, spell: kb.spellName }} />
        ) : (
          <p className="mt-10 max-w-2xl text-ink-muted">
            No minute-by-minute data has been collected for this game, so there are no gaps, timings or builds here. Some tournaments don&apos;t publish it; for the others, a later collecting run can still add it.
          </p>
        )}
      </div>
    </Tint>
  );
}
