import type { MasteryView } from "@/content";

/** Scale anchors in our own words, after Dopa's rough 1–10 mastery scale (D22.10). */
export const MASTERY_SCALE =
  "1–10, a rough guide after Dopa: around 7 takes 50–100 games, and higher levels get much harder and depend on fit. A one-level gap tips an even matchup, two levels can turn a losing one, and three or more matter more than the matchup itself.";

/**
 * The user's mastery of a Focus Champion (D22.10): the current level as a reading, and a small form
 * that records today's level. Earlier levels stay as history.
 */
export function MasteryPanel({ champion, mastery, action }: { champion: string; mastery: MasteryView; action: (formData: FormData) => Promise<void> }) {
  const current = mastery.current;
  return (
    <details className="mastery group">
      <summary className="reading w-fit cursor-pointer list-none" title={MASTERY_SCALE}>
        <span className="reading__icon" aria-hidden="true">✦</span>
        <span className="pr-1">
          <span className="sr-only">Mastery: </span>
          {current ? `Mastery ${current.level} / 10` : "Set mastery"}
        </span>
      </summary>
      <form action={action} className="panel mt-3 max-w-md p-4">
        <input type="hidden" name="champion" value={champion} />
        <fieldset>
          <legend className="text-[0.82rem] uppercase tracking-[0.2em] text-ink-muted">Your mastery today</legend>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <label key={n} className="cursor-pointer">
                <input type="radio" name="level" value={n} defaultChecked={current?.level === n} required className="peer sr-only" />
                <span className="flex size-8 items-center justify-center rounded-full border border-ink-faint/40 text-sm text-ink-muted peer-checked:border-blush-400 peer-checked:text-blush-300 peer-focus-visible:ring-1 peer-focus-visible:ring-blush-300">
                  {n}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="mt-3 text-[0.82rem] leading-relaxed text-ink-faint">{MASTERY_SCALE}</p>
        <button type="submit" className="glass-pill mt-3">Save mastery</button>
        {mastery.history.length > 0 && (
          <ul aria-label="Earlier mastery" className="mt-3 text-[0.82rem] text-ink-faint">
            {current && <li>Since {current.date}: {current.level} / 10</li>}
            {mastery.history.map((m) => (
              <li key={m.date}>{m.date}: {m.level} / 10</li>
            ))}
          </ul>
        )}
      </form>
    </details>
  );
}
