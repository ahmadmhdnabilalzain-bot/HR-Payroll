# Finance and bookkeeping module: specification

Date: 29 Nov 2026. Status: SPEC, revised after the independent review
(`2026-11-29-finance-review.md`) and the advisor's rulings; section 10 maps
each finding to its edit. No product code.
Decision record: `docs/decisions/2026-11-29-ledger.md`.
Appendix (accounts, posting tables, R01 to R40, migrations and owners,
competitor items, tenant settings):
`2026-11-29-finance-bookkeeping-appendix.md`.
Evidence of what was checked in the code: `2026-11-29-finance-revision-
notes.md`.
Sector profiles (bank, insurer, SME) drive wording, modules and rule
packs in one codebase: sections 1.2 and 3.18.
Owner rulings it serves: LEDGER 24a, 24b, 24c, 24d, 24f, 24l, 24m.

Evidence labels are kept as the research gave them: verified, excerpt,
vendor claim, not found, likely gap, verified gap, unverified. Competitor
names appear in this file and its appendix only. They never appear on a
screen ("your current system").

This is engineering input, not legal or tax advice. No sentence here is a
compliance claim. Section 9 holds the wording rules and the questions that
only counsel or the FTA can settle. Where counsel has not answered, a
statement reads "flag only, not computed".

## 1. Goal, users and jobs

### 1.1 Goal

One ledger that every money-bearing module posts into, so that payroll,
claims, PRO fees, IT purchases, fleet charges and bank reconciliation
produce one set of immutable, dated, dimensioned, source-linked entries,
with UAE VAT and corporate tax records kept as the entries are made, not
rebuilt at quarter end. Bar (LEDGER 24c): a feature is done only when it
is specified, backed (contract, API, migration, RLS, audit, tests) and
walked in a browser by the person who does the job.

Automation first (24b): the ledger is never typed into if the system
knows the answer. Entries come from signed-off source events. Documents
are read into drafts. Rules, not people, choose accounts. People decide
only what is a judgement: approval, a lock, a GL release, and in books mode
a VAT recovery decision.

### 1.2 Two modes (per entity, switched on in Setup)

- Sector profile (per company, set in Setup and held by tenant
  configuration, `tenant_profile`; this module adds no sector column):
  `bank`, `insurer` or `sme`. One codebase. A profile is data plus rule
  packs: wording, chart template, enabled posting streams, CT tags,
  outsourcing checklist. It never forks code (section 3.18).
- Sub-ledger mode (default for `bank` and `insurer`). The client's core
  and general ledger stay the book of record (for a bank, CBUAE
  Outsourcing Regulation Art 6.1 keeps the Master System of Record with
  the bank; LEDGER 24d). Our ledger holds only what our modules
  originate: staff cost, claims, PRO, IT, fleet, supplier bills,
  accruals, and for an insurer agent and broker commissions. It exports
  batches to the client's GL. In this mode it:
  - holds no cash account: settlement posts to a control account that the
    client's GL clears, and every batch is tied to its exported lines
    (3.6, 3.14);
  - holds no premium, interest or fee income and no output VAT;
  - computes no VAT recovery, no VAT 201 box 9 or 10 and no claimed
    figure: it records net, VAT and tax code per line, holds input VAT
    pending, and exports the analysis (3.7);
  - takes on no retention duties, purge or regulator login (3.9).
- Books mode (SME without accounting software; later phase). Adds
  receivables for fee-bearing supplies, equity, bank accounts, cash flow,
  balance sheet, output VAT, the VAT computation, retention and purge,
  an external auditor login and invoice issuing. Same tables, same rules;
  more accounts and screens switched on. Never both modes for one entity.

### 1.3 Jobs per role

- Finance officer: clears posting exceptions, approves bills, runs the
  month-end checklist, releases GL batches. Works from the exceptions
  queue, not the whole ledger. Sees one "staff cost" row per entity, not
  the pay accounts, unless granted `view-pay-cost`.
- Accountant (controller): owns chart, rules and lock; signs accrual
  journals; answers the auditor. In books mode also signs the VAT working.
- HR: owns the pay run and settlements; sees posting status of their own
  items (posted, held, why), never ledger accounts.
- General manager: signs close and exceptions over thresholds; sees cost
  by branch and department; no posting rights.
- Chairman: read-only cost and status; pay-confidential accounts only if
  granted.
- Auditor (internal): time-boxed `audit-read` grant on an existing
  member, MFA, integrity report, audit pack, source documents; no write
  path. An external auditor or regulator principal is books mode, later
  (3.11).
- Line manager approving spend: sees the request, the budget left in their
  cost centre and the supplier; approves or returns; no ledger access.
- Supplier-facing steps that stay internal: onboarding checks (FTA
  Decision 13), bank-detail change with callback evidence, payment advice
  preparation. No supplier signs in; no outbound email here (24c).

## 2. Honest status today (24c vocabulary)

Read on 29 Nov 2026 in this worktree and in the eight `api-plan-*` branches
(`2026-11-29-finance-revision-notes.md`, section 1).

| Thing | Status | Evidence |
| --- | --- | --- |
| Bank reconciliation (`recon`) | demo scene | in-memory state |
| IT requests, cost classes A/B/C | demo scene | `it`, `wpg-it.ts` |
| ERP posting preview (`setup/erp`) | demo scene | "not an entry" |
| Expense claims, web (`pay`) | demo scene | demo state |
| Expense claims, API (Plan 6) | backed here, not browser-verified | 601-605 |
| VAT, CT, e-invoice functions | backed in engine only here | tests green |
| VAT/e-invoicing API (Plan 12) | built on api-plan-12, unmerged | 1201-1208 |
| Corrections, spine (Plan 11) | built on api-plan-11, unmerged | 1101-1108 |
| Finance API (Plan 16) | not built (plan text) | none |
| PRO quotation flow | demo scene, other branch | worktree a39f |
| Fleet fines and Salik | not started | none |
| Agent and broker commissions | not started | assumed interface |
| Sector profiles (insurer second client) | not built | 3.18 |
| Tenant configuration (24m) | spec only | tenant-configuration spec |
| Gratuity accrual function | does not exist | settlement only |
| Hosting region control | not built | deployment property |
| Anything in this spec | not built | this file |

Notes. The ERP preview's codes are invented, and its code 2120 (staff
loans) is typed as a liability; a loan to staff is an asset, so the real
chart (Appendix A) corrects it. The demo chart is
`packages/demo-data/src/wpe-erp.ts`; `apps/web/src/setup/erp/source.ts` is
only its loader. The engine has `calculateGratuity` (with the two-year
cap), `accruedHalves` and `balanceHalves` (leave) and the tax functions
`vatOnNet`, `checkDocumentVat`, `computeVat201`, `computeCorporateTax`,
`einvoicingDeadlines`, `tinFromTrn`, `participantIdFor`. None exists as an
accrual or ledger function. The pay run stores payslips sealed with the
company key and only the run gross in clear (migration 007).

## 3. Architecture

### 3.1 Principles

1. Sub-ledger and posting engine first; books mode is the same engine.
2. Every posting comes from a source event that already carries its own
   sign-off (pay run approved, claim approved, bill approved). Posting an
   already-signed event is automatic and says which rule did it; there is
   no human poster. A draft from document reading, a manual journal, a
   rule change, a period close and a GL release each need a named person.
   The control claimed is narrow: the maker is not the checker, and period
   close and GL batch release each need a separate grant (3.11).
3. Immutable by construction: no UPDATE or DELETE on journals or lines; a
   mistake is a reversal plus a new entry.
4. Pure core in `packages/engine/src/ledger/`: balance check, allocation,
   the canonical string to hash, accrual maths and (books mode)
   apportionment. No db, clock, env, and no crypto: the engine package has
   one dependency, `zod`. The SHA-256 is computed in `packages/api`, reusing
   `canonicalJson` and `sha256Hex` (`audit/canonical.ts`, which writes
   bigint as a string).
5. Statutory numbers (rates, thresholds, ratio rules) live only in engine
   rule packs with source, article, text version, retrieved date (R40).
   API and contract hold none. Plan 12's banned-wording scan applies
   (3.17).
6. One kernel (24f): the approval spine (generalised in A0, 3.11), file
   store, audit chain, item page, export seam and one job runner (kernel
   slice K1, 3.6) are reused, not copied.
7. Payroll confidentiality: payslips are sealed, so the ledger never holds
   a person's pay in clear (3.3).
8. Region is a deployment property, not a feature of this module (3.9).

### 3.2 Chart of accounts (CoA)

The typed chart is Appendix A.

