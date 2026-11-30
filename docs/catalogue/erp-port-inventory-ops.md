# Port inventory: finance and operations of the earlier ERP

Status: read-only study, 30 Nov 2026. Nothing was copied, run or changed in
the earlier ERP. No client, company, bank or person names, prices or data are
in this note; "the earlier ERP" is its only name. File paths are relative to
`src/server/` unless they start with `prisma/`, `test/`, `docs/` or
`scripts/`. Source repository: the owner's earlier Next.js 16, Prisma 6,
PostgreSQL ERP (about 395,000 lines of server code, 40,000 of them HR, 5,199 unit
test cases in `src/**/*.test.ts`, 1,675 database-backed audit test cases in
`test/audit`, 167 migrations).

Scope of this note: finance and operations. HR, payroll, CRM, sales,
approvals, auth and platform are covered by other inventories. Earlier rule
digests already exist in this repo and are not repeated here:
`docs/reference/erp-digest-finance-wiring.md`,
`docs/reference/erp-digest-purchase-inventory.md`,
`docs/reference/erp-digest-crm-sales.md`. This note adds what they lack: the
exact files that can be lifted, how clean each is, how big, and the order.

Counts come from file and `it(`/`test(` greps, not from a test run. Lines are
non-test TypeScript. "Portable" below means the file imports no database,
no framework and no other module of the earlier ERP beyond the companions
named. The generated appendix at the end lists every such file.

---

## 1. The short answer

1. The earlier ERP is a demo-stage product, not a production-proven one. It is untagged at 0.1.0, has only a demo deployment (no production use is recorded in the repo), and its own final audit register says no category of its
   twelve passes outright and it "cannot say READY FOR PRODUCTION"
   (`docs/audit/J2-FINAL-RISK-REGISTER-AND-ROADMAP.md`: 375 findings, 53
   fixed, 68 partly, 230 open). Its requirement matrix rates 172 of 236
   requirements "Built" and 30 "Built (basic)", and the re-check "ran
   nothing": it is a reading of code and tests.
2. What is strong: the pure calculation files. 191 files in the
   scoped domains (about 20,000 lines, about 1,600 test cases) import no
   database and have a sibling test file that imports only vitest and the
   file under test. That is the reusable asset.
3. What is not portable as code: everything that touches Prisma, the
   Actor/transaction/audit stack, server actions or pages. Those parts are
   useful as schema and rule references (class B) and must be redone on
   MubinFlow's own stack (plain SQL migrations with row-level security,
   `packages/engine`, Hono routes).
4. Four decisions must be taken once, before the first port, because they
   touch every file (section 3): money representation, the "yard" word,
   statutory constants, and line length.
5. MubinFlow already holds engine or demo-scene code for part of this scope
   (ledger kernel, VAT, corporate tax, e-invoice ports, three-way match,
   books close, bank feed, payment-file layout registry and result matcher,
   plus `apps/web/src/stock` with whole-fils average costing,
   `purchase`, `fleet`, `assets` with straight-line depreciation, `budgets`,
   `recon` with learned rules, `payables`, `books`). Those web scenes keep
   their rules in the demo state, with no engine-side maths or tests. Where
   the two overlap, the earlier ERP is a second opinion and a test-case donor;
   where the engine has nothing, it is the source for the port. Each domain
   below states which case applies.
6. Missing in MubinFlow and present in the earlier ERP: manufacturing and
   MRP, landed cost, FIFO/LIFO layers, consolidation and intercompany,
   treasury and leases, projects and contracting certificates, ECL and NRV
   provisions, collections scoring and dunning, FTA audit file, bank
   statement parsers beyond CSV, budget control, FX revaluation.

---

## 2. How the earlier ERP is built, and what that means for porting

- Stack: Next.js App Router pages and server actions over one Prisma schema
  split into 141 files (`prisma/models/*.prisma`, 969 models in total;
  scoped domains below: finance 158, inventory 52, purchase 57,
  manufacturing 124, projects 28, intercompany and consolidation 38, tax and
  e-invoicing 36, assets, treasury and leases 40, fleet, yard and delivery
  23). Money is `Prisma.Decimal` through `money.ts` (`D`, `round2`, `sum`,
  `vatOn`).
- Rules (`docs/ARCHITECTURE.md`): every write takes an `Actor` and company
  id, runs in one transaction, ledger rows only through `postJournal`
  (`finance/posting.ts`, 365 lines), stock rows only through `moveStock`
  (`inventory/stock.ts`, 275 lines), document numbers from a sequence,
  every write audited. Control accounts are addressed by system key and
  account role, never by code. This matches MubinFlow's own ledger kernel
  and one-way module dependency rule; it is the part of the design most
  worth keeping.
- Tests come in three tiers. (1) Pure unit tests beside the file: the
  portable asset. (2) Unit tests that mock the database (112 of 717 test
  files). (3) `test/audit/*.audit.test.ts`, 248 files, 1,675 cases, that need
  a seeded Postgres and the earlier ERP's own fixtures: class B at best
  (use as scenario ideas, not as runnable tests).
- Database protection lives in hand-written SQL migrations, not in the
  Prisma schema: posted-journal and stock-ledger immutability triggers,
  balance check, negative-amount guard, truncate guard, direct-change audit
  (`prisma/migrations/20261115215135_ledger_and_audit_immutability`,
  `20261115221907_ledger_lock_hardening`, `20261118110000_db01_integrity_checks`,
  `20261118120000_db02_append_only_stock_and_documents`,
  `20261118160000_frd019_direct_change_audit`). Reference for MubinFlow
  migrations; its own audit says the app role could still switch triggers
  off (DB-07).
- Integrity scripts: `scripts/check-ledger.ts` (about 108 ledger-to-subledger
  results), `scripts/check-vat-returns.ts`, `scripts/check-db-integrity.ts`.
  Worth a SQL translation per module (class B).
- Maturity evidence by document, used per domain below:
  `docs/audit/INVENTORY-MANUFACTURING-COST-AUDIT.md` (valuation is moving
  average per item per warehouse; the FIFO/LIFO setting only changes a
  report), `FINANCIAL-REPORTING-CLOSE-AUDIT.md` (core numbers sound, no
  critical defect; weak controls around close, opening lock, cash-flow
  statement), `P26-MANUFACTURING-QUALITY-CONTROLS.md` (35 audit tests, 14
  fail on purpose), `P28-EINVOICING-READINESS.md` (generated XML broke
  mandatory rules; no provider connected), `I-UAE-COMPLIANCE-REVIEW.md`,
  `docs/ACCOUNTING-RULES.md` section 9 (simplifications), and
  `docs/PARITY-GAPS-OPEN.md` (281 Closed lines, about 93 still Open).

---

## 3. Decisions to take before the first port

| # | Question | Why it matters | Suggested answer |
|---|---|---|---|
| D1 | Money type. MubinFlow engine: integer fils (`bigint` branded `Fils`), quantities in milli-units, rates in basis points, zod only, no floats. Earlier ERP: three styles (see classes below). | Every A2 and A3 file needs a mechanical swap or a rewrite. | Port to `bigint` fils with half-up rounding named per call. Do not add a decimal library to the engine. Keep a thin `money-shim` only inside a porting branch to prove parity against the original tests, then delete it. |
| D2 | The word "yard". It is the earlier ERP's name for a warehouse, site or branch (19 of the portable files mention it). | Names leak into types and tests. | Rename to `site` or `warehouse` during the copy; keep test numbers. |
| D3 | Statutory constants in code: VAT 5%, customs duty 5%, a fixed USD rate, working-day rules, retention and penalty percentages. | MubinFlow's rule: every statutory value is a rule-pack parameter with a source URL and a `sourced` or `unsourced` status. | Lift the constant into a param file, never copy the default. |
| D4 | Line length and file size. Earlier ERP lines run to 200 columns and files to 600 lines; MubinFlow fails the build over 80 columns and wants files near 300 lines. | A "copy as is" file will not pass lint. | Run the formatter and split on copy; budget this in the effort estimate (it is most of the "low" effort). |

Porting classes used throughout:

- **A1** pure, no money or integer-fils money (for example
  `finance/cash/matching.ts`, `manufacturing/planning/engine.ts`). Copy,
  rename, reformat, port the sibling test. Lowest risk.
- **A2** pure but `Prisma.Decimal` through `money.ts`. Mechanical swap to
  fils and milli; tests need their expected values rescaled. Most of the
  asset.
- **A3** pure but money in JS `number` (floats) or hand rounding
  (`finance/planning/fx-math.ts`, `manufacturing/costing.ts` cost roll-up,
  `finance/collections/scoring-math.ts`). Logic and tests are reusable; the
  arithmetic must be rewritten to fils. The appendix marks these "Flt"; the
  mark is a heuristic (six or more money words in a number-typed file), so
  check each file.
- **B** schema, rules and SQL: Prisma models, hand-written triggers,
  posting matrices, status flows, report definitions. Translate to a numbered
  SQL migration with RLS, a zod contract in `packages/contract`, an engine
  function and a route in `packages/api`.
- **C** pages, forms, server actions, PDF layouts: rewrite in React/Vite;
  note only.

---

## 4. Domains

Each section gives: what it contains, size, maturity, overlap with
MubinFlow, then A, B, C, and what not to copy. File lists marked "A" are
exact; the full machine-generated list with line counts, test counts and
money class is in the appendix.

