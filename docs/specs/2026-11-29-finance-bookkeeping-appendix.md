# Finance and bookkeeping specification: appendix

Companion to `2026-11-29-finance-bookkeeping.md` (the spec). Split
out only to keep
the spec readable; nothing here is optional.

## Appendix A. Core chart of accounts (sub-ledger mode)

- Core accounts (sub-ledger mode):
  - 1010 Bank (external in bank mode); 1090 Payments released, not yet
    cleared; 1110 Staff loans and advances; 1120 Prepayments; 1130 Fines
    and charges recoverable from staff; 1210/1215 IT equipment, cost and
    depreciation; 1220/1225 Vehicles, same; 1410 Input VAT recoverable
    (decided); 1415 Input VAT pending decision; 1420 Reverse-charge input.
  - 2010 Trade payables; 2020 Accrued expenses; 2110 Salaries payable
    (salary file); 2115 Net pay held; 2130 Reimbursements payable; 2140
    Social security payable; 2150 Other deductions payable; 2210
    Gratuity provision; 2220 Leave provision; 2230 Air-ticket provision;
    2310 Output VAT; 2320 Reverse-charge output VAT; 2330 VAT payable to
    the FTA; 2410 Intercompany.
  - 5010 Salaries; 5020 Housing and transport; 5030 Other allowances;
    5040 Overtime; 5090 Other pay; 5110 Employer social security; 5210
    Gratuity; 5220 Leave; 5230 Air tickets; 5310 Medical insurance; 5410
    Visa and ID costs; 5420 Recruitment; 5430 Training.
  - 6110 IT equipment expensed; 6120 Software; 6130 Depreciation; 6210
    Fuel; 6220 Salik and tolls; 6230 Traffic fines (non-deductible); 6240
    Vehicle insurance; 6310 Bank charges; 6410 Government and PRO fees;
    6420 Professional and agent fees; 6510 Entertainment (non-staff);
    6990 Exchange differences.

## Appendix B. Posting tables

Payroll (pay run approved by the existing chain, then posted, then
released; four different people, section 3.11):

| Event | Dr | Cr |
| --- | --- | --- |
| Run approved | 5010-5090 by dim | 2110 net in file |
| | 5110 employer social | 2115 net held |
| | | 2140 social security |
| | | 1110 loan instalments |
| | | 1130 fines recovered |
| | | 2150 other deductions |
| Salary file released | 2110 | 1090 |
| Statement line matched | 1090 | 1010 |
| Settlement paid | 2210, 2220 (to balance), 5210/5220 for any excess | 2110 |

Expenses (claim approved, then reimbursed on the run or separately):

| Event | Dr | Cr |
| --- | --- | --- |
| Claim approved, receipt with TRN and VAT | expense net; 1415 VAT | 2130 |
| Receipt with VAT but no TRN | expense gross (no valid invoice) | 2130 |
| Per diem and mileage (no VAT) | expense | 2130 |
| Paid in the pay run | 2130 | 2110 or 1090 |

PRO and government fees (agent quotation signed off, then invoice):

| Event | Dr | Cr |
| --- | --- | --- |
| Advance after quotation sign-off | 1120 | 1090 |
| Agent invoice: fee + VAT | 6420; 1415 | 2010 |
| Government fees at cost | 6410 (no VAT; Q7) | 2010 |
| Advance applied | 2010 | 1120 |
| Fee recharged to the employee | 1110 | 6410 |

IT purchases and depreciation:

| Event | Dr | Cr |
| --- | --- | --- |
| Bill posted, capitalised | 1210; 1415 | 2010 |
| Bill posted, expensed | 6110; 1415 | 2010 |
| Software subscription, annual | 1120 or 6120; 1415 | 2010 |
| Month end | 6130 | 1215 |
| Disposal | 1215; loss to 6110 | 1210 |

Fleet charges (assumed interface; fleet not started):

