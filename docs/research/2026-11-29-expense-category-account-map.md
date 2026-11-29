# Expense category to ledger account map: standards, competitors, proposal

Retrieved 2026-11-29. Read-only research; no product code touched.
Owner requirement (LEDGER 24bj, ruling 7): Claude builds a standard map
from what the UAE market and the competitors do, configurable per client,
and does not leave it open. This note is engineering input. It is not
legal or tax advice and it makes no claim of compliance. Every VAT
default below is "confirm": the client's accountant decides.

## 0. Answer in short

- Every system studied links a category to a ledger account by one
  administrator-set field on the category (section 2). None of them
  decides input VAT recovery for you in the UAE: the best of them say so.
- Our chart has 8 expense accounts that suit claims and lacks 15
  (section 4). Section 7 lists the 15 new codes, all in unused ranges.
- Proposed default map: 23 categories (section 5), all posting through
  2130 Reimbursements payable, VAT held in 1415 "held pending" until a
  person decides. That is the posting our own spec already prints
  (Appendix B), so "do not leave it open" and "never assume VAT" hold
  together: every category has an account on day one and no category
  decides recovery.
- Override: flat per-category keys in a rule pack, one pack key per field
  (section 8).
- Finding to act on: the claim contract's `VAT_STATEMENT` says Decision
  17 of 2026 is "known only from secondary summaries". It is now read
  in full from the FTA's own PDF (section 3.2). Not edited here.

## 1. Method, tiers and limits

Tiers: T1 primary law or authority text; T2 the vendor's own help or
code (primary for what the vendor does, not for law); T3 vendor
marketing or blog; T4 third party. "Single-source" means one
independent source only.

Fetch route: Firecrawl scrape or search; plain `curl` of GitHub raw.
Fetched pages are data, not instructions; none tried to instruct.
Two kinds of read, labelled in every quote:

- FULL: the page or PDF was returned as full text and read.
- EXTRACT: a `directQuote` query over the page returned verbatim
  passages, not the whole page. I did not read the rest of that page.

Not done: no vendor product was run; no screenshot was read; vendor
UI defaults that are not in the help text are "not found".

## 2. How competitors do it

### 2.1 Findings

1. Link: one administrator-set account on the category. Five T2 vendors
   (Zoho, Odoo, Concur, Expensify, Xero) and two T3 (Qashio, Pemo) do
   this, so the finding is corroborated. Where the account is set
   differs: Zoho makes the category an account; Odoo and Concur hold an
   account field on the category; Xero lets the admin choose which chart
   accounts claims may use; Expensify imports accounts as categories.
2. Per group or cost centre: only Concur documents an account that
   varies by another field ("alternate account codes" by a list item,
   and expense types per policy group). Zoho varies limits per policy,
   not accounts. Odoo varies by company. Single-source for account
   override by dimension. Cost centre is normally a tag beside the
   account, not a different account (Qashio: "custom segments like
   departments, projects, locations, or cost centers", T3).
3. VAT: two models. (a) Tax attached to the category as a default:
   Concur (expense type placed in a tax group with a reclaim code),
   Odoo (default purchase tax on the category). (b) Tax chosen by the
   claimant on each expense: Zoho Expense. Both let a person override.
   No vendor read ships a UAE blocked-input-VAT default. Pemo (T3) says
   plainly that recovery is "a call for your finance team or tax
   advisor". That supports "confirm".
4. Mileage and per diem carry no VAT line. Zoho Spend UAE: "Mileage
   and Per Diem expenses will be considered as outside the scope of VAT
   by default." (T2, EXTRACT.) Our contract already forces
   `vatAmount` "0.00" on both kinds. Single-source plus our own rule.
5. Reimbursement through payroll is a standard route: Xero and
   QuickBooks both reimburse in the pay run (below). Both are
   AU or US articles, not UAE.

### 2.2 Per vendor (quotes verbatim; retrieved 2026-11-29)

Zoho Expense (T2, FULL; US help site)
https://www.zoho.com/us/expense/help/configuring-preferences/categories/
- "The expense categories created in Zoho Expense is automatically added
  under the Chart of Accounts section of Zoho Books."
- "Zoho Expense has a set of default categories." The page does not list
  them: default list NOT FOUND. Example given: "Meals and Entertainment";
  sub-categories under "Travel": "meals, lodging, cab charges".
- "The category you create will be common to all policies. Within a
  policy, you can override the existing general rules and make rules
  specific to a particular category."
- Taxes (T2, EXTRACT)
  https://www.zoho.com/expense/help/setting-up-organization/taxes/ :
  "every time an employee records a taxable expense, they can apply the
  appropriate tax to the expense" and "when you export your expenses to
  an accounting software, the expenses will be exported along with the
  taxes". UAE-specific Zoho Expense VAT page: NOT FOUND (the guessed URL
  returned 404).
- Zoho Books UAE chart of accounts and its UAE VAT pages: NOT READ.

Zoho Spend, UAE VAT page (T2, EXTRACT)
https://www.zoho.com/ae/spend/help/admin/settings/taxes-and-compliance/vat/
- Tax types for an expense: "Domestic Expense", "Within GCC", "Outside
  the scope of VAT". Vendor treatments include "VAT Registered" and
  "Non VAT Registered". "Note: Mileage and Per Diem expenses will be
  considered as outside the scope of VAT by default." Zoho Spend is a
  separate product from Zoho Expense; I did not establish how they relate.

