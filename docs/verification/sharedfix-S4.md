STATUS: NOT DONE: fault 3 (dead rows on #/me/documents and #/me/payslips) is in progress; faults 1 and 2 are done.

# Shared-pieces fix S4 (branch claude/sharedfix-s4)

Base: origin/claude/design-joined-c. Only apps/web/src/ui, apps/web/src/shell
and (for fault 3) apps/web/src/me were edited. No spec, helper, unit test,
golden file, allow-list or baseline was touched.

## Fault 1: closed "More" list was in the page (GroupTabs, MoreTabs)

- Seen: the closed "More" list was always in the DOM with `hidden`, so a
  finder matched hidden links first (e.g. "Compensation planning" in
  perf-competency test 3). Also the hidden measuring copy of the row carried
  the same labels as text, so a text search for "Planning" matched the
  measuring copy first (perf-competency test 4 "HR adds a competency").
- Changed: apps/web/src/shell/GroupTabs.tsx
  - the More list renders only while open (`{open && ...}`);
    `aria-controls` is set only while the list exists; `aria-expanded` stays.
  - the hidden measuring copy draws its labels from `data-label` through
    CSS `::before` (apps/web/src/shell/GroupTabs.module.css), so no label is
    text in the page. The measuring (widths per tab, "More" width) is unchanged.
- Proof, e2e/perf-competency.spec.ts (whole file):
  - desktop: 8 passed; phone: 8 passed (16 passed, exit 0 after the fix;
    before the fix: 2 failed, tests 4 on both projects).

## Fault 2: tab strip in Arabic (desktop) and on the phone (GroupTabs, tabFit)

- Seen (desktop, Arabic, 1280): the hidden measuring copy is max-content and,
  in RTL, its overflow runs past the window's inline-start edge; its labels
  (e.g. "مندوب المعاملات" at -62..49) were flagged by the edge check. The
  visible row itself sat inside the window in the probe (People: 178..1032 of
  1280). Fixed by the CSS-drawn labels above: the copy holds no text.
- Seen (phone, 390): the row was a sideways scroller, which the edge check
  flags (tabs past the window).
- Changed: apps/web/src/shell/GroupTabs.tsx
  - the fold runs on the phone as on desktop (`fit` no longer needs the
    wide breakpoint; the `useWide` hook and the phone-only scroll effect are
    removed); the row never scrolls sideways.
  - apps/web/src/shell/GroupTabs.module.css: the copy's `::before` rule.
  - tabFit.ts is unchanged (the arithmetic already folds into More).
- Proof, e2e/perf-arabic.spec.ts (whole file): desktop 2 passed, phone 2
  passed (4 passed, exit 0). Before: desktop and phone test 1 failed.
- Unit tests naming group tabs / tabFit: tests/unit/group-tabs-fit.test.ts,
  tests/unit/group-tabs.test.ts, tests/unit/arabic-shell.test.tsx,
  tests/unit/shell-nav.test.ts, tests/unit/shell-pill-docked.test.ts,
  tests/unit/ux-shell-modes.test.ts: 6 files, 75 tests passed (exit 0).

## Pages looked at after the fix (1440 x 900 and 390 x 844)

Screenshots were taken and read; they are not committed.
- #/people, 1440 x 900, English: strip "Everyone ... News and pages ... More"
  fits one row.
- #/people, 390 x 844, English: "Everyone, Overview, Positions, More"; the
  list rows read normally.
- #/people, 390 x 844, Arabic: "الجميع, نظرة عامة, الوظائف, المزيد" right to
  left, nothing clipped.
- #/perf-competency, 1440 x 900, Arabic: strip from "التقييمات" to "المزيد",
  inside the window; the list rows read well.
- #/perf-extras, 390 x 844, English: "Grades and levels, Performance extras,
  More"; cards read normally.
- More opened on #/people (1440): aria-expanded true, aria-controls points at
  the list; closed: no aria-controls, no list in the page; Escape closes it
  and returns focus to the button.

