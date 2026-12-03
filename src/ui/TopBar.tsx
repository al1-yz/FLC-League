import Link from "next/link";
import type { FocusChampion } from "@/content";
import { SearchButton } from "./CommandPalette";

/**
 * Floating top bar (D16.2, D17.1): wordmark left, navigation centred, Patch right.
 * Lanes open a small menu of their Focus Champions.
 */
export function TopBar({ mid, bot, patch, issues, unreviewed }: { mid: FocusChampion[]; bot: FocusChampion[]; patch: string; issues: number; unreviewed: number }) {
  return (
    <header className="topbar">
      <nav aria-label="Main" className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-6 py-3.5">
        <Link href="/" className="justify-self-start text-xl font-normal tracking-[0.35em] text-ink">
          FLC
        </Link>
        <ul className="flex items-center gap-1 text-[0.85rem] uppercase tracking-[0.18em]">
          <LaneMenu label="Mid lane" lane="mid" champions={mid} />
          <LaneMenu label="Bot lane" lane="bot" champions={bot} />
          <li>
            <Link href="/archetypes" className="topbar__item">
              Archetypes
            </Link>
          </li>
          <li>
            <Link href="/concepts" className="topbar__item">
              General Concepts
            </Link>
          </li>
        </ul>
        <span className="flex items-center gap-2 justify-self-end">
          <SearchButton />
          {unreviewed > 0 && (
            <Link href="/review" className="chip !border-lavender-300/50 !text-lavender-200 hover:!bg-lavender-300/10">
              {unreviewed} to review
            </Link>
          )}
          {issues > 0 && (
            <Link href="/validation" className="chip !border-blush-400/50 !text-blush-300 hover:!bg-blush-400/10">
              <span className="size-1.5 rounded-full bg-blush-400" aria-hidden="true" />
              {issues} content issue{issues === 1 ? "" : "s"}
            </Link>
          )}
          <Link href="/validation" className="chip" title="Catalog and content status">
            Patch {patch}
          </Link>
        </span>
      </nav>
    </header>
  );
}

function LaneMenu({ label, lane, champions }: { label: string; lane: string; champions: FocusChampion[] }) {
  return (
    <li className="group relative">
      <Link href={`/${lane}`} className="topbar__item">
        {label}
      </Link>
      <ul className="topbar__menu">
        {champions.map((c) => (
          <li key={c.id}>
            <Link href={`/${lane}/${c.id}`} className="block rounded-lg px-3 py-2 normal-case tracking-normal text-ink-muted hover:bg-lavender-300/10 hover:text-ink">
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </li>
  );
}
