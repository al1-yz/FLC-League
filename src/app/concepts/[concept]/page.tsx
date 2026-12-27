import Link from "next/link";
import { notFound } from "next/navigation";
import { loadKnowledgeBase } from "@/content";
import { contentDir } from "@/content/config";
import { openGames } from "@/games";
import { deleteMeNoteAction, saveMeNoteAction } from "@/app/[lane]/matchup/[pair]/actions";
import { EtherealScene } from "@/ui/EtherealScene";
import { CoachNotes, linkWithTimestamp } from "@/ui/CoachNote";
import { ConceptArticle, ConceptReferences } from "@/ui/ConceptArticle";

export const dynamic = "force-dynamic";

/**
 * General Concept page (FR-033, D25.1): the concept as one text in our words, named strategies signed
 * inline, the user's own notes, where it is applied, and References at the end. Until the article is
 * written, the credited Insights show instead.
 */
export default async function ConceptPage({ params }: { params: Promise<{ concept: string }> }) {
  const { concept: id } = await params;
  const { kb } = loadKnowledgeBase(contentDir());
  if (!kb.concepts().some((c) => c.id === id)) notFound();
  const concept = kb.concept(id);
  const games = openGames(contentDir());

  return (
    <div className="legible relative">
      <EtherealScene />
      <div className="mx-auto max-w-4xl px-10 pt-16 pb-24">
        <p className="text-[0.85rem] uppercase tracking-[0.4em] text-ink-muted">
          <Link href="/concepts" className="hover:text-blush-300">General Concepts</Link>
        </p>
        <h1 className="mt-4 text-6xl font-light uppercase tracking-[0.18em] text-ink">{concept.name}</h1>
        {concept.summary && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-muted">{concept.summary}</p>}

        {concept.article.length > 0 ? (
          <section aria-label={concept.name} className="mt-16">
            <ConceptArticle article={concept.article} terms={concept.terms} />
          </section>
        ) : (
          <section aria-labelledby="notes-title" className="mt-16">
            <h2 id="notes-title" className="sheet__title">Coach notes</h2>
            <CoachNotes insights={concept.insights} conflicts={concept.conflicts} empty="Awaiting coach notes." />
          </section>
        )}

        {concept.games.length > 0 && (
          <section aria-labelledby="games-title" className="mt-16">
            <h2 id="games-title" className="sheet__title">See it in a pro game</h2>
            <ul className="space-y-7">
              {concept.games.map((g) => {
                const found = games.attached(g.game, g.lane);
                const as = found && (found.champions.find((c) => c === g.as) ?? found.champions[0]);
                return (
                  <li key={`${g.game}/${g.lane}`}>
                    <p className="text-lg text-ink">{g.title}</p>
                    <p className="mt-1 leading-relaxed text-ink-muted">{g.note}</p>
                    <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-faint">
                      <span>{g.date}</span>
                      {found?.sheet && (
                        <Link href={`/${g.lane}/matchup/${found.champions.join("--")}/games/${found.id}?as=${as}&concept=${id}`} className="text-blush-400 hover:text-blush-300">Open the game sheet →</Link>
                      )}
                      {found?.videoUrl && <a href={found.videoUrl} target="_blank" rel="noreferrer" className="text-blush-400 hover:text-blush-300">Watch ↗</a>}
                      <a href={linkWithTimestamp(g.link, g.locator)} target="_blank" rel="noreferrer" className="hover:text-ink">{g.source.name} ↗</a>
                      {!found?.sheet && <span>{found ? "no minute-by-minute data was published" : "its game sheet arrives with the next npm run games:collect"}</span>}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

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

        {concept.article.length > 0 && concept.references.length > 0 && (
          <section aria-labelledby="references-title" className="mt-16">
            <h2 id="references-title" className="sheet__title">References</h2>
            <ConceptReferences references={concept.references} />
          </section>
        )}
      </div>
    </div>
  );
}