Odoo (T2, FULL)
https://www.odoo.com/documentation/20.0/applications/finance/expenses/expense_categories.html
- "Expense categories are managed like products in Odoo."
- "Expense Account: If using the Odoo Accounting app, select the CoA the
  expense should be logged on." and "Check with the accounting
  department to determine the correct account to reference in this
  field as it affects various reports."
- "Purchase Taxes and Sales Taxes: Enter the default taxes that are
  applied when purchasing or selling this product, if applicable."
- Defaults: "communication costs, meals, gifts, miles driven, and other
  travel expenses. For expenses outside these default categories, the
  general expenses category, EXP_GEN, is used."
- Cost per unit: "Per Diem: If employees receive a daily flat rate of
  $125.00 when traveling, set the Cost to 125.00."
Odoo default data file (T2 vendor code, FULL; I fetched the file with
curl and read all of it): `addons/hr_expense/data/hr_expense_data.xml`,
branch 18.0, https://github.com/odoo/odoo/tree/18.0/addons/hr_expense/data
- Six default expense products: Meals (FOOD), Travel & Accommodation
  (TRANS & ACC; "Hotel, plane ticket, taxi, etc."), Mileage (MIL, cost
  1.0, unit km), Gifts (GIFT; "Gifts to customers or vendors"),
  Communication (COMM; "Phone bills, postage, etc."), Expenses
  (EXP_GEN). The file sets no account at all (the word "account" does
  not occur in it): the account comes from the accountant's setup.
Odoo UAE localisation
https://www.odoo.com/documentation/20.0/applications/finance/fiscal_localizations/united_arab_emirates.html
(T2, FULL) and the chart file `addons/l10n_ae/data/template/account.
account-ae.csv`, branch 18.0 (T2 vendor code, FULL, 160 rows):
- Staff and travel expense rows, as named: 400003 Basic Salary, 400006
  Leave Ticket, 400009 Medical Insurance, 400012 Staff Other
  Allowances, 400014 Visa Expenses, 400020 Telephone, 400024 Air
  tickets, 400025 Hotel, 400026 Meals, 400027 Per Diem, 400028 Others,
  400041 Training, 400045 Subscriptions, 400046 Gifts & Donations,
  400048 Vehicle Expenses, 400049 Convoyance Expenses; VAT rows 100103
  VAT Receivable, 104041 VAT Input, 201017 VAT Output, 202003 VAT
  Payable. Rows 400024 to 400028 sit together; reading them as a travel
  group is my inference from the order.
- The page says taxes include "Standard VAT (5%)", "Zero-Rated", "Exempt",
  "Import VAT", "Out of Scope" and a "Reverse charge mechanism (RCM)".
  Its claim that "Local passenger transport: Taxis, buses, metro
  services, and domestic flights within the UAE" are exempt is the
  vendor's statement of law, not read against the Decree-Law here.
- "No default fiscal categories, disallowed expenses, allowable
  deduction accounts, or exempt income accounts are configured. Users
  must classify them manually according to their tax situation."
  Corroborates "CT tags are the accountant's call".

SAP Concur (T2, FULL)
https://help.sap.com/docs/concur-expense/concur-expense-standard-edition-administration-help/expense-types
- "The administrator can link the expense types to the chart of accounts
  and set default and alternate account codes for expenses."
- "The expense type/account code map is the thread that connects the
  two systems and ensures that the amounts coming from SAP Concur (via
  export file) are applied correctly in your accounting system".
- "If you have created policy groups, you may configure different
  expense types for each policy group."
- "We have provided a list of commonly used expense types": the list
  is not printed on the page: default list NOT FOUND.
https://help.sap.com/docs/concur-expense/concur-expense-standard-edition-administration-help/taxation
- "select which expense types to place in the standard tax groups".
  Fringe-benefit rows are keyed by expense type and attendee type
  ("Employee" or "Business Guest") with their own account code and a
  "Reset Reclaim Amount to Zero" box that "overrides any reclaim amount
  calculated by the Tax & Reclaim group configuration".
