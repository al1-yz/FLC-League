# Content format guide

This is the single guide for writing content that FLC reads. It is written for Claude (who collects
most of the content) and for the user. Everything here is checked: the examples in this file are
loaded by a test and must produce zero validation issues.

The machine-readable version is the JSON Schema in `docs/content-schema/`, generated from the same
shapes with `npm run schema:generate`. The schema covers the shape of one file; this guide also
covers the rules that span files.

## The Content Repository

All content lives in a separate, private folder. The app finds it through `LOLMECHS_CONTENT_DIR`
(set in `.env.local`). The public code repository holds no collected content.

```
<content repository>/
├── catalog/                              # written ONLY by `npm run catalog:refresh`
│   ├── catalog.json
│   ├── icons/<championId>.png
│   └── splash/<championId>.jpg           # Focus Champions only
├── config/
│   ├── focus-champions.yaml
│   ├── reference-players.yaml
│   ├── archetypes.yaml
│   ├── skins.yaml
│   └── section-concepts.yaml
├── sources/<sourceId>.yaml
├── champions/<championId>.yaml
├── matchups/<lane>/<a>--<b>.yaml         # a < b alphabetically
├── concepts/<conceptId>.yaml
├── archetype-matchups/<lane>/<archA>--<archB>.yaml
├── games/games.db                       # collected games; ignored by git (ADR 0005)
└── me/                                   # written ONLY by the app
    ├── verdicts.yaml
    ├── notes.yaml
    ├── mastery.yaml
    ├── goals.yaml
    ├── games.yaml
    ├── questions.yaml
    └── game-notes.yaml
```

### Who writes what

| Folder | Writer | Notes |
|---|---|---|
| `catalog/` | `npm run catalog:refresh` | Never edit by hand. |
| `config/`, `sources/`, `champions/`, `matchups/`, `concepts/`, `archetype-matchups/` | Claude or the user, in an editor | The app never edits the text of these files. |
| `games/` | `npm run games:collect` | Collected games. Not text; read it through the app. |
| `me/` | The app | The user's Verdicts, Me notes, mastery per Focus Champion, practice goals, game log and questions. Never write here by hand. |

Collected Insights are not reviewed in the app (D25.3): the coaches are trusted Sources. Write each
Insight in **block style**, one `- ` item per entry, as in the examples below.

## Rules for every Insight

- **Paraphrase.** The `claim` is in your own words. Never paste a transcript or a guide's text.
- **Credit.** Every Insight names a `source` (a file under `sources/`) and a `link` where the claim
  can be checked. If the Source's `medium` is `video`, a `locator` timestamp is required.
- **Several Sources, one Insight.** When Sources make the same point, write one Insight in your own
  words and credit them all: the first in `source`/`link`/`locator`, the others in
  `alsoCredited: [{ source, link, locator }]`, with the same rules. If one Source goes deeper on the
  same idea, add its detail to that Insight and credit it there. When Sources disagree, write one
  Insight per position, each briefly saying what the other side holds, and link them as a Conflict.
- **Quote sparingly.** `quote` is optional: one sentence, at most 200 characters.
- **Patch.** Optional on Matchup, champion and Archetype Matchup Insights. When given, it looks like
  `"16.22"` (quoted, so YAML keeps it a string), and an Insight from an older Patch is marked
  possibly outdated. Without one, the Insight is never marked outdated; `noted` still dates it.
  General Concept Insights must not have one.
- **Ids.** Lowercase letters, digits and dashes. Each Insight id is unique across the whole
  repository. A good pattern is `<lane>-<a>-<b>-0001` for Matchups and `<subject>-0001` elsewhere.
- **`collectedBy`.** Use `claude` for what Claude collects and `user` for what the user writes by
  hand. It is information only; the app shows both the same way.
- **`noted`** is the day you collected the Insight, as `YYYY-MM-DD`.

## Sources

One file per Source. The file name is the Source id used by Insights.

```yaml file=sources/coach-example.yaml
name: Coach Example
kind: coaching            # official | third-party-statistic | coaching
medium: video             # video | article | podcast | data | other
homeLink: https://www.youtube.com/@coach-example
```

```yaml file=sources/coach-two.yaml
name: Coach Two
kind: coaching
medium: article
homeLink: https://coach-two.example.com
```

```yaml file=sources/stats-example.yaml
name: Stats Example
kind: third-party-statistic
medium: data
homeLink: https://stats.example.com
```

## Config

```yaml file=config/focus-champions.yaml
# The champions the user plays, per Lane. Every Matchup needs at least one of them.
mid: [akali, orianna, zed]
bot: [ezreal, kaisa]
```

