# FLC (Full Lane Control)

A personal study tool for League of Legends lane matchups. It explains what happens in a matchup, why, and how to respond, combining statistics with credited coaching knowledge.

## Language

### Champions & classification

**Focus Champion**:
A champion the user plays and studies matchups for (Ahri, Akali, Orianna in Mid; Kai'Sa, Ezreal, Yunara in Bot).
_Avoid_: main, my champion

**Opponent**:
The other champion in a Matchup, seen from a Focus Champion's perspective. In Bot, whoever plays the Bot position, whatever their Archetype.
_Avoid_: enemy, counter

**Archetype**:
A community-defined playstyle grouping of champions (e.g. Control Mage, Battlemage, Assassin, Artillery Mage). Not Riot's official class system.
_Avoid_: class, subclass, role

**Primary Archetype**:
The single Archetype a champion is counted under for computed Archetype Matchup figures. A champion may also have one **Secondary Archetype**, which is descriptive only.

**Lane**:
The map position a Matchup is played in. Only Mid and Bot exist in this context; Bot means the two Bot-position players, ignoring supports.
_Avoid_: role, position

### Matchups

**Matchup**:
Two different champions facing each other in one Lane, at least one of them a Focus Champion. Shown from the perspective of the Focus Champion being viewed.
_Avoid_: counter, pairing

**Section**:
One of the fixed single-topic slots of the Matchup template (e.g. Power spikes, Recall plan, Trading patterns); some exist only in one Lane.
_Avoid_: tab, chapter

**Archetype Matchup**:
One Archetype against another Archetype in a Lane, used to guide picks against a type of champion.
_Avoid_: class matchup

### Learning

**General Concept**:
A League of Legends fundamental that applies regardless of champions (e.g. wave management, lane priority, roaming, map pressure, objectives). Matchup sections apply General Concepts to a specific Matchup. Each is written as one **Article**.
_Avoid_: topic, lesson, mechanic

**Article**:
A General Concept written as one text in our own words, from its Insights, with every Source listed under References at the end, like a paper.
_Avoid_: summary, write-up

**Named Strategy**:
A strategy a Source gave a name to (e.g. the 7-minute recall). The only place an Article signs a Source inline.
_Avoid_: term, trick

### Knowledge

**Source**:
The origin of a piece of information (Riot, an analytics site, a coach, a guide, or the user themself as **Me**), always credited where its information appears.
_Avoid_: reference, provider

**Insight**:
A single credited claim about a Matchup, Archetype Matchup, champion or General Concept, paraphrased in our own words. It credits one Source, or several when they make the same point. It may name the Patch it was captured on; General Concept Insights never do.
_Avoid_: tip, note, fact

**Verdict**:
The user's own judgement of a Matchup: difficulty (1–5), confidence, notes, and the Patch it was made on. Shown with the user's Mastery on that day.
_Avoid_: rating, score

**Mastery**:
How well the user plays a Focus Champion, on a rough 1–10 scale, recorded with its date. The latest entry is current.
_Avoid_: comfort, skill level

**Practice Goal**:
What the user is working on in one game phase (early, mid or late), whatever the champion. One per phase is current; it ends when mastered or replaced.
_Avoid_: objective (that is a map objective), task

**Game Log**:
The user's record of single games on a Matchup: how each Practice Goal went, and whether the plan or the execution failed. Separate from the Verdict, which judges the Matchup as a whole.
_Avoid_: match history

**Question**:
Something the user wants to find out about a Matchup, optionally about one Section. Open until answered, then kept with its answer.
_Avoid_: to-do, doubt

**Me Note**:
Free text written by the user (Source: Me) attached to a Matchup Section or a General Concept.
_Avoid_: comment, annotation

**Third-party Reference**:
A statistic hand-recorded from a third-party Source (e.g. a LoLalytics win rate) with its sample size, rank filter, Patch and date; never combined with our own statistics.
_Avoid_: external stat, scraped data

**Stomp**:
A game where the two laners were at least 1,500 gold, 40 CS or 1,500 XP apart at 15 minutes, whoever won the game.
_Avoid_: blowout, free win

**Reference Game**:
A game worth copying from: a pro game, or a Challenger solo queue game whose lane stayed close.
_Avoid_: example, VOD

**Game Sheet**:
What the app shows about one game's lane: gaps per minute, level timings, builds, skill order, kills.
_Avoid_: replay, match details

**Own Game**:
A game the user played, collected at any rank and never counted in statistics. The Game Log is what the user wrote about a game; an Own Game is what Riot recorded.
_Avoid_: my match

**Statistical Difficulty**:
How hard a Matchup is by our own win rate, from 1 to 5. Always separate from the Verdict.
_Avoid_: difficulty score

**Conflict**:
Two Insights on the same topic whose claims contradict each other, in the same Matchup Section, General Concept or champion. Both are kept and shown; neither wins, and each says what the other holds.
_Avoid_: disagreement, error

**Content Repository**:
The private store of all knowledge and the user's own data, kept apart from the app's public code.
_Avoid_: database, vault

**Catalog**:
The local copy of Riot's static game data (champions, items, runes, Patches) the app reads.
_Avoid_: static data, dictionary

**Patch**:
A League of Legends game version (e.g. 16.22, as Data Dragon numbers it). An Insight that names an older Patch is marked possibly outdated; an Insight without one never is.
_Avoid_: version, season