- Account: code (4 digits), name and `name_ar`, type (asset, liability,
  equity, income, expense), normal side (Dr or Cr), class (normal,
  `pay-confidential`, `tax`, `clearing`), modes active in, CT tag (3.8),
  default tax code (`tax_codes`, 3.7), active, `ext_code` per export
  target (the client's own GL code; their chart is theirs).
- Templates, chosen at setup and then owned by the company, and carried in
  the tenant pack (Appendix F): bank and insurer templates hold only
  accounts our modules touch (the insurer adds commission accounts,
  Appendix B2), with a blank `ext_code` that Setup must fill before the
  first batch; the SME books template adds 1010 bank, 1310 receivables,
  3xxx equity, 4xxx income, 8010 tax expense.
- Codes 5010 to 5090 and 2110, 2115 keep the demo preview's codes so the
  demo and the real chart agree. The pay-confidential accounts are listed
  once, in Appendix A, and are class `pay-confidential`.
- Arabic names are required fields, not an afterthought (R31).
- Accounts are never deleted; a used account is deactivated, and a code
  never changes meaning (an `ext_code` change is versioned).
- Account names never contain the words "recoverable", "filing-ready",
  "compliant" or "certified" (the scan reads names, 3.17).

### 3.3 Journals and entries

- Money. `LedgerMoney` is a signed 64-bit amount in fils (bigint), with its
  own wire regex (`^-?\d{1,17}\.\d{2}$` and a range check against the
  64-bit maximum) and a property test. It is new and lives in the contract
  next to `Money`; `Money` (non-negative, at most 999,999,999.99) is left
  unchanged and stays the type for pay and claims. Trial balances,
  cumulative balances, reversals and credit notes use `LedgerMoney`. Defined
  in slice A0, before the contract freeze, because every slice imports it.
- Header: id, entity, series, number (gapless per entity and series,
  allocated inside the posting transaction under a row lock), entry date
  (event), posting date (period, in Asia/Dubai time), period, currency,
  status (`posted` only; drafts live in `journal_drafts`, 1803), source type and
  id, source document file ids, rule id and version, reverses_id, memo,
  created by, approved by, `line_count`, `total_debit`, `tx_id`, `hash`,
  `prev_hash`.
- Line: account, debit, credit (fils, one of them zero), dimension keys
  (3.5), tax code, VAT amount, foreign amount and currency and rate (if
  any), `account_class` copied from the account at post time.
- Header and lines are written in one transaction by one function
  (`ledger_post`). The header stores `line_count`, `total_debit` and
  `tx_id` (the transaction id). A trigger refuses an INSERT into
  `journal_lines` unless its journal was created in the same transaction;
  UPDATE and DELETE on both tables raise. So a later transaction cannot
  add balancing lines to an old journal. This is a design statement: the
  A1a real-PostgreSQL race suite proves it, and the hash check is the
  backstop that finds a change afterwards.
- Balance: a deferred constraint trigger refuses commit if debits differ
  from credits per journal (AED) or the line count differs from
  `line_count`. Rounding: tax is rounded once per document (R06); splits
  use largest remainder so parts sum exactly.
- Immutable: UPDATE and DELETE raise (as `audit_events` does). A
  correction is a reversal (`reverses_id`, unique, so one reversal per
  journal) followed by a new journal. The reversal date rule is in the
  lock matrix below.
- Hash chain: per entity, `hash = sha256(prev_hash || canonical(header,
  lines sorted, rule versions, source ids, sha256(journal_detail_enc)))`.
  The sealed-detail digest is inside the hash, so the detail cannot change
  and a later erasure (books mode, 3.9) can remove it without breaking the
  chain. The head row is locked `FOR UPDATE` like the audit head.
  `ledger_heads` needs UPDATE (as `audit_heads` does, `002_audit.sql`), so
  anyone holding the app role could rewind it; the accepted risk is the
  same as for audit and the daily anchor below limits it. `GET
  /v1/ledger/integrity` recomputes and returns `{ok, checked,
  firstBadSeq}`. The daily head hash is also written to the audit chain
  and printed on every report footer, so a printed report ties to the
  chain. Parity with Odoo (SHA-256 chain, verified, S44, S45); a lead is
  only claimed where section 5 allows it.
- Period lock: `ledger_periods(entity, year, month, status)` with
  `open`, `soft-closed` (controller can reopen with a reason) and `closed`
  (irreversible; adjustments go to the next open period tagged with the
  original period). The matrix:

| Case | open | soft-closed | closed |
| --- | --- | --- | --- |
| System posting of a late event | posts | next open period, tagged | same |
| Manual journal | grants | `close-period` holder | exception only |
| Reversal of a journal in it | original date | next open, tagged | same |
| Change the status | `close-period` | reopen: reason, second person | none |

  Rules that complete the matrix. Posting date is the Asia/Dubai calendar
  date of the event; a month end near midnight uses that zone. If the next
  period is also closed the posting goes to the first open date, tagged with
  the original period; if none is open nothing posts and the event waits
  as an exception. A lock exception names the journal or event, a reason,
  an expiry (required, no default), an approver who is not the requester
  and an MFA session; it may post a reversal of a locked journal; it is an
  audited record (N2 #3). An intercompany pair posts only when both
  entities have an open period for the date, else both halves wait as one
  exception; there are no half pairs. Every cell has a test on real
  PostgreSQL.
- Source links: every line carries source type and id; every journal can
  list its file ids with SHA-256. Scans must be whole (Decision 4/2026:
  partial scanning is not accepted): page count is stored and checked.
  `files` has no page-count column and `attached_to` is write-once and
  single, so a link table (`bill_attachments`, Plan 16, for bills;
  `journal_files`, 1803, for journals) and a `files.page_count` column
  (1809) are in the migrations.
- Pay confidentiality (the leak to avoid): payroll lines are aggregated by
  account and dimension (branch, department, cost centre), never one line
  per employee. Detail lives in `journal_detail_enc` sealed with the
  company key (AAD `<company>:<table>:<column>:<row>`, the keyring
  convention, so `<company>:journal_detail:body:<journal>`). It is
  readable only with the `view-pay-cost` grant, and every read is logged.
  The company has one data key (`keyring.ts`), so the grant is an
  application rule, not cryptographic separation; the spec does not say
  more. A DB check forbids `employee_id` on lines of class
  `pay-confidential`, and the rule dry-run refuses any rule that sends a
  pay-source event to an account that is not `pay-confidential`.
  Loans (1110), fines (1130) and one-person journals (settlements) post to
  control accounts: the employee appears only in the sealed detail, never
  as a line dimension. A group (branch, cost centre) smaller than
  `rollUpGroupSize` (3, a product convention) cannot post on its own: the
  posting rolls it up to the next level by default, and the threshold
  applies per account group so 5010 against 5020 cannot split one package.
  Differencing of month totals in a larger group (a joiner or leaver) is
  an accepted residual risk, stated in the privacy note (3.15).

### 3.4 Subledgers

- Payables: supplier master, bills, bill lines, credit notes, payments
  as file batches only (Plan 16 F4 `BankFileExporter` port; no money
  moves, no bank format is sourced). Ageing by due date. Tables are
  Plan 16's (Appendix D2).
- Receivables: books mode only for fee-bearing invoices (later). In both
  modes: staff loans and advances (1110) and fines to recover (1130), as
  control accounts with the per-employee balance in the sealed detail and
  instalments from payroll.
- Fixed assets: IT equipment and vehicles. Register (asset id, class,
  cost, VAT cost basis, in-service date, life, method straight line,
  holder, location, disposal). Capitalisation threshold and lives are
  company policy, set by the client's finance head, no default. IT cost
  class A/B/C (limits in `wpg-it.ts`) is an approval class, not an
  accounting class; a proposed mapping (A expensed, B and C capitalised)
  needs the client's policy. Monthly depreciation journal per entity.
  Disposal posts proceeds, gain or loss (Appendix B). VAT on a vehicle
  available for personal use is irrecoverable and joins cost (ER 53(1)(b),
  books mode computes it; sub-ledger mode records it). Capital asset
  scheme register (AED 5m, R21) later.
- Prepayments: annual insurance, licences, software, PRO advances; start
  and end dates, monthly release journal.
- Accruals: received-not-invoiced, gratuity, leave, air tickets (3.6 and
  slice E). Gratuity and leave accruals use the engine, with two figures
  kept apart: the computed entitlement at the date
  (`calculateGratuity` with last working day = month end) and the
  accounting provision. The accrual method is a required tenant setting
  (`accrualMethod`, Appendix F) with no silent default: `statutory-
  entitlement`, `accrue-from-joining` (a straight-line charge from the
  joining date, because the entitlement is zero until `minServiceYears`
  (1, official) and then jumps, which would load one month with a year's
  charge) or `actuarial-supplied` (the auditor supplies a figure and the
  difference posts as its own journal). Until a method is set the accrual
  run is blocked with the reason. IAS 19 remeasurements go to other
  comprehensive income, which this chart has no account for: the client
  maps them in its own GL. The report shows the pack's source status for
  each parameter used: `dailyWageDivisor` and `partYearProRata` are
  `secondary`, `leavePayDivisor` and the day-count settings are
  `convention`, so the figure is called "computed entitlement", never "the
  legal liability". UAE nationals have no Labour Law gratuity (employer
  pension contributions are already in payroll, 5110). `calculateGratuity`
  throws for `gcc-national`; the accrual loop catches that per employee and
  flags the employee with the reason, and never aborts the month. The leave
  provision uses the balance after taken, carried and expired halves
  (`balanceHalves`, `time/leave-accrual.ts`), not the credit of one year
  (`accruedHalves`). Roll-forward report: opening, charge, paid
  (settlements), adjustment, closing, by month, tied to the 2210 balance.

### 3.5 Entities, dimensions, currency

- Entities: legal entity with TRN, tax group id (representative member),
  emirate of each fixed establishment (ER 72(2)), mode, fiscal year start.
  Sector profile is read from tenant configuration. There is no region
  column (3.9).
- Dimensions on lines: entity (from journal), branch, department, cost
  centre, project, employee (never on pay-confidential lines),
  `business_line` (insurer). Branch and cost centre come from the
  tenant-configuration org structure, not from a finance column: the
  tenant-configuration spec (2001 to 2012, `2026-11-29-tenant-
  configuration.md`) creates no such table today, so it is a prerequisite
  owned by that spec with no migration number yet (Appendix D2). Until it
  exists, payroll posts by department, which exists
  (`employees.department_id`, migration 005). Project follows Plan 16 1605
  (deferred) and is a nullable key without a foreign key until then.
  Split allocation: `cost_allocations` (1806, slice A1b) holds basis-point
  shares per employee and period (for example 6000/4000), applied by rule
  in the pure core.
- Intercompany: a recharge posts a pair of journals, one per entity,
  linked by `ic_pair_id`, through 1150 (receivable) and 2410 (payable) per
  counterpart. Both entity head locks are taken in a fixed order (entity
  id) so two recharges cannot deadlock; the pair is atomic; a closed period
  on either side holds the pair (3.3). Consolidated reports eliminate
  them. Same-tax-group supplies are disregarded for VAT (ER 12(1)). For
  entities not in a tax group the recharge is a taxable supply: output VAT
  is held in the charging entity's core (S) and input VAT is recorded by
  the receiver. The e-invoicing carve-out for tax groups is 24 months from
  1 Jan 2027 (MD 197); the date is flag only, not computed here (3.16).
- Currency: AED is the base. A foreign currency exists only when a UAE
  supplier invoices in it. Each foreign line stores the amount in minor
  units of its currency (the exponent comes from a data table: AED, USD
  two places; KWD and BHD three), the CBUAE rate as a decimal string with
  at most six places held as a scaled integer, its date and its evidence.
  The AED amount is rate times amount, rounded once to the fils, HALF_UP
  (as `vat-pack`, ER 61 "nearest fils"). A property test shows that the
  rounding of a split never differs from the document total by a fil.
  Rates are entered with evidence (`fx_rates`, 1813); an official feed was
  not researched (open). Settlement differences post to 6990. DL 69 sets
  the rate date: the date of supply.

### 3.6 Posting rules engine

- A rule is data: `{id, version, event, conditions, lines[], effective_from,
  status}`. Conditions and amount terms come from a closed, typed
  vocabulary (`earnings[kind]`, `net.file`, `employer.social`,
  `vat.pending`, `claim.item.net`, `asset.cost`...). No free code. A rule
  must dry-run on a sample event and balance before it can be approved;
  the dry-run also refuses a rule that sends a pay-source event to a
  non-pay-confidential account (3.3).
- Rule changes are maker-checker with two people, versioned, effective
  dated; a changed rule never rewrites old journals (they keep the
  version that made them). A rule edit raises a review task (R40).
- Posting is idempotent. The modules that approve an event write a
  `posting_events` outbox row in their own approving transaction, unique on
  `(source_type, source_id, revision)`. That puts shared files in play:
  `payroll/pay-runs.ts` (`approvePayRun`) and `expenses/reimburse.ts`
  (3.17). A pay-run correction (Plan 11, `pay_runs.kind = 'correction'`)
  is its own source type with its own revision. The pay-run state "posted"
  and "released" is never added to `pay_runs` (trigger `pay_runs_draft_only`
  forbids it); it lives in `payroll_postings` and `payroll_releases`,
  which reference `pay_runs.id`.
- There is no finance scheduler. Posting and the month-end run are
  idempotent commands (`POST /v1/ledger/posting/run`, `POST
  /v1/ledger/month-end/run`): safe to repeat, callable by a person, a test
  or any scheduler, each producing a journal or an exception (no rule
  matched, closed period, unmapped account, unverified supplier). Until a
  command has run, the source item shows "posting delayed" with its age.
  Exceptions go to the finance officer's queue with the fix in place (item
  page). One job runner for every module (today `jobs/jobs.ts` runs once
  per `main.ts jobs` call and no scheduler is set up, Ruling 3) is kernel
  slice K1, owned by the coordinator, not built here and not a blocker.
- A posting worker identity is a service user (`users.kind = 'service'`,
  migration 1309), never an approver, so `created_by` on system postings is
  defined (3.11).
- Events from modules (assumed interface for PRO and fleet; both unmerged):

