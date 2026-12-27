import type { GameView, GoalPhaseView, Verdict } from "@/content";
import { GOAL_RESULTS, PLAN_OUTCOMES } from "@/user-data/practice";

/**
 * The user's Verdict on a Matchup (FR-022, FR-022a): the latest one prominently, a quick form to
 * fill in after a game, and earlier Patches as history. Never mixed with statistics. The same form logs
 * the game itself when its goals or plan are answered (D27.1).
 */
export function VerdictPanel({
  matchup,
  playedAs,
  verdict,
  goals,
  games,
  action,
  deleteGame,
}: {
  matchup: string;
  playedAs: string;
  verdict?: { latest: Verdict; history: Verdict[] };
  goals: GoalPhaseView[];
  games: GameView[];
  action: (formData: FormData) => Promise<void>;
  deleteGame: (formData: FormData) => Promise<void>;
}) {
  const latest = verdict?.latest;
  const current = goals.flatMap((g) => (g.current ? [{ ...g.current, label: g.label }] : []));
  return (
    <section aria-labelledby="verdict-title" className="legible">
      <h2 id="verdict-title" className="sheet__title">Your verdict</h2>
      {/* A new key after each save shows the saved values and clears the answers about the last game. */}
      <form key={JSON.stringify([latest, games.length])} action={action} className="grid gap-6 md:grid-cols-[auto_1fr_auto] md:items-end">
        <input type="hidden" name="matchup" value={matchup} />
        <input type="hidden" name="playedAs" value={playedAs} />
        <fieldset>
          <legend className="mb-2 text-[0.82rem] uppercase tracking-[0.25em] text-ink-faint">Difficulty</legend>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="verdict-dot" title={["Free lane", "Comfortable", "Even", "Hard", "Survival mode"][n - 1]}>
                <input type="radio" name="difficulty" value={n} defaultChecked={latest?.difficulty === n} required className="sr-only" />
                <span>{n}</span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-faint">1 free lane · 5 survival mode</p>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-[auto_1fr]">
          <label className="text-sm text-ink-muted">
            <span className="mb-2 block text-[0.82rem] uppercase tracking-[0.25em] text-ink-faint">Confidence</span>
            <select name="confidence" defaultValue={latest?.confidence ?? "medium"} className="field">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label className="text-sm text-ink-muted">
            <span className="mb-2 block text-[0.82rem] uppercase tracking-[0.25em] text-ink-faint">Notes</span>
            <input name="notes" defaultValue={latest?.notes ?? ""} placeholder="What decided the lane?" className="field w-full" />
          </label>
        </div>
        <div className="grid gap-x-10 gap-y-5 md:col-span-3 md:grid-cols-2">
          <p className="text-[0.82rem] uppercase tracking-[0.25em] text-ink-faint md:col-span-2">This game · optional</p>
          <Choice name="plan" legend="Your game plan" options={PLAN_OUTCOMES} />
          {current.map((g) => (
            <Choice key={g.id} name={`goal:${g.id}`} legend={`${g.label}: ${g.text}`} options={GOAL_RESULTS} />
          ))}
        </div>
        <button type="submit" className="glass-pill justify-self-start">Save</button>
      </form>

      {latest && (
        <p className="mt-5 text-sm text-ink-muted">
          <span className="text-blush-300">{latest.difficulty} / 5</span> · {latest.confidence} confidence · Patch {latest.patch} · {latest.recordedAt}
          {latest.mastery !== undefined && ` · mastery ${latest.mastery} / 10`}
          {latest.notes && <span className="text-ink"> — {latest.notes}</span>}
        </p>
      )}
      {verdict && verdict.history.length > 0 && (
        <ul aria-label="Earlier verdicts" className="mt-3 space-y-1 text-sm text-ink-faint">
          {verdict.history.map((v) => (
            <li key={v.patch}>
              Patch {v.patch}: {v.difficulty} / 5 · {v.confidence} · {v.recordedAt}
              {v.mastery !== undefined && ` · mastery ${v.mastery} / 10`}
            </li>
          ))}
        </ul>
      )}
      {games.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-ink-faint hover:text-lavender-200">Games logged ({games.length})</summary>
          <ul aria-label="Games logged" className="mt-3 space-y-4">
            {games.map((g) => (
              <li key={g.id} className="me-note">
                <p className="text-ink">
                  {g.date} · as {g.playedAs.name}
                  {g.plan && ` · ${g.plan}`}
                </p>
                {g.goals.map((goal) => (
                  <p key={goal.phase} className="text-ink-muted">{goal.phase}: {goal.text} — <span className="text-ink">{goal.result}</span></p>
                ))}
                <form action={deleteGame} className="mt-1">
                  <input type="hidden" name="id" value={g.id} />
                  <button type="submit" className="text-[0.82rem] uppercase tracking-[0.18em] text-ink-faint hover:text-blush-300">Delete</button>
                </form>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

/** One optional question about the game. "Skip" is a real option, so an answer can be taken back. */
function Choice({ name, legend, options }: { name: string; legend: string; options: readonly { id: string; label: string }[] }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-ink-muted">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {[{ id: "", label: "Skip" }, ...options].map((o) => (
          <label key={o.id} className="choice">
            <input type="radio" name={name} value={o.id} defaultChecked={!o.id} className="sr-only" />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
