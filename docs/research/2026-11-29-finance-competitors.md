# Finance side of Keka and Bayzat: what exists today, and where to beat them

Retrieved 2026-11-29. Read-only research; no product code touched.
Scope: finance, bookkeeping, expenses and payments, as seen by a UAE SME and
by a UAE bank as first client. Reference points: Zoho, Odoo, Xero/QuickBooks,
UAE bank WPS channels.

## 0. Read this first

1. **Neither Keka nor Bayzat shows a ledger.** On every page read, both
   integrate outward to an accounting system and post payroll journals.
   "Bookkeeping" on Bayzat's page title means that integration (S4). Result
   for an internal ledger: **not found**, which is not proof it is absent.
2. **Bayzat is further ahead on money movement** (prepaid Mastercard cards,
   accounts payable, cross-border payments, S5, S6, S7). **Keka is further
   ahead on UAE payroll depth and plan transparency** (S11, S12) but its
   expense page mentions no cards and no VAT (S13).
3. **Zoho Payroll UAE is the finance benchmark both should be measured
   against**: it posts monthly gratuity accrual to Zoho Books as a journal and
   reports gratuity liability by date (S20, S19). Neither vendor page read
   shows this.
4. **The bank client changes the brief.** MOHRE Resolution 340 of 2026,
   Article 4(10), lists "Banks and financial institutions" among the cases
   "excluded from the Wage Protection System" (S30). The bank's headline
   needs are therefore GL posting, accruals, cost centres, segregation of
   duties and audit, not SIF generation. See section 5, open question Q1.
5. **Pricing is not published** by either vendor (sections 2.1 and 2.2). Do not quote
   figures to the owner as fact.

Evidence labels used below:

- **verified**: the source states it, and I opened the page.
- **excerpt**: seen only in a search excerpt or a model extraction of the
  page; not opened in full. Treat as unconfirmed.