### 4.1 Ledger core, posting, account roles, statements

- Contains: posting engine (balance, open period, account ownership),
  journals and reversals, periods, system accounts and account roles,
  control-account guard, posting limit, trial balance, balance sheet, day
  book, party statements, VAT-on-voucher, cross-company posting.
- Size: `finance/*.ts` top level (50 files) and `account-roles/` about
  10,600 lines; finance overall 537 files, 82,877 lines, 122 test files,
  860 test cases.
- Maturity: audit says the numbers are sound (trial balance, balance sheet,
  sub-ledgers tie for all four companies). Register status: period lock only
  in application code with a race window (RPT-004, open, engineer); UTC day
  used as business date in places; the opening-balance lock bypass by imports
  (RPT-001) is marked fixed (verified); no database-backed tests of reports,
  period lock or opening approval at audit time (RPT-009, open).
- Overlap: MubinFlow has `packages/engine/src/ledger/*` (journal, periods,
  reports, clearing, accrual) and migration `1801_ledger_kernel.sql`.
  Treat as comparison, not port.
- A: `finance/open-items.ts` (needs companion `finance/statements.ts`, which
  is class A2 with the ageing buckets and one Prisma enum type),
  `finance/voucher-dates.ts`, `finance/cost-centre-rule-core.ts`,
  `finance/closing/opening-rules.ts`. Not clean after the closure check:
  `finance/trial-balance-compare.ts` and `finance/closing/closing-lines.ts`
  (their import chain reaches the database layer) and
  `finance/accounting-policy-rules.ts` (needs the permission catalogue;
  replaceable by one function argument).
- B: `finance/posting.ts`, `journals.ts`, `journal-reversals.ts`,
  `periods.ts`, `control-account-guard.ts`, `posting-limit.ts`,
  `account-roles/roles.ts` (630 lines: the role catalogue, useful as a list
  of roles to model), `prisma/models/finance.prisma`, `account-roles.prisma`,
  the immutability migrations in section 2, and the posting-matrix static
  test idea (`finance/posting-matrix.static.test.ts`: documentation cannot
  drift from code).
- C: `src/app/(app)/finance/**` (about 64,000 lines of pages and forms).
- Do not copy: `finance/system-accounts.ts` default chart (client accounts,
  bank names, codes), `system-accounts-projects.ts`,
  `system-accounts-lease-tax.ts` defaults.

### 4.2 Receivables and payables, collections, provisions

- Contains: ageing and open items, unallocated cash, customer ledger,
  collections worklist, risk scoring, dunning levels and runs, promise to
  pay, disputes, interest on overdue, bad-debt relief (VAT), debit and credit
  notes with VAT, advances, staff custody advances, expected credit loss
  matrix, net realisable value of stock, legal receivables.
- Size: `collections/` 25 files, 3,283 lines, 57 tests; `provisions/` 19
  files, 2,358 lines, 36 tests; `notes/` 30 files, 5,411 lines; `party-ledger/`
  16 files, 2,240 lines; `bad-debt/` 9 files; `custody/` 9 files. Models about 45 (`provisions-collections`, `receivables-relief`, `advances-dni`,
  `finance-notes`).
- Maturity: built and unit-tested; accounting treatment of returns,
  advances and discounting was recorded "as a large ERP would" and, per the
  audit register, never seen by an accountant. VAT bad-debt relief is "a
  report plus a manual credit note, no guard" (UAE audit finding).
- Overlap: `apps/web/src/payables`, `sales` ageing and
  `ledger/clearing.ts` exist; no ECL, scoring or dunning engine in
  MubinFlow.
- A: `finance/provisions/ecl-math.ts` (with `bands.ts`, 20 tests),
  `finance/provisions/nrv-math.ts`, `finance/collections/scoring-math.ts` (9
  tests; A3), `finance/collections/escalation.ts`,
  `finance/collections/strategy-blend.ts`, `finance/bad-debt/relief-math.ts`
  (17 tests), `finance/party-ledger/dni-math.ts` (17 tests),
  `finance/custody/ageing.ts`, `finance/notes/adjusted-value.ts`,
  `finance/notes/vat.ts`, `finance/open-items.ts` (9 tests).
- Pure but untested beside the file: `collections/dunning-math.ts`,
  `worklist-math.ts`, `performance-math.ts` (plain numbers) and
  `interest-math.ts` (Decimal, needs `lib/dates.ts`); their cases sit in
  `collections/collections-math.test.ts` and `escalation.test.ts`, so port
  that test file with them.
- B: models in the files named above and the runs that call the maths.
- C: collection worklist, customer card, notes screens.
- Do not copy: any default dunning wording tied to a client's trade
  (letters), default ECL rates (tax and accounting advice needed).

### 4.3 Cash, bank and reconciliation (including payment files)

- Contains: statement import (CSV, camt, BAI2, MT-style), automatic matching
  with confidence bands, bank reconciliation with outstanding items and
  sign-off, cash application to open items, cash forecast and weekly view,
  post-dated cheques, cheque numbers, cheque words, positive-pay file,
  lockbox, payment runs and bank payment files (pain.001, MT101, custom
  CSV), signed bank connectivity (EBICS, XML digital signature, certificate
  chain), cash pooling, petty cash, bank charges with VAT evidence.
- Size: `finance/cash/` 159 files, 26,668 lines, 40 test files, 225 tests;
  portable subset 19 files, 2,421 lines, 105 tests. Models about 50
  (`finance-cash`, `bank-cash-extras`, `bank-cash-round2`, `bank-cash-round3`,
  `cash-controls`, `pdc-early`).
- Maturity: strong unit coverage on parsing and matching; the cash-flow
  statement had direct and indirect methods disagreeing (RPT-002, now marked
  fixed (verified), with `cash-flow-methods-agree.test.ts`). Bank
  connectivity (EBICS) was built against test material only; the repo shows
  no real bank connection.
