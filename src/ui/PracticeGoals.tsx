import Link from "next/link";
import type { GoalPhaseView } from "@/content";

type Action = (formData: FormData) => Promise<void>;

/** The user's practice goals, one per phase (D26.1, D27.4): set, change or master them here. */
export function PracticeGoals({ goals, concepts, set, master }: { goals: GoalPhaseView[]; concepts: { id: string; name: string }[]; set: Action; master: Action }) {
  const past = goals.flatMap((g) => g.history.map((h) => ({ ...h, label: g.label }))).sort((a, b) => b.endedAt!.localeCompare(a.endedAt!));
  return (
    <section aria-labelledby="goals-title" className="legible relative mx-auto max-w-7xl px-10 pb-24">
      <h2 id="goals-title" className="sheet__title">What you&apos;re practicing</h2>
      <p className="-mt-2 mb-8 max-w-xl text-sm text-ink-muted">One goal per phase, for every champion. When it becomes a habit, mark it mastered and pick the next one.</p>
      <div className="grid gap-10 md:grid-cols-3">
        {goals.map(({ phase, label, current }) => (
          <section key={phase} aria-label={`${label} goal`}>
            <h3 className="text-[0.82rem] uppercase tracking-[0.25em] text-blush-300">{label}</h3>
            {current && (
              <>
                <p className="mt-3 text-xl leading-snug text-ink">{current.text}</p>
                {current.concept && (
                  <Link href={`/concepts/${current.concept.id}`} className="chip mt-3 hover:!border-lavender-300/60">◌ {current.concept.name}</Link>
                )}
                <p className="mt-2 text-sm text-ink-faint">Since {current.setAt}</p>
                <form action={master} className="mt-3">
                  <input type="hidden" name="id" value={current.id} />
                  <button type="submit" className="glass-pill">Mastered</button>
                </form>
              </>
            )}
            {current ? (
              <details key={current.id} className="mt-3 text-sm">
                <summary className="cursor-pointer text-ink-faint hover:text-lavender-200">Change goal</summary>
                <GoalForm phase={phase} label={label} current={current} concepts={concepts} set={set} />
              </details>
            ) : (
              <GoalForm phase={phase} label={label} concepts={concepts} set={set} />
            )}
          </section>
        ))}
      </div>
      {past.length > 0 && (
        <details className="mt-10 text-sm">
          <summary className="cursor-pointer text-ink-faint hover:text-lavender-200">Past goals ({past.length})</summary>
          <ul aria-label="Past goals" className="mt-3 space-y-2 text-ink-muted">
            {past.map((g) => (
              <li key={g.id}>
                {g.text} <span className="text-ink-faint">· {g.label} · {g.mastered ? "mastered" : "swapped out"} {g.endedAt}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function GoalForm({ phase, label, current, concepts, set }: { phase: string; label: string; current?: GoalPhaseView["current"]; concepts: { id: string; name: string }[]; set: Action }) {
  return (
    <form action={set} className="mt-3 grid gap-2">
      <input type="hidden" name="phase" value={phase} />
      <input name="text" required defaultValue={current?.text} aria-label={`${label} goal text`} placeholder="What will you work on?" className="field w-full" />
      <select name="concept" defaultValue={current?.concept?.id ?? ""} aria-label={`General Concept for the ${label.toLowerCase()} goal`} className="field w-full">
        <option value="">No linked concept</option>
        {concepts.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      <button type="submit" className="glass-pill justify-self-start">Set goal</button>
    </form>
  );
}