- **vendor claim**: marketing wording, no mechanism shown.
- **not found**: searched, nothing seen. Not the same as "absent".
- Vendor feature claims are single-source (the vendor's own page) unless two
  source IDs are cited. "Model extraction" means a tool returned an answer
  or quotes drawn from the page, not the page itself.
- Tiers: **T1** vendor or official primary source; **T2** reputable
  secondary (review platform, law-firm or big-four note); **T3** other
  (blogs, partners, competitors).

## 1. Source register

All retrieved 2026-11-29. "Page date" is what the page itself shows.

| ID | URL | Tier | Opened? | Page date |
|---|---|---|---|---|
| S1 | https://www.bayzat.com/payroll | T1 | full | none shown |
| S2 | https://www.bayzat.com/accounting-integration | T1 | full | none |
| S3 | https://bayzathelp.zendesk.com/hc/en-gb/articles/14343254075409-Introduction-to-Accounting-Integration | T1 | full | none |
| S4 | https://www.bayzat.com/integrations/quickbooks | T1 | full | "Last updated October 2026" |
| S5 | https://www.bayzat.com/corporate-cards | T1 | full | none |
| S6 | https://www.bayzat.com/finance | T1 | full | none |
| S7 | https://www.bayzat.com/accounts-payable | T1 | full (markdown) | none |
| S8 | https://bayzathelp.zendesk.com/hc/en-gb/articles/32822973364625-Accounts-Payable-Partial-Payment | T1 | full | none |
| S9 | https://www.bayzat.com/work-expenses | T1 | full | none |
| S10 | https://www.bayzat.com/integrations/all (Tally, SAP, Dynamics, Workday, Airbase claims) | T1 | excerpt | none |
| S11 | https://www.keka.com/ae/payroll-software | T1 | full | modified 2026-09-10 |
| S12 | https://www.keka.com/ae/pricing | T1 | full | modified 2026-10-15 |
| S13 | https://www.keka.com/ae/expense-management-software | T1 | full (markdown) | modified 2026-09-10 |
| S14 | https://help.keka.com/hc/en-us/articles/39946770475153-Accounting-Integration-with-Zoho-Books | T1 | full | none |
| S15 | https://www.keka.com/marketplace/app/tallyforpayroll and /zohobooksforpayroll | T1 | excerpt | none |
| S16 | https://developers.keka.com/ and /docs/getting-started-with-webhooks | T1 | excerpt; the reference index page returned no extractable endpoint list | reference page modified 2025-11-06 |
| S17 | https://www.g2.com/products/bayzat-bayzat/reviews?qs=pros-and-cons | T2 | page 1 of 2 only (about 10 of 14 reviews) | reviews 2021 to Aug 2026 |
| S18 | https://www.g2.com/products/keka/reviews?qs=pros-and-cons | T2 | model extraction only | reviews to 2026-11-26 |
| S19 | https://www.zoho.com/en-ae/payroll/pricing-comparison/ | T1 | full | none |
| S20 | https://www.zoho.com/en-ae/payroll/whats-new/ | T1 | model extraction (quotes) | entries 2024 to 2026 |
| S21 | https://www.zoho.com/en-ae/payroll/academy/payroll-operations/wps-payroll-software.html | T1 | excerpt | none |
| S22 | https://www.odoo.com/documentation/20.0/applications/finance/fiscal_localizations/united_arab_emirates.html | T1 | excerpt | v20.0 docs |
| S23 | https://www.odoo.com/documentation/20.0/applications/hr/payroll/payroll_localizations/united_arab_emirates.html | T1 | excerpt | v20.0 docs |
| S24 | https://quickbooks.intuit.com/learn-support/en-global/help-article/journal-entries/recording-payroll-transactions-manually/L3yNUtHNu_ROW_en | T1 | excerpt | none |
| S25 | https://www.xero.com/accounting-software/payroll/ | T1 | excerpt | none |
| S26 | https://peoplemanagingpeople.com/tools/keka-hr-review/ | T3 | excerpt | undated |
| S27 | https://www.selectsoftwarereviews.com/reviews/keka | T3 | excerpt | undated |
| S28 | https://www.zimyo.me/insights/alternative-to-bayzat/ and https://hrx360.com/hrx360-vs-bayzat | T3 (competitors) | excerpt | undated |
| S29 | https://uaelegislation.gov.ae/en/legislations/1541/download (Decree-Law 33/2021) and the MOHRE copy | T1 | Article 51 via verbatim-quote extraction of the 46-page official PDF | in force |
| S30 | https://www.mohre.gov.ae/assets/download/1f19ab7b/Ministerial%20Resolution%20No.%200340%20of%202026.pdf.aspx | T1 | full | issued 2026-05-12 |
| S31 | https://www.mohre.gov.ae/en/guidance-and-awareness-portal-new/wages-protection-system | T1 | full | modified 2026-11-23 |
| S32 | https://mof.gov.ae/wp-content/uploads/2026/10/Ministerial-Decision-No.-197-of-2026-%E2%80%93-Amending-Certain-Provisions-of-Ministerial-Decision-No.-243-of-2025-on-the-Electronic-Invoicing-System_En.pdf | T1 | model extraction (quotes) | in force 2026-10-01 |
| S33 | https://globaltaxnews.ey.com/news/2025-1964-uae-ministry-of-finance-publishes-ministerial-decisions-on-e-invoicing | T2 | excerpt | 2025-09-30 (over 12 months old) |
| S34 | https://uaelegislation.gov.ae/en/legislations/1582/download (Decree-Law 47/2022) | T1 | excerpt | in force |
| S35 | https://tax.gov.ae/en/media.centre/news/pr.28082025.aspx | T1 | excerpt | 2025-08-28 (over 12 months old) |
| S36 | https://uaelegislation.gov.ae/en/legislations/1227/download (Decree-Law 8/2017, VAT) | T1 | excerpt | in force |
| S37 | https://www.lexofordservices.com/insights/uae-e-invoicing-timeline/ | T3 | excerpt | checked 2026-11-24 |

Existing repo notes that overlap (not re-verified here, read them before
building): `2026-11-25-wps-resolution-340.md`, `2026-11-25-wps-sif-layout.md`,
`2026-11-26-labour-law-primary.md`, `2026-11-26-vat-einvoicing-primary.md`,
`2026-11-26-gpssa-primary.md`, `2026-11-26-pdpl-primary.md`,
`2026-11-25-uae-spend-ap-specialists.md`.

Correction to `2026-11-25-wps-resolution-340.md`: that note says the text was
not read. I have now read the signed PDF (S30). Article 1 (due date),
Article 2 (85%) and Article 4 (exclusions) are quoted in section 5.

## 2. Vendor tables

### 2.1 Bayzat (bayzat.com)

| Area | What the pages say | Evidence |
|---|---|---|
| Payroll journals and GL export | QuickBooks page: "Each Bayzat pay run posts to QuickBooks as a structured journal entry." Also "Map Bayzat payroll components to your QuickBooks chart of accounts once and reuse it." Sync table: payroll journals Bayzat to QuickBooks after each run; approved expenses after approval; chart of accounts QuickBooks to Bayzat (S4). | verified, T1 |
| Which accounting systems | Help article lists "Quickbooks Online, Xero, Oracle Netsuite" (S3). Integrations page FAQ adds "Tally, Oracle NetSuite, SAP, Microsoft Dynamics and Workday" (S10). The two lists differ. | S3 verified; S10 excerpt |
| Journal controls | Help article: "Single CTA to push records to accounting software" and "Audit trail for the records that will be pushed" (S3). | verified, T1 |
| Cost-centre posting | Payroll FAQ: "For companies with multiple entities or cost centers, Bayzat distributes payroll costs automatically across your chart of accounts." Vendor claim; no mechanism, no allocation-percentage detail (S1). | vendor claim |
| Bookkeeping or ledger | None seen. Page "Payroll and bookkeeping, together at last" describes automating data entry into your accounting system (S2). | not found |
| Expense claims | Receipt OCR (employees "simply snap a picture of their receipt"), "custom chain of approvals", approved expense "automatically added to that employee's payroll amount for the end of month"; S1 adds "or paid in advance of the pay cycle" (S9, S1). | verified, T1 |
| Corporate cards | Unlimited virtual and physical Mastercard cards; daily and monthly limits; online and international toggles; "cards are prepaid, spend can never leave the boundaries you fund"; "every card carries your limits, approvers, and cost centers"; for out-of-policy spend, "reject it with a reason and add it to payroll as a salary deduction" (S5, S6). Issuing bank not named on pages read. | verified, T1 |
| Accounts payable | "Every supplier invoice captured as it arrives, approved through flows that route themselves, and paid from one place, with payments reconciling straight into your accounting" (S6). Help centre shows Payment Initiator and Payment Authoriser roles, MFA on create and authorise, partial payments, payment advice download (S8). AP page (read in full): "Automate journal entries, cost allocations, and reconciliations"; "Access to Global AED Account With JP Morgan"; "30 global accounts in major currencies"; automated invoice handling, document management, "Real-time Reporting and Analytics". The page has no wording on VAT, e-invoicing, budgets, audit trail or multi-entity (S7). | S6, S7, S8 verified |
| Bank reconciliation | Only the AP-to-accounting claim above. Reconciliation of company bank statements: not found. | not found |
| Cross-border / FX | "Global accounts", 130+ countries, local-currency payouts (S6). Payroll "supports over 130 currencies" (S1). | vendor claim |
| WPS and file formats | "Generates a compliant SIF ... in the exact format required by MOHRE and the Central Bank"; "Over 100 customized payroll templates ... payroll files and SIF files" (S1). Per-bank SIF layouts: not stated. Resolution 340 (1st-of-month due date, 85% test): not mentioned. | verified (claim), layouts not found |
| End-of-service | FAQ: "21 days of basic salary per year for the first 5 years, then 30 days per year after", final settlement report with leave payout and loan deductions (S1). The FAQ does not mention the two-years'-wage cap in Article 51 (S29). Accrual to GL and liability report: not found. | verified (claim); accrual not found |
| VAT / corporate tax | Not found on S1, S4, S6, S7, S9, all read in full. | not found |
| Budgets / cost centres | Cost centres appear on cards (S5). Budgets: not found. | partial |
| Approvals and audit | "Every transaction carries an owner, an approver and a timestamp, so audits become a search" (S6); payroll "approval processes", "audit-ready controls" (S1). | vendor claim |
| Reports and exports | "AI to deliver intelligent insights ... forecast future payroll expenses" (S1). Vendor claim; no sample shown. | vendor claim |
| Open API | Searched; no Bayzat developer documentation found. | not found |
| Pricing | Quote-based. `bayzat.com/pricing` returns 404 (retrieved 2026-11-29). Competitor pages (S28) say quote-based per employee per month; they have a commercial interest. | not published |
| Tier gating | No page states which finance feature sits in which tier. | not found |

Vendor statistics on S1 (15-20 hours saved monthly, errors cut by 99%,
month-end close 30-40% faster) are marketing figures with no method shown.
Do not repeat them.

### 2.2 Keka (keka.com/ae)

| Area | What the pages say | Evidence |
|---|---|---|
| Payroll journals and GL export | Help article: "Generate journal vouchers (JVs) every month"; "Export to Zoho Books" posts to "Accountant, Manual Journal", or "Download" as XLSX. "The sum of debit and credit entries should match." Re-finalised payroll: regenerate and re-export; earlier JVs move to Archives; "You cannot delete a JV once it has been exported" (S14). | verified, T1 |
| Which accounting systems | Zoho Books (S14). Tally via XML journal vouchers, mapping done manually "no login needed" (S15). Expense page: "integrations to SAP, QuickBooks, and Xero" (S13). Mapping per legal entity (S15). | S14 verified; S13, S15 excerpt |
| Bookkeeping or ledger | None seen. | not found |
| Expense management | OCR receipt scan, "multi-level approval flows based on roles, departments, or expense types", claims routed "matched to the employee's entity, cost centre, and spend limit", mileage from attendance, advances settled against expenses, category caps ("Control budgets across travel, meals, mileage"), ride-platform expense capture, spend insight "across teams, departments, and cost centers", reimbursement "within payroll or off cycle", approved expenses "flow into accounting with mapped GL codes" (S13). | verified, T1 |
| Expense tier | Pricing page lists expense management and accounting integration under Foundation (the lowest plan). Automatic distance calculation is an add-on (S12). | verified, T1 |
| Corporate cards | Not on S13, S11 or S12, all read in full. | not found |
| Bank reconciliation | "automatic reconciliation" appears once in expense-to-accounting wording (S13). Bank statement reconciliation: not found. | not found |
| WPS and file formats | "Generate salary information files (SIF) and payroll reports required for WPS salary transfers with built-in validations" (S11). Per-bank layouts not stated. Resolution 340: not mentioned. | verified (claim) |
| End-of-service | "Automatically calculate gratuity ... tracked throughout employment and applied accurately during final settlements" (S11 FAQ). A "gratuity calculator" appears in the Strength plan under exit management (S12). GL accrual posting and liability report: not found. | claim; accrual not found |
| UAE statutory | GPSSA contributions, sick-leave payout, annual-leave advance, air-ticket entitlement tracking (S11). | verified (claim) |
| VAT / corporate tax | No VAT or tax wording on S13 or S11, read in full. | not found |
| Budgeting / analytics | "Compare planned versus actual compensation costs, and forecast budgets" (S11). Headcount planning in Growth plan (S12). Payroll groups "by entity, project, pay type, or nationality" (S11). Expense category caps and cost-centre insight (S13). | vendor claim |
| Approvals and audit | Multi-level expense approvals (S13); "Workflow Automation" in Growth plan (S12). Payroll audit log: not found. | partial |
| Reports and exports | "Custom Reports Builder" in Growth plan (S12). JV export to XLSX (S14). | verified (S12, S14) |
| Open API | `developers.keka.com` exists with REST docs and webhooks, including a salary-updated webhook event (S16 excerpt). A third-party listing says the API covers payroll and expense management (apis.io, T3, excerpt). I could not extract the endpoint index, so whether journal or ledger endpoints exist is **not confirmed**. Pricing page lists "API & Webhooks" as an add-on (S12). A third-party site puts API access in Growth; the vendor's own AE page prevails. | add-on verified; endpoints not confirmed |
| Multi-entity | "Payroll for Multiple Legal Entities" is an add-on (S12). | verified |
| Pricing | No prices on the AE page; "Give us a call" (S12). Third-party price listings seen in search results are in INR or USD for other regions and conflict with each other; not used. | not published |
| Data hosting | "Keep payroll data securely hosted within UAE infrastructure" (S11). Relevant to the bank. | vendor claim |

### 2.3 Plan split at Keka (from the AE pricing page, S12)

| Plan | Finance-relevant items listed |
|---|---|
| Foundation | Flexible pay schedules, accounting integration, loan tracking, benefits tracking, expense management, overtime automation, standard roles, dashboards |
| Strength (all Foundation plus) | Gratuity calculator and exit tracker, advanced roles and permissions, travel desk, asset tracking, SSO |
| Growth (all Strength plus) | Workflow automation, custom report builder, headcount planning, OKRs, performance modules |
| Add-ons | Payroll for multiple legal entities, automatic distance calculation, API and webhooks, advanced shift scheduler, helpdesk |

Note the page lists "Standard Access Roles" in Foundation and custom roles in
Strength: a bank needing maker-checker with custom roles must buy up.

## 3. Reference points

| Vendor | Finance features seen | Evidence |
|---|---|---|
| Zoho Payroll UAE with Zoho Books | "You can now record gratuity accrued during each pay run as journal entries in Zoho Books, using the gratuity expense and liability accounts you select" (entry dated 22 January 2026). Gratuity liability report by day (5 April 2024) and by custom date range (26 November 2024). SIF in the AL-Ansari Exchange House format. COGS account selectable as debit account for payroll sync (S20). | S20 verified quotes |
| Zoho Payroll UAE pricing | Standard AED 35, Professional AED 55, Premium AED 75 per organisation per month billed annually (AED 45, 65, 90 monthly), each including 5 employees, plus AED 7, 11 or 15 per additional employee per month on annual billing. "Prices are exclusive of VAT" (S19). | verified, T1 |
| Zoho feature list | Gratuity liability report, payroll journal summary, DIFC-DEWS summary, audit trail, custom roles, pay run approval, webhooks, MFA, SSO-SAML (S19). The page text does not show which plan holds which row; the tick marks did not survive extraction. | listed; tier not recoverable |
| Zoho multi-establishment | Each establishment's payroll runs independently and generates its own SIF (S21). | excerpt |
| Odoo UAE | Accounting localisation `l10n_ae`; `l10n_ae_reports` adds "VAT and corporate tax reporting"; VAT201 follows the FTA format and is exportable to Excel and PDF "for manual submission"; corporate tax report with disallowed-expense categories (S22). Payroll localisation: WPS report exportable as `.sif` or `.xlsx`, "aligned with the formats used by most WPS agents ... including Emirates NBD, Emirates Islamic Bank, FAB, DIB"; separate end-of-service payslip (S23). Edition licensing for the reports module: not checked. | excerpt |
| QuickBooks Online | Intuit help: "As a workaround, you can use the journal entry function to manually record the accounting information for your payroll." Global edition payroll is manual journals (S24). | excerpt |
| Xero | Xero Payroll "powered by Gusto" is a US product (S25). UAE payroll in Xero: a UAE accountant blog describes manual salary journals and WPS records; not checked against Xero documentation. | excerpt; T3 |
| UAE bank WPS channels | MOHRE's page lists partner institutions: Al Ansari, LuLu, Al Fardan, GCC Exchange, ADIB, e&money, Wio, Habib Bank, Botim, mBank, Ajman Bank, Emirates NBD, DIB, First Gulf Exchange, Lari, FAB and Mashreq NEO (S31). SIF layouts differ by channel; see `2026-11-25-wps-sif-layout.md`. | verified, T1 |

Reading across, of the pages seen: Zoho is the only one shown posting
gratuity accrual to a ledger, and Odoo's UAE documentation (excerpts only)
describes the widest chain in one product (ledger, VAT201, corporate tax
report, WPS file, end-of-service payslip). Odoo is the likely benchmark for
the finance module, but its docs were not opened in full and nothing was run.

## 4. Gaps and weak spots users report

Dated, with staleness flagged. Reviews are thin.

**Bayzat (G2, S17, page 1 of 2 read).** 14 reviews, 4.6 average, 11
five-star and 3 four-star as shown. 13 of 14 from the Middle East. Second
page of reviews not read.
- Cost: "Bayzat's pricing structure may not be suitable for all businesses,
  especially for smaller companies or startups with limited budgets"
  (Mid-Market, 2023-06-08; stale).
- Responsiveness: "Turn around time sometimes on requests for information"
  (HR Manager, 2024-10-14; stale).
- Rigidity: "A bit stiff on the changes one can do to the platform ...
  like the kind of reports u can generate" (Accountant, 2021-06-07; stale).
- "No accounting system integrations, but do let us download in custom
  formats" (Financial Services, 2021-03-06; stale, and contradicted by the
  current integration pages S3, S4. Do not use as a gap.)
