import { notFound } from "next/navigation";
import { loadKnowledgeBase, type Lane } from "@/content";
import { contentDir } from "@/content/config";
import { openGames } from "@/games";
import { EtherealScene } from "@/ui/EtherealScene";
import { LaneGlyph } from "@/ui/LaneGlyph";
import { MatchupSearch } from "@/ui/MatchupSearch";
import { MatchupViews } from "@/ui/MatchupViews";
import { Tint } from "@/ui/Tint";
import { MasteryPanel } from "@/ui/MasteryPanel";
import { recordMasteryAction } from "./actions";

export const dynamic = "force-dynamic";

/**
 * Focus Champion page: the champion's skin splash art fills the page, clear on the right and
 * dissolving into mist on the left, where the name and readings sit. Matchups follow below.
 */
export default async function ChampionPage({ params }: { params: Promise<{ lane: string; champion: string }> }) {
  const { lane, champion } = await params;
  if (lane !== "mid" && lane !== "bot") notFound();
  const { kb } = loadKnowledgeBase(contentDir());
  const focus = kb.focusChampions(lane as Lane).find((c) => c.id === champion);
  if (!focus) notFound();
  const profile = kb.profile(champion);
  const matchups = kb.matchupsFor(champion, lane as Lane);

  return (
    <Tint image={profile.splash} className="relative -mt-[4.5rem]">
      <EtherealScene image={profile.splash} focus="72% 22%" />

      <section className="mx-auto flex max-w-7xl flex-col px-10 pb-16">
        <header className="legible reveal flex min-h-[78vh] flex-col justify-end pt-40 pb-14" aria-labelledby="champion-name">
          <p className="flex items-center gap-2 text-sm uppercase tracking-[0.3em] text-ink-muted">
            <LaneGlyph lane={lane as Lane} />
            {lane === "mid" ? "Mid lane" : "Bot lane"} · Patch {kb.currentPatch()}
          </p>
          <h1 id="champion-name" className="mt-3 text-[clamp(4rem,11vw,9rem)] font-light leading-none tracking-tight text-ink">
            {profile.name}
          </h1>
          <dl className="mt-8 flex flex-wrap gap-3">
            <Reading label="Archetype" value={profile.primaryArchetype} icon="◇" />
            <Reading label="Species" value={profile.species} icon="◌" />
          </dl>
          <div className="mt-3">
            <MasteryPanel champion={champion} mastery={kb.mastery(champion)} action={recordMasteryAction} />
          </div>
          <p className="mt-5 text-sm text-ink-muted">
            {matchups.length} matchup{matchups.length === 1 ? "" : "s"} studied
          </p>
          {profile.skin && <p className="mt-10 text-[0.78rem] uppercase tracking-[0.3em] text-[rgb(var(--tint-1)/0.8)]">{profile.skin}</p>}
        </header>

        <section aria-labelledby="matchups-title" className="reveal legible w-full max-w-5xl" style={{ "--i": 3 } as React.CSSProperties}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="matchups-title" className="sheet__title !mb-0">Matchups</h2>
            <MatchupSearch lane={lane} focus={champion} champions={kb.champions()} />
          </div>
          {matchups.length ? (
            <div className="mt-6">
              <MatchupViews matchups={matchups} focus={profile} difficulties={openGames(contentDir()).difficulties(champion, lane as Lane)} />
            </div>
          ) : (
            <p className="mt-6 text-sm italic text-ink-faint">No matchups studied yet. Search for an opponent to start one.</p>
          )}
        </section>
      </section>
    </Tint>
  );
}

function Reading({ label, value, icon }: { label: string; value?: string; icon: string }) {
  return (
    <div className="reading">
      <dt className="reading__icon" title={label}>
        <span aria-hidden="true">{icon}</span>
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="pr-1">{value ?? "—"}</dd>
    </div>
  );
}
