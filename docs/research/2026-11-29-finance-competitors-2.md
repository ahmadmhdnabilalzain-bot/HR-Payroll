# Bookkeeping and finance competitors, part 2: Yomly, ZenHR, Odoo, Zoho Books, Wafeq

Retrieved 2026-11-29. Read-only research; no product code touched. Scope is the
UAE only (owner instruction, 29 Nov): every competitor is judged only on its UAE
offering (UAE VAT, payroll, WPS, banks, pricing). Other-country features and
reviews are dropped; a non-UAE source is kept only where it is the sole
evidence of a general capability and is then labelled "not UAE". Darwinbox was
added on a later instruction (section 2.7). Saudi, other GCC and foreign rules are
left out. ADGM and DIFC are not researched; whether the first client could sit
in either is an open question (section 7), not a finding.

Companion to `2026-11-29-finance-competitors.md` (Keka, Bayzat, Zoho Payroll,
Odoo at payroll level; source IDs S1 to S37 are defined there) and LEDGER.md
24d (owner decisions on the finance module).

## 0. Read this first

1. **Two claims in the first note are superseded.** It said Zoho is "the only
   one shown posting gratuity accrual to a ledger". That is wrong. Odoo's UAE
   payroll documentation describes a monthly end-of-service provision rule
   with accounting entries (S43), and ZenHR's Odoo help article describes
   auto-generated provision journals posted to the ledger (S40). Gratuity
   accrual posting is therefore parity with three vendors, not a lead.
2. **Immutability is parity with Odoo, not a lead.** Odoo documents SHA-256
   hash chaining of posted entries, an inalterability check report, and an
   irreversible Hard Lock date (S44, S45). The LEDGER 24d plan (hash-chained,
   period-locked journals) matches Odoo and must be shown working to claim more.
3. **Yomly and ZenHR are HR vendors with outbound accounting integration, not
   bookkeeping products.** Neither shows a ledger, bank reconciliation, VAT or
   financial statements on any page read. Wafeq, Zoho Books and Odoo are the real
   bookkeeping benchmarks.
4. **Wafeq is the closest UAE-native rival** and has the most visible AI
   bookkeeping story (OCR, VAT preparation, anomaly flags, approval before
   posting). It is also a registered e-invoicing service provider on its own
   claim (single source, unverified). Its weak spots are plan-tier confusion and,
   per its own documentation, no webhooks on the public API.
5. **E-invoicing is a different obligation for a bank.** First-note L9 records
   that financial services exempt from VAT are excluded (MD 197 of 2026,
   Art. 4(e)). Whether the bank's mix of supplies is in scope needs a tax
   adviser; do not rank e-invoicing as the bank's top item.
6. **Evidence quality is mixed.** Many pages below were read through a
   verbatim-quote extraction tool, not as full markdown. Each source row says
   which. Anything not re-read in full is marked and should be re-checked in the
   vendor's live product before it goes on a comparison slide.
7. Penalty figures and e-invoicing deadlines published in vendor blogs are
   deliberately not repeated. Use the repo note `2026-11-26-vat-einvoicing-primary.md`.

## 1. Source register (new sources; retrieved 2026-11-29)

Tiers: T1 vendor or official primary; T2 reputable secondary (review sites); T3
other. "Full" = page read as markdown. "Extract" = verbatim-quote extraction by
a tool, not the full page. "Excerpt" = search-result snippet only.

