# ERP port 1, item 4: analysis engine

Engine area name for the controller: `analysis`
(`packages/engine/src/analysis/`, subpath `@payroll/engine/analysis`;
the export line was already present in `packages/engine/package.json`).

## Ported (ERP file -> MubinFlow file)
- `server/analysis/types.ts` -> `analysis/types.ts` (cells may be bigint
  fils; money columns are bigint; results carry `agg` and `bucket`, never
  wording).
- `server/analysis/engine.ts` -> split by job, each under 300 lines:
  `dates.ts` (relative dates, buckets), `values.ts`, `validate.ts`,
  `filter.ts` (filters, `dateRangeOf`), `group.ts` (aggregate, group,
  sort), `run.ts` (columns, totals, run).
- `server/analysis/chart.ts` -> `analysis/chart.ts` (series carry a type
  and `other`; an empty group is `null`, not "(none)").
- New: `analysis/pivot.ts` (cross-tab of a two-level result; totals only
  for sum and count), `messages.ts` + `messages-ar.ts` (`EN`, `AR`),
  `index.ts`.

Changes from the ERP code, all deliberate:
- Money is bigint fils end to end. A money mean is `mulDiv(..., HALF_UP)`
  (half away from zero), the same as the builder's own rounding. Numbers
  keep two-decimal rounding. Filter amounts are AED text parsed to fils.
- Errors are `EngineError("ANALYSIS_*", ...)` with string detail; the
  user wording is in `messages.ts` (`sayError`, `measureHeading`).
- No clock: `today` is an ISO date string passed in; no `Date` use.
  "Months back" now clamps to the month end (the ERP rolled over).
- Result headings are the dataset's own labels plus `agg`; "Total total"
  style wording is made by `measureHeading` in the language asked.
- An empty group key is `null` (the ERP wrote the English "(none)").
- Skipped: `toCsv` (needed the ERP `csvCell` writer; the builder has its
  own CSV, Excel and PDF paths) and the `AppError` class.

## Rule pack
None. Every constant is a tuning limit, not a legal rule, and is a named
exported constant: `MAX_RESULT_ROWS` 5000, `MAX_GROUP_LEVELS` 2,
`MAX_FILTERS` 20, `MAX_MEASURES` 8, `MAX_IN_VALUES` 100,
`MAX_TEXT_VALUE` 200, `MAX_CATEGORIES` 40, `MAX_STACKS` 6, `MAX_SERIES` 3.

## Builder wiring (adapter, not a rewrite)
- New file `apps/web/src/reports/builder/analysis-bridge.ts`:
  `runWithAnalysis(def, ds, ctx, viewer)`.
- It maps builder columns and rows to engine types (enum read as text,
  money bigint kept) and back to the builder's `RunResult` (`{ fils }`
  cells), plus optional `chart` and `pivot`.
- Used only where the builder lacks the feature: a second grouping level
  (`groupBy2`), a pivot (`pivot`) and a chart spec (`chart`). The builder
  keeps its own filters (the bridge reuses its `matches`) and masking.
  A date used as a second-level group is cut by month.
- Without any of those three fields `runWithAnalysis` returns the
  builder's own `runReport` result: saved views and every existing output
  are unchanged. The one-level grouping is NOT replaced by the engine
  (the builder sorts and keys text differently); a test instead proves
  the engine's sum, mean, lowest and highest per group equal the
  builder's to the fil on the people and payroll datasets.
- Masking: pay columns a seat may not read are never sent to the engine;
  hidden amounts are not a measure, group or chart series (a note says
  so); a second group on an amount is ignored with a note.

Edits to existing builder files (smallest possible):
- `engine.ts`: `export` added to `matches` (1 word).
- `types.ts`: three optional fields on `ReportDef` (`groupBy2`, `chart`,
  `pivot`).
- `Builder.tsx`: one import and `runReport` -> `runWithAnalysis` in the
  result memo. No screen control sets the new fields yet.

## Tests
- `packages/engine/tests/analysis-engine.test.ts` (26): the ERP engine
  scenarios one to one (validation, dates, filters, aggregation, run),
  with amounts in fils, plus fils mean rounding, the avg total and the
  months-back clamp. The ERP `toCsv` test is dropped (see above).
- `analysis-chart.test.ts` (7): the two ERP chart scenarios, plus
  detail, clipping and the pivot.
- `analysis-messages.test.ts` (6): EN/AR key and placeholder parity.
- `apps/web/tests/unit/builder-analysis-bridge.test.ts` (32): saved views
  unchanged on every base dataset, engine and builder agree per group,
  two-level, pivot, chart, masking.
- 39 engine tests, 32 web tests pass. The existing builder-engine,
  -masking, -views and -ui suites still pass (132 in that run).

## Not done / for the controller
- No screen control for second-level group, pivot or chart; the bridge
  and result shape are ready (`AnalysisRun.chart`, `.pivot`). A screen
  would need strings in `apps/web/src/i18n/{en,ar}/` and a chart draw.
- Nothing to register: no module id, nav area, state slice, demo-state
  key or audit action. Arabic text in `messages-ar.ts` and the bridge
  notes needs native review (file marked).
- No new dependency. Scrub grep clean. Headline figures untouched.
