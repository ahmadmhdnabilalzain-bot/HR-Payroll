# Insights deep phases (task 31), 30 Nov 2026

Branch `claude/build-insights-deep`. Builds on the first website and social
dashboards (`docs/verification/platform-2026-11-30.md`). Company-owned
accounts only, no scraping, no live platform call, no partnership claim.
Arabic is authored by Claude (NEEDS NATIVE REVIEW).

## What was built (apps/web/src/insights)

| Part | Routes (`#/insights/...`) | Files |
| --- | --- | --- |
| Analysis views with explain drawers | `analysis/acquisition`, `campaigns`, `funnel`, `content`, `compare` | calc-deep, explain-deep, docs-deep, AnalysisView |
| CSV import, validation, rejection report | `import` | csv, ImportPage |
| Source registry and scheduled imports (Demo source) | `schedules` | sources, sched, SchedPage |
| Saved views and PDFs on the letterhead | `saved` (+ save bar on every page) | views, SaveViewBar, SavedPage |
| Alert rules to the in-app inbox | `alerts` | rules, alerts-calc, alerts-notes, AlertsPage |
| Per-seat permissions and privacy page | `access`, `privacy` | seats, AccessPage, PrivacyPage |

- Optional new columns: website `campaign`, `conversions`; social
  `campaign`. Demo source carries them (second generator, so the first
  dashboards' figures are unchanged).
- Import: strict all-or-nothing stays the default; an option imports the
  good rows and keeps a downloadable rejection report (row, column, code,
  reason, original line; formula-safe). Duplicate lines and files over
  1,000,000 characters are refused. Person columns and personal accounts
  refuse the whole file in both modes.
- Schedules: the Demo source delivers one more week per run (through
  18 Oct, then +7 days to 22 Nov). Nothing runs by itself; a schedule only
  says when a run is due, and HR/GM press Run now. A run never replaces a CSV
  import in force. The source registry mirrors the connector-registry idea
  and calls nobody; a real export could be added later as another entry.
- Alerts: strict below/above; fall/rise by percent crosses at the
  threshold or more; zero previous week is "Not computed". Inbox only; no
  rules seeded, so the default story is unchanged.
- Permissions: GM always full; HR default full; Manager default none; IT and
  Employee never. Only GM changes the matrix. Spend needs its own right and is
  masked by Hide amounts; seats without it get no spend column in pages or PDFs.
- Nav: all pages in Reports under Insights for HR, GM and Manager (noIt).
  Manager sees the entries; without a grant the page is "outside".

## Tests
Unit: insights-analysis, -import, -sched, -views, -alerts, -seats, -calc,
-words, kernel-registry (58 slices, new areas, inbox provider),
leak-routes lists regenerated. Full unit run: 4426 passed; the only
failures are the 3 known ui-conformance ratchet tests (red on the staging
branch). e2e `insights-deep.spec.ts` (intel shard) passes alone on desktop and
phone; `insights.spec.ts` still passes. `pnpm lines`, `pnpm -r typecheck` ok.

## Figures and golden
No payroll data touched; headline figures unchanged. The golden text diff
on this tree has no insights text (it shows other merged modules, e.g.
recognition wall and auditor wording, awaiting the controller's refresh).

## What remains
- Native Arabic review. The Manager seat entries show before a grant.
- `e2e:shard verify` lists two older issues (devices duplicates,
  waiting-count) not from this branch.
- Alert crossing in the e2e is accepted either way (not forced).
- Real platform exports would need their own review; none exist here.