| ID | URL | Tier | Read as | Page date |
|---|---|---|---|---|
| S38 | https://yomly.com/ (home) | T1 | Full | none (assets 2026) |
| S39 | https://yomly.com/payroll-software/ and /expense-claim-management-software/ | T1 | Full | none |
| S40 | https://zenhrsolutions.freshdesk.com/en/support/solutions/articles/43000694117-odoo-native-integration | T1 | Full | modified 15 Jun 2025 (over 12 months old) |
| S41 | https://www.zenhr.com/en/zenhr-pricing and https://zenhr.com/en/marketplace-integration/odoo | T1 | Full | none (cache 28 Nov 2026) |
| S42 | https://zenhr.com/en (home, 87 KB) | T1 | Searched by keyword and read around hits; not read end to end | none |
| S43 | https://www.odoo.com/documentation/20.0/applications/hr/payroll/payroll_localizations/united_arab_emirates.html | T1 | Extract | v20.0 |
| S44 | https://www.odoo.com/documentation/20.0/applications/finance/accounting/reporting/year_end.html | T1 | Extract | v20.0 |
| S45 | https://www.odoo.com/documentation/20.0/applications/finance/accounting/reporting/data_inalterability.html | T1 | Extract | v20.0 |
| S46 | https://www.odoo.com/documentation/20.0/applications/finance/fiscal_localizations/united_arab_emirates.html | T1 | Extract | v20.0 |
| S47 | https://www.odoo.com/documentation/20.0/applications/finance/accounting/bank/bank_synchronization.html | T1 | Extract | v20.0 |
| S48 | https://www.odoo.com/documentation/20.0/developer/reference/external_api.html | T1 | Full text returned | v20.0 |
| S49 | https://www.odoo.com/pricing | T1 | Extract, garbled figures | none |
| S50 | https://apps.odoo.com/apps/modules/18.0/l10n_ae_einvoice and /19.0/uae_einvoice_pint (search results only) | T3 (third-party modules) | Excerpt | none |
| S51 | https://www.zoho.com/ae/books/pricing/ | T1 | Extract | none |
| S52 | https://www.zoho.com/ae/books/vat-filing.html | T1 | Extract | none |
| S53 | https://www.zoho.com/ae/books/academy/taxes-and-compliance/why-choose-zohobooks-as-uae-einvoicing-asp.html | T1 | Extract | published 1 Oct 2026 |
| S54 | https://www.zoho.com/us/books/help/banking/feeds.html (US edition) and https://www.zoho.com/om/books/accounting-software/bank-reconciliation/ (Oman edition) | T1 | Extract | none |
| S55 | https://www.zoho.com/books/api/v3/introduction/ | T1 | Extract (error examples only) | none |
| S56 | https://www.zoho.com/books/kb/reports/audit-trail.html, https://www.zoho.com/books/help/reports/activity.html | T1 | Excerpt only (extraction returned empty) | none |
| S57 | https://www.zoho.com/ae/expense/pricing/ | T1 | Extract | none |
| S58 | https://www.wafeq.com/en (home, USD prices) | T1 | Full | none |
| S59 | https://www.wafeq.com/en-ae/pricing | T1 | Extract, partial | none |
| S60 | https://www.wafeq.com/en-ae/wafeq-ai | T1 | Extract | none |
| S61 | https://www.wafeq.com/en-ae/business-hub/for-business/accounting-cloud-software-in-uae:-revolutionize-your-business-with-wafeq | T1 (vendor blog) | Extract | none |
| S62 | https://www.wafeq.com/en/business-hub/accounting-software-with-api-how-to-choose-one-and-build-reliable-integrations-in-the-uae-and-ksa | T1 (vendor blog) | Extract | none |
| S63 | https://www.wafeq.com/en-ae/tax-and-reporting/uae-fta-e-invoicing-what-your-accounting-system-must-support-before-the-deadline | T1 (vendor blog) | Extract | none |
| S64 | https://help.wafeq.com/hc/en-ae/articles/26679079675548-Setting-Up-Bank-Rules-to-Automate-Transaction-Classification-and-Reconciliation | T1 | Extract | none |
| S65 | https://help.wafeq.com/hc/en-sa/articles/27930787481244-Approval-Workflow-in-Wafeq | T1 | Excerpt (meta description only) | none |
| S66 | https://www.xero.com/ae/pricing-plans/ | T1 | Extract, partial | none |
| S67 | https://quickbooks.intuit.com/ae/pricing/ | T1 | Extract, partial | none |
| S68 | https://www.g2.com/products/zoho-books/reviews?qs=pros-and-cons | T2 | Extract of page 1; 335 reviews, 4.4 | reviews to 25 Nov 2026 |
| S69 | https://softwarefinder.com/accounting-software/wafeq/reviews | T2 | Extract | undated |
| S70 | https://www.capterra.com/p/275474/Wafeq/reviews/ | T2 | Extract | reviews dated Nov 2022 (over 12 months old) |
| S71 | https://explore.darwinbox.com/org/hr-payroll-software-dubai-uae | T1 | Extract returned one sentence (WPS definition) only | none |
| S72 | https://darwinbox.com/blog/10-best-payroll-software-uae-gcc-middle-east | T1 (vendor blog, self-ranked first) | Extract | modified 25 Jun 2026 |
| S73 | https://www.gartner.com/reviews/market/hcm-suites-for-1000-employee-enterprises/vendor/darwinbox | T2 | Extract; reviewer region not shown | review dated 4 Jun 2026 |

Not reached: G2 pages for Wafeq (page returned no review text), ZenHR (guessed
slug, 404) and Yomly (scrape failed). That is "not found", not proof of no
reviews. The MoF ASP register was not opened, so both ASP accreditation numbers
(Zoho 121988 in S53, Wafeq 129932 in S61) are single-source vendor claims.
`api-docs.zenhr.com` appeared in a search result; it was not opened.

## 2. Vendor tables

### 2.1 Yomly (HR and payroll platform, enterprise-focused)

| Area | What the pages say | Evidence |
|---|---|---|
| Ledger, chart of accounts | Not found on S38, S39 (all read in full). | not found |
| Payroll to finance | Payroll feature list names "General Ledger & JV Codes". "Payroll data connects with your ERP or accounting software, so you can easily track costs, manage journals, or export reports." No account mapping, posting or reversal mechanism described (S39). | verified claim, no mechanism |
| Gratuity | "Yomly calculates gratuity and end-of-service benefits based on UAE labor law." Calculation only; accrual to ledger not found (S39). | claim; accrual not found |
| WPS | "Yomly generates WPS-compliant SIF files required by the UAE Ministry of Labour." Bank layouts not listed (S39). | claim |
| Expense claims | Multi-level approval chains, claim types with limits, cost-centre assignment, automatic exchange rates, mobile receipt photo (app). "Once an expense claim is approved, Yomly automatically syncs with the payroll module so employees get reimbursed as part of their salary cycle." "Set policy limits, flag unusual claims, and require proof." No OCR, VAT, card or accounting-posting wording (S39). | verified claim |
| Bank reconciliation, VAT, e-invoicing, multi-entity ledger | Not found. Multi-country payroll is claimed; "API-based integrations with ERPs, accounting tools" (S38 FAQ). | not found |
| Audit | Payroll "audit-ready"; "detailed payroll and HR reports" (S38). Expense page: "audit trails" in healthcare blurb only. No audit-log specification. | vendor claim |
| API | "Yomly offers API-based integrations" (S38). No public API documentation found in this pass. | not found |
| Pricing | Demo-led, no price (S38, S39). | not published |

### 2.2 ZenHR (HR and payroll platform, MENA, Amman-based)

