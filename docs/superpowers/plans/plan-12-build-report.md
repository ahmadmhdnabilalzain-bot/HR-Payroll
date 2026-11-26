# Plan 12 build report (API Tasks 6 to 13)

Branch `api-plan-12` (not pushed), worktree
`/home/user/HR-Payroll/.claude/worktrees/agent-a24dcc33a3ea41a53`.
Base: `deffc89` (api-plan-6) merged with
`claude/quirky-wozniak-b7xkvr` (`a574b38`), then that branch again
after Task 11 (`508b135`: Plan 6 with its review fixes, Plan 8).

## Progress

| Task | Commit message | State |
|---|---|---|
| merge | Merge branch 'claude/quirky-wozniak-b7xkvr' | done |
| 6 | `feat(api): VAT registry, profile, categories` | done |
| 7 | `feat(api): VAT ledger and expense import` | done |
| 8 | `feat(api): Decision 17 assessments` | done |
| 9 | `feat(api): VAT returns, export, checklist` | done |
| 10 | `feat(api): corporate tax worksheet` | done |
| 11 | `feat(api): e-invoicing readiness tracker` | done |
| merge | second merge of `claude/quirky-wozniak-b7xkvr` (Plans 6, 8) | done |
| 12 | `feat(api): e-invoice model and provider port` | done |
| 13 | `feat(api): e-invoice matching, handover` | done |
| fix | `fix(api): Plan 12 self-review fixes` | done |
| merge | third merge of `claude/quirky-wozniak-b7xkvr` (Plans 7, 9) | done |
| review | money review fixes C1, I1 to I6, M1 to M12 (one commit each) | done |
| merge | fourth merge of `claude/quirky-wozniak-b7xkvr` (Plan 13, Plan 7 and 9 fixes) | done |

All 40 VAT routes are served; `VAT_ROUTES.length` is 40 and the id list
equals `VAT_ROUTE_IDS`.

## Tests

- api (after the fourth merge): 180 files, 1239 tests, all green (one file killed for memory, re-run alone: 14 of 14) (run with `--maxWorkers=2`; with more
  workers the machine kills forks for memory, and each killed file was
  re-run alone and passed). Real PostgreSQL runs (global setup starts a
  throwaway server): `pg-plan12.integration.test.ts` races import x3,
  mark-filed against a new document, one send key x3, two syncs, one
  sale number x2.
- contract 126, engine 584 (the banned-wording scan now finds and
  scans the VAT route, contract and api files: no skips), web 103.
- Red runs seen: contract per task (missing examples); api per task
  (modules missing or routes 404). Task 6's contract tests were
  written with the schemas, not before them. Task 8's api test was
  written first; its red run was shown afterwards by removing the
  route registration.

## Merge resolution

- First merge: pay runs (Plan 6 reimbursements against the review
  fixes), `employees.ts`, conformance, contract `PayRun`, MFA list, web
  files; both sides kept. Additions: payslip `net` in the wire cap
  check; `serviceUnpaidLeaveDays: 0` in a Plan 6 leaver test; `bank`
  and `labourPersonId` in the reimburse test builder; `deploy/serve.ts`
  passes the blob store (ops typecheck green again).
- Second merge: origin taken for payroll, web, csv, context and the
  Plan 8 tests; Plan 12 hooks re-applied (route group, audit keys,
  error block, conformance flow, leak kinds). `ROUTE_GROUPS` is
  `[CORE_ROUTES, HR_ROUTES, VAT_ROUTES]`. Plan 8's `ChecklistItem`
  clashed with mine: mine is now `VatChecklistItem`. Plan 8's audit
  key `kind` clashed with mine: mine is `exportOf`, and a test now
  checks Plan 12 keys never override another plan's. Plan 8's
  `routes-hr.test.ts` and `routes.test.ts` filter out `VAT_ROUTES`
  before their counts. Web: origin plus Plan 12 error texts only.

