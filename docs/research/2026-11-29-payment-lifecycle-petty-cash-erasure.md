# Salary payment lifecycle, petty cash and erasure (UAE only)

Retrieved: 29 November 2026. Scope: UAE only. Read-only research; no
product code touched. Nothing here is a claim that any design is
compliant or lawful. Items touching law are marked "verify with a lawyer".

## 0. Method and tier key

Tiers: T1 = regulator or statute; T2 = bank or exchange house own
page or terms (the provider describing its own service); T3 = HR or
payroll vendor documentation (own product); T4 = vendor blog or
marketing; T5 = other secondary.

Read status: "read" means the page was fetched as full text and read.
"Extract only" means the fetch tool returned a model-made extract of the
page, not the full text; such items are never counted as corroboration.
Items seen only as search snippets are not cited as evidence.

Stale flags (older than 12 months at 29 Nov 2026) are shown as [STALE].

## 1. Headline findings

1. Portal upload is the normal channel, and email-to-branch also
   exists. Al Masraf (T2) lists both an online route (maker uploads,
   authorised signatories approve, cut-off 4:30pm) and a manual route
   (file emailed to a branch, original debit authority letter, cut-off
   2:30pm). Al Ansari Exchange (T2) also has proof of payment and the
   cheque slip sent "via email along with the SIF". Zoho Payroll UAE
   (T3) tells the user to "Download SIF file ... and submit it to the
   Wages Protection System (WPS) manually". The owner's experience
   matches the sources.
2. Host-to-host (H2H) exists in UAE banking, but only ADCB ties it to
   the WPS file. ADCB (T2) lists "Communication via Bulk Upload or
   Host-to-Host" and an "ACK/NACK file facility". RAKBANK, Mashreq Al
   Islami and Emirates Development Bank describe H2H for payroll or
   payments generally. An API built specifically for WPS: not found.
3. Payroll cards for WPS DO exist, contrary to the owner's experience.
   Al Ansari Exchange's WPS key facts statement (T2) offers a "PayPlus
   Card" and a "PayRoll Card" and says "The salary of the employee
   will be processed to a card only." They appear aimed at low-wage and
   unbanked staff (Al Ansari also lists disbursal to a bank account);
   how common they are is not found.
4. Uploaded is not paid. The bank portal tracks a file through
   statuses and per-record rejection (Emirates Islamic guide, T2). A
   pay run must track paid state per employee line, not per file.
5. Erasure is administrator-run in every HR system read. No
   employee-facing "delete my data" button was found in the pages read.
   UAE PDPL Article 15 gives a request right, with exceptions
   (verify with a lawyer).

## 2. Question 1: how salaries are actually paid through WPS

### 2.1 What WPS is, per the central bank (T1)

CBUAE UAEWPS page, last updated 24 Feb 2026, read in full:
https://centralbank.ae/en/our-operations/payments-and-settlements/uae-wages-protection-system-uaewps/

> "UAEWPS information flows from the employer to one or more of the
> contracted agents for wage payments to employees. The CBUAE secures
> the employer's funds before dispatching the wage information to the
> agents."

The page lists functions including "Receiving and processing: Receipt
confirmation from agents against wages to be paid to employees;
Disbursement information from agents against wages that they have paid
to employees; Refund requests from employers; Refund responses from
agents." Agents are banks, exchange houses and other approved
institutions (DIB page, T2, below).

Two points follow. First, the system has distinct confirmation and
disbursement messages, so "file accepted" and "money reached the
employee" are different events. Second, a post-payment correction is a
refund request rather than a replacement file (inference: the page
lists refund requests as a function and does not describe the steps).

### 2.2 Channels found

- Bank business web portal, file upload: Al Masraf, Emirates Islamic, DIB, EDB
  (T2)
- Same portal, on-screen data entry: DIB KFS and FAQ (SME mainland) (T2)
- Email file to branch, wet-ink debit letter: Al Masraf manual route (T2)
- Branch (fewer than 10 employees): Al Ansari KFS (T2)
- Exchange house online portal (eExchange): Al Ansari KFS (T2)
- Host-to-host, SFTP or API: ADCB (WPS); RAKBANK, Mashreq, EDB (payments) (T2)
- HR software exports file, human uploads it: Zoho Payroll (T3)

Quotes and URLs:

