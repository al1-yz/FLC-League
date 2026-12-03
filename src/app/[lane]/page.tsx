import Link from "next/link";
import { notFound } from "next/navigation";
import { loadKnowledgeBase, type Lane } from "@/content";
import { contentDir } from "@/content/config";
import { Tint } from "@/ui/Tint";

export const dynamic = "force-dynamic";

/**
 * Lane page: the Lane's Focus Champions as full-height columns of splash art, side by side.
 * Hovering a column widens it. Each column shows how much of that champion's Matchups is covered.
 */
export default async function LanePage({ params }: { params: Promise<{ lane: string }> }) {
  const { lane } = await params;
  if (lane !== "mid" && lane !== "bot") notFound();
  const { kb } = loadKnowledgeBase(contentDir());
  const champions = kb.focusChampions(lane as Lane).map((c) => {
    const matchups = kb.matchupsFor(c.id, lane as Lane);
    const covered = matchups.reduce((n, m) => n + m.coverage.covered, 0);
    const total = matchups.reduce((n, m) => n + m.coverage.total, 0);
    return { ...kb.profile(c.id), matchups: matchups.length, covered, total };
  });

  return (
    <div className="relative -mt-[4.5rem]">
      <header className="lane-title legible" aria-labelledby="lane-title">
        <p className="reveal text-[0.85rem] uppercase tracking-[0.4em] text-ink-muted">Focus Champions · Patch {kb.currentPatch()}</p>
        <h1 id="lane-title" className="reveal mt-3 text-6xl font-light uppercase tracking-[0.2em] text-ink" style={{ "--i": 1 } as React.CSSProperties}>
          {lane === "mid" ? "Mid lane" : "Bot lane"}
        </h1>
      </header>

      <ul className="lane-columns">
        {champions.map((c, i) => (
          <li key={c.id} className="lane-column reveal" style={{ "--i": i + 1 } as React.CSSProperties}>
            <Tint image={c.splash} className="h-full">
              <Link href={`/${lane}/${c.id}`} className="lane-column__link" aria-label={c.name}>
                {c.splash ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local Catalog file
                  <img src={c.splash} alt="" className="lane-column__art" />
                ) : (
                  <span className="lane-column__art bg-stone-700" />
                )}
                <span className="lane-column__veil" aria-hidden="true" />
                <span className="lane-column__text legible">
                  <Coverage covered={c.covered} total={c.total} />
                  <span className="mt-5 block text-5xl font-light tracking-tight text-ink">{c.name}</span>
                  <span className="mt-3 block text-[0.8rem] uppercase tracking-[0.25em] text-ink-muted">
                    {c.primaryArchetype ?? "Unclassified"} · {c.matchups} matchup{c.matchups === 1 ? "" : "s"}
                  </span>
                  {c.skin && <span className="lane-column__skin">{c.skin}</span>}
                </span>
              </Link>
            </Tint>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A thin ring showing the share of Sections that hold notes across the champion's Matchups. */
function Coverage({ covered, total }: { covered: number; total: number }) {
  const share = total ? covered / total : 0;
  const r = 22;
  const length = 2 * Math.PI * r;
  return (
    <span className="inline-flex items-center gap-3 text-[0.75rem] uppercase tracking-[0.22em] text-ink-muted" title="Sections with notes, across this champion's Matchups">
      <svg viewBox="0 0 56 56" className="size-12 -rotate-90" aria-hidden="true">
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgb(242 238 234 / 0.15)" strokeWidth="2" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke="rgb(var(--tint-1) / 0.95)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={`${share * length} ${length}`}
          className="coverage-arc"
        />
      </svg>
      <span>{total ? `${Math.round(share * 100)}% of sections covered` : "No matchups yet"}</span>
    </span>
  );
}