| Area | What the pages say | Evidence |
|---|---|---|
| Ledger | Not found. ZenHR syncs out to ERP and accounting systems (S41, S42). | not found |
| Accounting integrations | SAP Business One, Dynamics 365 F&O, NetSuite, Odoo, QuickBooks, Xero, SAP ByDesign listed on the home page (S42). Pricing: "ERP Integrations (NetSuite, Microsoft Dynamics, SAP, and more)" and "Accounting Integrations (Quickbooks, Xero, and more)" in both bundles (S41). | verified |
| What the Odoo link does | S41: "Sync General Ledger (GL) accounts from Odoo to ZenHR. Create off-cycle and provision journal entries. Send payroll data as journal entries from ZenHR." S40: the integration can "transfer journal entries for salaries, off-cycle financial transactions, employee settlements, company contributions, expenses, and provisions"; GL accounts are picked from a drop-down of the Odoo chart of accounts; journals can be summarised "by a specific cost center" or at employee level; sending can be manual ("Send to Odoo") or automatic; a retry screen exists for failed posts ("Odoo Events Viewer ... retry sending failed posts"). Cloud Odoo version 15 and later only. | verified (S40 full, but 15 Jun 2025) |
| Provisions | Toggles "Calculate employees' provisions" and "Auto-generate journal entries for employees' provisions", with a choice of method (S40). Which provisions (gratuity, leave, tickets) are covered is not stated on the page. | verified; scope unstated |
| Duplicate-record risk | S40 warns that failing to enter the Odoo contact ID first "may lead to the generation of a duplicate record for the same employee on Odoo". A reconciliation of ZenHR and Odoo identifiers is manual. | verified; weak spot |
| Cost centres, expenses | Home page: "Allocate payroll costs automatically across departments and projects". Cost Center Management and Company Expenses are Advanced Bundle only (S41). | verified |
| WPS and gratuity | UAE: "Built-in WPS reporting", "Cost center allocation", "Automate ESB calculations, deductions, and settlements per labor law requirements" (S42). | claim |
| Audit | "User Activity Log": 6 months retention in Value, 12 months in Advanced (S41). Against the seven-year corporate-tax record rule in first-note L6 this is a short retention for a log; the log is not a ledger audit trail, so treat as indicative. | verified (S41) |
| API | "Open APIs" are Advanced Bundle only (S41). An API documentation site exists (`api-docs.zenhr.com`, search result only). | tier verified; endpoints not read |
| Bank reconciliation, VAT, e-invoicing, OCR | Not found. | not found |
| Pricing | "Quoted per organization based on headcount, countries, and bundle." Value and Advanced bundles; no figures (S41). | not published |

### 2.3 Odoo (Accounting, UAE localisation, Payroll UAE)

| Area | What the docs say | Evidence |
|---|---|---|
| Modules | `l10n_ae` (localisation), `l10n_ae_reports` ("Adds VAT and corporate tax reporting capabilities"), `l10n_ae_pos` (S46). Payroll: `l10n_ae_hr_payroll`, `l10n_ae_hr_payroll_account` (S43). | extract |
| Chart of accounts | "aligned with IFRS and FTA tax requirements", with separate VAT payable and receivable accounts (S46). | extract |
| VAT201 | "The report structure follows the official FTA format and can be exported in both Excel and PDF formats for manual submission." Includes output, input, reverse-charge, zero-rated and exempt (S46). No direct filing found. Edition (Enterprise vs Community) for reports not stated in the extract. | extract; explicit limit |
| Corporate tax | Report with net profit, exempt income, allowable deductions, disallowed expenses. "No default fiscal categories, disallowed expenses, allowable deduction accounts, or exempt income accounts are configured. Users must classify them manually" (S46). | extract; explicit limit |
| Reverse charge, import VAT | Documented (S46). | extract |
| E-invoicing | The Odoo UAE localisation page extract mentions none. Search results show only third-party app-store modules for PINT AE (S50); a forum question asks whether Odoo 19 Online is ready. | not found natively; third-party only |
| Period locks | "Lock Everything" date; admin exceptions per user or for everyone with a reason, logged in chatter on the company record; "Hard Lock date ... is irreversible" (S44). | extract |
| Immutability | SHA-256 hash over name, date, journal, company, debit, credit, account, partner, chained to the previous entry; Secure Entries wizard; "Data Inalterability Check Report" (S45). | extract |
| Bank feeds | Auto-sync every twelve hours; providers Plaid (US, Canada: not UAE), Yodlee (Europe: not UAE), Salt Edge ("worldwide", the only one that could cover the UAE), Enable Banking (Scandinavia: not UAE). UAE institutions not named; "Some providers restrict refreshes to once per day" (S47). | extract; UAE coverage not found |
| Reconciliation | Reconciliation models for automatic matching (search excerpt of v17 docs; Odoo 18.3 forum thread complains the model-based matching changed). Not read in full. | excerpt |
| Payroll posting | "The accounts are linked to each payroll rule as a debit or credit"; a draft entry is generated per employee or per run; "a warning is raised if it is not balanced and it will not generate the entry" (S43). | extract |
| End-of-service | Eligible after one year. 21 days per year "for the first five years" (daily wage = basic / 30), and "more than 5 years ... 30 days of salary for each year they spent". The extract does not mention a two-years'-wage cap or the 21-then-30 split in Article 51 (first-note L1). Monthly EOS provision rule: "Monthly Wage / 30 x 21 / 12" under five years, "Monthly Wage / 30 x 30 / 12" over five; "not shown to the employee ... only for internal use". Leave provision too. | extract; **possible mismatch with Art. 51 (unverified, test it by running a payslip)** |
| Multi-company | "Multi-Company" is listed against the Custom plan (S49). | extract |
| API | JSON-2 API (new in 19.0): "Access to data via the external API is only available on Custom Odoo pricing plans. Access to the external API is not available on One App Free or Standard plans." XML-RPC and JSON-RPC deprecated, scheduled for removal in Odoo 22 (fall 2028). API keys expire in at most three months. Each call is its own transaction (S48). Webhooks: not stated. | full text; explicit limits |
| OCR | "AI to scan vendor bills & expenses" is an In-App-Purchase credit, not included in plans (S49). | extract |
| Pricing | Standard about US$31.10 per user per month on annual billing and US$38.90 monthly; Custom about US$61.00 and US$76.20; a One App Free tier. The extract was garbled, so read these as approximate (S49). | extract; verify |

