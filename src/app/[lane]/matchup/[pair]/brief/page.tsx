import Link from "next/link";
import { notFound } from "next/navigation";
import { loadKnowledgeBase } from "@/content";
import { briefOf, type BriefPoint } from "@/content/brief";
import { contentDir } from "@/content/config";
import { EtherealScene } from "@/ui/EtherealScene";
import { COOLDOWN_NOTE, Cooldowns } from "@/ui/Cooldowns";
import { Tint } from "@/ui/Tint";

export const dynamic = "force-dynamic";

/**
 * Before the game: one screen to read in champion select. Only the essentials of the Matchup,
 * from the side the user plays; the full analysis page has everything else.
 */
export default async function BriefPage({
  params,
  searchParams,
}: {
  params: Promise<{ lane: string; pair: string }>;
  searchParams: Promise<{ as?: string }>;
}) {
  const { lane, pair } = await params;
  const { as } = await searchParams;
  if (lane !== "mid" && lane !== "bot") notFound();
  const { kb } = loadKnowledgeBase(contentDir());
  const sides = pair.split("--");
  let view;
  try {
    view = kb.matchup(`${lane}/${pair}`, as && sides.includes(as) ? as : sides[0]);
  } catch {
    notFound();
  }
  const brief = briefOf(view);
  const [you, opponent] = view.champions;
  const goals = kb.goals().flatMap((g) => (g.current ? [{ ...g.current, label: g.label }] : []));
  const questions = view.questions.open;
  const full = `/${lane}/matchup/${pair}?as=${you.id}`;

  return (
    <Tint image={you.splash} className="relative">
      <EtherealScene image={you.splash} opponent={opponent.splash} focus="75% 22%" />
      <div className="legible mx-auto max-w-6xl px-10 pt-14 pb-24">
        <p className="reveal text-[0.85rem] uppercase tracking-[0.4em] text-ink-muted">
          Before the game · {lane === "mid" ? "Mid lane" : "Bot lane"} · Patch {kb.currentPatch()}
        </p>
        <h1 className="reveal mt-3 text-5xl font-light uppercase tracking-[0.2em] text-ink md:text-6xl" style={{ "--i": 1 } as React.CSSProperties}>
          {you.name} <span className="text-[rgb(var(--tint-1))]">vs</span> {opponent.name}
        </h1>

        <div className="reveal mt-6 flex flex-wrap items-center gap-3" style={{ "--i": 2 } as React.CSSProperties}>
          {brief.verdict ? (
            <span className="chip !text-ink">
              Your verdict {brief.verdict.difficulty} / 5 · {brief.verdict.confidence} confidence · Patch {brief.verdict.patch}
            </span>
          ) : (
            <span className="chip">No verdict yet</span>
          )}
          {view.switchTo && (
            <Link href={`/${lane}/matchup/${pair}/brief?as=${view.switchTo}`} className="glass-pill">
              As {opponent.name} ⇄
            </Link>
          )}
          <Link href={full} className="glass-pill">
            Full analysis →
          </Link>
          <Link href={`/${lane}/matchup/${pair}/games?as=${you.id}`} className="glass-pill">
            Games →
          </Link>
        </div>
        {brief.verdict?.notes && <p className="reveal mt-4 max-w-2xl text-lg italic text-ink-muted">“{brief.verdict.notes}”</p>}

        {goals.length > 0 && (
          <section className="reveal mt-10" style={{ "--i": 3 } as React.CSSProperties} aria-label="Your practice goals">
            <h2 className="brief-card__title">Your practice goals</h2>
            <dl className="grid gap-6 md:grid-cols-3">
              {goals.map((g) => (
                <div key={g.id}>
                  <dt className="text-[0.75rem] uppercase tracking-[0.2em] text-ink-faint">{g.label}</dt>
                  <dd className="mt-1 text-lg leading-snug text-ink">{g.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <Card title="How you win" index={3} points={brief.winConditions} empty="No win conditions noted yet." href={`${full}#win-conditions`} />
          <Card title={`Respect ${opponent.name}'s spikes`} index={4} points={brief.theirSpikes} empty="No spikes noted yet." href={`${full}#power-spikes`} />
          <Card title={`Punish ${opponent.name}'s cooldowns`} index={5} points={brief.punish} empty="No cooldown windows noted yet." href={`${full}#cooldown-windows`} />
          <Card title="Your spikes" index={6} points={brief.yourSpikes} empty="No spikes noted yet." href={`${full}#power-spikes`} />
          <Card title="Runes and spells" index={7} points={brief.build} empty="No build notes yet." href={`${full}#runes`} />
          {view.cooldowns[1].length > 0 && (
            <section className="brief-card reveal" style={{ "--i": 8 } as React.CSSProperties} aria-label={`${opponent.name}'s base cooldowns`}>
              <h2 className="brief-card__title">
                <Link href={`${full}#cooldowns`} className="hover:text-ink">{opponent.name}&apos;s base cooldowns</Link>
              </h2>
              <Cooldowns name={opponent.name} spells={view.cooldowns[1]} />
              <p className="mt-4 text-xs text-ink-faint">{COOLDOWN_NOTE}</p>
            </section>
          )}
          {questions.length > 0 && (
            <section className="brief-card reveal" style={{ "--i": 9 } as React.CSSProperties} aria-label="Your open questions">
              <h2 className="brief-card__title">Your open questions</h2>
              <ul className="space-y-3">
                {questions.map((q) => (
                  <li key={q.id} className="text-lg leading-snug text-ink">{q.text}</li>
                ))}
              </ul>
            </section>
          )}
          <section className="brief-card reveal" style={{ "--i": 10 } as React.CSSProperties} aria-label="Your notes">
            <h2 className="brief-card__title">Your notes</h2>
            {brief.yourNotes.length ? (
              <ul className="space-y-3">
                {brief.yourNotes.map((n) => (
                  <li key={n.id}>
                    <p className="text-lg text-ink">{n.text}</p>
                    <p className="mt-1 text-[0.75rem] uppercase tracking-[0.2em] text-lavender-300">Me · {n.section}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm italic text-ink-faint">Add notes on the full page after a game; the latest show here.</p>
            )}
          </section>
        </div>
      </div>
    </Tint>
  );
}

function Card({ title, points, empty, href, index }: { title: string; points: BriefPoint[]; empty: string; href: string; index: number }) {
  return (
    <section className="brief-card reveal" style={{ "--i": index } as React.CSSProperties} aria-label={title}>
      <h2 className="brief-card__title">
        <Link href={href} className="hover:text-ink">{title}</Link>
      </h2>
      {points.length ? (
        <ul className="space-y-4">
          {points.map((p) => (
            <li key={p.id}>
              {(p.label || p.disputed) && (
                <p className="mb-1 flex flex-wrap gap-2 text-[0.75rem] uppercase tracking-[0.2em]">
                  {p.label && <span className="text-[rgb(var(--tint-1))]">{p.label}</span>}
                  {p.disputed && <span className="text-blush-300">⇄ coaches disagree</span>}
                </p>
              )}
              <p className="text-lg leading-snug text-ink">{p.claim}</p>
              <p className="mt-1 text-[0.75rem] uppercase tracking-[0.2em] text-ink-faint">{p.source}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm italic text-ink-faint">{empty}</p>
      )}
    </section>
  );
}
