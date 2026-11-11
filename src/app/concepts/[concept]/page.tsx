import Link from "next/link";
import { notFound } from "next/navigation";
import { loadKnowledgeBase } from "@/content";
import { contentDir } from "@/content/config";
import { deleteMeNoteAction, saveMeNoteAction } from "@/app/[lane]/matchup/[pair]/actions";
import { EtherealScene } from "@/ui/EtherealScene";

export const dynamic = "force-dynamic";

/**
 * General Concept page (FR-033): credited Insights without Patch labels, the user's own notes, and
 * the Matchup Sections where the concept is applied.
 */
export default async function ConceptPage({ params }: { params: Promise<{ concept: string }> }) {
  const { concept: id } = await params;
  const { kb } = loadKnowledgeBase(contentDir());
  if (!kb.concepts().some((c) => c.id === id)) notFound();
  const concept = kb.concept(id);

  return (
    <div className="legible relative">
      <EtherealScene />
      <div className="mx-auto max-w-4xl px-10 pt-16 pb-24">
        <p className="text-[0.85rem] uppercase tracking-[0.4em] text-ink-muted">
          <Link href="/concepts" className="hover:text-blush-300">General Concepts</Link> · patch-independent
        </p>
        <h1 className="mt-4 text-6xl font-light uppercase tracking-[0.18em] text-ink">{concept.name}</h1>
        {concept.summary && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-muted">{concept.summary}</p>}

        <section aria-labelledby="notes-title" className="mt-16">
          <h2 id="notes-title" className="sheet__title">Coach notes</h2>
          {concept.insights.length ? (
            <ul className="space-y-6">
              {concept.insights.map((insight) => (
                <li key={insight.id}>
                  <article>
                    {insight.unreviewed && (
                      <p className="mb-1.5">
                        <span className="chip !border-lavender-300/50 !text-lavender-200">Unreviewed</span>
                      </p>
                    )}
                    <p className="leading-relaxed text-ink-muted">{insight.claim}</p>
                    {insight.quote && <p className="mt-2 text-sm italic text-lavender-200">“{insight.quote}”</p>}
                    <p className="mt-2 text-[0.82rem] uppercase tracking-[0.18em] text-ink-faint">
                      <a href={insight.link} target="_blank" rel="noreferrer" className="text-blush-400 hover:text-blush-300">
                        {insight.source.name}
                        {insight.locator && ` @ ${insight.locator}`}
                      </a>
                      {" · "}noted {String(insight.noted)}
                    </p>
                  </article>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm italic text-ink-faint">Awaiting coach notes.</p>
          )}
        </section>

        <section aria-labelledby="me-title" className="mt-16">
          <h2 id="me-title" className="sheet__title">Your notes</h2>
          {concept.meNotes.length > 0 && (
            <ul aria-label={`Your notes on ${concept.name}`} className="space-y-3">
              {concept.meNotes.map((note) => (
                <li key={note.id} className="me-note">
                  <p className="text-ink">{note.text}</p>
                  <form action={deleteMeNoteAction} className="mt-1 flex items-center gap-3 text-[0.82rem] uppercase tracking-[0.18em] text-lavender-300">
                    <span>Me · {note.updatedAt}</span>
                    <input type="hidden" name="id" value={note.id} />
                    <button type="submit" className="text-ink-faint hover:text-blush-300">Delete</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <form action={saveMeNoteAction} className="mt-4 flex gap-2">
            <input type="hidden" name="concept" value={concept.id} />
            <input name="text" required aria-label={`Your note on ${concept.name}`} placeholder="What did you notice?" className="field flex-1" />
            <button type="submit" className="glass-pill">Save</button>
          </form>
        </section>

        <section aria-labelledby="applied-title" className="mt-16">
          <h2 id="applied-title" className="sheet__title">Applied in</h2>
          {concept.appliedIn.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {concept.appliedIn.map((use) => (
                <li key={use.href}>
                  <Link href={use.href} className="glass-row">
                    <span className="flex-1 text-ink">
                      {use.label}
                      <span className="block text-xs uppercase tracking-[0.2em] text-ink-faint">{use.section.title}</span>
                    </span>
                    <span aria-hidden="true" className="text-blush-400">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm italic text-ink-faint">Not applied in any Matchup Section yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