- The 2026 review on page 1 (2026-08-20) is flagged by G2 as from a
  "business partner of the seller or seller's competitor, not included in G2
  scores" and its dislike field repeats the praise text.
- Finance-specific complaints (corporate cards, AP, gratuity accrual): none
  found. Corporate cards and AP pages look recent; there is no review
  evidence about them either way.

**Keka (G2, S18, model extraction of the page).** 2,531 reviews, 4.4
average. The extraction attributed dates and reviewers inconsistently (two
different dislike texts carried the same date), so the dates below are "as
reported by the extraction, not confirmed". Quotes are as extracted.
- Support: "The backend team is a bit slow, and we usually have to wait for a
  reply" (Mid-Market, updated 2026-11-19 as reported).
- Reporting: "the analytics tools lack flexibility for more advanced,
  department-specific insights or customized dashboards without Excel
  exports" (Mid-Market, 2026-11-19 as reported).
- Customisation: "Customization is sometimes limited in areas like shift
  settings, complex salary structures, or policy exceptions" (same review as
  reported).
- Payslip: "no option available to download salary break-out in the pdf
  format" (Mid-Market, 2026-10-16 as reported).
- The extraction stated that no review on that page mentions accounting
  integration, expenses or UAE. That is absence on one page, not proof.
- Secondary (T3, undated, single source each): "Feature set is focused
  mainly on Indian payroll needs" and "Limited third-party HR software
  integrations" (S26); implementation fees for payroll setup and historical
  salary transfer, and a "free trial" that needs a sales demo first (S27).
  Check these in a live call before using them.

