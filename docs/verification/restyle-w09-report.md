STATUS: NOT DONE: the three owned folders are restyled only in part; the audit's OLD screens in reports/screens (Files, Headcount, Leave, Overtime, Variance) and the department nav styling depend on shared ReportPage, ReportFilter and Pick styles outside this folder set.

# Restyle report: w09 (reports/ folders n to z)

Branch `claude/restyle-w09`. Base `a8cfc09f` (claude/join-final, head unchanged at the time of the check, so no merge was needed). Owned folders: `reports/pension`, `reports/planning`, `reports/screens`. Other folders and `reports/Reports.tsx` were not edited.

## Commits (one per folder)

| Commit | Folder | Summary |
|---|---|---|
| `90e7ca98` | reports/pension | "Off" empty state is an informational Card; GCC table scroll region shows keyboard focus |
| `9d79aa13` | reports/planning | Compensation name cell uses kit Avatar; pools card informational; notes card container; department nav current page is a tint; old unused CSS removed |
| `a87e9bea` | reports/screens | Audit chain status is a kit StatusChip (newest-first order kept); Trend change line is a kit Delta |

## Screens

| Screen (page address) | File | Kit template and components | State |
|---|---|---|---|
| `#/reports/pension-contributions`, `#/reports/dews-statement` | pension/PensionReports.tsx | ReportPage (framed), Card, SectionHeader | Done for this folder's share; the page shell is the shared template |
| `#/reports/cost-budget` | planning/CostBudget.tsx, planning.module.css | ReportPage (framed) | Not done: department nav restyled in CSS only; no kit tabs or chips component |
| `#/reports/forecast` | planning/Forecast.tsx | ReportPage (framed) | Unchanged: already framed; not reviewed further |
| `#/reports/comp-plan` | planning/Compensation.tsx | Avatar, Card, SectionHeader, StatusChip | Done for this folder's share |
| `#/reports/workforce-plan` | planning/Workforce.tsx | Card | Done for this folder's share |
| `#/reports/audit` | screens/Audit.tsx | Card, StatusChip | Done; newest-first order and exports unchanged |
| `#/reports/trend` | screens/Trend.tsx, screens/screens.module.css | Delta, ReportPage (framed), Panel | Done |
| `#/reports/files` | screens/Files.tsx | ReportPage (framed), Card | Not done (audit OLD): table cells are plain text in the shared template |
| `#/reports/headcount` | screens/Headcount.tsx | ReportPage (framed) | Not done (audit OLD) |
| `#/reports/leave` | screens/Leave.tsx | ReportPage (framed) | Not done (audit OLD): person names cannot be Avatars in template cells |
| `#/reports/overtime` | screens/Overtime.tsx | ReportPage (framed) | Not done (audit OLD): BarChart waits on the kit chart set |
| `#/reports/variance` | screens/Variance.tsx | ReportPage (framed) | Not done (audit OLD): month stepper uses Pick.module.css, no kit equivalent |
| `#/reports/dashboard-exec`, `#/reports/dashboard-hr` | screens/Dashboards.tsx | StatTile, Card, SectionHeader (via dash/) | Unchanged in this folder |

## Strings added or changed

None. No word-file edits. No visible wording, figure or Hide amounts mask changed.

## Tests changed

None. Unit tests for these folders check logic and source lists, not the markup changed.

## Needed outside the folder set (not edited)

- `reports/Audit.module.css`: `.status`, `.dot`, `.ok`, `.broken`, `.chain .status` are now unused; the owner can delete them.
- `reports/ReportFilter.tsx`: segment buttons still use the old pill styling (Files, Audit).
- `reports/Pick.module.css`: Variance month stepper has no kit equivalent.
- `ui/templates/ReportPage`: table cells are plain text, so Leave names cannot be Avatars and Files status cannot be a StatusChip. Header action links (Print, Copy link, Download) still use the old underlined style on phone.
- `reports/dash/dash.module.css` (`.board`, `.panels`) is still used by Dashboards.
- `pension/PensionJournal.tsx` (behind the `pension-extras` flag) is not restyled; the agent reported it as belonging to another folder.
- The kit has no table, tabs, chart or chip-group components; those pieces keep folder-local token CSS.

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0 (after all three folders were in place).
- `pnpm lines`: exit 0.
- Per-folder unit tests (run by each agent on its own files): pension 36 tests passed; planning 8 passed; screens 39 passed. All exit 0.
- e2e, desktop (`reports-wp7`, `dashboards-d3`, `no-dead-dashboards`, `audit-grows`, `planning-wp25`, `pension-dews`, `pension-journal`): 21 passed, 2 failed.
  - `no-dead-dashboards` "hr-dashboard-and-owner-brief": "#/reports/dashboard-hr: parts pressed (panel 0, chart 0, ...)". **Pre-existing**: the same failure with the same message on the base `a8cfc09f`.
  - `planning-wp25` "propose, sign off as a batch...": axe `heading-order` violation. **Pre-existing**: the same failure on the base.
- e2e, phone (`phone-no-sideways` plus the same specs): 29 passed, 2 failed.
  - `planning-wp25`: the same axe `heading-order` failure as desktop; **pre-existing**.
  - `pension-journal` "HR prepares the pension journal once": the "Prepare pension journal" click is intercepted by the phone bottom navigation (`nav aria-label="Sections"`). **Pre-existing**: the same failure on the base.
- `no-dead-clicks` self-tests on desktop: not run in this pass.

## Screenshots

Taken with `docs/design/visual-v2/shoot-reports.mjs` (1440 x 900 and 390 x 844, light, English). Files are in `docs/design/visual-v2/restyle/w09/`:

- after-comp-plan-desk-light-en.jpg, after-comp-plan-phone-light-en.jpg
- after-workforce-plan-desk-light-en.jpg, after-workforce-plan-phone-light-en.jpg
- after-cost-budget-desk-light-en.jpg, after-cost-budget-phone-light-en.jpg
- after-audit-desk-light-en.jpg, after-audit-phone-light-en.jpg
- after-trend-desk-light-en.jpg, after-trend-phone-light-en.jpg
- after-pension-contributions-desk-light-en.jpg, after-pension-contributions-phone-light-en.jpg

Checked by hand (viewed): comp-plan desktop and phone, audit desktop, cost-budget desktop, trend phone. The trend change line sits below the fold on phone and was not visible in its shot. Dark theme and Arabic were not shot.

## Not done

- Restyle of the OLD screens in reports/screens (Files, Headcount, Leave, Overtime, Variance) and the department nav as kit tabs: blocked on shared template and filter pieces outside this folder set.
- Arabic and dark-theme screenshots and checks.
- `ui-conformance` rows: not updated; the conformance command was not run.
- Pre-existing failures listed above were not fixed; they were confirmed on the base.
