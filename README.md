# FLC — Full Lane Control

*Focus. Learn. Climb.*

A personal study tool for League of Legends lane matchups. It keeps what coaches say about a
matchup, who said it and where, next to my own verdict after each game, and never blends the two.

It runs locally in the browser. Nothing is hosted, and the running app makes no network requests.

## What it does

- **Matchup pages.** A fixed template of Sections (trading patterns, power spikes, windows, build…)
  for a pair of champions in a Lane. Every note is credited to its Source with a link, a timestamp
  for videos, the Patch and the date it was collected.
- **Conflicts side by side.** When two coaches disagree, both notes are shown next to each other.
  The app never picks a winner.
- **Verdict and own notes.** After a game I record how hard the matchup felt (1 to 5), how confident
  I am, and notes per Section. Verdicts are kept per Patch.
- **Deliberate practice.** One practice goal per game phase on the home page, a small log of how each
  game went against it, and open questions that stay on the matchup until I answer them.
- **Review.** Notes collected by an AI assistant show as Unreviewed until I approve or reject them.
- **General Concepts.** Patch-independent fundamentals such as wave management, linked from the
  Matchup Sections that apply them.
- **Opponents and Archetypes.** What a champion is like in general, and principles that hold between
  kinds of champion.
- **Statistics.** Hand-recorded third-party references, each shown on its own, with "insufficient
  data" below 100 games. Win rate, gaps at 15 minutes, win rate by game
  length and a 1–5 difficulty are worked out from the ranked games it collects.

## Why it is built this way

- **Content is files, not a database.** Everything lives as YAML in a separate, private content
  repository. Content is written in an editor (often by an AI assistant following
  [`docs/content-format.md`](docs/content-format.md)); the app reads it, validates it and reloads
  when a file changes. See [`docs/adr/`](docs/adr/).
- **Bad content never breaks a page.** Entries that break a rule are hidden and listed on a
  validation report, with the file, the entry and the reason.
- **The user's data is separate.** Verdicts, notes and review decisions are stored apart from
  collected content, so one never overwrites the other.
- **Spec-driven.** The feature spec, plan and decisions are in [`specs/`](specs/) and
  [`docs/discovery/decisions.md`](docs/discovery/decisions.md).

Stack: Next.js (App Router), TypeScript, Tailwind CSS, Zod, YAML. Tests: Vitest and Playwright.

## Run it locally

Needs Node.js 24 or newer.

```bash
npm ci
npm run dev
```

Use `npm ci`, not `npm install`: on Windows, `npm install` drops the native rolldown package that Vitest
needs and rewrites `package-lock.json` without the other platforms' packages. Run `npm install` only to
change dependencies, and don't commit a lockfile it rewrote that way.

Open http://localhost:3000. Without further setup the app shows the small hand-written example in
`demo-content/`, with no champion art.

To use your own content, create a folder for it (see the layout in the
[content format guide](docs/content-format.md)), and point the app at it in `.env.local`:

```
LOLMECHS_CONTENT_DIR=C:\path\to\your-content-folder
```

Then download champion names, icons and splash art from Riot's Data Dragon into that folder:

```bash
npm run catalog:refresh
```

To collect ranked games and pro games (from Leaguepedia), add a personal Riot key to `.env.local` as `RIOT_API_KEY` and run the
command below. It stops after an hour, or whenever you press Ctrl+C, and continues from there next time.
With `RIOT_ID="Name#TAG"` there too, it also reads your own ranked games. They are listed apart and
never count in the statistics.
Pro games alone, which need no key: `npm run games:collect -- --only pro`.

```bash
npm run games:collect
```

These two commands are the only code that uses the network; the app itself works offline.

### Other commands

| Command | What it does |
|---|---|
| `npm test` | Unit tests |
| `npm run test:e2e` | Browser tests (run `npx playwright install chromium` once first) |
| `npm run typecheck` | TypeScript check |
| `npm run schema:generate` | Regenerates the JSON Schema in `docs/content-schema/` |

## Credit and content policy

- This repository contains **no collected coaching content**. `demo-content/` is hand-written
  example text. Real notes live in a private repository.
- Every collected note is a paraphrase in new words, credited to its Source with a link. Verbatim
  quotes are optional and limited to one sentence of at most 200 characters.
- Paywalled content is never collected.
- Champion images come from Riot's Data Dragon and are kept only in the private content folder.

## Riot Games notice

FLC isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone
officially involved in producing or managing Riot Games properties. Riot Games, and all associated
properties are trademarks or registered trademarks of Riot Games, Inc.
