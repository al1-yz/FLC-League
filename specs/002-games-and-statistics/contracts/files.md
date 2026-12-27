# Contract: YAML files added by feature 002

`config/reference-players.yaml` (exact names on Leaguepedia, in groups by priority: a later group counts only when nobody above has a game of the Matchup):

```yaml
mid:
  - [Chovy]
  - [Faker, "Knight (Zhuo Ding)", Bdd]
bot:
  - [Ruler]
  - ["Viper (Park Do-hyeon)", Gumayusi, Peyz]
```

In `concepts/<id>.yaml` (rule **R-GAME**: the note is required, the date is 2023 or later, and it carries a credit):

```yaml
games:
  - game: LOLTMNT02_488293
    lane: mid
    date: 2026-11-08
    title: Knight (Orianna) vs Faker (Locke), Worlds 2026 semifinal
    source: leaguepedia
    link: https://lol.fandom.com/wiki/2026_Season_World_Championship
    note: "What to look at, in our own words."
```

`me/game-notes.yaml` (written only by the app):

```yaml
- game: BR1_0000000000
  lane: mid
  matchup: mid/orianna--syndra
  date: "2026-12-27"
  text: "Lost it on the first recall: I based on a wave that was crashing into me."
  updatedAt: "2026-12-27"
```

The spec's rule list in `docs/content-format.md` and the JSON Schema gain `games` and `reference-players` when they are built.
