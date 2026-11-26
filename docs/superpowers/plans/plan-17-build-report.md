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
- Import validation (Task 2): finding `column` is the 1-based column
  number; `DAY_FIRST_ASSUMED` is not raised when day and month are
  equal (unambiguous); a leave balance whose stored value has a half
  day gives `INVALID_INT` (adjustments are whole days); the bank-pair
  rule (Task 3's `REQUIRED_MISSING`) is in Task 2's rules already;
  `payroll-results` files are read and checked but every row is a
  `skip` (never applied). The employee "version" is `md5(row text)` of
  the employees row (there is no `updated_at`), so any write changes it.
- Findings CSV: echoed values are always quoted (`"=1+1" is not ...`),
  so a message never starts with `=`; the formula guard is tested on
  cells and on a constructed message, and the dry-run test checks no
  CSV field starts as a formula. The plan's attendance table is
  `attendance` in this repository (not `attendance_records`).
- Import commit (Task 3): salary imports, and employee imports that map
  bank fields, need an MFA session (403 `MFA_REQUIRED`), as Plan 3's
  salary and bank routes do; salary and bank rows on the caller's own
  employee are refused for non-owners (`SOD_VIOLATION`, as Plan 3).
  Rolling back to "no salary" or "no bank details" (the state before
  the import) clears the sealed column with a version bump and the
  Plan 3 audit action (no Plan 3 service clears them). An
  `import_rows` row is written for skipped rows too, so the report
  lists every row. `IMPORT_APPLY_FAILED.detail.row` is the file row
  (header is row 1). The rollback checks "in use" references after
  its compensating writes (one transaction), so a manager link the
  batch itself set does not block it; the report endpoint checks
  before, so it can show such a link as a blocker. A pay run created
  at the commit instant (same millisecond) does not block.
  `addLeaveAdjustment` is exported from `routes/leave.ts` (same logic).
- Parallel run (Task 4): `diff` is theirs minus ours; `net`'s
  "follows from lines" sum is the earning differences minus the total
  deductions difference; a duplicate employee number in the file is
  `ROW_INVALID`; `mapComponentsToPay` lives in `src/replay/pay-input.ts`
  (Plan 11 is not merged): `basic` is the basic, other `fixed` codes and
  allowance buckets are allowances (`fixed` non-basic counts as
  "other"), overtime and leave-encashment buckets are skipped. The CSV
  formula guard prefixes negative differences with `'` (they start with
  `-`). The parallel-run module's only import under `src/assist/` is
  the audit wrapper (`assistAudit`), which the Global Constraints
  require; the structure scan allows exactly that one.
- Intranet (Task 5): a `getNews GET /v1/intranet/news/{id}` route is
  added (the plan's test reads one post; the plan listed none). Plan 13
  gains three notification kinds (`intranet-news`, `chat-mention`,
  `assistant-reminder`, no WhatsApp template) and one domain event
  `users.notify` whose caller names the users; Plan 13's stored
  preferences are now merged with the defaults so a new kind does not
  reset a user's saved choices (before, a stored row missing a kind
  failed to parse and fell back to all defaults). The conformance
  flow's Plan 17 part runs before Plan 8's exit flow (which revokes the
  employee's access). News and page bodies are stored as plain text;
  the web app escapes them.
- Chat (Task 6): leaving a channel marks `chat_members.left_at` (no
  DELETE grant). `ReqCtx.afterCommit` is new (shared `http/context.ts`):
  the hub announces a cursor only after the transaction commits; Plan
  13's `actorCtx` runs it at once. Event streams use a new
  `StreamReply` sent after commit with no connection held; timers are
  Node's own (limits come from `deps.streamLimits`). The rate limit
  answers through `Refuse` so the counted post commits. The retention
  job lists companies through `chat_retention_companies()` (owner-run,
  job-scan SELECT policy on `chat_settings`, as Plan 13's jobs).
- Commit trailers use `Co-Authored-By: Claude Opus 5.5` (the model that
  ran the build, as the session's attribution rule says); the brief
  named Sonnet 5.5.

## Tasks

| Task | Commit | State |
|---|---|---|
| 1 Import upload, parsing, mapping | 30288b8 | done |
| 2 Row validation, findings, dry run | f6e1768 | done |
| 3 Commit, rollback, report | 8d01107 | done; needs security review |
| 4 Parallel-run comparison | d2eeb74 | done; needs money review |
| 5 Intranet | 755c830 | done |
| 6 Team chat | (this commit) | done; Review Focus 5 for the branch review |
| 7 to 11 (assistant, proposals, policy Q&A, eval, handover) | - | not started |

## Open concerns

- Rolling back batch B then batch A, when B changed an employee A
  created, stays blocked for A (B's restore writes a new version).
- Full API suite after Task 3: 171 files, 1114 tests passed (real
  PostgreSQL included).

## Stopped early (coordinator's priority change, 2026-11-26)

Done: Tasks 1 to 6 (features I1, I2, P1, N1, C1), one commit each.
Tests at the stop: contract 165 passed; Task 6 plus conformance, leak,
tenancy and RLS catalogue 153 passed; the full API suite last ran after
Task 3 (171 files, 1114 tests passed). The full suite was not rerun
after Tasks 4 to 6 (machine freed for the demo); run it first on resume.

Not done: Tasks 7 to 11 (assistant switch and privacy, governed core
and Claude adapter, proposals, policy Q&A, eval harness and e2e,
HANDOVER and LEDGER updates, the 36 rulings into LEDGER section 3);
the merge of `claude/quirky-wozniak-b7xkvr`; no push.

How to resume:
1. `pnpm install`, then the full API suite once in the background
   (`pnpm exec vitest run --maxWorkers=1 --testTimeout=60000` in
   `packages/api`) and fix anything Tasks 4 to 6 broke.
2. Task 7 next (migration `1706_assistant_settings.sql`). Plan 17's
   wiring points: `routes-assist.ts` (append a route list),
   `errors-assist.ts`, `registry-assist.ts`, `examples-assist.ts`,
   `assist-app.ts`, `audit/allowlist-assist.ts` (keys already reserved:
   `turnId`, `toolCount`, `tainted`, `proposalId`, `proposalKind`,
   `targetId`, `injectionCodes`), test helpers `api-flow-assist.ts`,
   `leak-assist.ts`, `seed-rows-assist.ts`, web
   `i18n/{en,ar}/errors-assist.ts`. The `assistant-reminder`
   notification kind and the `users.notify` event already exist.
3. Then merge `claude/quirky-wozniak-b7xkvr`, rerun everything and
   finish this report.

Needs independent review: Task 3 (data loss: commit, rollback, the
SECURITY DEFINER `import_undo_created`), Task 4 (money explanations),
Task 6 (private chat closed to admins, cursor-only stream).
