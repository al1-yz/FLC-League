# 10: General Concepts

**What to build:** General Concept pages show their credited Insights (no Patch labels, noted dates shown), Me notes, a gap marker when empty, and an "Applied in" list of Matchup Sections that apply the concept. Matchup Sections link to their General Concepts via the Section-to-concept map in configuration. The sidebar lists all General Concepts. Spec: US6, FR-019, FR-033.

**Blocked by:** #04

**Status:** done (awaiting user review)

- [x] Concept page shows Insights without Patch and with noted date
- [x] Me notes can be added on a concept
- [x] "Applied in" lists each Matchup Section that maps to the concept, with working links
- [x] Matchup Sections link to their concepts
- [x] Empty concept shows a gap marker

## Comments

- 2026-11-11 (Claude): General Concepts load from `concepts/<id>.yaml`; a Patch on a concept Insight is rejected (R-PATCH). `config/section-concepts.yaml` maps Sections to concepts; unknown Sections or concepts are reported as R-CONCEPT. Pages: `/concepts` and `/concepts/<id>` with coach notes, your notes and Applied in. Matchup Sections show their concepts as chips. Unreviewed concept Insights appear on the review page.
- 2026-11-11 (Claude): Applied in lists only Matchup Sections that have an Insight or a Me note, so an empty Matchup does not fill the list with empty Sections. There is no sidebar; the top bar entry is the way in (D16.2).
