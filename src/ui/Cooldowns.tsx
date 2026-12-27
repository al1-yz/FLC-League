import type { SpellView } from "@/content";

/** One champion's base cooldowns at each rank (D26.4). A single number means it never changes. */
export function Cooldowns({ name, spells }: { name: string; spells: SpellView[] }) {
  return (
    <dl className="space-y-2" aria-label={`${name}'s cooldowns`}>
      {spells.map((s) => (
        <div key={s.key} className="grid grid-cols-[1.5rem_1fr_auto] items-baseline gap-x-3">
          <dt className="contents">
            <span className="text-blush-300">{s.key}</span>
            <span className="text-sm text-ink-muted">
              {s.name}
              {s.charges && <span className="text-ink-faint"> · {s.charges} charges, delay between casts</span>}
            </span>
          </dt>
          <dd className="text-right tabular-nums text-ink">
            {s.cooldowns.length === 0 ? (
              <span className="text-sm text-ink-faint">not listed</span>
            ) : (
              <>
                {(new Set(s.cooldowns).size === 1 ? s.cooldowns.slice(0, 1) : s.cooldowns).join(" / ")}
                <span className="text-ink-faint"> s</span>
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export const COOLDOWN_NOTE = "Base values per rank. Ability haste lowers them, so expect them back sooner.";