### 2.4 Zoho Books (UAE edition) and Zoho Expense

| Area | What the pages say | Evidence |
|---|---|---|
| Plans (AED per org per month, monthly then annual) | Standard 69 / 60 (3 users); Professional 129 / 90 (5 users); Premium 159 / 120 (10 users); Elite 349 / 280; Ultimate 799 / 660 (S51). | extract |
| VAT | "Zoho Books is recognised as a Digital Tax Integrator by the Federal Tax Authority ... directly file VAT returns with the EmaraTax portal"; "Seamlessly file your VAT 201 report to the EmaraTax portal with just a click"; Voluntary Disclosure returns supported (S52). "Direct VAT filing" listed from Standard (S51). Direct filing to the FTA is something Odoo and Wafeq pages do not claim. | extract; vendor claim |
| E-invoicing | "Zoho Software Trading LLC is an eInvoicing Accredited Service Provider in the UAE (with accreditation number 121988)"; "eInvoicing addon" in Professional (S51, S53). Register not opened. | single-source claim |
| Corporate tax | "Corporate Tax compliance" from Professional (S51). | extract |
| Period lock | "Enable transaction period locking" from Standard (S51). Mechanics (who can unlock, reason capture) not read. | tier verified; mechanics not found |
| Approvals | "Setup sales and purchase approvals" and "Create custom user roles" from Professional (S51). | extract |
| Multi-currency | From Professional (S51). | extract |
| Budgets, fixed assets, cash-flow forecast | Premium (S51). | extract |
| Bank feeds | "fetched every 24 hours ... for the banks that don't require multi-factor authentication"; if MFA, "manual refresh is limited to once a day". That page is the US edition (not UAE; kept only as the sole evidence of the feed mechanism) (S54). UAE bank list: **not found**. A Zoho community result says feeds are not available on the Free plan (search excerpt). | extract; UAE coverage not found |
| Reconciliation | "best match" and "possible matches"; multi-line matching; "custom bank rules to even automatically create transactions"; duplicate detection; PDF reconciliation statements (Oman edition page, not UAE; sole evidence of the matching feature, S54). | extract |
| Audit trail | "lets you view Audit Trail, through which you can find out how, when and who modified a transaction" (search excerpt, S56). Contents of deleted records, export, tamper evidence: not found. | excerpt |
| API | Public REST API; "API Access" from Standard (S51). The page extract shows only error examples (a message citing "maximum call rate limit of 1000"); the unit and plan scaling were not captured (S55). | partial |
| Zoho Expense | Free (3 users): "Receipt capture with AI-powered OCR", GPS mileage, accounting integrations, multi-currency. Standard adds corporate card management, "Real-time card feeds for Visa & Mastercard", multiple policies, cash advances. Premium adds live budget tracking and advanced approval management (S57). Prices shown as "AED 18 11" and "AED 33 22" per user per month; the page does not make clear which figure is monthly and which annual, so no price is stated here. | extract; price ambiguous |
| Payroll posting | See first note S19, S20: gratuity accrual journals to Zoho Books (22 Jan 2026 entry). | verified in first note |

### 2.5 Wafeq (UAE and wider; closest UAE-native bookkeeping product)

| Area | What the pages say | Evidence |
|---|---|---|
| Positioning | Accounting, e-invoicing, payroll, inventory; "over 40 financial reports"; branches and multiple organisations; "Consolidated financial statements for multiple organizations in any reporting currency" (S58). | full |
| Plans, UAE page (AED) | Starter AED 69 monthly or AED 57 on annual billing; Plus AED 99 / AED 80; Premium AED 249 / AED 200 (S61, S62). Home page (USD): Starter 32 / 26, Plus 39 / 32, Premium 67 / 55, Enterprise custom (S58). | full (S58); extract (S61, S62) |
| **Plan-tier conflict** | The UAE pricing page extract lists "Bank integrations" under Starter and "E-invoicing Platform API" under Plus (S59). The home page lists "Bank integrations" and "Advanced reconciliation engine" only under Enterprise and "Control document approvals (Approval flows)" under Premium (S58), while the help article says the approval workflow "is now available for all organizations" (S65). A reviewer says bank integration was moved to the most expensive plan without notice (S69, undated). The pages disagree; check the live plan before quoting. | conflict stated, not resolved |
| OCR | "Upload single bills, upload in bulk, or send them via WhatsApp." Scan caps per month by plan: 20, 100, 500, unlimited at Enterprise (S58). Forwarding bills to an Inbox creates drafts (S58, S61). Arabic supported. | full |
| Bank feeds | "Wafeq's live bank connection in the UAE is Wio" (S61): imports the past 30 days, live balance, beneficiary sync, "Pay through bank" with role approval and OTP, then auto reconcile. That implies other UAE banks are not live feeds; statement import otherwise. | extract; vendor blog |
| Reconciliation | Bank rules: first matching rule wins, drag to reorder, rule applies to the preview and to future transactions, optional auto-reconcile (S64). "Advanced reconciliation engine" is an Enterprise line (S58). | extract |
| VAT | "Wafeq generates your VAT return automatically in your tax authority format, ready for submission" (S58); a VAT checklist flags problems "because transactions without a tax rate are excluded from the report until corrected" (S61). Direct submission to the FTA: **not found**. | full / extract |
| AI | "Ahead of the deadline it books what's still pending, reconciles your bank, flags invoices and bills that should be written off and prepares the return. You review it and file." "Nothing is posted to your books without your approval." "Locks the period so nothing lands in it by mistake." Anomaly flags: "a supplier paid twice, money in suspense with no bill, a cost far outside its usual range, a month with no payroll, the wrong VAT on a line" (S60). A Claude connector is mentioned. | extract; vendor claim, no sample output |
| E-invoicing | "Wafeq's e-invoicing page lists it as an Accredited Service Provider (accreditation #129932)"; "Once an invoice has been reported to Peppol and the FTA, the reported fields can no longer be edited"; corrections by void and credit note (S61). Register not opened. | single-source claim |
| Approvals | Approval flows (Premium per S58) and "over 60 permissions" (S58). Multi-level and self-approval rules not found (S65 read as meta text only). | partial |
| Audit | "Track document changes (History)" from Plus (S58). Tamper-evidence, hash chain, hard lock: not found. | partial |
| Multi-entity | Branches (1 free on Plus, unlimited on Premium); consolidation on Premium, and "Advanced consolidation with intercompany eliminations (paid add-on)" at Enterprise (S58). | full |
| Payroll | Premium: payroll, employees, employee expense claims "streamlined with payroll" (S58). Gratuity accrual and WPS file: not found. | claim; accrual not found |
| API | REST API at `api.wafeq.com/v1`, API key and OAuth; accounts, projects, cost centres are API objects; idempotency keys. "Webhooks are documented for the ... UAE e-invoicing portal" (the extract also named a Saudi API: not UAE). For the Public API, the documented approach is incremental polling." Plans: e-invoicing API on Plus; advanced ERP API on Enterprise (S62). | extract; explicit limit |
| Cost centres, projects | From Plus (S58). | full |

