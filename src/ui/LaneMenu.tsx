"use client";

import Link from "next/link";
import { useState } from "react";
import type { FocusChampion } from "@/content";

/**
 * A Lane in the top bar with its Focus Champions in a hover menu. Picking a champion closes the menu
 * until the pointer leaves, so it doesn't stay open over the page it just opened.
 */
export function LaneMenu({ label, lane, champions }: { label: string; lane: string; champions: FocusChampion[] }) {
  const [closed, setClosed] = useState(false);
  const close = () => {
    setClosed(true);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };
  return (
    <li className={`group relative ${closed ? "is-closed" : ""}`} onMouseLeave={() => setClosed(false)}>
      <Link href={`/${lane}`} className="topbar__item" onClick={close}>
        {label}
      </Link>
      <ul className="topbar__menu">
        {champions.map((c) => (
          <li key={c.id}>
            <Link href={`/${lane}/${c.id}`} onClick={close} className="block rounded-lg px-3 py-2 normal-case tracking-normal text-ink-muted hover:bg-lavender-300/10 hover:text-ink">
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </li>
  );
}