The posting tables (payroll, expenses, PRO, IT, fleet, recon) are in
Appendix B; every one is a rule record, with the sector additions in 3.18.

Control. In books mode the 1090 balance at a month end must equal the list
of released items not yet matched on the reconciliation screen. In
sub-ledger mode there is no 1010 and the match posts to 1095, so the control
is: the 1090 balance equals the unmatched list, and the 1095 balance equals
the total the client's GL has acknowledged for the batches released (3.14).
A difference blocks the period close checklist in both modes.

Month end: gratuity, leave and air-ticket accruals (slice E); depreciation;
prepayment release; in books mode only, input VAT settlement and the
provisional apportionment (3.7).

### 3.7 VAT and tax records

Reuse, do not re-specify, what exists: `vatOnNet`, `checkDocumentVat`,
`computeVat201`, `Vat201Doc`, `Vat201Problem`, Decision 17 conditions and
the rule packs (Plan 12, adopted as built on `api-plan-12`).

#### Sub-ledger mode (bank, insurer): the tax analysis

The ledger holds only the purchases our modules originate, a partial
population of the client's purchases. The residual ratio (ER 55(7)) and the
AED 250,000 actual-use test (ER 55(11)) are entity-wide, so a recovery
figure from this population would be wrong in kind, not only incomplete.
So in this mode the product:

- records, per line, the net, the VAT amount as shown on the document and
  the tax code (`tax_codes`, A0: code, direction, treatment (standard, zero,
  exempt, out-of-scope, reverse-charge, import, `undetermined`), VAT 201 box
  keys for reference). The rate is read from the pack; none is stored in
  the API;
- holds input VAT in 1415 "Input VAT, held pending" and never moves it;
- records the documentary facts per bill (valid tax invoice held, payment
  method, e-invoice kept, supplier verified) as flags, not as a decision;
- computes no recovery amount, no attribution, ratio or settlement, no
  VAT 201 box 9 or 10, no `tax_decision` and no `claimedVat`; it does not
  call `computeVat201`; the Plan 12 VAT return module is hidden by
  configuration for these profiles;
- exports the analysis (CSV, Excel, signed JSON) by period, entity, tax code
  and supplier, with every line linked to its journal, bill and file, and
  tied to the `gl_batch` that carried the same lines (3.14). The client's
  tax team decides recovery in its own systems.

Reverse charge in this mode is recorded as a line with tax code RC, the net
and the VAT amount, in the analysis; no box is computed and no 1420 or 2320
entry is made. The advisor's ruling covers boxes 9 and 10 and the claimed
figure only; box 3 and the reverse-charge treatment here are a proposal to
confirm (Appendix B2 follows it). Government and PRO fees carry the tax
code `undetermined` until a person picks a treatment (Q7 is open; the
rulebook says never infer it).

Supplier verification, FTA Decision 13 of 2026 (R18, from 1 Oct 2026), as
the rulebook summarises it: per supplier, identity (legal name, TRN,
licence number and authority), address, risk indicators, and a bank letter
once the 12-month total passes AED 375,000; payment by electronic means,
cash only with a documented reason within the thresholds; a documented
policy with retained evidence; an exception below AED 10,000 unless the
supplier total passes AED 100,000. The numbers the rulebook gives are
three: 375,000, 100,000 and 10,000. The cash limit and the 12-month window
are not given as numbers: they stay `null` parameters. All five are
parameters in a rule pack. The rolling 12-month supplier total is computed
from the ledger. Rulebook R18 says "payable blocked"; this spec blocks the
narrower thing the text supports, the input-tax approval, and only in books
mode. In sub-ledger mode an unverified supplier is flagged in the analysis
and nothing is blocked. A machine check of a TRN against the FTA is not
found; the record holds a screenshot or printout as evidence and who
checked it. Slice C copies the article-level field list from the Decision
text before building the form (the rulebook gives only the summary).

#### Books mode (SME, later): the VAT engine

Everything below is computed only here, where the ledger holds the whole
population of the entity's documents.

- Tax code gains a recovery class. Attribution tag on every purchase line
  (R14): `taxable`, `exempt`, `mixed`, `blocked-entertainment` (ER 53(1)(a)),
  `blocked-vehicle` (53(1)(b)), `blocked-staff` (53(1)(c), with the
  Decision 17 case and the cash-alternative flag), `out-of-scope`,
  `outside-state-equivalent` (ER 52 and DL 54(1)(c)). Default is
  `undecided`; undecided VAT sits in 1415 and blocks the period close until
  decided or carried on purpose (books mode only).
- Recoverability is proposed, never silent. The product proposes
  (attribution, ratio, documentary conditions), a named finance person
  signs one `tax_decision` per period, and Plan 12's `claimedVat` is that
  signed figure; the allocation of the signed figure to documents is
  pro rata to each document's proposed amount, largest remainder, and is
  stored. Plan 12's rule "the product decides no input tax" therefore holds.
- Documentary conditions per bill (R16): valid tax invoice held (ER 59
  particulars, section 3.15), payment status and the six-month rule (ER
  54(2): unpaid six months after the agreed date reverses recovery),
  e-invoice kept where required (DL 55(1)(c)), supplier verified (R18),
  and payment method (R17). A failed condition leaves VAT in cost (books
  mode; in sub-ledger mode the flag is exported, nothing is decided).
- Apportionment (R14, R15): residual input tax uses a ratio that is
  imported per tax period with its evidence file and sign-off: numerator
  and denominator entered from the client's core, the engine rounds to a
  whole percent per ER 55(7)(c). Method label: `ER55-value-of-supplies`
  (the researcher's reading of the Arabic in-force text, not confirmed by
  counsel), `special-approved` (needs stored FTA approval),
  `fixed-prior-year`. The conflict between the Arabic text and the 2019
  guide (Q4) is shown beside the ratio until counsel closes it. The tax
  year follows the VAT return periods, not the fiscal year (ER 55(1) to
  55(5)): the entity carries a `vatTaxYearEnd`, and the annual true-up
  journal in the first period of the next tax year and the AED 250,000
  actual-use test (ER 55(11), a pack parameter) use it.
- Settlement journal (period end): moves 1415 to 1410 for the decided
  share, and the rest to the original expense accounts and cost centres,
  so cost follows VAT (CT Art 33(7)). Per line the ledger keeps net,
  recovered VAT and irrecoverable VAT (the three-way split).
- Rounding: `vatOnNet` rounds one amount, so it is called once per
  document and the VAT is allocated to lines by largest remainder, never
  per line (R06). `checkDocumentVat` accepts the pack's tolerance
  (`vatMismatchToleranceFils`, 1 fil by convention), not "to the fils".
  `Vat201Doc` has one treatment per document and `direction` is `sale` or
  `purchase`: mixed documents (standard plus zero lines) go through a
  line-level adapter that splits them into documents before
  `computeVat201`. The standard rate is `secondary` in the pack (a guide
  example); the rulebook has since read the decree-law and the regulation,
  and the rate is re-sourced before the working is shown.
- Reverse charge (R10): supplier without UAE VAT, place of supply in the
  State: Dr expense (AED), Dr 1420, Cr 2320, Cr 2010. The 1420 amount goes
  through the same attribution, so Box 10 can be partial (FTA guide 4.1.7).
- VAT 201 working (R22), per tax period and entity, boxes as in the 2021
  guide (layout flagged possibly outdated, Q9). Box 9 is the recoverable
  VAT column of the guide, so irrecoverable VAT is excluded (R19).

| Box | Source in this module |
| --- | --- |
| 1 standard supplies, by emirate | books mode |
| 2, 6, 7 | entered from EmaraTax, never computed |
| 3 reverse-charge supplies received | tax code RC, net and VAT |
| 4 zero-rated; 5 exempt | books mode |
| 8 totals | computed |
| 9 standard-rated expenses | signed purchase decisions, net and VAT |
| 10 reverse-charge input | 1420 after attribution |
| 11 totals; 12, 13, 14 | computed |
| 15 refund requested | flag set by the finance person |
| Adjustment columns | signed adjustments with a reason |

  Every figure drills to the bill line and its file. Nil return, due
  date (28th day, weekend roll) and tax-year end are calendar items. The
  working is "prepared from your records, to be entered by a person";
  direct filing is not built (N2 #10: behind Zoho until counsel confirms a
  route). Errors up to AED 10,000 may be fixed in the current return;
  above needs a voluntary disclosure (flag only). Penalty tables are
  configuration read from a cited instrument; none is shown until Cabinet
  Decision 129 of 2025 is read (Q13).
- Bills with credit notes: a supplier credit note reduces input tax in the
  period it is received (DL 63); the link to the original is required.
- Bad debt relief (DL 64, recipient side) is the same six-month check.
- Tax group (R23): group TRN on the working; members keep own TIN.
- Acceptance includes the case where the entity's other purchases change
  the ratio. "Box 3 equals Box 10" holds only for a fully recovered
  reverse-charge bill; the partial-recovery variant is tested too.

### 3.8 Corporate tax records (R32 to R34)

- Each expense account has a CT tag: `deductible`, `non-deductible-fine`
  (Art 33(2)), `entertainment-partial` (Art 32, the percentage is a pack
  value), `donation-review`, `capital` (depreciation instead), `interest`
  (the interest cap, Art 30, flag only, not computed: whether the cap is
  lifted for a bank or an insurer under Art 30(6) is a legal question that
  is not settled here; see 3.18 and register rows to be added),
  `related-party-review`.
- A year-end schedule lists add-backs by tag. In both modes it works on
  the net amounts and says that VAT held pending is excluded from cost;
  only in books mode does it carry the three-way VAT split so irrecoverable
  VAT follows the cost's tag. It feeds Plan 12's corporate tax worksheet as
  accounting figures; it is not a return.
- Related-party flag on counterparties, method and support file, listing
  on demand (R33, later). Return due 9 months after year end (calendar).

### 3.9 Records, retention, access (R28, R29, R35, R39)

- Duty split. The record-keeper's duties (Commercial Transactions Law,
  CT Art 56, Decision 4/2026: daily journal, no erasure, books retention,
  whole scans) stay with the client in sub-ledger mode, whose core is the
  book of record. This module is designed to the same standard so it can
  be tested, but it takes on the duty only in books mode. R28 to R31 are
  marked accordingly (Appendix C).
- Sub-ledger mode: no retention classes, legal holds or purge, and no
  regulator or external-auditor login. Journals are append-only, so
  nothing is deleted; how long the client keeps our exports is the
  client's instruction. The module exports an outsourcing register entry
  that states it is a sub-ledger and names what it holds: data classes,
  declared region, sub-processors, exit and destruction steps,
  breach-notice route (bank rule Arts 3, 5, 9).
- Books mode (later): retention class per document and journal. Minimum
  7 years from the end of the tax period (CT Art 56, the longest general
  rule read); capital-asset records 10 (DL 60(2)); real-property records
  15 (ER 71(2)). The Tax Procedures extensions (+4 in a dispute or audit,
  +1 after a voluntary disclosure, +2 for an undecided refund, TP ER Art 3)
  extend the 5-year base of that rule, not the 7-year default:
  `retain_until` is the later of the 7-year default and the 5-year base
  plus the extension (a reading to confirm). Deletion is blocked before
  `retain_until`; a purge needs two people, a definer function and an
  owner ruling, because `payroll_app` has no DELETE grant on `files` and
  `delete-grants.test.ts` pins the exact DELETE list (the three WFH
  tables). Erasure of a person's sealed detail under the PDPL, against
  retention, is books mode and needs per-subject keys or a tombstone (the
  company has one data key today); the digest in the hash keeps the chain
  valid. Open for the owner and counsel (section 9).
