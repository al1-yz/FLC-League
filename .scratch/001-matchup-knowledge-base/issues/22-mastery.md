# 22: Mastery per Focus Champion

**What to build:** The user records their mastery of each Focus Champion on a 1–10 scale from the Focus Champion page (D22.10). Entries go to `me/mastery.yaml` as `{ champion, level, date }`; the latest entry is current, and earlier ones stay as history. Each Verdict shows the mastery that was current on its date. The Verdict schema is unchanged. A tooltip gives the scale anchors in our own words, credited to Dopa. Amendment to feature 001 (D22.10).

**Blocked by:** none

**Status:** done (awaiting user review)

- [x] Mastery saved to `me/mastery.yaml`; the latest per champion is current
- [x] Focus Champion page shows the current mastery, lets the user set it and explains the scale
- [x] Verdicts show the mastery held on their date
- [x] Content format guide documents `me/mastery.yaml`

## Comments

- 2026-12-02 (Claude): Implemented test-first (`tests/user-data/mastery.test.ts`). `recordMastery` writes `me/mastery.yaml` (Focus Champions only, 1–10, one entry per day). The Focus Champion page has a Mastery reading that opens a 1–10 form with the scale explained, credited to Dopa; Verdicts show the mastery of the champion they are viewed as, on their date. Not tried against the real `me/` folder, to avoid writing the user's data.
