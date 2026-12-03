import type { ConceptReference, TermView } from "@/content";
import { linkWithTimestamp } from "./CoachNote";

/** "https://www.youtube.com/watch?v=abc" → "youtube.com/watch?v=abc". */
function shortLink(link: string): string {
  try {
    const url = new URL(link);
    return `${url.hostname.replace(/^www\./, "")}${url.pathname}${url.search}`;
  } catch {
    return link;
  }
}

/** A named strategy: the name in bold, then who names it, each with a link to the moment (D25.2). */
function Term({ term }: { term: TermView }) {
  return (
    <>
      <strong className="font-medium text-ink">{term.name}</strong>
      <span className="text-[0.85em] text-ink-faint">
        {" ("}
        {term.credits.map((credit, index) => (
          <span key={`${credit.source.id}-${index}`}>
            {index > 0 && ", "}
            <a href={linkWithTimestamp(credit.link, credit.locator)} target="_blank" rel="noreferrer" className="text-blush-400 hover:text-blush-300">
              {credit.source.name}
            </a>
          </span>
        ))}
        {")"}
      </span>
    </>
  );
}

/** Renders a paragraph; lines starting with "- " become a list under the text before them. */
function Paragraph({ text, terms }: { text: string; terms: TermView[] }) {
  const [lead, ...items] = text.split(/\n- |^- /);
  return (
    <>
      {lead && (
        <p className="leading-[1.85] text-ink-muted">
          <Inline text={lead} terms={terms} />
        </p>
      )}
      {items.length > 0 && (
        <ul className="list-disc space-y-2 pl-6 leading-[1.85] text-ink-muted marker:text-blush-400">
          {items.map((item, index) => (
            <li key={index}>
              <Inline text={item} terms={terms} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** **bold** and [[term-id]]; everything else is plain text. */
function Inline({ text, terms }: { text: string; terms: TermView[] }) {
  const parts = text.split(/(\[\[[^\]]+\]\]|\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, index) => {
        const term = /^\[\[([^\]]+)\]\]$/.exec(part);
        if (term) {
          const found = terms.find((t) => t.id === term[1]);
          return found ? <Term key={index} term={found} /> : part;
        }
        const bold = /^\*\*([^*]+)\*\*$/.exec(part);
        return bold ? <strong key={index} className="font-medium text-ink">{bold[1]}</strong> : part;
      })}
    </>
  );
}

/** A General Concept written as one text (D25.1). */
export function ConceptArticle({ article, terms }: { article: { heading?: string; paragraphs: string[] }[]; terms: TermView[] }) {
  return (
    <article className="space-y-10">
      {article.map((part, index) => (
        <section key={index} className="space-y-5">
          {part.heading && <h3 className="text-xl font-light tracking-[0.04em] text-ink">{part.heading}</h3>}
          {part.paragraphs.map((text, p) => (
            <Paragraph key={p} text={text} terms={terms} />
          ))}
        </section>
      ))}
    </article>
  );
}

/** The concept's References, like a paper's: every Source it draws on, with links to each moment. */
export function ConceptReferences({ references }: { references: ConceptReference[] }) {
  return (
    <ol className="list-decimal space-y-3 pl-6 text-sm leading-relaxed text-ink-faint marker:text-ink-faint">
      {references.map((ref) => (
        <li key={ref.source.id} className="pl-1">
          <span className="text-ink-muted">{ref.source.name}.</span>{" "}
          {ref.links.map((l, index) => (
            <span key={l.link}>
              {index > 0 && "; "}
              <a href={l.link} target="_blank" rel="noreferrer" className="text-blush-400 hover:text-blush-300">
                {shortLink(l.link)}
              </a>
              {l.locators.length > 0 && (
                <>
                  {" @ "}
                  {l.locators.map((at, n) => (
                    <span key={at}>
                      {n > 0 && ", "}
                      <a href={linkWithTimestamp(l.link, at)} target="_blank" rel="noreferrer" className="hover:text-blush-300">
                        {at}
                      </a>
                    </span>
                  ))}
                </>
              )}
            </span>
          ))}
        </li>
      ))}
    </ol>
  );
}