### 2.6 Xero, QuickBooks (reference only, UAE pages)

| Product | What was seen | Evidence |
|---|---|---|
| Xero AE | Page shows dollar prices: Premium "$8.20 per month for the first 3 months, then $82"; Lite $7. Multi-currency Premium only; "Auto-reconcile transactions" optional at $5 on Starter, included above; "Smart Document Capture" in all plans; bulk reconcile from Standard. Starter and Standard prices were not captured. UAE VAT return, UAE bank feeds, payroll: not captured (S66). | extract, partial |
| QuickBooks AE | Prices in AED but "you'll be billed in US dollars": Simple Start AED 84.47, Plus AED 194.64, Advanced AED 359.91 per month on the displayed monthly rate; "Automated bank feeds", multi-currency, workflow automation and custom report builder in Advanced (S67). Intuit's help says payroll in the global edition is recorded by manual journal (first-note S24). UAE VAT return not captured. | extract, partial |
| Qoyod | UAE availability **not found**; search results show Saudi-only pricing and e-invoicing. Dropped per owner scope. | not found |
| "Bayzat Books" | **Not found.** A search returns only Bayzat's accounting integration pages (first-note S2) and an unrelated product named BayziBook. | not found |

### 2.7 Darwinbox (enterprise HCM, India-origin; UAE offering only)

Evidence is thin: the UAE payroll landing page extract (S71) returned only a
generic WPS definition, and the vendor blog (S72) is a vendor ranking itself
first. Nothing below was read in full. Treat every cell as "vendor claim".

| Area | What the pages say | Evidence |
|---|---|---|
| UAE payroll | "Native payroll across the GCC with WPS-format file generation"; "End-of-service benefit calculation and national pension contributions by country"; "Nationalization tracking, including Emiratisation"; Arabic and bilingual payslips; multi-currency (S72). Only the UAE items count here. | vendor claim |
| Finance view | "regional labor cost and end-of-service liabilities can be viewed together" (S72). That is a reporting claim; GL posting and accrual journals: **not found**. | vendor claim; accrual not found |
| Ledger, bank reconciliation, VAT, e-invoicing | Not found (S71, S72). | not found |
| Accounting integrations | The search for Darwinbox finance, ERP and expense pages on the vendor domain returned no results; named ERPs, journal mechanism and mapping: **not found**. | not found |
| Expense and travel | Not found for the UAE offering in this pass (no page retrieved). | not found |
| WPS layouts | "WPS-format file generation" only; per-bank layouts not stated. | claim |
| Multi-entity | "multiple currencies" and multi-country claimed; UAE entity features not read. | claim |
| API | Not found. | not found |
| Pricing | No UAE price or tier found; sales-led assumed but not confirmed. | not found |

## 3. Feature matrix (all eight)

Cell key: Y = stated on a page read (verified or extract); C = vendor claim, no
mechanism; I = integration out only; N/F = not found (absence from marketing,
not proof). Bayzat and Keka come from the first note.