- Regulator access: in books mode, an external auditor or regulator
  principal (a principal type, an invite path, MFA, an expiry and a log of
  what they read) covers system access on request (Decision 4/2026 Art 2).
  Keys on request (Art 3(3)(a)) is a manual escrow procedure in the
  client's runbook, not a button. In sub-ledger mode the auditor pack is an
  export.
- Hosting region: not built. Region is a deployment property (where the
  service and its database run), and nothing in this module enforces it. An
  earlier draft of this spec (a region flag, "replicate outside UAE:
  blocked") is withdrawn because a database flag cannot block hosting and
  `render.yaml`, `render.live.yaml` and `deploy/` set no region. The
  hosting decision is an owner item (section 8). The outsourcing register
  entry states the region as declared by the operator and says it is not
  enforced here. A bank deployment keeps data in the UAE because of CBUAE
  Outsourcing Regulation Arts 6.1 and 6.3; an insurer's rule is not read
  (3.18). The tax texts read do not require in-State storage (original MD
  243 Art 11 did; MD 197 dropped it). Companies Law Art 26(2) "at its
  headquarters" is open (Q20).
- Third-party storage is allowed with the person kept responsible
  (Decision 4 Art 4).
- Arabic: names, labels and exports carry Arabic; the FTA may require a
  translation certified under the translation law (TP ER Art 5), so a
  document has a "certified translation" slot. We do not certify.
- Masking: IBAN and pay-confidential accounts by role (R39), also inside
  PDFs and exports. Defined: a finance officer without `view-pay-cost` sees
  one "staff cost" row per entity in the trial balance, general ledger and
  packs, so the P&L is usable; the pay-confidential accounts (the list in
  Appendix A) and the sealed detail need the grant.

### 3.10 Bank reconciliation link

The existing module stays the matching surface. It gains one output: each
matched or resolved line emits a posting event (Appendix B, all nine
resolution kinds in `recon-match.ts`). Statement import and matching stay as
they are; an unmatched line never posts by itself. Resolutions need the same
two roles as today (HR prepares, GM signs) and the signed period seals the
1090 tie-out. Bank charges with VAT need the bank's tax invoice attached,
else the VAT is held in 1415 and flagged `no-tax-invoice` (in books mode the
settlement leaves it in cost). In sub-ledger mode a match posts to 1095, not
to a bank account (3.6).

### 3.11 Approvals and segregation of duties

- The approval spine is generalised in slice A0, migration 1800. Today it
  takes one subject: `601_approvals.sql` checks `subject_type IN
  ('expense-claim')` on `approval_chains` and `approval_requests`
  (lines 8, 21), `claimant_employee_id` is NOT NULL (line 28),
  `contract/src/approvals.ts` has `SubjectType = z.enum(["expense-claim"])`,
  and `SubjectFacts` requires a claimant and a `Fils` total. Plan 11 (built
  on `api-plan-11`, 1104) already widens the CHECKs to add
  `pay-run-correction` and drops NOT NULL on the claimant. A0 subsumes it:
  - Subject types become a registry. Each module registers
    `{type, handler, chainMode, needsClaimant, mfaToDecide, chainLocked}`
    (the last two are Plan 11's handler extras, kept). The contract
    `SubjectType` is a string with a shape check, built from per-module
    lists so the OpenAPI enum stays finite; the DB CHECK is replaced by the
    same shape check. Adding a type adds no migration.
  - Claimant optional: `SubjectFacts.claimantEmployeeId` is `string | null`;
    the column is nullable; a CHECK keeps it required for `expense-claim`.
  - Amount optional: a chain has a `mode`, `amount` (default; tiers on
    total, as today) or `no-amount` (one step list, no tiers). A lock, a
    rule change and a close have no amount. `SubjectFacts.total` is
    `Fils | null`.
  - A new `ApproverSpec` kind, `grant`, lets a step name a finance grant.
  - Acceptance: every existing expense-claim test passes unchanged; every
    registered subject has a handler, a chain mode and a who-signs row (a
    test); 1800 drops the two CHECKs by name with `IF EXISTS`, so it is
    correct whether or not 1104 has run.
  - Merge order: 1104 must be merged before 1800 is applied on any deployed
    database; numbers run in order and an applied file is skipped, so a
    later-arriving 1104 would otherwise re-narrow the CHECK.
  Files in play (coordinator list, 6): `contract/src/approvals.ts`,
  `api/src/approvals/*`, `601`/`1104`/`1800`.
- New subject types: `journal`, `bill`, `payment-batch`, `period-close`,
  `rule-change`, `gl-release`, `supplier-change`; in books mode also
  `tax-decision`. Thresholds are the chain's amount tiers where the mode is
  `amount`.
- How the browser who-signs table maps to it. `WHO_SIGNS`
  (`packages/demo-data/src/wpf-signing.ts`) has rows `{type, steps[{role,
  turnaroundDays, onlyAbove}], owner, informed, slaDays}`. Mapping:
  - a row's `type` is the subject type (`expense` maps to `expense-claim`;
    the letter, access, leave and hiring rows have no API subject yet and
    stay browser-only until their modules are backed);
  - a step's `role` maps to an `ApproverSpec` (`line-manager` to
    `line-manager`; `hr` to `{role: hr}`; `gm` to `{role: owner}` until
    tenant configuration replaces the four-role CHECK, migration 2007;
    `hr-officer`, `deputy`, `it`, `it-officer` and the `DELEGATE_OF` stand-ins
    have no API equivalent and stay in the browser);
  - `onlyAbove` maps to a tier `minTotal`; `turnaroundDays` and `slaDays`
    are display only;
  - finance rows are new: A0 adds a `finance` group and one row per finance
    subject type to `WHO_SIGNS` and `RequestGroup`, with `grant` steps.
- Finance permissions are grants, not new roles (the `memberships.role`
  check is owner, hr, manager, employee and widening it touches every
  module): `prepare`, `approve`, `post` (manual journals only; system
  postings are automatic), `release`, `close-period`, `manage-coa`,
  `manage-rules`, `view-pay-cost`, `audit-read`. Names are registered
  through tenant configuration's grant registry (`tenant_role_grants`, 2007).
  The assignment is `finance_grants(company, user, entity, grant,
  expires_at, granted_by)`: scoped to an entity, expiring, and granted by
  maker-checker (the granter is not the grantee and a second person
  approves); every grant and revoke writes an audit event. Demo roles map:
  finance officer, accountant, auditor.
- The control claimed (principle 2): on one subject a user may not both
  prepare and approve (the maker is not the checker), the person who
  requested or claimed never approves, a supplier's bank-detail change is
  made by one and approved by another with callback evidence, and period
  close and GL batch release each need their own grant. The pay-run
  approval stays as Plan 3 built it (`approvePayRun`: owner role, MFA, not
  the creator; it does not use the spine); only its outbox write is added.
  The claim of "four different people" (preparer, approver, poster,
  releaser) is dropped: with automatic posting there is no human poster.
  Enforced by a service check and a DB trigger on a `finance_actions` log
  (so a bypass shows).
- Step-up (MFA) is required to decide `period-close`, a lock exception,
  `gl-release`, a rule change and a supplier bank change (and in books mode
  a `tax-decision`), as the pay run already requires for approval.
- Small tenants: the chain length is tenant configuration with a floor of
  two people and a recorded compensating control; the spine already blocks a
  one-person approval.
- A refused attempt writes an audit event naming the rule (shown on
  screen: "you prepared this, so you cannot approve it").
- Principals: the posting worker is a service user (`users.kind =
  'service'`), never an approver. The internal auditor is a member with the
  `audit-read` grant. An external auditor or regulator principal is books
  mode, later (3.9).
- Budget check at approval (N1 #12): remaining budget by cost centre
  shows to the approver; warn or block by policy; override is audited.
  Budgets are Plan 16 F6, 1606 (later). Removes: Before 6 steps (find the
  sheet, check the line, email the owner, wait, note it, approve), After 1
  (see it and approve). Counted by walking the job; recount when built.

### 3.12 Audit trail and auditor pack

- Every post, reversal, rule change, lock, exception, decision and export
  writes an `audit_events` row (own allowlist: ids, enums, counts, never
  amounts or names). The ledger chain and the audit chain anchor each
  other daily. Bulk matches write one audit event per batch, not per line.
- Auditor pack (one click, per entity and period): integrity report; TB
  and GL; journals with before and after for reversals; source-document
  index with hashes; rule versions in force; SoD log; exceptions; the
  payroll register to ledger tie-out (gross, deductions, net, employer
  cost against 5010 to 5110 and 2110 to 2150); the tax analysis (S) or VAT
  working (B); accrual roll-forwards; lock log. Delivered as PDF with
  letterhead, CSV and Excel, tied to the chain head. Runs are `pack_runs`
  (1814).

### 3.13 Reports

Trial balance; general ledger (drill to journal, source, file); P&L by
entity, branch, department, cost centre, project; balance sheet and cash
flow (books mode); payables ageing; receivables ageing (books mode); tax
analysis (S), VAT summary and VAT 201 working (B); accrual and provision
schedules; asset register and depreciation; cost by branch and department;
posting exceptions; lock and SoD logs. Rules: every number clicks through
to its entries; as-of and chain head in the footer; Arabic labels; PDF, CSV
and Excel (the existing own writer); masking by role (3.9). Competitor
research could not confirm any vendor's report definitions (unverified):
reports are parity until compared live.

### 3.14 Exports and imports

- To the client's GL: a `gl_batch` is an immutable, balanced set of lines
  (ext_code, dimension codes, debit, credit, narrative, source ref, hash)
  for one period and entity, tied to the journals it carries (each batch
  stores the journal ids and line counts it exports). Export scope per
  profile: in sub-ledger mode the accrual-side lines export; cash-side
  lines (1090 matches) post against the control account 1095, which the
  client's GL clears, and are never exported as a bank posting the client's
  core also makes, so the bank's GL does not receive a payment twice. Adapters:
  generic CSV (the demo's `postingCsv`
  is the seed), signed JSON over an API or webhook, and a client-specific
  file once the client supplies its spec (not researched). Release needs the
  `release` grant, MFA and a second approver (spine subject `gl-release`).
  Re-export is idempotent by batch id; the client's acknowledgement (their
  journal ref) is stored in `gl_acks`; a standing report compares our
  posted total with the acknowledged total by account class, not only in
  total. A `gl_batches` slice exists at A1b: a first client has an export
  with the first posting stream.
  Removes: Before 8 steps (build the file in a sheet, check it, send it,
  key it in the core, chase the reference, note it, tie it out, file it),
  After 3 (release with a second person, acknowledgement matched, tie-out
  read). Recount when built.
- From the SME's accounting system: chart of accounts and opening
  balances by CSV; connectors through the Plan 16 `AccountingAdapter`
  port (Zoho Books, QuickBooks, Xero, Wafeq) as null and fake only, until
  an owner decision (section 9). No two-way sync is promised.
