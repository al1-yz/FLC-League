import Link from "next/link";
import { notFound } from "next/navigation";
import { loadKnowledgeBase, type ArchetypeMatchupView } from "@/content";
import { contentDir } from "@/content/config";
import { openGames } from "@/games";
import { EtherealScene } from "@/ui/EtherealScene";
import { CoachNotes } from "@/ui/CoachNote";

export const dynamic = "force-dynamic";

/** One Archetype Matchup (FR-034): written principles, champions per Archetype, related Matchups. */
export default async function ArchetypeMatchupPage({ params }: { params: Promise<{ lane: string; pair: string }> }) {
  const { lane, pair } = await params;
  const { kb } = loadKnowledgeBase(contentDir());
  let view: ArchetypeMatchupView;
  try {
    view = kb.archetypeMatchup(`${lane}/${pair}`);
  } catch {
    notFound();
  }
  const [a, b] = view.archetypes;
  const [ours, theirs] = view.archetypes.map((x) => x.champions.map((c) => c.id));
  const figure = openGames(contentDir()).winRateBetween(view.lane, ours, theirs);

  return (
    <div className="legible relative">
      <EtherealScene />
      <div className="mx-auto max-w-6xl px-10 pt-16 pb-24">
        <p className="text-[0.85rem] uppercase tracking-[0.4em] text-ink-muted">
          {view.lane === "mid" ? "Mid lane" : "Bot lane"} · Archetype Matchup
        </p>
        <h1 className="mt-4 text-6xl font-light uppercase tracking-[0.18em] text-ink">
          {a.name} <span className="text-blush-400">vs</span> {b.name}
        </h1>

        <div className="mt-14 grid gap-16 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section aria-labelledby="principles-title">
            <h2 id="principles-title" className="sheet__title">Principles</h2>
            <CoachNotes insights={view.insights} empty="Awaiting coach notes." />
          </section>

          <div className="space-y-12">
            {view.archetypes.map((archetype) => (
              <section key={archetype.id} aria-label={archetype.name}>
                <h2 className="sheet__title">{archetype.name}</h2>
                {archetype.champions.length ? (
                  <ul className="flex flex-wrap gap-2">
                    {archetype.champions.map((c) => (
                      <li key={c.id}>
                        <Link href={`/opponents/${c.id}`} className="glass-pill">{c.name}</Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm italic text-ink-faint">No champion classified here yet.</p>
                )}
              </section>
            ))}
            <section aria-labelledby="computed-title">
              <h2 id="computed-title" className="sheet__title">Computed figures</h2>
              {"winRate" in figure ? (
                <>
                  <p className="text-3xl font-light tabular-nums text-ink">{(figure.winRate * 100).toFixed(1)}%</p>
                  <p className="mt-1 text-sm text-ink-muted">{a.name} wins against {b.name}</p>
                  <p className="mt-1 text-xs text-ink-faint">{figure.games.toLocaleString("en-US")} games · Emerald and above · Patch {figure.patches}</p>
                </>
              ) : (
                <p className="text-sm italic text-ink-muted">insufficient data ({figure.games} games)</p>
              )}
              <p className="mt-3 text-xs text-ink-faint">Counts every collected game between the champions listed here, by their primary Archetype.</p>
            </section>
            <section aria-labelledby="related-title">
              <h2 id="related-title" className="sheet__title">Your matchups between them</h2>
              {view.matchups.length ? (
                <ul className="space-y-2">
                  {view.matchups.map((key) => (
                    <li key={key}>
                      <Link href={`/${key.replace("/", "/matchup/")}`} className="text-ink underline decoration-blush-400/40 underline-offset-4 hover:text-blush-300">
                        {key.split("/")[1].split("--").map((id) => kb.champion(id).name).join(" vs ")}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm italic text-ink-faint">None yet.</p>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
