# 17: Polish and acceptance

**What to build:** Final pass: dark/glassy/teal theme across all pages following the reference direction, every page under 1 second with the validation-slice content, an end-to-end test proving no runtime network access, a portfolio-facing README (what, why, local setup, Riot notice, credit policy), and the full quickstart run-through (V1–V9) plus SC-003 (any Matchup in ≤ 3 clicks) and SC-004 (Verdict in < 30 s), with results recorded.

**Blocked by:** #02, #05, #06, #08, #11, #12, #15, #16

**Status:** done

- [x] Theme applied consistently across all page types
- [x] Every page opens in under 1 second (SC-009)
- [x] Offline end-to-end test passes (SC-010)
- [x] README written; contains no collected content
- [x] Quickstart V1–V9, SC-003 and SC-004 results recorded

## Comments

- 2026-11-11 (Claude): Done ahead of the content tickets: `tests/e2e/offline.spec.ts` visits every page type and fails on any request outside this machine (it ignores scripts injected by Kaspersky antivirus, which are not the app); `README.md` written. Warm page loads on the dev server with the current private content were 0.04–0.24 s, but that content is one example Insight, so SC-009 must be measured again once #15 and #16 are in. Still open: theme pass (the ticket says teal; the palette has since changed to Velvet Fjord, D15.2), the SC-009 measurement, and the quickstart V1–V9, SC-003 and SC-004 run-through.
- 2026-11-11 (Claude): User-requested UI changes in this pass: Focus Champion page without the capsule card and with the skin splash art as the page background; lane pages at `/mid` and `/bot`; every top bar item is a link; whole Matchup rows clickable; pointer cursor on everything clickable; footer centred. Skins set in the private `config/skins.yaml`. Riot serves splash art at 1215x717 at most for these skins (Data Dragon and CommunityDragon both), so Full HD is not available.
- 2026-12-03 (Claude): Acceptance pass with the real private content (14 concepts, 3 Mid + 3 Bot Focus Champions, 23 Mid Matchups).
  - **Theme:** every page type checked at 1440 px and 820 px (home, lane, Focus Champion, Matchup, Before the game, opponent, archetype list and pair, concept list and article, validation, statistics prototype). All use the Velvet Fjord dark glass panels, blush accents and spaced uppercase titles. One fix: below 1000 px the top bar labels wrapped onto two lines; they now stay on one line (tighter padding and letter spacing).
  - **SC-009:** production build (`next start`), 18 pages, worst of 3 warm loads: server response 0.16–0.26 s; in the browser, load event 0.21–0.38 s and first paint 0.69–0.87 s (measured with the pane hidden, so paint is throttled). All under 1 s.
  - **V1** pass: 100 unit tests, `tsc` clean. **V9** pass: 21 Playwright tests. **V8** pass (offline spec, part of V9).
  - **V2** partial: 18 Sections in template order, gap markers, every Insight credited; Orianna vs Syndra has no Conflict yet (5 of 18 Sections covered), which waits on #15. No real Matchup file has a Conflict yet (the six real Conflicts live in concept and champion files); Matchup Conflicts side by side are proven by the e2e fixture.
  - **V3** pass: an Insight added to `orianna--syndra.yaml` showed on the open page in about 0.9 s without a reload. **V4** pass (now "no source" since Patch is optional): hidden from the page, report names the file, entry and R-SHAPE. Test entries removed afterwards.
  - **V5** pass: Verdict saved to `me/verdicts.yaml` with Patch 16.23 and date; persistence across restart is covered by the Verdict e2e. Test Verdict removed afterwards. **V6** removed (D25.3). **V7** pass: Wave management article, no Patch, "Applied in" links to `#early-game` on 15 Matchups including Orianna vs Syndra.
  - **SC-003** pass: home → Mid lane menu → Orianna → "vs Syndra" = 2 clicks. **SC-004** pass: difficulty + Update verdict = 2 clicks, saved in 0.7 s.
  - Quickstart table updated for D22.1 (18 Sections), D23.6 (optional Patch) and D25.3 (no review).
- 2026-12-26 (Claude): **V2** now passes. With #15 collected, Orianna vs Syndra covers 17 of 18 Sections with Insights, shows 3 Conflicts side by side ("Coaches disagree") and has a LoLalytics Reference in Statistics. `/validation` is clean and 100 unit tests pass. Ticket closed.