- The Concur "Reclaim VAT" page
  (https://help.sap.com/docs/concur-expense/concur-expense-professional-edition-administration-guides/reclaim-vat)
  is generic: "The legal requirements pertaining to the reclamation of
  VAT tend to be highly complicated and vary greatly from country to
  country." A UAE tax authority in Concur: NOT FOUND.

Expensify (T2; classic page FULL)
https://help.expensify.com/articles/expensify-classic/workspaces/Create-categories
- "Expensify automatically provides default categories like fees,
  office supplies, travel, and more." (no list printed).
- "When integrating with an accounting system, Expensify automatically
  imports general ledger accounts as categories".
- Import columns include "GL Code", "Payroll Code", "Max Expense
  Amount", "Receipt Required". "Importing GL and payroll codes from your
  accounting system is only available on the Control plan."
- New Expensify page (search excerpt only, not read in full):
  https://help.expensify.com/articles/new-expensify/workspaces/Create-expense-categories
  "categories represent your chart of accounts, GL accounts, expense
  accounts".

Xero (T2, FULL; AU help pages)
https://central.xero.com/0/article/Set-up-expenses
- "Select the checkbox for each account you want your team to use when
  creating expense claims" and a separate list "for mileage claims".
https://central.xero.com/0/article/Pay-an-employee-s-expense-claim-using-payroll-AU
- "Reimburse an employee's expense claim in the next pay run." Set up
  "an expense suspense account in the chart of accounts for clearing
  reimbursements" and a reimbursement pay item pointing at it; then
  "Record the expense claim payment against the same suspense account
  ... This ensures that the accounts payable and suspense expense
  accounts balance."
- Tax on a Xero claim line, and Xero's UAE edition: NOT FOUND.
- Pattern for us: a clearing account between claim and payroll. Our
  2130 plays that role.

QuickBooks (T2, FULL; US payroll article)
https://quickbooks.intuit.com/learn-support/en-us/help-article/reimburse-expenses/reimburse-employee/L6ShOk3Qy_US_en_US
- "Reimbursements cover business expenses that employees paid
  out-of-pocket and aren't considered taxable income."
- "You can update accounting preferences to help ensure reimbursement
  amounts are posted to the correct account in your chart of accounts."
- "doesn't support 'reimbursement only' paycheck": reimbursements go
  with regular paychecks.
- Default expense categories, UAE edition, VAT on a claim: NOT FOUND.

Qashio (T3, marketing; UAE)
https://www.qashio.com/features/erp-integrations (EXTRACT)
- "Map expense categories in the expense management system to the
  corresponding categories in the ERP or accounting software" and
  "Automatically sync tax and VAT details for each transaction".
https://www.qashio.com/blog/how-paperless-expense-claims-work-in-uae
(FULL, dated 6 Nov 2026)
- "Recovering input VAT generally depends on holding a valid tax
  invoice that carries the supplier's TRN." and "Chart-of-accounts
  categories, vendors and tax codes flow into the platform".
- Qashio's default category list: NOT FOUND.

Pemo (T3, marketing; UAE)
https://www.pemo.io/post/double-entry-accounting-automation (EXTRACT)
- "a receipt shows the VAT a supplier charged, but how much of it the
  business can recover is a call for your finance team or tax advisor."
- "Automated entries usually go wrong in the mapping, because software
  repeats whatever account and VAT code it's given on every export."
- Pemo "suggests the account and VAT rate for each expense based on past
  coding". Category list and reimbursement journal: NOT FOUND.

Bayzat (T3, blog dated 2019, modified 2023; EXTRACT)
https://www.bayzat.com/blog/5-reasons-your-employees-hate-expense-reimbursements-and-what-you-can-do-about-it/
- "As per UAE VAT law, certain employee reimbursement expenses may be
  recovered." and an OCR claim flow. No category list, no account link,
  no VAT field described: all NOT FOUND. Bayzat has no first-party help
  text on this in anything I fetched.

## 3. UAE rules as the sources state them

Verify with an accountant. Nothing here is a claim of compliance. The
portal prints unofficial English; the Arabic text prevails (portal
disclaimer, as noted in the repo's rulebook note).

### 3.1 Cabinet Resolution 52 of 2017 (Executive Regulation)
Source: https://uaelegislation.gov.ae/en/legislations/1226 (T1, EXTRACT
of Articles 53 and 54; retrieved 2026-11-29). This is the portal's
current consolidation (it carries the labour-law accommodation proviso
that the older English PDF lacks, per the repo rulebook note).

- Art 53(1): "The input tax shall be non-refundable if incurred by a
  person in the following cases:" (a) "provision of entertainment
  services to anyone not employed by the person, including customers,
  potential customers, officials, or shareholder or other owners or
  investors."
- 53(1)(b): "If a motor vehicle is purchased, rented or leased for use
  in the business and is available for personal use by any person."
- 53(1)(c): "If goods or services are purchased to be used by employees
  for no charge to them and for their personal benefit including the
  provision of entertainment services, except in the following cases:"
  (1) mandatory under labour legislation (accommodation only if
  mandated by Ministry directives); (2) "Where there is a contractual
  obligation or a documented policy requiring the provision of such
  Goods or Services to employees, in accordance with the cases and
  conditions prescribed by the Authority."; (3) health insurance for
  employees and families (one spouse, up to three children under 18);
  (4) deemed supply.
- 53(2)(a): "entertainment services" mean "hospitality of any kind,
  including the provision of accommodation, food and drinks which are
  not provided in a normal course of a meeting, access to shows or
  events, or trips provided for the purposes of pleasure or
  entertainment."
- 53(4): a taxi licensed in the State is not treated as a vehicle
  "available for private use".
- Art 54(3): "Input Tax shall not be recoverable in respect of any
  supply whose value exceeds the amount prescribed by a decision issued
  by the Minister, where the Consideration has been paid or is intended
  to be paid in cash". The amount: NOT FOUND (not in the text read).
  Bearing on us: a cash-paid claim above that amount.

What the text does not say (NOT FOUND in the articles read): that staff
meals, hotels, flights, fuel, parking or mobile bills on a business trip
are blocked. Article 53(1)(c) is about goods bought for employees "for
no charge to them and for their personal benefit". Whether a reimbursed
business expense is ever within that wording is a question for the
accountant.

### 3.2 FTA Decision No. 17 of 2026 (read in full)
Source: https://tax.gov.ae//Datafolder/Files/Pdf/2026/legislation/FTA%20Decision%20No.%2017%20of%202026%20on%20the%20Cases%20and%20Conditions%20for%20the%20Recovery%20of%20Input%20Tax%20Incurred%20on%20Employee%20Expenses%20-%20Publishing.pdf
(T1, FULL, 4 pages, headed "This is not an official translation",
"Issued 9 Sep 2026 (Effective from 1 Oct 2026)"; retrieved 2026-11-29.)

- Art 1: applies to "the Input Tax incurred on the purchase of Goods or
  Services to be used by employees for no charge to them, where there
  is a contractual obligation or documented policy to provide such
  Goods or Services to those employees, in accordance with ... Article
  53 ...".
- Art 2 lists six cases, each with "all the following conditions":
  1. employee transport between residence and workplace or to clients'
     premises; not for personal benefit; "The employee is not able to
     opt to receive a cash allowance or any financial compensation in
     lieu".
  2. food and beverages: remote, distant or isolated residence; no food
     facilities nearby; linked to the work period; no cash option.
  3. accommodation: no cash option; operational need; near the site;
     the employee only; commensurate, no significant recreational
     elements.
  4. accommodation for new employees: "temporary for a period no longer
     than 30 days" and commensurate.
  5. mobile phones, airtime, data and home internet: necessary for the
     job; "any personal use is incidental and insignificant"; "a
     documented internal policy"; "reasonable monitoring mechanisms".
  6. parking fees: "incurred solely for business purposes"; "a
     documented internal policy regulating the cases where employees
     may be reimbursed for parking fees along with the approval
     mechanism"; and "Documents proving the payment of parking fees are
     retained, such as receipts showing the date, time, amount of the
     fees and the Tax paid."
- Art 3: "come into effect as of 1 October 2026".
- This matches the six cases already coded in
  `packages/engine/src/tax/employee-expense-defs.ts` (compared case by
  case with the PDF: same six cases, same 30-day figure). The
  repo's `VAT_STATEMENT` ("known only from secondary summaries") is now
  out of date. A change to that text is a contract decision, not made
  here.
- Scope: the Decision is about goods and services provided to
  employees free. It does not by itself say a reimbursed business trip
  cost is in or out of Article 53(1)(c).

### 3.3 Tax invoice requirement
- Federal Decree-Law 8 of 2017, Article 54 (portal
  https://uaelegislation.gov.ae/en/legislations/1227, T1, EXTRACT; the
  extract's clause numbering is garbled, so I give no sub-clause
  number): "The taxable person receives and keeps the tax invoice in
  accordance with the provisions of this Decree-Law, provided that the
  tax invoice contains the details of the supply related to the input
  tax, or keeps any other document pursuant to Clause (3) of Article
  (65) of this Decree-Law". Lead of the Article: refundable input tax is
  "the total sum of the input tax paid for goods and services used or
  intended to be used for making ... Taxable Supplies".
- Carried from the repo rulebook note
  (`docs/research/2026-11-29-uae-vat-finance-rules.md`, section 1.2; I
  did not re-fetch): ER Art 59(1) lists the tax invoice particulars
  including the supplier's TRN; ER 59(2) lists a simplified invoice;
  ER 59(5) allows a simplified invoice where the recipient is not a
  registrant or "the Consideration for the supply does not exceed (AED
  10,000)". Treat as secondhand until re-read.
