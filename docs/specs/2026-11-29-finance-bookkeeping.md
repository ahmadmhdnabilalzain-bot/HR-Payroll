# Finance and bookkeeping module: specification

Date: 29 Nov 2026. Status: SPEC, challenge review pending. No product code.
Decision record: `docs/decisions/2026-11-29-ledger.md`.
Appendix (accounts, posting tables, R01 to R40, migrations, competitor
items): `2026-11-29-finance-bookkeeping-appendix.md`.
Sector profiles (bank, insurer, SME) drive wording, modules and rule
packs in one codebase: sections 1.2 and 3.18.
Owner rulings it serves: LEDGER 24a, 24b, 24c, 24d, 24f.
Inputs read in full: LEDGER 22 to 24f; the two competitor notes; the UAE
rulebook (R01 to R40, Q1 to Q30); `2026-11-26-vat-einvoicing-primary.md`;
Plans 6, 12 and 16; `packages/api`, `packages/engine`, and on this branch
`apps/web/src/{recon,it,pay,setup/erp}`.

Evidence labels are kept as the research gave them: verified, excerpt,
vendor claim, not found, likely gap, verified gap, unverified. Competitor
names appear in this file only. They never appear on a screen ("your
current system").

This is engineering input, not legal or tax advice. No sentence here is a
compliance claim. Section 9 holds the wording rules and the questions that
only counsel or the FTA can settle.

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
only what is a judgement: approval, a VAT recovery decision, a lock.

### 1.2 Two modes (per company, switched on in Setup)

- Sector profile (per company, set in Setup): `bank`, `insurer` or `sme`.
  One codebase. A profile is data plus rule packs: wording, chart
  template, enabled posting streams, VAT apportionment profile, CT tags,
  outsourcing checklist. It never forks code (section 3.18).
- Sub-ledger mode (default for `bank` and `insurer`). The client's core
  and general ledger stay the book of record (for a bank, CBUAE
  Outsourcing Regulation Art 6.1 keeps the Master System of Record with
  the bank; LEDGER 24d). Our ledger holds only what our modules
  originate: staff cost, claims, PRO, IT, fleet, supplier bills,
  accruals, input VAT, and for an insurer agent and broker commissions.
  It exports batches to the client's GL. It holds no premium, interest or
  fee income, so its VAT output is an input tax and reverse-charge working
  paper, not a full return (section 3.7).
- Books mode (SME without accounting software; later phase). Adds
  receivables for fee-bearing supplies, equity, bank accounts, cash flow,
  balance sheet, output VAT and invoice issuing. Same tables, same rules;
  more accounts and screens switched on. Never both modes for one entity.

### 1.3 Jobs per role

- Finance officer: clears posting exceptions, approves bills, runs the
  month-end checklist, decides input VAT, releases GL batches. Works from
  the exceptions queue, not the whole ledger.
- Accountant (controller): owns chart, rules and lock; signs the VAT
  working and accrual journals; answers the auditor.
- HR: owns the pay run and settlements; sees posting status of their own
  items (posted, held, why), never ledger accounts.
- General manager: signs close and exceptions over thresholds; sees cost
  by branch and department; no posting rights.
- Chairman: read-only cost and status; pay-confidential accounts only if
  granted.
- Auditor (internal, external, regulator): time-boxed read grant,
  integrity report, audit pack, source documents; no write path.
- Line manager approving spend: sees the request, the budget left in their
  cost centre and the supplier; approves or returns; no ledger access.
- Supplier-facing steps that stay internal: onboarding checks (FTA
  Decision 13), bank-detail change with callback evidence, payment advice
  preparation. No supplier signs in; no outbound email here (24c).

## 2. Honest status today (24c vocabulary)

| Thing | Status | Evidence |
| --- | --- | --- |
| Bank reconciliation (`recon`) | demo scene | in-memory state |
| IT requests, cost classes A/B/C | demo scene | `it`, `wpg-it.ts` |
| ERP posting preview (`setup/erp`) | demo scene | "not an entry" |
| Expense claims, web (`pay`) | demo scene | demo state |
| Expense claims, API (Plan 6) | backed, not browser-verified | 601-605 |
| VAT, CT, e-invoice functions | backed in engine only | tests green |
| VAT/e-invoicing API (Plan 12) | not built | no 12xx |
| Finance API (Plan 16) | not built | no 16xx |
| PRO quotation flow | demo scene, other branch | worktree a39f |
| Fleet fines and Salik | not started | none |
| Agent and broker commissions | not started | assumed interface |
| Sector profiles (insurer second client) | not built | 3.18 |
| Gratuity accrual function | does not exist | settlement only |
| Anything in this spec | not built | this file |

Notes. The ERP preview's codes are invented, and its code 2120 (staff
loans) is typed as a liability; a loan to staff is an asset, so the real
chart (3.2) corrects it. The engine has `computeGratuity` (with the
two-year cap), `accruedHalves` (leave) and the tax functions `vatOnNet`,
`checkDocumentVat`, `computeVat201`, `computeCorporateTax`,
`einvoicingDeadlines`, `tinFromTrn`, `participantIdFor`. None exists as an
accrual or ledger function. The pay run stores payslips sealed with the
company key and only the run gross in clear (migration 007).

## 3. Architecture

### 3.1 Principles

1. Sub-ledger and posting engine first; books mode is the same engine.
2. Every posting comes from a source event that already carries its own
   sign-off (pay run approved, claim approved, bill approved). Posting an
   already-signed event is automatic and says which rule did it. A draft
   from document reading, a manual journal, a rule change, a period
   close, a VAT decision and a GL release each need a named person.
3. Immutable by construction: no UPDATE or DELETE on journals; a mistake
   is a reversal plus a new entry.
4. Pure core in `packages/engine/src/ledger/`: balance check, allocation,
   apportionment, hash canonical form, accrual maths. No db, clock, env.
5. Statutory numbers (rates, thresholds, ratio rules) live only in engine
   rule packs with source, article, text version, retrieved date (R40).
   API and contract hold none. Plan 12's banned-wording scan applies.