| Event | Dr | Cr |
| --- | --- | --- |
| Traffic fine received | 6230 (no VAT, R38) | 2010 or 2020 |
| Fine recovery signed off | 1130 | 6230 |
| Recovered through payroll | (payroll line) | 1130 |
| Salik and parking | 6220; 1415 if a tax invoice | 2010 |
| Fuel, repairs, insurance | 6210/6240; 1415 | 2010 |

Fine recovery is a flagged proposal for HR; nothing is deducted without
sign-off; counsel confirms recovery from pay (LEDGER 24a). CT effect of a
recovered fine: Q16.

Reconciliation (existing resolution kinds in `recon-match.ts`):

| Resolution | Dr | Cr |
| --- | --- | --- |
| Marked as a bank charge or fee | 6310; 1415 if VAT shown | 1010 |
| Returned payment (credit back) | 1010 | 1090 |
| Pay held after a return | 1090 | 2115 |
| Re-issue in the next file | 2115 | 2110 |
| Not payroll | no entry; goes to finance | |
| Carried, raised, duplicate ignored | no entry; item stays open | |


## Appendix C. Requirements R01 to R40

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
| R09 | now | VAT | deposit before delivery: VAT point |
| R10 | now | VAT | SaaS bill: Box 3 = Box 10 |
| R11 | counsel | ISS | missing ER 31 tick: standard rate |
| R12 | later | ISS | fee 100 + 5; interest no VAT |
| R13 | now* | VAT | non-resident cost: equivalent tag |
| R14 | now | VAT | mixed line follows ratio change |
| R15 | now* | V201 | ratio rounds to whole percent |
| R16 | now | VAT | unpaid due + 6 months: reversed |
| R17 | now* | PAY, VAT | cash above limit: VAT in cost |
| R18 | now | SUP | AED 400,000 supplier: bank letter |
| R19 | now | VAT | customer lunch: VAT in cost |
| R20 | now* | VAT | cash mobile allowance: blocked |
| R21 | later | FAS | AED 5m asset: schedule created |
| R22 | now | V201 | period end + 28 days alert |
| R23 | now | V201 | intra-group charge not in Box 1 |
| R24 | counsel | VAT | zone supplier: category per config |
| R25 | now* | EIN | no ASP: refused, reason shown |
| R26 | later | EIN | mixed invoice: lines split |
| R27 | now | EIN | revenue 50m: live 1 Jan 2027 |
| R28 | now | RET | delete at year 4: refused |
| R29 | now | RET, DOC | scan missing a page: rejected |
| R30 | now | LDG, PER | edit posted: refused |
| R31 | now | RPT, RET | bilingual export; translation slot |
| R32 | now | CTX | fine posted: added back in full |
| R33 | later | CTX | related party: listed |
| R34 | now | CTX | year end 31 Dec: due 30 Sep |
| R35 | now | REG | replicate outside UAE: blocked |
| R36 | later | payroll | bank entity: no WPS file |
| R37 | now | ACC | 6 years, basic 10,000: 5 x 21 + 1 x 30 |
| R38 | now | RUL, CTX | traffic fine: no VAT, add-back |
| R39 | now | APR, REG | payroll clerk cannot see IBAN |
| R40 | now | RV | rule edit bumps version |

R36 belongs to the payroll module (Resolution 340 excludes banks; Q25);
the ledger only carries the entity flag.


## Appendix D1. Migrations 1801 to 1814

| Migration | Tables |
| --- | --- |
| 1801 | entities, accounts, ext_map, dimensions, settings |
| 1802 | journal series, journals, lines, heads, triggers |
| 1803 | periods, lock_exceptions |
| 1804 | posting rules, versions, posting_events, exceptions |
| 1805 | finance_grants, finance_actions (SoD log) |
| 1806 | suppliers, verification, bills, bill_lines, bill_files |
| 1807 | tax_codes, attributions, tax_decisions, ratios, vat_returns |
| 1808 | assets, depreciation, prepayments, accrual_runs |
| 1809 | document_reads, field_reviews |
| 1810 | gl_batches, acks, fx_rates |
| 1811 | einvoice_inbound, outbound_drafts, asp_events |
| 1812 | retention_classes, legal_holds, purge_requests |
| 1813 | cost_allocations, budgets (later) |
| 1814 | auditor grants, pack_runs |


