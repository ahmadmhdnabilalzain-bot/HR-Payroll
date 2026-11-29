# Finance and bookkeeping specification: appendix

Companion to `2026-11-29-finance-bookkeeping.md` (the spec). Split out only
to keep the spec readable; nothing here is optional. Revised after the
independent review (`2026-11-29-finance-review.md`); the spec's section
"Changes since review" maps each finding to its edit.

Mode key used below. S = sub-ledger mode (bank, insurer), B = books mode
(SME, later). "Both" = in both modes.

## Appendix A. Chart of accounts, typed

Each account has a type (asset, liability, equity, income, expense), a
normal side (Dr or Cr), a class (normal, `pay-confidential`, `tax`,
`clearing`) and the modes it is active in. Balances are signed: debit
minus credit, held as `LedgerMoney` (spec 3.3). A balance on the side
opposite to the normal side is shown with its sign, never hidden.
The pay-confidential accounts are exactly these, and the database check on
`employee_id` and the masking rule (spec 3.3, 3.9) read this one list: 1110,
1130, 2110, 2115, 2150, 2210, 2220, 2230, 5010, 5020, 5030, 5040, 5090,
5110, 5210, 5220, 5230. Social security payable (2140) and reimbursements
(2130) are run totals and are not in it.
Account names must not contain "recoverable", "filing-ready", "compliant"
or "certified" (the banned-wording scan reads names, spec 3.17).

Assets (normal side Dr unless stated):
- 1010 Bank (B only). Cash and bank are held by the client's core in S.
- 1090 Payments released, not yet cleared. Type asset, normal side Cr, class
  `clearing`, Both. A contra-cash item. Presentation: in B it is deducted
  from 1010 under "cash and bank"; in S it is its own line "Payments
  released, not cleared". Sign: a credit balance is expected and is shown
  as a negative asset; a debit balance is an exception that blocks the
  month-end control.
- 1095 Settlement control, client GL (S only). Type asset, normal side Cr,
  class `clearing`. Stands in for the bank in S: the client's GL holds the
  cash. Each `gl_batch` states the amount the client must clear against
  it; the balance equals the acknowledged total (spec 3.14).
- 1110 Staff loans and advances (class `pay-confidential`).
- 1120 Prepayments.
- 1130 Fines and charges to recover from staff (class `pay-confidential`).
- 1140 Commissions to recover (insurer profile only).
- 1150 Intercompany receivable, one per counterpart entity (Both).
- 1160 Disposal proceeds receivable.
- 1210 IT equipment, cost; 1215 IT equipment, accumulated depreciation
  (normal side Cr, contra); 1220 Vehicles, cost; 1225 Vehicles,
  accumulated depreciation (Cr, contra).
- 1410 Input VAT, decided (B only; never used in S, spec 3.7).
- 1415 Input VAT, held pending (Both). In S nothing moves it out; the
  client's tax team decides outside this product.
- 1420 Reverse-charge input (B only).

Liabilities (normal side Cr):
- 2010 Trade payables; 2020 Accrued expenses.
- 2110 Salaries payable, salary file (class `pay-confidential`); 2115 Net
  pay held (same class); 2130 Reimbursements payable; 2140 Social security
  payable; 2150 Other deductions payable (`pay-confidential`).
- 2210 Gratuity provision; 2220 Leave provision; 2230 Air-ticket provision
  (all `pay-confidential`).
- 2310 Output VAT; 2320 Reverse-charge output VAT; 2330 VAT payable to the
  FTA (B only).
- 2410 Intercompany payable, one per counterpart entity (Both).
- 2610 Commissions payable (insurer profile only, Appendix B2).

Income and gains: 4910 Gain on disposal of assets (Both).

Expenses (normal side Dr):
- 5010 Salaries; 5020 Housing and transport; 5030 Other allowances; 5040
  Overtime; 5090 Other pay; 5110 Employer social security (all
  `pay-confidential`); 5210 Gratuity; 5220 Leave; 5230 Air tickets (same
  class); 5310 Medical insurance; 5410 Visa and ID costs; 5420
  Recruitment; 5430 Training.