- Overlap: MubinFlow has `packages/engine/src/bankfeed` (a feed port that
  delivers statement lines; 228 lines, one test file), `payments/*` (channel
  and layout registry with demo layouts, and `match.ts`, which matches a
  bank's result file back to the file that was sent), `ledger/match.ts`
  (three-way bill match only) and `apps/web/src/recon` (a demo scene with
  learned rules and an exception queue). What the engine does not have: a
  statement-line to ledger-line matcher with confidence, a reconciliation
  computation, or camt, BAI2 or detect-by-format statement parsers. That is
  the gap this port fills.
- Payment files: plan 6 ruling 27 (no bank payment files) concerned the
  payouts report; later owner ruling 24bc ("build the function, do not
  assume the bank") produced the layout registry. The earlier ERP's
  `bank-formats/pain001`, `mt101` and `csv` are therefore candidates for real
  layouts when a bank's template is known, not part of the first slice.
  EBICS, positive-pay and cash pooling are out of scope for now.
- A (integer fils, zero companions, safe first): `finance/cash/matching.ts`
  (13 tests), `recon-math.ts` (8), `cash-apply-rules.ts` (8; companion
  `matching.ts`), `cash-flow-math.ts` (7), `statement-parse.ts` (431 lines;
  11), `statement-camt.ts` (4; companions `statement-parse.ts`,
  `xml-read.ts`), `statement-bai2.ts` (4), `duplicate-ref.ts`, `weeks.ts`, `pdc-date-rule.ts`,
  `cheque-words.ts`, `bank-detail-rules.ts`, `vat-evidence-rules.ts`,
  `transfer-file.ts`. Later or never: `positive-pay-file.ts`,
  `cash-pool-math.ts`, `cash-pool-instruction-math.ts`,
  `bank-link/ebics.ts`, `bank-link/xmldsig.ts`, `bank-link/cert-chain.ts`
  (they pass the closure check only in part and need signing keys and a
  real bank). `vat-evidence-rules.ts` needs the permission catalogue.
  `statement-bai2.ts` also needs `statement-detect.ts`.
- B: payment-run and bank-format registry (`bank-formats/*`), statement
  follow-ups, recon sign-off and cheque lifecycle (rule files), the PDC
  holding rule (cheque held in a PDC account until the bank presents it).
- C: reconciliation screens, statement upload.
- Do not copy: bank-specific default accounts and formats named after
  particular banks.

### 4.4 Budgets, cost centres, currencies, planning

- Contains: budgets by account and cost centre with monthly spread, uplift,
  CSV import, budget control (warn or block at posting), commitments from
  purchase, variance with favourable sign, cost-centre hierarchy and rules,
  allocations by driver, recurring entries, amortisation of prepaids, FX
  rates, revaluation of foreign balances, settlement gain and loss, forecast
  versions with what-if and group roll-up, workforce cost plan, retagging of
  dimensions.
- Size: `finance/planning/` 70 files, 10,570 lines, 16 test files, 136
  tests; `finance/dimensions/` 7 files. Portable subset 16 files, 1,425
  lines, 131 tests. Models about 32 (`finance-planning`, `finance-forecast`,
  `finance-retag`, `dimensions`).
- Maturity: built; the gap that a receipt outside the FX rate tolerance was
  refused instead of going for approval (X1) is marked Closed in
  `docs/PARITY-GAPS-OPEN.md`, with foreign-currency settlement of debit
  notes and contras. The audit also flagged that the group combined trial
  balance merges by account code (RPT register).
- Overlap: `apps/web/src/budgets` (31 files, demo scene), `payfx` and
  `entities` (14 files with currency use); no engine-side budget or FX
  revaluation maths.
- A: `finance/planning/budget-math.ts` (165 lines, 15 tests; already in
  integer fils), `budget-control-rules.ts`, `hierarchy.ts` (cost-centre
  tree), `allocation-math.ts`, `amortisation-math.ts`, `recurring-math.ts`,
  `recurring-check-rules.ts`, `schedule-state.ts`, `retag-rules.ts`,
  `fx-four-eyes.ts`, `fx-math.ts` (178 lines, 24 tests; A3, floats and a
  hard-coded USD rate), `forecast/compare-math.ts`, `forecast/group-math.ts`,
  `forecast/what-if-math.ts`, `workforce/workforce-math.ts`,
  `finance/dimensions/rules.ts`, `finance/cost-centre-rule-core.ts`.
- B: budget and forecast tables, budget-commitments query logic
  (`budget-commitments.ts`), FX settle and revaluation posting rules
  (`fx-settle.ts`, `fx-revaluation.ts`), `fx-balances.ts`.
- C: budget grid, forecast pages.
- Do not copy: the hard-coded AED/USD peg constant; a rate source must be a
  rule-pack parameter.

### 4.5 VAT 201, corporate tax and FTA audit file

- Contains: VAT 201 box computation by emirate, tax codes, determination of
  treatment per line, reverse charge, import VAT, advances, bad-debt relief,
  designated-zone handling, penalties and voluntary disclosure, FTA audit
  file (FAF) generation, VAT ledger checks; corporate tax working, carry
  forward, deferred tax, temporary items, group working, posting.
- Size: `finance/fta/` 24 files, 3,334 lines, 38 tests; `tax/` 40 files,
  6,553 lines, 101 tests; `finance/ct/` 17 files, 2,505 lines, 17 tests.
  Models 36 (`tax`, `corporate-tax`, `vat-xdeliv`).
- Maturity: the UAE compliance review calls the tax engine "better than most"
  and also lists open items needing a tax agent (supplier due diligence,
  2026 executive regulation changes, rounding policy, 90-day export
  evidence). Penalty module "partly out of date". Corporate tax is computed and
  posted per company, with carry-forward, deferred tax, temporary items and a
  group working (`finance/ct/`).
- Overlap: high. MubinFlow has `packages/engine/src/vat/*` (1,726 lines, 13
  test files), `tax/vat201*.ts`, `tax/corporate-tax.ts`. Do not port the
  VAT 201 logic; instead run the earlier ERP's `vat201.test.ts`,
  `boxes.test.ts`, `determine.test.ts` and `expense-vat-rules.test.ts`
  cases (about 67 tests) against MubinFlow's engine as a cross-check, and
  review every disagreement with a tax adviser.
- Gap worth porting: the FTA audit file. A search finds no FAF code in
  MubinFlow. `finance/fta/faf.ts` (318 lines, 6 tests) is A2 and needs only
  `money.ts`. `fta/vat-lines.ts` needs `tax/boxes.ts`; `fta/vat-reversal.ts`
  needs `fta/vat201.ts`. `faf-rows.ts` needs the e-invoice code table and
  `faf-data.ts` reads the database (class B).
- A: `finance/fta/faf.ts`, `fta/vat-lines.ts`, `fta/vat-reversal.ts`,
  `fta/vat201.ts`, `tax/boxes.ts`, `tax/determine.ts`,
  `tax/expense-vat-rules.ts`, `tax/penalty.ts`, `tax/verification-rules.ts`, `finance/ct/compute.ts`,
  `ct/carry-calc.ts`, `ct/deferred-calc.ts`, `finance/corporate-tax.ts`.
- B: the entry builders (`fta/vat-*-entries.ts`), filing lock and post-filing
  voids, `tax/` tables.
- C: return and audit-file screens.
- Not clean: `tax/filing-lines.ts` and `tax/journal-lines.ts` (their import
  chain reaches the database layer).
- Do not copy: the 5% constants and the penalty percentages as defaults
  (rule-pack).

### 4.6 E-invoicing (UAE PINT AE)

- Contains: UBL 2.1 PINT AE XML builder, pre-flight validator, outbox,
  worker with retries, exchange log (verbatim request and answer with
  hash), provider adapters (sandbox, generic REST, Peppol access point, two
  commercial providers), readiness catalogue, mandate dates, inbound parse
  of supplier e-invoices, credit-note documents.
- Size: `einvoicing/` 51 files, 8,398 lines, 11 test files, 97 tests; 36
  models shared with tax.
- Maturity: weakest of the finance set. Its own readiness audit found all 10
  generated sample documents broke at least two mandatory rules, no
  provider was ever connected, and the default provider is a sandbox that
  accepts everything.
- Overlap: MubinFlow has `ledger/einvoice-*.ts`, `books/einvoice.ts`,
  `tax/einvoicing.ts`, `slice-f-einvoice-ports` spec, ports to providers.
- Verdict: reference only. Reuse ideas, not code: the append-only exchange
  log, idempotency key reuse, forward-only status, worker outcome table
  (`worker-outcomes.ts`, A1, tested), and `mandate.ts` date logic after
  checking against current official texts. Do not port `build-xml.ts`
  (411 lines, A2) without re-validating against the published rule set.
- Do not copy: the sandbox-by-default setting, and the handling of VAT group
  members' e-invoice participant identity (the P28 audit found the group's
  number used for all members, which the official guidelines do not allow).

### 4.7 Period close and year end

- Contains: close task templates, dependencies and sign-off, flux analysis,
  accrual dates and auto-reversal, sign-switch, sub-ledger close, sweep of
  unaccounted events, group close, soft close, reopen with approval, journal
  upload from xls/xlsx, year-end closing entries, opening balances.
- Size: `finance/close/` 43 files, 6,361 lines, 18 test files, 120 tests;
  `finance/closing/` 5 files, 935 lines (year-end 511). Models: `close`,
  `approvals-close-parity` (10).
- Maturity: register still lists as open "month close does not enforce the
  close checklist or order" (RPT-005, owner decision), "year-end checklist
  accepts weak evidence" (RPT-007, engineer) and period lock only in
  application code (RPT-004); the parity register marks the close features
  (reopen with approval, sweep, group close, task flow) Closed.
- Overlap: `packages/engine/src/books/close.ts`, `ledger/periods.ts`,
  `report-close.ts`. Compare, then fill gaps (flux, working days, task
  rules).
- A: `finance/close/flux-rules.ts`, `task-rules.ts`, `accrual-dates.ts`,
  `adjustment-rules.ts`, `working-days.ts`, `upload/workbook.ts` (the
  spreadsheet reader; the workbook libraries are the earlier ERP's own
  small readers).
- B: `year-end.ts` logic (closing entries to retained earnings), `sweep.ts`,
  `reopen.ts`, `subledger-close.ts`.
- C: close board, Gantt, upload screens.

### 4.8 Fixed assets and leases

- Contains: asset register and categories, depreciation methods
  (straight line, declining balance and others), depreciation runs and
  reversal, disposal, revaluation, available-for-use rules, tax book, asset
  verification, movements and transfers, hire accrual (client-specific);
  IFRS 16 lease schedule, present value, maturity bands, lease VAT.
- Size: `assets/` 34 files, 6,125 lines, 46 tests; `leases/` 13 files, 2,457
  lines, 15 tests. Models: 13 in `assets`, `asset-tax-book` and `leases`, plus a share of the 23 in `assets-treasury-extras`.
- Maturity: depreciation and disposal audited; open finding ACC-06: a loss
  on asset disposal posted to depreciation expense (waits for a specialist).
- Overlap: `apps/web/src/assets` (32 files, 3,155 lines) depreciates
  straight line, monthly (`model.ts`), and posts through `postings.ts`. Not in
  MubinFlow: declining balance and the other methods in `methods-calc.ts`,
  lease accounting, tax book.
- A: `assets/methods-calc.ts` (192 lines, 18 tests), `depreciation-calc.ts`
  (8), `available-for-use-rules.ts`, `leases/schedule-calc.ts` (200 lines, 10 tests), `leases/vat-rules.ts`.
- B: depreciation run and reversal posting, disposal, tax book.
- C: register, runs screens.
- Do not copy: `assets/hire-calc.ts`, `hire*.ts`, `hire-accrual-report.ts`
  (equipment-hire business, client-specific).

### 4.9 Treasury

- Contains: bank facilities and utilisation, loan schedules (annuity, equal
  principal), daily-balance interest, discounting of cheques and bills with
  recourse treatment, letters of credit, guarantees, margin deposits,
  charges with VAT, alerts.
- Size: `treasury/` 34 files, 5,535 lines, 6 test files, 45 tests; models 4 in `treasury` plus a share of the 23 in `assets-treasury-extras`.
- Maturity: built; VAT on facility charges not recovered (documented
  simplification 2).
- Overlap: none in MubinFlow beyond `loanask` (staff loans, different).
- A: `treasury/treasury-calc.ts` (121 lines, 14 tests),
  `treasury/account-rules.ts` (10), `treasury/cheque-reference.ts`,
  `intercompany/loan-math.ts`.
- B: facility, LC and guarantee tables and posting.
- Value is low for an HR-led product; keep for a corporate finance pack.

### 4.10 Inventory and warehouse

- Contains: items, stock ledger with moving weighted average cost per item
  per warehouse, FIFO/LIFO layers (report only), counts and cycle counts,
  reservations, reorder and replenishment, MRP netting, bins and put-away,
  batch, serial and heat tracking, unit-of-measure conversion, catch
  weight, stock classes (raw, work in progress, finished), disposal, stock
  in transit, stock reclassification, valuation and account reconciliation,
  label generation, labels and scanning.
- Size: `inventory/` 133 files, 15,266 lines, 29 test files, 199 tests;
  portable subset 21 files, 1,475 lines, 167 tests. Models 52.
- Maturity: valuation logic is documented and verified. Register status:
  backdated movements use today's average (INV-014, open), no deadlock
  protection on multi-line stock postings (INV-006, open), counts apply the
  difference against the frozen quantity (INV-003, partly fixed), the FIFO or
  LIFO setting only changes a report (INV-010, open, owner decision),
  reservations advisory (INV-005, fixed). Core fact to carry over: the books
  are moving average even where a FIFO setting exists.
- Overlap: `apps/web/src/stock` is a 54-file, 6,369-line demo scene with
  its own rules in whole fils (`rules.ts` already does weighted average cost
  with half-up rounding; `reserve.ts`, `counts.ts`, `reorder.ts`) and a port
  contract to purchase (`docs/specs/2026-11-30-stock-purchase-port.md`).
  So `stock-math.ts` is a cross-check and test donor, not a first port. Not
  in MubinFlow: FIFO or LIFO layers, batch and serial allocation, unit of
  measure conversion, count buckets, MRP netting, bins and put-away, and any
  of this as engine code with tests.
- A: `inventory/stock-math.ts` (111 lines, 13 tests: receipt, issue,
  catch-weight; the heart of average costing), `cost-layers.ts` (6),
  `costing-method.ts`, `count-math.ts` (82), `count-buckets.ts`,
  `reservation-math.ts` (48), `report-math.ts`, `stock-age.ts`,
  `mrp-netting.ts` (101; 11), `tracking/allocate.ts` (132; FEFO/FIFO batch
  allocation), `tracking/bucket-weight.ts`, `tracking/reserved-math.ts`,
  `tracking/batch-requirement-math.ts`, `tracking/characteristic-values.ts`,
  `uom/convert.ts` (118; 13), `bins/putaway-math.ts`, `bins/task-order.ts`,
  `warehouse-ops/cartonise.ts`, `opening-lines.ts`,
  `stock-accounts-math.ts` (maps stock movements to ledger accounts).
- B: `stock.ts` `moveStock` (275 lines), the stock ledger append-only
  trigger, stock document flows, transit, reclass, disposal write-off gate
  (`write-off-gate.ts`), `prisma/models/inventory*.prisma`, `bins`, `serials`,
  `uom`, `stock-classes`.
- C: stock screens, scan and label pages, yard capture.
- Do not copy: scaffolding item classes, hire statuses, client item codes.

### 4.11 Purchase, import shipments and landed cost

- Contains: requisitions, RFQ rounds and award, purchase orders with
  revision diff, agreements and releases, goods receipt, three-way match,
  bills, returns with VAT, early-payment discount, expediting, supplier
  scorecard, supplier statements match, e-invoice intake (UBL parse,
  mailbox), item lists, import shipments, containers, customs duty, landed
  cost allocation by value, weight or volume, accrual and override.
- Size: `purchase/` 144 files, 18,934 lines, 41 test files, 277 tests;
  portable subset 33 files, 2,574 lines, 245 tests. Models 57.
- Maturity: register still lists "landed cost allocated by value only"
  (INV-011, open, owner decision) although `landed-cost-basis.ts` allocates by
  weight or volume for import costing; purchase return at current average
  (INV-020, open); a hard-coded 10% invoice-price tolerance (ACC register).
- Overlap: `apps/web/src/purchase` (67 files, 9,105 lines),
  `packages/engine/src/purchase` (460 lines, milli quantities, bp rates)
  and `ledger/match.ts` already cover order, bill, three-way match. Not
  covered: landed cost and import costing, RFQ analysis, return maths,
  statement match, UBL intake.
- A: `purchase/landed-cost.ts` (75; 12 tests), `landed-cost-basis.ts`,
  `import-costing.ts` (83), `containers-math.ts`, `return-calc.ts` (167),
  `rfq-analysis.ts` (164), `scorecard.ts`, `backorder-math.ts`,
  `order-currency-math.ts` (184), `revision-diff.ts`,
  `statements/match.ts` (150), `statements/statement-file.ts`,
  `agreements/rules.ts`, `early-discount/rules.ts`, `expediting/rules.ts`,
  `intake/ubl.ts` (153; needs an XML parser, the earlier ERP uses `@xmldom/xmldom`), `intake/line-match.ts`, `intake/rules.ts`,
  `intake/ubl-checks.ts`, `calculations.ts`, `matching.ts`,
  `prior-approval-rules.ts`, `void-rules.ts`, `weighed-bill-math.ts`.
  Companions: `lib/landed-cost-kinds.ts` and `manufacturing/costing2/cycle-math.ts`
  travel with `landed-cost-basis.ts`.
- B: receipt posting with goods-received-not-invoiced, landed-cost accrual
  accounts, import shipment tables (`purchase-import`, `purchase-landed`).
- C: purchase screens, supplier portal (`supplier-portal/`, 37 files).
- Do not copy: the customs duty default, the 25% landed-cost approval
  limit default and the 10% price tolerance as defaults (rule-pack
  parameters), any item-list names tied to the client's trade.

### 4.12 Manufacturing (BOMs, production, shop floor, scrap, tools, costing)

- Contains: bills of material and versions, routings and work centres,
  production orders (issue, return, completion, reversal), shop-floor
  capture, scrap recording and report, rework, tool register and tool life,
  machine maintenance, OEE, capacity load and finite scheduling, MRP
  (low-level codes, lot sizing, pegging, ATP, levelling, scheduling
  agreements), standard and actual costing in three stages (standard cost,
  cost cycles, material ledger), overhead pools, absorption and variance
  split, WIP posting, outsourcing to processors with bill match,
  engineering change, job costing.
- Size: `manufacturing/` 218 files, 28,848 lines, 36 test files, 330 tests;
  portable subset 23 files, 3,135 lines, 249 tests. Models 124. UI about
  25,800 lines.
- Maturity: the largest block. Register status: production orders cannot
  take material back (INV-001, partly fixed; server action only, no screen
  button), no normal or abnormal waste split in actual costing (INV-012,
  open), no WIP account with labour absorbed at rate and no variance
  (ACC-12, open, owner decision), WIP and cut-off defined differently in
  three reports (INV-008, open). Three-stage costing is switchable per
  company from an approved cut-over.
- Overlap: none in MubinFlow (no BOM, MRP or costing code found).
- A1 (no money, best first): `manufacturing/planning/engine.ts` (212; 8
  tests; time-phased MRP), `oee.ts` (123), `tool-life.ts` (106),
  `scrap-report.ts` (96), `finite-schedule.ts` (96), `capacity-load.ts`
  (101; companion `costing.ts`), `maintenance/math.ts` (114),
  `planning/forecast-math.ts` (94), `quality2/spc-math.ts` (84),
  `quality2/mill-math.ts` (153), `outsourcing/scorecard-math.ts` (73),
  `cost-variance.ts` (82).
- A2/A3 (money): `costing.ts` (287; 22 tests; BOM explosion, cycle
  detection, roll-up; floats), `job-costing.ts` (274), `completion.ts` (149;
  22 tests; completion journal lines, abnormal loss; companion
  `inventory/stock-accounts-math.ts` and the account-role catalogue, so
  cut the account types out), `overhead/variance-split.ts` (162),
  `overhead/math.ts` (123), `outsourcing/math.ts` (231; 29 tests),
  `costing2/cycle-math.ts` (3 tests); `costing2/variance-math.ts` has no test of its own.
- B: production order and BOM tables, work-centre and routing tables,
  overhead pools, three-stage cost ledger (`costing3/*`), completion
  reversal, shop-floor capture rules, models in `manufacturing*.prisma`,
  `factory-*.prisma`.
- C: factory board, shop floor, tablet and technician screens, scan and
  label pages.
- Do not copy: consignment conversion of customer steel (see 4.13), the
  steel and galvanising specifics (catch weight on black weight, mill
  certificates), client work-centre names, any rate or standard cost.

### 4.13 Quality, consignment

- Contains: inspection plans and sampling tables, lots and receipt
  inspection gate, NCR, CAPA, supplier 8D, gauges with calibration and
  gauge R and R, SPC, concessions, certificates (including mill
  certificates), customer returns, supplier switching rules, hold and recall
  of batches. Consignment in this code base means conversion of customer-
  supplied material into finished items (a job-work flow), not consignment
  stock.
- Size: `manufacturing/quality*/` 38 files, about 4,300 lines, 51 tests;
  `consignments.ts` 154 lines. Models about 18 (`quality`,
  `factory-quality2`).
- Maturity: P26 audit: well built where designed. Its high findings were
  that production could consume a held batch when no batch is named
  (MFQ-002, now fixed (verified)), held batch shipped on automatic pick
  (MFQ-001, fixed (verified)), and hold or recall does not follow the
  material into finished goods (MFQ-004, still partly fixed); 14 of its 35
  audit tests failed on purpose at audit time.
- Overlap: none.
- A: `quality/sampling.ts` (163; 13 tests), `quality/verdict.ts` (79; 12),
  `quality2/spc-math.ts`, `quality2/switching-math.ts` (6),
  `quality2/mill-math.ts`. `quality3/gauge-rr-math.ts` has no test of its
  own; write one if it is ported.
- B: plan, lot, NCR, CAPA tables and state flows; hold propagation rule
  (use the lesson, not the code).
- C: inspection and NCR screens.
- Do not copy: `consignments.ts` and its customer-steel terms.

### 4.14 Transport and fleet

- Contains: vehicles and renewals, trips with route rates and waiting
  charges, fuel economy, maintenance due, driver custody periods, traffic
  fines (attribution to the driver at the time, status, cap, deduction
  proposal, ledger, refund), statement import of fines, driver settlements,
  fleet payment controls.
- Size: `fleet/` 32 files, 4,848 lines, 6 test files, 54 tests; models 8.
- Maturity: built and unit-tested; several fines files are database-bound.
- Overlap: `apps/web/src/fleet` (21 files, 2,301 lines, demo scene) and
  `docs/specs/2026-11-29-fleet.md`: same problem (fine finds its driver by
  custody, company pays or proposes recovery, never deducted without
  sign-off). This is a direct match, so fleet is worth porting rules from.
- A: `fleet/custody-rules.ts` (130; 12 tests; `attributeAt` who held the car
  at a moment, Dubai time helpers; the type-only Prisma import needs
  replacing), `fine-status.ts` (11 tests), `payment-controls.ts`,
  `renewals.ts`, `transport-calc.ts` (70; 7; trip charge, fuel economy,
  maintenance due), `statement-parse.ts` (151; companions `imports/csv.ts`
  and `imports/fields.ts`, which are A1).
- B: `fine-attribution.ts` (289), `fine-deduction.ts` (274), `fine-cap.ts`,
  `custody.ts` (354), `fine-ledger.ts`, `fine-refund.ts`, trip and
  settlement posting, `fleet-custody.prisma`, `fleet-controls.prisma`.
- C: fleet board, trip and settlement screens.
- Do not copy: UAE transport-authority fine codes if they carry real
  schedule values (verify), haulage route rates, settlement formulas that
  encode a client's driver pay.

### 4.15 Delivery, yard and logistics

- Contains: transport requests, delivery notes, delivery reconciliation,
  proof of delivery with disputes, back orders, change requests, gate out,
  loading with shortage reasons, release rules, QR document codes, picking
  and scan tracking, weighbridge capture.
- Size: `yard/` 24 files, 2,544 lines, 4 test files, 47 tests;
  `sales/deliveries.ts` 373 lines plus `delivery-*.ts` in `sales/`; models
  about 23 (`yard-dispatch`, `yard-mobile`, `delivery-flow`,
  `delivery-proof`).
- Maturity: built; the delivery and consignment flow belongs to the
  client's yard process and is the most client-shaped block of operations.
- Overlap: none in MubinFlow (delivery text in `purchase` is receipt
  scheduling).
- A: `yard/loading-math.ts` (68; 12 tests), `yard/release-rules.ts` (165),
  `yard/doc-qr.ts` (82; needs a QR library). Low value outside a trading or manufacturing
  customer.
- B: delivery, proof and gate tables.
- C: all mobile and yard pages.
- Do not copy: anything with scaffolding quantities, hire dispatch, shortage
  reasons that encode client terms.

### 4.16 Projects and contracting

- Contains: projects and BOQ (with import), tenders and tender ranking,
  contract variations, interim payment certificates with retention and
  advance recovery, subcontracts, project billing, planning and scope,
  project profitability through ledger tags.
- Size: `projects/` 40 files, 7,836 lines, 6 test files, 49 tests; models
  28 (`project-contracts`, `project-planning`).
- Maturity: built; switchable per company (default off).
- Overlap: none in MubinFlow.
- A: `projects/certificate-math.ts` (245 lines, 21 tests; IPC with
  retention limit, advance recovery, release; A2), `boq-import.ts` (126),
  `tender-ranking.ts` (59).
- B: contract, variation, certificate and subcontract tables and posting
  (`certificate-posting.ts`, `certificate-reversal.ts`).
- C: project and certificate screens.
- Niche but self-contained; high value only if a contracting vertical is
  sold.

### 4.17 Intercompany and consolidation

- Contains: intercompany orders, trade documents, stock transfers and
  receipts, recharges, loans with interest, netting and netting payments,
  transfer pricing comparison, group vouchers (a single voucher posting in
  several companies), pair accounts; consolidation structure, currency
  translation, eliminations, unrealised profit in group stock, equity
  changes, group statements, IC matching and transit.
- Size: `intercompany/` 81 files, 10,509 lines, 14 test files, 86 tests;
  `finance/consolidation/` 37 files, 5,330 lines, 5 test files, 36 tests;
  models 38.
- Maturity: documented simplifications: unrealised profit not released on
  onward sale, no cross-company overhead allocation, buyer books IC sale on
  acceptance, group combined TB merges by account code (audit RPT).
- Overlap: `apps/web/src/entities` (multi-company, currencies).
- A: `finance/consolidation/translation-math.ts` (87; 5),
  `urp-math.ts` (114; 6), `ic-transit-math.ts` (110; 7),
  `group-equity-math.ts` (227; 7), `intercompany/netting-math.ts` (102; 6),
  `loan-math.ts`, `recharge-math.ts`, `tp-compare-math.ts` (158),
  `cross-split.ts`, `trade-lines.ts`, `stock-receipt-plan.ts`.
- B: eliminations, group chart, IC pair tables, group-voucher flow.
- C: group and intercompany screens.
- Do not copy: group structure, company names and chart in seeds.

---

## 5. Ranking

### 5.1 By value to MubinFlow

Value weighs three things: how much MubinFlow already has (checked in
`packages/engine` and `apps/web/src`), whether the module is sold in a
HR-led finance and ERP bundle, and how good the evidence behind the earlier
ERP's version is. "Fills a gap" means the engine has nothing; "compare"
means MubinFlow has it and the earlier code is a second opinion.

| Rank | Domain | Verdict | Why |
|---|---|---|---|
| 1 | Cash: statement parsers, matching, reconciliation maths (4.3) | Fills a gap behind a demo scene | Engine has a feed port and a result-file matcher but no statement-to-ledger matcher or reconciliation maths; code is integer fils with no companions. |
| 2 | Inventory beyond average cost: layers, counts, batch allocation, UoM, MRP netting (4.10) | Fills a gap; average cost is compare | `apps/web/src/stock/rules.ts` already has whole-fils average cost. |
| 3 | Purchase: landed cost, import costing, returns, RFQ, statement match (4.11) | Fills a gap | Order, bill and three-way match exist; landed cost does not. |
| 4 | Receivables: ECL, NRV, scoring, dunning, bad-debt relief, ageing (4.2) | Fills a gap | Absent from engine; ageing only in a web scene. |
| 5 | Budgets, cost-centre tree, FX revaluation (4.4) | Fills a gap behind a demo scene | `apps/web/src/budgets` has the screens, no engine maths. |
| 6 | Fixed assets methods and leases (4.8) | Fills a gap | MubinFlow depreciates straight line only; no lease schedule. |
| 7 | Fleet custody and fines (4.14) | Fills a gap behind a demo scene and spec | Same problem as `docs/specs/2026-11-29-fleet.md`. |
| 8 | Ledger core and payables rules (4.1) | Compare | Ledger kernel exists; use the earlier ERP's posting matrix idea, immutability SQL and tests as a review checklist. |
| 9 | Manufacturing and MRP (4.12) | Fills a gap (whole module) | Large; pure files very clean; value only if manufacturing is a product module. |
| 10 | VAT 201, corporate tax, FAF (4.5) | Compare, plus one gap | Port FAF; run the earlier tests against MubinFlow's VAT. |
| 11 | Consolidation and intercompany (4.17) | Fills a gap, needs database first | Group value. |
| 12 | Projects and contracting (4.16) | Fills a gap, niche | Only for a contracting vertical. |
| 13 | Close and year end (4.7) | Compare | Port flux and task rules only. |
| 14 | Quality and consignment (4.13) | Lessons, little code | Mostly database-bound; the consignment flow is client-specific. |
| 15 | Treasury (4.9) | Low | Low fit for an HR-led bundle. |
| 16 | Delivery and yard (4.15) | Low | Most client-shaped block. |
| 17 | E-invoicing (4.6) | Reference only | The earlier ERP's own audit says it is not ready; MubinFlow has ports. |

### 5.2 By porting effort (lowest first)

| Effort | Domain | Note |
|---|---|---|
| Low | Cash matching and parsers | A1, integer fils, no companions: format, rename, move tests. |
| Low | Manufacturing planning, OEE, tool life, scrap, scheduling | A1, plain numbers, quantities not money. |
| Low | Fleet custody and fine status | Small; replace one enum import. |
| Low to medium | Inventory maths, purchase landed cost and returns | A2: Decimal to fils and milli; rescale test values. |
| Medium | Receivables ECL and scoring, budgets, assets, leases, treasury | A2 and A3 mix; rule-pack parameters to extract. |
| Medium | Manufacturing costing and completion | A3 floats plus account-role coupling to cut out. |
| Medium to high | FAF, consolidation, projects | Companions and tax-adviser review. |
| High | Anything in class B at scale: stock ledger, posting, close, payables | New SQL, RLS, contract, routes, and an accountant's sign-off. |
| Not worth it | E-invoice builder, EBICS, positive pay, scaffolding, hire, delivery yard flows | Reference only or out of scope. |

---

## 6. Top 10 ready-to-port items

Ordered by value and effort together. Every path is under `src/server/` in
the earlier ERP. Each has a sibling `.test.ts` that imports the file itself,
vitest and, for Decimal files, `money.ts` (swapped during the port). The
exceptions are named: `finance/cash/xml-read.ts` and `finance/provisions/bands.ts`
have no test of their own (covered by the camt and ECL tests);
`statement-bai2.test.ts` also imports `statement-camt.ts` and
`statement-detect.ts`; `ecl-math.test.ts` also imports `ecl-history.ts`;
`allocate.test.ts` also imports `serial-states.ts`. None of the files in the
table reaches the database layer (closure check in section 9).

| # | Item | Exact files | Class | Tests |
|---|---|---|---|---|
| 1 | Bank statement matching and reconciliation | `finance/cash/matching.ts`, `recon-math.ts`, `cash-apply-rules.ts` | A1, integer fils | 13 + 8 + 8 |
| 2 | Bank statement parsers | `finance/cash/statement-parse.ts`, `statement-camt.ts`, `statement-bai2.ts`, `statement-detect.ts`, `xml-read.ts` | A1, integer fils | 11 + 4 + 4 |
| 3 | Stock layers, counts, reservations, batch allocation, UoM (average cost as cross-check) | `inventory/cost-layers.ts`, `count-math.ts`, `count-buckets.ts`, `reservation-math.ts`, `tracking/allocate.ts` (+ `serial-states.ts`), `uom/convert.ts`, `stock-math.ts` | A2 | 6 + 8 + 6 + 9 + 17 + 13 + 13 |
| 4 | Landed cost and import costing | `purchase/landed-cost.ts`, `landed-cost-basis.ts`, `import-costing.ts`, `containers-math.ts` (+ `lib/landed-cost-kinds.ts`, `manufacturing/costing2/cycle-math.ts`) | A2 | 12 + 12 + 3 + 6 |
| 5 | Expected credit loss, NRV, collections scoring, bad-debt relief | `finance/provisions/ecl-math.ts` (+ `bands.ts`, `ecl-history.ts`), `nrv-math.ts`, `finance/collections/scoring-math.ts` (+ the pure `dunning-math.ts`, `worklist-math.ts`), `finance/bad-debt/relief-math.ts` | A2/A3 | 20 + 10 + 9 + 17 |
| 6 | Budgets, cost-centre tree, FX revaluation | `finance/planning/budget-math.ts`, `hierarchy.ts`, `budget-control-rules.ts`, `fx-math.ts` | A1/A3 | 15 + 4 + 6 + 24 |
| 7 | Depreciation methods and lease schedule | `assets/methods-calc.ts`, `depreciation-calc.ts`, `leases/schedule-calc.ts` | A2 | 18 + 8 + 10 |
| 8 | Vehicle custody and fine attribution | `fleet/custody-rules.ts`, `fine-status.ts`, `transport-calc.ts`, `renewals.ts` | A1/A2 | 12 + 11 + 7 + 5 |
| 9 | Time-phased MRP and capacity | `manufacturing/planning/engine.ts`, `capacity-load.ts` (+ companion `manufacturing/costing.ts`), `finite-schedule.ts`, `oee.ts` | A1 | 8 + 14 + 5 + 11 |
| 10 | FTA audit file | `finance/fta/faf.ts`, `vat-lines.ts` (+ `tax/boxes.ts`), `vat-reversal.ts` (+ `fta/vat201.ts`) | A2 | 6 + 20 (`boxes`) + vat201 cases |

The order differs from the value ranking on purpose: items 1 to 4 have no
overlap with engine code, 5 to 8 need rule-pack parameters, 9 is a whole
module, 10 needs a tax adviser. Next in line: `projects/certificate-math.ts`
(21 tests), `finance/consolidation/translation-math.ts` and `urp-math.ts`,
`manufacturing/costing.ts` (22 tests, rewrite to fils).

Suggested first slice: items 1 and 2. They share no companions, the
arithmetic is already integer fils, and they exercise the whole procedure
once (rename, reformat to 80 columns, port tests, wire into
`packages/engine/src/index.ts`), after which the inventory and purchase
slices follow.

---

## 7. What not to copy

- Anything under `scaffolding/` (63 files: enquiry take-off, area pricing,
  contract closing, hire availability), `assets/hire-*`, and consignment
  conversion (`manufacturing/consignments.ts`, `owner-material.ts`).
- The default chart of accounts, bank accounts, account codes and demo
  data: `finance/system-accounts*.ts`, `finance/account-roles/` defaults,
  `prisma/seed*`, `src/server/demo/`, `test/fixtures/`, `migration-intake/`
  (client data intake), `src/server/help/` and `docs/marketing`,
  `docs/proposal` (commercial documents addressed to the client).
- Constants that look like data: VAT, duty, retention, penalty, interest and
  tolerance percentages; the fixed USD rate; UAE public-holiday and
  working-day assumptions; transport route rates; traffic-fine schedules.
- Test fixtures that use real-looking names, plates, TRNs or amounts from
  the client's seed (check each test before porting; the portable tests
  mostly use invented values, but the audit tests do not).