- API and webhooks (signed) on every plan: journal posted, batch released,
  approval decided (N2 #8; the packaging call is the owner's).

### 3.15 Document intelligence (supplier invoice to draft bill)

Each step is visible and none posts by itself.

1. Intake: upload to the existing `files` store (PDF, PNG, JPEG; XML for
   e-invoices needs a mime addition, migration 1809, which lists the union
   of 070, Plan 11 1105 and XML; a test pins the list, and 1105 must be
   merged before 1809 is applied on any deployed database, the same rule
   as 1104 against 1800). SHA-256 and page count are stored
   (`files.page_count`, 1809); a partial scan is refused (Decision 4/2026
   Art 3).
2. Read: port `DocumentReader`, extending the `ReceiptReader` seam. Output
   is untrusted and schema-checked like `ReceiptSuggestion`. Each field
   has `value`, `confidence` (0 to 1), `source` (`xml`, `text-layer`,
   `ocr`, `manual`), page and box.
3. Fields: supplier, TRN, address, document type, number, issue, supply and
   due dates, currency, lines, totals, IBAN or foreign bank detail, terms,
   PO reference. The contract `Iban` is `^AE\d{21}$`, so overseas suppliers
   and brokers need a foreign bank detail type (BIC, account number, bank
   country) beside it; the AE IBAN stays the payroll type.
4. Checks that never use the reader: lines add to totals; VAT agrees with
   `vatOnNet` within the pack tolerance, computed once per document;
   TRN has 15 digits and its TIN matches (`tinFromTrn`); ER 59(1)
   particulars present (R01); supplier found by TRN; an IBAN differing from
   the master raises a change request, never a silent update; supplier
   verification state shown.
5. Duplicates: supplier + number + total, file SHA-256, and near match
   (same supplier and total in a date window). A duplicate blocks submit
   until a person overrides with a reason.
6. Coding suggestion by history, not a model: the account, cost centre and
   tax code last used for that supplier, with the basis shown.
7. Review screen: page image beside the fields, a confidence mark per
   field, doubtful fields first, one tap to correct. Inferred facts are
   marked as inferred and from what (24b rule 7).
8. Submit is the maker step; the spine approves; posting is a normal
   event. A bill never auto-approves or auto-posts.
9. ASP XML beats reading: every field confidence 1, `source: xml`, the XML
   stored immutable. Audit entries carry the file hash, never text.

Honest limits. The browser demo reader parses real text from the bundled
samples and from any PDF with a text layer; images and scans answer
"cannot read, enter by hand", and the screen never presents this as
general reading. The demo reader never receives a client's real documents.
The live product needs an OCR or document-AI service, chosen with a
data-protection check because documents leave the client's systems: a DPA
and a transfer check before any real document is uploaded; UAE-region
processing; for a bank no transfer abroad without CBUAE approval and
customer consent (Outsourcing Regulation Arts 6.1, 6.3); the insurer's
equivalent is not read (3.18); PDPL Arts 22 and 23 otherwise. No vendor is
chosen or named. A model-based reader gets no tools and its output is data,
never instructions. An accuracy figure is shown only if measured on a
sample.

Privacy. The ledger carries names, bank details and amounts of agents,
brokers, sole-trader suppliers and employees. A data-protection impact note
(LEDGER 24c) is written before slice A1b and before slice B merge; it
covers the roll-up rule, the residual differencing risk, masking, the
sealed detail and the reader.

Manual steps per supplier bill: before 14 (form, supplier, TRN, number,
two dates, three lines, VAT, total, IBAN, attach, duplicate look,
verification look, coding, route); after 4 (upload, check marked fields,
confirm coding, submit). Counted by walking the job; recount when built.

### 3.16 E-invoicing readiness (slices B2 and F)

- Integrate with an ASP, never become one (MD 168/2026: Peppol
  certification, ISO 27001 and 22301, insurance, two years' operation).
  No ASP is chosen; the accredited list is not found.
- Scope per entity (R26, R27): revenue band, ASP appointment date and
  go-live come from `einvoicingDeadlines`. This module shows a scope flag
  and the dates the rule pack returns, labelled "flag only, not computed
  here": whether a date has passed, is due or is overdue for a given entity
  is not settled in this spec (register row to be added, 3.18). No slice
  order, no acceptance test and no risk line depends on a date. Fee-bearing
  standard-rated B2B supplies and every purchase invoice received are in
  scope; exempt financial services are out (MoF Guidelines 7.3). In
  sub-ledger mode the client's own outgoing invoices sit in its core; this
  module handles inbound.
- Tables are Plan 12's (`einvoices`, `einvoice_sends`, `einvoice_cursor`,
  `einvoicing_readiness`, built on `api-plan-12`); finance adds none.
- Canonical `EInvoiceDocument` with a `dictionaryVersion`, shaped like the
  fields the guidelines name. The field list is a data file per
  dictionary version, not a zod model in code and not hard-coded (a scan
  test): category (tax invoice, tax credit note, commercial invoice, credit
  note, self-billed variants); issuer and buyer TRN and TIN, participant id
  (`0235` + 10-digit TIN), tax-group TRN; number; issue date; VAT point date;
  payment due date; document currency, Tax Accounting Currency and CBUAE
  rate; lines (item type G, S or B, quantity, unit price, net, category,
  rate, VAT line amount, amount payable in AED); document-level charges;
  Paid Amount and preceding invoice reference; authority name and branch
  licence number; the scenario flags; invoice-level rounding to two decimals
  only; predefined buyer endpoint 9900000098.
- NOT FOUND: the UAE Data Dictionary, the mandatory-field list (the "51
  elements" claim stays unverified), the PINT-AE download, the reporting
  timeline in MD 243 Art 6(6), the ASP list, the rule for endpoint
  9900000099 (Q11, Q12). Isolation: (a) an `EInvoiceMapper` port maps our
  model to and from XML and carries the dictionary version; the default
  refuses to emit XML and marks documents `unvalidated`; (b) an
  `AspConnector` port with null and fake implementations (Plan 12); (c)
  validation rules are a data file per dictionary version, empty until
  obtained; (d) no rate in code and no field list in code (scan test); (e)
  an issued document is never edited, a credit note corrects it.
- Inbound (R25), slice B2, moved ahead of F because bill intake needs it
  and it has no legal dependency: ASP XML is the immutable source, parsed
  into a draft bill by the 3.15 pipeline and matched to PO and receipt. A
  PDF-only invoice from a supplier not yet on the network stays a valid VAT
  document (guidelines 10.2.2). Legal status stays flag only.
- Issue timing: 14 days (DL 67, ER 59(13)) against 14 business days (MD
  243 as amended): default to the stricter; Q2. Imports are outside
  e-invoicing (10.5.1) but reverse charge still needs the supplier invoice
  (ER 48(5)).

### 3.17 Real-backend plan

Pattern as Plan 3 and Plan 6: `packages/contract` (zod, `Money`,
`LedgerMoney`), `packages/api` (Hono, `withTenant`, RLS forced on every
tenant table, `appendAudit`, `/v1`), `packages/engine` (pure). Migration
range 1800 to 1814 (Plan 12 holds 1201 to 1208, Plan 11 1101 to 1108, Plan
16 1601 to 1610, tenant configuration 2001 to 2012; the coordinator checks
for collisions at each merge with `ls packages/api/migrations | sed
's/_.*//' | sort | uniq -d`). The migration list with owners is Appendix
D1; table ownership across plans is Appendix D2.

Each table: `company_id`, RLS forced, an `app_company_id()` tenant policy
(so it passes `rls-catalog.test.ts`), `GRANT SELECT, INSERT` only on
append-only tables, triggers for immutability, closed status sets by CHECK.
Routes: a `LEDGER_ROUTES` group added to `ROUTE_GROUPS` in
`packages/contract/src/routes.ts` (line 29; today `CORE_ROUTES`,
`HR_ROUTES`, `DOCUMENT_ROUTES`, `TIME_ROUTES`, `CHANNEL_ROUTES`; Plan 12
adds `VAT_ROUTES` on its branch): accounts, rules, journals (post,
reverse), periods, payables, tax, accruals, batches, integrity, reports,
packs. Route ids begin `ledger`.

Backed checklist (every slice, LEDGER 24c): contract and examples; route
registry, examples and OpenAPI entries (`registry-*.ts`, `examples-*.ts`,
`openapi*.ts`); a conformance row per route (`tests/conformance.test.ts`);
the leak id map and seed rows (`tests/leak.test.ts`,
`tests/helpers/seed-rows-*.ts`); `rls-catalog.test.ts`;
`delete-grants.test.ts` (a decision in A0: finance adds no DELETE grant);
migration, RLS, audit allowlist keys; MFA, step-up and idempotency keys on
every post route; named real-PostgreSQL race files (for example
`pg-concurrency-ledger.ts`); `migrate-upgrade.integration.test.ts` covering
1800 to 1814 on a current database.

Tests: pure (fast-check on balance, allocation, canonical string,
`LedgerMoney`, rounding of splits, gratuity accrual against
`calculateGratuity`); pglite for triggers and RLS; real PostgreSQL for races
(two posts on one head, lock versus post, double reversal, SoD bypass, the
seal trigger, the lock matrix); contract examples. Banned-wording and
figure scan: `engine/tests/no-tax-figures.test.ts` reads only the folders
in `PRODUCT_DIRS` (`api/src/tax`, `api/src/einvoicing`, the contract tax and
e-invoicing folders), not `engine/src` or `src/ledger`. A0 extends it to
`packages/api/src/ledger`, `packages/contract/src/ledger*.ts` and account
names, and states the list. Accounts are named so the scan passes. Tests
run on two seeded profiles (bank and SME; the insurer for its stream) from
tenant packs, so a hard-coded "bank" word fails. Browser walk per feature.

Tenant settings (24m): Appendix F lists every setting this module adds, its
scope, default, who changes it and whether the pack carries it. The module
ships a fragment (`packages/contract/src/modules/finance.ts`) and an
`applySettings` hook per the tenant-configuration spec (3.6); chart,
`ext_map`, rules (id and version), chains and lock policy round-trip through
an exported pack and re-apply, and a sandbox tenant seeds from the same
pack. A0 carries the fragment, not a second pack schema.

### 3.18 Sector profiles: bank, insurer, SME

The second client is a UAE insurance company. The ledger stays a
sub-ledger for both; only the profile data changes. The profile is read
from tenant configuration (`sector-bank`, `sector-insurer`, `sector-sme`).

Insurer VAT, what the rulebook supports. ER 42(2) lists "life insurance
and reinsurance" among financial services; ER 42(3) exempts life
insurance (and fund management), and ER 42(4) taxes any service whose
consideration is an explicit fee or commission. The text read does not
say in terms how general insurance is treated, and the usual reading that
it is standard-rated is NOT confirmed from a text I read. Reinsurance
appears in 42(2) but not in the 42(3) exemption list as read. So the
insurer's inputs are a mixed pool (exempt life, taxable general, residual
overheads). In sub-ledger mode the ledger computes none of this (3.7); the
analysis carries a pool tag for the client's tax team, and the apportionment
below applies in books mode only:

- Attribution gains pools: `direct-life`, `direct-general`, `residual`,
  each tied to a named `pool_id`; direct pools recover per their nature,
  residual uses the ratio. One ratio per tax period by default
  (ER 55(7)); separate ratios per line of business would be a special
  method needing stored FTA approval (ER 55(13) to (18)). The product
  holds the approval file; it does not decide eligibility.
- Dimension `business_line` (life, general by class, reinsurance) is a
  company-defined dimension, on from the insurer profile.
- Open for counsel and the FTA (new): I1 the VAT treatment of general
  insurance premiums, reinsurance, and claim-related supplies; I2 the
  apportionment base for an insurer (the Q4 conflict applies, and the 2019
  Financial Services guide read is a mirror); I3 whether an approved
  special method exists or is advisable; I4 VAT on commissions to agents
  and brokers, and whether self-billing applies (guidelines category
  "self-billed"); I5 VAT on claims paid to third parties and salvage.
  Until answered, those parameters are `null` and the dependent step is
  blocked with the reason shown.

Corporate tax for insurers: the CT articles read in full (3, 18 to 20, 28
to 35, 43, 51, 53 to 56) were read only in part for Art 30(6), so this
spec does not say what Art 30(6) means for an insurer. Open for counsel: I6
deductibility and timing of technical reserves and claims provisions; I7
whether taxable income follows the insurer's IFRS 17 statements (Art 20(1)
says the accounting standards accepted in the State); I8 the interest-
deduction cap: the rulebook reads Art 30(6)(a) as naming a Bank; whether
Art 30(6) also names an Insurance Provider is not settled here. The review
reports that the portal text names one (Art 30(6)(b)), read through a query
tool on one copy of the PDF; a person confirms it on the page. Until then
the interest cap is "flag only, not computed" for the bank and the insurer
alike, and no default is chosen in either direction. A register row is to
be added to `docs/legal/register.md` (suggested id LF01); that file is not
edited here. I9 reinsurance with related parties (Arts 34 to 36, 55); I10
qualifying free-zone status where relevant. The profile flag
`interest_cap_exempt` is unset (no value, not off), with the reason shown,
until the register row is answered.