Arab Bank for Investment & Foreign Trade (Al Masraf) KFS (undated;
read in full):
https://almasraf.ae/storage/phnNBstn5HIRWd9CzLZdh0itmRKkhE2FbK6Am0l8.pdf

> "The SIF or Excel file has to be uploaded on the Online Banking
> channel using the maker access."
> "Authorized signatories have to login and approve the WPS
> transactions."
> "Submit instructions before 4:30pm for same day processing." (online)
> "The SIF or Excel file has to be sent via email to the nearest bank
> branch." / "Submit instructions before 2:30pm" (manual)
> "MOL ID registration request to be submitted to the bank for
> subscribing to this service."

Note the bank accepts "SIF or Excel format provided by the bank". That
fits the owner's "prepared by hand in Excel" description.

ADCB salary payments page (undated; read in full):
https://www.adcb.com/en/business/products-solutions/cash-management/salary-payments

> "Communication via Bulk Upload or Host-to-Host"
> "ACK/NACK file facility to provide the instant status of WPS file via
> Host-to-Host channel"
> "Duplicate verification capabilities"

This is the only source read that mentions bank-side duplicate
verification, and the page does not say what it checks. Single source.

RAKBANK wholesale page (undated; read in full):
https://www.rakbank.ae/en/wholesale/solutions/cash-management/payment-solutions

> "Host-to-Host (H2H) ... Our integration allows near real-time payment
> initiation and confirmation"

The same page lists WPS and non-WPS payroll under Digital Banking, and
H2H separately. It does not say H2H carries WPS files.

Mashreq Al Islami cash management (undated; read in full):
https://www.mashreqalislami.com/en/uae/corporate/our-solutions/cash-management/

> "Host to Host Connectivity for Payments: SFTP & APIs-based
> integration ... Automated real-time acknowledgments (Payments Status
> Report - PSR) ... Automated reconciliation (SWIFT MT940)"
> "Workflows with authorization in customer's ERP or bank's online
> channel"

Payroll (WPS, non-WPS, foreign currency, employee payroll accounts) is
listed under the online channel, not under H2H.

Emirates Development Bank FAQ (undated; read in full):
https://edb.gov.ae/marketingApplication/FAQsCashManagementEN.pdf

> "You can process payroll, supplier payments and other corporate
> payments depending on the services activated through the H2H
> channel." / "H2H uses encryption, secure file transfer protocols
> (SFTP), and multi-factor authentication"

Verdict: H2H for payroll files is a corporate-banking product, set up
with the bank's cash management team (EDB: "work with your IT team and
the EDB cash management team to configure the integration"). An open
API for a small company to push a WPS file: not found.

Exchange house route. Al Ansari Exchange WPS key facts statement
(file name suggests Sept 2025; read in full):
https://alansariexchange.com/wp-content/uploads/2019/10/Key-Fact-Statement-WPS-0925-English.pdf

