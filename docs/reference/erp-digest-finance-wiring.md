# Digest of an earlier ERP: finance wiring and per-client removal

Status: reference only. Read-only study of the owner's earlier ERP (Next.js + Prisma, one Postgres, multi-company,
built for one client). Nothing here is code to copy; it records structure, rules and lessons. No client, company or
person names are used on purpose. "The earlier ERP" is the only name.

Sources: its accounting rules, architecture, data model, portability and integrations docs; finance, close, controls,
approvals, analysis (report builder), customization, consolidation, intercompany, e-invoicing, audit-pack and
company-features code and schemas; its decision notes, module-removal notes, handover and migration docs.

Scale, for calibration only: about 950 tables in 129 schema files, 86 approval document types, a nightly ledger check
of about 108 results across its four companies, roughly 1,200 pages. MubinFlow is HR and payroll with a finance core:
take the patterns, not the breadth. Claims marked (inferred) are my reading, not stated in its docs.

---

## 1. How every module posts to the ledger

### 1.1 One writer, enforced by tests
- Ledger rows are created in exactly one function (`postJournal`); stock rows only in `moveStock`. Sales, purchases,
  payroll, assets, treasury, imports and intercompany all build lines and call it.
- A static test scans the server tree for direct writes to the journal and stock tables and fails when a file gains
  one not on an allow-list with a one-line reason. A second test scans for account-code literals (see 1.2).
- A third test ties a written "posting matrix" (business events) to the code: every function that calls the posting
  engine must be the named writer of a matrix row or be allow-listed; cited files and symbols must exist; rows carry no
  line numbers (they drift); every per-company switch a row names must exist with the stated default; every cited test
  must exist. Documentation cannot silently lie about the code.

### 1.2 Account addressing: system keys plus account roles
- Control accounts (receivables, payables, inventory, VAT in/out, goods received not invoiced, payroll payable,
  retained earnings, opening equity) are addressed by SYSTEM KEY; each company maps the key to its own account.
