import type { ChampionInsightView, CreditView } from "@/content";

/** Opens video Sources at the stored timestamp (e.g. "07:42" → t=462). */
export function linkWithTimestamp(link: string, locator?: string): string {
  if (!locator || !/^\d+(:\d{2}){1,2}$/.test(locator)) return link;
  const seconds = locator.split(":").reduce((total, part) => total * 60 + Number(part), 0);
  const url = new URL(link);
  url.searchParams.set("t", String(seconds));
  return url.toString();
}

function Credit({ credit }: { credit: CreditView }) {
  return (
    <a href={linkWithTimestamp(credit.link, credit.locator)} target="_blank" rel="noreferrer" className="text-blush-400 hover:text-blush-300">
      {credit.source.name}
      {credit.locator && ` @ ${credit.locator}`}
    </a>
  );
}

type Credited = Pick<ChampionInsightView, "source" | "link" | "locator" | "alsoCredited" | "noted"> & { patch?: string };

/** Every credited Source, each with its own link (D24.1), then the Patch when there is one (D23.6) and the noted date. */
export function CreditLine({ insight }: { insight: Credited }) {
  return (
    <p className="mt-2 text-[0.82rem] uppercase tracking-[0.18em] text-ink-faint">
      <Credit credit={insight} />
      {insight.alsoCredited.length > 0 && (
        <>
          {" · also "}
          {insight.alsoCredited.map((credit, index) => (
            <span key={`${credit.source.id}-${index}`}>
              {index > 0 && ", "}
              <Credit credit={credit} />
            </span>
          ))}
        </>
      )}
      {insight.patch && ` · Patch ${insight.patch}`}
      {` · noted ${String(insight.noted)}`}
    </p>
  );
}

type NoteInsight = Omit<ChampionInsightView, "outdated" | "patch"> & { outdated?: boolean; patch?: string };

function Note({ insight }: { insight: NoteInsight }) {
  return (
    <li>
      <article className={insight.outdated ? "opacity-70" : ""}>
        {(insight.unreviewed || insight.outdated) && (
          <p className="mb-1.5 flex flex-wrap gap-2">
            {insight.unreviewed && <span className="chip !border-lavender-300/50 !text-lavender-200">Unreviewed</span>}
            {insight.outdated && <span className="chip !text-ink-faint">Possibly outdated · {insight.patch}</span>}
          </p>
        )}
        <p className="leading-relaxed text-ink-muted">{insight.claim}</p>
        {insight.quote && <p className="mt-2 text-sm italic text-lavender-200">“{insight.quote}”</p>}
        <CreditLine insight={insight} />
      </article>
    </li>
  );
}

/**
 * Coach notes of a champion, Archetype Matchup or General Concept. Conflicting pairs are pulled out
 * of the list and shown side by side under "Coaches disagree" (FR-021, D24.3).
 */
export function CoachNotes({ insights, conflicts = [], empty }: { insights: NoteInsight[]; conflicts?: [string, string][]; empty: string }) {
  if (!insights.length) return <p className="text-sm italic text-ink-faint">{empty}</p>;
  const inConflict = new Set(conflicts.flat());
  const byId = new Map(insights.map((i) => [i.id, i]));
  const plain = insights.filter((i) => !inConflict.has(i.id));
  return (
    <>
      {plain.length > 0 && (
        <ul className="space-y-6">
          {plain.map((insight) => (
            <Note key={insight.id} insight={insight} />
          ))}
        </ul>
      )}
      {conflicts.map(([x, y]) => (
        <div key={`${x}-${y}`} className="mt-8" role="group" aria-label="Conflicting coach notes">
          <p className="mb-3 flex items-center gap-2 text-[0.82rem] uppercase tracking-[0.25em] text-blush-300">
            <span aria-hidden="true">⇄</span> Coaches disagree
          </p>
          <ul className="grid gap-6 border-l border-blush-400/40 pl-5 md:grid-cols-2">
            {[x, y]
              .map((id) => byId.get(id))
              .filter((i): i is NoteInsight => Boolean(i))
              .map((insight) => (
                <Note key={insight.id} insight={insight} />
              ))}
          </ul>
        </div>
      ))}
    </>
  );
}