6. One kernel (24f): the approval spine, file store, audit chain, item
   page and export seam are reused, not copied.
7. Payroll confidentiality: payslips are sealed, so the ledger never holds
   a person's pay in clear (3.3).

### 3.2 Chart of accounts (CoA)

- Account: code (4 digits), name and `name_ar`, type (asset, liability,
  equity, income, expense), class (normal, `pay-confidential`, `tax`,
  `clearing`), CT tag (3.8), VAT default tax code, active, `ext_code`
  per export target (the client's own GL code; their chart is theirs).
- Templates, chosen at setup and then owned by the company:
  - Bank and insurer templates: only accounts our modules touch (the
    insurer adds commission accounts, Appendix B); every account has a
    blank `ext_code` that Setup must fill before the first batch.
  - SME books template: adds 1010 bank, 1310 receivables, 3xxx equity,
    4xxx income, 8010 tax expense.
- Core accounts are listed in Appendix A.
- Codes 5010 to 5090 and 2110, 2115 keep the demo preview's codes so the
  demo and the real chart agree. Pay accounts (5010 to 5110, 2110, 2115,
  2210 to 2230) are class `pay-confidential`.
- Arabic names are required fields, not an afterthought (R31).
- Accounts are never deleted; a used account is deactivated, and a code
  never changes meaning (an ext_code change is versioned).

### 3.3 Journals and entries

- Header: id, entity, series, number (gapless per entity and series,
  allocated inside the posting transaction under a row lock), entry date
  (event), posting date (period), period, currency, status (`posted`
  only; drafts live in `journal_drafts`), source type and id, source
  document file ids, rule id and version, reverses_id, memo, created by,
  approved by, `hash`, `prev_hash`.
- Line: account, debit, credit (fils, one of them zero), dimension keys
  (3.5), tax code, VAT amount, foreign amount and currency and rate (if
  any), `account_class` copied from the account at post time.
- Balance: a deferred constraint trigger refuses commit if debits differ
  from credits per journal (AED). Rounding: tax is rounded once per
  document (R06); splits use largest remainder so parts sum exactly.
- Immutable: UPDATE and DELETE raise (as `audit_events` does). A
  correction is a reversal (`reverses_id`, unique, so one reversal per
  journal) followed by a new journal. The reversal posts on the original
  date if its period is open, else on the first open date with the
  original period recorded.
- Hash chain: per entity, `hash = sha256(prev_hash || canonical(header,
  lines sorted, rule versions, source ids))`, head row locked `FOR UPDATE`
  like the audit head. `GET /v1/ledger/integrity` recomputes and returns
  `{ok, checked, firstBadSeq}`. The daily head hash is also written to the
  audit chain and printed on every report footer, so a printed report
  ties to the chain. Parity with Odoo (SHA-256 chain, verified, S44, S45);
  the lead is the payroll-to-GL tie-out report (3.12).
- Period lock: `ledger_periods(entity, year, month, status)` with
  `open`, `soft-closed` (controller can reopen with a reason) and `closed`
  (irreversible; adjustments go to the next open period tagged with the
  original period). A trigger refuses a journal whose posting date is in
  a closed period unless it names an approved, time-boxed, reasoned lock
  exception, which is itself an audited record (N2 #3).
- Source links: every line carries source type and id; every journal can
  list its file ids with SHA-256. Scans must be whole (Decision 4/2026:
  partial scanning is not accepted): page count is stored and checked.
- Pay confidentiality (the leak to avoid): payroll lines are aggregated by
  account and dimension (branch, department, cost centre), never one line
  per employee. Detail lives in `journal_detail_enc` sealed with the
  company key (AAD `<company>:ledger:detail:<journal>`), decryptable only
  with the `view-pay-cost` grant, and logged. A DB check forbids
  `employee_id` on lines of class `pay-confidential`. Setup warns when a
  cost centre has fewer than three people (aggregate would reveal one
  person) and offers to roll it up to branch level.

### 3.4 Subledgers

- Payables: supplier master, bills, bill lines, credit notes, payments
  as file batches only (Plan 16 F4 `BankFileExporter` port; no money
  moves, no bank format is sourced). Ageing by due date.
- Receivables: books mode only for fee-bearing invoices (later). In both
  modes: staff loans and advances (1110) and fines recoverable (1130),
  per employee in the sealed detail, with instalments from payroll.
- Fixed assets: IT equipment and vehicles. Register (asset id, class,
  cost, VAT cost basis, in-service date, life, method straight line,
  holder, location, disposal). Capitalisation threshold and lives are
  company policy, set by the client's finance head, no default. IT cost
  class A/B/C (limits in `wpg-it.ts`) is an approval class, not an
  accounting class; a proposed mapping (A expensed, B and C capitalised)
  needs the client's policy. Monthly depreciation journal per entity.
  VAT on a vehicle available for personal use is irrecoverable and joins
  cost (ER 53(1)(b)). Capital asset scheme register (AED 5m, R21) later.
- Prepayments: annual insurance, licences, software, PRO advances; start
  and end dates, monthly release journal.
- Accruals: received-not-invoiced, gratuity, leave, air tickets (3.6 and
  slice E). Gratuity and leave accruals use the engine, with two figures
  kept apart: the statutory entitlement at the date (the legal liability,
  `computeGratuity` with last working day = month end) and the accounting
  provision. Default provision = statutory entitlement; a switch lets the
  auditor supply an actuarial figure and the difference posts as its own
  journal. UAE nationals have no Labour Law gratuity (employer pension
  contributions are already in payroll, 5110); GCC nationals are refused
  by the engine and flagged. Roll-forward report: opening, charge, paid
  (settlements), adjustment, closing, by month, tied to the 2210 balance.

### 3.5 Entities, dimensions, currency

- Entities: legal entity with TRN, tax group id (representative member),
  emirate of each fixed establishment (ER 72(2)), sector profile, mode,
  fiscal year start, region lock. Branches belong to an entity.
- Dimensions on lines: entity (from journal), branch, department, cost
  centre, project, employee (never on pay-confidential lines). Split
  allocation: `cost_allocations` holds basis-point shares per employee and
  period (for example 6000/4000), applied by rule in the pure core.
- Intercompany: a recharge posts a pair of journals, one per entity,
  linked by `ic_pair_id`, through 2410; consolidated reports eliminate
  them. Same-tax-group supplies are disregarded for VAT (ER 12(1)); the
  e-invoicing carve-out is 24 months from 1 Jan 2027 (MD 197).
- Currency: AED is the base. A foreign currency exists only when a UAE
  supplier invoices in it. Each foreign line stores amount, currency, the
  CBUAE rate, its date and its evidence; the AED amount is rate x amount,
  rounded once. Rates are entered with evidence; an official feed was
  not researched (open). Settlement differences post to 6990. DL 69 sets
  the rate date: the date of supply.

### 3.6 Posting rules engine

- A rule is data: `{id, version, event, conditions, lines[], effective_from,
  status}`. Conditions and amount terms come from a closed, typed
  vocabulary (`earnings[kind]`, `net.file`, `employer.social`,
  `vat.pending`, `claim.item.net`, `asset.cost`...). No free code. A rule
  must dry-run on a sample event and balance before it can be approved.
- Rule changes are maker-checker with two people, versioned, effective
  dated; a changed rule never rewrites old journals (they keep the
  version that made them). A rule edit raises a review task (R40).
- Posting is idempotent: modules write a `posting_events` outbox row in
  their own transaction, unique on `(source_type, source_id, revision)`;
  a worker turns it into a journal or into an exception (no rule matched,
  closed period, unmapped account, unverified supplier). Exceptions go to
  the finance officer's queue with the fix in place (item page).
- Events from modules (assumed interface for PRO and fleet; both unmerged):

The posting tables (payroll, expenses, PRO, IT, fleet, recon) are in
Appendix B;
every one is a rule record, with the sector additions in 3.18.

Control: the 1090 balance at a month end must equal the list of released
items not yet matched on the reconciliation screen. A difference blocks
the period close checklist.

Month end: gratuity, leave and air-ticket accruals (slice E); depreciation;
prepayment release; input VAT settlement (3.7); provisional apportionment.

### 3.7 VAT engine

Reuse, do not re-specify, what exists: `vatOnNet`, `checkDocumentVat`,
`computeVat201`, `Vat201Doc`, `Vat201Problem`, Decision 17 conditions and
the rule packs. This section adds the ledger side.

- Tax code: code, direction, treatment (standard, zero, exempt,
  out-of-scope, reverse-charge, import), recovery class, VAT 201 box
  keys. The rate is read from the pack; no rate is stored in the API.
- Attribution tag on every purchase line (R14): `taxable`, `exempt`,
  `mixed`, `blocked-entertainment` (ER 53(1)(a)), `blocked-vehicle`
  (53(1)(b)), `blocked-staff` (53(1)(c), with the Decision 17 case and
  the cash-alternative flag), `out-of-scope`, `outside-state-equivalent`
  (ER 52 and DL 54(1)(c)). Default is `undecided`; undecided VAT sits in
  1415 and blocks the period close until decided or carried on purpose.
- Recoverability is proposed, never silent. The product proposes
  (attribution, ratio, documentary conditions), a named finance person
  signs one `tax_decision` per period, and Plan 12's `claimedVat` is that
  signed figure. Plan 12's rule "the product decides no input tax"
  therefore holds.
- Documentary conditions per bill (R16): valid tax invoice held (ER 59
  particulars, section 3.15), payment status and the six-month rule (ER
  54(2): unpaid six months after the agreed date reverses recovery),
  e-invoice kept where required (DL 55(1)(c)), supplier verified (R18),
  and payment method (R17). A failed condition leaves VAT in cost.
- Apportionment (R14, R15): residual input tax uses a ratio that is
  imported per tax period with its evidence file and sign-off: numerator
  and denominator entered from the client's core, the engine rounds to a
  whole percent per ER 55(7)(c). Method label: `ER55-value-of-supplies`
  (Arabic in-force text), `special-approved` (needs stored FTA approval),
  `fixed-prior-year`. The conflict between the Arabic text and the 2019
  guide (Q4) is shown beside the ratio until counsel closes it. Annual
  true-up journal in the first period of the next year; the AED 250,000
  actual-use test (ER 55(11)) is a pack parameter.
- Settlement journal (period end): moves 1415 to 1410 for the recoverable
  share, and the irrecoverable share to the original expense accounts and
  cost centres, so cost follows VAT (CT Art 33(7)). Per line the ledger
  keeps net, recoverable VAT and irrecoverable VAT (the three-way split).
- Reverse charge (R10): supplier without UAE VAT, place of supply in the
  State: Dr expense (AED), Dr 1420, Cr 2320, Cr 2010. The 1420 amount goes
  through the same attribution, so Box 10 can be partial (FTA guide 4.1.7).
- Supplier verification, FTA Decision 13 of 2026 (R18, from 1 Oct 2026),
  as the rulebook summarises it: per supplier, identity (legal name, TRN,
  licence number and authority), address, risk indicators, and a bank
  letter once the 12-month total passes AED 375,000; payment by electronic
  means, cash only with a documented reason within the thresholds; a
  documented policy with retained evidence; an exception below AED 10,000
  unless the supplier total passes AED 100,000. All five numbers are
  parameters. The rolling 12-month supplier total is computed from the
  ledger. A bill for an unverified supplier cannot be approved for input
  tax. A machine check of a TRN against the FTA is not found; the
  record holds a screenshot or printout as evidence and who checked it.
  Slice C copies the article-level field list from the Decision text
  before building the form (the rulebook gives only the summary).
- VAT 201 working (R22), per tax period and entity, boxes as in the 2021
  guide (layout flagged possibly outdated, Q9):

| Box | Source in this module |
| --- | --- |
| 1 standard supplies, by emirate | books mode, or entered from the core |
| 2, 6, 7 | entered from EmaraTax, never computed |
| 3 reverse-charge supplies received | tax code RC, net and VAT |
| 4 zero-rated; 5 exempt | books mode, or entered from the core |
| 8 totals | computed |
| 9 standard-rated expenses | signed purchase decisions, net and VAT |
| 10 reverse-charge input | 1420 after attribution |
| 11 totals; 12, 13, 14 | computed |
| 15 refund requested | flag set by the finance person |
| Adjustment columns | signed adjustments with a reason |

  Every figure drills to the bill line and its file. Nil return, due
  date (28th day, weekend roll) and tax-year end are calendar items. The
  working is filing-ready for manual entry; direct filing is not built
  (N2 #10: behind Zoho until counsel confirms a route). Errors up to
  AED 10,000 may be fixed in the current return; above needs a voluntary
  disclosure (flag only). Penalty tables are configuration read from a
  cited instrument; none is shown until Cabinet Decision 129 of 2025 is
  read (Q13).
- Sub-ledger mode: boxes 3, 9, 10 and the adjustments come from the
  ledger; output boxes are entered or imported from the client's core,
  with an evidence file. The page says so at the top.
- Bills with credit notes: a supplier credit note reduces input tax in the
  period it is received (DL 63); the link to the original is required.
- Bad debt relief (DL 64, recipient side) is the same six-month check.
- Tax group (R23): group TRN on the working; members keep own TIN.

### 3.8 Corporate tax records (R32 to R34)

- Each expense account has a CT tag: `deductible`, `non-deductible-fine`
  (Art 33(2)), `entertainment-partial` (Art 32, the percentage is a pack
  value), `donation-review`, `capital` (depreciation instead), `interest`
  (cap lifted only where the profile flag `interest_cap_exempt` is set;
  a bank is named in Art 30(6)(a); an insurer is open, 3.18),
  `related-party-review`.
- A year-end schedule lists add-backs by tag, with the three-way VAT split
  so irrecoverable VAT follows the cost's tag. It feeds Plan 12's
  corporate tax worksheet as accounting figures; it is not a return.
- Related-party flag on counterparties, method and support file, listing
  on demand (R33, later). Return due 9 months after year end (calendar).

### 3.9 Records, retention, access (R28, R29, R35, R39)

- Retention class per document and journal. Default minimum 7 years from
  the end of the tax period (CT Art 56, the longest general rule read);
  capital-asset records 10 (DL 60(2)); real-property records 15 (ER
  71(2)). Extensions: +4 in a dispute or audit, +1 after a voluntary
  disclosure, +2 for an undecided refund, plus legal hold. Deletion is
  blocked before `retain_until`; a purge needs two people and is audited.
- Region lock: a company flag. A bank deployment keeps data in the UAE
  because of CBUAE Outsourcing Regulation Arts 6.1 and 6.3; an insurer's
  rule is not read (3.18). The tax texts read do not require in-State
  storage (original MD 243 Art 11 did; MD 197 dropped it). Companies Law
  Art 26(2) "at its headquarters" is open (Q20).
- Regulator access: a read-only, time-boxed `auditor` grant covers system
  access on request (Decision 4/2026 Art 2). Keys on request (Art 3(3)(a))
  is a manual escrow procedure in the client's runbook, not a button.
- Third-party storage is allowed with the person kept responsible
  (Decision 4 Art 4). The module exports an outsourcing register entry:
  data classes, region, sub-processors, exit and destruction steps,
  breach-notice route (bank rule Arts 3, 5, 9).
- Arabic: names, labels and exports carry Arabic; the FTA may require a
  translation certified under the translation law (TP ER Art 5), so a
  document has a "certified translation" slot. We do not certify.
- Masking: IBAN and pay-confidential accounts by role (R39), also inside
  PDFs and exports.

### 3.10 Bank reconciliation link

The existing module stays the matching surface. It gains one output: each
matched or resolved line emits a posting event (table above). Statement
import and matching stay as they are; an unmatched line never posts by
itself. Resolutions need the same two roles as today (HR prepares, GM
signs) and the signed period seals the 1090 tie-out. Bank charges with VAT
need the bank's tax invoice attached, else VAT stays in cost.

### 3.11 Approvals and segregation of duties

- Reuse the approval spine (migration 601). New subject types: `journal`,
  `bill`, `payment-batch`, `period-close`, `tax-decision`, `rule-change`,
  `gl-release`, `supplier-change`. Thresholds are the chain's amount tiers.
- Finance permissions are grants on the membership, not new roles (the
  `memberships.role` check is owner, hr, manager, employee and widening it
  touches every module): `prepare`, `approve`, `post`, `release`,
  `close-period`, `manage-coa`, `manage-rules`, `view-pay-cost`,
  `audit-read`. Demo roles map: finance officer, accountant, auditor.
- Conflict matrix, enforced by a service check and a DB trigger on a
  `finance_actions` log (so a bypass shows): on one subject, a user may
  not both prepare and approve; for a pay run the preparer, approver,
  poster and releaser are four different people (N2 #1); the person who
  requested or claimed never approves; a supplier's bank-detail change is
  made by one and approved by another with callback evidence.
- A refused attempt writes an audit event naming the rule (shown on
  screen: "you prepared this, so you cannot approve it").
- Budget check at approval (N1 #12): remaining budget by cost centre
  shows to the approver; warn or block by policy; override is audited.
  Budgets are Plan 16 F6 (slice D, later).

### 3.12 Audit trail and auditor pack

- Every post, reversal, rule change, lock, exception, decision and export
  writes an `audit_events` row (own allowlist: ids, enums, counts, never
  amounts or names). The ledger chain and the audit chain anchor each
  other daily.
- Auditor pack (one click, per entity and period): integrity report; TB
  and GL; journals with before and after for reversals; source-document
  index with hashes; rule versions in force; SoD log; exceptions; the
  payroll register to ledger tie-out (gross, deductions, net, employer
  cost against 5010 to 5110 and 2110 to 2150); VAT working; accrual
  roll-forwards; lock log. Delivered as PDF with letterhead, CSV and
  Excel, tied to the chain head.

### 3.13 Reports

Trial balance; general ledger (drill to journal, source, file); P&L by
entity, branch, department, cost centre, project; balance sheet and cash
flow (books mode); payables ageing; receivables ageing (books mode); VAT
summary and VAT 201 working; input VAT by decision state; accrual and
provision schedules; asset register and depreciation; cost by branch and
department; posting exceptions; lock and SoD logs. Rules: every number
clicks through to its entries; as-of and chain head in the footer; Arabic
labels; PDF, CSV and Excel (the existing own writer); masking by role.
Competitor research could not confirm any vendor's report definitions
(unverified): reports are parity until compared live.

### 3.14 Exports and imports

- To the client's GL: a `gl_batch` is an immutable, balanced set of lines
  (ext_code, dimension codes, debit, credit, narrative, source ref, hash)
  for one period and entity. Adapters: generic CSV (the demo's
  `postingCsv` is the seed), signed JSON over an API or webhook, and a
  client-specific file once the client supplies its spec (not researched).
  Release needs the `release` grant and a second approver. Re-export is
  idempotent by batch id; the client's acknowledgement (their journal ref)
  is stored; a report compares our posted total with acknowledged total.
- From the SME's accounting system: chart of accounts and opening
  balances by CSV; connectors through the Plan 16 `AccountingAdapter`
  port (Zoho Books, QuickBooks, Xero, Wafeq) as null and fake only, until
  an owner decision (section 9). No two-way sync is promised.
- API and webhooks (signed) on every plan: journal posted, batch released,
  approval decided (N2 #8; the packaging call is the owner's).

### 3.15 Document intelligence (supplier invoice to draft bill)

Each step is visible and none posts by itself.

1. Intake: upload to the existing `files` store (PDF, PNG, JPEG; XML for
   e-invoices needs a mime addition). SHA-256 and page count are stored;
   a partial scan is refused (Decision 4/2026 Art 3).
2. Read: port `DocumentReader`, extending the `ReceiptReader` seam. Output
   is untrusted and schema-checked like `ReceiptSuggestion`. Each field
   has `value`, `confidence` (0 to 1), `source` (`xml`, `text-layer`,
   `ocr`, `manual`), page and box.
3. Fields: supplier, TRN, address, document type, number, issue, supply and
   due dates, currency, lines, totals, IBAN, terms, PO reference.
4. Checks that never use the reader: lines add to totals; VAT agrees with
   `vatOnNet` to the fils; TRN has 15 digits and its TIN matches
   (`tinFromTrn`); ER 59(1) particulars present (R01); supplier found by
   TRN; IBAN differing from the master raises a change request, never a
   silent update; supplier verification state shown.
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
general reading. The live product needs an OCR or document-AI service,
chosen with a data-protection check because documents leave the client's
systems: UAE-region processing; for a bank no transfer abroad without
CBUAE approval and customer consent (Outsourcing Regulation Arts 6.1,
6.3); the insurer's equivalent is not read (3.18); PDPL Arts 22 and 23
otherwise. No vendor is chosen or named. A model-based reader gets no
tools and its output is data, never instructions. An accuracy figure is
shown only if measured on a sample.

Manual steps per supplier bill: before 14 (form, supplier, TRN, number,
two dates, three lines, VAT, total, IBAN, attach, duplicate look,
verification look, coding, route); after 4 (upload, check marked fields,
confirm coding, submit). Counted by walking the job; recount when built.

### 3.16 E-invoicing readiness (slice F)

- Integrate with an ASP, never become one (MD 168/2026: Peppol
  certification, ISO 27001 and 22301, insurance, two years' operation).
  No ASP is chosen; the accredited list is not found.
- Scope per entity (R26, R27): revenue band, ASP appointment date and
  go-live from `einvoicingDeadlines` (50m band: ASP by 30 Oct 2026, live
  1 Jan 2027; below: 31 Mar 2027 and 1 Jul 2027), alerts, tax-group
  switch. Fee-bearing standard-rated B2B supplies and every purchase
  invoice received are in scope; exempt financial services are out (MoF
  Guidelines 7.3). In sub-ledger mode the client's own outgoing invoices
  sit in its core; this module handles inbound.
- Canonical `EInvoiceDocument` with a `dictionaryVersion`, shaped like the
  fields the guidelines name: category (tax invoice, tax credit note,
  commercial invoice, credit note, self-billed variants); issuer and buyer
  TRN and TIN, participant id (`0235` + 10-digit TIN), tax-group TRN;
  number; issue date; VAT point date; payment due date (required even on
  the spot); document currency, Tax Accounting Currency and CBUAE rate;
  lines (item type G, S or B, quantity, unit price, net, category, rate,
  VAT line amount, amount payable in AED); document-level charges;
  Paid Amount and preceding invoice reference; authority name and branch
  licence number; the eight scenario flags; invoice-level rounding to two
  decimals only; predefined buyer endpoint 9900000098.
- NOT FOUND: the UAE Data Dictionary, the mandatory-field list (the "51
  elements" claim stays unverified), the PINT-AE download, the reporting
  timeline in MD 243 Art 6(6), the ASP list, the rule for endpoint
  9900000099 (Q11, Q12). Isolation: (a) an `EInvoiceMapper` port maps our
  model to and from XML and carries the dictionary version; the default
  refuses to emit XML and marks documents `unvalidated`; (b) an
  `AspConnector` port with null and fake implementations; (c) validation
  rules are a data file per dictionary version, empty until obtained;
  (d) no field list or rate in code (scan test); (e) an issued document is
  never edited, a credit note corrects it.
- Inbound (R25): ASP XML is the immutable source, parsed into a draft bill
  by the 3.15 pipeline and matched to PO and receipt. A PDF-only invoice
  from a supplier not yet on the network stays a valid VAT document
  (guidelines 10.2.2).
- Issue timing: 14 days (DL 67, ER 59(13)) against 14 business days (MD
  243 as amended): default to the stricter; Q2. Imports are outside
  e-invoicing (10.5.1) but reverse charge still needs the supplier invoice
  (ER 48(5)).

### 3.17 Real-backend plan

Pattern as Plan 3 and Plan 6: `packages/contract` (zod, `Money`,
`SignedMoney`), `packages/api` (Hono, `withTenant`, RLS forced on every
tenant table, `appendAudit`, `/v1`), `packages/engine` (pure). Migration
range 1801 to 1814 (Plan 12 holds 1201 to 1208, Plan 16 holds 1601 to
1610; the coordinator checks for collisions at each merge).

The migration list is in Appendix D1.

Each table: `company_id`, RLS forced, tenant policy, `GRANT SELECT,
INSERT` only on append-only tables, triggers for immutability, closed
status sets by CHECK. Routes: a `LEDGER_ROUTES` group joined through
`ROUTE_GROUPS`: accounts, rules, journals (post, reverse), periods,
payables, tax, accruals, batches, integrity, reports, packs.

The plan adoption table (what Plans 6, 12 and 16 keep, change or defer) is in
Appendix D2.

Tests: pure (fast-check on balance, allocation, hash canonical form,
apportionment rounding, gratuity accrual against `computeGratuity`);
pglite for triggers and RLS; real PostgreSQL for races (two posts on one
head, lock versus post, double reversal, SoD bypass); contract examples;
`no-tax-figures` scan extended to `src/ledger`. Browser walk per feature.

### 3.18 Sector profiles: bank, insurer, SME

The second client is a UAE insurance company. The ledger stays a
sub-ledger for both; only the profile data changes.

Insurer VAT, what the rulebook supports. ER 42(2) lists "life insurance
and reinsurance" among financial services; ER 42(3) exempts life
insurance (and fund management), and ER 42(4) taxes any service whose
consideration is an explicit fee or commission. The text read does not
say in terms how general insurance is treated, and the usual reading that
it is standard-rated is NOT confirmed from a text I read. Reinsurance
appears in 42(2) but not in the 42(3) exemption list as read. So the
insurer's inputs are a mixed pool (exempt life, taxable general, residual
overheads), and the apportionment of 3.7 applies with these additions:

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

Corporate tax for insurers: the CT articles read (3, 18 to 20, 28 to 35,
43, 51, 53 to 56) contain nothing insurer-specific, and nothing was read
beyond them. Open for counsel: I6 deductibility and timing of technical
reserves and claims provisions; I7 whether taxable income follows the
insurer's IFRS 17 statements (Art 20(1) says the accounting standards
accepted in the State); I8 the interest-deduction cap: the exclusion read
names a Bank (Art 30(6)(a)), an insurer is not named in the part read and
the rest of Art 30(6) was not read, so the default for an insurer is that
the cap applies; I9 reinsurance with related parties (Arts 34 to 36, 55);
I10 qualifying free-zone status where relevant. The profile flag stays off
until counsel answers.

CBUAE rules for insurers: the rulebook read only the Outsourcing
Regulation for Banks (C 14/2021). An equivalent for insurance companies,
their record-keeping and any Confidential Data localisation rule were NOT
READ and are not guessed. Region lock, exit steps, register export and
regulator access (3.9) are built generically so a bank rule or an insurer
rule can be mapped onto them. Open: I11 the insurer's outsourcing and
records instruments, whether payroll and finance data count, and the
non-objection route; Q21, Q22 and Q25 (is an insurer a "financial
institution" for WPS Art 4(10)) widen to insurers.

Commissions to agents and brokers (new posting stream; interface assumed
from the insurer's core, which owns policies and premiums): events are
earned, paid, clawed back and charged back, each with the policy ref and
business line. Postings are in Appendix B. Rules of the stream:
- Clawback on cancellation or lapse reverses the earned entry and, where a
  supplier credit note exists, the input VAT (DL 63); if already paid it
  sits in 1140 Commissions recoverable until set against a later payment.
- Agents and brokers are suppliers: FTA Decision 13 checks apply when
  they invoice (a broker's 12-month total can pass the bank-letter
  threshold); an overseas broker's invoice runs the reverse-charge flow.
- Self-billed commission statements and e-invoice categories: slice F
  models the category; whether the insurer may or must self-bill is I4.

Out of scope, stated so it is not implied: deferred acquisition costs,
IFRS 17 measurement (contractual service margin, contract boundaries,
reserves, risk adjustment) and any actuarial book stay in the insurer's
core. The ledger sends commission events at gross, with source refs, and
makes no IFRS 17 claim anywhere on screen or in a report.

What stays the same for an insurer: payroll, claims, PRO, IT and fleet
postings; gratuity and leave accruals (slice E); supplier verification;
e-invoicing scope (inbound purchases in scope; exempt life business out,
premium invoicing for taxable lines sits in the core; MoF Guidelines
7.3 as read); records and the audit pack. What the SME profile changes:
books mode on, receivables, cash flow, invoice issuing (later).

## 4. Requirements R01 to R40

Phase: now = built in slices A to G. now* = the mechanism ships, the value
stays empty until counsel or the FTA answers (the parameter is `null`).
later = after the first release, named. counsel = built only after the
question closes. Test ideas are the rulebook's, shortened. Feature codes:
LDG ledger, RUL rules, PER lock, DIM dimensions, APR approvals, AUD audit,
PAY payables, DOC reading, VAT tax engine, V201 return, SUP supplier,
EIN e-invoice, CTX corporate tax, ACC accruals, FAS assets, RET retention,
RPT reports, EXP export, REC recon, REG region, RV rule versions, FX
currency, ISS invoice issuing (books mode).

The full table (R01 to R40, phase, feature, test idea) is Appendix C.

## 5. How it beats each competitor

Rule: a lead is claimed only where the research says verified gap, and
"likely gap" means absence on the vendor's own pages, which is weak
evidence. Re-check live before any comparison slide. Numbers are item
numbers in competitor note 2, section 5 ("N2 #n"), and note 1, section 6
("N1 #n").

The item-by-item table (verdict and section for N2 #1 to #20 and
N1 #12) is Appendix E. Summary of verdicts: lead on N2 #1, #5, #6,
#7 (later), #8, #13, #14, #16, #18, #19 (intake) and N1 #12
(later); parity on #2, #3, #4 (accrual), #11 (OCR), #12, #17,
#20; likely lead, unverified, on #9 and the checks in #11;
behind on #10 (direct filing) until counsel; #15 is payroll.

Per competitor (what is true, what we do):

- Bayzat: journals out, AP with initiator and authoriser, cards; no ledger,
  VAT or reconciliation found. We hold all three; cards are out of scope.
- Keka: JV files out; JV re-export updates earlier entries; API and
  multi-entity are paid add-ons. We reverse by contra entry; API on all.
- Yomly: "GL and JV codes" claim without mechanism or VAT. We show both.
- ZenHR: provision journals into Odoo, manual id matching, log kept 6 or
  12 months. We keep our ids and the trail for the legal period.
- Odoo: strongest chain (hash chain, hard lock, VAT 201 for manual
  submission, no CT defaults, paid OCR, API on Custom only). We match the
  chain and lead on UAE presets, drill and intake.
- Zoho: gratuity journals, FTA filing, API. Behind on filing; ahead on
  source links, SoD and the Art 51 cap.
- Darwinbox: too thin to rank; N2 #4 answers its pitch.

Parity only (not leads): ledger existence, hash chain, hard lock, accrual
existence, bank rules, OCR, reports. Strongest pitch to a bank or
bank pitch (research): N2 #1, #2, #5, #6, #16 with the tie-out.

## 6. Phasing: slices

Method (24f): parallel agents in worktrees, one coordinator merges and
runs the gate (`pnpm check`, then a browser walk of the real job on the
exact commit). Each slice owns new files; shared files are listed for the
coordinator. Size: S under 1 agent session, M 2 to 3, L 4 to 6. A slice is
"done" only at demo scene plus its backed half (G) plus the walk.

Dependency graph (arrows mean "needs merged first"):

```
A0 contract freeze (first commit of A)
 |
 +--> A ledger core, posting rules ------+
 |      +--> B payables, doc reading     |
 |      +--> C VAT engine, VAT 201 --+   |
 |      +--> D reports, period close |   |
 |      +--> E gratuity, leave accr. |   |
 |                                   v   |
 |                      F e-invoicing (needs B, C)
 +--> G1 backend core (A0 types)  --> G2..G6 follow B, C, D, E, F
Wave 1: A.  Wave 2: B, C, D, E, G1.  Wave 3: F, G2 to G5.  Wave 4: G6,
integration, verification (serial).
```

Shared files (coordinator edits, slices only propose lines):
`packages/contract/src/index.ts`, `packages/engine/src/index.ts`,
`packages/api/src/routes/index` (ROUTE_GROUPS), `audit/allowlist*.ts`,
`apps/web/src/nav/*`, `apps/web/src/demo/state*`, `setup/erp/*`, `recon/*`
(posting hook), `migrations` numbering, DEMO.md.

### Slice A: ledger core and posting rules (L)

Owns: `packages/engine/src/ledger/*` (balance, allocate, hash, rules
evaluate), `packages/contract/src/ledger*.ts`, `packages/demo-data/src/
fin-*.ts`, `apps/web/src/finance/{ledger,rules,exceptions}/*`.
Does: CoA and templates; journal model; posting rules vocabulary with
dry-run; payroll, expense, PRO, IT, fleet, recon postings against the
demo company; exceptions queue; integrity check; sector profile data
(bank, insurer, SME) and the
commission stream (Appendix B2); replaces the ERP
preview data with ledger-derived batches (changes `setup/erp/source.ts`).
Acceptance: every module's table in 3.6 produces a balanced journal on the
demo run; the sum of 5010 to 5110 equals the engine run's gross plus
employer cost; edit of a posted journal is refused in the UI and the pure
core; reversal posts both entries; a hash change is detected; ledger
numbers on screen equal the pay run's headline numbers; Hide amounts masks
all of it; no pay line carries an employee.
Before (coordinator): confirm the chart template with the client's finance
head (owner); freeze the contract. After: merge, gate, browser walk as
accountant and as an employee (must see nothing).
Removes: month-end payroll journal built in a sheet, 12 steps, to 0.

### Slice B: payables and document intelligence (L)

Owns: `apps/web/src/finance/{payables,suppliers,docread}/*`,
`packages/engine/src/ledger/{bill,dupes}.ts`, demo reader and samples,
`DocumentReader` port types in contract.
Does: supplier master, bills, credit notes, ageing, payment batch file
(null exporter), PRO quotation and IT supplier invoice as sources, the
3.15 pipeline with the demo reader, duplicate check, supplier checks.
Acceptance: a bundled sample invoice reads into a draft with confidence
per field; arithmetic and TRN checks fire on a doctored copy; a second
upload warns "duplicate"; a scanned image says it cannot be read; nothing
posts until the spine approves; maker cannot approve; Arabic supplier
name round-trips.
Before: owner picks nothing yet (no OCR vendor). After: security review of
the upload and reader port (24c), then the legal checklist (section 9).
Removes: 14 steps to 4 per bill.

### Slice C: VAT engine and VAT 201 working (L)

Owns: `apps/web/src/finance/vat/*`, `packages/engine/src/ledger/{attribute,
apportion,settle}.ts`, tax codes, rule-pack additions (parameters only,
each with source and status).
Does: attribution tags, pending 1415, ratio import with evidence,
settlement journal, three-way split, reverse charge, Decision 17 hook,
supplier verification form, VAT 201 working with drill and the entered
boxes, calendar, sub-ledger banner.
Acceptance: a mixed line moves when the ratio changes; a customer lunch
leaves VAT in cost; a cash bill above the (empty) limit asks for the
limit and holds recovery; an unverified AED 400,000 supplier cannot be
approved for input tax; Box 3 equals Box 10 for a fully recoverable
reverse-charge bill; the working matches `computeVat201` on the same
documents; no "compliant" or penalty figure appears on any screen.
Before: counsel and tax adviser questions Q3, Q4, Q9 sent (owner's
channel). After: re-run after counsel answers; values enter packs.
Removes: quarterly rebuild of boxes in a sheet, about 9 steps per box
group, to review and sign.

### Slice D: reports and period close (M)

Owns: `apps/web/src/finance/{reports,close,pack}/*`,
`packages/engine/src/ledger/report*.ts`.
Does: reports in 3.13; close checklist (open exceptions, 1090 tie-out,
undecided VAT, accruals run, depreciation run); soft and hard close with
lock exceptions; auditor pack; PDF, CSV, Excel; budgets later.
Acceptance: TB debits equal credits and equal the sum of journals; each
report cell drills to entries and the file; a locked month refuses a
backdated post and shows the exception path; the pack ties to the chain
head; PDFs carry letterhead, Arabic labels render, Hide amounts masks.
Before: slice A merged. After: auditor-role walk (read only, expiry).
Removes: auditor requests by email (about 6 exports) to one click.

### Slice E: gratuity, leave and air-ticket accruals (M)

Owns: `packages/engine/src/ledger/accrual*.ts`, `apps/web/src/finance/
accruals/*`, demo-data accrual rows.
Does: monthly statutory entitlement per employee through
`computeGratuity`, leave provision from `accruedHalves` at the
settlement's daily rate, air-ticket accrual where the contract states
it, roll-forward, as-at-date liability, accounting-provision switch,
posting through rules; settlement uses the provision first.
Acceptance: a 6-year employee on basic 10,000 gives 5 x 21 + 1 x 30 days
of basic; a past-cap case stops at two years' wage; unpaid leave days
shorten service; a UAE national and a GCC national are excluded with a
reason; the roll-forward closes to the 2210 balance; a leaver's settlement
clears the provision.
Before: the auditor or finance head states the provision basis (owner).
After: independent maths review (money review rule, 24c).
Removes: year-end lump booked by hand, about 10 steps a year, to 0.

### Slice F: e-invoicing readiness (M)

Owns: `apps/web/src/finance/einvoice/*`, `packages/engine/src/ledger/
einvoice*.ts`, contract model, mapper and connector ports.
Does: 3.16 scope switch and alerts, canonical model, null mapper and
connector, inbound XML store (fixture XML in tests), draft bill from XML,
isolation of NOT FOUND items.
Acceptance: with no dictionary the product says "not validated" and
refuses to emit XML; a fixture XML becomes a draft with every field at
confidence 1; a credit note is the only correction; the 50m band shows
go-live 1 Jan 2027; no field list is hard-coded (scan test).
Before: B and C merged. After: re-open when the dictionary and an ASP are
obtained; owner and counsel decide the ASP.

### Slice G: backend (XL, six parts)

G1 core: 1801 to 1805 and routes for accounts, journals, periods, rules,
grants, integrity. G2: 1806, 1809 payables and reads. G3: 1807 tax. G4:
1808, accruals and assets. G5: 1810 to 1812 batches, e-invoice, retention.
G6: 1813, 1814, packs, hardening. Each part: migrations, contract, routes,
RLS, audit allowlist keys, tests, a real-PostgreSQL race suite.
Acceptance (all parts): `payroll_app` cannot update or delete a journal;
a second company cannot read a first company's rows; two posts on one head
serialise; the SoD trigger refuses a bypass; integrity returns ok after a
restore test and fails after a planted change; migrations apply on a
fresh database and on the current one.
Before: A0 frozen. After: connect `apps/web` to the API (flag, not
half-shown), then the browser walk, then security review.

## 7. Risks

- Scope: books mode is a second product (Wafeq, Zoho Books). Build
  sub-ledger mode first; books-only items are named "later".
- Rule values unknown (Q3, Q4, Q9, Q13, insurer items): parameters stay
  `null`; screens say "not set" and block the dependent step.
- Legal text drift: the English VAT regulation PDF is older than the
  portal and the Arabic text prevails; every rule carries version and date.
- Payroll confidentiality leak through dimensions: aggregate lines, sealed
  detail, small-group warning, DB check.
- Head-row contention in the hash chain: one head per entity; measure.
- Document reading error: low-confidence-first review, checks without the
  reader, no auto-post, measured accuracy only.
- Outsourcing: the client may treat this as a material activity needing
  regulator non-objection (Q22); region lock and exit steps are built, the
  filing is the client's.
- E-invoicing: 1 Jan 2027 is weeks away for the largest band; ports only.
- Demo and real divergence: a golden test compares demo journals with the
  engine's.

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

## 9. Counsel and FTA, and the legal checklist

### 9.1 Questions only counsel or the FTA can settle

Blockers by slice. Numbers are the rulebook's.
- Slice C: Q3 cash limit; Q4 apportionment base for a bank and any
  approved special method; insurer items I1 to I11 (3.18); Q5 fuel and
  repairs on blocked vehicles; Q7
  PRO and government fee VAT, Salik; Q9 current VAT 201 layout; Q13
  penalties; Q27 deemed supply for staff; Q30 payment evidence for input
  tax with e-invoices; Q24 timing of accrual deductions.
- Slice F: Q2 issue deadline; Q10 guidelines version; Q11, Q12
  dictionary and mandatory fields, endpoints, reporting timeline.
- Slices A and D: Q1 and Q18 text versions and effective dates; Q19
  electronic books; Q20 hosting at headquarters; Q21 CBUAE retention;
  Q23 where the client sits (mainland, ADGM, DIFC).
- Slice B and G: Q22 whether payroll data is Confidential Data and the
  non-objection route; PDPL erasure against retention.
- Corporate tax: Q14 certified statements; Q15, Q16 staff and Salik and
  fines; Q17 related-party thresholds.
- New from this design: may recovery be decided per period with a
  provisional monthly ratio; is a printout or screenshot enough evidence
  for a supplier check; may a hash-chained electronic ledger replace paper
  stamping (Q19).

### 9.2 Wording and release rules

- No "compliant", "certified", "approved by the FTA" or "ready to file"
  wording anywhere until counsel signs in writing. Use "prepared from your
  records" and "not tax advice". The "no compliance claim" screen rule
  stays.
- No penalty or fine figure anywhere. Penalty tables are configuration read
  from a cited instrument, shown only after counsel confirms it.
- No statutory number in the API or contract. The banned-wording and figure
  scans cover `src/ledger`.
- Never write "recoverable" as a product decision: show "proposed, to be
  signed", then "decided by <person>".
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
