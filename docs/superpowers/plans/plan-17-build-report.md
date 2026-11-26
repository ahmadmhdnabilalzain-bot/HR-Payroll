# Plan 17 build report (assistant, import, intranet, chat)

Branch `api-plan-17`, built task by task from
`2026-11-26-plan-17-assistant-import-intranet.md`. This report is kept
current in each task's commit, so the adaptations survive an early end.

## Adaptations to the repository (plan assumption vs. what exists)

- **Route groups.** `ROUTE_GROUPS` already existed (core, HR, documents,
  time, channels). `ASSIST_ROUTES` is appended as the last group. Plan
  13's route test asserted its group was last; it now asserts "once, by
  identity, contiguous in ROUTES".
- **Own files per plan.** Plan 17 keeps its contract and API wiring in
  its own files with one-line hooks in shared files:
  `errors-assist.ts`, `registry-assist.ts`, `examples-assist.ts`,
  `routes-assist.ts` (contract); `assist-app.ts`,
  `audit/allowlist-assist.ts`, `assist/audit.ts` (API); test helpers
  `api-flow-assist.ts`, `leak-assist.ts`, `seed-rows-assist.ts`; web
  `i18n/{en,ar}/errors-assist.ts`.
- **List responses** use the repository's `{ items }` envelope
  (`ImportBatchList`), not bare arrays as the plan wrote.
- **Error detail values are strings** (the contract's `ErrorDetail`), so
  `detail.line`, `detail.row` and `detail.column` are strings ("2").
- **No Plan 3 `SENSITIVE_KEYS`.** `ASSIST_SENSITIVE_KEYS` is a full list
  of its own (protected employee fields plus the plan's list).
- **Audit keys.** The allowlist is one merged table, so a key another
  list defines would silently replace its check. Plan 17 reuses core
  keys whose shape fits (`count`, `changed`, `status`, `version`,
  `rowCount`, `errorCount`, `warningCount`, `employeeId`, ...) and names
  the rest for Plan 17 (`batchId`, `importKind`, `importFormat`,
  `importFields`, ...). The plan's `{ kind, format }` became
  `{ importKind, importFormat }`. The collision test now also compares
  Plan 17's list with core (`CORE_AUDIT_KEYS`, newly exported) and every
  other plan's list.
- **Migration test.** `migrate_numeric_order` added a `1399_late.sql`
  and expected it last; with 1701 present it is not. The probe is now
  `9998_late.sql` (same intent).
- **Blob keys.** `fsBlobStore` accepts `<companyId>/imports/<id>`.

## Decisions (Claude's calls)

- XLSX reader limits beyond the plan (product defaults): a sheet row
  number above 200,000 is refused as too complex; a valued cell beyond
  column 100 is `IMPORT_TOO_MANY_COLUMNS`; empty styled cells are
  ignored. Datetime formats (id 22, or a code with both a date and an
  `h`) read as `YYYY-MM-DD HH:MM`.
- `rowNumber` in the grid is the CSV record number (a quoted cell with
  a line break counts as one record).
- Commit trailers use `Co-Authored-By: Claude Opus 5.5` (the model that
  ran the build, as the session's attribution rule says); the brief
  named Sonnet 5.5.

## Tasks

| Task | Commit | State |
|---|---|---|
| 1 Import upload, parsing, mapping | (this commit) | done |

## Open concerns

(filled in as tasks land)