CBUAE rules for insurers: the rulebook read only the Outsourcing
Regulation for Banks (C 14/2021). An equivalent for insurance companies,
their record-keeping and any Confidential Data localisation rule were NOT
READ and are not guessed. The outsourcing register entry and exit steps
(3.9) are built generically so a bank rule or an insurer rule can be mapped
onto them. Open: I11 the insurer's outsourcing and records instruments,
whether payroll and finance data count, and the non-objection route; Q21,
Q22 and Q25 (is an insurer a "financial institution" for WPS Art 4(10))
widen to insurers.

Commissions to agents and brokers (new posting stream; interface assumed
from the insurer's core, which owns policies and premiums): events are
earned, paid, clawed back and charged back, each with the policy ref and
business line. Postings are in Appendix B2. The five-part test of LEDGER
24l, stated: (1) UAE only; (2) inside the denominator (running the company,
not its line of business: the commission is the insurer's acquisition
cost, which 24l lists as a priority for the insurer); (3) useful to a bank
or insurer; (4) not another party's licensed activity (the module posts
gross events from the insurer's core, no commission calculation and no
DAC); (5) consistent with the privacy decisions (agents and brokers as
individuals fall under the privacy note, 3.15). The stream is gated to the
insurer profile: a bank must never see its accounts, dimension or screens.
Rules of the stream:
- Clawback on cancellation or lapse reverses the earned entry and, where a
  supplier credit note exists, the input VAT (DL 63); if already paid it
  sits in 1140 Commissions to recover until set against a later payment.
- Agents and brokers are suppliers: FTA Decision 13 checks apply when
  they invoice and the broker has a TRN (a broker's 12-month total can pass
  the bank-letter threshold); an overseas broker's invoice is recorded with
  tax code RC (3.7). Agents may be unregistered individuals: no TRN, no
  check; I4 stays open.
- Self-billed commission statements and e-invoice categories: slice F
  models the category; whether the insurer may or must self-bill is I4.

Out of scope, stated so it is not implied: deferred acquisition costs,
IFRS 17 measurement (contractual service margin, contract boundaries,
reserves, risk adjustment) and any actuarial book stay in the insurer's
core. The ledger sends commission events at gross, with source refs, and
makes no IFRS 17 claim anywhere on screen or in a report.

WPS wording: this spec carries only an entity flag (R36) and names no WPS
file in the posting tables. The PRO and reconciliation demos still carry
WPS words (24l "known contradiction"); the profile flag hides them.

What stays the same for an insurer: payroll, claims, PRO, IT and fleet
postings; gratuity and leave accruals (slice E); supplier verification;
e-invoicing scope (inbound purchases in scope; exempt life business out,
premium invoicing for taxable lines sits in the core; MoF Guidelines
7.3 as read); records and the audit pack. What the SME profile changes:
books mode on, receivables, cash flow, VAT computation, invoice issuing
(later).

## 4. Requirements R01 to R40

Phase: now = built in the slices below. now* = the mechanism ships, the
value stays empty until counsel or the FTA answers (the parameter is
`null`). books = books mode only, later. later = after the first release,
named. counsel = built only after the question closes. flag = recorded and
shown, not computed. not built = removed from this scope. Test ideas are
the rulebook's, shortened. Feature codes: LDG ledger, RUL rules, PER lock,
DIM dimensions, APR approvals, AUD audit, PAY payables, DOC reading, VAT tax
records, V201 return, SUP supplier, EIN e-invoice, CTX corporate tax, ACC
accruals, FAS assets, RET retention, RPT reports, EXP export, REC recon,
RV rule versions, FX currency, ISS invoice issuing (books mode).

The full table (R01 to R40, phase, feature, test idea) is Appendix C. In
sub-ledger mode R13 to R17, R19, R20, R22, R23 are books-mode rows (the
analysis records the facts; no recovery is computed), R28 to R31 are the
record-keeper's duties (the client's, in sub-ledger mode), R27 is flag
only and R35 is not built.

## 5. How it beats each competitor

Rule: a lead is claimed only where the research says verified gap, and the
vendor is named. "Likely gap" means absence on the vendor's own pages,
which is weak evidence; those items read "unverified, to be shown, not
claimed". Re-check live before any comparison slide. Numbers are item
numbers in competitor note 2, section 5 ("N2 #n"), and note 1, section 6
("N1 #n").

The item-by-item table (verdict and section for N2 #1 to #20 and N1 #12) is
Appendix E. Summary of verdicts:
- Lead, verified gap, named vendors only: N2 #4 and #13 against Odoo only;
  N2 #8 against Odoo, Wafeq, ZenHR and Keka (Zoho Books has an API).
- Books mode, later: N2 #9 (verified against Odoo).
- Parity: #2, #3, #11 (OCR), #12, #17, #20.
- Unverified, to be shown, not claimed: #1, #5, #6, #7 (later), #11 checks,
  #14, #16, #18, #19 and N1 #12 (later).
- Behind on #10 (direct filing) until counsel; #15 is payroll.

Per competitor (what is true, what we do):

- Bayzat: journals out, AP with initiator and authoriser, cards; no ledger,
  VAT or reconciliation found (absence on its pages, weak evidence). We
  build a ledger and a reconciliation link; VAT records are in 3.7; cards
  are out of scope.
- Keka: JV files out; JV re-export updates earlier entries; API and
  multi-entity are paid add-ons. We reverse by contra entry; API on all.
- Yomly: "GL and JV codes" claim without mechanism or VAT. We record GL codes
  and tax
  codes per line (3.2, 3.7); no comparison is claimed.
- ZenHR: provision journals into Odoo, manual id matching, log kept 6 or
  12 months. We keep our ids and the trail.
- Odoo: strongest chain (hash chain, hard lock, VAT 201 for manual
  submission, no CT defaults, paid OCR, API on Custom only). We match the
  chain and, against Odoo only, show UAE presets (CT tags) and the Art 51
  cap.
- Zoho: gratuity journals, FTA filing, API. Behind on filing. No claim is
  made on source links or segregation of duties against Zoho: no evidence
  was gathered.
- Darwinbox: too thin to rank; N2 #4 answers its pitch.

Parity only (not leads): ledger existence, hash chain, hard lock, accrual
existence, bank rules, OCR, reports. The pitch to a bank rests on what can
be shown working: the payroll-to-GL tie-out, the maker-not-checker control
and the export with its acknowledgement report. None is claimed as a lead
until section 5 allows it.

## 6. Phasing: slices

Method (24f): parallel agents in worktrees, one coordinator merges and
runs the gate (`pnpm check`, then a browser walk of the real job on the
exact commit). Each slice owns new files; shared files are listed for the
coordinator. Size: S under 1 agent session, M 2 to 3, L 4 to 6. A slice is
"done" only when it is specified, backed (including its API half) and
walked. There is no separate backend slice: slice G is dissolved and each
slice carries its own backed half, with the web connected to the API behind
a flag. Slices are built backed first; the demo scene is derived from the
same engine, not built first and compared with a golden test (review F21).
No slice order depends on a legal date.

Order (arrows mean "needs merged first"):

```
K1 job runner (kernel, not a blocker)     Plan 12 merged (gate for B)
A0 kernel --> A1a ledger core --> A1b rules, payroll, gl batches
                  |                   |
                  +--> B payables ----+--> B2 inbound XML --> F scope
                  (A0 tax codes)      +--> C1 tax analysis
                                      +--> E month-end journals
              D reports, close, pack: after A1b, C1 and E
```

Gate before B: Plan 12 (1201 to 1208) merged, because Plan 16's `bills`
reference `tax_categories` and `vat_documents` and B2 matches through
Plan 12's `einvoices`. Wave 1: A0. Wave 2: A1a. Wave 3: A1b, and B from A1a (its
posting
acceptance waits for A1b). Wave 4: B2, C1, E. Wave 5: D, F. Books-mode work
(C2 VAT engine, retention, external auditor, receivables, budgets, direct
filing) is later.

Shared files (coordinator edits, slices only propose lines):
`packages/contract/src/index.ts`, `packages/contract/src/routes.ts`
(`ROUTE_GROUPS`), `packages/contract/src/approvals.ts`,
`packages/engine/src/index.ts`, `packages/api/src/approvals/*`,
`packages/api/src/payroll/pay-runs.ts`, `packages/api/src/expenses/
reimburse.ts`, the `employees` and `departments` migrations, `audit/
allowlist*.ts`, `packages/demo-data/src/index.ts` (the `fin-*.ts`
re-exports) and `packages/demo-data/src/wpf-signing.ts`, `apps/web/src/
nav/*`, `apps/web/src/demo/state*`, `setup/erp/*`, `recon/*` (posting
hook), `tests/conformance.test.ts`, `tests/leak.test.ts`,
`tests/delete-grants.test.ts`, `engine/tests/no-tax-figures.test.ts`,
migration numbering, DEMO.md.

### Slice A0: kernel (M)

Owns: migrations 1800, 1801, 1802; `LedgerMoney` and its wire type;
`packages/contract/src/ledger*.ts` types; the finance module fragment;
`packages/engine/src/ledger/` skeleton; the typed chart and tax codes;
dimension keys; the approval spine generalisation (3.11) and its who-signs
rows; `LEDGER_ROUTES` stub in `contract/src/routes.ts`; the scan-test
directory list; the `delete-grants` decision.
Acceptance: every expense-claim approval test passes unchanged; the
registry test (every subject type has a handler and a chain mode); the
`LedgerMoney` property test (sum, negate, wire round trip at the 64-bit
edges); the chart template validates on a bank pack and an SME pack; names
pass the scan; a pack round trip of the finance fragment; the adoption map
(Appendix D2) is agreed with the coordinator and Plans 12 and 16 are
amended in text before either is merged.
Before (coordinator): confirm the chart template with the client's finance
head (owner); decide the merge order of Plan 11 and 1800. After: merge, gate.
Removes: no manual step of its own (kernel); the steps removed are counted
in the slices that use it.

