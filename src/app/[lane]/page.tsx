import Link from "next/link";
import { notFound } from "next/navigation";
import { loadKnowledgeBase, type Lane } from "@/content";
import { contentDir } from "@/content/config";
import { EtherealScene } from "@/ui/EtherealScene";

export const dynamic = "force-dynamic";

/** Lane page: the Focus Champions of a Lane as tall splash-art doors into their pages. */
export default async function LanePage({ params }: { params: Promise<{ lane: string }> }) {
  const { lane } = await params;
  if (lane !== "mid" && lane !== "bot") notFound();
  const { kb } = loadKnowledgeBase(contentDir());
  const champions = kb.focusChampions(lane as Lane).map((c) => ({
    ...kb.profile(c.id),
    matchups: kb.matchupsFor(c.id, lane as Lane).length,
  }));

  return (
    <div className="relative">
      <EtherealScene />
      <div className="mx-auto max-w-7xl px-10 pt-16 pb-24">
        <p className="reveal text-[0.85rem] uppercase tracking-[0.4em] text-ink-muted">Focus Champions · Patch {kb.currentPatch()}</p>
        <h1 className="reveal mt-4 text-6xl font-light uppercase tracking-[0.2em] text-ink" style={{ "--i": 1 } as React.CSSProperties}>
          {lane === "mid" ? "Mid lane" : "Bot lane"}
        </h1>
        <ul className="mt-14 grid gap-5 md:grid-cols-3">
          {champions.map((c, i) => (
            <li key={c.id} className="reveal" style={{ "--i": i + 2 } as React.CSSProperties}>
              <Link href={`/${lane}/${c.id}`} className="door" aria-label={c.name}>
                {c.splash && (
                  // eslint-disable-next-line @next/next/no-img-element -- local Catalog file
                  <img src={c.splash} alt="" className="door__art" />
                )}
                <span className="door__veil" aria-hidden="true" />
                <span className="door__text legible">
                  <span className="block text-4xl font-light tracking-tight text-ink">{c.name}</span>
                  <span className="mt-2 block text-[0.8rem] uppercase tracking-[0.25em] text-ink-muted">
                    {c.primaryArchetype ?? "Unclassified"} · {c.matchups} matchup{c.matchups === 1 ? "" : "s"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