- Optional accounts are ACCOUNT ROLES: a registry entry (label, group, purpose, allowed account types, optionally "one
  account per counterparty company with a fallback") plus a mapping table (company, role, counterparty, account) edited
  on one screen; defaults come from the standard chart. Business code never names an account code.
- An unmapped role, or one mapped to an inactive or heading account, stops the posting with a message naming the role
  and the screen. A few paths still fall back by design (for example an older loan role, or cost of sales when an
  expense role is unmapped), so "never falls back" is not a rule it kept everywhere.
- Weakness recorded: the screen checks account type, not meaning, so a type-valid wrong mapping posts silently.
- Roles are read in batches (one lookup per role was a measured hot spot).

### 1.3 What the posting engine checks, in order
1. At least two non-zero lines; each line debit XOR credit; never negative (only a sign-switch reversal is negative).
2. Debits equal credits after rounding each line.
3. Every account resolves, belongs to the company, is active and postable.
4. Opening vouchers refused once opening is locked.
5. Period gate (section 2): hard or soft close, before go-live, closed sub-ledger, filed tax period, signed-off bank
   reconciliation, month with no period record, furthest-posting-date limit.
6. Dimensions: branch, business line and four company-defined ones, filled by derivation rules and account defaults,
   with per-account required/forbidden rules; cost-centre rules.
7. Number from a per-company sequence (advisory lock; the shared counter is always taken first to avoid deadlocks).
8. Written DRAFT with lines, then flipped to POSTED in the same transaction. A database trigger refuses later change or
   delete of a posted entry and lines; a deferred trigger re-checks balance at commit.

### 1.4 Source tagging
- Entry fields: voucher type (small enum), `sourceType` and `sourceId` (plain strings, no foreign key), reference,
  preparer, optional reversal link, optional auto-reverse date and method. The document stores its `journalEntryId` back.
- Source tags drive everything downstream: which sub-ledger a posting belongs to, the tax-filed lock, reports, and the
  nightly checks. Lines carry party (customer, supplier, employee), cost centre, project, dimensions, and for foreign
  currency the currency, amount and rate. The ledger stays single-currency; foreign data is a layer beside it.

### 1.5 Idempotency (learned late)
- Double submit on create-and-post (advance, receipt, cash purchase, claim) was an open finding for a long time. Fix, a
  general submission key: the form makes a key per render; the service wraps create-and-post in a transaction that
  (a) takes an advisory lock on company+scope+key, (b) looks the key up: same content returns the first document,
  different content is refused, (c) otherwise creates the document and the key row together, so a refused submit leaves
  no key. Internal callers (seed, imports, jobs) pass none. A 60-second content fingerprint remains as a second net.
- Inbound device feeds use the HTTP form: idempotency header, timestamp window, HMAC signature, replay returns the first
  answer, same key with another body is a conflict.
- Natural keys: one supplier invoice intake per (company, supplier, invoice number); one run per (company, month) for
  period jobs, by advisory lock plus a unique run row.

### 1.6 Reversal and correction
- A posted entry is never edited or deleted. `reverseJournal` posts the mirror on a chosen date, links both ways,
  refuses a second reversal and reversing a reversal, copies dimensions as they were, writes an audit row.
- A document reverses its own entries when voided; an entry raised by a document can be reversed only from it.
- Issued tax documents are corrected only by credit notes; a void is refused where law forbids it. A reversal of an
  entry whose VAT is in a filed return goes on a "post-filing voids" register.
- Approval reset (reopening an approved document): numbered request with reason, approval by the close-right holder,
  never in a closed month or filed period; the document is taken back as if never posted and re-approval posts a fresh
  one. Each document type registers its own reopen handler with a "why not" check.
- Approval-then-post: posting runs inside the decision transaction, so a failure rolls the approval back; a nightly
  check still looks for "approved but not posted" for changes made outside the app.

### 1.7 Payables and payroll posting shapes (pattern only)
Payables:
- Goods receipt: stock in at landed cost, credit "received not invoiced" at order cost and "accrued landed costs" for
  charges. Goods bill: clears received-not-invoiced, input VAT, credit trade payables. Expense bill: each line's chosen
  account with cost centre and project, input VAT unless reverse charge, credit payables. Penalties and demurrage are
  never stock cost.
- Two-way match (order and bill) is allowed when no receipt exists. Foreign-currency orders record the foreign amount
  and booked rate so payment settles in currency and month-end revaluation covers it.
- Supplier payment debits payables, credits bank; a payment run releases one payment per approved request and produces a
  bank file; a void posts the mirror; a stopped cheque is a void plus a new payment (two transactions, documented).
- Advances: held in payables by default; an optional per-company switch moves them to their own accounts and a
  held advance is released against bills later. Debit and credit notes net against bills.
- Duplicate checks: duplicate supplier reference and duplicate payment, with a recorded override.
Payroll:
- Run posted on the month's last day: salary expense (gross earned, reduced for unpaid leave and part months, plus
  approved overtime, revision arrears and retro lines) against salaries payable (net) and a deductions account. A
  per-company "deduction split" switch posts each deduction on its own account naming the employee; a run is refused if
  deductions exceed half of anyone's gross. Payment debits salaries payable, credits bank.
- Pay elements may carry their own account; expense is split by cost centre and project from timesheets or standing
  allocation. Employer-cost elements (pension, health cover) post outside gross, deductions and net.
- Loans and advances to employees post to staff-advance or loan roles naming the employee; early repayment credits the
  account stamped on the loan. Gratuity provision is a monthly run (increase to expense, decrease written back).
  Final settlement uses the provision and posts the balance; expense claims credit salaries payable and are paid from it.
- Month-end runs (depreciation, accrual release, prepaid and deferred amortisation, allocation, revaluation, expected
  credit loss, delivered-not-invoiced) each post one dated, reversible entry guarded by a run lock plus unique run row.

---

## 2. Period close, locks, year end, reopen

### 2.1 Layers of lock (all checked inside the posting transaction)
| Layer | Meaning |
|---|---|
| Period record per company and month | OPEN or CLOSED. A month with no record is NOT open by default: refused before the first period, otherwise a record is created. |
| Soft close (per month) | Documents cannot post; finance may still post adjusting manual vouchers (type and reason required, listed in close evidence). Lifting needs a reason; the row is kept. |
| Hard close | Refuses every posting dated in the month, from any source. |
| Sub-ledger close | Six sub-ledgers (receivables, payables, inventory, fixed assets, payroll, cash and bank), each with a named owner, closed separately. A posting belongs to one by source, voucher type and control accounts touched. With owners named, the ledger month closes only after all six. |
| Go-live lock | After approval of opening position nothing may be dated before go-live; no more opening vouchers. |
| Tax-filed lock | Nothing moves VAT in a filed period. |
| Bank reconciliation lock | No posting to a bank account at or before a signed-off reconciliation. |
| Stock period check | The stock engine refuses moves in a closed month (many stock moves change quantity without posting). |
| Furthest posting date | Postings beyond a company limit refused unless a system schedule declares a look-ahead (audited). |