## Appendix D2. Plan adoption

Plan adoption table:

| Plan item | Decision |
| --- | --- |
| Plan 6 approvals, expenses, receipts | adopt; add subject types |
| Plan 6 "VAT not assessed" wording | keep until counsel signs |
| Plan 12 engine tax functions | adopt as is |
| Plan 12 F2 VAT ledger | supersede: derived from ledger lines |
| Plan 12 F4 to F6 VAT 201 and export | adopt; input from ledger |
| Plan 12 F7 CT worksheet | adopt; feed from CT schedule |
| Plan 12 F8, F9, F10 e-invoicing | adopt ports; slice F |
| Plan 16 F1 to F4 payables | adopt; bills post to the ledger |
| Plan 16 F5, F7 projects and billing | defer (books mode) |
| Plan 16 F6 budgets | adopt later (slice D) |
| Plan 16 F8, F9 trips and cards | defer, out of this module |
| Plan 16 F10 accounting export | adopt as the SME adapter port |

## Appendix B2. Insurer additions (sector profile `insurer`)

Accounts: 1140 Commissions recoverable; 2610 Commissions payable; 6710
Commission expense (by business line); 6720 Broker fees; 6730 Commission
clawbacks. Events come from the insurer's core (assumed interface).

| Event | Dr | Cr |
| --- | --- | --- |
| Commission earned | 6710; 1415 if VAT shown | 2610 |
| Commission paid | 2610 | 1090 |
| Clawback, not yet paid | 2610 | 6710 (and 1415 per DL 63) |
| Clawback, already paid | 1140 | 6710 |
| Set against a later payment | 2610 | 1140 |
| Overseas broker, no UAE VAT | 6720; 1420 | 2320; 2610 |

No deferred acquisition cost account exists in this ledger (3.18).

## Appendix E. Competitor items

Rule: "lead" only where the research says verified gap; "likely gap" is
absence on the vendor pages, weak evidence. Re-check live before any
comparison slide. N2 = competitor note 2 section 5; N1 = note 1 section 6.

| Item | Evidence | Verdict | Where |
| --- | --- | --- | --- |
| N2 #1 four-role chain | likely gap | lead | 3.11 |
| N2 #2 immutable, integrity | Odoo parity | parity; lead via tie-out | 3.3 |
| N2 #3 hard lock, exceptions | Odoo parity | parity | 3.3 |
| N2 #4 gratuity per Art 51 | verified gap | parity; lead on cap | 3.4 |
| N2 #5 payment to statement | likely gap | lead vs HR tools | 3.10 |
| N2 #6 split allocation | likely gap | lead | 3.5 |
| N2 #7 intercompany | likely gap | lead, later | 3.5 |
| N2 #8 API on all plans | verified gap | lead; owner's call | 3.14 |
| N2 #9 VAT 201 drill-down | verified vs Odoo | likely lead | 3.7 |
| N2 #10 direct filing | Zoho has it | behind until counsel | 3.7 |
| N2 #11 OCR + TRN + duplicates | OCR exists | parity; checks lead? | 3.15 |
| N2 #12 bank rules, batch | Wafeq has rules | parity; batch lead? | 3.10 |
| N2 #13 CT tags preset | verified vs Odoo | lead | 3.8 |
| N2 #14 leave and ticket accrual | likely gap | lead; Odoo has leave | 3.4 |
| N2 #15 wage rules | likely gap | payroll module, not here | none |
| N2 #16 audit pack | likely gap | lead | 3.12 |
| N2 #17 anomaly flags | Wafeq claim | parity, unverified | 3.15 |
| N2 #18 VAT split on claims | likely gap | lead | 3.7 |
| N2 #19 e-invoice intake | verified vs Odoo | lead on intake only | 3.16 |
| N2 #20 core reports | unverified | parity target | 3.13 |
| N1 #12 budget at approval | likely gap | lead, later | 3.11 |