```yaml file=config/reference-players.yaml
# Whose pro games to copy from, by their exact Leaguepedia name. Each list is a group: the next group
# is used only when nobody above it played the Matchup.
mid:
  - [Chovy]
  - [Faker, Bdd]
bot:
  - [Ruler]
```

```yaml file=config/archetypes.yaml
# The approved Archetype list. Champion profiles and Archetype Matchups use these ids.
- { id: control-mage, name: Control Mage }
- { id: assassin, name: Assassin }
```

```yaml file=config/skins.yaml
# Splash art per Focus Champion: the exact Data Dragon skin name. Missing means the default skin.
# Run `npm run catalog:refresh` after changing this; it prints the available names on a miss.
orianna: Dark Star Orianna
```

**HD splash art.** Data Dragon's splash art is at most 1215×717, which looks soft as a full-screen
background. To use a sharper copy of the same art, save it as `splash-hd/<championId>.jpg` (or
`.png`, `.webp`) in the content repository and run `npm run catalog:refresh`: it is scaled to at
most 3840 px wide and replaces the Data Dragon splash. The League of Legends Wiki keeps full-size
originals as `File:<Champion>_<Skin>Skin_HD.jpg` (for example `Orianna_DarkStarSkin_HD.jpg`).
Keep the skin in `config/skins.yaml` matching the image, so its name shows correctly.

```yaml file=config/section-concepts.yaml
# Which General Concepts each Matchup Section applies. Keys are Section ids, values are concept ids.
early-game: [wave-management]
trading-patterns: [wave-management]
```

## Matchup

File: `matchups/<lane>/<a>--<b>.yaml`, with the two champion ids in alphabetical order, both in
the file name and in `champions`. A Matchup is one file whichever side the user plays.

Sections, in display order:

| Group | Section ids |
|---|---|
| Overview | `overview`, `difficulty`, `win-conditions`, `support-influence` (bot only) |
| Game timeline | `power-spikes`, `recall-plan`, `early-game`, `mid-game`, `late-game` |
| Trading | `trading-patterns`, `trading-stance`, `cooldown-windows` |
| Windows | `all-in-windows`, `kill-windows`, `defensive-windows` |
| Build | `runes`, `summoner-spells`, `itemization` |
| Statistics | `statistics` |

Each Section holds one topic. Wave management, lane priority, roaming and other fundamentals are
General Concepts, not Matchup Sections.

```yaml file=matchups/mid/orianna--syndra.yaml
lane: mid
champions: [orianna, syndra]
insights:
  - id: mid-orianna-syndra-0001
    section: trading-patterns
    about: syndra                 # orianna, syndra or both
    pattern:                      # optional, only in trading-patterns: the three steps of the trade
      setup: Syndra waits for Orianna to walk up to place the ball.
      trade: Q, then E through the sphere to stun her.
      followUp: Back off before Orianna's Shockwave is ready again.
    claim: >-
      Syndra wins short trades while her E is up, because she can stun Orianna as she steps
      up to place the ball.
    quote: "Never walk into her E range while she still has it."
    source: coach-example
    link: https://www.youtube.com/watch?v=example1
    locator: "07:42"              # required, because coach-example is a video Source
    patch: "16.22"
    noted: 2026-11-09
    collectedBy: claude
  - id: mid-orianna-syndra-0002
    section: power-spikes
    about: orianna
    spike: { level: 6 }           # only in power-spikes
    claim: Orianna's level 6 turns any stun-free trade into a kill threat with Shockwave.
    source: coach-example
    link: https://www.youtube.com/watch?v=example1
    locator: "03:10"
    patch: "16.22"
    noted: 2026-11-09
    collectedBy: claude
  - id: mid-orianna-syndra-0003
    section: power-spikes
    about: orianna
    spike: { item: "3157" }       # an item id from the Catalog
    claim: With Zhonya's Hourglass, Orianna can stand inside Syndra's full combo and answer it.
    source: coach-example
    link: https://www.youtube.com/watch?v=example2
    locator: "11:05"
    patch: "16.22"
    noted: 2026-11-09
    collectedBy: claude
  - id: mid-orianna-syndra-0004
    section: runes
    about: orianna
    claim: Phase Rush is the safer keystone, because it lets Orianna walk out after a stun.
    source: coach-example
    link: https://www.youtube.com/watch?v=example1
    locator: "01:20"
    patch: "16.22"
    noted: 2026-11-09
    collectedBy: claude
  - id: mid-orianna-syndra-0005
    section: runes
    about: orianna
    claim: Summon Aery is better, because the lane is decided by poke before level 6.
    source: coach-example
    link: https://www.youtube.com/watch?v=example2
    locator: "00:45"
    patch: "16.22"
    noted: 2026-11-09
    collectedBy: claude
  - id: mid-orianna-syndra-0006
    section: recall-plan
    about: orianna
    recall: { level: 6, wave: after crashing wave 7 }   # optional, only in recall-plan: a level, a wave, or both
    claim: Recall at 6 once wave 7 crashes, so Orianna comes back with her first item before Syndra's.
    source: coach-example
    link: https://www.youtube.com/watch?v=example1
    locator: "09:30"
    alsoCredited:                 # other Sources that make the same point
      - { source: coach-two, link: "https://coach-two.example.com/orianna-recalls" }
    noted: 2026-11-09             # no patch: optional
    collectedBy: claude
references:
  - id: mid-orianna-syndra-ref-01
    source: stats-example
    link: https://stats.example.com/orianna/vs/syndra
    forChampion: orianna          # one of the two champions
    rankFilter: emerald_plus      # emerald_plus | diamond_plus | master_plus
    patches: "16.22"              # or { from: "16.20", to: "16.22" }
    games: 412                    # below 100 the app shows "insufficient data"
    winRate: 50.8
    extra: { "Delta vs average": "+0.6" }
    recorded: 2026-11-09
conflicts:
  - id: mid-orianna-syndra-c01
    insights: [mid-orianna-syndra-0004, mid-orianna-syndra-0005]
```