| Capability | Bayzat | Keka | Yomly | ZenHR | Odoo | Zoho Payroll + Books | Zoho Books alone | Wafeq |
|---|---|---|---|---|---|---|---|---|
| Native ledger, chart of accounts | N/F | N/F | N/F | N/F | Y | Y (Books) | Y | Y |
| Journals, manual journals | I | I (JV file) | I | I | Y | Y | Y (templates, Standard) | Y (Starter) |
| Period lock | N/F | N/F | N/F | N/F | Y (lock plus irreversible hard lock) | Y (Standard) | Y | C (AI "locks the period") |
| Hash or tamper evidence | N/F | N/F | N/F | N/F | Y (SHA-256 chain) | N/F | N/F | N/F |
| Bank feeds | N/F | N/F | N/F | N/F | Y (providers; UAE not stated) | N/F UAE | Y (UAE list not found) | Y (Wio live; others contested) |
| Rules and auto-match | N/F | N/F | N/F | N/F | Y (models) | N/F | Y (bank rules) | Y (rules; advanced engine Enterprise) |
| Bill and receipt OCR | Y (expense receipts) | Y (expenses) | Partly (photo; OCR not stated) | N/F | Paid credits | N/F | Y (Zoho Expense) | Y (caps by plan; WhatsApp) |
| Approvals, segregation of duties | Y (AP initiator/authoriser) | Y (expense levels; roles by plan) | Y (claims) | Y (cycles; cost-centre tier) | Y (roles; rules not read) | Y (pay run approval) | Y (Professional) | Y (Premium or all; conflict) |
| VAT201 preparation | N/F | N/F | N/F | N/F | Y (manual submission) | N/F | Y (direct FTA filing) | Y (not direct filing) |
| E-invoicing readiness | N/F | N/F | N/F | N/F | Third-party only | N/F | Y (ASP claim 121988) | Y (ASP claim 129932) |
| Payroll journal posting | Y (QuickBooks, Xero, NetSuite) | Y (JV, Zoho, Tally) | C | Y (Odoo and others) | Y (rule-linked accounts) | Y | Y | N/F |
| Gratuity accrual to GL | N/F | N/F | N/F (calc only) | Y (provision journals, scope unstated) | Y (EOS provision; Art. 51 fit unverified) | Y | Y | N/F |
| Expense and cards | Y (cards, AP) | Y (no cards) | Y (claims) | Y (claims) | Y (module) | via Zoho Expense | Y (Standard: card feeds) | Y (claims) |
| Multi-entity | C | Add-on | C | Y (multi-branch) | Y (Custom plan) | Y | Y (not detailed) | Y (branches; consolidation) |
| Audit trail | C | N/F | C | Y (6 or 12 month log) | Y (chatter; lock exceptions) | Y (listed) | Y (excerpt) | Y (history, Plus) |
| Core reports (TB, GL, P&L, BS, cash flow, ageing) | N/F | N/F | N/F | N/F | Not read | Not read | Not read | "over 40 reports" |
| API and webhooks | Not found | Add-on | Not found | Advanced Bundle | Custom plan only | Y | Y (Standard); webhooks: user report of flaky behaviour | REST; polling, no webhooks documented |
| Entry price (UAE) | Not published | Not published | Not published | Not published | US$31.10 per user (approx.) | AED 35 per org (Standard payroll) | AED 60 to 69 per org | AED 57 to 69 per org |

**Darwinbox column (added).** Native ledger N/F; journals N/F; period lock N/F;
tamper evidence N/F; bank feeds N/F; rules N/F; OCR N/F; approvals not read;
VAT201 N/F; e-invoicing N/F; payroll journal posting not found (view only, C);
gratuity accrual to GL N/F (EOSB calculation, C); expense and cards N/F; multi-entity
C; audit trail not read; core reports N/F; API N/F; price not published.
Source S71 to S73; the evidence is the thinnest of all nine.

I did not read any vendor's trial-balance, general-ledger, balance-sheet,
cash-flow or ageing report definitions. Zoho and Odoo certainly ship them; do
not claim a reporting lead without a live comparison.

## 4. Where the six named competitors are weak (verified gaps)

- **Bayzat, Keka, Yomly, ZenHR**: HR vendors; none shows a ledger, bank
  reconciliation, VAT or period lock on any page read (S1 to S16, S38 to S42).
- **Odoo**: VAT201 is for manual submission; corporate-tax categories are not
  preconfigured; external API only on the Custom plan; OCR is paid credits;
  UAE e-invoicing is third-party; EOS logic needs checking against Art. 51
  (S43, S46, S48, S49).
- **Zoho Books**: bank-feed provider list for the UAE not published on pages
  read; audit-trail depth not shown; API and webhook reports from users (section 6).
- **Wafeq**: no public-API webhooks documented; plan tiers contradict each
  other; no payroll accrual found; direct filing to the FTA not found.

## 5. Ranked list: 20 capabilities that would put the product clearly ahead

Evidence label: **verified gap** = a page read or an explicit vendor limit shows
it; **likely gap** = not found on the vendors' own pages (weak evidence);
**unverified** = depends on something I could not check. Segment: B bank, S SME,
both. "Prove" means what a browser demo can show without live bank links. The
ranking puts what the bank's auditor will test first and what the SME feels
daily next. Items 1 to 8 are bank-led; 9 to 15 are SME-led; 16 to 20 are
differentiators.

