import type { QuestionView } from "@/content";

type Action = (formData: FormData) => Promise<void>;

/**
 * The user's open questions on a Matchup (D26.3): each stays here until it gets an answer, then moves
 * to its Section, or to "Answered" below when it has none.
 */
export function Questions({
  matchup,
  questions,
  sections,
  ask,
  answer,
  remove,
}: {
  matchup: string;
  questions: { open: QuestionView[]; answered: QuestionView[] };
  sections: { id: string; title: string }[];
  ask: Action;
  answer: Action;
  remove: Action;
}) {
  const general = questions.answered.filter((q) => !q.section);
  return (
    <section aria-labelledby="questions-title" className="legible mt-12">
      <h2 id="questions-title" className="sheet__title">Open questions</h2>
      {questions.open.length > 0 && (
        <ul aria-label="Open questions" className="mb-5 max-w-3xl space-y-5">
          {questions.open.map((q) => (
            <li key={q.id} className="me-note">
              <p className="text-lg text-ink">{q.text}</p>
              <p className="mt-1 text-[0.82rem] uppercase tracking-[0.18em] text-lavender-300">
                {q.section ? `${q.section.title} · ` : ""}asked {q.askedAt}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <form action={answer} className="flex min-w-64 flex-1 gap-2">
                  <input type="hidden" name="id" value={q.id} />
                  <input name="answer" required aria-label={`Answer to: ${q.text}`} placeholder="What did you find out?" className="field min-w-0 flex-1" />
                  <button type="submit" className="glass-pill">Answer</button>
                </form>
                <DeleteQuestion id={q.id} action={remove} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <form action={ask} className="flex max-w-3xl flex-wrap gap-2">
        <input type="hidden" name="matchup" value={matchup} />
        <input name="text" required aria-label="New question" placeholder="What felt awkward, and why?" className="field min-w-64 flex-1" />
        <select name="section" aria-label="Section of the question" defaultValue="" className="field">
          <option value="">Whole matchup</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>{s.title}</option>
          ))}
        </select>
        <button type="submit" className="glass-pill">Ask</button>
      </form>
      {general.length > 0 && (
        <details className="mt-5 max-w-3xl text-sm">
          <summary className="cursor-pointer text-ink-faint hover:text-lavender-200">Answered ({general.length})</summary>
          <AnsweredQuestions label="Answered questions" questions={general} remove={remove} />
        </details>
      )}
    </section>
  );
}

export function AnsweredQuestions({ label, questions, remove }: { label: string; questions: QuestionView[]; remove: Action }) {
  if (!questions.length) return null;
  return (
    <ul aria-label={label} className="mt-3 space-y-3">
      {questions.map((q) => (
        <li key={q.id} className="me-note">
          <p className="text-sm italic text-ink-muted">{q.text}</p>
          <p className="mt-1 text-ink">{q.answer}</p>
          <div className="mt-1 flex items-center gap-3 text-[0.82rem] uppercase tracking-[0.18em] text-lavender-300">
            <span>Me · answered {q.answeredAt}</span>
            <DeleteQuestion id={q.id} action={remove} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function DeleteQuestion({ id, action }: { id: string; action: Action }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="text-[0.82rem] uppercase tracking-[0.18em] text-ink-faint hover:text-blush-300">Delete</button>
    </form>
  );
}
