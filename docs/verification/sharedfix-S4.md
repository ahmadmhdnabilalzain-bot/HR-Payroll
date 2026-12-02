STATUS: DONE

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

## Fault 3: dead rows for the employee seat (#/me/documents, #/me/payslips)

- Seen: the link walk presses each row at 70% of its width and nothing
  answered. Cause is in the shared list row, not the pages: in
  apps/web/src/ui/templates/templates.module.css the row with actions is a
  grid (`.actRow`: the row link in the first column, the buttons in a
  second column). The link box covered only the first column; the action
  column was 216 to 384 px wide and not a link. On a wide row the 70% point
  fell in that column (on the old look the column was 216 px, so 70% still
  landed in the link). The pages' rows (MyDocuments, MyPayslips) were
  correct: each has a row link and an "Open" button.
- Changed: apps/web/src/ui/templates/templates.module.css: `.actRow` is the
  positioning box; the row link's ::after stretches over the whole row; the
  buttons column sits above it with `pointer-events: none` and its buttons
  get `pointer-events: auto`. A press on the empty part of the row now
  opens the row's record; the buttons keep their own targets.
- Changed: apps/web/src/me/MyDocuments.tsx: a row for a document kind now
  links to the document itself (`docHref`), as its "Open" button does; other
  rows keep the profile link. (Before, every row linked to the profile page;
  the old look did the same.)
- Proof: `E2E_BASE_URL=http://localhost:4231 pnpm exec playwright test
  --trace off --project=desktop --workers=1 e2e/no-dead-clicks.spec.ts -g
  "the surfaces the owner named"`: 14 passed, exit 0 (includes employee my
  documents, employee payslip rows, manager payslip rows).
  Phone: the spec has no phone project for this block (all 14 skipped by its
  guard), so there is no phone result for it.
- Unit tests (templates and me): tests/unit/kit-tabs.test.tsx,
  kit-empty-art.test.tsx, report-page-framed.test.tsx,
  amount-fields-hidden.test.tsx, esign-d5.test.ts, phone-clock-bar.test.ts,
  walkfix8-change-details.test.ts, reflect-where.test.ts,
  letter-status.test.ts, policies-h15.test.ts, desk-render.test.tsx,
  module-state.test.ts, support-route-guard.test.ts: 13 files, 142 tests
  passed, exit 0.

## Other checks (this branch, real exit codes)

- `pnpm -r typecheck`: exit 0 (first run after faults 1 and 2, and again at
  the end).
- `pnpm lines`: exit 0, "line length ok (max 80)" (both runs).
- `e2e/pos.spec.ts -g "every page reads"`: exit 0, 2 passed (desktop, phone).
- `e2e/papers.spec.ts -g "letter-requested-then-signed"`: exit 0, 2 passed
  (desktop, phone).
- `e2e/security-review.spec.ts --project=phone`: exit 0, 2 passed.
- `e2e/perf-competency.spec.ts` + `e2e/perf-arabic.spec.ts` (final build):
  exit 0, 20 passed (desktop and phone).
- Not run: the link walk and whole shards (the brief says not to run them);
  the whole no-dead-clicks file.

## Pages looked at after fault 3 (1440 x 900 and 390 x 844)

Screenshots were read; they are not committed.
- #/me/documents, 1440, English (employee): four rows read well, names are
  links, "Open" buttons sit in their column, status chips aligned.
- #/me/payslips, 390, Arabic (employee): rows read right to left, the current
  month's "فتح" button sits under its amount, nothing clipped, no sideways
  scroll.
- #/time-off, 1440, English (HR): the request rows read normally.
- #/time-off/roster, 390, English (HR), and #/me/sign, 390, Arabic (employee):
  no sideways scroll (scrollWidth equal to the window) and rows readable.
- #/me/payslips, 1440, English (manager): rows read normally.

## Files changed

- apps/web/src/shell/GroupTabs.tsx, apps/web/src/shell/GroupTabs.module.css
  (faults 1 and 2; one commit with the report).
- apps/web/src/ui/templates/templates.module.css (fault 3).
- apps/web/src/me/MyDocuments.tsx (fault 3).
- docs/verification/sharedfix-S4.md.
- tabFit.ts is unchanged; no spec, helper, unit test, golden, allow-list or
  baseline was edited.

## Outside the folders

- Nothing needed outside apps/web/src/ui, shell and me.

## Notes for the controller

- Restyle impact: the new `.actRow` rules are in the shared template, so every
  list with row actions gets the whole-row press. Rows with no action buttons
  are unchanged.
- The screenshots are in the scratchpad only (not committed).