| # | Capability | Seg. | Evidence | Why it matters |
|---|---|---|---|---|
| 1 | **Maker-checker across the whole chain**: preparer, approver, GL poster and payment-file releaser must be four different people, enforced and shown | B | likely gap (no competitor shows all four; Bayzat AP has two roles, S8) | The control a bank's internal audit tests first |
| 2 | **Immutable ledger with reversal-only correction and a downloadable integrity report**, matching Odoo's hash chain and adding payroll-to-GL tie-out | B | parity (Odoo S45); lead only if tie-out is added | A bank will not accept an editable sub-ledger |
| 3 | **Hard period lock with logged, reasoned exceptions** (Odoo model) plus a close checklist | B and S | verified parity with Odoo; Zoho and Wafeq detail not read | Stops silent change after reporting |
| 4 | **Gratuity accrual per Article 51** (21 then 30 days, two-year cap, part-year, unpaid days excluded) posted monthly with a roll-forward report and as-at-date liability tied to the GL | B and S | verified gap against Odoo (wording does not show the cap, S43); Zoho and ZenHR do accrue | Audited balance-sheet liability; correctness is the lead |
| 5 | **Per-bank-account reconciliation of WPS and salary payments against the imported statement**, with an exceptions queue | B and S | likely gap (no HR vendor shows it; Zoho and Wafeq do it for their own ledgers) | Closes approved payroll to cleared cash |
| 6 | **Dimensional posting with split allocation** (entity, branch, department, project; 60/40 for shared staff) | B | likely gap | Branch and department P&L |
| 7 | **Intercompany recharge with elimination** | B | likely gap (Wafeq eliminations are a paid add-on, S58) | Group structures |
| 8 | **Full API and webhooks on every plan**: journal, ledger, approval endpoints; signed webhooks on posting and approval | B and S | verified gap (Odoo API Custom only S48; Wafeq no public webhooks S62; ZenHR Advanced only S41; Keka add-on S12) | Bank core integration; packaging lead |
| 9 | **VAT201 working prepared from ledger tags, with drill-down to each source line and the FTA box mapping**, then a filing-ready export | S, then B | verified gap vs Odoo ("manual submission", S46); Zoho files directly (S52) | Removes spreadsheet reconciliation each quarter |
| 10 | **Direct VAT filing to the FTA portal** (via an accredited integrator route) after counsel confirms the route | S | verified gap vs Odoo and Wafeq; Zoho has it (S52) | Parity with Zoho, lead over Odoo and Wafeq |
| 11 | **Bill and receipt capture by OCR with supplier TRN check, VAT split and duplicate detection**, one-click draft journal | S | Zoho Expense and Wafeq have OCR (S57, S58); duplicate and TRN checks not found | Highest daily typing saved |
| 12 | **Bank rules with a preview and a safe auto-post limit**, plus automatic match of payroll batches | S | parity with Wafeq rules (S64); batch match likely gap | Cuts reconciliation time |
| 13 | **Corporate-tax tagging preconfigured for UAE** (allowable, disallowed, exempt categories) with a schedule | S and B | verified gap vs Odoo ("No default ... configured", S46) | Less setup, fewer errors |
| 14 | **Leave-pay and air-ticket provisions as GL accruals** | S and B | likely gap (Odoo has leave provision, S43; ticket accrual not found) | Unrecorded liabilities are an audit finding |
| 15 | **Pay-run controls for the 2026 wage rules** (first-of-month due date, 85% test, exclusions), strictly as configurable parameters | S | likely gap | SMEs cannot track the rule change by hand; disclose Q1 for banks |
| 16 | **Tamper-evident audit pack export**: who, when, before and after, tied to source documents, retained for the legal period | B | likely gap (ZenHR log 6 or 12 months, S41) | Auditor self-service |
| 17 | **Anomaly flags with stated reasons** (double payment, missing payroll month, wrong VAT code, off-range cost) but human-approved before posting | S | parity with Wafeq's claim (S60); no sample output seen | Fewer month-end surprises |
| 18 | **Employee expense-to-VAT recovery split** feeding the return, with a partial-exemption flag for banks | S and B | likely gap | Open point Q2 in the first note |
| 19 | **E-invoicing intake for supplier invoices** (PINT-AE validation and field checks), scope switch per entity (bank may be out of scope) | S | verified gap vs Odoo (third-party only); Zoho and Wafeq claim ASP status | Timing and scope need a tax adviser |
| 20 | **Statement-of-affairs reports as standard**: trial balance, GL, P&L, balance sheet, cash flow, ageing, each tied to journals with export | S and B | unverified (not read for any vendor) | Table stakes; prove it, do not claim a lead |

### 5.1 Before and after, and how to prove it

Steps are what an operator does today against what the product should do.

1. **Maker-checker.** Before: one finance user prepares, approves, and uploads
   the file. After: preparer cannot approve; approver cannot post; releaser must
   be a third person. Prove: log in as one user, try to approve own run, get
   refused with the rule shown; the audit entry names the blocked attempt.
2. **Immutable ledger.** Before: edit a posted entry and hope nobody notices.
   After: post is final; reversal creates a contra-entry. Prove: post, try to edit
   (blocked), reverse, show both lines and download the integrity report.
3. **Period lock.** Before: backdate an entry after VAT filing. After: lock
   the month, attempt backdate, see the block and the exception request with
   reason. Prove: lock, attempt, grant a time-boxed exception, show the log.
4. **Gratuity accrual.** Before: HR computes in a sheet, finance books a lump
   at year-end. After: monthly accrual journal and roll-forward (opening, charge,
   paid, closing). Prove: run two months, open the liability as at 30 June and
   tie it to the GL; test an employee over five years and one past the cap, and
   one with unpaid leave.
5. **Payment-to-statement reconciliation.** Before: tick off a bank statement
   against the SIF by hand. After: upload a statement CSV, auto-match, queue the
   exceptions. Prove: sample statement with one short payment and one return.
6. **Dimensional posting.** Before: allocate payroll in a spreadsheet. After:
   rule-based split at post time. Prove: split one employee 60/40, show both P&L
   lines and the journal.
7. **Intercompany recharge.** Before: manual journal in each entity. After:
   paired entries with elimination. Prove: post a recharge and show the
   consolidated view with no residual.
8. **API and webhooks.** Before: nightly CSV export. After: signed event on
   posting. Prove: show the OpenAPI spec and a test webhook firing on a posted journal.
9. **VAT201 working.** Before: pull sales and purchase reports and rebuild
   boxes in a sheet. After: boxes populated with drill-down. Prove: open a box,
   see each source line, change a tax code, watch the box move.
10. **Direct filing.** Before: key the return into the portal. After: one
    reviewed submission. Prove only in a test or sandbox environment, and only after counsel
    confirms the route and the FTA integrator requirements.
