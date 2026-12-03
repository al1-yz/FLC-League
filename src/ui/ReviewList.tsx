"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { UnreviewedItem } from "@/content";
import type { ReviewState } from "@/app/review/actions";

/**
 * The review list (FR-035): every Unreviewed Insight with its subject, Section, Source and Patch.
 * Approve or reject one at a time; tick two to flag them as a Conflict. There is no way to edit an
 * Insight's text here (FR-027).
 */
export function ReviewList({ items, action }: { items: UnreviewedItem[]; action: (state: ReviewState, formData: FormData) => Promise<ReviewState> }) {
  const [state, formAction, pending] = useActionState(action, {});
  const subjects = [...new Map(items.map((i) => [i.subject.href, i.subject])).values()];

  return (
    <form action={formAction}>
      <div aria-live="polite" className="min-h-8">
        {state.refusal && <p role="alert" className="chip !border-blush-400/50 !text-blush-300">{state.refusal}</p>}
        {state.notice && <p role="status" className="chip">{state.notice}</p>}
      </div>

      {subjects.map((subject) => (
        <section key={subject.href} className="mt-10" aria-label={subject.label}>
          <h2 className="sheet__title">
            <Link href={subject.href} className="hover:text-blush-300">{subject.label}</Link>
          </h2>
          <ul className="space-y-6">
            {items.filter((i) => i.subject.href === subject.href).map((item) => (
              <li key={item.id} className="flex gap-4">
                <input type="checkbox" name="pick" value={item.id} aria-label={`Select for a Conflict: ${item.claim}`} className="mt-1.5 size-4 accent-blush-400" />
                <article className="flex-1">
                  <p className="leading-relaxed text-ink-muted">{item.claim}</p>
                  <p className="mt-2 text-[0.82rem] uppercase tracking-[0.18em] text-ink-faint">
                    {item.section ? `${item.section.title} · ` : ""}
                    {item.source.name}
                    {item.alsoCredited.length > 0 && ` · also ${item.alsoCredited.map((s) => s.name).join(", ")}`}
                    {item.patch ? ` · Patch ${item.patch}` : item.subject.kind === "concept" ? " · patch-independent" : ""}
                  </p>
                  <p className="mt-3 flex gap-2">
                    <button type="submit" name="intent" value={`approve:${item.id}`} disabled={pending} className="glass-pill">Approve</button>
                    <button
                      type="submit"
                      name="intent"
                      value={`reject:${item.id}`}
                      disabled={pending}
                      className="glass-pill !text-blush-300"
                      onClick={(event) => {
                        if (!window.confirm("Reject this Insight? It is permanently deleted from its file.")) event.preventDefault();
                      }}
                    >
                      Reject
                    </button>
                  </p>
                </article>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p hidden={items.length < 2} className="mt-12 flex flex-wrap items-center gap-4 text-sm text-ink-muted">
        <button type="submit" name="intent" value="flag" disabled={pending} className="glass-pill">Flag the two ticked as a Conflict</button>
        <span>Both must be in the same Matchup and Section.</span>
      </p>
    </form>
  );
}