**What this means:** the review base cannot support strong "users hate X"
claims about finance. Gaps in section 6 rest on what the vendors' own pages
do not show, and are labelled that way.

## 5. UAE legal and accounting points the module must respect

No penalty figures are stated here, deliberately. Not legal advice; the
owner's counsel and the bank's compliance team decide.

| # | Point | Primary source | Status |
|---|---|---|---|
| L1 | Article 51, foreign full-time worker "who has completed one or more years of continuous service": "The wage of twenty-one (21) days for each year of the first five years of service" and "The wage of thirty (30) days for each year in excess of that", "calculated according to the basic wage"; a benefit "for parts of the year in proportion to the amount spent in work, provided that he has completed one year of continuous service"; "The days of absence from work without pay shall not be included in the calculation of the duration of service"; calculated on "the last basic wage received"; total "does not exceed two years' wage"; the employer may deduct amounts due by law or by judgment; the Cabinet may approve alternative systems; nationals follow the pension legislation (S29). | Federal Decree-Law 33 of 2021, Art. 51 | verified by verbatim-quote extraction of the official PDF; clause numbers now given (quote check row 5.01): 51(1) nationals follow the pension law, 51(2)(a) and (b) the 21 and 30 days, 51(3) part-year, 51(4) unpaid absence, 51(5) last basic wage, 51(6) two-year cap, 51(7) deductions, 51(8) Cabinet systems |
| L2 | Wage due date: "The first day of each Gregorian month shall be designated as the unified due date for the payment of workers' wages ... for the preceding Gregorian month." In force "as of June 1, 2026". Establishments pay "through the Wage Protection System approved by the Ministry" and "shall submit documents and data to prove the payment" (Art. 1, S30). | MOHRE Ministerial Resolution 340 of 2026 | verified, full text read |
| L3 | 85% threshold: an establishment is compliant if "no later than the due date, it transfers no less than 85% of the total wages due"; a worker is not deemed unpaid if they receive "no less than 85% of their entitled wage value, provided that the difference results from established lawful deductions" (Art. 2, S30). | same | verified |
| L4 | Exclusions from WPS include "10. Banks and financial institutions." Also workers on approved unpaid leave, absconding workers with a report filed, mission permits up to three months, and others (Art. 4, S30). | same | verified. See Q1 |
| L5 | The resolution text read does not define a SIF layout or file format; the MOHRE page lists partner institutions (S31). | same | SIF layout stays per-channel; see existing SIF note |
| L6 | Corporate tax records: a Taxable Person "shall maintain all records and documents for a period of (7) seven years following the end of the Tax Period to which they relate" (S34). FTA press note repeats seven years for taxable and exempt persons (S35). | Federal Decree-Law 47 of 2022 on Corporate and Business Tax; FTA | excerpt; article number is Art 56(1) (quote check row 8.07; Art 56(2) covers Exempt Persons); S35 over 12 months old |
| L7 | VAT records: the VAT law excerpt says capital-asset records are kept "for at least ten years". The general VAT retention period was not read. | Federal Decree-Law 8 of 2017, via uaelegislation.gov.ae | DL 60(2) confirmed (quote check row 8.12); the general VAT period is TP ER Art 3(1)(a), five years, reached through VAT ER 71(1) |
| L8 | The corporate tax record-keeping rule in L6 applies "notwithstanding the provisions of the Tax Procedures Law" (S34), so it overrides the Tax Procedures Law for corporate tax records. The Tax Procedures Law's own retention rule (Federal Decree-Law 28 of 2022) was not read. | uaelegislation.gov.ae | Tax Procedures Law rule: five years under TP ER Art 3(1)(a) (quote check row 8.12) |
| L9 | E-invoicing: Ministerial Decisions 243 and 244 of 2025 set the framework; MD 197 of 2026, in force 1 October 2026, rewrites Article 4 and sets issuance "within fourteen (14) Business Days from the Date of Business Transaction". Article 4(e) excludes "Financial services that are exempt from VAT or subject to VAT at the zero rate, in accordance with Article 42 of the VAT Executive Regulation"; Article 4(f) excludes "Business Transactions carried out between Persons who are members of the same Tax Group, for a period of twenty-four (24) months starting from 1 January 2027" (S32). Phasing per EY (30 Sep 2025, over 12 months old): pilot 1 July 2026; mandatory 1 January 2027 for revenue of AED 50m or more; 1 July 2027 below that; government 1 October 2027 (S33). A T3 note says an appointment deadline moved to 30 October 2026 (S37). Dates not re-confirmed on mof.gov.ae. | MoF Ministerial Decisions | MD 197 read from the MoF copy, marked CONFIDENTIAL with a blank issue date, gazette copy not seen (quote check row 7.05); the main dates are corroborated by MoF Guidelines V 2.1 section 8.3 (primary, row 7.08); EY and T3 items stay SECONDARY (row 7.15) |
| L10 | Personal data in payroll and HR records: see `2026-11-26-pdpl-primary.md`. | Federal Decree-Law 45 of 2021 | not re-verified here |
| L11 | Pension contributions (GPSSA for nationals): see `2026-11-26-gpssa-primary.md`. | GPSSA | not re-verified here |
| L12 | DIFC Employee Workplace Savings (DEWS) applies to DIFC employers; Zoho lists a "DIFC-DEWS summary" report (S19). No DIFC primary text read. | DIFC | unverified |
| L13 | Accounting treatment of end-of-service benefits (an IAS 19 defined-benefit style liability) and the bank's own prudential rules (CBUAE) on records, outsourcing and audit trail. | IFRS Foundation; CBUAE rulebook | not read; ask the bank's finance and compliance teams |