- 6110 IT equipment expensed; 6120 Software; 6130 Depreciation; 6140 Loss on
  disposal of assets; 6210 Fuel; 6220 Salik and tolls; 6230 Traffic fines
  (non-deductible); 6240 Vehicle insurance; 6310 Bank charges; 6410
  Government and PRO fees; 6420 Professional and agent fees; 6510
  Entertainment (non-staff); 6990 Exchange differences.
- Insurer profile only: 6710 Commission expense (by business line); 6720
  Broker fees; 6730 Commission clawbacks.

SME books template adds 1310 receivables, 3xxx equity, 4xxx income, 8010 tax
expense. No other equity or other-comprehensive-income account exists; a
client that books IAS 19 remeasurements maps them in its own GL.

Codes 5010 to 5090 and 2110, 2115 keep the demo preview's codes. The demo
preview (`packages/demo-data/src/wpe-erp.ts`, code 2120 "Staff loans
receivable" typed liability, 2125, 2190) is replaced by this chart; staff
loans are an asset (1110).

## Appendix B. Posting tables

Every posting is automatic from an already-signed source event and names the
rule version that made it (spec 3.1). Each row is a rule record. Lines of
class `pay-confidential` are aggregated; the employee appears only in the
sealed detail (spec 3.3). Rows marked B post only in books mode.

Payroll. The pay run is approved as Plan 3 built it: owner role, MFA
session, not the person who created it (`approvePayRun`; unchanged). The
journal posts from that event. The salary-file release is a separate step by
a holder of the `release` grant, recorded in `payroll_releases`; `pay_runs`
is not changed. A correction run (`pay_runs.kind = 'correction'`, Plan 11)
posts as its own source type `pay-run-correction`, the run's own delta,
linked to the run it corrects.

| Event | Dr | Cr |
| --- | --- | --- |
| Run approved | 5010-5090 by dim | 2110 net in file |
| | 5110 employer social | 2115 net held |
| | | 2140 social security |
| | | 1110 loan instalments |
| | | 1130 fines recovered |
| | | 2150 other deductions |
| Salary file released | 2110 | 1090 |
| Statement line matched (B) | 1090 | 1010 |
| Statement line matched (S) | 1090 | 1095 |
| Settlement paid | 2210, 2220; 5210/5220 | 2110 |

2110 holds the salary-file net (the SIF net where WPS applies). The payslip
net also includes reimbursements, which Plan 6 pays with the run but outside
the file; they stay in 2130 and clear 2130 to 1090 on their own line. So
the 1090 control ties to the files and reimbursement payments released, not
to the payslip net.

A leaver's settlement is one person by nature. It posts inside the month
aggregate to the control accounts (2210, 2220, 2110) with the person only in
the sealed detail, or is sealed whole when the group is below the roll-up
size (spec 3.3). Loans (1110) and fines (1130) are control accounts; the
employee balance lives in the sealed detail, never as a line dimension.

Expenses (claim approved, then reimbursed with the run or separately):

| Event | Dr | Cr |
| --- | --- | --- |
| Claim approved, receipt with TRN and VAT | expense net; 1415 VAT | 2130 |
| Receipt with VAT but no TRN | expense net; 1415 VAT, flagged | 2130 |
| Per diem and mileage (no VAT) | expense | 2130 |
| Paid with the run, outside the file | 2130 | 1090 |
| Paid separately | 2130 | 1090 |

PRO and government fees (agent quotation signed off, then invoice):

| Event | Dr | Cr |
| --- | --- | --- |
| Advance after quotation sign-off | 1120 | 1090 |
| Agent invoice: fee + VAT | 6420; 1415 | 2010 |
| Government fees at cost | 6410; VAT as shown, if any, to 1415 | 2010 |
| Advance applied | 2010 | 1120 |
| Fee recharged to the employee | 1110 | 6410 |

The government-fee line carries the tax code `undetermined` until a person
chooses a treatment (Q7 is open; the rulebook says never infer it). The
posting rule takes a treatment selector with no default; the line exports in
the tax analysis as "undetermined" and, in B, blocks the input-tax decision.

IT purchases and depreciation:

| Event | Dr | Cr |
| --- | --- | --- |
| Bill posted, capitalised | 1210; 1415 | 2010 |
| Bill posted, expensed | 6110; 1415 | 2010 |
| Software subscription, annual | 1120 or 6120; 1415 | 2010 |
| Month end | 6130 | 1215 |
| Disposal, loss | 1215, 1160 (proceeds), 6140 (loss) | 1210 |
| Disposal, gain | 1215, 1160 (proceeds) | 1210, 4910 |

Disposal proceeds go to 1160 (cleared against the settlement control in S,
the bank in B). VAT on a taxable disposal is output VAT: in B it posts to
2310; in S it is a line in the tax analysis only (output VAT is not held in
S).

Fleet charges (assumed interface; fleet not started):

| Event | Dr | Cr |
| --- | --- | --- |
| Traffic fine received | 6230 (no VAT, R38) | 2010 or 2020 |
| Fine recovery signed off | 1130 | 6230 |
| Recovered through payroll | (payroll line) | 1130 |
| Salik and parking | 6220; 1415 if VAT shown | 2010 |
| Fuel, repairs, insurance | 6210/6240; 1415 | 2010 |

Fine recovery is a flagged proposal for HR; nothing is deducted without
sign-off; counsel confirms recovery from pay (LEDGER 24a). CT effect of a
recovered fine: Q16.

Reconciliation. Resolution kinds are those in `recon-match.ts`
(`ResolutionKind`, all nine). Each has a row or a stated "no entry".

| Resolution | Dr | Cr |
| --- | --- | --- |
| `bank-charge`, a bank charge | 6310; 1415 if VAT shown | 1010 (B), 1095 (S) |
| `bank-fee`, accepted as a fee | 6310; 1415 if VAT shown | 1010 (B), 1095 (S) |
| `manual`, matched by hand | as a match (1090) | 1010 (B), 1095 (S) |
| Returned payment (credit back) | 1010 (B), 1095 (S) | 1090 |
| `hold`, pay held after a return | 1090 | 2115 |
| `reissue`, re-issue in the next file | 2115 | 2110 |
| `not-payroll` | no entry; goes to finance | |
| `carry`, `raised`, `ignore-duplicate` | no entry; item stays open | |

A fee row posts only the fee amount, from the statement line, never by
itself; the payment it came with posts separately as a match against 1090.
`manual` posts the matched amount like an automatic match and is flagged
"matched by hand"; a difference needs its own resolution. Bank charges with
VAT need the bank's tax invoice attached, else the VAT is held in 1415 and
flagged `no-tax-invoice` (books mode leaves it in cost at settlement).

Intercompany (spec 3.5). The charging entity posts Dr 1150 (counterpart),
Cr the recovery in its expense accounts; the receiving entity posts Dr
expense, Cr 2410 (counterpart). Two journals, one `ic_pair_id`. Eliminated
in consolidated reports.

## Appendix B2. Insurer additions (sector profile `insurer`)

Accounts: 1140 Commissions to recover; 2610 Commissions payable; 6710
Commission expense (by business line); 6720 Broker fees; 6730 Commission
clawbacks. Events come from the insurer's core (assumed interface). The
stream is gated to the insurer profile: a bank never sees these accounts,
the `business_line` dimension or the screens (spec 3.18).

| Event | Dr | Cr |
| --- | --- | --- |
| Commission earned | 6710; 1415 if VAT shown | 2610 |
| Commission paid | 2610 | 1090 |
| Clawback, not yet paid | 2610 | 6710; 1415 (S) or 1410 (B), DL 63 |
| Clawback, already paid | 1140 | 6710; VAT as above, if a credit note |
| Charged back after payment | 1140 | 6710 |
| Set against a later payment | 2610 | 1140 |
| Overseas broker, no UAE VAT | 6720 | 2610 |

For clawback "not yet paid": the VAT credit goes to 1415 while it is held;
in B, if the VAT was already moved to 1410, the credit goes to 1410. For
"already paid": VAT follows the supplier credit note when one exists
(DL 63), else none. The overseas-broker row posts the net in AED; the
reverse-charge lines (1420, 2320) post in B only. In S they appear in the
tax analysis (tax code RC) and no box is computed. No deferred acquisition
cost account exists in this ledger (spec 3.18).

## Appendix C. Requirements R01 to R40

Phase: now = built in the slices named in the spec. now* = the mechanism
ships, the value stays empty until counsel or the FTA answers. books* =
books mode only, and the value stays empty until counsel answers. books =
books mode only, later. later = after the first release. counsel = built
only after the question closes. flag = recorded and shown, not computed.
not built = removed from this scope. Test ideas are the rulebook's,
shortened.

| ID | Phase | Feature | Test idea |
| --- | --- | --- | --- |
| R01 | now in; later out | PAY, EIN, ISS | missing field: flag |
| R02 | now (inbound) | PAY | simplified, 10,001 to registrant: flag |
| R03 | later* | ISS, EIN | supply +15 days uninvoiced: flag |
| R04 | now | LDG | gap report empty; delete fails |
| R05 | now | FX | USD bill: AED = rate x amount |
| R06 | now | LDG, VAT | 3 lines of 0.005 VAT: one rounding |
| R07 | now | PAY | edit posted: refused, reversal offered |
| R08 | later | VAT | unpaid at 6 months + 1 day: listed |
| R09 | now (tax date) | VAT | deposit before delivery: tax date set |
| R10 | now (record); books (box) | VAT | SaaS bill: RC line in the analysis |
| R11 | counsel | ISS | missing ER 31 tick: standard rate |
| R12 | later | ISS | fee 100 + 5; interest no VAT |
| R13 | books | VAT | non-resident cost: equivalent tag |
| R14 | books | VAT | mixed line follows ratio change |
| R15 | books* | V201 | ratio rounds to whole percent |
| R16 | flag now; books | VAT | unpaid due + 6 months: listed |
| R17 | flag now; books* | PAY, VAT | cash above limit: flagged |
| R18 | now (flag in S) | SUP | AED 400,000 supplier: bank letter |
| R19 | books | VAT | customer lunch: VAT in cost |
| R20 | books* | VAT | cash mobile allowance: blocked |
| R21 | later | FAS | AED 5m asset: schedule created |
| R22 | books | V201 | period end + 28 days alert |
| R23 | books | V201 | intra-group charge not in Box 1 |
| R24 | counsel | VAT | zone supplier: category per config |
| R25 | now* | EIN | no ASP: refused, reason shown |
| R26 | later | EIN | mixed invoice: lines split |
| R27 | flag only, not computed | EIN | scope flag shows; no date computed |
| R28 | books | RET | delete at year 4: refused |
| R29 | now (design standard) | DOC | scan missing a page: rejected |
| R30 | now | LDG, PER | edit posted: refused |
| R31 | now | RPT | bilingual export; translation slot |
| R32 | now (net of VAT) | CTX | fine posted: added back in full |
| R33 | later | CTX | related party: listed |
| R34 | now | CTX | year end 31 Dec: due 30 Sep |
| R35 | not built | REG | hosting region is a deployment property |
| R36 | later | payroll | bank entity: no WPS file |
| R37 | now | ACC | 6 years, basic 10,000: 5 x 21 + 1 x 30 |
| R38 | now | RUL, CTX | traffic fine: no VAT, add-back |
| R39 | now | APR | payroll clerk cannot see IBAN |
| R40 | now | RV | rule edit bumps version |

Notes. R28, R29, R30, R31 (the Commercial Transactions Law and Decision
4/2026 duties) are the record-keeper's duties. The ledger is designed to the
same standard so it can be tested, but in sub-ledger mode the record duty
stays with the client; it is ours only in books mode (review F4). R29 stays
as an intake check on uploaded bills because it is cheap and the scan must
be whole to be evidence. R35: hosting region is a deployment property and
nothing in this module enforces it; the outsourcing register entry states
the region as declared by the operator (spec 3.9). R36 belongs to the
payroll module (Resolution 340 excludes banks; Q25); the ledger only carries
the entity flag, and the profile flag hides WPS words and files (LEDGER 24l).

## Appendix D1. Migrations 1800 to 1814 (finance), with owners

Finance owns 1800 to 1814 and asks the coordinator to reserve 1815 to 1819.
No HEAD file and none of the eight `api-plan-*` branches uses 1800 to 1819.
Slice in brackets. Plan and tenant-configuration numbers are in D2.

| Migration | Content |
| --- | --- |
| 1800 | A0: approval spine generalised (spec 3.11); no tables |
| 1801 | A0: ledger_entities, ledger_accounts, ledger_ext_map, |
| | ledger_dimension_values (business line). No `ledger_settings` |
| | table: settings live in tenant configuration's module store |
| | (see "A0 as built", spec section 6) |
| 1802 | A0: tax_codes (typed, with `undetermined`, `import`) |
| 1803 | A1a: journal_series, journals, journal_lines, journal_detail, |
| | journal_drafts, journal_files, ledger_heads, triggers, seal |
| 1804 | A1a: ledger_periods, lock_exceptions |
| 1805 | A1a: finance_grants, finance_actions (SoD log) |
| 1806 | A1b: posting_rules, posting_rule_versions, posting_events, |
| | posting_exceptions, payroll_postings, payroll_releases, |
| | cost_allocations |
| 1807 | A1b: gl_batches, gl_batch_lines, gl_acks |
| 1808 | B: supplier_verifications, bill_line_tax, bill_postings |
| 1809 | B: document_reads, field_reviews; `files.page_count`; |
| | `files_mime_check` final list (pdf, png, jpeg, csv, zip, xml) |
| 1810 | E: assets, asset_depreciation, prepayments, accrual_runs |
| 1811 | books mode, later: vat_attributions, tax_decisions, vat_ratios, |
| | vat_other_input; `vat_documents.source` gains `ledger-bill`; |
| | `tax_codes.plan12_category_id` (nullable link) |
| 1812 | books mode, later: retention_classes, legal_holds, purge_requests |
| 1813 | B: fx_rates (rate, date, evidence) |
| 1814 | D: pack_runs |

Dropped from the first list: `vat_returns` (Plan 12 owns it),
`einvoice_inbound`, `outbound_drafts`, `asp_events` (Plan 12 owns
`einvoices`), `suppliers`, `bills`, `bill_lines`, `bill_files` (Plan 16),
`budgets` (Plan 16, 1606), `auditor grants` (a grant, spec 3.11); `acks`
is renamed `gl_acks`.

Merge-order rule. Numbers run in numeric order and an applied file is
skipped (`db/migrate.ts`). 1104 (Plan 11) changes the same approval
constraints as 1800; 1800 drops them by name with `IF EXISTS` and sets the
final shape, so it is correct in either order, but 1104 must not be applied
after 1800 on a deployed database. `files_mime_check`: 070, then 1105
(csv, zip), then 1809. 1809 lists the union (pdf, png, jpeg, csv, zip,
xml) and a test pins it; the same rule applies: 1105 must be merged before
1809 is applied, because a later-arriving 1105 would be applied after 1809
and re-narrow the list (applied files are skipped, unapplied ones run in
numeric order). The coordinator checks the order at each merge.

## Appendix D2. Plan adoption and table ownership

Every table and every planned migration has one owner. Plan 12 is adopted
as built; Plan 16 is amended in text, then built inside slice B. The numbers
come from the branch
survey in `2026-11-29-finance-revision-notes.md` (section 1).

Plan 6 (HEAD, built): approvals and expenses. Adopted. Plan 6 owns
`approval_chains`, `approval_requests` and steps; 1800 (finance A0) owns
their final constraint shape; Plan 11 1104 widened them first.

Plan 11 (`api-plan-11`, built, unmerged): owns pay-run corrections
(`pay_runs.kind`), evidence, `report_*` tables and the first widening of
`files`. Finance does not reuse `report_definitions` or `report_exports`;
finance report exports are `pack_runs` (1814).

Plan 12 (`api-plan-12`, built, unmerged; the spec's "not built" held for
this branch only). Adopted as built, not superseded:
- `tax_profiles`, `tax_categories` (1201): the VAT category list of the
  owner's VAT module. Finance `tax_codes` (1802) is the ledger's own table
  because its treatments (`undetermined`, `import`) are not in the Plan 12
  CHECK; migration 1811 (books mode) adds a nullable `plan12_category_id`
  link. One table per concept: `tax_categories` for the VAT register,
  `tax_codes` for ledger lines.
- `vat_documents` (1202), `employee_expense_vat` (1203), `vat_returns`
  (1204), `ct_worksheets` (1205): owned by Plan 12. In S profiles the VAT
  return module is hidden by configuration (spec 3.7); in B the ledger
  feeds it. A ledger bill links to one `vat_documents` row through
  `bill_postings`; `vat_documents.source` gains `ledger-bill` by an
  amendment owned by 1811 (slice C2, books mode).
- `einvoicing_readiness`, `einvoices`, `einvoice_sends`, `einvoice_cursor`
  (1206 to 1208): owned by Plan 12. Inbound XML becomes a draft bill through
  Plan 12's match, then the 3.15 pipeline (slice B).
- Plan 12 F8 to F10 ports: adopted; slice F covers scope alerts and the
  dictionary file only.

Plan 16 (plan text only, no branch). Amended, then built inside finance
slice B; tables keep Plan 16's names and numbers:
- 1601 `finance_settings`, `suppliers` (bank details sealed): kept. Finance
  keeps no settings table of its own (A0 as built, spec section 6): its
  settings are the module fragment in tenant configuration's store.
- 1602 purchasing (`purchase_orders`, `po_lines`, `goods_receipts`,
  `goods_receipt_lines`, `finance_sequences`): kept; needed for "matched to
  PO and receipt" (spec 3.15).
- 1603 `bills`, `bill_lines`, `bill_attachments`: kept. Finance adds child
  tables only (`bill_line_tax`, `bill_postings`, 1808) and never alters
  these.
- 1604 `payment_batches`, `payment_batch_items`, `payment_files`: kept
  (file batches only, null exporter).
- 1606 `budgets`, `budget_alerts`: kept, built later (slice D, later).
- 1610 `account_mappings`, accounting exports: kept as the SME adapter port.
- 1605 (clients, projects, time entries), 1607 (invoices), 1608 (trips),
  1609 (cards): deferred, Plan 16's, books mode or out of this module.
Plan 16 route ids use the group `FINANCE_ROUTES`; finance uses
`LEDGER_ROUTES` with ids beginning `ledger`; the coordinator checks both
against `ROUTES` for duplicate ids at each merge.

Tenant configuration (spec 2001 to 2012, not built): owns `tenant_profile`
(sector; finance never adds a sector column), module settings, pack
reviews, `tenant_role_grants` (2007; role-level grant names that modules
register). Finance registers its nine grant names there. `finance_grants`
(1805) holds the per-user, per-entity assignment with expiry and a
maker-checker. The shape of `tenant_role_grants` is not given in that
spec, so "no overlap" is a design intent to confirm when 2007 is written. Branch
and cost-centre tables and the
employee assignment with effective dates are a prerequisite owned by tenant
configuration; no number is assigned (2011 and 2012 are reserved there for
other follow-ups; that spec lists 2013 to 2019 as free, so 2013 is
suggested, and its migration list must be amended). Finance holds no branch or
cost-centre column.

Plans 10, 13, 14, 17: no finance table. Plan 17 adds
`employees.import_batch_id`; Plan 11 and 17 touch `employees` and
`pay_runs`, so those migrations are shared files for the coordinator.

## Appendix E. Competitor items

Rule: "lead" only where the research says verified gap, and the vendor is
named. "Likely gap" is absence on the vendor pages, weak evidence. Those
items are "to be shown, not claimed" (unverified), or parity where the
vendor does it. Re-check live before any comparison slide. N2 = competitor
note 2 section 5; N1 = note 1 section 6.

| Item | Evidence | Verdict | Where |
| --- | --- | --- | --- |
| N2 #1 maker not checker; close, release | likely gap | unverified | 3.11 |
| N2 #2 immutable, integrity | Odoo parity | parity | 3.3 |
| N2 #3 hard lock, exceptions | Odoo parity | parity | 3.3 |
| N2 #4 gratuity per Art 51 | verified vs Odoo only | lead vs Odoo only | 3.4 |
| N2 #5 payment to statement | likely gap | unverified | 3.10 |
| N2 #6 split allocation | likely gap | unverified | 3.5 |
| N2 #7 intercompany | likely gap | unverified, later | 3.5 |
| N2 #8 API on all plans | verified gap, 4 vendors | lead vs those four | 3.14 |
| N2 #9 VAT 201 drill-down | verified vs Odoo | books mode, later | 3.7 |
| N2 #10 direct filing | Zoho has it | behind, until counsel | 3.7 |
| N2 #11 OCR, TRN, duplicates | OCR exists | parity; checks unverified | 3.15 |
| N2 #12 bank rules, batch | Wafeq has rules | parity | 3.10 |
| N2 #13 CT tags preset | verified vs Odoo only | lead vs Odoo only | 3.8 |
| N2 #14 leave, ticket accrual | likely gap | unverified | 3.4 |
| N2 #15 wage rules | likely gap | payroll module, not here | none |
| N2 #16 audit pack | likely gap | unverified | 3.12 |
| N2 #17 anomaly flags | Wafeq claim | parity, unverified | 3.15 |
| N2 #18 VAT split on claims | likely gap | unverified | 3.7 |
| N2 #19 e-invoice intake | Zoho, Wafeq claim ASP | unverified | 3.16 |
| N2 #20 core reports | unverified | parity target | 3.13 |
| N1 #12 budget at approval | likely gap | unverified, later | 3.11 |

N2 #8 is a lead against the four vendors the note names, not against Zoho
Books. N2 #19 is not a lead until a data dictionary is read and the reader
is validated against it.

## Appendix F. Tenant settings this module adds (LEDGER 24m)

Each setting is a field of the finance module fragment
(`packages/contract/src/modules/finance.ts`, per the tenant-configuration
spec 3.6), carried in the tenant pack and applied through the module's own
`applySettings` hook, never by writing tables from a pack. Scope: C company,
E entity. "Pack" = exported and re-applied with the pack.

| Setting | Scope | Default | Changed by | Pack |
| --- | --- | --- | --- | --- |
| mode (`sub-ledger`, `books`) | E | S for bank, insurer | owner | yes |
| chartTemplate | C | per sector | accountant | yes |
| accounts and ext_map | E | ext blank | accountant | yes |
| fiscalYearStart | E | none (set) | finance head | yes |
| vatTaxYearEnd (B) | E | none (set) | finance head | yes |
| postingRuleSet (id, version) | C | per sector | manage-rules | yes |
| approvalChains by subject type | C | floor two | owner | yes |
| lockPolicy (matrix, expiry) | E | strict | close-period | yes |
| accrualMethod | C | none, required | finance head | yes |
| capitalisationThreshold, lives | C | none | finance head | yes |
| rollUpGroupSize | C | 3 (convention) | accountant | yes |
| glExportTarget | E | none | accountant | yes |
| documentReader | C | off | owner | yes |
| declaredHostingRegion | C | none | owner | yes |
| businessLines (insurer) | C | none | accountant | yes |
| apportionmentMethod (B) | E | none | finance head | yes |
| retentionClasses (B) | C | none | counsel | yes |

Not in the pack: grant assignments (people), rule bodies beyond id and
version (rule records are versioned data), any secret. Statutory numbers
(thresholds, rates, ratio rules) stay in engine rule packs; a client pins a
pack version only through a reviewed pack. The accrual method has no silent
default (spec 3.4); a missing method blocks the accrual run with the reason.