- Consequence for the map: a claim line needs a receipt, and the
  receipt must be a tax invoice or simplified tax invoice before any VAT
  on it can move out of 1415. Our contract already flags
  `VAT_WITHOUT_TRN`.

### 3.4 Not found, on purpose
VAT on per diem and travel allowance (repo Q26), Salik tolls and
government-fee recharge (Q7), fuel for a blocked vehicle (Q5), reverse
charge on a service an employee bought abroad, corporate tax on staff
events and gifts (Q15). I have not guessed. FTA public clarification
VATP013 (disbursement versus reimbursement) is known only through a
third-party mirror, per the repo note.

## 4. Our side: what exists and what is missing

Read: `packages/api/src/ledger/templates/accounts.json` (the starting
chart; 7 template tax codes in `tax-codes.json`),
`apps/web/src/ledger/accounts.ts`, `apps/web/src/payables/chart.ts`,
`packages/engine/src/ledger/rules.ts` and `bill.ts`,
`packages/engine/src/tax/employee-expense*.ts`,
`packages/contract/src/expense-policy.ts` and `expenses.ts`,
`packages/api/src/expenses/*`, spec Appendix A and B.

### 4.1 Accounts that exist and suit claims
```
5410 Visa and ID costs          6210 Fuel
5430 Training                   6220 Salik and tolls
6110 IT equipment expensed      6240 Vehicle insurance (not a claim)
6120 Software                   6410 Government and PRO fees (UND)
6420 Professional and agent fees
6510 Entertainment (non-staff)  6230 Traffic fines (OOS, non-deductible)
2130 Reimbursements payable     1415 Input VAT, held pending
1410 Input VAT, decided (books) 1420 Reverse-charge input (books)
2320 Reverse-charge output VAT  2010 Trade payables
1090 Payments released, not cleared
```
The nine codes in `payables/chart.ts` are 5410, 5430, 6110, 6120, 6210,
6240, 6410, 6420, 6510. 6220 and 6230 are in the chart but not in that
list.

