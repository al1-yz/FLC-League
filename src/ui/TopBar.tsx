import Link from "next/link";
import type { FocusChampion } from "@/content";
import { SearchButton } from "./CommandPalette";
import { LaneMenu } from "./LaneMenu";

/**
 * Floating top bar (D16.2, D17.1, D25.3): wordmark left, navigation centred, Search right. A content
 * problem adds a warning next to Search; with clean content only Search shows.
 */
export function TopBar({ mid, bot, issues }: { mid: FocusChampion[]; bot: FocusChampion[]; issues: number }) {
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
        <span className="flex items-center gap-1 justify-self-end">
          {issues > 0 && (
            <Link href="/validation" className="topbar__item flex items-center gap-2 text-[0.85rem] uppercase tracking-[0.18em] !text-blush-300">
              <span className="size-1.5 rounded-full bg-blush-400" aria-hidden="true" />
              {issues} content issue{issues === 1 ? "" : "s"}
            </Link>
          )}
          <SearchButton />
        </span>
      </nav>
    </header>
  );
}