### 2.2 Concurrency detail that mattered
- A post reads the period row with a shared lock held to commit; the close locks it for update first. A post in flight
  makes the close wait; a post arriving mid-close waits and is refused. Without this a voucher could land in a month
  closed at the same instant (found by a concurrency audit, fixed).

### 2.3 Close workbench
- Per month a task checklist from a template: owner, reviewer, due working day, dependencies, evidence, sign-off and
  review by different people; a note is required to sign off a task whose automatic check is red.
- Automatic checks from the books: drafts or pending vouchers, unposted invoices and bills, bank reconciled,
  depreciation, payroll posted, provisions run, recurring vouchers due, accruals, flux review (explanations for large
  movements), rejected transfers, held cheques, unallocated credits, expected credit loss.
- A month closes once ended and no manual voucher dated in it is draft or pending approval.
- Auto-reversing accruals: a flag on the voucher; a nightly job posts the linked reversal next month, never twice.
- Journal upload from spreadsheet: every line validated before anything saves; result is drafts through approval.
- Group close: all companies at once under a try-lock; consolidation has its own period and sign-off steps.

### 2.4 Reopen
- Needs a reason and a second person with the close right; the requester can never approve. Later versions route it
  through the approvals engine as a document type (rules, chains, a stricter chain for old months, delegation). Audited.
  Months before go-live can never be reopened.

### 2.5 Year end
- Checklist (blocking): every month since go-live closed, depreciation for each month, banks reconciled to year end,
  nothing in draft, trial balance balances.
- Posts one CLOSING entry dated the last day (income and expense to retained earnings) and locks the year; profit and
  loss reports exclude CLOSING entries so the year still shows results. Reopen needs a request and a second person and
  reverses the closing entry. An income account of a removed module with posted lines must stay ACTIVE until the year
  closes, or the closing entry cannot post (see 7.2).

---

## 3. Statements and reports finance produces
- Core (pure shaping functions, no database, unit-tested): trial balance, general ledger, day book, profit and loss
  (sections by type and subtype, monthly result), balance sheet (subtype groups plus an "Earnings" group), cash flow
  (direct and indirect, with a test that both agree), receivable and payable ageing, party statements, open-item matching.
  Sign convention: natural balance, so a healthy balance on any account type is positive.
- Tax: VAT return built from documents (boxes, zero-rated, reverse charge on both sides, credit notes in the period
  issued), filing voucher by category, tax audit file export, quarter settlement journal with a "difference 0" gate,
  corporate tax computed and posted.
- Cash and bank: reconciliation with sign-off, statement import (CSV, MT940), cheque register and calendar, payment
  runs and bank files, daily position, cash forecast.
- Group: consolidation (translation, eliminations, unrealised profit, equity, cash flow, drill to the company entry),
  intercompany matching, group vouchers posting one balanced journal per company in one transaction.
- Auditor pack: a catalogue of schedules (ledger, tax, provisions, confirmations, related parties, journal tests)
  exported as one ZIP or per schedule, each with a status. Executive layer: close checklist and exceptions panel.

---

## 4. Integrity checks and controls

### 4.1 Ledger integrity script (CLI and nightly job, same code)
One function returns PASS/FAIL per company per check; the CLI exits 1 on any failure.
- Posted entries balance; debits equal credits; every posted document has a journal.
- Each control account equals its sub-ledger: receivables, payables, inventory, stock in transit, goods received not
  invoiced, input and output VAT, borrowings, cheques, advances both ways, unbilled receivables, salaries payable,
  payroll runs and payments, foreign amounts equal their settlements.
- No negative stock; no overpaid invoice or bill; batches, serials and catch-weight agree.
- Lesson: the check itself was wrong. Receivables ignored open advances and payables ignored open supplier notes, so a
  valid advance would have tripped the nightly job. Write each sub-ledger identity out (AR = open invoices - unallocated
  receipts - open credit notes - open advances; payables mirror) and test it with a before/after posting test. Another
  false failure came from a test editing a line directly.

