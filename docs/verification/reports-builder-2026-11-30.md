# Report builder, BI feed, statutory layouts (task 23, 30 Nov 2026)

Branch claude/build-reports-builder. Rows: REP-018 (report builder), REP-020
(link to BI tools), REP-021 (statutory report templates). REP-019 belongs to
build-payroll-depth and is not duplicated.

## Built
- Report builder `#/reports/builder`: choose a data source from the
  registry, columns and order, filters (is, is not, more, less, contains,
  between), group by one column with sum, count, average, lowest, highest,
  sort, totals row, explain drawers, CSV, Excel and PDF, saved views shared
  by seat (base role), audit entry per action.
- Dataset registry `reports/builder/datasets.ts`: an ARRAY. Any folder adds
  datasets by a file named `report-datasets.ts` (default export
  `BuilderDataset[]`); one glob gathers them, a duplicate id throws naming
  both owners. Base datasets: people, payroll lines, leave, leave balances,
  overtime, document expiries, headcount movements, department cost.
- BI feed contract (packages/contract `bi-feed.ts`, `routes-bi.ts`,
  `registry-bi.ts`, `examples-bi.ts`; api `packages/api/src/bi`): read-only
  `GET /v1/bi/datasets` and `GET /v1/bi/feed/{dataset}` (CSV and JSON),
  token per client (API key scopes `bi:read`, `bi:pay`), dataset allow-list,
  row cap, CSV formula guard. Page `#/reports/feed` with a labelled Demo
  feed and Demo token. No vendor connector is claimed.
- Statutory layouts `#/reports/statutory`: 8 templates named by what they
  show, filled from the datasets; fixed note that no authority issues,
  endorses or accepts them. Extra layouts: `report-templates.ts` anywhere.
- Masking: engine drops person-pay columns for every seat but HR and the
  General manager; masks every money cell, aggregate and total when Hide
  amounts is on or the role is IT (exports and PDF too); a filter, sort or
  group on a masked column is ignored with a plain note so order and count
  cannot leak an amount.

## Tests
- Unit: builder-engine, builder-masking (per seat x Hide amounts: hr, gm,
  manager, employee, it, finance_officer, accountant, auditor_readonly,
  chairman_readonly), builder-datasets, builder-state, builder-views,
  builder-gate, builder-ui, builder-words (Arabic parity), builder-feed,
  builder-statutory(-ui); contract bi-feed; api bi.
- E2E `e2e/report-builder.spec.ts` in shard `pay`; desktop and phone pass.
- Gate: `pnpm lines`, `pnpm -r typecheck`, `npx vitest run tests/unit`
  (290 files) pass.

## Goldens and figures
Owner ruling 24dm: the builder is ON in the master. The golden files grew by
1,038 lines and lost none (new report entries and pages only); the headline
figures are untouched (net 933,730.94, gross 938,680.94, file 908,430.94,
leaver settlement 191,702.27 still present).

## Registrations to remove (removal kit)
- apps/web/src/reports/Reports.tsx: `BUILDER_SCREENS` import and spread.
- apps/web/src/reports/catalogue.ts: `BUILDER_BLURBS` import and spread.
- apps/web/src/nav/seats.ts: `builderHiddenIds` in `seatOf`.
- apps/web/tests/unit/kernel-registry.test.ts: 3 area ids, 7 `rb-*`
  reducers, state key `rbuilder`, slice count.
- apps/web/tests/unit/boundaries.test.ts: `reports/builder/clock.ts`.
- apps/web/scripts/e2e-shards.mjs: `report-builder` in shard pay.
- apps/web/e2e/leak-routes.d/reports-builder.json, leak-routes.t/*.json,
  e2e/golden/*.golden.txt (added lines only).
- packages/contract: routes.ts, registry.ts, examples.ts, index.ts (one line
  each), api-keys.ts (scopes `bi:read`, `bi:pay`), tests/api-scopes.test.ts.
- packages/api/src/app.ts: `registerBiRoutes`.

## What remains
- The feed's dataset allow-list has no storage: `dbPolicy()` denies all until
  a migration or callback supplies it (api db suites not run here).
- Arabic text awaits native review (as other new surfaces).
- Statutory gaps listed per template: no bank column, job title, leave
  liability amount, settlements dataset or Emirati flag in the datasets.
- The brief's 'behind a setting, OFF' was replaced by ruling 24dm (ON); the
  gate and `rb-set` remain so a client copy can switch it off.