Notes:

- **Conflicts** link two Insights of this Matchup that are in the same Section and disagree. The app
  shows them side by side and never picks a winner. Write one when two Sources contradict each
  other; do not merge them into one claim.
- **References** are figures read by hand from a statistics site. Each one stays separate; never
  average two of them. Only Emerald and above is accepted.
- An empty Section is fine. The app shows a gap marker.

## Champion profile

File: `champions/<championId>.yaml`. Holds the Archetypes and Insights about the champion in
general (not tied to a Matchup).

```yaml file=champions/syndra.yaml
primaryArchetype: control-mage
species: Human
insights:
  - id: syndra-0001
    claim: Syndra is strongest when she has had time to stack spheres before a fight starts.
    source: coach-example
    link: https://www.youtube.com/watch?v=example3
    locator: "02:15"
    patch: "16.22"
    noted: 2026-11-09
    collectedBy: claude
```

`secondaryArchetype` is optional and must differ from the primary. A champion file may also hold
`conflicts`, like a General Concept file. A champion without a profile
file, or without Archetypes, is shown as "not classified".

## General Concept

File: `concepts/<conceptId>.yaml`. A patch-independent fundamental. Its Insights have **no**
`patch`, `section`, `about` or `spike`.

The page shows the concept as one text, the **`article`**, written in our own words from the
Insights, like a paper (D25.1). No coach is named in the text, and disagreements are described
without names. Every Source the Insights and terms credit is listed automatically under
**References** at the end. The Insights stay in the file as the evidence the article is written
from, and they show instead while a concept has no article yet.

- `article` is a list of parts, each with an optional `heading` and a `text`. Split paragraphs with
  a blank line (use `text: |`). Lines starting with `- ` become a list. `**bold**` is allowed.
- A Source is signed inline only when it **named a strategy** (D25.2), such as the 7-minute recall.
  Add the strategy to `terms` (`id`, `name`, `source`, `link`, `locator` for video, optional
  `alsoCredited`) and write `[[term-id]]` in the text; the page shows the name with its credits.
- `games` attaches **pro games to see the concept in** (D28.8), from 2023 on. `game` is Riot's id of
  the game or, when it has none, Leaguepedia's GameId; `source` and `link` (and `locator` for video)
  say who points to it; `note` says what to look at; `as` is the
  champion to look at. The next `npm run games:collect` fetches its sheet.

```yaml file=concepts/wave-management.yaml
name: Wave Management
summary: Controlling where the minion wave meets, to make trades and recalls safe.
insights:
  - id: wave-management-0001
    claim: Freezing near your own tower denies farm and exposes the opponent to ganks.
    source: coach-example
    link: https://www.youtube.com/watch?v=example4
    locator: "04:30"
    noted: 2026-11-09
    collectedBy: claude
  - id: wave-management-0002
    claim: In solo queue a freeze rarely holds, so pushing and roaming usually pays more than freezing.
    source: coach-two
    link: https://coach-two.example.com/freezing
    noted: 2026-11-09
    collectedBy: claude
games:
  - game: LOLTMNT02_488293
    lane: mid
    date: "2026-11-08"
    title: Mid One (Orianna) vs Mid Two (Locke), Worlds 2026 semifinal
    as: orianna
    source: stats-example
    link: https://stats.example.com/worlds-2026
    note: Watch how the wave is held in front of the tower between 3:00 and 5:00.
conflicts:                        # also allowed in champion files: two Insights of this file
  - id: wave-management-c01
    insights: [wave-management-0001, wave-management-0002]
terms:
  - id: slow-push-freeze
    name: Slow-push freeze
    source: coach-example
    link: https://www.youtube.com/watch?v=example4
    locator: "04:30"
article:
  - text: |
      Where the wave meets decides who can trade and who can recall safely.

      A freeze near your own tower denies farm and exposes the opponent to ganks, which is what the
      [[slow-push-freeze]] builds on.
  - heading: Solo queue
    text: |
      In solo queue a freeze rarely holds for long, so pushing and roaming often pays more.
```