### 4.2 Nightly monitoring job
- Runs the ledger checks; runs journal tests on entries since the last run (large manual, round amount, back-dated more
  than N days, missing narration, weekend or holiday); counts database changes made outside the app (app transactions are
  marked); compares key table row counts with the previous night to notice deleted history; finds approved-but-not-posted
  documents; notifies finance once a day. It changes nothing. Lookback is 36 hours so a missed night is covered. It sits
  in a job registry with "run now" and run history; a run lock plus a "still due" check after the lock stops double runs.

### 4.3 Preventive controls
- Database: immutable posted journal and lines, balance-on-commit, immutable audit log, append-only stock ledger, posted
  documents undeletable. Hand-written migrations add CHECKs as NOT VALID then validate, so old rows only warn.
  Weakness: protections are only as strong as the app's database role.
- Application: tenant id only from the actor (static test), pages never import the database client, every server action
  calls an authorisation helper (static test), no bare transactions (one wrapper sets lock and idle timeouts and retries
  deadlocks), advisory-lock namespaces registered in a table checked by a test.
- Separation of duties: preparer cannot approve; requester cannot approve a reopen; close owner and reviewer differ;
  second person for opening approval, year reopen, production e-invoicing connection, rate-deviation payments.
- A control-change register: edits to approval rules and key settings go through a request and are recorded.
- Posted-date limit and anti-splitting flags. A seed bypass of second-person controls exists only on databases marked
  throw-away with reserved test addresses.
- Audit rows are written in the same transaction as the change (commit or roll back together), with from/to JSON.

---

## 5. Approvals and routing design
- Rule: company, document type, name, minimum amount (optionally discount percentage), role, priority, conditions,
  optional chain, escalation, anti-splitting. Conditions: lists (department, branch, cost centre, item group, party,
  project, budget status; empty means all) plus an optional expression (amount, discount, date ranges, AND/OR).
- Selection: higher priority first; within it the highest threshold, then most specific. No rule means the document goes
  ahead (or, for must-approve kinds, to a named fallback role).
- Levels: each has an approver type, mode (any one or all) and its own starting amount, so bigger amounts add levels.
  Types: fixed role or people; requester's line manager N up; one level per manager up; parallel role branches (one
  from each); up the reporting line until an approval limit covers the amount; full parallel sub-chains.
- Limits per role, position or grade (highest wins; a type-specific limit beats the general one). The reporting-line walk
  skips requester, preparer and ineligible people and has a maximum depth so a loop cannot hang.
- Delegation with dates and an acting identity (shown as "covering for"); escalation by reminder or move-on after N
  hours; fallback chain when nobody is eligible; bulk approval; notification links are single-use tokens (hash stored)
  that open the request after sign-in and never decide anything.
- Engine contract: a module raises a request with a subject (type, id, number, title, amount, discount, preparer,
  context) inside its own transaction, then puts the document in "pending approval". Each module REGISTERS a handler
  per type (what happens on approve and reject); a central file imports every module's handler file. A decision is
  bound to the document version (recomputed after locking; stale decisions refused). Nobody decides what they raised or
  prepared; the same person on two consecutive levels only if the rule allows. Retired types get a stub handler so
  stale links do not throw. The 86-value type enum is what tied every module to the core (see 7.3).

---

## 6. Report builder design
- Fixed catalogue: reports can never reach the database any other way.
- Dataset (declared in code): key, label, description, group, required permission, optional date column, fixed column
  list, default columns, and a fetch function for ONE company with hard caps (50,000 fetched, 5,000 shown).
- Column: key, label, type (text, number, money, date, enum), enum options with labels; cells are string, number or null.
- Definition (JSON, validated on save and run): dataset, columns, filters, up to two group-by levels (dates bucket by
  month, quarter, year), measures (sum, count, average, lowest, highest), sort (column or measure), top-N limit, chart.
- Filter operators depend on column type; date values may be relative ("last 12 months") resolved at run time.
- Engine is pure and unit-tested; result has columns, rows, totals, matched count, truncated flag, grouped flag; CSV
  export from the same result.
- Saved views: company, name, description, dataset key, definition JSON, shared flag, owner, optional standard key;
  private unless shared; per-user pins. Ready-made management reports are ordinary shared saved reports created per
  company from a code list (unique per company and key); they double as regression tests of the engine.