- The earlier ERP's own `docs/` text. The three existing digests already
  record the rules without its wording.

---

## 8. IP and licence cautions

- The repository has no `LICENSE` file; `package.json` says
  `"private": true`; its own architecture audit records the gap as open
  question ARC-008 ("ownership and reuse terms are undefined for a product
  being sold"; LGPL and MPL notices owed on delivery).
- The code was built against a customer's requirement document and sold by
  proposal. The proposal text in the repo
  (`docs/proposal/client-proposal/proposal.html`) offers a perpetual
  system licence for the client's four companies, "owned, not rented", with
  no stated assignment of source code or exclusivity. No signed contract is
  in the repository. Before any copy, confirm from the signed agreement (if
  one exists) that the vendor kept the source-code IP and that no
  exclusivity, escrow or source-delivery term covers these modules.
- The customer's requirement document, its data and its process details are
  the customer's confidential information. The portable maths files hold
  none, but the tests, seeds, screens, wording and decision notes do. Copy
  nothing from `docs/`, `test/fixtures/`, seeds or `docs/audit/`.
- Third-party content: the e-invoice schematron test runs the official
  rule files only when they are installed (they are not in the repo); they are
  official publications, not authored here, so check their terms before
  bundling. Libraries used by non-portable parts (`openpgp`
  LGPL, `web-push` MPL-2.0, `xml-crypto`, `@xmldom/xmldom`) are irrelevant to
  the A files, which have no third-party imports apart from `zod` in a few.
- Fonts in `src/app/fonts` carry the SIL Open Font License; irrelevant to
  the port.

---

## 9. Appendix: portable files, generated from the source tree

Method: a file qualifies if it has a sibling `.test.ts` with at least one
case and is in a scoped folder, and its whole import chain (not only its own
imports) reaches no database client, no `server-only` file, no framework, no
auth, approval, audit, sequence or action helper, and no outside package other
than `zod`, `@prisma/client` types and `node:` modules. The check ran on the
import closure: 14 candidates failed it (among them `finance/closing/closing-lines.ts`,
`finance/trial-balance-compare.ts`, `tax/filing-lines.ts`, `tax/journal-lines.ts`,
`imports/choice.ts`, `finance/accounting-policy-rules.ts`, `finance/cash/vat-evidence-rules.ts`,
`purchase/intake/mailbox-rules.ts`) or need an outside library
(`purchase/intake/ubl.ts` needs an XML parser, `yard/doc-qr.ts` a QR
library) and are not listed. The check is a text scan, so a few false
positives and misses are possible; confirm each file when its slice starts.
Money class: Int = integer fils or cents; Dec = `Prisma.Decimal` via
`money.ts`; Flt = money in JS numbers (heuristic, check by hand); None = no
money. "Out" = number of companion files outside the file's own folder (the
names matter in the domain sections above). ">80" = lines longer than 80
columns. "enum" = imports a Prisma enum type that needs a local replacement.
Files in `hr/`, `sales/`, `scaffolding/`, `migration-intake/`, `assets/hire*`
and platform folders are excluded. Pure files without a sibling test are not
listed (for example `finance/collections/dunning-math.ts`).