Open questions the owner should settle before building:

- **Q1. Does the Article 1 due date bind a bank as employer?** Article 4(10)
  excludes "Banks and financial institutions" from the Wage Protection
  System. The text I have does not say whether that also removes the
  due-date duty, or whether the bank pays by another route under CBUAE
  supervision. Ask MOHRE or counsel in writing.
- **Q2. Is the bank a partially exempt person for VAT?** Many financial
  services are exempt; if so, input VAT on expense claims may be restricted.
  Not verified here; needs a tax adviser.
- **Q3. Which GL does the bank run, and does it want postings in or a
  module-level ledger?** This decides whether the "native ledger" idea in
  section 6 is a product or a bridge.
- **Q4. Does the product ledger become a book of record?** If yes, L6 to L8
  retention and audit-access duties attach to the product itself.

## 6. Beat-them list: 15 finance capabilities

Evidence strength: **verified gap** = a source states the limitation;
**likely gap** = not found on the vendors' own pages (absence from marketing
is weak evidence); **unverified** = depends on facts I could not check.
"Demo" means what a browser demo can show without live bank connections.

| # | Capability | Why a bank team values it | Keka | Bayzat | Strength | Browser demo |
|---|---|---|---|---|---|---|
| 1 | **Native double-entry ledger** (chart of accounts, journals, trial balance, period view) that payroll, expenses and AP post into, plus export to the bank's GL | Finance sees cost and liability without a second system | Integrates out to Zoho Books, Tally, others (S14, S15); ledger not found | Integrates out (S3, S4); ledger not found | likely gap | Run payroll, open the trial balance, show salary expense and payables moving, export journal CSV |
| 2 | **Gratuity accrual posted monthly** to expense and liability accounts, with a roll-forward report (opening, charge, paid, closing) and a by-date liability report; rules per L1 including the two-year cap and part-year pro rata | An audited balance-sheet liability; Zoho already does this (S20) | Tracks "throughout employment" (S11); GL posting not found | Calculates at exit (S1); accrual not found | likely gap | Month-end close screen, then the liability report as at any date, tied to the GL balance |
| 3 | **Leave-pay and air-ticket accruals** as provisions in the GL | Unrecorded leave liability is a common audit finding | Tracks air-ticket entitlement (S11); provision posting not found | Leave salary and air-ticket pay items exist (S1); provision not found | likely gap | Show provision balance by employee and the journal behind it |
| 4 | **Dimensional posting with split allocation** (cost centre, department, project, entity; for example 60/40 for a shared employee) | Branch and department P&L for a bank | Expense claims route by entity, cost centre and spend limit; spend insight by cost centre (S13); payroll split across cost centres not shown | Cost-centre distribution of payroll is a vendor claim (S1) | partly covered; split allocation unverified | Allocate one employee across two cost centres, show both P&L lines |
| 5 | **End-to-end segregation of duties**: a different person must prepare, approve, post to the GL and release the payment file, enforced by role, with the rule shown | Internal-audit control the bank will test | Custom roles need Strength plan (S12); payroll maker-checker not found | AP has initiator and authoriser with MFA (S8); payroll chain not found | likely gap | Try to approve your own run and be refused; show the audit entry |
| 6 | **Period close and lock**: close checklist, locked periods, adjusting entries after lock | Stops silent changes after reporting | Re-finalise and regenerate JV after rollback (S14), which suggests no hard lock; not stated | not found | likely gap | Lock a month, attempt a backdated edit, show it blocked and the adjustment path |
| 7 | **Reversal by contra-entry and an exportable audit pack** (who, what, when, before and after; payroll register tied to GL) | Auditors want reversals visible, not overwritten | JV re-export updates the earlier entry and archives older ones (S14) | "Audit trail for the records that will be pushed" (S3); tie-out report not found | likely gap | Reverse a posted run; show both entries and the one-click audit export |
| 8 | **Bank reconciliation** of salary, reimbursement and AP payments against imported statement files, with unmatched-item queue | Closes the loop from approved payment to cleared cash | not found | AP "reconciling straight into your accounting" is a claim (S6); statement matching not found | likely gap | Upload a sample statement CSV, auto-match, resolve exceptions |
| 9 | **UAE VAT on expense claims**: tax registration number captured from receipt, 5% split, recoverable versus blocked, feeding a VAT return working | VAT recovery and the VAT201 evidence trail; partial exemption rules for a bank are an open point (Q2) | VAT not found (S13) | VAT not found | likely gap | Submit a receipt, show net, VAT and recoverability, then the return working |
| 10 | **Supplier e-invoice intake and the 14-business-day clock** under the e-invoicing decisions (L9), with scope decided per Article 4 | New obligation from 2026 to 2027; the bank needs to know which flows are in scope | AP not offered in pages read | AP page, read in full, has no e-invoice wording (S7) | likely gap | Receive a structured invoice, validate fields, show the due-date clock; format per MoF guidelines, which I have not read |
| 11 | **Corporate-tax tagging** of payroll and expense accounts (allowable, disallowed, partly allowable) with a working schedule | Feeds the corporate tax return; Odoo does a version (S22) | not found | not found | likely gap | Tag accounts, show the schedule that feeds a tax computation |
| 12 | **Budget control at approval**: show remaining budget by cost centre when an approver acts; warn or block | Prevents overspend before it is posted | Category caps on expense claims (S13); AP and payroll budgets not found | Budgets not found | likely gap | Approve an invoice over budget, show the warning and override trail |
| 13 | **Multi-entity with intercompany recharge** (staff cost recharged between group entities, eliminated on consolidation) | Group banks and holding structures | Multi-entity payroll is a paid add-on (S12): a packaging point, not a capability gap; recharge not found | Multi-entity claim only (S1); recharge not found | recharge: likely gap. Note MD 197 Art. 4(f) exempts same-tax-group transactions from e-invoicing for 24 months from 2027-01-01, which affects how recharges are documented | Post a recharge between two entities, show elimination in a consolidated view |
| 14 | **API and webhooks included**, with journal, ledger and approval endpoints and per-key audit | Integration with the bank's core systems | API and webhooks are a paid add-on (S12): a packaging point, not a capability gap; journal endpoints not confirmed (S16) | API documentation not found | Keka: packaging point; Bayzat: likely gap (not found) | Show the OpenAPI spec and a webhook firing on a posted journal |
| 15 | **WPS rule pack for SMEs**: day-1 due date, late alert from day 2, 85% test, exclusion codes, each parameter configurable (L2 to L4). Not the bank's headline; keep for the SME segment | SME clients cannot track the 2026 rule change by hand | Resolution 340 not mentioned on S11 | Not mentioned on S1 | likely gap | Run a late payroll, show alert and the 85% calculation; disclose Q1 for bank customers |