- Third merge (`70c763f`: Plan 7 documents, Plan 9 time): both sides
  kept in `app.ts`, `deps.ts` (`pdf` beside `einvoiceProvider`),
  `test-app.ts`, audit allowlist, error, example and registry blocks,
  seed rows and the leak suite (timesheet, leave type and VAT kinds;
  Plan 9's employee query paths). `ROUTE_GROUPS` is now
  `[CORE_ROUTES, HR_ROUTES, DOCUMENT_ROUTES, TIME_ROUTES, VAT_ROUTES]`
  and `ROUTES = ROUTE_GROUPS.flat()`; Plans 7, 8 and 9 route tests keep
  their counts over the routes without `VAT_ROUTES`. `deploy/serve.ts`
  and the web catalogue were taken from origin, plus the Plan 12 error
  texts. Plan 7's audit key `documentId` collided with mine (same uuid
  check): mine is now `vatDocumentId`, and the collision test covers
  every plan's audit block and checks Plan 12 codes keep their
  statuses. Migrations now apply 001 to 013, 070 to 075, 601 to 605,
  801 to 807, 901 to 908, 1201 to 1208 in numeric order.
- Fourth merge (`338ce48`: Plan 13 channels, migrations 1301 to 1315,
  the Plan 7 and 9 review fixes with migration 076): both sides kept in
  `app.ts`, `deps.ts` (`systemDeps(db, kek, blobs, { channels, pdf })`
  plus `einvoiceProvider: nullProvider`), `test-app.ts`, the audit
  allowlist, error, example, registry and index blocks, seed rows and
  the leak suite. `ROUTE_GROUPS` is CORE, HR, DOCUMENT, TIME, VAT,
  CHANNEL (channels last); the VAT routes test now checks VAT is one
  group just before the channels. The migration runner is main's plus
  the one-file-per-number check (my test kept). `main.ts` keeps
  migrate, sweep-files, jobs and purge-wfh. Web texts from main plus
  the Plan 12 codes, no duplicate keys. The audit collision test now
  covers the channel block too. Migrations run 001-013, 070-076,
  601-605, 801-807, 901-908, 1201-1208, 1301-1315.
- Forced-RLS-as-owner check: Plan 12 migrations create tables,
  indexes, policies, grants and one trigger only; none reads or
  updates rows, and there are no background jobs, so the Plan 9 905
  issue does not apply. The 1208 unique index is built over every
  row whatever the RLS policies.

## Adaptations to the plan

1. List responses are `{ items }` (`TaxCategoryList`,
   `VatDocumentList`, `VatPeriodList`, `CtWorksheetList`,
   `EInvoiceList`), as every list in the contract.