A0 as built (29 Nov 2026, backed: contract, migrations, RLS, tests; no
web, no posting rules, no journals). Adoption map: Appendix D2 is the
map and was checked against the tree and the branches; it needed no change
beyond the settings row below.
- Migrations 1800 (approval spine, no tables), 1801 (`ledger_entities`,
  `ledger_accounts`, `ledger_ext_map`, `ledger_dimension_values`), 1802
  (`tax_codes`). A collision check against `packages/api/migrations` and
  the `origin/claude/wip-api-plan-*` branches found no 18xx to 20xx file.
- Spine: subject types are a registry (`contract/src/approval-subjects.ts`,
  per-module lists, one shape check shared with the database); chain mode,
  `needsClaimant`, `mfaToDecide` and `chainLocked` are registry entries,
  not wire fields. Chains list and change only for types with a handler.
  A `grant` step never falls back to hr or owner; the resolver is
  `deps.grantHolders` (none until `finance_grants`, 1805, in A1a, so a
  grant step is refused until then). No finance handler is registered yet
  (A1a to B); the contract reserves the eight names.
- Settings: no `ledger_settings` table (this changes D1). The module
  fragment (`contract/src/modules/finance.ts`) and the backend hook
  (`api/src/ledger/module.ts`: `applySettings`, `exportFinanceSettings`)
  are for the tenant registry to wire; the hook writes entities, chart,
  tax codes and export codes only. The other keys stay in the tenant
  store and are read by the slices that own them.
- Chart: templates are data (`api/src/ledger/templates/*.json`, one
  account list plus three template definitions); Arabic names are drafts
  (`nameArReviewed` false). The SME codes 3010, 3020, 4010, 4020 and 8010
  and the CT tag `not-applicable` (for 8010) are proposals to confirm.
- `LedgerMoney` (wire and engine) is stricter than the regex in 3.3: no
  leading zero, no `-0.00`, range plus or minus 2^63 - 1 fils (symmetric,
  so negation never overflows). Every slice imports it, so a later
  change here is a contract change. Arithmetic is checked: overflow
  throws `LEDGER_OVERFLOW`; `ledgerSplit` is largest remainder.
- Registry acceptance, as built: every type that has a handler is
  registered, and every registered type has a chain mode and a who-signs
  entry. The converse (every registered type has a handler) is NOT yet
  true: the eight finance names are reserved with no handler until A1a
  to B. A grant step is re-checked at decide time and in the inbox
  (a revoked grant loses the step).
- Tax positions proposed, to confirm with the finance head and counsel:
  the CT tag on each expense account, and 6230 defaulting to tax code
  `OOS` (R38, no VAT on a fine). Government and PRO fees (6410) default
  to `UND` (no inference, Q7 open).
- Not added in A0: the `LEDGER_ROUTES` stub (no route exists yet; a
  stub would only add conformance and OpenAPI rows with nothing behind
  them). Stale text elsewhere: the tenant-configuration spec (4.2,
  item 7, and 4.3 "1801 to 1814") and the revision notes still say
  finance has a settings table; finance now uses 1800 to 1814.
- Existing tests edited: `migrate.test.ts` (its "late" file moved from
  1399 to 9999 because 1800 sorts after 1399), `purity.test.ts` (the
  import scanner ignores the word inside a string), the tax-figure scan test
  (adds the ledger folders) and the tenancy seed helper
  `seed-rows.ts` (rows for the new tables).
- Not done in A0: the browser `WHO_SIGNS` rows and `RequestGroup` for
  finance (editing `wpf-signing.ts` ripples into web UI); the finance
  who-signs default is `grantSteps` on the registry entry until then.
  VAT 201 box keys are an empty list on every seeded tax code (the
  mapping is for slice C).

### Slice A1a: ledger core, locks, grants, integrity (L)

Owns: `packages/engine/src/ledger/*` (balance, allocate, canonical string),
migrations 1803 to 1805, journal, period, lock, grant and SoD routes,
`apps/web/src/finance/ledger/*`.
Does: journal model with seal, heads, the lock matrix, grants with
maker-checker, MFA step-up, SoD log, integrity route.
Acceptance: header and lines in one transaction; a later insert into an old
journal is refused; edit of a posted journal is refused in the UI, the core
and the database; reversal posts both entries; a hash change is detected
(including a changed sealed-detail digest); every cell of the lock matrix
is tested on real PostgreSQL; two posts on one head serialise; the SoD
trigger refuses a bypass; `payroll_app` cannot update or delete a journal;
a second company cannot read a first company's rows.
Removes: no manual step alone; see A1b.

### Slice A1b: rules, payroll stream, GL batches (L)

Owns: migrations 1806, 1807; posting rules and outbox; the payroll stream
with `payroll_postings` and `payroll_releases`; `gl_batches`, acknowledgement
and tie-out; the exceptions queue; `apps/web/src/finance/{rules,
exceptions,batches}/*`; the outbox write in `approvePayRun` and
`reimburse.ts`; the demo scene reading the same engine; sector profile data
(bank, insurer, SME) and the commission stream (Appendix B2); replacement of
the ERP preview data with ledger-derived batches (changes `setup/erp/
source.ts`).
Does not: any scheduler (3.6); branch and cost-centre dimensions until the
tenant-configuration prerequisite exists.
Acceptance: every module's table in Appendix B produces a balanced journal
on the demo run; the sum of 5010 to 5110 equals the engine run's gross plus
employer cost; a correction run posts its own delta; the posting names the
rule; a pay run posts once however often the command runs; the payroll
register to ledger tie-out holds; a batch ties to its exported lines and an
acknowledgement report by account class; a cash-side line does not export as
a bank posting; Hide amounts masks all of it; no pay line carries an
employee; loans, fines and settlements are in control accounts only.
Before: confirm the chart with the client's finance head (owner). After:
merge, gate, browser walk as accountant and as an employee (must see
nothing), independent money review of posting rules.
Removes: month-end payroll journal built in a sheet, 12 steps, to 0
(automatic from the signed run); GL release, 8 steps to 3 (3.14). Counted
by walking the job; recount when built.

### Slice B: payables and document intelligence (L)

