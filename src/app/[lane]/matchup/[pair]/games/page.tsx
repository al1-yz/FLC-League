import Link from "next/link";
import { notFound } from "next/navigation";
import { loadKnowledgeBase } from "@/content";
import { contentDir } from "@/content/config";
import { GAP_MINUTE, openGames, SERVERS, STOMP_LIMITS, type GameOrder, type LaneFilter } from "@/games";
import { EtherealScene } from "@/ui/EtherealScene";
import { GameTable } from "@/ui/GameTable";
import { Tint } from "@/ui/Tint";

export const dynamic = "force-dynamic";

const ORDERS: { id: GameOrder; label: string }[] = [
  { id: "gold", label: "Gold" },
  { id: "cs", label: "CS" },
  { id: "xp", label: "XP" },
];
type Params = { as?: string; list?: string; server?: string; order?: string; lane?: string };

/** Collected games of a Matchup, one list at a time (D28.10). */
export default async function GamesPage({ params, searchParams }: { params: Promise<{ lane: string; pair: string }>; searchParams: Promise<Params> }) {
  const { lane, pair } = await params;
  const query = await searchParams;
  if (lane !== "mid" && lane !== "bot") notFound();
  const { kb } = loadKnowledgeBase(contentDir());
  const sides = pair.split("--");
  let view;
  try {
    view = kb.matchup(`${lane}/${pair}`, query.as && sides.includes(query.as) ? query.as : sides[0]);
  } catch {
    notFound();
  }
  const [you, opponent] = view.champions;

  const list = query.list === "stomps" ? "stomps" : "challenger";
  const server = SERVERS.find((s) => s.id === query.server)?.id;
  const order = ORDERS.find((o) => o.id === query.order)?.id ?? "gold";
  const laneFilter = (["ahead", "behind"] as LaneFilter[]).find((l) => l === query.lane);

  const games = openGames(contentDir());
  const challenger = games.challenger(view.key, you.id, { server });
  const stomps = games.stomps(view.key, you.id, { server, order, lane: laneFilter });
  const shown = list === "stomps" ? stomps : challenger;
  const lastRun = games.lastRun();

  const base = `/${lane}/matchup/${pair}`;
  /** This page with some choices changed; `undefined` goes back to the default. */
  const href = (change: Params) => {
    const next = Object.entries({ as: you.id, list, server, order: order === "gold" ? undefined : order, lane: laneFilter, ...change });
    return `${base}/games?${new URLSearchParams(next.filter((e): e is [string, string] => Boolean(e[1])))}`;
  };

  return (
    <Tint image={you.splash} className="relative">
      <EtherealScene image={you.splash} opponent={opponent.splash} focus="75% 22%" />
      <div className="legible mx-auto max-w-7xl px-10 pt-14 pb-24">
        <p className="reveal text-[0.85rem] uppercase tracking-[0.4em] text-ink-muted">Games · {lane === "mid" ? "Mid lane" : "Bot lane"}</p>
        <h1 className="reveal mt-3 text-5xl font-light uppercase tracking-[0.2em] text-ink md:text-6xl">
          {you.name} <span className="text-[rgb(var(--tint-1))]">vs</span> {opponent.name}
        </h1>
        <p className="reveal mt-6 flex flex-wrap gap-3">
          <Link href={`${base}?as=${you.id}`} className="glass-pill">← Full analysis</Link>
          {view.switchTo && <Link href={href({ as: view.switchTo, lane: undefined })} className="glass-pill">See it as {opponent.name} ⇄</Link>}
        </p>

        <nav aria-label="Game lists" className="mt-12 flex flex-wrap gap-x-10 gap-y-3 text-[0.9rem] uppercase tracking-[0.25em]">
          <Tab href={href({ list: undefined })} active={list === "challenger"} label="Challenger" count={challenger.total} />
          <Tab href={href({ list: "stomps" })} active={list === "stomps"} label="Stomps" count={stomps.total} />
        </nav>

        <p className="mt-6 max-w-2xl text-sm text-ink-muted">
          {list === "stomps"
            ? `At ${GAP_MINUTE} minutes the laners were at least ${STOMP_LIMITS.gold.toLocaleString("en-US")} gold, ${STOMP_LIMITS.cs} CS or ${STOMP_LIMITS.xp.toLocaleString("en-US")} XP apart.`
            : "Challenger games where the lane stayed close, highest LP first. LP is from the day the game was collected."}
        </p>

        <div className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
          <Filter label="Server" options={[{ label: "All", href: href({ server: undefined }), active: !server }, ...SERVERS.map((s) => ({ label: s.name, href: href({ server: s.id }), active: server === s.id }))]} />
          {list === "stomps" && (
            <>
              <Filter label="Biggest gap in" options={ORDERS.map((o) => ({ label: o.label, href: href({ order: o.id === "gold" ? undefined : o.id }), active: order === o.id }))} />
              <Filter
                label="The lane"
                options={[
                  { label: "Both", href: href({ lane: undefined }), active: !laneFilter },
                  { label: `${you.name} got crushed`, href: href({ lane: "behind" }), active: laneFilter === "behind" },
                  { label: `${you.name} crushed`, href: href({ lane: "ahead" }), active: laneFilter === "ahead" },
                ]}
              />
            </>
          )}
        </div>

        <section aria-label={list === "stomps" ? "Stomps" : "Challenger games"} className="mt-8">
          {shown.games.length ? (
            <>
              <GameTable label={list === "stomps" ? "Stomps" : "Challenger games"} games={shown.games} you={you.name} nameOf={(id) => kb.champion(id).name} />
              {shown.total > shown.games.length && <p className="mt-4 text-sm text-ink-faint">Showing the first {shown.games.length} of {shown.total}.</p>}
              {shown.games.some((g) => !g.exactTier) && (
                <p className="mt-4 text-xs text-ink-faint">~ The laners&apos; own rank isn&apos;t known. This is the rank of the player the game was found through.</p>
              )}
            </>
          ) : (
            <p className="text-ink-muted">
              {!lastRun
                ? "Nothing has been collected yet."
                : server || (list === "stomps" && laneFilter)
                  ? "No collected game matches these filters."
                  : `No ${list === "stomps" ? "stomp" : "close Challenger game"} of this Matchup has been collected yet.`}{" "}
              Run <code className="text-ink">npm run games:collect</code> to look for more.
            </p>
          )}
        </section>
        {lastRun && <p className="mt-10 text-xs text-ink-faint">Last collected {lastRun.endedAt.slice(0, 10)} from the Riot API. Statistics and lists here are our own.</p>}
      </div>
    </Tint>
  );
}

function Tab({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link href={href} scroll={false} aria-current={active ? "page" : undefined} className={active ? "border-b border-blush-400 pb-1 text-ink" : "pb-1 text-ink-faint hover:text-ink"}>
      {label} <span className="tabular-nums text-blush-300">{count}</span>
    </Link>
  );
}

function Filter({ label, options }: { label: string; options: { label: string; href: string; active: boolean }[] }) {
  return (
    <div role="group" aria-label={label} className="choice flex flex-wrap items-center gap-2">
      <p className="mr-1 text-sm text-ink-faint">{label}</p>
      {options.map((o) => (
        <Link key={o.label} href={o.href} scroll={false} aria-current={o.active ? "true" : undefined}>
          <span>{o.label}</span>
        </Link>
      ))}
    </div>
  );
}
