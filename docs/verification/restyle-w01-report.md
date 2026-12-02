STATUS: NOT DONE: screenshots, 390 and 1440 px checks and e2e not run

Branch claude/restyle-w01, base claude/join-final a8cfc09f (already
contains join-final; no merge needed at the time of writing).

Folders (one commit each, pushed):
- growth: 3d950ef7 (Goals, Probation; new growth.module.css)
- appraisal: 9aa6d76b (appraisal folder, 11 files)
- people direct files: this commit (Profile, Payslip, PeopleList,
  PeopleRecord, PeopleWorkspace, Reporting, page.module.css, and the
  workspace CSS)

Checks (real exit codes, run on the tree at this commit):
- pnpm -r typecheck: 0
- pnpm lines: 0 ("line length ok (max 80)")
- vitest, 17 unit files covering the touched screens: 0, 193 tests pass

Not done, and why:
- No screenshots (1440 x 900 and 390 x 844) and no visual check.
- No e2e, no-dead-clicks, phone no-sideways-scroll or Arabic runs.
- ui-conformance baseline and latest rows not re-measured.
- Shared templates (RecordTabs, PageHead, FilterList) are not restyled
  here; they are outside these folders.
- Underline tabs remain (no kit Tabs component).
- Profile view rows remain link rows, not RecordTabs (would change
  behaviour).
- pension/SlipLines.tsx keeps its old look (outside these folders).
- people/appraisal and people/growth screens still reached through
  shared templates keep the old frame.

Flagged for the lead:
- people/DateField.tsx uses new Date() (pre-existing, date arithmetic).
  The brief forbids new Date() outside main.tsx; left unchanged because
  it is logic. Needs a decision.
- Profile.tsx is a page file directly in people/; an earlier rollout
  note excluded it. Restyled here per this brief; confirm ownership.

Tests changed: none. Strings added: none.