Total: 191 files, 20,006 lines, 1,623 test cases (after the closure check).

### Budgets, cost centres, currencies, planning

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/dimensions/rules.ts` | 117 | 7 | Flt | 0 | 22 |  |
| `finance/planning/allocation-math.ts` | 45 | 7 | Int | 0 | 7 |  |
| `finance/planning/amortisation-math.ts` | 92 | 7 | Int | 0 | 20 |  |
| `finance/planning/budget-control-rules.ts` | 41 | 6 | None | 0 | 12 |  |
| `finance/planning/budget-math.ts` | 166 | 15 | Int | 0 | 26 |  |
| `finance/planning/forecast/compare-math.ts` | 110 | 4 | None | 0 | 24 |  |
| `finance/planning/forecast/group-math.ts` | 134 | 6 | Flt | 0 | 16 |  |
| `finance/planning/forecast/what-if-math.ts` | 61 | 4 | None | 0 | 10 |  |
| `finance/planning/fx-four-eyes.ts` | 28 | 5 | None | 0 | 10 |  |
| `finance/planning/fx-math.ts` | 179 | 24 | Int | 0 | 52 |  |
| `finance/planning/hierarchy.ts` | 73 | 4 | None | 0 | 9 |  |
| `finance/planning/recurring-check-rules.ts` | 46 | 6 | Int | 0 | 6 |  |
| `finance/planning/recurring-math.ts` | 47 | 6 | None | 0 | 13 |  |
| `finance/planning/retag-rules.ts` | 61 | 7 | Flt | 0 | 11 |  |
| `finance/planning/schedule-state.ts` | 88 | 12 | Int | 0 | 20 |  |
| `finance/planning/workforce/workforce-math.ts` | 137 | 11 | Dec | 4 | 34 |  |

### Cash, bank and reconciliation

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/cash/bank-detail-rules.ts` | 47 | 7 | None | 0 | 13 |  |
| `finance/cash/bank-link/cert-chain.ts` | 252 | 8 | None | 0 | 52 |  |
| `finance/cash/bank-link/payment-status-rules.ts` | 42 | 3 | None | 1 | 15 |  |
| `finance/cash/cash-apply-rules.ts` | 269 | 8 | Int | 0 | 54 |  |
| `finance/cash/cash-flow-math.ts` | 279 | 7 | Int | 0 | 68 |  |
| `finance/cash/cash-pool-instruction-math.ts` | 129 | 5 | None | 0 | 20 |  |
| `finance/cash/cash-pool-math.ts` | 128 | 6 | Int | 0 | 29 |  |
| `finance/cash/cheque-words.ts` | 81 | 6 | Int | 0 | 8 |  |
| `finance/cash/duplicate-ref.ts` | 26 | 2 | None | 0 | 9 |  |
| `finance/cash/matching.ts` | 283 | 13 | Int | 0 | 54 |  |
| `finance/cash/pdc-date-rule.ts` | 62 | 6 | Flt | 0 | 21 |  |
| `finance/cash/positive-pay-file.ts` | 60 | 2 | Int | 0 | 19 |  |
| `finance/cash/positive-pay-notice.ts` | 50 | 4 | None | 1 | 13 |  |
| `finance/cash/recon-math.ts` | 89 | 8 | Int | 0 | 14 |  |
| `finance/cash/statement-bai2.ts` | 120 | 4 | Int | 0 | 24 |  |
| `finance/cash/statement-camt.ts` | 188 | 4 | Int | 0 | 44 |  |
| `finance/cash/statement-parse.ts` | 432 | 11 | Int | 0 | 57 |  |
| `finance/cash/transfer-file.ts` | 82 | 4 | Int | 1 | 7 |  |
| `finance/cash/vat.ts` | 7 | 1 | Dec | 0 | 1 |  |
| `finance/cash/weeks.ts` | 42 | 2 | None | 0 | 4 |  |