The concept page lists the Matchup Sections that apply it. That list comes from
`config/section-concepts.yaml`, not from this file.

## Archetype Matchup

File: `archetype-matchups/<lane>/<archA>--<archB>.yaml`, Archetype ids in alphabetical order.
Principles that hold between two kinds of champion.

```yaml file=archetype-matchups/mid/assassin--control-mage.yaml
lane: mid
archetypes: [assassin, control-mage]
insights:
  - id: mid-assassin-control-mage-0001
    claim: The Control Mage wins by keeping the wave pushed, so the Assassin has no room to roam.
    source: coach-example
    link: https://www.youtube.com/watch?v=example5
    locator: "06:00"
    patch: "16.22"
    noted: 2026-11-09
    collectedBy: claude
```

## Catalog (for reference only)

Written by `npm run catalog:refresh` from Riot's Data Dragon. Shown here so you know which ids
exist; never write it by hand. Champion ids are the lowercase Data Dragon ids (`kaisa`, `leblanc`).
`spells` holds base cooldowns per rank in seconds; an empty list means Riot's data has no value, and
with `charges` the value is the delay between casts, not the recharge time.

```json file=catalog/catalog.json
{
  "currentPatch": "16.22",
  "refreshedAt": "2026-11-09",
  "champions": [
    { "id": "akali", "name": "Akali" },
    { "id": "ezreal", "name": "Ezreal" },
    { "id": "kaisa", "name": "Kai'Sa" },
    { "id": "orianna", "name": "Orianna" },
    {
      "id": "syndra",
      "name": "Syndra",
      "spells": [{ "key": "Q", "name": "Dark Sphere", "cooldowns": [7, 7, 7, 7, 7] }]
    },
    { "id": "zed", "name": "Zed" }
  ],
  "items": [{ "id": "3157", "name": "Zhonya's Hourglass" }]
}
```

## Validation rules

Entries that break a rule are hidden and listed at `/validation`. A broken entry never takes the
rest of its file down, except for the file-level rules.

| Rule | What it checks | Drops |
|---|---|---|
| R-SHAPE | The file or entry has the documented fields and types | file or entry |
| R-SRC | For every credit (`source` and each `alsoCredited`): the Source exists, a link is given, a `locator` for video Sources | entry |
| R-PATCH | `patch`, when given, looks like `16.22`; absent on General Concept Insights | entry |
| R-QUOTE | `quote` is one sentence of at most 200 characters | entry |
| R-SECTION | The Section exists for the Lane; `spike` only in `power-spikes`, `recall` only in `recall-plan`, `pattern` only in `trading-patterns` | entry |
| R-ABOUT | `about` is one of the two champions or `both`; a Reference's `forChampion` is one of the two | entry |
| R-ID | Insight ids are unique across the repository | entry |
| R-RANK | A Reference's `rankFilter` is Emerald or higher | entry |
| R-GAME | A game attached to a General Concept is from 2023 or later and has a note | entry |
| R-ARTICLE | Every `[[term-id]]` in a General Concept article names a valid term of that file (terms follow R-SRC and R-ID too) | that article part |
| R-CONFLICT | A Conflict links two different, valid Insights of the same file (in a Matchup, of the same Section) | entry |
| R-CONCEPT | `section-concepts.yaml` names an existing Section and existing concepts | entry |
| R-ARCH | Archetypes exist in `config/archetypes.yaml`; secondary differs from primary | that Archetype, or the Archetype Matchup file |
| R-LANE | `lane` is `mid` or `bot` and matches the folder | file |
| R-PAIR | Two different champions (or Archetypes), alphabetical, matching the file name | file |
| R-CHAMP | Both champions exist in the Catalog | file |
| R-FOCUS | At least one champion is a Focus Champion of that Lane | file |

## Checklist before you finish

1. The file name matches the sorted pair and the folder matches `lane`.
2. Every Insight has a unique id, a Source that exists, a link, and a locator if the Source is video.
3. Patches, if any, are quoted strings; General Concept Insights have none.
4. Claims are paraphrased; quotes are one short sentence.
5. Sources that agree share one Insight (`alsoCredited`); contradicting Insights are linked as a Conflict, not merged.
6. A General Concept article is in your own words; only named strategies are signed, through `terms`.
7. Open `/validation` in the app: it must show no issues for your files.
