# 09: Review workflow

**What to build:** Insights collected by Claude show an Unreviewed badge until approved. A review page lists all Unreviewed Insights (subject, Section, Source, Patch). The user approves (badge removed everywhere), rejects (that single entry is deleted from its collected file along with any Conflict containing it; the rest of the file is preserved), or flags two Insights as a Conflict (refused with an explanation unless they share subject and Section). Approvals and user-flagged Conflicts live in the user's own data. The app offers no way to edit external Insight text. Spec: US5, FR-024, FR-025, FR-027, FR-035, I13, I17.

**Blocked by:** #03, #04

**Status:** done (awaiting user review)

- [x] Unreviewed badge derived from collector and approvals; persists correctly after restart
- [x] Approve removes the badge everywhere
- [x] Reject deletes only that entry and its Conflicts; other entries and formatting in the file are preserved
- [x] Flagging across different subject or Section is refused with a reason
- [x] No operation exists to edit external Insight text

## Comments

- 2026-11-11 (Claude): Review page at `/review`, linked from the top bar as "N to review". Approvals live in `me/review.yaml`, user-flagged Conflicts in `me/conflicts.yaml`; the loader merges those with the Conflicts written in Matchup files. Unreviewed badge added on Matchup, Opponent and Archetype Matchup pages.
- 2026-11-11 (Claude): Reject cuts the entry's lines out of the original file text instead of re-serialising the YAML, because the `yaml` Document API reformats flow lists (`[a, b]` becomes `[ a, b ]`), which research.md had assumed it would not. If an entry is not in block style (one `- ` item per line group), the reject is refused with a message to delete it by hand.
- 2026-11-11 (Claude): Limits to know about. Conflicts can only be flagged between Matchup Insights (champion-level and Archetype Insights have no Section); General Concepts join in ticket 10. The review page only offers Unreviewed Insights for flagging, so two already-approved Insights cannot be flagged from the app yet. Rejecting is limited to Unreviewed Insights.
- 2026-11-11 (Claude): e2e specs now run with one worker: they all share one content fixture folder and were interfering once this spec started writing to it.
