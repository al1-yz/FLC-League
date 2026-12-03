import type { InsightView, MatchupView, SectionView, Verdict } from "./load";

export type BriefPoint = {
  id: string;
  claim: string;
  source: string;
  /** Spike points only, e.g. "Level 6" or an item name. */
  label?: string;
  /** Another coach says otherwise; the full Matchup page shows both side by side. */
  disputed: boolean;
};

/**
 * "Before the game": the few things worth reading in champion select, picked from a Matchup the
 * user plays as `view.perspective`. Each list is short on purpose; the full page has the rest.
 */
export type Brief = {
  /** Your latest Verdict on this Matchup. */
  verdict?: Verdict;
  winConditions: BriefPoint[];
  /** The opponent's earliest spikes: when to respect them. */
  theirSpikes: BriefPoint[];
  /** Your earliest spikes: when to play forward. */
  yourSpikes: BriefPoint[];
  /** Cooldowns of the opponent's to punish. */
  punish: BriefPoint[];
  build: BriefPoint[];
  /** Your own most recent notes on this Matchup. */
  yourNotes: { id: string; section: string; text: string }[];
};

const MAX = 3;

export function briefOf(view: MatchupView): Brief {
  const sections = view.groups.flatMap((g) => g.sections);
  const section = (id: string) => sections.find((s) => s.id === id);
  const disputed = new Set(sections.flatMap((s) => s.conflicts.flat()));
  const point = (i: InsightView, label?: string): BriefPoint => ({
    id: i.id,
    claim: i.claim,
    source: i.source.name,
    ...(label && { label }),
    disputed: disputed.has(i.id),
  });
  // Current-Patch Insights come first in every Section already (FR-020).
  const pick = (s: SectionView | undefined, keep: (i: InsightView) => boolean = () => true) =>
    (s?.insights ?? []).filter(keep).slice(0, MAX).map((i) => point(i));

  const spikes = (keep: (i: InsightView) => boolean) =>
    (section("power-spikes")?.spikeGroups ?? [])
      .flatMap((g) => g.insights.filter(keep).map((i) => point(i, g.label)))
      .slice(0, 2);

  return {
    ...(view.verdict && { verdict: view.verdict.latest }),
    winConditions: pick(section("win-conditions")),
    theirSpikes: spikes((i) => i.side !== "you"),
    yourSpikes: spikes((i) => i.side !== "opponent"),
    punish: pick(section("cooldown-windows"), (i) => i.side !== "you"),
    build: [
      ...pick(section("runes"), (i) => i.side !== "opponent").slice(0, 1),
      ...pick(section("summoner-spells"), (i) => i.side !== "opponent").slice(0, 1),
    ],
    yourNotes: sections
      .flatMap((s) => s.meNotes.map((n) => ({ id: n.id, section: s.title, text: n.text, updatedAt: n.updatedAt })))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 2)
      .map(({ id, section, text }) => ({ id, section, text })),
  };
}
