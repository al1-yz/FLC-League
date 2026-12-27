import Link from "next/link";
import { notFound } from "next/navigation";
import { loadKnowledgeBase } from "@/content";
import { contentDir } from "@/content/config";
import { gameNotes } from "@/user-data";
import { GAP_MINUTE, openGames, SERVERS, STOMP_LIMITS, TIER_GROUPS, type GameOrder, type LaneFilter } from "@/games";
import { EtherealScene } from "@/ui/EtherealScene";
import { GameTable, ProTable } from "@/ui/GameTable";
import { StatisticsPanel } from "@/ui/Statistics";
import { playerName } from "@/ui/format";
import { Tint } from "@/ui/Tint";

export const dynamic = "force-dynamic";

const ORDERS: { id: GameOrder; label: string }[] = [
  { id: "gold", label: "Gold" },
  { id: "cs", label: "CS" },
  { id: "xp", label: "XP" },
];
const OTHERS_SHOWN = 20;

const names = (list: string[]) => new Intl.ListFormat("en").format(list.map(playerName));
function aYearAgo() {
  const day = new Date();
  day.setFullYear(day.getFullYear() - 1);
  return day.toISOString().slice(0, 10);
}

type Params = { as?: string; list?: string; server?: string; order?: string; lane?: string; tier?: string; patch?: string };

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

  const server = SERVERS.find((s) => s.id === query.server)?.id;
  const order = ORDERS.find((o) => o.id === query.order)?.id ?? "gold";
  const laneFilter = (["ahead", "behind"] as LaneFilter[]).find((l) => l === query.lane);

  const games = openGames(contentDir());
  const challenger = games.challenger(view.key, you.id, { server });
  const stomps = games.stomps(view.key, you.id, { server, order, lane: laneFilter });
  const pro = games.pro(view.key, you.id, { groups: kb.referencePlayers(lane), since: aYearAgo() });
  // Pro play is the first reference; without any, the page opens on what there is.
  const list = (["pro", "challenger", "stomps", "yours", "statistics"] as const).find((l) => l === query.list) ?? (pro.total ? "pro" : "challenger");
  const yours = games.yours(view.key, you.id);
  const shown = list === "stomps" ? stomps : list === "yours" ? yours : challenger;
  const listName = { stomps: "Stomps", yours: "Your games", challenger: "Challenger games" }[list as "stomps"] ?? "Challenger games";
  const tier = TIER_GROUPS.find((t) => t.id === query.tier)?.id;
  const patch = query.patch && /^\d+\.\d+$/.test(query.patch) ? query.patch : undefined;
  const statistics = games.statistics(view.key, you.id, { tier, patch, server });
  const notes = new Map(gameNotes(contentDir()).filter((n) => n.lane === lane).map((n) => [n.game, n.text]));
  const noteOf = (id: string) => notes.get(id);
  const lastRun = games.lastRun();

  const base = `/${lane}/matchup/${pair}`;
  /** This page with some choices changed; `undefined` goes back to the default. */
  const href = (change: Params) => {
    const next = Object.entries({ as: you.id, list, server, order: order === "gold" ? undefined : order, lane: laneFilter, tier, patch, ...change });
    return `${base}/games?${new URLSearchParams(next.filter((e): e is [string, string] => Boolean(e[1])))}`;
  };

  const gameHref = (id: string) => `${base}/games/${id}?as=${you.id}`;

  return (
    <Tint image={you.splash} className="relative">
      <EtherealScene image={you.splash} opponent={opponent.splash} focus="75% 22%" />
      <div className="legible mx-auto max-w-7xl px-10 pt-14 pb-24">
        <p className="reveal text-[0.85rem] uppercase tracking-[0.4em] text-ink-muted">Games · {lane === "mid" ? "Mid lane" : "Bot lane"}</p>
        <h1 className="reveal mt-3 text-5xl font-light uppercase tracking-[0.2em] text-ink md:text-6xl">
          {you.name} <span className="text-blush-400">vs</span> {opponent.name}
        </h1>
        <p className="reveal mt-6 flex flex-wrap gap-3">
          <Link href={`${base}?as=${you.id}`} className="glass-pill">← Full analysis</Link>
          {view.switchTo && <Link href={href({ as: view.switchTo, lane: undefined })} className="glass-pill">See it as {opponent.name} ⇄</Link>}
        </p>

        <nav aria-label="Game lists" className="mt-12 flex flex-wrap gap-x-10 gap-y-3 text-[0.9rem] uppercase tracking-[0.25em]">
          <Tab href={href({ list: "pro" })} active={list === "pro"} label="Pro" count={pro.total} />
          <Tab href={href({ list: "challenger" })} active={list === "challenger"} label="Challenger" count={challenger.total} />
          <Tab href={href({ list: "stomps" })} active={list === "stomps"} label="Stomps" count={stomps.total} />
          <Tab href={href({ list: "yours" })} active={list === "yours"} label="Yours" count={yours.total} />
          <Tab href={href({ list: "statistics" })} active={list === "statistics"} label="Statistics" />
        </nav>

        {list === "pro" ? (
          <>
            <section aria-label="Reference players" className="mt-6">
              <p className="max-w-2xl text-sm text-ink-muted">
                {pro.reference.length
                  ? `${names(pro.shown)} on ${you.name}, last 12 months.${pro.missing.length ? ` ${names(pro.missing)} didn't play this Matchup.` : ""}`
                  : `None of your reference players${pro.missing.length ? ` (${names(pro.missing)})` : ""} played ${you.name} against ${opponent.name} in the last 12 months.`}
              </p>
              {pro.reference.length > 0 && <div className="mt-4"><ProTable label="Reference players" games={pro.reference} you={you.name} opponent={opponent.name} href={gameHref} noteOf={noteOf} /></div>}
            </section>
            {pro.others.length > 0 && (
              <section aria-label="Other pro games" className="mt-10">
                <h2 className="sheet__title">Other pro games</h2>
                <ProTable label="Other pro games" games={pro.others.slice(0, OTHERS_SHOWN)} you={you.name} opponent={opponent.name} href={gameHref} noteOf={noteOf} />
                {pro.others.length > OTHERS_SHOWN && <p className="mt-4 text-sm text-ink-faint">Showing the newest {OTHERS_SHOWN} of {pro.others.length}.</p>}
              </section>
            )}
            {!pro.total && <p className="mt-4 text-ink-muted">Run <code className="text-ink">npm run games:collect -- --only pro</code> to look for more.</p>}
            <p className="mt-6 text-xs text-ink-faint">Pro games from <a href="https://lol.fandom.com" target="_blank" rel="noreferrer" className="underline">Leaguepedia</a>, CC BY-SA 3.0.</p>
          </>
        ) : list === "statistics" ? (
          <section aria-label="Statistics" className="mt-6">
            <p className="max-w-2xl text-sm text-ink-muted">Worked out from the ranked solo queue games we collected, Emerald and above. Pro games and your own games never count.</p>
            <div className="mt-6 mb-10 flex flex-wrap gap-x-10 gap-y-4">
              <Filter label="Rank" options={[{ label: "All", href: href({ tier: undefined }), active: !tier }, ...TIER_GROUPS.map((t) => ({ label: t.name, href: href({ tier: t.id }), active: tier === t.id }))]} />
              <Filter label="Patch" options={[{ label: "Newest", href: href({ patch: undefined }), active: !patch }, ...statistics.available.map((p) => ({ label: p, href: href({ patch: p }), active: patch === p }))]} />
              <Filter label="Server" options={[{ label: "All", href: href({ server: undefined }), active: !server }, ...SERVERS.map((s) => ({ label: s.name, href: href({ server: s.id }), active: server === s.id }))]} />
            </div>
            <StatisticsPanel statistics={statistics} you={you.name} opponent={opponent.name} />
          </section>
        ) : (
          <>
        <p className="mt-6 max-w-2xl text-sm text-ink-muted">
          {list === "stomps"
            ? `At ${GAP_MINUTE} minutes the laners were at least ${STOMP_LIMITS.gold.toLocaleString("en-US")} gold, ${STOMP_LIMITS.cs} CS or ${STOMP_LIMITS.xp.toLocaleString("en-US")} XP apart.`
            : list === "yours"
              ? "Your own ranked solo queue games of this Matchup, newest first. They never count in the statistics."
              : "Challenger games where the lane stayed close, highest LP first. LP is from the day the game was collected."}
        </p>

        <div className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
          {list !== "yours" && <Filter label="Server" options={[{ label: "All", href: href({ server: undefined }), active: !server }, ...SERVERS.map((s) => ({ label: s.name, href: href({ server: s.id }), active: server === s.id }))]} />}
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

        <section aria-label={listName} className="mt-8">
          {shown.games.length ? (
            <>
              <GameTable label={listName} games={shown.games} you={you.name} nameOf={(id) => kb.champion(id).name} href={gameHref} noteOf={noteOf} />
              {shown.total > shown.games.length && <p className="mt-4 text-sm text-ink-faint">Showing the first {shown.games.length} of {shown.total}.</p>}
              {shown.games.some((g) => g.tier && !g.exactTier) && (
                <p className="mt-4 text-xs text-ink-faint">~ The laners&apos; own rank isn&apos;t known. This is the rank of the player the game was found through.</p>
              )}
            </>
          ) : (
            <p className="text-ink-muted">
              {list === "yours" && !process.env.RIOT_ID
                ? 'To see your own games, add RIOT_ID="Name#TAG" to .env.local.'
                : !lastRun
                ? "Nothing has been collected yet."
                : server || (list === "stomps" && laneFilter)
                  ? "No collected game matches these filters."
                  : `No ${{ stomps: "stomp", yours: "game of yours" }[list as "stomps"] ?? "close Challenger game"} of this Matchup has been collected yet.`}{" "}
              Run <code className="text-ink">npm run games:collect</code> to look for more.
            </p>
          )}
        </section>
          </>
        )}
        {lastRun && <p className="mt-10 text-xs text-ink-faint">Last collected {lastRun.endedAt.slice(0, 10)} from the Riot API and Leaguepedia. Statistics and lists here are our own.</p>}
      </div>
    </Tint>
  );
}

function Tab({ href, active, label, count }: { href: string; active: boolean; label: string; count?: number }) {
  return (
    <Link href={href} scroll={false} aria-current={active ? "page" : undefined} className={active ? "border-b border-blush-400 pb-1 text-ink" : "pb-1 text-ink-faint hover:text-ink"}>
      {label} {count !== undefined && <span className="tabular-nums text-blush-300">{count}</span>}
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