### Close

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/close/accrual-dates.ts` | 65 | 6 | None | 1 | 19 |  |
| `finance/close/adjustment-rules.ts` | 44 | 5 | None | 0 | 14 |  |
| `finance/close/flux-rules.ts` | 91 | 8 | Flt | 0 | 18 |  |
| `finance/close/subledgers.ts` | 170 | 7 | None | 0 | 22 | enum |
| `finance/close/task-rules.ts` | 84 | 8 | None | 0 | 23 |  |
| `finance/close/upload/parse.ts` | 256 | 6 | Dec | 2 | 43 | enum |
| `finance/close/upload/workbook.ts` | 93 | 11 | None | 2 | 22 |  |
| `finance/close/working-days.ts` | 35 | 4 | None | 0 | 5 |  |

### Consolidation

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/consolidation/group-equity-math.ts` | 228 | 7 | Dec | 0 | 44 | enum |
| `finance/consolidation/ic-transit-math.ts` | 111 | 7 | Dec | 0 | 19 | enum |
| `finance/consolidation/translation-math.ts` | 88 | 5 | Dec | 0 | 27 | enum |
| `finance/consolidation/urp-math.ts` | 115 | 6 | Dec | 0 | 12 |  |

### Corporate tax

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/ct/carry-calc.ts` | 61 | 3 | Dec | 1 | 12 |  |
| `finance/ct/compute.ts` | 206 | 9 | Dec | 1 | 35 |  |
| `finance/ct/deferred-calc.ts` | 125 | 5 | Dec | 0 | 26 |  |

### E-invoicing

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `einvoicing/build-xml.ts` | 412 | 19 | Dec | 0 | 55 |  |
| `einvoicing/mandate.ts` | 83 | 8 | Flt | 0 | 27 |  |
| `einvoicing/providers/artifacts.ts` | 107 | 6 | Flt | 2 | 21 |  |

### Fixed assets

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `assets/available-for-use-rules.ts` | 53 | 4 | None | 0 | 16 |  |
| `assets/depreciation-calc.ts` | 59 | 8 | Dec | 0 | 8 |  |
| `assets/methods-calc.ts` | 193 | 18 | Dec | 0 | 35 | enum |

### Fleet and transport

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `fleet/custody-rules.ts` | 131 | 12 | None | 0 | 26 | enum |
| `fleet/fine-status.ts` | 93 | 11 | Dec | 0 | 28 | enum |
| `fleet/payment-controls.ts` | 76 | 12 | Dec | 0 | 25 |  |
| `fleet/renewals.ts` | 27 | 5 | None | 0 | 7 |  |
| `fleet/statement-parse.ts` | 152 | 7 | Flt | 2 | 24 | enum |
| `fleet/transport-calc.ts` | 71 | 7 | Dec | 0 | 24 |  |

### Import helpers

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `imports/busy-hours.ts` | 16 | 2 | None | 2 | 6 |  |
| `imports/checks.ts` | 86 | 10 | Int | 0 | 15 |  |
| `imports/csv.ts` | 229 | 24 | Flt | 0 | 53 |  |
| `imports/fields.ts` | 364 | 24 | Flt | 0 | 92 |  |
| `imports/references-plan.ts` | 59 | 3 | None | 0 | 12 |  |

### Intercompany

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `intercompany/cross-split.ts` | 69 | 8 | Dec | 0 | 27 |  |
| `intercompany/group-voucher-evidence.ts` | 132 | 8 | Dec | 2 | 49 | enum |
| `intercompany/group-voucher-type.ts` | 34 | 3 | None | 1 | 8 | enum |
| `intercompany/loan-math.ts` | 52 | 6 | Dec | 0 | 12 |  |
| `intercompany/netting-math.ts` | 103 | 6 | Dec | 0 | 21 |  |
| `intercompany/recharge-math.ts` | 72 | 8 | Dec | 0 | 15 |  |
| `intercompany/stock-receipt-plan.ts` | 61 | 8 | Dec | 1 | 13 |  |
| `intercompany/tp-compare-math.ts` | 159 | 9 | Flt | 0 | 31 |  |
| `intercompany/trade-lines.ts` | 91 | 9 | Dec | 0 | 16 |  |
| `intercompany/transfer-file.ts` | 19 | 3 | None | 9 | 8 |  |

### Inventory

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `inventory/bins/putaway-math.ts` | 91 | 12 | Dec | 0 | 25 |  |
| `inventory/bins/task-order.ts` | 47 | 3 | None | 0 | 9 |  |
| `inventory/cost-layers.ts` | 57 | 6 | Dec | 0 | 13 |  |
| `inventory/costing-method.ts` | 29 | 5 | None | 1 | 6 |  |
| `inventory/count-buckets.ts` | 88 | 6 | Dec | 0 | 16 |  |
| `inventory/count-math.ts` | 83 | 8 | Dec | 0 | 10 |  |
| `inventory/item-picker-rules.ts` | 28 | 5 | None | 0 | 5 |  |
| `inventory/mrp-netting.ts` | 102 | 11 | Dec | 0 | 16 |  |
| `inventory/opening-lines.ts` | 52 | 6 | None | 0 | 14 |  |
| `inventory/report-math.ts` | 72 | 15 | Flt | 0 | 16 |  |
| `inventory/reservation-math.ts` | 49 | 9 | Dec | 0 | 7 |  |
| `inventory/stock-accounts-math.ts` | 86 | 7 | Dec | 0 | 28 | enum |
| `inventory/stock-age.ts` | 13 | 2 | None | 0 | 2 |  |
| `inventory/stock-math.ts` | 112 | 13 | Dec | 0 | 33 |  |
| `inventory/tracking/allocate.ts` | 133 | 17 | Dec | 0 | 29 |  |
| `inventory/tracking/batch-requirement-math.ts` | 20 | 2 | None | 0 | 9 |  |
| `inventory/tracking/bucket-weight.ts` | 84 | 12 | Dec | 0 | 26 |  |
| `inventory/tracking/characteristic-values.ts` | 75 | 5 | Dec | 1 | 12 |  |
| `inventory/tracking/reserved-math.ts` | 32 | 3 | Dec | 0 | 8 |  |
| `inventory/uom/convert.ts` | 119 | 13 | Dec | 1 | 24 |  |
| `inventory/warehouse-ops/cartonise.ts` | 103 | 7 | None | 1 | 25 |  |

### Leases

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `leases/schedule-calc.ts` | 201 | 10 | Dec | 0 | 39 |  |
| `leases/vat-rules.ts` | 71 | 5 | Dec | 0 | 24 |  |

### Ledger core, open items, statements

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/advice/status.ts` | 35 | 4 | None | 0 | 6 |  |
| `finance/corporate-tax.ts` | 71 | 7 | Dec | 0 | 19 |  |
| `finance/cost-centre-rule-core.ts` | 43 | 4 | Flt | 0 | 12 |  |
| `finance/custody/ageing.ts` | 35 | 4 | Flt | 0 | 6 |  |
| `finance/open-items.ts` | 162 | 9 | Dec | 1 | 21 |  |
| `finance/statements.ts` | 264 | 17 | Dec | 0 | 50 | enum |
| `finance/voucher-dates.ts` | 26 | 6 | None | 1 | 7 |  |