- Permissions: a dataset names its permission; the viewer needs it to list and to run. Users restricted to some branches,
  departments or own records may not use datasets (they read the whole company). One ledger-lines dataset lets finance
  build ad hoc views without new code.
- Lesson: removing a module means removing its datasets and checking saved reports that use them (the removal counted
  such reports first). Custom fields are not report columns.

---

## 7. Per-client differences and what they cost

### 7.1 How it varied per company (ONE codebase, multi-company; no per-client copies)
- Company features table: one row per company of booleans for optional lines of business; it ended with a single live
  switch. Missing row means off; a layout guard redirects to a no-access page; the menu hides entries; nothing is deleted;
  changes are audited; the reader is cached per request.
- Accounting switches (separate per-company settings that change posting): advances in their own accounts,
  delivered-not-invoiced accrual, payroll deduction split, discounting from the register, hold issued post-dated cheques,
  staged stock costing. Most default off with "missing row means off" so migrated companies never change by accident
  (hold-issued-cheques defaults on, so the rule is not universal). A new company starts with the four main switches on
  only after its chart maps the needed roles; an existing company moves by an approved reclassification voucher or an
  audited set-up with a readiness check that names every blocker at once. Soft close is a per-month state, not a switch.
- Account roles are the main way one chart differs per company without code. Dimensions add branch, business line and
  four company-defined dimensions. Approval rules, numbering style and e-invoicing provider are per company.
- Custom fields: administrator-added typed fields (text, number, date, yes/no, choice) on a fixed list of record kinds;
  values stored as canonical text in a side table by entity id; choices may use administrator-defined lookup lists;
  "field control" hides or makes read-only standard fields per role, enforced on the server by stripping restricted
  input. They never post and are not report columns.
- Cost: every posting switch multiplies the states the ledger check and posting matrix must cover; runtime "map this
  role" failures needed readiness checks; its simplifications list grew to 22 items, many "differs by switch".

### 7.2 Module removal: the one real removal (a whole line of business, hiring material out)
The owner chose to REMOVE it, not hide it. Two steps.
- Step A, code: 523 files touched (106 deleted, 415 modified, 2 added), about 16,900 lines out and 1,300 in: screens,
  menu, help, API fields, seeds, imports, dashboards, assistant tools, report datasets and columns, approval types (out of
  standard rules and pickers), tax rule kinds, labels and translations, tests. Tables, columns and enum values were KEPT
  and marked deprecated (additive-only rule on live data). Kept on purpose: anything that reads history (credit notes on
  an old document of the removed kind, enum labels, zero terms in reconciliations), the default-chart income account.
- Step B, schema drop, a later release of four migrations:
  - Evidence first: read-only counts for every table, column and enum value to drop, saved with the date and re-run on
    deploy day; all must be zero on a real database.
  - Two kinds of database. On a marked throw-away database (reserved test email domains, a marker row, plus a
    confirmation row a person writes for this deploy) every removed value is COPIED into a generic "removed values" table
    (feature id, table, row id, column, JSON value, date) then removed. On any other database nothing is removed; if a
    value or configuration row exists the migration RAISES and the transaction rolls back so a person decides.
  - Step 1 runs every refusing check of later steps before changing anything. Enum values are removed by a recreate-type
    method built from the catalogue at run time (keeps values other branches added), after a usage guard.
  - Journals from the removed module's source types block the drop. An account used only by removed roles is copied then
    deleted if unreferenced, else kept "history only"; it stays ACTIVE while it has posted lines in an unclosed year.
  - Migration runs before the traffic switch with a lock timeout; the case "migration ok, new version unhealthy, old
    version queries dropped columns" has no code answer, only a mandatory backup first.
- Review findings after the fact: assets stuck in a removed status needed a release action; a credit note on an old
  document could restock goods that never left; links of a removed approval type threw; item edits overwrote deprecated
  columns; a double submit created two requests; editing already merged migrations left checksum drift.

### 7.3 What made removal HARD there
1. The module was spread across layers: menu, permissions, approval enum and handler list, standard rules, report
   datasets, tax rules, dashboards, imports, seeds, help, translations, assistant tools, public API fields, tests.
   The removal note's own figure is 523 files.
2. Shared enums (document type, invoice kind, stock move kind, order status, asset status) need usage guards and a
   recreate-type migration.
