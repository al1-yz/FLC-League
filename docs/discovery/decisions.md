# Discovery Decision Log

Each grilling round's outcomes. **D** = decided, **O** = open, **H** = hypothesis awaiting research.

## Round 1 — 2026-11-04

### Tooling & workflow
- **D1.1** Pipeline: Matt Pocock `grilling` + `domain-modeling` (discovery) → `research` (feasibility) → spec-kit `constitution` → `specify` → `clarify` → `analyze` → `plan` → Matt Pocock `to-tickets` (vertical slices) instead of `speckit-tasks`. `to-spec`, `wayfinder`, `grill-with-docs` not used.
- **D1.2** Glossary file is `CONTEXT.md` (installed skill version 1.2.3 convention).
- **D1.3** spec-kit v1.3.0 installed (pinned to the GitHub tag), initialized with the Claude integration. Commands are invoked as `/speckit-<name>`.
- **D1.4** Git repo initialized locally. GitHub remote to be created later by the user; until then tickets live as local markdown.

### Product scope
- **D1.5** Audience: the user only. Personal learning tool. **Never published or hosted publicly.** No accounts, no monetization.
- **D1.6** Lanes in scope: **Mid** and **Bot (ADC)** only. Top, jungle, support are out of scope.
- **D1.7** Classification uses the **community archetype taxonomy** (e.g. Control Mage, Battlemage, Assassin, Artillery Mage), not Riot's official classes.
- **D1.8** Focus champions: Akali, Zed, Orianna (the user's mains). Their matchups are against **other** mid laners, not each other. Start with ~5 opponents each (examples: Orianna vs Syndra, Akali vs Sylas); the goal is eventually every mid laner.
- **D1.9** Matchup = champion A vs champion B (in a lane). **Archetype vs archetype** analysis is also wanted, to guide picks against an archetype.
- **D1.10** Content refreshes are **on demand** (when the user asks, e.g. a new patch), with no scheduler.
- **D1.11** Qualitative content comes from external creators (coaches, analysts, guides) and is **always credited** to its source. Purpose: teaching/personal study only. Statistical data is also aggregated from multiple sources.
- **D1.12** Qualitative-first MVP is acceptable. Building our own stats pipeline is acceptable too (decision deferred to Phase 2 research).
- **D1.13** Budget: **$0**. No stack preference; the stack is decided in Phase 5.
- **D1.14** Visual direction: `design-references/reference-direction.webp` (private content repo), a dark, glassy, teal-accented UI with a radial relationship graph, a detail side panel with KPI cards, and an "ask a question" AI box. Direction only, not a spec.

### Open after round 1
- ~~O1.1~~ → D2.1 · ~~O1.2~~ → D2.2 · ~~O1.3~~ → D2.3
- ~~H1.1~~ Research done → `docs/research/data-sources.md` (2026-11-04). Summary: the Riot API is the only source that both permits automated access and holds the needed data. DPM.lol, OP.GG (website), Mobalytics, YouTube and Reddit ban scraping. Sample size is the binding constraint.

## Round 2 — 2026-11-04

- **D2.1** Code is public on GitHub as a portfolio piece; the app runs **locally only**. Collected third-party content and stats are kept out of the public repo by default. If any is ever shown publicly, every item is credited. Caveat recorded: credit is not the same as permission, so content is stored as **paraphrased insights with a short quote at most, plus a link**, never full copies or transcripts.
- **D2.2** Bot lane = **ADC vs ADC only** (supports ignored). Bot Focus Champions: **Kai'Sa, Ezreal, Yunara**. Mid Focus Champions stay Akali, Zed, Orianna.
- **D2.3** Archetype Matchups are both **authored** (credited principles) and **computed** (aggregated from champion Matchups). Each champion has one **primary** archetype and an optional **secondary**; computed figures use the primary only.
- **D2.4** Conflicting Sources are **shown side by side, each credited**, with contradictions visibly flagged. No merged "official truth".
- **D2.5** Content collection is **mostly Claude-run on demand** (reads user-approved sources, writes structured, credited insights for the user to review) plus manual entry. "Update" is an agent workflow outside the app; **the app is read-only** over the data.
- **D2.6** The user ("Me") is a first-class Source: personal notes, verdicts and confidence, displayed separately from external Sources.
- **D2.7** Each Matchup uses a **fixed section template**. Power spikes are structured by level (1–18) and by item.
- ~~O2.1~~ → D3.1

## Round 3 — 2026-11-04

- **D3.1** No in-app AI chat. The reference image is visual direction only.
- **D3.2** Statistics cover **Emerald+ only**; nothing below Emerald is collected or shown. Filters available within that: rank tier (Emerald / Diamond / Master+), patch, and server (see D3.9).
- **D3.3** Patch history is kept as snapshots. The latest refreshed patch is the default view, older Insights are marked "possibly outdated", and stats can be compared against the previous snapshot.
- **D3.4** Opponents get light pages: Primary/Secondary Archetype, general traits, and links to all Matchups against Focus Champions. Opponent info is written once and reused across Matchups.
- **D3.5** Difficulty is two separate signals, never blended: statistical (win rate) and the user's verdict (Me).
- **D3.6** The fixed Matchup template has 15 sections: overview & difficulty, win conditions (both sides), power spikes (level + item), early/mid/late advantage, trading patterns & stance, tethering, cooldown windows, all-in & kill windows, defensive windows, wave management & lane priority, runes & summoner spells, itemization, roaming & map pressure (mid only), support influence (bot only), statistics.
- **D3.7** **General Concepts** (wave management, lane priority, roaming, map pressure, objectives, …) get their **own section of the app**, independent of any Matchup. Matchup sections apply those concepts to a specific lane.
- **D3.8** Navigation: a sidebar with Lane → Focus Champion → Matchups, plus Archetypes, Opponents and **General Concepts**. The Focus Champion page has a radial graph and a sortable table, with the table as the default.
- **D3.9** English UI and English Insights, linking to original-language Sources.
- **D3.10** Sample-size policy: every stat shows its sample size. Below the minimum (initially 100 games) the app shows "insufficient data". When one patch is too thin, the last 2–3 patches are combined and labeled as a range (e.g. "16.20–16.22").
- **D3.11** Servers: BR + EUW + KR, with a server filter. The default view combines all three.
- **D3.12** The stats pipeline stores **totals + match IDs only**, never player IDs (PUUIDs).
- ~~O3.1~~ → D4.1

## Round 4 — 2026-11-04

- **D4.1** After the spec is written, the user submits the Riot **personal key** application. Claude drafts the form text. Development proceeds on the 24h development key meanwhile.
- **D4.2** Starting General Concepts: wave management (freeze, slow push, fast push, crash, bounce), lane priority (when, why, using it to ward/roam/gank/contest), roaming, map pressure, objectives, trading (stance, tethering), power spikes, cooldown tracking, all-in vs poke, recall timing, vision & warding, tempo. The list is extensible; content is filled on demand.
- **D4.3** Insights about General Concepts **never carry a Patch**. Insights about Matchups and champions always do. Every Insight records the date it was noted, so patch-sensitive concept facts (e.g. objective timers) can still be judged for age.
- **D4.4** Matchup sections and General Concepts link both ways ("Applied in" on concept pages).
- **D4.5** Creators: Claude proposes a starting list and the user approves it (see `docs/discovery/sources-shortlist.md`). Paywalled content is excluded.
- **D4.6** Hand-recorded LoLalytics numbers are allowed as a separately credited, dated "third-party reference", never mixed into our own calculations. No automated scraping.
- **D4.8** Source shortlist approved, with Midbeast replaced by Coach Mysterias and BIZYZE added for ADC (`docs/discovery/sources-shortlist.md`).
- **D4.9** **Shared understanding confirmed** by the user (2026-11-04). Phase 1 complete → Phase 3 (domain modeling).
- **D4.7** Build order: **content first**. The first slice is the Orianna vs Syndra Matchup page with credited Insights, 2–3 General Concept pages, Data Dragon static data and hand-recorded stats. The Riot stats pipeline comes second.

## Round 5 (domain modeling) — 2026-11-04

- **D5.1** A Matchup is an unordered pair {A, B} + Lane with at least one Focus Champion. Two Focus Champions can meet (Akali vs Zed); allowed but low priority. → ADR 0002
- **D5.2** Every Matchup Insight is tagged with the side it is about: A, B or both. Pages show the perspective of the Focus Champion the user came from.
- **D5.3** The Bot Opponent is whoever plays the Bot position, any class (e.g. Ziggs bot), keeping their own Archetype.
- **D5.4** Insights collected by Claude are visible with an **Unreviewed** badge until approved; rejected Insights are deleted.
- **D5.5** Verdict = difficulty 1–5, confidence (low/medium/high), free notes, Patch.
- **D5.6** Computed Archetype Matchups use **all** collected games in the Lane, not only Focus Champion games.
- **D5.7** Conflicts are marked explicitly (by Claude while collecting or by the user in review); no automatic detection.
- **D5.8** Archetype list approved with corrections: Sylas = Battlemage, LeBlanc = Assassin, Yunara = Hypercarry. → `docs/domain/archetypes.md`, ADR 0003
- **D5.9** ADR 0001 recorded: the app is read-only; collecting happens outside it.

## Round 6 — 2026-11-04

- **D6.1** The app allows in-app editing of the **user's own data only**: Verdicts, Me notes, approving/rejecting Unreviewed Insights, flagging Conflicts. External content collection stays outside the app. ADR 0001 amended.
- **D6.2** Phase 3 (domain modeling) complete → Phase 4 (spec-kit).

## Spec clarify, feature 001 — 2026-11-09

- **D7.1** All content lives in a separate **private content repository**, configured by path. The public code repo has only the format docs and a user-written demo dataset (FR-026a).
- **D7.2** One Verdict per Matchup per Patch; same-Patch edits replace it, and older Patches are kept as history (FR-022, FR-022a).
- **D7.3** The user's own data is stored in separate files from Claude-collected content, and the app auto-reloads on change (FR-026b, FR-026c).
- **D7.4** The Data Dragon catalog is refreshed by a separate command outside the app; the app never touches the network (FR-001, FR-001a).

## Stack — 2026-11-09

- **D8.1** Stack approved → ADR 0004: Next.js (TS, local), YAML content + Zod (+ generated JSON Schema), no database in 001, Tailwind, D3, Vitest + Playwright, catalog refresh as a CLI script.

## Analyze remediation, feature 001 — 2026-11-09

- **D9.1** `/speckit-analyze` found 1 critical, 1 high, 3 medium and 4 low issues; all 9 fixed. The key one: `demo-content/` (public) holds only user-written examples; real collected content goes only in the private content repo (constitution V). Content-collection tasks added for SC-001/SC-002 (T022a, T049a) and a Claude-authoring check for SC-008 (T030a).

## Tickets, feature 001 — 2026-11-09

- **D10.1** 17 vertical-slice tickets approved and written to `.scratch/001-matchup-knowledge-base/issues/` (local markdown tracker). 15 are `ready-for-agent`; 15 and 16 (content collection) are `ready-for-human`. Planning for feature 001 is complete. Feature 002 (statistics collector) is a separate spec cycle.

## Repositories — 2026-11-09

- **D11.1** Public code repo: `al1-yz/FLC-League` (remote `origin`). Private content repo: `al1-yz/FLC-League-private`, cloned at `/home/kcab/FLC-League-private`.

## Art direction — 2026-11-09

- **D12.1** Art direction changed to **"Antique Gold & Deep Violet"** (#B9A38B / #2C1F33; `design-references/palette-antique-gold-deep-violet.png` (private content repo)). It supersedes the teal accent from D1.14; the original reference image is kept for layout only. Luxurious and elegant: Fraunces display serif + Jost text (self-hosted), animated ambient patterns (drifting glow, art-deco fan pattern, gold title glint, drawn ornaments, staggered reveals), with data shown high-contrast and static. Motion respects `prefers-reduced-motion`.

## Matchup redesign — 2026-11-09

- **D13.1** No compound Sections: every "&" Section is split (e.g. Wave management / Lane priority, Runes / Summoner spells, All-in windows / Kill windows, Early / Mid / Late game, Overview / Difficulty, Trading patterns / Trading stance, Roaming / Map pressure). Sections are grouped: Overview, Game timeline, Trading, Windows, Build, **General Concepts** (Tethering, Wave management, Lane priority, Roaming, Map pressure: shown inside the Matchup and also as standalone General Concept pages), Statistics. Mid has 22 Sections, Bot 21. Supersedes the 15-section list of D3.6.
- **D13.2** Dashboard-style Matchup page (user reference image): the Focus Champion's **skin splash art** as full-page background (skin chosen per champion in `config/skins.yaml`, e.g. Dark Star Orianna; downloaded from Data Dragon by the catalog refresh into the private Content Repository), two champion panels joined by animated flow lines to a central orb, and a particle-wave Game timeline above the grouped details. The gold/violet palette (D12.1) is kept.
- **D13.3** Ticket 02 (catalog refresh) was done early, because the splash backgrounds depend on it. `.env.local` points the app at the private content repo.

## Riot API — 2026-11-09

- **D14.1** Riot approved the **personal API key** (D4.1 done). The key lives only in `.env.local` as `RIOT_API_KEY` (git-ignored) and is never pasted into chat, committed, or written to the content repo. It is used by feature 002 (statistics collector); feature 001 never touches the network.

## Step-by-step redesign — 2026-11-11

- **D15.1** General Concepts are **removed from the Matchup page** and live only on their own General Concept pages (ticket 10). The Matchup template is now 17 Sections (Mid) / 18 (Bot) in 6 groups. Supersedes the General Concepts group of D13.1. FR-019 (Section → concept links) stays: Matchup Sections may still link out to concepts.
- **D15.2** Palette changed to **"Velvet Fjord"** (#23211B, #504C48, #988382, #B8B3CA, #E5B8A8; `design-references/palette-velvet-fjord.webp` (private content repo)); blush is the glowing accent, lavender is for opponent/secondary data. Supersedes D12.1. Type: **Aeonik** is used when installed locally (it's a commercial font and can't be bundled or committed); otherwise **Geist** (OFL), which is close in style.
- **D15.3** The Matchup Sections are presented as a **connected step-by-step game plan** (`design-references/reference-step-flow.png` (private content repo)): Read the lane → Know the spikes → Early game → Trade → Pick your windows → Mid game → Late game → Build for it, with a step rail on the particle wave. This replaces the category cards. Presentation only; the content model is unchanged.
- **D15.4** A **statistics analysis prototype** (`/prototype/stats`, clearly marked sample data) explores a gamified view: ring KPIs, tier badge, an influence map of opponents, an archetype "handshake" diagram, win rate by game length with Early/Mid/Late bands, level-spike bars, and a build quest line. Real data comes with feature 002; awaiting the user's review.

## FLC experience redesign — 2026-11-11

- **D16.1** Product renamed **FLC**: "Focus. Learn. Climb." / "Full Lane Control" (was LoLMechs). The UI, CLAUDE.md, CONTEXT.md and constitution title are updated (constitution v1.0.1, PATCH). The local folder and repo names are unchanged.
- **D16.2** **No sidebar.** Navigation is a floating, rounded **top bar** with lane menus listing the Focus Champions. A **landing page** shows an original, procedurally drawn misty fjord with falling snow (inspired by the Freljord mood, not Riot artwork), a large thin "FLC" title, and numbered lanes ("01 Mid lane", "02 Bot lane").
- **D16.3** **Focus Champion page** (ticket 07, started): a glass capsule over the splash art, laid out like a weather card. The lane glyph and name sit where the weather goes, the champion's name is the "place", and the "readings" are **Archetype** and **species**. Species is a new optional ChampionProfile field filled from a Source (it isn't in Riot game data); it shows "—" until set. The Matchup list follows below.
- **D16.4** The **Matchup page is an architectural analysis sheet**: a title block of specs, an exploded "phase stack" (power spikes, early, mid, late) with leader-line labels, circular detail callouts (Trading, Windows, Build), a lane section measured by level 1–18, and coach notes as numbered annotations. Replaces the step cards of D15.3.

## Ethereal review — 2026-11-11

- **D17.1** Top bar shows only "FLC" (no subtitle), with navigation centred. The landing drops the numbered lane lists; under FLC sits "Focus · Learn · Climb", and a lower text block reads "Full Lane Control" with a short description, no numbers.
- **D17.2** **Ethereal split scene** (`design-references/reference-ethereal-split.png` (private content repo)): images are sharp on the right and dissolve into blur and mist on the left. Used for the landing photo and for champion splash backgrounds. The procedural fjord is removed. The landing photo goes in `public/landing/fjord.jpg` and must be public-domain/CC0 or the user's own (source recorded in `public/landing/README.md`); a soft gradient is shown until then.
- **D17.3** **Flow over analysis feel.** The dark sheet box is removed. Game-phase plates float, and a glowing current with travelling lights weaves through them on curved leader lines. Detail callouts breathe and have slowly turning orbits, and the lane line undulates. Coach notes become a **river**: they alternate along a winding dotted line and drift in out of the mist as you scroll.

## Backgrounds — 2026-11-11

- **D18.1** Champion splash art is **no longer used as a page background** (Data Dragon splashes look low-resolution at full screen). Champion and Matchup pages use a **Velvet Fjord palette scene**: slowly drifting lavender, blush, mauve and stone light over midnight, with the same blur-left treatment. Splash art remains only in the champion capsule's small circle.
- **D18.2** Landing photo: "Kenai Fjords National Park (18d2be72…)" by Victoria Stauffenberg (US National Park Service, **public domain**), stored at `public/landing/fjord.jpg`, source recorded in `public/landing/README.md`.

## Statistics prototype restyle — 2026-11-11

- **D19.1** The statistics prototype follows the ethereal flow: palette scene, no boxes, floating key figures with orbiting rings, an influence map with curved currents and travelling lights, flowing handshake ribbons, a smooth game-length curve with a moving point, growing level-spike bars, plus a new **damage profile** and **phase strength** (sample data). The build quest becomes a winding trail. Sections drift in on scroll. Still sample data; real figures come with feature 002.

## Ticket 03 — 2026-11-11

- **D20.1** Validation reports instead of throwing. Entry-level rule breaks drop only that entry, file-level ones drop the file, and every issue is listed at `/validation`, with a count in the top bar. A new **R-SHAPE** rule covers malformed entries and files. Insight ids are unique across the whole repository (the first occurrence wins).

## Readability — 2026-11-11

- **D21.1** Base font size is 18px (112.5%). Tiny labels are at least about 0.78rem, extralight is raised to light, and light body text to normal. The muted and faint text colors are brightened (#d2cbc5, #a69d97), and chart text is scaled up about 30%.

## Round 7 — Dopa takeaways — 2026-12-02

Ideas A–G from a Dopa stream (no transcript stored); the takeaways note was moved to the private Content Repository (`notes/dopa-takeaways.md`) to keep third-party content out of the public repo.

- **D22.1** **Dopa** approved as a Source: `kind: coaching`, `medium: video`, Mid lane education. Video: https://www.youtube.com/watch?v=3youemYSt4Q
- **D22.2** (A) New Matchup Section **Recall plan** (`recall-plan`) in the Game timeline group, after Power spikes. Its Insights may carry `recall: { level?: 1–18, wave?: short text }`, at least one field when present. Mid has 18 Sections, Bot 19 (updates D15.1).
- **D22.3** `section-concepts.yaml` maps `recall-plan → [recall-timing]`; `trading-patterns → [trading]` stays.
- **D22.4** Recall plan is drawn as its own plate in the phase stack (D16.4), between Power spikes and Early game.
- **D22.5** (B) Stance follows runes is an **authoring rule only**: a Runes Insight is paired with a credited Trading stance Insight for the stance that page implies. No schema change.
- **D22.6** (C) `trading-patterns` Insights may carry an optional `pattern: { setup, trade, followUp }` (all three required when present); `claim` holds why it works.
- **D22.7** (D) New General Concepts: `side-lane-fog` (Side-lane fog use), `push-depth` (Push depth vs threat), `attention-budget` (Attention budget). Extends D4.2.
- **D22.8** Learning from stomps is a study method, not a General Concept. It lives in a private note `notes/how-to-study.md` in the Content Repository, with no app page; the stomp finder's UI text refers to it.
- **D22.9** (E) Feature 002 includes a **stomp finder**: lopsided games for a Matchup (big laner gold/kill gap at 10–15 min), showing match ID, diffs and key timeline events from Riot timeline data. No PUUIDs (D3.12). Thresholds and replay access are decided in the 002 spec.
- **D22.10** (F) **Mastery** is per Focus Champion: `me/mastery.yaml` entries `{ champion, level: 1–10, date }`, editable from the Focus Champion page (D6.1); the latest entry is current. Verdicts show the mastery held on their date; the Verdict schema is unchanged. A tooltip gives the scale anchors in our own words, credited to Dopa.
- **D22.11** (G) Opponent threat notes **dropped**: the push-depth threats are mainly junglers (out of scope, D1.6); lane opponents' catch tools fit Kill / All-in windows.
- **D22.12** A, B, C, D, F are an **amendment to feature 001** (new tickets plus spec, content format and CONTEXT.md updates). E goes into the feature 002 spec cycle.
- **D22.13** Dopa Insights are collected now as Unreviewed where today's schema fits (concept Insights; Orianna vs Lucian as plain trading-patterns / early-game claims); `pattern` and `recall` tags are added once the schema supports them.
- **D22.14** First collection pass (2026-12-02): Dopa + 7 Coach Mysterias videos → 15 General Concept files, 6 mid Matchup files (Syndra–Zed, Orianna–Viktor, Akali–Twisted Fate, Akali–Syndra, Akali–Fizz, Lucian–Orianna), 1 Archetype Matchup (Assassin–Control Mage) and `notes/how-to-study.md`, all Unreviewed, in the private Content Repository. Video patches are unconfirmed and set to 16.22 for now. VeigarV2 is collected in a separate session.

## Round 8 — converging Sources — 2026-12-02

- **D24.1** An Insight may credit several Sources: the first keeps `source`/`link`/`locator`; others go in an optional `alsoCredited: [{source, link, locator}]`. Single-source Insights are unchanged. Review status applies to the merged Insight as a whole.
- **D24.2** Converging content becomes one Insight, in our own words, crediting all Sources. If a Source goes deeper on the same idea, its detail is added to that Insight and it joins the credits. Example: one Source says recalling on wave 3 is bad, another explains why or says wave X is better. That becomes one Insight. Related but different topics stay separate.
- **D24.3** Diverging content: one Insight per position, each credited, linked as a Conflict; each side's text briefly states what the other side holds. Conflicts are extended from Matchup files to General Concept and champion files (`conflicts: [{id, insights: [a, b]}]` in the file).
- **D24.4** Constitution Principle I amended to "one or more Sources" → v1.1.0.
- **D24.5** Today's content is merged now. App display of `alsoCredited` and of Conflicts in concept/champion files are new tickets in the feature 001 amendment; until then the app shows only the first credit. A merged Matchup Insight takes the newest Patch of its Sources.

## Focus Champion change — 2026-12-02

- **D23.1** **Ahri replaces Zed** as a Mid Focus Champion (Mid: Ahri, Akali, Orianna). Supersedes the Zed part of D1.8. Zed stays as an Opponent. Ahri is classified Burst Mage (primary) + Assassin (secondary); this was Claude's default and the user can change it.
- **D23.2** Ahri's background uses a user-supplied Risen Legend Ahri splash (`splash-hd/ahri.jpg`, 2000×1125, private repo); `config/skins.yaml` names "Risen Legend Ahri" for the Data Dragon fallback.
- **D23.3** Champion-specific content is split by session: VeigarV2 (mid lane and player analysis) in this session; Peng (Ahri one-trick), Pobelter and Young (Akali) in another session.
- **D23.5** Patch numbering: the client calls the Worlds 2026 patch **26.20** (released 2026-10-07); Data Dragon numbers the same patch **16.20**. The catalog uses the Data Dragon number.
- **D23.6** **Insights don't need a Patch.** The Patch is for tracking which patch we're on and what it changed, mainly for statistics (our own and the third-party references like LoLalytics/DPM). Insights keep their `noted` date. Supersedes the Insight part of D4.3 / R-PATCH; to be implemented with the feature 001 amendment (patch becomes optional; Insights without one are never marked outdated). Until then, collected Insights carry a placeholder Patch.
- **D23.7** The Dopa stream is about 7 years old: its fundamentals (General Concepts) are what matter; its matchup specifics (Lucian–Orianna) may be outdated. The Mysterias videos are from 2026; the Knight vs Chovy review is Worlds 2026 (26.20).
- **D23.8** Veigar v2 approved and collected (8 videos, 2025–2026): 74 General Concept Insights across 10 concepts (minion aggro rules, freezes, the 7-minute recall, lane position, roam timers, side-lane play, objectives), new Matchups Ahri–Cassiopeia, Anivia–Orianna and Akali–Orianna, 7 more on Akali–Twisted Fate (Worlds 2026, 16.20), and the timeline practice method in `notes/how-to-study.md`. All Unreviewed. Insight ids carry a `vv2` segment so parallel collection sessions can't collide.
- **D23.9** Until the Patch becomes optional, Matchup Insights get the patch of the games shown when known (Worlds 2025 = 25.19, Worlds 2026 = 26.20), otherwise the patch live on the video's upload date (Riot's patch schedule), otherwise a placeholder. Client 25.x/26.x = Data Dragon 15.x/16.x. The Mysterias videos have no dates yet, so they keep the placeholder.
- **D23.10** Champion specialists collected in this session (the separate session was dropped): Akali (Coach Mysterias guide 26.5, Young 26.23, Pobelter 26.23), Ahri (Peng 26.1/26.9/26.12), Orianna (Shok 26.20/26.21), plus Young's laning, Worlds-analysis and macro videos. New Sources: young, pobelter, peng, shok. Champion-level Insights now live in `champions/<id>.yaml`; new mid Matchups: Akali vs Katarina, Lissandra, Taliyah, Annie, Zilean, Qiyana; Ahri vs Viktor, LeBlanc, Lucian, Corki, Orianna; Orianna vs Galio, Yone, Sylas; new concept file `roaming`. All Unreviewed. 2026 patch dates come from Riot's schedule (26.1 Jan 8 … 26.23 Nov 18, 26.24 Dec 9).
- **D23.4** The Syndra–Zed Matchup file stays in the Content Repository, but it no longer loads in the app (R-FOCUS: neither champion is a Focus Champion). Its Zed lessons are also in the Assassin–Control Mage Archetype Matchup.

## Round 9 — before pushing the amendment — 2026-12-03

- **D25.1** **General Concepts read as one text in our own words, like a paper.** Each concept file gets an `article` (parts with an optional heading and our text) written from its Insights. The credits go at the end, in a **References** list built from every Source the file's Insights and terms credit, with links to each moment. The Insights stay in the file as the evidence the article is written from. Conflicts are described in the text without names. Archetype Matchup, champion and Matchup pages keep showing who says what. Until a concept's article is written, its credited Insights show instead.
- **D25.2** **A Source is signed inline only when it names a strategy**, such as the 7-minute recall. Named strategies are `terms` in the concept file (name, Source, link, timestamp, optional `alsoCredited`) and the article cites them with `[[term-id]]`. Today's terms: 7-minute recall, reset trap, recall bait (Coach Mysterias; the 7-minute recall also by Veigar v2), cope plays (Veigar v2), object permanence (Young), cheating a wave (Coach Mysterias), attention budget and mastery scale (Dopa).
- **D25.3** **No review of collected Insights.** The coaches are trusted Sources, so the Unreviewed badge, the review page, approve/reject and user-flagged Conflicts are removed. Supersedes D5.4/I13 and FR-024, FR-025, FR-035. `collectedBy` stays in the files as plain information. The user still adds their own notes (Me notes). Conflicts are written in the content files. With the reject operation gone, the app never writes outside `me/`.
- **D25.4** **Top bar: Search on the right, nothing else.** The Patch and the review count are removed; the right side uses the same style as the navigation items. A content problem still shows a warning link next to Search, but only while there is one, so with clean content only Search shows. Supersedes the Patch part of D16.2/D17.1.
- **D25.5** The Lane menus close after you pick a champion, even with the pointer still over them.
- **D25.6** `matchups/mid/syndra--zed.yaml` is deleted (supersedes D23.4): neither champion is a Focus Champion, and its Zed lessons are in the Assassin–Control Mage Archetype Matchup. The content now loads with no issues.

## Round 10 — ideas from the remaining Sources — 2026-12-26

- **D26.1** **Practice goals.** One goal per phase (early, mid, late), kept in `me/`, shown on Before the game, and swapped out when mastered. The Verdict asks whether each was met, partly met or missed. From Veigar v2's timeline method and Coach Mysterias' one objective per game. Amendment to feature 001.
- **D26.2** **Plan or execution.** The Verdict gets an optional one-click answer: the plan worked, the plan was wrong, or the execution was wrong (Coach Mysterias). Recording a Verdict must stay under 30 seconds (SC-004).
- **D26.3** **Open questions.** The user can write a question on a Matchup. It's a kind of Me note, listed at the top of the Matchup and on Before the game until the user writes its answer.
- **D26.4** **Opponent cooldowns.** The Catalog refresh also stores each champion's base Q/W/E/R cooldowns per rank from Data Dragon. The Matchup and Before the game pages show the Opponent's, with a note that ability haste lowers them. No network at runtime (FR-040 unchanged).
- **D26.5** **Reference games** join the stomp finder (D22.9) in feature 002's scope: high-elo games of a Matchup to compare wave management and ability use with. Details belong to the 002 spec.
- **D26.6** Faker's champion in Young's Knight vs T1 video is **Locke**, so the Matchup is Locke–Orianna. Collected from that video.
- **D26.7** Orianna–Syndra (ticket 15) was collected in another session: 34 Insights, 3 Conflicts and a LoLalytics Reference.

## Round 11 — details of the D26 features — 2026-12-26

- **D27.1** **Game log.** "Goal met?" (D26.1) and "plan or execution?" (D26.2) belong to one game, so they go in a log entry per game, not on the Verdict, which stays one overall opinion per Patch. One "After the game" form saves both; everything beyond the Verdict is optional.
- **D27.2** **Goals are for the role**, one set for every champion: at most one current goal per phase.
- **D27.3** A goal is **free text** with an optional link to a General Concept.
- **D27.4** Goals are set and marked mastered on the **home page**; past goals stay as history. Before the game only shows them.
- **D27.5** An answered question leaves the open list and **stays on the Matchup with its answer**. A question may be attached to a Section.
- **D27.6** The Matchup page shows **both champions'** cooldowns, since trading cooldowns means comparing them; Before the game shows only the Opponent's.
- **D27.7** Locke's primary Archetype is **Assassin**.
- **D27.8** The D26 features are built before the feature 002 spec.

## Round 12 — Feature 002: games and statistics — 2026-12-27

Measured first with the user's key: 149 ranked games on BR, EUW and KR, all Patch 16.24 (81 Mid or Bot lanes with a Focus Champion). Details in `docs/research/data-sources.md` (d).

**Scope**
- **D28.1** The game lists and our own statistics are built in the **same feature**.
- **D28.2** **No replays.** Other players' replays are limited to ten downloads an hour, expire each Patch and need the player's name. A game is studied through its **game sheet** instead, so the app never looks up player names.
- **D28.3** **China is not possible**: Riot's API has no Chinese server. Servers stay BR, EUW and KR (D3.11).
- **D28.4** Collecting is a **command the user runs**: one hour by default, continuing where the last run stopped, one run covering all three servers. It covers all six Focus Champions against every Opponent.

**Games**
- **D28.5** **Stomp** = at 15 minutes the two laners are at least **1,500 gold, 40 CS or 1,500 XP** apart; one is enough. Every list shows all three gaps and can be ordered by any of them. The user kept 1,500 gold (half an item) over a stricter 2,500, and asked for CS to count: 40 CS is a lot in high elo. The XP limit is Claude's proposal. In 174 sampled lanes: 32%, 7% and 18% reach each limit, 38% at least one.
- **D28.6** Solo queue **reference games** are **Challenger only**, highest LP first, with the server shown, and not stomps.
- **D28.7** **Pro games** come first as references: Chovy, Faker, Knight and Bdd for Mid; Ruler, Viper and Gumayusi for Bot. Other pros in the same Matchup are listed below them, separately. **Corrected 2026-12-27 (Round 12):** for Mid the reference is **Chovy**. Faker, Knight and Bdd are shown only when Chovy has no game of the Matchup. For Bot it is **Ruler**, then Viper, Gumayusi and Peyz.
- **D28.8** A Matchup lists pro games of the **last 12 months**. General Concepts may have **older pro games, from 2023 on**, attached by hand with a note on what to look at, mostly from the players of D28.7.
- **D28.9** The user's **own games** are included (ranked solo queue only) at any rank, marked as theirs, and never counted in statistics. The Riot ID lives only in `.env.local` (`RIOT_ID`). Filling in the game log automatically is a later feature.
- **D28.10** Games and statistics have their **own page** per Matchup (Pro, Challenger, Stomps, Yours). The Matchup page only links to it: the user doesn't want longer pages.
- **D28.11** A **game sheet** shows the gold, CS and XP gap per minute, when each laner reached levels 2, 3, 6 and 11, first back and item order, runes, summoner spells, skill order, lane kills and deaths, and the video link when a pro game has one.
- **D28.12** Each game has a **"What decided it?"** note (Dopa's stomp review). One of the user's own games can be **compared** with a reference game on the same charts (Coach Mysterias's review); built last.

**Statistics**
- **D28.13** Each Matchup shows win rate, average gold, CS and XP gap at 15 minutes, and win rate by game length.
- **D28.14** **Statistical difficulty** from the champion's win rate: 1 at 53% or more, 2 from 51%, 3 from 49%, 4 from 47%, 5 below. Hidden under 100 games and never blended with the Verdict (D3.5, D3.10).

**Sources and storage**
- **D28.15** **Leaguepedia** may be read automatically through its public API, credited. This amends constitution II.
- **D28.16** **Pro players' names** in official tournament games may be stored and shown. Solo queue players stay anonymous. This amends D3.12.
- **D28.17** **gol.gg and LoLalytics**: links and hand-copied, credited numbers only. Neither gives permission to collect automatically.
- **D28.18** A game sheet is kept for **every** game with a Focus Champion, since D29 needs item timings from all of them (first agreed only for listed games, then widened). Other games keep one line for Archetype figures. Solo queue games more than three Patches old are deleted; pro and own games stay.
- **D28.19** Game-length groups: under 25, 25–30, 30–35 and over 35 minutes.
- **D28.20** The user works on this project on **one PC only** from now on, so collected games stay on it in one local file (ADR 0005). Plan approved.

## Next feature idea: path to victory — 2026-12-27

- **D29.1** After feature 002, **Claude analyses the collected games** to find what changes a Matchup's odds and builds a "path to victory" from it. The user's example: Orianna wins 39% against a champion, but 45% once she finishes a certain item. To be discussed in its own round (feature 003).
- **O** To settle then: how to avoid mistaking a lead for a cause (players who finish an item early are often already ahead, so games must be compared at a similar gold gap); how many games a branch needs; where the result is shown. The analysis happens outside the app (constitution V: no AI inside it).