### Manufacturing

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `manufacturing/capacity-load.ts` | 102 | 14 | None | 0 | 21 |  |
| `manufacturing/completion.ts` | 150 | 22 | Dec | 8 | 46 |  |
| `manufacturing/cost-variance.ts` | 83 | 4 | Flt | 0 | 8 |  |
| `manufacturing/costing.ts` | 288 | 22 | Flt | 0 | 50 |  |
| `manufacturing/costing2/cycle-math.ts` | 153 | 3 | Dec | 0 | 44 | enum |
| `manufacturing/finite-schedule.ts` | 97 | 5 | None | 0 | 16 |  |
| `manufacturing/job-costing.ts` | 275 | 23 | Dec | 8 | 55 |  |
| `manufacturing/maintenance/math.ts` | 115 | 10 | None | 0 | 28 |  |
| `manufacturing/oee.ts` | 124 | 11 | None | 0 | 22 |  |
| `manufacturing/outsourcing/math.ts` | 232 | 29 | Dec | 1 | 53 |  |
| `manufacturing/outsourcing/scorecard-math.ts` | 74 | 7 | None | 0 | 15 |  |
| `manufacturing/overhead/math.ts` | 124 | 14 | Dec | 0 | 25 | enum |
| `manufacturing/overhead/standard-overhead.ts` | 55 | 2 | Flt | 1 | 12 | enum |
| `manufacturing/overhead/variance-split.ts` | 163 | 12 | Dec | 0 | 41 |  |
| `manufacturing/planning/engine.ts` | 213 | 8 | None | 0 | 45 |  |
| `manufacturing/planning/forecast-math.ts` | 95 | 6 | None | 0 | 19 |  |
| `manufacturing/quality/sampling.ts` | 164 | 13 | Flt | 0 | 40 | enum |
| `manufacturing/quality/verdict.ts` | 80 | 12 | None | 0 | 19 | enum |
| `manufacturing/quality2/mill-math.ts` | 154 | 4 | Flt | 0 | 38 |  |
| `manufacturing/quality2/spc-math.ts` | 85 | 3 | None | 0 | 14 |  |
| `manufacturing/quality2/switching-math.ts` | 105 | 6 | None | 1 | 40 | enum |
| `manufacturing/scrap-report.ts` | 97 | 6 | Flt | 0 | 14 |  |
| `manufacturing/tool-life.ts` | 107 | 13 | None | 0 | 25 |  |