3. A deal-type and period concept was threaded through the sales core (quotation, order, invoice, price list lines).
4. History readers (ledger check, stock reconciliation, valuation) still named the removed kinds; kept as zero terms.
5. Plain-id links without foreign keys: the database cannot say what depends on what, so evidence needed hand-written
   counts per column, and dangling ids are possible.
6. Default chart accounts and standard approval rules are created for every new company and leave rows behind.
7. Artifacts mirroring the code (posting matrix, data-model catalogue, menu and translation coverage tests) all had to
   change or fail CI.
8. One central approval-type enum and handler import list couple every module by name.

### 7.4 What made removal EASY there
1. One posting engine and one stock engine: removal never touches ledger rules; the allow-list tests name the writers
   that vanished.
2. No cross-module foreign keys, so dropping tables does not cascade into other modules.
3. Per-module route and server folders, so screens deleted by directory and the compiler listed leftovers (inferred).
4. Static tests (layering, ledger writers, matrix, tenant isolation, account literals) make a missed caller a failing
   test; the matrix test even asserts no row mentions the removed concept.
5. Account roles reached the removed module's accounts by mapping, so cleanup was a mapping delete plus an account decision.
6. A "removed values" table plus audit rows made the drop reversible in substance. A feature switch as an interim step
   would have been cheap (inferred; it kept one for another line and chose removal for this one).
7. Modules register approval handlers themselves; a stub handler covers stale requests.

### 7.5 Lessons for "client copy = duplicate the repo and DELETE modules"
- Give every module a deletion manifest kept beside it and tested: folders, nav entries, permissions, contract schemas,
  report datasets, workflow types, seed data, help, translation keys, tests, jobs, posting source types and roles.
- Prefer registries that a module joins and leaves (document types, datasets, nav, jobs, permissions, source types) over
  central enums and import lists every module edits. That coupling is what spread the earlier module across the tree.
- The finance core must own nothing a module can remove. Posting history of a deleted module must stay readable (keep
  source-type labels and role mappings as history); a fresh client copy has no history so deletion is safe there.
- Static tests should fail on dangling references, not only missing files; run the core suite for the minimal and full
  module subsets after every deletion.
- Keep per-client configuration in data (settings, templates, custom fields), not code branches, so copies can merge.
- Avoid posting-changing runtime flags in the finance core; they multiply states.
- For any live client data use evidence counts, copy-then-delete, refuse on any non-zero count, backup first.

---

## 8. Mistakes and lessons the docs record
1. Double submit on create-and-post stayed open until a hardening sprint (submission key, 1.5).
2. Deadlocks from numbering taking two counters in opposite orders, and from stock locks taken per line in different
   orders. Fix: fixed counter order; lock all balances of a document in one ordered statement.
3. A close could race a post and let a voucher into a month just closed (share vs update lock on the period row).
4. Login throttling counted "server busy" as a failed attempt, so an office locked itself out at start of day.
5. The reconciliation check was blind to advances and supplier notes (4.1). Check logic needs the scrutiny code gets.
6. A signed-off bank reconciliation was wrong by a material amount; sign-off did not check book balance against ledger.
7. Findings that were completeness gaps, not arithmetic: bank accounts with credit balances, tax payable unpaid for long,
   intercompany accounts with wrong sign after one manual journal, a payment pointing at an already-settled bill, a gain
   account mapped one account out, no real equity structure (an opening-equity plug). Build such checks in from day one.
8. Purchase returns reversed input VAT at a flat rate instead of copying the bill; goods returned on a credit note
   re-entered stock at today's average, not original cost; a payment request could be charged to a control account;
   claims went to one account with no VAT recovery; deductions credited an advances account without an employee;
   disposal loss went to depreciation. Rule: every reversal copies the original; guard control accounts.
9. A rounding "true-up" plugged ledger vs stock differences with no limit, reason, source or approval, under the system
   actor. It was retired and now refuses any non-zero difference. Never add an unattributed plug.
10. Database protections were switchable by the application's own role, and several tables had no protection.
11. Parallel builders edited each other's schema files, so later tables use plain ids (no foreign keys, cascade or
    relation graph). Accepted deliberately and documented as a trade-off.
