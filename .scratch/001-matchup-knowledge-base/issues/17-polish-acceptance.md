# 17: Polish and acceptance

**What to build:** Final pass: dark/glassy/teal theme across all pages following the reference direction, every page under 1 second with the validation-slice content, an end-to-end test proving no runtime network access, a portfolio-facing README (what, why, local setup, Riot notice, credit policy), and the full quickstart run-through (V1–V9) plus SC-003 (any Matchup in ≤ 3 clicks) and SC-004 (Verdict in < 30 s), with results recorded.

**Blocked by:** #02, #05, #06, #08, #11, #12, #15, #16

**Status:** in progress (blocked by #15, #16)

- [ ] Theme applied consistently across all page types
- [ ] Every page opens in under 1 second (SC-009)
- [x] Offline end-to-end test passes (SC-010)
- [x] README written; contains no collected content
- [ ] Quickstart V1–V9, SC-003 and SC-004 results recorded

## Comments

- 2026-11-11 (Claude): Done ahead of the content tickets: `tests/e2e/offline.spec.ts` visits every page type and fails on any request outside this machine (it ignores scripts injected by Kaspersky antivirus, which are not the app); `README.md` written. Warm page loads on the dev server with the current private content were 0.04–0.24 s, but that content is one example Insight, so SC-009 must be measured again once #15 and #16 are in. Still open: theme pass (the ticket says teal; the palette has since changed to Velvet Fjord, D15.2), the SC-009 measurement, and the quickstart V1–V9, SC-003 and SC-004 run-through.
- 2026-11-11 (Claude): User-requested UI changes in this pass: Focus Champion page without the capsule card and with the skin splash art as the page background; lane pages at `/mid` and `/bot`; every top bar item is a link; whole Matchup rows clickable; pointer cursor on everything clickable; footer centred. Skins set in the private `config/skins.yaml`. Riot serves splash art at 1215x717 at most for these skins (Data Dragon and CommunityDragon both), so Full HD is not available.