### Notes and VAT

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/notes/adjusted-value.ts` | 48 | 4 | Int | 0 | 5 |  |
| `finance/notes/einvoice-document.ts` | 199 | 8 | Dec | 3 | 30 | enum |
| `finance/notes/printed-title.ts` | 22 | 2 | Flt | 0 | 12 |  |
| `finance/notes/vat.ts` | 70 | 13 | Dec | 0 | 23 |  |

### Projects and contracting

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `projects/boq-import.ts` | 127 | 5 | Flt | 0 | 14 |  |
| `projects/certificate-math.ts` | 246 | 21 | Dec | 0 | 34 |  |
| `projects/tender-ranking.ts` | 60 | 3 | Flt | 0 | 12 |  |

### Provisions (ECL, NRV)

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/provisions/ecl-math.ts` | 97 | 20 | Dec | 0 | 33 |  |
| `finance/provisions/nrv-math.ts` | 111 | 10 | Dec | 0 | 24 |  |

### Purchase and landed cost

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `purchase/agreements/rules.ts` | 86 | 12 | Flt | 1 | 18 |  |
| `purchase/award-binding.ts` | 62 | 4 | Dec | 0 | 20 |  |
| `purchase/backorder-math.ts` | 51 | 4 | None | 0 | 10 |  |
| `purchase/calculations.ts` | 91 | 15 | Dec | 0 | 19 | enum |
| `purchase/compliance-rules.ts` | 29 | 4 | None | 1 | 8 |  |
| `purchase/containers-math.ts` | 53 | 6 | None | 1 | 18 |  |
| `purchase/early-discount/rules.ts` | 51 | 6 | Flt | 1 | 10 |  |
| `purchase/expediting/rules.ts` | 60 | 12 | None | 1 | 13 |  |
| `purchase/expense-account-rules.ts` | 72 | 7 | Flt | 0 | 17 | enum |
| `purchase/import-costing.ts` | 84 | 3 | Dec | 2 | 19 |  |
| `purchase/intake/line-match.ts` | 104 | 8 | Flt | 4 | 15 |  |
| `purchase/intake/plan.ts` | 36 | 4 | Int | 0 | 11 |  |
| `purchase/intake/rules.ts` | 134 | 14 | Flt | 4 | 29 |  |
| `purchase/intake/ubl-checks.ts` | 32 | 4 | Flt | 4 | 10 |  |
| `purchase/item-lists/import-rules.ts` | 25 | 1 | None | 0 | 2 |  |
| `purchase/item-lists/rules.ts` | 74 | 9 | None | 0 | 19 |  |
| `purchase/landed-cost-basis.ts` | 89 | 12 | Dec | 2 | 28 |  |
| `purchase/landed-cost.ts` | 76 | 12 | Dec | 0 | 14 |  |
| `purchase/line-centres-math.ts` | 41 | 7 | Flt | 1 | 10 |  |
| `purchase/matching.ts` | 101 | 11 | Dec | 0 | 16 |  |
| `purchase/order-currency-math.ts` | 185 | 15 | Dec | 0 | 42 |  |
| `purchase/prior-approval-rules.ts` | 79 | 6 | Dec | 0 | 24 |  |
| `purchase/return-calc.ts` | 168 | 19 | Dec | 0 | 39 |  |
| `purchase/return-reversal-rules.ts` | 27 | 3 | Dec | 1 | 10 |  |
| `purchase/revision-diff.ts` | 105 | 8 | Dec | 0 | 13 |  |
| `purchase/rfq-analysis.ts` | 165 | 7 | Dec | 0 | 31 |  |
| `purchase/scorecard.ts` | 67 | 2 | Dec | 0 | 17 |  |
| `purchase/statements/match.ts` | 151 | 8 | Flt | 0 | 28 |  |
| `purchase/statements/statement-file.ts` | 33 | 6 | None | 9 | 11 |  |
| `purchase/void-rules.ts` | 32 | 4 | None | 0 | 9 |  |
| `purchase/weighed-bill-math.ts` | 33 | 2 | Dec | 0 | 9 |  |

### Receivables

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/bad-debt/relief-math.ts` | 94 | 17 | Dec | 0 | 28 |  |
| `finance/party-ledger/dni-math.ts` | 97 | 17 | Dec | 0 | 31 |  |

### Receivables collections

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/collections/escalation.ts` | 57 | 11 | None | 0 | 15 |  |
| `finance/collections/scoring-math.ts` | 229 | 9 | Flt | 0 | 45 |  |
| `finance/collections/strategy-blend.ts` | 30 | 7 | None | 0 | 12 |  |

### Treasury

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `treasury/account-rules.ts` | 80 | 10 | None | 0 | 22 | enum |
| `treasury/cheque-reference.ts` | 38 | 3 | None | 0 | 10 |  |
| `treasury/treasury-calc.ts` | 122 | 14 | Dec | 0 | 16 |  |

### VAT 201 and FTA audit file

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/fta/faf.ts` | 319 | 6 | Dec | 0 | 32 |  |
| `finance/fta/vat-lines.ts` | 88 | 12 | Dec | 1 | 16 |  |
| `finance/fta/vat-reversal.ts` | 18 | 4 | Dec | 0 | 3 |  |
| `finance/fta/vat201.ts` | 220 | 8 | Dec | 0 | 42 |  |
| `tax/boxes.ts` | 98 | 20 | Dec | 0 | 23 | enum |
| `tax/determine.ts` | 206 | 15 | Flt | 0 | 49 | enum |
| `tax/expense-vat-rules.ts` | 110 | 24 | Dec | 0 | 34 | enum |
| `tax/penalty.ts` | 69 | 7 | Dec | 0 | 19 |  |
| `tax/verification-rules.ts` | 74 | 8 | Flt | 0 | 15 |  |

### Yard, delivery and logistics

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `yard/loading-math.ts` | 69 | 12 | None | 0 | 14 |  |
| `yard/release-rules.ts` | 166 | 24 | None | 0 | 26 |  |

### Year end and opening

| File (under `src/server/`) | Lines | Tests | Money | Out | >80 | enum |
|---|---|---|---|---|---|---|
| `finance/closing/opening-rules.ts` | 60 | 5 | None | 0 | 18 |  |