Notes on the table:

- Items 1, 5, 6, 7 and 8 are the strongest bank pitch. They are also the
  most work. A ledger without period lock and audit export is not a ledger a
  bank auditor will accept.
- Items 2 and 3 are the cheapest way to look better on a demo, because the
  law (L1) is clear and Zoho shows it can be done. They are not unique to
  you against Zoho.
- Do not claim WPS "compliance" in the product copy: Resolution 340 does not
  define a SIF layout (L5) and each channel differs.
- Where I say "not found", re-check on the live product or in a vendor demo
  before putting it on a comparison slide. Both vendors publish only
  marketing pages without screenshots of finance screens.
- Do not copy any competitor's text or screens; use the facts only.

## 7. What I could not establish

- Actual prices for Keka UAE and Bayzat. Both are sales-led.
- Whether Bayzat's corporate-card issuer is a UAE bank and under which
  licence (not named on pages read).
- Any finance-specific user complaint for Bayzat cards or AP, or Keka UAE
  accounting, from a dated review.
- Bayzat and Keka behaviour for Resolution 340 beyond the absence of any
  mention on their pages.
- The e-invoicing format and data model (Ministry guidelines v2.0, quoted by
  S37, not opened).
- Which Zoho plan contains which finance row (S19 tick marks lost).
- Keka API endpoint list (the reference index returned nothing extractable),
  so whether journal or ledger endpoints exist is open.
- Page 2 of Bayzat's G2 reviews, and the full text of Odoo's UAE docs.
- Whether Zoho Books UAE handles VAT201 (not fetched); Odoo's report
  edition requirements.
- Existing repo note `2026-11-25-uae-spend-ap-specialists.md` may cover
  spend and AP specialists; I did not re-read it.