Owns: Plan 16 F1 to F4 as amended (1601 to 1604 in Plan 16's numbers),
migrations 1808, 1809, 1813, `apps/web/src/finance/{payables,suppliers,
docread}/*`, `packages/engine/src/ledger/{bill,dupes}.ts`, demo reader and
samples, `DocumentReader` port types in contract. B starts after A1a
(tables, tax codes from A0); posting acceptance waits for A1b.
Does: supplier master, bills, credit notes, ageing, payment batch file
(null exporter), PRO quotation and IT supplier invoice as sources, the 3.15
pipeline with the demo reader, duplicate check, supplier checks.
B2 (inbound XML, no legal dependency): a received e-invoice XML becomes a
draft bill through Plan 12's match, every field at confidence 1.
Acceptance: a bundled sample invoice reads into a draft with confidence per
field; arithmetic and TRN checks fire on a doctored copy; a second upload
warns "duplicate"; a scanned image says it cannot be read; nothing posts
until the spine approves; maker cannot approve; Arabic supplier name round
trips; a foreign bank detail is accepted for an overseas supplier; a fixture
XML becomes a draft with every field at confidence 1.
Before: Plan 12 merged; owner picks nothing yet (no OCR vendor); the
privacy note and the DPA check. After: security review of the upload and reader
port (24c), then
the legal checklist (section 9).
Removes: 14 steps to 4 per bill; 14 to 3 for an inbound XML bill. Recount
when built.

### Slice C: tax records (M), C1 now, C2 later

C1 (both modes) owns: `apps/web/src/finance/vat/*` (tax analysis), the
analysis export, supplier verification form, documentary flags, tax-code
screens, calendar items.
Does: the tax analysis of 3.7: per-line net, VAT and tax code, held-pending
input VAT, flags, export tied to the GL batch; no recovery computed.
Acceptance: a bill line records net, VAT and tax code; input VAT stays in
1415; the analysis export ties to the batch lines; a government fee shows
`undetermined` until a person picks; no screen shows a recovery figure, a
box 9 or 10 or a claimed figure in sub-ledger mode; `computeVat201` is not
called in this mode; an unverified AED 400,000 supplier is flagged, not
blocked; no "compliant" or penalty figure appears on any screen.
Before: counsel and tax adviser questions Q3, Q4, Q9 sent (owner's
channel). After: re-run after counsel answers; values enter packs.
Removes: Before 9 steps per quarter to copy line facts into the tax team's
sheet; After 2 (open the export, send it). Recount when built.
C2 (books mode, later): the VAT engine of 3.7 (attribution, ratio, signed
decision, settlement, three-way split, reverse charge, working with drill,
the entered boxes, calendar), migration 1811, with a test where the entity's
other purchases change the ratio and a partial-recovery variant of "Box 3
equals Box 10". Removes: quarterly rebuild of boxes in a sheet, about 9
steps per box group, to review and sign.

### Slice D: reports and period close (M)

Owns: `apps/web/src/finance/{reports,close,pack}/*`,
`packages/engine/src/ledger/report*.ts`, migration 1814.
Needs A1b, C1 and E merged; not parallel with them.
Does: reports in 3.13; close checklist (open exceptions, 1090 and 1095
tie-out, accruals run, depreciation run; in books mode also undecided VAT);
soft and hard close with lock exceptions; auditor pack; PDF, CSV, Excel;
budgets later.
Acceptance: TB debits equal credits and equal the sum of journals; each
report cell drills to entries and the file; a locked month refuses a
backdated post and shows the exception path; the pack ties to the chain
head; PDFs carry letterhead, Arabic labels render, Hide amounts masks; a
finance officer without `view-pay-cost` sees one staff-cost row.
Before: slices A1b, C1, E merged. After: auditor-role walk (read only,
expiry).
Removes: auditor requests by email (about 6 exports) to one click.

### Slice E: month-end journals: accruals, assets, prepayments (L)

Owns: `packages/engine/src/ledger/accrual*.ts`, `apps/web/src/finance/
accruals/*`, migration 1810 (assets, depreciation, prepayments,
`accrual_runs`), demo-data accrual rows. Needs A1b. Larger than the first
plan because it now also owns the asset and prepayment month-end journals.
Does: monthly computed entitlement per employee through
`calculateGratuity`, leave provision from the balance function
(`balanceHalves`), air-ticket accrual where the contract states it,
roll-forward, as-at-date liability, the accounting-provision method
(required tenant setting, no default), depreciation, prepayment release,
posting through rules; settlement uses the provision first.
Acceptance: a 6-year employee on basic 10,000 gives 5 x 21 + 1 x 30 days
of basic, 135 days at 10,000 / 30 = AED 45,000, tested with that figure; a
past-cap case stops at two years' wage; unpaid leave days shorten service;
a UAE national and a GCC national are excluded with a reason and the month
completes; the roll-forward closes to the 2210 balance; a leaver's
settlement clears the provision; with no accrual method set the run is
blocked with the reason; the report shows each parameter's source status.
Before: the auditor or finance head states the provision basis (owner).
After: independent maths review (money review rule, 24c).
Removes: year-end lump booked by hand, about 10 steps a year, to 0.

### Slice F: e-invoicing scope and ports (S)

Owns: `apps/web/src/finance/einvoice/*`, `packages/engine/src/ledger/
einvoice*.ts`, mapper and connector ports; the dictionary data file.
Needs B2. Tables are Plan 12's.
Does: 3.16 scope switch and alerts (flag only), canonical model as a data
file, null mapper and connector, isolation of NOT FOUND items.
Acceptance: with no dictionary the product says "not validated" and refuses
to emit XML; a credit note is the only correction; the scope flag shows the
dates the rule pack returns, labelled "flag only, not computed here"; no
field list or rate is hard-coded (scan test).
Before: B2 merged. After: re-open when the dictionary and an ASP are
obtained; owner and counsel decide the ASP.
Removes: Before 5 steps (read the guidelines, find the band, note the
dates, set the reminders, check each supplier) to 2 (set the scope, read
the flag). Recount when built.

Slice G (backend) is dissolved: its migrations, routes, RLS, audit keys,
race suite and tests are in the acceptance of the slice that owns each
table (Appendix D1). It removed no step of its own. After each slice: connect
`apps/web` to the API (flag, not half-shown), then the browser walk, then
security review.

## 7. Risks

- Scope: books mode is a second product (Wafeq, Zoho Books). Build
  sub-ledger mode first; books-only items are named "later".
- Rule values unknown (Q3, Q4, Q9, Q13, insurer items): parameters stay
  `null`; screens say "not set" and block the dependent step.
- Legal text drift: the English VAT regulation PDF is older than the
  portal and the Arabic text prevails; every rule carries version and date.
- Payroll confidentiality leak through dimensions: aggregate lines, sealed
  detail, roll-up block, DB check; residual differencing risk stated.
- Head-row contention: every post takes a ledger head lock, a number-series
  lock and an audit-head lock (`appendAudit` locks `audit_heads` per
  company). A payroll run of 1,000 lines is one journal; bill intake and
  statement matching are many. Measure; write one audit event per batch for
  bulk matches.
- Document reading error: low-confidence-first review, checks without the
  reader, no auto-post, measured accuracy only.
- Outsourcing: the client may treat this as a material activity needing
  regulator non-objection (Q22); the register entry and exit steps are
  built, the filing is the client's.
- Merge order: Plan 11 1104 against 1800 (3.11) and 1105 against 1809; Plan
  12 before slice B; the tenant-configuration
  prerequisite for branch and cost centre; Plans 12 and 16 amended in text
  before either is built or merged.
- No scheduler: posting is an idempotent command until K1 exists; a missed
  run shows as "posting delayed".
- Demo and real divergence: the demo scene reads the same engine, so there
  is no second implementation to compare.

## 8. Open questions for the owner

Only decisions that are the owner's:

1. Each client's chart template and `ext_code` mapping: needs that
   client's finance head (owner brokers it), for the bank and the insurer.
2. Which GL file or API each client wants, with a sample (owner asks).
3. Document-AI service choice and its data-protection terms, UAE region
   (owner's contract and spend; we supply the checklist).
4. Packaging: API and webhooks on every plan (N2 #8) and the entry price.
5. Whether to start an ASP partnership, and a direct-filing route, once
   counsel has answered (commercial decision after the legal one).
6. Names for the finance grants at each client (for the SoD matrix).
7. Hosting region and where the service runs (the module does not enforce
   it), and who owns the scheduler (kernel slice K1).
8. Merge order of Plan 11 against 1800 and 1809, Plan 12 before slice B,
   and who amends Plan 16 in text.

## 9. Counsel and FTA, and the legal checklist

### 9.1 Questions only counsel or the FTA can settle

Blockers by slice. Numbers are the rulebook's.
- Slice C2 (books mode): Q3 cash limit; Q4 apportionment base for a bank and
  any approved special method; insurer items I1 to I11 (3.18); Q5 fuel and
  repairs on blocked vehicles; Q9 current VAT 201 layout; Q13 penalties;
  Q27 deemed supply for staff; Q30 payment evidence for input tax with
  e-invoices; Q24 timing of accrual deductions. Slice C1: Q7 PRO and
  government fee VAT, Salik (the line stays `undetermined`).
- Slices B2 and F: Q2 issue deadline; Q10 guidelines version; Q11, Q12
  dictionary and mandatory fields, endpoints, reporting timeline; the
  e-invoicing dates for each revenue band (flag only; register row to be
  added, suggested id LF02).
- Slices A1a, A1b and D: Q1 and Q18 text versions and effective dates; Q19
  electronic books; Q20 hosting at headquarters; Q21 CBUAE retention;
  Q23 where the client sits (mainland, ADGM, DIFC).
- Slice B and A1b: Q22 whether payroll data is Confidential Data and the
  non-objection route; PDPL erasure against retention (books mode).
- Corporate tax: Q14 certified statements; the Art 30(6) reading for a bank
  and an insurer (flag only, register row LF01); Q15, Q16 staff and Salik
  and fines; Q17 related-party thresholds.
- New from this design: may recovery be decided per period with a
  provisional monthly ratio (books mode); is a printout or screenshot enough
  evidence for a supplier check; may a hash-chained electronic ledger
  replace paper stamping (Q19); how reverse charge is treated in
  sub-ledger mode.

### 9.2 Wording and release rules

- No "compliant", "certified", "approved by the FTA" or "ready to file"
  wording anywhere until counsel signs in writing. Use "prepared from your
  records, to be entered by a person" and "not tax advice". The "no
  compliance claim" screen rule stays. The words "filing-ready" and
  "recoverable" are not used in product text or in account names.
- No penalty or fine figure anywhere. Penalty tables are configuration read
  from a cited instrument, shown only after counsel confirms it.
- No statutory number in the API or contract. The banned-wording and figure
  scans cover `src/ledger` once A0 extends them (3.17).
- Never present a VAT recovery as a product decision: in books mode show
  "proposed, to be signed", then "decided by <person>". In sub-ledger mode
  show nothing of the kind.
- Every rule record shows source, article, text version and retrieved date.
- Document reading: say it is automated and may be wrong; show confidence
  as a mark, not a percentage, until measured; no "AI-powered accuracy"
  claims.
- Arabic strings need a native reviewer (LEDGER 23). Competitor names never
  appear in product copy.
- Before launch: the prelaunch legal checklist (AI disclosure, PDPL,
  retention, accessibility, tracker consent), a security review of upload,
  reader port and export, and the independent money review of posting rules
  and accruals.
- No outbound email, no live bank feed, no FTA connection, no ASP in this
  module until the owner provides the accounts (LEDGER 24c).

## 10. Changes since review

Every finding of `2026-11-29-finance-review.md` (F1 to F35), keyed by the
section of this spec that now answers it. "Ruling" = applied as the advisor
ruled, not as the review's fix text read. Appendix = the appendix file.

- F1 approval spine: ruling; 3.11, slice A0, migration 1800, Appendix D1;
  who-signs mapping in 3.11.
- F2 four-person claim and pay runs: ruling; 3.1 principle 2, 3.11 control
  claim, 3.6 outbox and release tables, Appendix B header. Four-person claim
  dropped; `pay_runs` untouched.
- F3 sub-ledger VAT population: ruling; 1.2, 3.7 (analysis in S, engine in
  B), slice C1 and C2, Appendix C phases, 3.8, 3.18. Box 3 in S is a
  proposal outside the ruling, flagged in 3.7 and 9.1.
- F4 sub-ledger as book of record: ruling; 1.2, 3.6 control (1095), 3.9
  duty split, 3.14 export scope, Appendix A (no 1010 in S), Appendix B,
  Appendix C notes, decision "Revisit if".
- F5 region lock: ruling; 3.9, Appendix C R35 "not built", 3.5, section 2,
  section 8 item 7. No boot check and no region test.
- F6 seal, hash, canonical: 3.3 (one transaction, `line_count`, `tx_id`
  trigger, detail digest in the hash, `ledger_heads` risk), 3.1 principle 4.
- F7 pay confidentiality: ruling for loans, fines and one-person journals
  (3.3, Appendix A, Appendix B); branch and cost centre from tenant
  configuration (3.5, Appendix D2); roll-up block, AAD, force-pay-accounts
  rule (3.3, 3.6); cannot reproduce that 2001 to 2012 creates such tables
  (revision notes section 4).
- F8 money: ruling; 3.3 `LedgerMoney` signed 64-bit, `Money` unchanged,
  3.17.
- F9 Plans 12 and 16 overlap: Appendix D1, D2; revision notes sections 1 and
  2 (Plan 12 built on `api-plan-12`); 2 (status rows).
- F10 chart errors: ruling; Appendix A (1090, 1095, 1150, 1160, 2410, 4910,
  6140), Appendix B (disposal, government fee `undetermined`, nine recon
  kinds, reimbursements and 2110, clawback VAT both cases, charged back).
- F11 gratuity: ruling; 3.4 (`calculateGratuity`, `accrualMethod` required,
  source status on the report, `balanceHalves`, per-employee catch), slice
  E (45,000 figure).
- F12 lock semantics: 3.3 lock matrix and rules; tests per cell.
- F13 scheduler: ruling; 3.6 (idempotent commands, K1), section 6, section
  8 item 7.
- F14 Art 30(6): ruling, not settled; 3.8, 3.18, 9.1; "flag only, not
  computed"; register row LF01 to be added.
- F15 overclaimed leads: ruling; section 5, Appendix E.
- F16 security and access: 3.11 (grants table, maker-checker, MFA step-up,
  small tenants, service users, auditor principals), 3.9, 3.15 (foreign
  bank detail).
- F17 privacy: 3.15 privacy note, DPA and demo reader, 3.9 purge and
  erasure moved to books mode, masking defined.
- F18 VAT details: 3.7 books mode (once per document, line adapter,
  allocation, standard rate source, tax-year end, Box 9, Arabic-reading
  label).
- F19 backed items: 3.17 backed checklist, 3.15 (mime, page count, link
  tables), Appendix D1 (1809).
- F20 slice sizes: ruling; section 6 (A0, A1a, A1b, B, C, D, E, F; G
  dissolved; waves; shared files; cost allocations in A1b; `gl_batches` in
  A1b).
- F21 build order: section 6 (backed first, demo from the same engine);
  risks.
- F22 FX and rounding: 3.5.
- F23 e-invoicing: ruling; 3.16 (flag only, no "overdue", data file, inbound
  earlier for a non-legal reason), R27, slice F, risks.
- F24 Decision 13: 3.7 (the three numbers, two null parameters, narrower
  block, books mode only).
- F25 paths: 3.17 (`contract/src/routes.ts`, group names), 2 (chart file),
  6 (shared files).
- F26 wording: 3.7, 9.2, 3.2, 3.17 (scan directories, account names).
- F27 retention base: 3.9 (extensions on the 5-year base).
- F28 intercompany: 3.5.
- F29 commission VAT: 3.18 (TRN-only checks, I4), Appendix B2.
- F30 contention: 3.12, section 7.
- F31 insurer notes: 3.18 (ER 42 reading kept; I8 flag only).
- F32 acceptance wording: 3.7 end, slice C2.
- F33 tenant settings and pack: ruling; 3.17, Appendix F, section 6 (A0).
- F34 insurer stream and the 24l test: 3.18, Appendix B2.
- F35 manual-step lines: 3.11 (budgets), 3.14 (GL release), slices A1b, B,
  C, E, F; G removed no step.