11. **OCR capture.** Before: key bill header and lines. After: upload, review,
    post. Prove: upload a sample UAE tax invoice; show the TRN check, VAT split
    and a duplicate warning on a second upload.
12. **Bank rules.** Before: categorise each line. After: rule matches, preview
    shows the effect before saving. Prove: create a rule from a transaction, show
    the preview, and the auto-post limit.
13. **Corporate-tax tagging.** Before: classify at filing time. After: tag at
    account setup with defaults. Prove: open the schedule with defaults filled.
14. **Leave and ticket provisions.** Before: not booked. After: monthly
    provision journal by employee. Prove: provision balance by employee and the journal behind it.
15. **Pay-run controls.** Before: a calendar reminder. After: due-date alert,
    85% calculation, exclusions with reasons. Prove: run a late payroll and show
    the alert and the maths.
16. **Audit pack.** Before: auditors request exports by email. After: a
    generated pack with change history. Prove: one-click export for a closed month.
17. **Anomaly flags.** Before: found by the accountant after the fact. After:
    flagged before approval with a reason. Prove: seed a double payment and show the flag.
18. **VAT recovery on claims.** Before: employees' receipts ignored or all
    recovered. After: recoverable versus blocked split. Prove: submit a receipt
    and show the VAT working.
19. **E-invoice intake.** Before: PDFs by email. After: structured invoice
    validated and booked. Prove: ingest a sample structured file; scope decided per entity.
20. **Reports.** Before: export to Excel and rebuild. After: standard reports
    tied to journals. Prove: trial balance equals the sum of journals; GL
    drill-down from each statement line.

### 5.2 Where Darwinbox changes the ranking

It does not move any evidence label. Its UAE page evidence is too thin to show a
ledger, accrual or integration mechanism, so items 1 to 8 stay "likely gap"
against it. Its pitch is the combined view of labour cost and end-of-service
liability (S72); item 4 (accrual tied to the GL) is the answer to that claim.

## 6. Weak spots users report (dated)

Review evidence is thin for Yomly and ZenHR (none found). Dates are as shown on
the page; items over 12 months are marked.

**Zoho Books (G2, S68; 335 reviews, 4.4; regions: 180 Asia, 18 Middle East)**
- "Extremely poor customer support and lack of accountability ... I am unable
  to create or update invoices, and all my recurring invoices are stuck in a
  suspended state." (Small business, 0.5 of 5, updated 2 Nov 2026.)
- "Bank reconciliation is often unreliable, causing tedious manual
  troubleshooting. Support responsiveness is frequently reported as slow."
  (Business owner, 5 of 5 overall, updated 6 Jul 2026.)
- "Sometimes bank feeds are delayed or transactions do not sync accurately"
  (undated; reviewer refers to Indian banking: not UAE, shown only as the sole evidence of feed delay in general).
- "flaky webhook behavior and narrow API payload structure ... three of the
  webhook triggers silently failed" and "CSV import ... rejected the whole file"
  (Mid-market, 22 Oct 2026, incentivised review).
- Reviewer regions are mostly Asia (180 of 335) and Middle East 18; none of the quoted
  complaints is shown as UAE. Treat them as general product evidence (not UAE).
  UAE feed coverage is itself unpublished (section 2.4).

**Wafeq**
- "After months of paying them, they suddenly removed the bank integrations
  feature from the starter plan and moved it to their most expensive plan ...
  their plans page was still showing bank integrations as included in my
  package." (softwarefinder, undated; S69.) The current UAE pricing page extract
  shows bank integrations under Starter (S59), the USD home page shows it under
  Enterprise (S58). Unresolved.
- Capterra reviews seen are all five-star and dated 4 to 8 Nov 2022 (S70): over
  12 months old and clustered; give them no weight.
- G2 review text for Wafeq was not retrievable.

**Odoo**
- A forum thread asks how to restore the old three-pane bank reconciliation
  screen after Odoo 18.3 changed it (search excerpt, undated). Not read.

**ZenHR**
- No review found. The vendor's own help article warns of duplicate employee
  records in Odoo if identifiers are not matched first (S40, June 2025).

**Darwinbox (not UAE-specific)**
- Gartner Peer Insights, 4 Jun 2026: "communication issues during payroll
  setup"; "All modules except Payroll and Leave and attendance are very good for
  us." Reviewer region not shown, so this is general evidence only (not UAE; S73).
- G2 page for Darwinbox could not be extracted (empty result). No UAE-specific
  complaint found.

**Yomly, Bayzat, Keka**
- Yomly: none found. Bayzat and Keka: see first note section 4.

## 7. Open questions and limits

- **Q-A.** Does the first client sit in ADGM or DIFC (or another free zone)?
  If yes, DEWS and free-zone rules would matter; nothing in this note covers
  them. Abu Dhabi emirate-level specifics were not researched in this pass.
- **Q-B.** Does the bank want the product ledger as a sub-ledger only (24d) or
  as a book of record? Odoo-style hard lock and hash chaining matter more in the
  second case.
- **Q-C.** Odoo EOS: run a payslip for an employee with seven years to see
  whether the over-five-years rule follows Article 51.
- **Not established:** Darwinbox UAE accounting integrations, expense, API and pricing; Zoho UAE bank-feed institutions; Zoho audit-trail depth;
  Wafeq approval mechanics; Odoo reconciliation models in full; the e-invoicing
  ASP register entries for Zoho and Wafeq; ZenHR API endpoints; Yomly and ZenHR
  reviews and prices; report definitions for any vendor; Xero Starter and
  Standard prices and UAE VAT.
- Do not quote any figure from this note to the owner as fact without opening
  the live page first; several prices were read through extraction.