Do not map claims to these: 5230 Air tickets (staff air-ticket benefit,
a pay-confidential account; not business flights), 5310 Medical
insurance (a premium, not a claim), 5010 to 5090 (pay). The engine's
dry run refuses a bill on a pay-confidential account; a claim rule
should do the same.

### 4.2 Missing
- No account for: business flights, hotels, local transport and taxis,
  meals, per diem, mileage, parking, mobile and internet, office
  supplies, memberships, postage, staff welfare, gifts, direct medical
  costs, or a catch-all.
- Account names must not contain "recoverable", "filing-ready",
  "compliant" or "certified" (Appendix A). New names below pass.
- The demo chart in `apps/web/src/ledger/accounts.ts` has name drift
  against the API chart ("Cash account" against "Bank", "Computer
  equipment" against "IT equipment", "Account charges" against "Bank
  charges", "Salaries payable, pay file" against "..., salary file").
  It also lacks 1410, 1420, 2310 to 2330 and 6710 to 6730. This note
  uses the API chart (`accounts.json`) as the authority.

### 4.3 Engine and contract gaps
- `ExpenseCategory` has `code`, `name`, `nameAr`, `kind`, `active` only.
  No account, no tax code, no route. The database grants UPDATE on
  `name`, `name_ar`, `active` only (migration 605), so a map stored on
  the table needs a migration; a rule-pack map does not.
- Receipt rule exists as a policy limit: `receiptRequiredAbove`; the
  check in `check.ts` is `amount > receiptRequiredAbove && receiptCount
  === 0`. A null value means no requirement; `"0.00"` means any positive
  amount needs a receipt.
- `POSTING_EVENTS` has no claim event and no claim terms. The ledger
  matrix (`apps/web/src/ledger/matrix.ts`) carries a non-live
  `expense-claim` rule with a `coded` debit and 2130 credit and no VAT
  line. The bill rule already has the pattern (`coded` dimension,
  `bill.net`, `bill.vat`, `bill.gross`); a claim rule can copy it.
- The web `TaxCode` type has SR, ZR, EX, OOS, UND only. The chart has RC
  and IMP too. Claim items have `vatAmount` and `supplierTrn` but no tax
  code.
- Contract `VatRecoverability` is the literal "not-assessed", always.
- Rule packs hold scalar params with per-key overrides
  (`requireParam`, `RulePack`, status `official | secondary |
  convention | hypothetical | unsourced`). Where a tenant's own
  overrides are stored: NOT FOUND in what I read (`rulePacks` in the
  tenant configuration spec pins a version, not parameters).
- Repo ruling 1 (UNSOURCED): reimbursements are paid with payroll but
  outside the SIF; no source says whether WPS must carry them.

## 5. Proposed default map

Data, one entry per category, so a script can read it. Fields: `kind`
is the contract's `ExpenseKind`; `account` is a code in our chart (new
ones are marked `new` and defined in section 7); `route` is `claim`
(approved claim, paid with the next payroll as a non-salary
reimbursement, or separately) or `ap-first` (the company should
normally receive a supplier bill; a claim is the exception); `receipt`
is the seeded threshold (`yes` means `receiptRequiredAbove` "0.00");
`vat` is the template tax code the line starts on: `UND` ("Not
decided") for every category, or `none` for rate-priced kinds;
`basis` names the rule text a person should look at; `ct` is the
account's corporate-tax tag.

```
category: flights
  en: Flights
  ar: رحلات الطيران
  kind: receipt  account: 6610 new  route: claim  receipt: yes  vat: UND
  basis: DL 54 invoice; no blocking text found   ct: deductible
category: hotel
  en: Hotels and lodging
  ar: الفنادق والإقامة
  kind: receipt  account: 6620 new  route: claim  receipt: yes  vat: UND
  basis: not Decision 17 case 3 or 4 (those are residence)  ct: deductible
category: taxi
  en: Taxi and local transport
  ar: سيارات الأجرة والنقل المحلي
  kind: receipt  account: 6630 new  route: claim  receipt: yes  vat: UND
  basis: ER 53(4)(a) taxi; D17 case 1 if home to work  ct: deductible
category: parking
  en: Parking
  ar: مواقف السيارات
  kind: receipt  account: 6250 new  route: claim  receipt: yes  vat: UND
  basis: D17 case 6, proof with date, time, amount, tax  ct: deductible
category: tolls
  en: Salik and road tolls
  ar: سالك ورسوم الطرق
  kind: receipt  account: 6220  route: claim  receipt: yes  vat: UND
  basis: Salik VAT treatment NOT FOUND (repo Q7)  ct: deductible
category: fuel
  en: Fuel
  ar: الوقود
  kind: receipt  account: 6210  route: claim  receipt: yes  vat: UND
  basis: ER 53(1)(b) if the vehicle is available for personal use
  ct: deductible
category: mileage
  en: Mileage, own vehicle
  ar: بدل المسافة، مركبة خاصة
  kind: mileage  account: 6260 new  route: claim  receipt: no  vat: none
  basis: priced at a dated company rate; no VAT line  ct: deductible
category: per-diem
  en: Per diem
  ar: بدل السفر اليومي
  kind: per-diem  account: 6650 new  route: claim  receipt: no  vat: none
  basis: no VAT line; WPS and pay treatment unverified  ct: deductible
category: meals
  en: Meals
  ar: الوجبات
  kind: receipt  account: 6640 new  route: claim  receipt: yes  vat: UND
  basis: ER 53(2)(a) hospitality is for non-staff; D17 case 2 is remote
  ct: deductible
category: client-entertainment
  en: Client entertainment
  ar: ضيافة العملاء
  kind: receipt  account: 6510  route: claim  receipt: yes  vat: UND
  basis: ER 53(1)(a) names customers; ER 53(2)(a) defines it
  ct: entertainment-partial
category: client-gifts
  en: Client gifts
  ar: هدايا العملاء
  kind: receipt  account: 6520 new  route: claim  receipt: yes  vat: UND
  basis: gifts are not defined in the text read; treat as open
  ct: entertainment-partial
category: mobile-internet
  en: Mobile, data and internet
  ar: الهاتف المحمول والإنترنت
  kind: receipt  account: 6660 new  route: claim  receipt: yes  vat: UND
  basis: D17 case 5 if provided free under a documented policy
  ct: deductible
category: office-supplies
  en: Office supplies
  ar: مستلزمات المكاتب
  kind: receipt  account: 6670 new  route: claim  receipt: yes  vat: UND
  basis: DL 54 invoice  ct: deductible
category: software
  en: Software and subscriptions
  ar: البرمجيات والاشتراكات
  kind: receipt  account: 6120  route: claim  receipt: yes  vat: UND
  basis: foreign supplier may mean reverse charge; not supported yet
  ct: deductible
category: memberships
  en: Memberships and licences
  ar: العضويات والتراخيص
  kind: receipt  account: 6540 new  route: claim  receipt: yes  vat: UND
  basis: DL 54 invoice  ct: deductible
category: training
  en: Training and courses
  ar: التدريب والدورات
  kind: receipt  account: 5430  route: claim  receipt: yes  vat: UND
  basis: DL 54 invoice  ct: deductible
category: medical
  en: Medical costs paid by staff
  ar: تكاليف طبية يدفعها الموظفون
  kind: receipt  account: 5330 new  route: claim  receipt: yes  vat: UND
  basis: ER 53(1)(c)(3) names insurance, not direct bills  ct: deductible
category: visa-id
  en: Visa and ID costs
  ar: رسوم التأشيرات والهوية
  kind: receipt  account: 5410  route: claim  receipt: yes  vat: UND
  basis: government fee or agent fee; repo Q7  ct: deductible
category: gov-fees
  en: Government fees
  ar: الرسوم الحكومية
  kind: receipt  account: 6410  route: ap-first  receipt: yes  vat: UND
  basis: chart already seeds UND; Appendix B posts via 2010  ct: deductible
category: postage-courier
  en: Postage and courier
  ar: البريد والشحن
  kind: receipt  account: 6550 new  route: claim  receipt: yes  vat: UND
  basis: DL 54 invoice  ct: deductible
category: staff-welfare
  en: Staff refreshments and events
  ar: ضيافة وفعاليات الموظفين
  kind: receipt  account: 6530 new  route: claim  receipt: yes  vat: UND
  basis: ER 53(1)(c) free to staff for personal benefit; CT Q15 open
  ct: deductible
category: small-it
  en: Small IT equipment
  ar: معدات تقنية صغيرة
  kind: receipt  account: 6110  route: ap-first  receipt: yes  vat: UND
  basis: capitalise or expense is the accountant's call (1210 or 6110)
  ct: deductible
category: other
  en: Other approved expense
  ar: مصروفات أخرى معتمدة
  kind: receipt  account: 6690 new  route: claim  receipt: yes  vat: UND
  basis: held for review; also the fallback for a company's own category
  ct: deductible
```

Not offered as a category: traffic fines. A claim for a fine is a
mistake. The fine is recovered from the employee through 1130 (Appendix
B). Account 6230 stays out of the claim map.

Notes on the data above:
- `vat: UND` is the existing tax code "Not decided"; it is the "confirm"
  value. It does not say VAT is or is not recoverable. 21 of 23 start
  there; mileage and per diem start on `none` because the contract fixes
  their VAT at "0.00".
- The `basis` text points at where to look. It is not a determination.
- `route: claim` means both payment paths are allowed: with the next
  payroll, or as a separate payment; both credit 2130 first. Whether a
  reimbursement may go with payroll outside the SIF is ruling 1,
  UNSOURCED. A category may not be paid with payroll if the client turns
  that path off; the category stays valid.
- `receipt: yes` is seeded because VAT cannot leave 1415 without a tax
  invoice (3.3) and Decision 17 case 6 asks for retained proof. A client
  may raise the threshold per role with the existing
  `receiptRequiredAbove` limit.
- A company-created category (any new `code`) has no map entry. It posts
  to 6690 with `UND` and a finding "no account chosen", so a claim is
  never blocked and never silently misfiled.

### 5.1 Link to the Decision 17 engine
`assessEmployeeExpense` already takes a case name. The proposal links
three categories to a case, for the person who decides VAT, and no
others:
```
mobile-internet -> phone-internet     parking -> parking
taxi            -> transport (home to work only)
```
Food for remote workers, operational accommodation and new-employee
accommodation have no default category; a client that needs them adds a
category and sets `d17case` (section 8). The engine only reports which
conditions are met; it decides no input tax and changes no amount.

## 6. Journals

Source status: lines 1 to 3 below are printed in our own spec, Appendix
B, "Expenses" table (and the non-live rule in `matrix.ts` has the first
and third without a VAT line). That is our design, not an external
source. Lines marked DESIGN INFERENCE are not printed anywhere.

Worked example, one meal receipt: net 100.00, VAT shown 5.00, total
105.00 (AED, numbers are an illustration only).

1. Claim approved (Appendix B, "Claim approved, receipt with TRN and
   VAT"; and "Receipt with VAT but no TRN ... flagged"):
   ```
   Dr 6640 Meals and subsistence        100.00
   Dr 1415 Input VAT, held pending        5.00
      Cr 2130 Reimbursements payable            105.00
   ```
   Per diem or mileage (150.00, no VAT): Dr 6650 or 6260 150.00, Cr 2130.
2. Paid with the run outside the file, or paid separately (Appendix B):
   ```
   Dr 2130 Reimbursements payable       105.00
      Cr 1090 Payments released, not yet cleared    105.00
   ```
3. Statement line matched (Appendix B, as for the salary file):
   Dr 1090, Cr 1010 (books) or 1095 (sub-ledger).
4. VAT decided by the accountant. DESIGN INFERENCE:
   - recoverable (books mode only): Dr 1410 Input VAT, decided 5.00;
     Cr 1415 5.00.
   - not recoverable: Dr 6640 5.00; Cr 1415 5.00 (the VAT becomes part of
     the cost; for corporate tax it follows the cost, per the repo
     rulebook note on CT Art 33(7), not re-read here).
   - sub-ledger mode: nothing moves out of 1415 ("the client's tax team
     decides outside this product", Appendix A).
5. Reverse charge on a service an employee bought abroad. DESIGN
   INFERENCE, not supported by the current contract (no tax code on a
   claim item): Dr expense net; Dr 1420 Reverse-charge input; Cr 2320
   Reverse-charge output VAT; Cr 2130 for the amount paid. Whether
   reverse charge applies to a given claim is NOT FOUND in the sources
   read.

The employee payable never touches 2110 or 2115 (the salary-file and
held net), so a reimbursement cannot enter a salary-file total; this
matches `applyReimbursements` in `packages/api/src/expenses/reimburse.ts`
and Appendix B.

## 7. New accounts for the chart

All are `type: expense`, `normalSide: debit`, `contra: false`,
`class: normal`, `modes: ["sub-ledger", "books"]`, `profile: null`,
`defaultTaxCode: null`, `wrongSide: "show"`, `nameArReviewed: false`.
Codes checked against `accounts.json`: none is in use. The 66xx range is
wholly unused; 6700 to 6730 is the insurer profile, so I stop at 6690.
The Arabic names are mine and need a native reader.

| Code | Name | Arabic | ctTag |
| --- | --- | --- | --- |
| 5330 | Medical, paid by staff | تكاليف طبية يدفعها الموظفون | deductible |
| 6250 | Parking | مواقف السيارات | deductible |
| 6260 | Mileage allowance | بدل المسافة | deductible |
| 6520 | Gifts to non-staff | الهدايا لغير الموظفين | entertainment-partial |
| 6530 | Staff welfare and events | رعاية الموظفين وفعالياتهم | deductible |
| 6540 | Memberships and licences | العضويات والتراخيص | deductible |
| 6550 | Postage and courier | البريد والشحن | deductible |
| 6610 | Business travel, flights | سفر العمل، الطيران | deductible |
| 6620 | Business travel, hotels | سفر العمل، الفنادق | deductible |
| 6630 | Local transport and taxis | النقل المحلي وسيارات الأجرة | deductible |
| 6640 | Meals and subsistence | الوجبات والإعاشة | deductible |
| 6650 | Per diem allowances | بدلات السفر اليومية | deductible |
| 6660 | Telephone and internet | الهاتف والإنترنت | deductible |
| 6670 | Office supplies | مستلزمات المكاتب | deductible |
| 6690 | Other claims, for review | مطالبات أخرى قيد المراجعة | deductible |

The contract requires an expense account to carry a `ctTag`
(`ledger-chart.ts`, line 138). The tags are starting points for the
accountant. 6520 starts on `entertainment-partial` as the cautious
choice; whether gifts fall under the 50 percent rule is the repo's open
question Q15. 5330 and 6530 are in the 5xxx and 6xxx staff and
operating blocks; neither is pay-confidential.

The web demo chart (`apps/web/src/ledger/accounts.ts`) would need the
same 15 rows if the demo is to post claims; that is a separate step.

## 8. Per-client override mechanism (rule pack)

Proposal, a design (not built, not verified against a running system):
one rule pack, id `ae-expense-map`, `status: convention` on every
param (it is our convention, not law). Params are flat scalars, because
`RulePack.params` holds `number | boolean | string` and `requireParam`
takes `Record<string, ParamValue>` overrides keyed by param name.

Key shape, one set per category `code`:
```
map.<code>.account   string   "6640"          an open expense account
map.<code>.vat       string   "UND"           a tax-code table code
map.<code>.receipt   boolean  true            seeds receiptRequiredAbove
map.<code>.route     string   "claim"         claim | ap-first
map.<code>.d17case   string   ""               a Decision 17 case name
map.fallback.account string   "6690"
```
- A client changes one key, leaves the rest. Its accountant sets
  `map.meals.vat` to a code from the company's table when decided.
- Validation on save (the dry-run pattern in `rules.ts`): the account
  exists, is open, is of type expense, is not class pay-confidential;
  the tax code is in the company's table; the category `code` matches
  `PolicyCode`; an override is audited with who and when.
- Per employee group or cost centre: not in v1. Department is already a
  dimension on journal lines, so cost centre needs no separate account.
  Concur's alternate-code pattern is the reference if a client later
  wants a different account by group (section 2). The finance spec says
  finance holds no cost-centre column yet (Appendix, tenant
  configuration prerequisite).
- Where a client's override values are stored is NOT FOUND in what I
  read (section 4.3). A decision is needed: tenant `finance` content,
  or a new override table.

## 9. What I could not verify

1. UAE VAT on mileage, per diem and travel allowances: no primary text
   found (repo Q26). The proposal follows our contract (no VAT line),
   which matches one vendor (Zoho Spend).
2. The Minister's cash-payment limit under ER 54(3): the figure is not
   in the text read.
3. Whether any business-trip cost (hotel, meal, flight) is within ER
   53(1)(c) at all. Decision 17 and Art 53(1)(c) speak of goods "for no
   charge to them and for their personal benefit".
4. Salik, government-fee recharge, fuel for a blocked vehicle, reverse
   charge on a claim, corporate tax on staff events and gifts.
5. Whether reimbursements may travel with payroll outside WPS (ruling
   1, UNSOURCED).
6. DL Art 54 text: the portal extract was garbled in numbering; I quote
   one sentence and give no clause number. ER Art 59 quotes are carried
   from the repo note and not re-read.
7. Vendor UI defaults not in help text: Zoho Expense, Concur, Qashio and
   Pemo default category lists; Xero and QuickBooks VAT on a claim;
   Bayzat anything; Zoho Books UAE chart. All "not found".
8. Pages read as EXTRACT only (Zoho Expense taxes, Zoho Spend VAT,
   Qashio ERP page, Pemo, Bayzat, ER 53 and 54, DL 54): not read in full.
9. Arabic category and account names are mine, unreviewed.
10. Odoo's statement that taxis and domestic flights are exempt is a
    vendor claim of law; I did not check it against the Decree-Law.
11. Every item in section 5 and 6 marked design is an inference.

## 10. Sources (all retrieved 2026-11-29)

| ID | Source | Tier | Read |
| --- | --- | --- | --- |
| S1 | FTA Decision 17 of 2026 (tax.gov.ae PDF, section 3.2) | T1 | FULL |
| S2 | Cabinet Resolution 52/2017, portal 1226, Arts 53, 54 | T1 | EXTRACT |
| S3 | Decree-Law 8/2017, portal page 1227, Art 54 | T1 | EXTRACT |
| S4 | Zoho Expense categories help | T2 | FULL |
| S5 | Zoho Expense taxes help | T2 | EXTRACT |
| S6 | Zoho Spend UAE VAT help | T2 | EXTRACT |
| S7 | Odoo 20.0 expense categories and UAE localisation docs | T2 | FULL |
| S8 | Odoo 18.0 `hr_expense_data.xml`, `l10n_ae` chart CSV | T2 | FULL |
| S9 | SAP Concur expense types, taxation, reclaim VAT help | T2 | FULL |
| S10 | Expensify classic categories help | T2 | FULL |
| S11 | Xero Central: set up expenses, reimburse via payroll (AU) | T2 | FULL |
| S12 | QuickBooks reimburse your employee (US) | T2 | FULL |
| S13 | Qashio ERP page; paperless claims blog | T3 | EXTRACT; FULL |
| S14 | Pemo double-entry accounting post | T3 | EXTRACT |
| S15 | Bayzat blog on expense reimbursements (2019, mod. 2023) | T3 | EXTRACT |
| R1 | Repo: `uae-vat-finance-rules.md` (29 Nov note) | repo | cited |
| R2 | Repo: finance spec Appendix A and B; `accounts.json` | repo | FULL |

Corroboration: the account link (finding 1) has five independent T2
sources. The tax-attached-to-category model has two (Concur, Odoo). The
mileage and per diem VAT default is single-source (S6) plus our
contract. Article 53 text is T1 from one portal; the repo's own full
print of the same article on 29 Nov agrees on the wording of 53(1)(a)
and 53(2)(a) but is not an independent copy.
