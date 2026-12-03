"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

export type PaletteEntry = { label: string; hint: string; href: string; icon?: string };

const normalise = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Jump anywhere from the keyboard: press `/` (or Ctrl+K) on any page, type part of a champion,
 * Matchup or concept name, and press Enter.
 */
export function CommandPalette({ entries }: { entries: PaletteEntry[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const words = normalise(query).split(/\s+/).filter(Boolean);
    const matches = words.length
      ? entries.filter((e) => {
          const text = normalise(`${e.label} ${e.hint}`);
          return words.every((w) => text.includes(w));
        })
      : entries.filter((e) => e.hint !== "Opponent");
    return matches.slice(0, 9);
  }, [entries, query]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]");
      if ((event.key === "/" && !typing) || (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey))) {
        event.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("flc:search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("flc:search", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      requestAnimationFrame(() => input.current?.focus());
    }
  }, [open]);

  if (!open) return null;

  const go = (entry?: PaletteEntry) => {
    if (!entry) return;
    setOpen(false);
    router.push(entry.href);
  };

  return (
    <div className="palette" onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label="Search FLC" className="palette__panel">
        <input
          ref={input}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
            else if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((i) => Math.min(i + 1, results.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (event.key === "Enter") go(results[active]);
          }}
          placeholder="Champion, matchup or concept…"
          aria-label="Search"
          aria-controls="palette-results"
          aria-activedescendant={results[active] ? `palette-${active}` : undefined}
          className="palette__input"
        />
        <ul id="palette-results" role="listbox" className="palette__results">
          {results.map((entry, i) => (
            <li
              key={entry.href}
              id={`palette-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(entry)}
              className="palette__option"
            >
              {entry.icon ? (
                // eslint-disable-next-line @next/next/no-img-element -- local Catalog file
                <img src={entry.icon} alt="" className="size-7 rounded-full" />
              ) : (
                <span className="grid size-7 place-items-center rounded-full bg-stone-700 text-blush-300" aria-hidden="true">◌</span>
              )}
              <span className="flex-1 text-ink">{entry.label}</span>
              <span className="text-[0.75rem] uppercase tracking-[0.2em] text-ink-faint">{entry.hint}</span>
            </li>
          ))}
          {results.length === 0 && <li className="px-4 py-3 text-sm italic text-ink-faint">Nothing matches.</li>}
        </ul>
        <p className="palette__keys">↑ ↓ to move · Enter to open · Esc to close</p>
      </div>
    </div>
  );
}

/** Top bar button that opens the palette, for mouse users. */
export function SearchButton() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event("flc:search"))} className="topbar__item flex items-center gap-2 text-[0.85rem] uppercase tracking-[0.18em]" aria-label="Search (press /)">
      Search <kbd className="rounded border border-ink-faint/40 px-1.5 text-[0.7rem] normal-case tracking-normal">/</kbd>
    </button>
  );
}