> "Salary Information File/s (SIF) are accepted through the following
> channels: Al Ansari Exchange Branch - If the number of employees is
> less than 10. Al Ansari Exchange Online Portal."
> Payment channels for funding: cash, cheque, online fund transfer
> ("Proof of payment of online transfer should be shared with the Al
> Ansari Exchange back office team"), or "CBUAE WPS FTS". For cheques:
> "The cheque copy and deposit slip should be forwarded to Al Ansari
> Exchange back office team via email along with the SIF."

So with an exchange house, the file and the funding can travel by
separate routes, and a person may email proof of payment. This breaks
any assumption that "file issued" implies "funds moved".

Bayzat (T4 blog, 25 May 2026, read in full) says its product
"Auto-generates SIF files and submits to MOHRE via Lulu Exchange" with
"No manual uploads required". That is the vendor's own wording; it
describes a managed agent arrangement and was not independently
confirmed. Treat as one vendor's claim.

### 2.3 Bank controls found

- Registration first. Al Masraf: MOL ID registration request. DIB KFS
  (T2, read in full): one-time MOHRE registration for SME mainland
  users, and "Authorized DIB Business Online users with the relevant
  access rights".
- Maker-checker and release. Emirates Islamic guide (T2, read in full;
  screenshots dated 2019 to 2021 [STALE]) shows the chain: upload as
  Maker or Maker-Authorizer; "Verify" (status "Ready for
  Verification"); "Authorize" with OTP or token; then, if configured,
  a separate "Releaser". Quote: "If 'Releaser' is required, the
  transaction will be available in 'Ready for Release' status after
  the payment is authorized". Optional "Flexible Authorization" lets
  the maker pick named authorisers.
  https://www.emiratesislamic.ae/-/media/ei/pdfs/business-online/salary-and-utility-payments/ei_businessonline_salary_wps_file_upload.pdf
- DIB KFS says the service "may be subject to maker checker, approval
  matrix, transaction limits and cut-off times". Caution: that PDF
  carries an internal review checklist and the word "draft", so its
  text may be provisional.
  https://www.dib.ae/docs/default-source/cpr/kfs/dib-business-wps-kfs.pdf?sfvrsn=e6147cd_1
- Cut-offs. Al Masraf 4:30pm online, 2:30pm manual, with a warning that
  times change "especially during the Holy month of Ramadan". Only one
  bank gave times. DIB: "cut-off times" without values. EDB FAQ: limits
  "may vary depending on your profile limit setup, user limits" (bill
  payments context).
- Funds before file. DIB KFS: "Ensure sufficient funds are available
  before submitting or approving salary files"; "Insufficient funds may
  result in salary file rejection or non-processing".
- File-level validation. Emirates Islamic shows "Verification Failure"
  with reasons such as "Employer Id does not belong to the GCIF/Debit
  Account no", and per-record "Rejected by Bank" with "Invalid employee
  Id". DIB guidelines page (T2, read in full): wrong account numbers
  mean "the WPS system will reject the entire payment file, and the
  amendment will have to be done by the employer."
- Fees by file and by record (Al Masraf: AED 100 per MOL, AED 3 per
  record; DIB: AED 200 per file, AED 0.50 per record). Relevant because
  re-issued files can cost money.
- No recall once processed. DIB KFS: "After processing DIB may be
  unable to recall, reverse or cancel the salary payment." Any refund
  is "subject to DIB procedures, WPS rules, beneficiary bank acceptance,
  Central Bank of the UAE requirements". This corroborates the CBUAE
  "refund requests" function from a second angle.
- DIB: "DIB does not guarantee acceptance of any salary file ... by
  MOHRE, WPS clearing entities, receiving banks".

Not found: a published bank statement on whether the same SIF can be
uploaded twice (other than the ADCB duplicate line), or on a hard
maximum per user.

### 2.4 What HR systems do around payment

Zoho Payroll UAE help, "Pay Runs" (T3, undated, read in full):
https://www.zoho.com/en-ae/payroll/help/employer/pay-runs.html

- Submit and approve: "If the user doesn't have approval permission,
  they can simply submit the pay run. It will be approved or rejected
  post review by a user with approval access."
- On approval, the Books journal is posted ("you can choose to post the
  journal entry for the payroll transaction in Books"); then "you can
  record payment on or after the payday".
- Files: "Download Bank Advice" and "Download SIF file ... and submit it
  to the Wages Protection System (WPS) manually."
- Correction: "If you've made mistakes in an approved pay run, you can
  reject the approval and recall the pay run, provided you haven't
  recorded payment for it." Later text: "The journal entry posted in
  Zoho Books will be reversed". Its position on the page suggests it
  belongs to the recall; the page does not say so in one sentence.
- Ordering: "you can only record payments for a payroll when all
  payments have been recorded for all past pay runs."
- Part payment: the user selects employees and chooses "Record Payment"
  for them; "Journal entries corresponding to each payment will be
  posted automatically in Zoho Books along with the payment date."
- SIF filter: "Unpaid" (only those not yet paid) or "Both (Paid &
  Unpaid)". So the product lets a user regenerate a file for paid lines
  if they choose. No hard block on a second file was seen.
- Withhold: salary can be held for a new joiner or someone on notice
  and "released in the subsequent pay runs".

Zoho "What's New" (extract only, so not corroboration): dated entries
add SIF formats for Sharjah Islamic Bank (20 May 2025), CBD and ADCB
(17 Dec 2024) and Al Ansari Exchange (1 Jul 2024). Per-bank file
variants are a real maintenance load. [STALE]
https://www.zoho.com/en-ae/payroll/whats-new/

Bayzat payroll checklist (T3, undated, read in full):
https://bayzathelp.zendesk.com/hc/en-gb/articles/37199572061457-Bayzat-Payroll-Checklist

Steps include: set an approval flow for "Payroll Transactions"; "Submit
transactions"; "Download the bank SIF file if required"; "Close the
payroll (ensure the total unpaid amount is AED 0.00 for each currency
tab)"; then payslips. So closing is gated on the unpaid amount being
zero, and the SIF is optional ("if required").

Odoo 19 UAE payroll docs (T3; extract only, not corroboration):
https://www.odoo.com/documentation/19.0/applications/hr/payroll/payroll_localizations/united_arab_emirates.html
https://www.odoo.com/documentation/19.0/applications/hr/payroll/payslips.html
The WPS report "can either be generated per payslip or batch", in .sif
or .xlsx, with EDR, EVP and SCR records. Payslip states are Draft, Done
("calculated, validated, and ready to be paid"), Paid, Canceled; "Mark
as paid" is a manual click after "confirmation that ... the funds have
been directly deposited"; on validation a draft journal entry appears
and is posted by the user.

Vectra Technologies (T4 implementer blog, 12 Oct 2026, read in full):
https://vectratechnologiesuae.com/odoo-payroll-uae-wps-sif-bank-reconciliation/

- Seven steps: lock inputs; compute and review; approve (HR and
  finance); post accounting ("expense and salary payable entries");
  generate the SIF "only from the approved, locked batch"; submit and
  save the acknowledgement; "Match the bank debit to salary payable".
- "Its record count must equal the number of EDR lines, and its
  total must equal the sum of EDR amounts."
- A UAT case: "Payslip edited after SIF generation: Edit blocked or
  forces regeneration with audit trail."
- On rejected lines: "Leave those employees' payables open, fix the
  master data, pay through a supplementary run, and reconcile it
  against the original liability."
- "Use a dedicated salary payable account per legal entity."
- "A different person from the file preparer authorises payment in the
  bank portal."
This is an implementer's opinion, not a product spec, and is the only
source for several of these controls. Single source.

Paylite (T4; extract only): "automatically generates WPS-compliant
salary files". Darwinbox and GulfHR UAE payment lifecycle: not found
(no page read).

### 2.5 Synthesis on the specific questions

- Lifecycle states: Approved, file downloaded, uploaded, verified, authorised,
  released, processed or rejected per record [Bank guide T2 plus Zoho T3]
- Lock after payment: Zoho: recall only before payment recorded; Vectra: block
  edits once SIF exists [One T3, one T4]
- Duplicate-file block: ADCB "Duplicate verification" (bank side); no HR
  vendor hard block seen; Zoho allows "Both" [Weak]
- Correction before file: Recall and re-approve (Zoho) [One T3]
- Correction after file, before bank accepts: Fix and re-upload (EI:
  "Re-upload the file after you apply the required correction") [T2]
- Correction after paid: Refund request via bank; or supplementary payment for
  shortfall [CBUAE T1, DIB T2, Vectra T4]
- Multiple files per month: CBUAE 2018 guide (read in earlier internal note):
  no limit on SIF files per month; same month and year only [T1, but 2018
  [STALE]]
- Paid status per line: EI shows per-transaction results; Zoho records payment
  per employee [T2, T3]
- Ties to reconciliation: Vectra: bank debit versus salary payable, SCR
  totals; Mashreq offers MT940 [T4, T2]
- Posting entries: Zoho: journal at approval, reversed on recall, entries per
  payment date; Odoo: payslip journal; Vectra: expense and payable [T3, T4]

On posting direction: no source printed debit and credit lines. The
usual accrual shape (debit salary expense and deductions' payable
accounts, credit salary payable at approval; debit salary payable,
credit bank at payment) is inference from "expense and salary payable
entries" and "match the bank debit to salary payable". Mark as inference.

## 3. Question 2: petty cash and corporate cards

### 3.1 Payroll ("salary") cards for WPS: they exist

Evidence for, from providers' own pages:

- Al Ansari Exchange KFS (T2, read in full): "It offers two types of
  salary cards: the PayPlus Card, a Visa-powered card ... and the
  PayRoll Card, a closed-loop card for salary withdrawals exclusively at
  Al Ansari Exchange branches." Fee table includes replacement card and
  ATM charges. "The salary of the employee will be processed to a card
  only."
- Edenred UAE (T2, page modified 11 Nov 2026, read in full):
  "We were the first service provider authorized by the Ministry of
  Labour and the Central Bank of the UAE to process salaries through
  WPS ... People got their salaries directly credited to a salary
  card".
  https://edenred.ae/our-story/
- Al Masraf KFS (T2): "Low wage Payroll services caters to employee
  with low income who do not have a bank account will directly receive
  salary through our partner provided salary cards."
- Emirates Islamic payroll card fee page (T2, read in full): fee slabs
  by salary band, ATM charges, replacement. The words "under WPS"
  appear only in the page's meta description, so treat the WPS link as
  weak from this page alone.
  https://www.emiratesislamic.ae/en/soc/payroll-card
- DIB KFS internal checklist asks whether destinations include "WPS
  card / exchange house options" (provisional text).
- UNCDF (T5, Jan 2023 [STALE], read in full):
  "Close to 60 percent of these migrants constitute low-income, or
  blue-collar, workers, earning less than the minimum requirement to
  open a UAE bank account." Edenred C3Pay serves such staff.
  https://migrantmoney.uncdf.org/resources/insights/financial-inclusion-of-blue-collar-migrants-in-the-uae-the-case-of-rakbank-and-edenred/

So the owner's experience is probably true for salaried office staff
and wrong as a statement about the market: payroll cards are a mainstream
WPS channel for low-wage and unbanked workers, and a WPS file's agent
routing code and "account" can point to a card. Prevalence: not found
as a number. MubinFlow should not assume IBAN-only employees.

### 3.2 How UAE companies run petty cash

Sources disagree on prevalence and all are vendors, so prevalence is
unverified.

Imprest float (still common, per accounting vendors). HelloBooks UAE
(T4, Oct 2026, read in full):
https://hellobooks.ai/uae/use-cases/petty-cash
> "Most UAE offices still keep a cash box ..."
> "An imprest float keeps a fixed amount, say AED 2,000, and is topped
> back to that amount each time."
> "Withdrawals from the bank to refill the box are transfers, not
> expenses; the expenses are the receipts."
Practice described: one cash account per box and custodian; receipts
photographed the same day; count and top up weekly or monthly with a
count sheet; lost receipts get a manager's note and no VAT recovery;
differences are explained or written off.

Cards replacing cash (spend platforms, T4):
- Qashio (20 Nov 2025 [STALE], read in full):
  https://www.qashio.com/blog/petty-cash-management-technology-uae
  > "Most UAE companies are replacing petty cash with corporate cards."
  Lists reloadable prepaid cards, virtual cards, "Department & project
  cards", OCR receipts, spending rules, ERP integration. Marketing
  claim; no data given.
- Pemo key facts statement (T2 for the card terms; valid from March
  2026; read in full):
  https://cdn.prod.website-files.com/677a5a71afc0ef4f9d5b2a80/69b67bda88851f59ecfb146f_07445eef622b023b90a84c6dd3a81067_KFS%20Document.pdf
  > "Set per-card and per-employee spending limits, merchant category
  > and country controls, and approval workflows from the admin
  > dashboard."
  "Funding method: Wire transfer from the SME's own UAE-based bank
  account only"; maximum load AED 2,000,000; "Unlimited virtual cards";
  issuer is a licensed card issuer (NymCard), the platform is the agent.
- Our own 25 Nov 2026 note (docs/research/
  2026-11-25-uae-spend-ap-specialists.md, snippet-level, so unverified)
  lists Qashio, Alaan, Pemo as card and spend platforms.

Unread (search snippets only, not cited as evidence): Alaan, Mamo and
Pemo blog claims on petty cash replacement.

Zoho Expense "imprest account management" page is a US-site page and
is outside the UAE scope; not used as evidence.

### 3.3 Common versus rare (judgement, from the above)

- Common: a cash float held by a named custodian, topped up from the
  bank, with receipts; a company bank account debit card or
  prepaid card shared by an office manager; staff reimbursements.
  (HelloBooks and Qashio both describe these as the starting point.)
- Growing, prevalence unverified: per-person or per-project prepaid
  and virtual cards with limits, receipt capture over mobile or
  WhatsApp, and sync to the ledger (Qashio, Pemo).
- Rare or not seen: HR systems that own the card float itself. HR
  vendors read (Bayzat, Zoho Payroll) only add approved expenses to
  payroll ("Work Expense Management ... Approved expenses
  automatically added to payroll", Bayzat blog, T4). Cards sit in
  separate spend products.
- Per-card reconciliation to the ledger is the core feature of the card
  platforms (receipt matched to card transaction, GL code, cost centre).

### 3.4 Proposal for petty cash and cards (design advice, not sourced)

- Phase 1: imprest float as a cash account per custodian with receipts,
  count sheet, top-up as a transfer (HelloBooks model). Needed because
  the cash box is still common.
- Do not issue cards or hold funds. Card platforms already do limits
  and receipt matching; integrate ledger import later (consistent with
  the 25 Nov decision note).
- Link approved expense claims into payroll as a line type, as Bayzat
  does.
- Model the payment destination as IBAN, card, or exchange-house
  account, so salary-card staff are not excluded.

## 4. Question 3: employee data erasure in HR systems

Finding: in every system read, deletion or anonymisation is run by an
authorised administrator, typically for terminated people after a
retention period. No employee-facing "delete my data" control was found
in the pages read. This is a negative finding from limited pages; other
documentation may differ.

Odoo (T3, GDPR page, undated, read in full):
https://www.odoo.com/gdpr
> "If you determine that the request is legitimate, and you have
> confirmed the identity of the subject, you can attempt to delete the
> corresponding contact in Odoo. This is safe: the system will block
> the operation if a business document still refers to the contact"
> "consider anonymizing it instead ... Once properly anonymized, this
> data will not be personal data anymore."
> "Odoo provides some tools for the data subjects to access and update
> their personal information in self-service mode: The customer portal
> ..." (portal listing: invoices, orders etc.; no erasure control).
Caution: this page is about contacts and customers, not the employee
record; its employee paragraph says the private tab "is only visible
to HR personnel". Odoo itself states the on-premise operator is the
responsible party.

SAP SuccessFactors (T3, Data Purge, read in full; page is short):
https://help.sap.com/docs/successfactors-platform/implementing-and-managing-data-protection-and-privacy/data-purge
> "Once the required retention time has passed, data should be purged.
> A data purge is a means of permanently removing data from storage."
> "SAP SuccessFactors provides the ability to purge different types of
> data across the HCM suite, on a recurring schedule and based on
> configurable retention times."
A separate "Data Blocking" page was seen as a snippet only and is not
cited.

Oracle HCM Cloud (T3, "Remove Person Information", page created 10 Nov
2026, read in full):
https://docs.oracle.com/en/cloud/saas/human-resources/fahdl/removing-person-information-explained.html
> "You can remove data related to terminated employees or canceled
> work relationships from the Oracle HCM Cloud."
> "Ensure that the process is run on terminated workers only, with a
> termination date in the past. Deleted data can't be recovered so
> proceed with caution."
> "Perform staggered disposal of data for a terminated employee. For
> example, you can now purge Global HR data first while retaining the
> payroll data for a longer time"
It needs privileged roles and a policy template with a "Report" mode
(dry run) and a "Remove" mode; attributes that cannot be deleted are
masked (default replacement value "ZZZZZ" plus an internal identifier).

Workday (T3, admin guide, updated 14 Nov 2025 [STALE], read in full):
https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/candidate-personal-information/umt1680170548262.html
> "Workday only purges workers who you: Mark as Eligible for Purge in a
> custom report ... Terminate. You can't purge workers with an active
> worker position or a pending termination."
> "When you purge data, you permanently remove it from your tenant.
> Workday can't reverse or roll back the data deletion."
> After a terminated-worker purge: "Workday ... Indicates the purged
> instance as Purged Person ... For historical headcount purposes".
Workday blog (T4, 26 Mar 2018 [STALE], read in full): purge of active
worker data "should an employee request the removal of this
information" - the employee asks, an administrator purges.
https://blog.workday.com/en-us/three-workday-features-that-support-gdpr.html

UAE HR vendors:
- ZenHR (T3, mobile privacy policy, undated, read in full):
  https://www.zenhr.com/en/mobile-privacy-policy
  > "We retain your personal data for a period of one year after the
  > termination of the contract between your employer and ZenHR. Since
  > user accounts are created and managed by employers through ZenHR,
  > there is no direct user signup. As a result, individual users
  > cannot independently request the deletion of their data."
  This is the clearest direct statement found, and it says the
  opposite of an employee-facing delete. ZenHR is Jordan-based; the
  page is not UAE-specific.
- Bayzat, GulfHR, Darwinbox, Paylite: no erasure statement read. Not
  found.

### UAE rules the sources mention (all: verify with a lawyer)

- Federal Decree-Law No. 45 of 2021 on personal data protection
  (PDPL). Read in full from the official legislation site:
  https://uaelegislation.gov.ae/en/legislations/1972/download
  - Article 15(2): right to request erasure "Without prejudice to the
    legislations in force in the State and what is required for the
    public interest", where data is "no longer necessary", consent is
    withdrawn, the subject objects, or processing is unlawful.
  - Article 15(3): no right to erase where the request "affects the
    investigation procedures and claiming and defending rights" or
    "contradicts other legislations to which the Controller is
    subject".
  - Article 4(8): processing without consent is allowed where
    "necessary for the purposes of the Controller or Data Subject
    carrying out their obligations ... in the field of employment".
  - Article 5(7): data "shall not be kept after the purpose of its
    processing has been exhausted. It may be kept if the identity of the
    Data Subject has been concealed using the 'Anonymization
    Mechanism'".
  - Article 2(2)(g): the law does not apply to "Companies and
    establishments located in free zones in the Country and have
    special legislations regarding Personal Data protection".
  - Articles 28 and 29: executive regulations were due within six
    months of promulgation; I did not establish their current status.
    Unverified.
- Labour record keeping: HROPAL (T5 vendor blog, 18 Sep 2026; extract
  only, so not corroboration) says two years after employment ends,
  tied to the labour-claim limitation period under Federal Decree-Law
  No. 33 of 2021. I did not read the labour law and found no primary
  source for a record-keeping period. Not verified.
- DIB KFS (T2): the employer must "Maintain all required employment,
  payroll and regulatory records".

### 4.1 Proposal for erasure (design advice, not sourced)

- Build administrator-run anonymisation, not a self-service delete.
  Mirror the pattern in Oracle, Workday and SuccessFactors: a policy,
  a dry-run report, an eligible-population rule (terminated and past a
  retention date), then irreversible mask or purge, with a "Purged
  Person" placeholder that keeps headcount and payroll history.
- Keep an employee-facing "request" (a ticket to HR) and an audit log of
  requests and decisions. Retention periods and what must be kept
  (payroll, WPS records) are for a lawyer to set (PDPL Article 15(3)
  allows refusal where other legislation applies).

## 5. What could not be verified

- A WPS-specific API or open banking route: not found. Only ADCB ties
  H2H to the WPS file.
- Bank cut-offs: only Al Masraf gave times; DIB, Emirates Islamic
  and others gave none.
- What ADCB "duplicate verification" checks.
- Any bank or HR vendor hard block on a second file for the same
  period: not found.
- Payroll card prevalence and the 2026 rules (Resolution 340) on cards:
  the resolution PDF was not read (earlier internal note).
- Current CBUAE UAEWPS Rules document: not found.
- GulfHR and Darwinbox payment lifecycle: not found.
- Zoho "What's New", Paylite, Odoo UAE and payslip docs, HROPAL: extract
  only.
- PDPL executive regulations status; any labour-law record-keeping
  period: not verified.
- Whether Odoo, SuccessFactors, Oracle or Workday also offer an
  employee-facing erasure request in other documentation: not found in
  pages read.
- Petty cash prevalence in UAE companies: vendor claims only.
- Seen only as search results, not opened, so not used: Zoho People
  delete and Recycle Bin pages, Odoo community erasure add-ons, SAP
  Data Blocking and purge-role pages, Alaan, Mamo and Pemo blog posts,
  Bayzat payroll-processing page, FAB Ratibi card page, Darwinbox,
  commentary on the status of PDPL executive regulations.
- Staleness: Emirates Islamic guide (2019 to 2021 screens), CBUAE 2018
  corporate guide (earlier note), UNCDF (Jan 2023), Qashio (Nov 2025),
  Workday blog (2018) and admin guide (14 Nov 2025), Zoho What's New
  items from 2024 to 2025.

## 6. What MubinFlow should do (proposal from the sources above)

Everything below is a proposal limited to what the sources support. It
is not legal or compliance advice.

### 6.1 Payment batch lifecycle

States (one batch per pay run and funding source; lines carry their own
state):

1. Draft: inputs open.
2. Calculated: totals shown; edits allowed.
3. Approved: HR confirms inputs; finance confirms totals (two people).
   Accrual journal posts here. Edits locked except by recall.
4. File issued: SIF (and bank advice) generated from the approved
   batch only. File hash (design choice), line list, total and SCR count stored.
   Lines become "issued". Edits stay locked.
5. Submitted: a named person records where it went (portal, email,
   H2H, exchange house) and the bank reference.
6. Bank result, per line: Accepted, Paid, Rejected (then "Rejected,
   awaiting fix"), Pending. The bank portal shows this granularity.
7. Reconciled: bank statement debit matched to the batch.
8. Closed: all lines Paid or Rejected-and-resolved; unpaid amount is
   zero (Bayzat closes only at AED 0.00).

Who may do each step (maker-checker mirrors the bank; the split of
issuer from approver and of reconciler from issuer is a design choice,
no source):

- Draft to Calculated: payroll officer.
- Approve: a different user from the calculator; finance role for
  totals.
- Issue file: payroll officer with a "release file" permission; not the
  approver of the same batch.
- Record submission and bank result: payroll officer or finance.
- Reconcile and close: finance, not the file issuer.
Bank authorisation stays in the bank's own portal.

What locks: at Approved, all line amounts and employee bank details for
that batch. At File issued, the set of lines and totals. Recall is
allowed only before File issued (Zoho: recall allowed only "provided
you haven't recorded payment"; MubinFlow tightens it to before issue,
as a design choice, not a source requirement). After issue, a change
needs a new batch, never an edit.

What is audited: every state change with actor, time, and before/after
totals; file generation (hash, user); bank details changes made after
calculation; every blocked second-issue attempt; reconciliation match
and who confirmed.

### 6.2 Refusing a second transfer for the same pay run

Do not use "one file per period", because the 2018 CBUAE guide allows
several files per month and Vectra describes supplementary runs. Use
line-level idempotency:

- Each pay-run line has a key (employer, employee, salary month,
  run id). A line in state Issued, Submitted, Accepted or Paid cannot
  enter another file. Attempting it returns a hard refusal naming the
  existing file and state.
- Re-issuing the same file is allowed as a byte-identical re-download
  (same hash) with an audit entry, because the user may have lost it
  (design choice, no source).
- Rejected lines move to "Rejected, awaiting fix" (a design state; see
  6.1 state 6): fix master data, then they may enter a supplementary
  batch. A supplementary batch is an
  explicit type, linked to the original run, with its own approval.
- A "paid" line is corrected by a refund request, recorded as a
  separate adjustment with its own approval, not by reversing the line.
  Inference: the CBUAE page lists refund requests as a function and DIB
  says a refund is "if available"; no source describes the steps.
- This is stricter than Zoho's "Both (Paid & Unpaid)" option, by design.

### 6.3 How reconciliation confirms it

- Import or enter the bank statement debit (MT940 where the bank offers
  it; otherwise CSV or manual).
- Match debit amount and reference to the batch total, with fees as a
  separate line (Vectra: never write the difference to bank charges).
- Per-line confirmation comes from the bank result (portal report or
  ACK/NACK where H2H exists). A debit alone does not mark lines Paid:
  an exchange house may be funded by a separate transfer plus emailed
  proof.
- A difference opens an exception (rejected lines, edited-after-issue,
  partial funding); it cannot be closed without a note and a second
  person (second-person sign-off is a design choice, no source).

### 6.4 Posting entries (shape is inference)

- Approved: debit Salary expense (and employer costs); credit Salary payable;
  deductions payable
- Paid, per line or batch: debit Salary payable; credit Bank (or
  exchange-house clearing)
- Bank fee on statement: debit Bank charges; credit Bank
- Rejected line: no entry; the payable stays open.
- Refund received after paid: debit Bank; credit Salary payable (reopens)
- Recall before issue: reverse the approval journal.

Use one salary payable account per legal entity (Vectra). Payment
entries are dated with the bank's payment date (Zoho posts "along with
the payment date").

## 7. Open questions for the owner

1. Which bank do your first customers use, and do any have H2H? If yes,
   H2H becomes a later project; if none, file export only.
2. Should MubinFlow track bank results by typing them in, by importing
   the portal's report, or not at all in phase 1?
3. Do customers pay any staff by card (labour-intensive firms)? That
   decides whether card and exchange-house destinations are phase 1.
4. Is a second pay run for the same month ever legitimate for you
   (new joiners, leave pay)? The proposal allows it as an explicit
   supplementary batch.
5. Who is allowed to issue a file: only finance, or also HR?
6. Is petty cash a phase 1 need, or are customers moving to cards?
7. Who sets retention periods for erasure: you, the customer, or a
   lawyer you retain? Which free-zone customers are expected, given
   PDPL Article 2(2)(g)?
8. Do you want the "no recall once issued" rule, or the looser Zoho
   rule (recall until payment is recorded)?