2. `ROUTE_GROUPS` did not exist; created (now with Plan 8's group).
3. Migration runner takes 3 or 4 digits, sorts numerically, refuses a
   repeated number (Plan 11's cases added to `migrate.test.ts`).
4. `seedVat` and helpers live in new files (`seed-vat.ts`,
   `returns-world.ts`, `einv.ts`, `leak-vat.ts`, `api-flow-vat.ts`,
   `seed-rows-tax.ts`) with one-line hooks, not inside `seed.ts`.
5. Audit: Plan 12 keys are an allowlist block (`src/tax/audit-keys.ts`)
   spread into the shared allowlist; `vatAudit` refuses the sensitive
   keys at any depth first. Expense import audits `skipped` as a count.
6. `putTaxProfile` with an unknown or non-purchase mapped category
   gives `TAX_CATEGORY_NOT_FOUND` with its fixed status 404 (the plan
   said 422).
7. Import skip reasons gained `document-number-taken` and
   `document-invalid`; document numbers use the whole claim id
   (`EXP-<claimId>-<idx>`), so two claims never collide; only the
   current claim revision's items are read; claim rows are only read.
8. A correction must point at a filed period that starts before its
   own tax date (`CORRECTS_LATER_PERIOD` beside `CORRECTS_OPEN_PERIOD`).
9. Extra error codes: `PERIOD_OVERLAPS_FILED` (a calendar change would
   overlap a filed return), `RETURN_AMOUNT_TOO_LARGE` (a box beyond
   the wire cap gives 422, not 500).
10. `markFiled` also refuses a `filedOn` on or before the period end or
    in the future (400).
11. `toVat201Input` reads stored rows (exact fils), not `VatDocument`.
    The snapshot hash covers every field the computation reads
    (amounts, claimed VAT, treatment, emirate, kind, tax date,
    correction period, status, update time).
12. The VAT CSV writes each note as a quoted one-cell line (RFC 4180),
    so line 1 is the quoted `VAT_EXPORT_NOTE`. `toCsv` is Plan 6's
    writer with Plan 11's additions (null cells, no guard on a signed
    amount) and a `toCsvLines` for two notes.
13. Decision 17: Article 1's "contract or documented policy" is a
    policy condition, so attesting it `true` needs a policy reference
    in every case (the plan's transport test passes one). Engine
    `INVALID_INPUT` and `INVALID_COUNT` are 422 `ENGINE_REFUSED`.
14. `sealJson`/`openJson` created at Plan 10's path
    (`src/talent/seal.ts`); `Exposure` at Plan 11's path
    (`contract/src/owner/deadlines.ts`); both with those plans'
    signatures.
15. Readiness: before the e-invoicing pack starts (the test clock of
    conformance and leak is March 2026) band is `unknown` and every
    exposure is not assessed; a planned future `appointedOn` is not an
    appointment yet; a zero amount exposure is `none`.
16. E-invoices: the profile has no address, so the draft carries
    `supplierAddress`; `issueBy` is `null` before the pack starts; a
    resend after `failed` reuses the revision key (only `rejected`
    bumps it), so a timed-out call that landed is deduplicated;
    `einvoice_sends` is keyed by `(company_id, idempotency_key)`; the
    same key on another invoice is `IDEMPOTENCY_KEY_REUSED`; a
    provider that throws is `unavailable`; the replayed body is equal
    as a value (jsonb may reorder keys).
17. Received invoices: totals are checked (`TOTALS_MISMATCH`), a cyclic
    or non-JSON payload is `INBOUND_NOT_JSON`; unreadable rows keep
    placeholders and codes (zod issue code and schema path) only; a
    buyer TRN that is missing or not ours is `foreign`; nothing in one
    message can stop the cursor (the money review disproved this for
    year-0 dates and lone surrogates; fixed in C1).
18. Matching: a document that is not an active purchase gives 422
    `VAT_DOCUMENT_INVALID` (`NOT_AN_ACTIVE_PURCHASE`); exact needs the
    TRN equal when both sides have one; a received credit note without
    its preceding number cannot become a purchase.

19. Responses that are not top-level VAT, corporate tax or e-invoicing
    views (`VatDocument`, lists, `EInvoice`, `Vat201Export`,
    `TrnCheck`, matching) carry their own notes (`fieldNote`,
    `providerNote`, `note: VAT_EXPORT_NOTE`, `trnNote`) or none, but
    not `TAX_NOT_ADVICE`; it is on the profile, parameters, returns,
    corporate tax (`disclaimer`) and readiness. Adding it everywhere
    is a later additive change.

## Self-review fixes (last commit)

- Received text with NUL, control or bidi characters made PostgreSQL
  refuse the row and rolled back the cursor (seen red): every Plan 12
  free-text schema now uses `text()` / `SAFE_TEXT`; a bad message id
  is unreadable; provider error strings are stripped.
- A tax-group member's inbound invoices were all `foreign` (seen red):
  the own TINs are the member TIN and the TIN of the group TRN.
- A draft recomputed after a calendar change kept its old period end,
  and two overlapping drafts could both be marked filed (seen red):
  the recompute sets `period_end`, and marking filed checks overlaps.
- A purchase created from a received invoice could not be voided
  (seen red): voiding it now frees the invoice (`unmatched`); sent and
  matched documents stay frozen.
- Decision 17 outcomes are in the snapshot hash, so an assessment
  after a compute makes marking filed `RETURN_STALE` (seen red).
- `buildReadiness` split under 30 lines; `listCt` reads in a loop;
  `LEDGER.md` carries the plan's 31 rulings with their costs; HANDOVER
  names the commands.

## Money review fixes (review of `1a16615`)

One commit per item, each test seen red first except where noted.

| Item | Commit | Fix |
|---|---|---|
| C1 | `a454ed2` | `IsoDate` refuses year 0; `SAFE_TEXT`/`text()` refuse a lone surrogate (contract-wide); e-invoice dates 2000 to 2100; a bad message id is stored as a fingerprint with an error code. Real-PG test: a bad message then a good one, cursor moves. |
| I1 | `e027d73` | provider results parsed strictly (zod) before anything is written; a malformed answer is `failed` with `PROVIDER_RESPONSE_INVALID` only; a retry reuses the revision key, so an invoice the provider took is never issued twice. |
| I2 | `7f590c5` | `createPurchase` gives 409 `POSSIBLE_DUPLICATE_PURCHASE` (with the document ids) while an exact or likely suggestion exists, such as an imported expense; `confirmNotDuplicate: true` overrides and is audited (`duplicateConfirmed`); the return warns `POSSIBLE_DOUBLE_COUNT`. |
| I3 | `08af742` | purchase key: TRN + number when a TRN is present, else name + number (index in `1202` and the update pre-check). |
| I4 | `116d41e` | both exports re-hash and refuse a stale draft (409 `RETURN_STALE`); the register is built from the return's stored `document_ids`. |
| I5 | `44eefb2` | finalising a CT worksheet stores its result (`result_json`); a final row is fixed by a trigger; final rows serve the stored result. |
| I6 | `69314e3` | inputs and mark-filed check the stored period against the calendar (`RETURN_STALE`); a filed return covering a period marks it filed in the list; a calendar change that would cut a filed return is 409 `CALENDAR_OVERLAPS_FILED`. |
| M1 | `a015969` | assessments take the profile lock and the period lock. |
| M2 | `e848367` | a return keeps the TRN and legal name it was computed (and filed) under; exports print those. |
| M3 | `98c101d` | a document linked to an e-invoice may change only `claimedVat` and `description`. |
| M4 | `4b556b7` | an accepted send whose sale document could not be added carries `LEDGER_DOCUMENT_NOT_CREATED` (no test: unreachable under the lock after the dry run). |
| M5 | `0e4222a` | the port takes a `limit` (200 per sync); a cursor that is not safe text of 1 to 500 characters is not stored; a provider that sends more than asked keeps the old cursor (nothing skipped). |
| M6 | `ca6209f` | received lines are checked (`lineProblems` on `EInvoice`, codes only; a date no pack covers is `LINE_CHECK_NOT_POSSIBLE`, never a throw); create-purchase refuses lines whose treatment differs from the category. |
| M7 | `ef35044` | `accepted_at` stored; an invoice accepted after its issue-by date counts as late. Drafts never sent keep counting (no draft cancel: Ruling 25). |
| M8 | `87c1b73` | the return warns `SOURCE_NO_LONGER_APPROVED` for documents of withdrawn claims. |
| M9 | `e73c655` | the `Idempotency-Key` header of a send says a failed send is retried with a new key (OpenAPI description). |
| M10 | `bac29bd` | the engine's VAT 201 `notComputed` names apportionment, bad debt relief, designated zones, the profit margin and capital assets schemes. |
| M11 | `10e0783` | overlapping CT periods are 409 `CT_PERIOD_OVERLAP` (company row locked); the checklist shows the due rule's source status. |
| M12 | `a38f5d3` | a document dated before the first VAT period gets `BEFORE_FIRST_PERIOD` (its red run failed for a setup reason, not the missing check). |

Notes: migrations `1202`, `1204`, `1205` and `1207` were edited in
place (the branch is not merged anywhere; 1209 stays free). New error
codes: `POSSIBLE_DUPLICATE_PURCHASE`, `CALENDAR_OVERLAPS_FILED`,
`CT_PERIOD_OVERLAP`, each with web texts.

## Decisions

- Every VAT write locks the company's `tax_profiles` row first (the
  one serialization point): ledger writes, import, compute, inputs,
  mark-filed, send, sync, match and create-purchase.
- No SQL error is caught inside a transaction: `ON CONFLICT DO
  NOTHING RETURNING` and pre-checks under the lock.
- For every `{id}` GET the row is loaded before the profile is
  required, so another company gets 404.
- Contract enums copied from the engine are pinned by
  `tax-enums.test.ts`.
- The fake provider is the default in `makeApp`; production uses the
  null provider.

## Concerns

- Per-task fresh reviews (money and filing: Tasks 7, 9, 12; whole
  branch) are owed; none could be dispatched here.
- A slow provider holds the company's VAT lock and one transaction
  open for the call (Ruling 25 cost).
- Commit trailers say `Claude Sonnet 5.5` as the task instruction
  gives them; a session reminder suggested `Claude Opus 5.5`. No
  project rule was found; the task text was followed.
- Files from other plans touched for honest merges: Plan 8's
  `routes-hr.test.ts`, `leak.test.ts`, `api-flow.ts`, `test-app.ts`
  (one-line hooks or VAT filters).