12. Parallel work collided on decision and migration numbers, the nav file, generated app map and translation files.
13. Docs drifted from code; the cure was machine-checked matrices and "checked against the code on date X" stamps.
14. A migration that refuses on any value would have failed a hosted demo build; hence the two-kind-of-database rule.
15. Review discipline: every money, tax, stock, payroll, migration, auth or tenant change got written accountant and
    engineering reviews with verdicts, conditions fixed tests-first; a builder's self-review never counted as independent.
16. Known order-dependent tests were listed openly, not skipped. Integrations were built against a sandbox and the docs
    state plainly that no live provider was tried.

---

## 9. Mapping: earlier ERP concept to MubinFlow concept
MubinFlow facts used here (from `docs/specs/2026-11-30-commercial-modules-contract.md` and `docs/BUILD-BRIEFS.md`):
the posting hook is fed by `<module>/postings.ts` exporting `<module>Postings(state, mode): OtherPosting[]` (id, date,
by, detail, balanced lines, `ruleId`; one journal per event with a stable id, derived from state so a rebuild never
doubles); `ledger/books.ts` and `ledger/derive.ts` belong to Finance A and are not on this branch yet (the `apps/web/src/ledger`
folder here has `derive.ts`, `periods.ts`, `sources.ts`, `matrix.ts`, `accounts.ts`); modules use `defineModule` with `requires`
only for hard needs, and ports with a default for when the other module is off; FIN-008 integrity, FIN-009 month-end
close and REP-018 report builder are briefed in BUILD-BRIEFS tasks 21 and 23.

| Earlier ERP concept | MubinFlow concept |
|---|---|
| `postJournal`, the only ledger writer | The posting hook in `ledger/books.ts` plus `derive.ts`. Modules emit `OtherPosting[]` as data; they never write journals. Keep a static test that no module writes journals directly. |
| System keys and account roles with a mapping screen | The expense and role map already in `ledger/accounts.ts`, `ExpenseMapPage`, `matrix.ts`. Add: unmapped role stops with a named message; a no-account-code-literal test. |
| `sourceType`/`sourceId`, plain ids, no foreign keys | `ledger/sources.ts` and `ruleId` on each posting; a module owns its source types and registers them. |
| Submission key idempotency | Stable posting ids (already the rule) plus an idempotency key on every create-and-post endpoint in `packages/contract` and `packages/api`; the demo store honours it too. |
| `reverseJournal`, never edit | "Step taken back removes its journal" under derive-from-state; manual journals use a linked reversal entry. Never allow edit of a posted journal. |
| Posting matrix plus its static test | `matrix.ts` plus a test tying each `<module>Postings` writer to a matrix row. |
| Payables module (bills, payments, runs, duplicate check) | `payables` (core finance side, owns the supplier master); `purchase` requires it; port fallback "no payables, order closes at receipt". Add duplicate-reference check with recorded override. |
| Approval engine (rules, chains, limits, delegation, version binding) | The existing request and sign-off engine (wording: sign off, book, decline). Borrow: amount and department conditions, chain levels, delegation with dates, version binding, no self-approval, a registry where each module registers its own types. |
| Soft, hard and sub-ledger close, go-live lock, close tasks | FIN-009 month-end close: checklist with owners, period lock in `periods.ts`, sign-off chain, reopen with reason, opening roll. Sub-ledgers limited to payroll, payables, cash at first. |
| Year-end closing entry and lock | A year-end step in the same close flow. |
| `check:ledger` and nightly job | FIN-008 integrity check: journal balance, gaps in series, orphan postings, period-lock breaches, control account equals sub-ledger; one function behind a CLI and a scheduled check; before/after posting test per identity. |
| Journal tests (large, round, back-dated, narration) | Optional extras of the same integrity report. |
| Report builder (datasets, saved shared views, permission per dataset, caps) | REP-018: a dataset registry where each module declares its datasets (deleting a module deletes them), definition validated by a `packages/contract` schema, pure engine in `packages/engine`, masking and seat rules on every column, standard reports as saved shared views. |
| Pure statement shaping | `packages/engine/src/ledger/report-*` already follows it; keep free of data access. |
| Company features and switches | The Setup "Modules" page with one switch per module, plus the module-off matrix test. Avoid posting-changing flags. |
| Module deletion (523 files, guarded schema drop) | A deletion script driven by each module's manifest, then the module-off matrix and import-boundary tests. |
| Data export, migration intake, jobs registry | Later items: per-tenant export from the data model; dry-run import with an exceptions register; a jobs registry with run lock. |
