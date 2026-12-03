import Link from "next/link";
import { loadKnowledgeBase } from "@/content";
import { contentDir } from "@/content/config";
import { EtherealScene } from "@/ui/EtherealScene";

export const dynamic = "force-dynamic";

/** Index of General Concepts: the fundamentals behind Matchup-specific advice (US6). */
export default function ConceptsIndex() {
  const { kb } = loadKnowledgeBase(contentDir());
  const list = kb.concepts();

  return (
    <div className="legible relative">
      <EtherealScene />
      <div className="mx-auto max-w-4xl px-10 pt-16 pb-24">
        <p className="text-[0.85rem] uppercase tracking-[0.4em] text-ink-muted">The fundamentals, independent of champion and Patch</p>
        <h1 className="mt-4 text-6xl font-light uppercase tracking-[0.2em] text-ink">General Concepts</h1>
        {list.length ? (
          <ul className="mt-14 grid gap-3 sm:grid-cols-2">
            {list.map((concept) => (
              <li key={concept.id}>
                <Link href={`/concepts/${concept.id}`} className="glass-row">
                  <span className="flex-1 text-ink">
                    {concept.name}
                    <span className="mt-0.5 block text-sm text-ink-faint">
                      {concept.summary ?? (concept.insights ? `${concept.insights} coach note${concept.insights === 1 ? "" : "s"}` : "Awaiting coach notes")}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-blush-400">→</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-14 text-sm italic text-ink-faint">No General Concepts written yet.</p>
        )}
      </div>
    </div>
  );
}
