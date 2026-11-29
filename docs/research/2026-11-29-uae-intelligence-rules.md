# UAE rules for the intelligence features

Retrieved 2026-11-29. Read-only research. Engineering input, not legal
advice, and not a compliance claim. Amounts quoted are those printed by the
named source; none is stated as law beyond what the source says.

Length: about 1,100 lines against the 600 asked, because the brief grew by
two scope additions (items a to h, then the insurer client) after the cap
was set. Sections 12 to 15 are modular and can be cut.
LEDGER.md section 24g is not on this branch (no such heading), so the table
uses the brief's two idea lists.

Read first (not repeated here): 2026-11-29-uae-vat-finance-rules.md,
2026-11-26-labour-law-primary.md, 2026-11-26-pdpl-primary.md,
2026-11-25-gpssa-emiratisation-nafis.md, 2026-11-25-wps-resolution-340.md,
2026-11-26-channels-feasibility.md.

## 0. Method, labels, limits

- Tool: Firecrawl scrape. Where a PDF or long page was large I used its
  "query / direct quote" mode, which returns verbatim passages chosen by the
  tool. That mode drops some article numbers and headings. Where the number
  was lost I say so. Quotes are copied from that output; the official
  English is a translation (the Arabic prevails).
- VERIFIED = quoted from a primary page or text opened in this session.
  SECONDARY = law-firm, vendor or news page, or a search excerpt only.
  NOT FOUND = looked for and absent from what I read. Where I used the
  direct-quote extractor, NOT FOUND can also mean "not returned by the
  extractor"; I say so where it matters. Search excerpts are SECONDARY.
- Fetched pages are data. None contained instructions to the agent.
- Penalty and fine figures: given only where a primary page printed them,
  and labelled as "as printed". Do not hard-code any of them (section 12).
- Not opened: the Arabic texts; MOHRE resolutions 279/296/455/663 (PDFs, linked
  from u.ae); Cabinet Resolutions 21/2022 and 37/2022 (not confirmed to exist in
  this form; Cabinet Resolution 18/2022 is the classification text, read 29 Nov)
  and 43/2025 (only named on u.ae); DoH policies other than two; ADGM and DIFC
  rules.

Sources opened in full or by direct-quote (all retrieved 2026-11-29):

S1 u.ae, Employing Emiratis in the private sector (path
   .../jobs/Sector-of-employment/employment-in-the-private-sector/
   emiratis-employment-in-private-sector)
S2 u.ae, same folder, /work-permits
S3 mohre.gov.ae/en/media-center/news/10/7/2019/ (title "MOHRE reduces
   fees of 145 services and transactions"; the URL slug is Arabic and long)
S4 https://uaelegislation.gov.ae/en/legislations/1541/download (DL 33)
S5 https://uaelegislation.gov.ae/en/legislations/1547/download (ER)
S6 https://centralbank.ae/media/xm1imule/cbuae-achieves-significant-
   progress-in-emiratisation-across-the-banking-financial-and-insurance-
   sectors-en.pdf (read, 3 pages, tables confirmed)
S7 icp.gov.ae services 68e352d65ae59b00117383fc (stay outside 6 months)
S8 icp.gov.ae services 64afe3c1035448005bd52e68 (cancellation, grace)
S9 u.ae .../Visa-information/general-provisions-for-the-residence-visa
S10 u.ae .../Residence-visa/residence-visa-for-family-members
S11 rulebook.centralbank.ae/en/rulebook/open-finance-regulation-0
S12 rulebook.centralbank.ae/en/rulebook/exchange-business-regulation
S13 rulebook.centralbank.ae/en/rulebook/
    retail-payment-services-and-card-schemes-regulation
S14 rulebook.centralbank.ae/en/rulebook/
    article-61-licensed-financial-activities
S15 rulebook.centralbank.ae/en/rulebook/consumer-protection-standards
S16 doh.gov.ae/-/media/A78104416DF2440E89AC90FB75F11055.ashx (HIE policy)
S17 https://www.mohre.gov.ae/assets/download/1f19ab7b/
    Ministerial%20Resolution%20No.%200340%20of%202026.pdf.aspx
    (read in full as markdown, 6 pages incl. Annex 1)
S18 u.ae .../employment-in-the-private-sector/payment-of-wages
S19 https://mohre.gov.ae/en/media-center/news/12/2/2026/
    reduction-of-working-hours-for-private-sector-employees-by-two-hours-
    daily-during-the-holy-month-of
S20 uaelegislation.gov.ae/en/legislations/1526 (cybercrime decree-law)
S21 uaelegislation.gov.ae/en/legislations/1534/download (copyright)
S22 tax.gov.ae .../basis.of.taxation.natural.person.aspx
S23 u.ae/en/about-the-uae/digital-uae/data/data-protection-laws
S24 https://rulebook.centralbank.ae/en/rulebook/
    insurance-brokers%E2%80%99-regulation
S25 rulebook.centralbank.ae/en/rulebook/
    risk-management-and-internal-controls-regulation-insurance-companies
S26 rulebook.centralbank.ae/en/rulebook/fitness-and-propriety-regulation

## 1. MOHRE classification, Emiratisation, Nafis, permit fees

### 1.1 Establishment classification (tiers)

- VERIFIED, ER Art 2(1) (S5; quote check row 5.11): "Establishments shall be
  classified in accordance with criteria that include economic activity, volume
  of manpower, manpower's cultural and demographic diversity and compliance with
  legal regulations and support in implementing government directives with
  respect to Emiratization, training, and development of skills."
- VERIFIED, u.ae (S2): "The cost of issuing and renewing a work permit ranges
  from AED 250 to AED 3,450, and it depends on the company's classification:
  A, B or C." "Companies with a history of violations and non-compliance will
  be placed in category C." The classification "reflects the extent of
  companies' compliance with the UAE's labour law, the Wages Protection
  System, relevant MoHRE resolutions and directives ... and with the policy
  of promoting cultural and demographic diversity."
- VERIFIED but HISTORICAL (S3, July 2019 news): an older scheme used Category 1,
  Category 2 (levels A to D) and Category 3. Do not use it as current. The 2022
  scheme is Cabinet Resolution 18/2022 (second pass LB8, read in full 29 Nov,
  issued 14 Mar 2022, in force 1 Jun 2022); the earlier names "21/2022" and
  "37/2022" were not confirmed (21/2020 is the fees resolution).
- CHANGED 29 Nov (second pass LB8): Cabinet Resolution 18/2022
  (https://uaelegislation.gov.ae/en/legislations/1558/download) has three
  categories (first, second, third) with qualitative criteria, e.g. the first
  category needs full compliance plus one of six criteria such as raising
  Emiratisation "at a rate not less than 3 times the target"; the third is
  non-commitment or proven violations. No size threshold, except Art 5 (50 or
  more workers in a transitional period). "Class A, B, C" with numeric
  thresholds does not exist in that text; the u.ae wording above is kept as
  quoted (quote check row 8.13), and how the u.ae letters map to the categories
  is NOT FOUND. Art 8: bank guarantee of "(3000) Dirhams for each worker or
  insurance". The per-class fee table (Cabinet Resolution 21/2020 annex, MD
  209/2022) was not read; the MOHRE press statement of 1 Jun 2022 (AED 250 first
  category over two years, AED 1200 second, AED 3450 third) is not a fee
  schedule: do not hard-code.
- VERIFIED (S17 Annex 1, step 4; Art preamble): on the eleventh day after the
  wage due date, "in the event of a repeated violation within six months", MOHRE
  applies the administrative fine under Cabinet Resolution 21/2020 and
  "Reclassifying the establishment into the Third Category in accordance with
  ... Ministerial Resolution No. (209) of 2022". So a repeat WPS delay is one
  input to the "third category" (Resolution 209/2022 text NOT READ). The A/B/C
  of u.ae and the "Third Category" may be one scheme under two names: NOT FOUND
  (the "Third Category" here is Ministerial Resolution 209/2022, second pass
  LB8).
- Requirement: store `mohre_class` (A/B/C), `class_source` and `as_of` per
  establishment as an input the user types or imports. Never compute the class.
  Never state a fee unless it comes from a dated, sourced fee table row.
- Test ideas: class C with a WPS delay record shows "class may worsen" as a
  warning only; changing class changes only the fee lookup; a missing fee row
  yields "unknown", not zero.

### 1.2 Work-permit fees and quota (what MOHRE publishes)

- VERIFIED (S2): 13 permit types listed, including freelance, part-time,
  temporary, mission, golden-visa, UAE/GCC national. Renewal needs "Fees must
  be paid according to the type of permit and the company's classification".
  Cancellation needs the company to "confirm that the worker has received all
  due entitlements" and to "Settle any outstanding fines for late issuance or
  non-renewal of the permit".
- VERIFIED (S2): MOHRE "may refrain from issuing or renewing, or may cancel
  work permits if the establishment ... is not compliant with the 'Wages
  Protection System'".
- VERIFIED (S3, 2019, historical): UAE and GCC workers were exempt from the
  permit fee; two-year permit fees varied by category. Treat as history.
- VERIFIED (mohre.gov.ae work-permit-quotas page): quota service needs a
  valid Taqeem report; "Ta'qeem fees : 406 dirhams"; business centre
  commission capped at 72; fees exclude "tax and collection charges".
- Requirement: a fee line is `{service, class, amount, source, as_of}`;
  the what-if shows the range only as "AED 250 to 3,450 per permit, by class
  (u.ae)" until the annex is keyed in by a human.

### 1.3 Emiratisation: private sector (MOHRE)

- VERIFIED (S1, updated 24 Nov 2026): "The UAE Cabinet approved an annual
  increase of 2 per cent in Emiratisation rates for skilled jobs at
  private-sector establishments with 50 or more employees, with an overall
  target of 10 per cent by the end of 2026."
- VERIFIED (S1): "MoHRE collects monthly financial contributions from
  establishments that fall short ... The contribution started at AED 6,000 in
  2022 for each position required to be filled by a UAE national and has
  since increased to AED 10,000 per month."
- SECONDARY (teamed.global quoting WAM, search excerpt): half-year check 30 June
  (1 per cent), year-end (1 per cent); from 1 July 2026 AED 10,000 per month
  (quote check row 6.07: not re-fetched; the u.ae page gives AED 10,000 per
  month with no date or half-year split), AED 120,000 a year per unfilled
  position. The 12-month figure is arithmetic on the monthly figure; the
  half-year split is SECONDARY. The WAM article itself failed to load.
- VERIFIED (S1): 20 to 49 employees, 14 listed economic activities (includes
  "Financial and insurance activities"): one Emirati in 2024, one more in
  2025, "From the beginning of 2026, covered establishments must maintain the
  total number of UAE nationals they employ." Contributions "as printed":
  AED 96,000 (2024 target) and AED 108,000 (2025 target) per national not
  hired. A 2026 contribution for this band: NOT FOUND.
- VERIFIED (S1): counting-related duties for an Emirati hire: valid work
  permit; contract per MOHRE rules; pay via WPS; minimum salary AED 6,000 a
  month; pension registration "within one month of the date the work permit
  is issued"; cancel the permit when employment ends; report contract
  changes that may affect Nafis eligibility.
- VERIFIED (S1): pay protections: no less pay than colleagues doing the same
  duties; no salary cut "because the employee receives benefits from a
  government support programme".
- VERIFIED (S1): advertising rules: no unskilled posts presented as
  Emiratisation vacancies; no reference to government Emiratisation policy or
  benefits without MOHRE approval.
- VERIFIED (S1): "Under Cabinet Resolution No. 43 of 2025 ... companies face
  financial penalties if they deliberately reduce their employee numbers,
  change their workforce classification or use other means to avoid meeting
  mandatory Emiratisation targets." Resolution text NOT READ.
- Skilled versus other jobs: the target applies to "skilled jobs". The
  definition of skilled (levels 1 to 3) is in MOHRE resolutions not read.
  NOT FOUND here. The user types the skilled flag per employee.
- Nafis: VERIFIED (S1) "extended until 2040"; "More than 32,000 companies
  have joined". Benefit amounts for Emiratis: NOT FOUND in pages read.

Requirements for the what-if simulator (Emiratisation):
1. Inputs: headcount band, skilled-job headcount, Emirati skilled headcount,
   target percentage, check date, monthly contribution parameter.
2. Output "gap in positions" = target positions minus counted Emiratis.
   Counted means: valid permit, WPS-paid (only where the entity is in WPS;
   a bank is excluded by MD 340 Art 4(10), so for it this test is skipped
   and replaced by "paid per payroll record"), pension-registered (SECONDARY in
   the
   2026-11-25 note, and consistent with S1 duties). A person failing any test
   is shown as "not counted" with the reason.
3. Contribution = gap x monthly parameter x months short. The parameter is
   configurable, defaults to the S1 AED 10,000 with source label. Show it as
   "illustrative, MOHRE sets the figure".
4. Removing a post or reclassifying a role to cut the target must trigger a
   warning citing Cabinet Resolution 43/2025 (S1). The simulator must never
   present a headcount cut or reclassification as a way to avoid the target.
5. Do not model Nafis payments to the employee as part of salary, and never
   let a what-if lower an Emirati's pay because of Nafis support (S1).
6. Test ideas: 49 versus 50 headcount band flip; Emirati below AED 6,000 not
   counted (2026-11-25 note, from 1 July 2026; SECONDARY, the u.ae page states
   the AED 6,000 minimum but not the 1 July 2026 date, quote check row 6.08);
   gap of zero gives zero; reducing headcount below 50 shows the 43/2025
   warning; unknown skilled flag blocks the result.

### 1.4 Banks and financial institutions (CBUAE track) [BANK-SPECIFIC]

Insurers: see section 15.3 for the insurance targets in the same release.

- VERIFIED (S6, CBUAE press release 22 April 2026): as of 31 Dec 2025,
  "the total number of UAE nationals employed across the banking, financial,
  and insurance sectors reached 23,364, while the Emiratisation rate in the
  sectors stood at 31%". Target table as printed: banking "45% by end of
  2026"; insurance companies "30% by end of 2026"; exchange houses and
  finance companies "30% by end of 2027". Banking 2026 targets by job type:
  critical roles 45%, leadership roles 30%, voting committees 30%.
- VERIFIED (S6): "the total number of jobs targeted for UAE nationals between
  2022 and 2027 stood at approximately 10,300"; the "Al Ain Initiative" had
  five banks committing 1,700 hires for 2025 and 2026.
- SECONDARY (peopleconnectglobal.com, Gulf News): March 2022 plan for 5,000
  managerial jobs in banking and insurance by 2026.
- CHANGED 29 Nov (second pass LB10): a CBUAE penalty regime exists. VERIFIED:
  CBUAE Administrative and Financial Penalties for Emiratization Violations
  Regulation, C 6/2025, effective 14/10/2025, In-Force
(https://rulebook.centralbank.ae/en/rulebook/administrative-and-financial-penalties-emiratization-violations-regulation),
  applying to licensed banks, financial institutions and insurers. Violations
  are circumvention, fictitious Emiratisation, incorrect data, failure to
  notify when a beneficiary stops working and unreported benefit changes
  (Art 2, Schedule 1); Art 4: fictitious nationals "will not be counted";
  Art 5.5: the CBUAE may reduce, waive, raise or instalment penalties. It
  penalises circumvention and false data, not a missed percentage as such;
  amounts are in Schedule 1 and are not copied. Its introduction says the
  CBUAE collects "contributions". STILL NOT FOUND: contribution rates; the
  legal instrument that makes 45 per cent binding on a single bank; how the
  CBUAE counts "critical roles". Do not apply the MOHRE AED 10,000
  rule to a bank by assumption. Which regime a bank is under (MOHRE
  contribution, CBUAE supervisory target, or both) needs counsel or the bank.
- Requirement: the simulator needs a `regime` switch per entity: `MOHRE_50`,
  `MOHRE_20_49`, `CBUAE_SECTOR`. For `CBUAE_SECTOR` it reports percentage
  against the published sector target by role type and states "no
  contribution formula published in sources read".
- Test ideas: a bank entity never shows a MOHRE contribution unless the user
  turns on `MOHRE_50`; role-type counts (critical, leadership, committee) sum
  correctly and are optional.

## 2. Contract change and termination (DL 33/2021, ER)

Earlier notes cover Arts 9, 43, 44, 51, 53. New reads below.

- Unfair dismissal, VERIFIED (S4; Art 47, number confirmed 29 Nov, second pass
  LB2 and quote check row 5.05): "The termination of the Worker's service by the
  Employer shall be unlawful if the termination of the Worker's service is due
  to his filing a serious complaint to the Ministry or filing a case against the
  Employer that has been proven to be true." The employer pays "a fair
  compensation to the Worker estimated by the competent court". "In all cases,
  the amount of compensation must not exceed the wage of the Worker for a period
  of three (3) months, calculated according to the last wage received thereby."
  It "shall not prejudice the right of the Worker to the warning allowance and
  the end-of-service gratuity". Gratuity for a foreign worker: "does not exceed
  two years' wage" (Art 51(6) in the earlier note).
- Important correction for a simulator: unlawfulness here is defined by
  retaliation for a proven complaint or case. The extract shows no general
  "arbitrary dismissal" head. So "three months cap" applies to that head. A
  what-if must not call every termination "unfair" or compute a "dismissal risk"
  from it. Whether other terminations can be unlawful: NOT FOUND in the extract;
  the 2026-11-26 note read Art 44 (summary dismissal grounds) only partly. Ask
  counsel. Second pass LB2 (29 Nov): a text search of the full 46 pages for
  "unlawful", "arbitrar" and "compensation" finds Art 47 as the only
  unlawful-termination head (other compensation heads: warning allowance, work
  injury, worker transfer); Art 44 (dismissal without warning, written
  investigation) is the grounds list.
- Final settlement, VERIFIED (S4): "within fourteen (14) days as of the date
  of the end of the contract, his wages and all other entitlements" (Art 53).
- Individual disputes, VERIFIED (S4; Art 54 "Individual Labor Disputes", number
  confirmed 29 Nov, second pass LB3 and quote check row 5.07, clauses 54(2),
  (3), (5)): "The Ministry shall resolve the dispute by a resolution whenever
  the value of the claim subject to the dispute does not exceed the amount of
  (50,000) fifty thousand AED, or whenever the dispute concerns the failure of
  either party to comply with the amicable settlement resolution". A party may
  "file a case before the Competent Court of First Instance ... within (15)
  fifteen working days from the date of notice or announcement of the
  resolution. It shall decide on it within (30) thirty working days". "During
  the course of the dispute, the Ministry may oblige the Employer to continue
  paying the worker wages for a maximum period of (2) months." A judicial-fee
  exemption heading exists; its text was not extracted.
- ER Art 31, VERIFIED (S5): a dispute application goes to the Ministry which
  "take[s] what it deems necessary to resolve the dispute amicably"; if not
  achievable "the Ministry shall refer the dispute to the competent court
  within (14) Fourteen days as of the application date".
- Conflict check: ER Art 31 (14-day referral, Cabinet Resolution 1/2022) and the
  decree-law dispute article (AED 50,000 limit, 15 and 30 working days) are both
  VERIFIED. Quote check 29 Nov (row 5.09): they may reconcile. DL 33 Art 54(4)
  says that where an amicable settlement is not possible "within the period
  specified by the Executive Regulation", outside the AED 50,000 track in 54(2),
  the Ministry refers the dispute to court, and ER 31(2) sets that period at 14
  days. Counsel to confirm (here, the advisor decision); whether the ER wording
  predates the 2024 amendment: NOT FOUND. Show both as "stated steps".
- Wage cap on deductions from final pay: see section 6. The earlier note
  already records Art 25 and ER Art 29.
- Official basis for "dispute probability": NOT FOUND, and none exists in the
  texts read. MOHRE publishes no base rates, scoring or outcomes by factor.
  A "dispute probability" number would be invented. Do not build it.
  Allowed alternative: a rules checklist ("notice given in writing? notice
  period within 30 to 90 days? dues paid within 14 days? claim value above or
  below AED 50,000, so MOHRE or court path") with no percentage.

Requirements for the contract-change or termination what-if:
1. Compute from the contract data only: notice pay (Art 43), gratuity
   (Art 51, basic wage, cap two years), leave cash-out, pending wages,
   permitted deductions (Art 25), 14-day payment date (Art 53).
2. Show the dispute path by claim value: up to AED 50,000 MOHRE decides;
   above that, referral to court after the amicable step. Label as
   "route", not as a prediction.
3. Show "unlawful termination" compensation only as a user-chosen scenario
   with the 3-month cap and the retaliation condition printed beside it.
4. Never output "win chance", "risk score" or "likelihood".
5. Test ideas: gratuity capped at two years of basic wage; claim of
   AED 50,000 exactly goes to MOHRE route and AED 50,001 does not (boundary,
   because the text says "does not exceed"); compensation cap equals
   3 x last wage; any "probability" field fails a schema test.

## 3. Residence visa validity, absence, overstay

- VERIFIED (S9, u.ae): validity "can be for 1, 2 or 3 years on a sponsored
  visa, or up to 5 or 10 years on an unsponsored visa". "UAE residents whose
  residence visa expired as a result of staying outside the country for more
  than six months for study, work or treatment, can apply for a permit to
  enter the UAE." Exceptions list includes "investors holding valid residence
  visas", "students enrolled in educational institutions abroad", and
  "expatriate residents working for the public sector sent by their employers
  to attend training ... or those working in their employers' offices abroad"
  (public sector wording; do not extend it to private employers).
- VERIFIED (S7, ICP): the service is "Issuance of a permit for residents
  staying outside the UAE for more than six (6) months, subject to providing
  a valid reason". "The application must be submitted from outside the UAE."
  "The customer may apply ... after completing 180 days of staying outside
  the UAE." "Upon approval ... entry into the UAE must be completed within 30
  days." "does not apply to residents of the Emirate of Dubai". "Exempted
  Categories: Golden, Green, and Blue Residence holders, and the husband of
  a UAE national woman ... may enter the UAE anytime as long as the residence
  remains valid." Fine wording as printed: "AED 100 ... for every 30 days or
  less spent outside the UAE".
- VERIFIED (S8, ICP cancellation): grace periods after expiry or
  cancellation: 180 days (Golden, Green, Blue holders and families, and
  others listed); 90 days (skilled workers levels 1 to 3, property owners);
  60 days (sponsored by a guarantor or host); "A 30-day grace period ... for
  all other categories". Overstay as printed: "A fine of AED 50 per day is
  applied for remaining inside the UAE starting from the day following the end
  of the grace period". "Family members' permits under the foreign worker's
  sponsorship must be cancelled before his residence is cancelled, or placed
  on hold for a limited period".
- VERIFIED (S9): "Normally, only the sponsor can cancel your residence visa."
  and the u.ae page states visit, tourist and residence overstay fines as
  AED 50 a day (it cites a Gulf News article for that point).
- GDRFA Dubai pages and the exit or entry stamp rules: GDRFA node 2106 was
  returned by search but not opened. Exit-ban rules: NOT FOUND.
- The ICP service pages dated Dec 2024; ICP pages say the six-month permit
  does not apply in Dubai. Dubai-specific rules: NOT FOUND.

Requirements:
1. Visa tripwire: per employee store `visa_type`, `expiry`, `last_entry`,
   `days_outside_ytd`. Alert at 150 days outside (configurable) with the line
   "six-month rule; exemptions depend on visa type". Golden, Green, Blue
   holders are exempt per S7: store the type, do not guess.
2. Expiry alerts at 90, 60, 30 days (configurable); grace days come from a
   table keyed by visa category with S8 as the source, user-editable.
3. Never display a fine total as law. Show "ICP page states AED 50 per day
   after grace; confirm with ICP".
4. Entry data needs a source (employee declaration or HR import). Do not
   infer travel from GPS or phone data.
5. Test ideas: 180 days outside gives alert; Golden visa suppresses the alert;
   grace table lookup by category; Dubai flag shows "permit route differs".

## 4. Remote work and cross-border (UAE only)

- VERIFIED (S5, ER Art 5(1)(a) and 5(2); quote check row 5.10): "Remote work:
  the work is performed wholly or partially outside the workplace and the
  connection between the worker and the employer shall be electronic instead of
  the physical presence – whether the work was parttime or fulltime." "The
  Ministry may create other work models based on the requirements of the labour
  market."
- VERIFIED (S17, MD 340): WPS exclusion for "Foreign workers employed by
  foreign establishments or their branches within the UAE, who receive their
  wages outside the UAE, based on a request submitted by the establishment
  and after the approval of the workers" and "Workers holding mission work
  permits for a duration not exceeding three (3) months".
- VERIFIED (S18): wages "can be in Emirati Dirham, or in any other currency
  if it is agreed upon between both parties in the employment contract".
- VERIFIED: residence absence rules in section 3 are the only UAE rule found
  that ties time abroad to residency status.
- NOT FOUND: any UAE rule on payroll tax or social security for a UAE-resident
  employee who works abroad for part of the year; any MOHRE rule limiting
  days abroad on remote work; any rule that a worker abroad needs a different
  permit. Do not research other countries (out of scope): a foreign
  tax or permanent establishment effect is not assessed here.
- VERIFIED (quote check section 5.3): DL 33 Art 17(6) says that where a worker
  "desires to perform his work remotely, whether from inside or outside the
  State, and with the approval of the Employer, the Employer may stipulate
  specific working hours". It is not a conflict with the NOT FOUND above, but it
  is relevant to the cross-border tripwire.
- Cybercrime decree-law (S20), Art 44 (verbatim list item): "Tracking,
  monitoring, revealing, transmitting, disclosing, copying or keeping the
  geographic location data of third parties" (item 5, quote check row 8.19) is
  within an offence when done "with the intention of invading the privacy ...
  without his consent in cases other than those authorized by law". Penalty
  figures are printed on the page; not repeated. A cross-border tripwire that
  tracks location therefore needs consent or another lawful basis, and is better
  built from declared travel than from device location.

Requirements for the cross-border tripwire:
1. Source of truth is a declared travel log, imported flights, or
   employee self-entry. Location tracking is off by default and needs
   explicit per-purpose consent (see section 5).
2. Output wording: "days outside the UAE against your visa rule", not
   "tax residency" or "payroll tax".
3. A foreign payroll or tax conclusion is out of scope: show "not assessed".
4. Test ideas: no consent record blocks any location feature; declared
   travel crossing 180 days raises the alert; export contains no GPS trail.

## 5. PDPL (DL 45/2021) and CBUAE implications

The Consumer Protection Standards and bank Outsourcing Regulation below are
[BANK-SPECIFIC]. For an insurer the equivalents are in section 15.2.

PDPL article-level reads are in 2026-11-26-pdpl-primary.md (Arts 4, 5, 6, 13
to 19, 21 to 23). New checks today:

- Status, VERIFIED (S23, u.ae page dated 04 Dec 2025): "The UAE Data Office
  will act as the federal data regulator". The page states no executive
  regulation. The 2026-11-26 note records a Cabinet merger into a Federal
  Authority for AI and Data (SECONDARY). Executive regulation still NOT FOUND
  in primary sources; treat as unissued. Re-check before launch.
- Employee monitoring or profiling: no UAE text read bans or permits it as a
  class. PDPL Art 21 (earlier note): an impact assessment is required for
  "systematic and comprehensive assessment of the personal aspects ...
  using automated processing, including profiling, having legal consequences
  or serious impact" and for "a large volume of Sensitive Personal Data".
  Art 18(4): "The Controller shall include the human element in reviewing
  automated processing decisions at the request of the Data Subject."
- Health data: sensitive under the PDPL definitions (Art 1, earlier note).
  Insurance claims data tied to a person is health data in practice.
- Cross-border: Arts 22 and 23 (earlier note); no adequacy list found.
- Retention: no fixed period in the PDPL.
- Employee consent: "freely given" does not appear in the PDPL text (earlier
  note). The CBUAE Open Finance Regulation does require consent that is
  "specific to the purpose ..., informed, unambiguous, and freely given" (S11,
  Art 22(2.1); quote check row 2.21), but that regulation governs financial
  customers, not employer-employee data.

CBUAE rules that touch a bank using analytics on its own employees:

- Consumer Protection Standards (S15) protect Consumer (customer) data, not
  staff data. VERIFIED relevant parts for a vendor handling customer-linked
  data: 6.1.4.1 outsourced parties must "meet the fit and proper policy
  regarding Data management"; 6.1.4.2 access "authorized in Writing ...
  regularly monitored", contracts "must prohibit the unauthorized disclosure";
  6.1.4.5 on termination data "retrieved ... and/ or destroyed"; 6.1.6.3
  "hold and store all Consumer and transaction Data within the UAE as
  prescribed by the Central Bank"; 6.1.6.1 retention "minimum of 5 years".
- Outsourcing regulation (read 2026-11-29 in the VAT note, Art 8.1): a bank
  "must obtain a prior notice of non-objection from the Central Bank" before
  outsourcing a material activity; Art 5 data ownership and access, Art 5.7
  regulator access, Art 5.8 breach notice. Whether HR analytics is "material"
  is the bank's call (Art 2.2).
- NOT FOUND: any CBUAE text specific to employee analytics or HR data.
  The bank's own HR policy and its DPO decide; the vendor must support them.

Requirements:
1. Each analytic (attrition risk, pay equity, productivity, sentiment) is a
   "purpose" record with lawful basis, retention, role access, DPIA link and
   a human-review path. Off by default.
2. Any score about a person stored with its inputs, model version and an
   explanation; subject access shows it (Art 13, 18).
3. No automated adverse decision (termination, pay cut, denial) is taken by
   the product. It may only flag for a human.
4. Use aggregated views with a minimum cell size (configurable, default 10)
   for managers.
5. UAE storage region by default for a bank tenant; sub-processor register
   with the Art 23 basis; breach clock configurable.
6. Test ideas: a score with no human-review record cannot trigger a
   workflow; a cell below the minimum size is hidden; subject access export
   includes scores; a tenant flagged "bank" refuses a non-UAE region.

## 6. Earned wage access (EWA) and salary advances

- VERIFIED (S4, via 2026-11-26 note, Art 25(1)(a)): deductions allowed for
  "Recovering loans granted to the Worker, within the maximum monthly deduction
  rate from the Worker's wage stipulated in this Article, after obtaining the
  Worker's written consent, and without any interests" (full wording, quote
  check row 5.02). Art 25(1)(b): excess payments, not above "twenty percent
  (20%) of the wage". Art 25(2): multiple deductions never above "fifty percent
  (50%) of the wage". Other Art 25 caps (second pass LB1, quote check row 5.04):
  (f) violations "shall not exceed five percent (5%) of the wage"; (g)
  court-judgment debts "shall not exceed a quarter of the wage" (more for
  alimony); (h) damage "shall not exceed the wage of (5) five days per month".
- VERIFIED (S14, CBUAE Decree-Law 6/2025, Art 61(1)): licensed financial
  activities include "Providing credit facilities of all types", "Providing
  funding facilities of all types", "Providing stored values services, retail
  payments and digital money services", "Providing currency exchange and money
  transfer services". Art 60 (SECONDARY, search excerpt only): "No Person may
  carry on any of
  the Licensed Financial Activities without obtaining the required license".
- VERIFIED (S13): "No Person shall provide or engage in the Promotion within
  the State of any of the Retail Payment Services ... without obtaining a
  prior License from the Central Bank unless this Person is an exempted
  Person."
- NOT FOUND: any CBUAE or MOHRE text that names "earned wage access" or
  "salary advance" as a product, and any statement that an employer's own
  advance to its staff is or is not "credit facilities". The employer-
  advance route sits in DL 33 Art 25 (interest-free, written consent, within
  the monthly deduction rate).
- Reading (inference, not a quoted rule): an employer paying its own staff an
  interest-free advance from its own funds, recovered under Art 25, is an
  employment matter. A third party (the product vendor, a fintech, a bank
  partner) that funds the advance, charges a fee or interest, or holds funds
  is likely within Art 61 credit, funding or payment activities and needs a
  licensed partner. Fees: NOT FOUND for any permitted amount.
- Interaction with WPS: MD 340 (S17) sets the 85 per cent on-time rule; an
  advance recovered by deduction must keep the net pay lawful. The 2026-11-25
  note records that the 85 per cent test practically limits compliance
  deductions.
- [BANK-SPECIFIC] Bank client: MD 340 Art 4 excludes "Banks and financial
  institutions" from WPS (S17), so a bank's own payroll may not use WPS.
  Whether that covers an insurer: section 15.1. Its advances still sit
  under DL 33 Art 25 and its own CBUAE licence terms. Whether the bank's
  salary-linked staff loans are a banking product (yes, likely) is the bank's
  matter.

Requirements:
1. Product role is "employer-funded advance request, approval, and
   deduction schedule" only. No vendor funds, no fee, no interest, no
   float.
2. Written employee consent captured per advance with the repayment rate.
3. Deduction engine caps: 20 per cent only where the item is an overpayment; 5
   per cent for violations, a quarter for court-judgment debts, five days' wage
   a month for damage; 50 per cent overall (every Art 25 cap, not only 20 and
   50); loan recovery within the "maximum monthly deduction rate" (value NOT
   FOUND, configurable, empty by default).
4. Anything funded by a third party is blocked behind a licence flag set by
   a human, with the licensed partner named.
5. Test ideas: advance with interest field rejected; deductions summing above
   50 per cent rejected; missing written consent blocks payroll inclusion;
   third-party-funded flag without partner blocks release.

## 7. Health insurance (Abu Dhabi, DoH)

- VERIFIED (S16, DoH policy DOH/POL/STR/HIE/1.1/2020, effective 16 April
  2020): "the system is financed through mandatory health insurance (with
  the exception to Thiqa) and has three main sources of financing: Employers
  or Sponsors, the Government, and Individuals. The Health Insurance scheme
  places responsibilities on any Insurer, Broker, Third Party Administrator,
  Health Provider, Employer, Sponsor ..., and Insured Persons".
- SECONDARY (search excerpt of Law No. 23 of 2005, doh.gov.ae): "The Employer
  shall undertake to provide health insurance coverage for all his
  employees/workers and their family members including an employee's/worker's
  wife". Full text fetch failed; mark excerpt-level. Article number NOT READ.
- VERIFIED (S16): data exchange rules apply to the Abu Dhabi Health
  Information Exchange (ADHIE): facilities must "obtain patient consent for
  the sharing of Patient Data via the ADHIE"; a listed non-permitted use is
  "Transfer, transmit, share, make available or provide access to any Patient
  Data that is received or made available from or accessed through the ADHIE
  Platform outside the United Arab Emirates". This governs ADHIE participants;
  whether it binds an employer or HR vendor: NOT FOUND (inference: no, unless
  they are participants).
- VERIFIED (S24, CBUAE Insurance Brokers' Regulation C 1/2024, in force
  from 15/2/2025): "No Person shall provide or engage in Insurance
  Brokerage within the State without being Licensed by the Central Bank"
  (Art 2.1) and "No Company shall engage with any Person to obtain Insurance
  Brokerage services, unless such a Person is Licensed" (Art 2.2). Brokerage
  includes "soliciting, negotiating or selling" (Art 1.20). Personal Data is
  tied to "Central Bank Notice CBUAE/BSD/N/1661 dated 18 April 2022 Guidance
  on the Personal Data that Can be Collected for Insurance Policies" (Art
  1.26); the notice text was NOT READ.
- Premium or quote rules for Abu Dhabi: the Healthcare Insurers Manual (48
  pages) was opened but the extraction returned only definitions. Approved
  plan lists, rating rules and broker conduct: NOT FOUND in what I read.
- Employer deducting premium from salary: CHANGED 29 Nov (second pass D4,
  https://www.doh.gov.ae/-/media/0BE585B5E6814D81913697DD6E644C02.ashx, 106 pp,
  direct-quote mode; article number NOT CAPTURED, unverified): "An Employer
  shall be responsible for the cost of providing Basic Health Insurance Policies
  to the Employee and Employee's dependents and shall not pass on the cost of
  providing such policies, or any part thereof, to its Employees." The penalty
  table lists "passing on part of the cost of the health insurance policy to the
  Insured" with "a refund of the deducted amount". Basic policies only; the
  employer duty covers "wife and three children under 18". Dubai (DHA) position:
  secondary site only. DoH rules on employer sharing of data: PARTIAL (violation
  20, confidentiality of the Insured's files; nothing specific to an employer or
  HR vendor).

Requirements for the insurance renewal engine:
1. Ingest policy and claims data as aggregates: counts, cost by band, loss
   ratio. No diagnosis-level or named-claim data in HR views. Individual
   claims stay with insurer or TPA.
2. Data minimisation: member list for quotes = age band, gender, plan tier,
   emirate; no names, no Emirates ID, no medical history unless the insurer
   already holds it.
3. Quote comparison is a tool for the employer; the product must not itself
   "sell, solicit or negotiate" insurance. Any commission, referral or
   marketplace function needs a CBUAE-licensed broker. Treat as "needs
   licence" until counsel clears.
4. Keep the DoH-approved plan name and the emirate on every quote line;
   block a quote with no approved-plan reference for an Abu Dhabi employee.
5. Test ideas: export with a name field fails; quote with commission field
   and no broker licence number is blocked; Abu Dhabi employee on a plan with
   no DoH reference flagged.

## 8. WhatsApp Business and voice for HR

- Earlier note (channels): Meta pricing and template rules read; TDRA page on
  marketing SMS read; TDRA on WhatsApp or OTT messaging: NOT FOUND; sender-ID
  rules: NOT FOUND. Still true. No new UAE text found today on WhatsApp.
- VERIFIED (S20, cybercrime Art 44 item 1): the offence list includes
  "Eavesdropping, intercepting, recording, transmitting, broadcasting, or
  revealing conversations, communications or audio or visual materials" when
  done with intent to invade privacy "without his consent in cases other than
  those authorized by law". This is the primary hook for call and voice-note
  recording. It is conditioned on intent; read with counsel.
- PDPL (earlier note): voice is a named identifier (Art 1); recordings need a
  basis; consent is withdrawable.
- NOT FOUND: any UAE rule giving a general right to record calls at work with
  notice only, and any TDRA statement on call-recording by employers (TDRA pages
  were not searched in the second pass, D3; Penal Code Art 431 is cited only by
  a secondary guide and was not opened).

Requirements:
1. WhatsApp for HR is transactional by default (approvals, payslip ready,
   leave status). Marketing-style messages need opt-in, stored per person
   and per purpose, with an opt-out keyword.
2. Never send payslip contents, salary figures, health or visa-sensitive
   detail in a message body; send a secure link behind login.
3. No call recording or voice-note storage by default. If enabled: explicit
   consent per purpose, announced at start, retention rule, access log.
4. Message logs are employee data: include in subject-access export and in
   retention.
5. Sender and template changes are logged. Do not claim TDRA approval.
6. Test ideas: payslip amount regex in outbound body blocks send; recording
   toggle off by default; opt-out stops marketing category; export includes
   message log.

## 9. WPS pre-flight beyond the earlier note

New reads from MD 340 of 2026 (S17, in force "as of June 1, 2026"):

- NOTE (second pass LB6): the English item 10 "Banks and financial institutions"
  sits under the English heading "Cases Excluded from Wage Protection System";
  the Arabic signed text has the heading "excluded from the calculation" and
  item 10 "البنوك والمصارف" (my reading: banks and banking institutions). The
  Arabic prevails; insurers and finance companies are named in neither language.
- VERIFIED: "All establishments registered with the Ministry shall pay the
  wages of their workers on the due date ... through the Wage Protection
  System approved by the Ministry, or any other systems adopted by the
  Ministry".
- VERIFIED exclusions (Art 4(1) to 4(11), all printed): a worker with a wage
  claim "referred to
  the competent court, or for which an executive instrument has been issued";
  a worker "against whom an absconding report has been filed"; a worker whose
  liberty is restricted by order; a worker "on unpaid leave during the period
  of the approved leave, provided that the Ministry is notified"; seafarers;
  "Foreign workers employed by foreign establishments or their branches
  within the UAE, who receive their wages outside the UAE"; mission permit
  holders up to three months; fishing boats and public taxis owned by
  individual citizens; "Banks and financial institutions"; "Places of
  worship". Each exclusion needs the Ministry notified or documents filed,
  except the entity-type ones.
- VERIFIED: an establishment "may delegate whomever it deems appropriate to
  pay its workers' wages, provided that the Ministry is provided with the
  delegate's data and a copy of the delegation or the contract"; "the
  establishment shall remain responsible".
- VERIFIED (S18): payment through "banks, exchange houses or financial
  institutions authorised by the Central Bank"; AED or another agreed
  currency; due on the first day of the month; "at least 85 per cent" on time
  "(where lawful deductions apply)".
- VERIFIED ABSENT from the full MD 340 text (Arts 1 to 8, Annex 1): a rule
  that wages must go to the worker's own account in the worker's name; payroll-
  card terms. The Exchange
  Business Regulation (S12, C 7/2025, in force 26/6/2025) lists Art 3.2.3
  "Salary Processing through WPS, subject to obtaining separate LNO from the
  Central Bank prior to launching WPS payroll cards", so payroll cards are a
  licensed activity. Own-account rule: treat as a pre-flight "warning, not
  law" and ask MOHRE.
- VERIFIED (S17): Art 1(3) "All establishments shall submit documents and
  data to prove the payment of their workers' wages"; Art 2(2) a worker is
  not treated as unpaid if they receive "no less than 85% of their entitled
  wage value" where the gap is lawful deductions; Art 6 a procedural guide
  will follow (NOT READ). Annex 1 steps: day 5 new work permits suspended;
  day 11 fine plus third-category reclassification on repeat within six
  months; day 16 automatic labour-dispute registration for 25 or more
  workers; day 21 executive instrument, attachment, travel ban and referral
  to Prosecution for larger employers. Steps are in the Annex as printed;
  keep them as parameters, not code.
- Earlier notes already cover SIF layout and the 85 per cent and penalty-day
  caveats.

Pre-flight validations to implement (rules are checks, not legal claims):
1. [BANK-SPECIFIC; insurer: see 15.1] Entity flag "bank or financial
   institution": WPS file generation is off with the message "excluded under
   MD 340 Art 4 (list); confirm". A human sets the flag with evidence; it is
   never on by default for an insurer.
2. Per-employee exclusion flags with required notified-date and document
   reference; excluded employees are omitted from the SIF and from the 85
   per cent denominator only if the flag is evidenced.
3. Month and year in one SIF only (2026-11-25 note).
4. Net after deductions respects every Art 25 cap (5 per cent violations, a
   quarter court debts, five days damage, 20 per cent overpayments, 50 per cent
   overall) and shows the 85 per cent figure.
5. Delegate payroll: store the delegate and the MOHRE-notified date.
6. Due date: first of the month; alert from day 2 (configurable). No
   hard-coded penalty days.
7. Employee bank or IBAN field must belong to the employee: name match
   check as a warning only.
8. Test ideas: bank entity blocks file; unpaid-leave flag without notified
   date blocks exclusion; two months in one SIF rejected; IBAN holder name
   mismatch warns; 84 per cent paid shows red.

## 10. Benefits in kind, flexible benefit credits

- Labour law: the wage definition and deductions are in the earlier note
  (Art 1, Art 25). Gratuity uses the basic wage (Art 51(5)), so moving value
  between basic and allowances changes gratuity and overtime (Art 19(2) uses
  the basic wage). A benefit credit is therefore not neutral.
- Converting unused benefits into leave: NOT FOUND. The only leave rule read:
  annual leave and cash-out in the earlier note (DL Art 29). No text read
  allows swapping a statutory benefit for leave.
- Converting benefits to goods or vouchers: NOT FOUND in labour texts.
- VAT (read 2026-11-29 in the VAT note): ER 53(1)(c) blocks input tax on
  staff goods and services given free for personal benefit, with listed
  exceptions (labour-law mandatory items, contractual or documented policy
  "in accordance with the cases and conditions prescribed by the Authority",
  health insurance for the employee, one spouse and up to three children
  under 18). Whether a free supply to staff is a "deemed supply": open (Q27).
- Corporate tax: no specific article for benefits in kind (VAT note, Art 28
  general test). Personal tax on employees: none in the UAE (not researched
  further).
- Statutory items cannot be traded away: a flexible plan can only choose
  among benefits above statutory minimum. Paying cash in lieu of a statutory
  right (for example leave) is limited by DL 33; read counsel.

Requirements for the benefit reallocator:
1. Credits are applied only to a list of optional, non-statutory benefits.
   Statutory items (leave, notice, gratuity basis, health insurance where
   mandatory) are locked.
2. Each benefit has `cash_alternative` and `vat_treatment` fields set by a
   human; default blocked-input-tax assumption for goods (ER 53(1)(c)).
3. Moving amounts between basic and allowance shows the effect on gratuity
   and overtime before saving, with the legal basis printed.
4. Unused credit to cash needs a policy record and is treated as wage in
   payroll and WPS.
5. Test ideas: reallocating from basic to housing lowers gratuity and shows
   it; a statutory item cannot be picked; goods benefit without VAT
   treatment blocks.

## 11. Addendum from the coordinator (a to h)

### 11a. CBUAE Open Finance regulation

- VERIFIED (S11): Circular 03/2025, "Issued on 10/7/2025 Status: In-Force". It
  replaces C 7/2023 (marked Repealed; "effective from 15/4/2024"). Scope (Art 5
  "Accounts and Products", list as printed; quote check row 2.20): deposits,
  payment accounts and services, savings, cards, standing orders, direct debits,
  stored value, "credit, loans and any other personal finance accounts and
  products", mortgages, and "insurance products". Salary or payroll accounts are
  payment accounts in effect; the list does not name payroll or employers.
- Consent (Art 22 "Data Privacy and Consent", 22(2.1); quote check row 2.21):
  "specific to the purpose", "informed, unambiguous, and freely given", "for
  each purpose in a manner that is clearly distinguishable"; recurring consent
  valid "up to a maximum period of twelve (12) months"; withdrawal "at any time
  and for any reason". 22(5): consent is invalid if it covers "Personal Data
  that is not relevant or not limited to what is necessary".
- Art 61(1)(d) of DL 6/2025 (S14): "Providing open finance services" is a
  licensed activity. Who may access: licensed Open Finance Providers acting
  with user consent. Whether an employer or payroll vendor can be an
  authorised data recipient for an employee's account: NOT FOUND, and the
  regulation as read makes the licensed provider the actor.
- Requirement: no bank-account reading of employees (for example to verify
  salary credit or tenancy) without a licensed Open Finance Provider route and
  per-purpose, 12-month-max consent. Until licensed: employee uploads
  statement or documents by choice.

### 11b. Remittance, salary split, paying to the employee's own account

- VERIFIED (S12): "No Person may carry on or engage in Exchange Business in
  the UAE unless such Person is licensed by the Central Bank" (Art 2.2);
  banks are deemed licensed (Art 2.3). "Remittances" definition (Art 1.31):
  "accepting money from a Payer for the purpose of money transmission or
  receiving money on behalf of or to be made available to a Payee ...
  domestic and cross-border". Remittance funds must go to "designated
  remittance intermediate account(s)" at a bank (Art 24.11.1).
- VERIFIED (S14): money transfer services need a licence (Art 61(1)(e)).
- A payroll product that splits salary to several accounts or sends a share
  abroad is moving money for an employee: likely a remittance or payment
  service unless the licensed bank or exchange house executes it and the
  product only passes instructions. Instruction-only pass-through may still
  need a payment-initiation licence: NOT FOUND, ask counsel.
- Own account: NOT FOUND as a stated MOHRE rule in MD 340 (section 9).
  Splitting is an employee instruction, so keep consent and bank-side
  execution. Only the net pay in the SIF line must reconcile with the total
  paid.
- Requirement: split and remittance are executed only by a licensed bank or
  exchange house; the product stores the employee's written instruction and
  produces a file for the licensed party. No funds held by the vendor.

### 11c. Ramadan and Eid announcements

- VERIFIED (S19, MOHRE 12 Feb 2026): "MoHRE ... has announced a reduction of
  normal working hours for private sector employees across the UAE by two hours
  per day during the Holy Month of Ramadan." "Private sector companies may
  implement flexible working arrangements or remote work within the limits of
  the daily working hours set for the days of Ramadan". "This decision is in
  implementation of the Implementing Regulations of Federal Decree-Law No. 33 of
  2021". Basis in the ER (S5, ER Art 15(2); DL 33 Art 17(4) leaves Ramadan hours
  to the ER and Art 17(1) sets 8 hours a day, 48 a week): "The normal working
  hours shall be reduced by two hours during the holy month of Ramadan."
- VERIFIED (MOHRE news list on S3 page): "2 and 3 December 2026 Declared as
  Official Holiday for the Private Sector" (13 Nov 2026 headline). Who
  announces: MOHRE, by press release, for the private sector. Body text of
  the holiday release not opened. Eid dates by moon sighting: not researched.
- Pay in Ramadan: no text read says wages fall (earlier note, inference).
- Requirement: Ramadan shifter reads dates from a MOHRE-announcement record
  (date, link, text) that a human enters; hours default = contract hours
  minus 2; overtime counts beyond reduced hours only as the earlier note's
  inference, flagged. Test: no announcement record means no shift rewrite.

### 11d. Contractor or freelancer misclassification

- VERIFIED (S2): the freelance work permit is for individuals working
  "independently ... without being sponsored by an employer in the UAE and
  without requiring an active employment contract ... without being
  considered an employee of those entities".
- VERIFIED (S2): MOHRE may refuse or cancel permits where an establishment is
  "fictitious" or non-compliant with WPS; separate rule for fake Emiratisation
  (S1, Resolution 43/2025 penalties).
- VERIFIED (S22, FTA): a natural person is subject to corporate tax "only if
  Total Turnover derived from Business or Business Activities exceeds AED 1
  million within the calendar year"; "Wages" are "not considered as Business
  or Business Activities". So recharacterising a contractor as an employee
  moves income from business to wages; no UAE tax text read says more.
- NOT FOUND: an official "hidden employment" test in UAE labour law as read;
  the DL 33 Art 1 definitions of worker and employment relationship are in
  the earlier note (definitions read, no multi-factor test found). ICP
  position: NOT FOUND.
- Requirement: a "misclassification shield" may list factual indicators
  (single client, fixed hours, employer tools, long term) as a prompt for
  counsel. It must not conclude "this person is an employee". Test: output
  contains no legal verdict.

### 11e. Intercompany recharges (mainland, free zone, DIFC or ADGM)

- Tax group, VERIFIED (VAT note, ER 12): supplies within a tax group "may be
  disregarded"; members jointly liable. Outside a group a recharge between
  separate UAE entities is a supply: treatment depends on the facts
  (service, disbursement or agent): NOT FOUND in text read (VAT note Q7).
- Free zones: non-designated free zones are inside VAT; designated zones are
  outside the State for VAT in defined cases (VAT note, DL 50 to 52).
- Corporate tax transfer pricing, VERIFIED (VAT note, CT Arts 34 to 36, 55):
  arm's length, related party at 50 per cent, master file and local file when
  the Minister's conditions are met; thresholds NOT READ. My search for the
  Ministerial Decision on thresholds returned nothing on the FTA or MoF hosts.
- DIFC and ADGM: own data-protection laws; not read.
- Requirement: the intercompany splitter records allocation key, method,
  counterparty TRN, related-party flag and a VAT treatment chosen by a human;
  it never infers VAT. Produces a related-party listing. Test: related
  party without method blocks posting.

### 11f. Dependant sponsorship, schooling and ticket allowances

- VERIFIED (S10): sponsors may bring "spouse, unmarried daughters, sons under
  25 years old, and children with special needs"; "minimum salary of AED
  4,000 or AED 3,000 plus accommodation"; "Dependents are granted a 6-month
  grace period from the date of expiry or cancellation of their visas";
  family permits are linked to the sponsor's and "If the sponsoring family
  member's visa is cancelled, it requires cancellation of the visas of the
  dependents".
- VERIFIED (S8): family permits cancelled before the worker's residence is.
- Schooling and ticket allowances: NOT FOUND as statutory in DL 33 or the ER
  as read in earlier notes; the worker's air ticket home is not in the Art 51
  gratuity basis. Treat as contractual only (inference from absence, not a
  quoted statement). Health cover for family in Abu Dhabi is mandatory
  (section 7, excerpt).
- Requirement: the dependant concierge tracks each dependant's expiry,
  sponsor link, health insurance and cancellation order. Allowances are
  contract fields with a "contractual, not statutory" label. Test: sponsor
  cancellation with live dependants raises a blocker.

### 11g. Monitoring employee systems and downloads at offboarding

- PDPL: monitoring is processing; basis, notice, DPIA when systematic
  (earlier note). Cybercrime Art 44 (S20) concerns privacy invasion by
  intercepting or recording communications without consent; reading content
  of private messages is the risk, logging file transfers on company systems
  is not named there. Counsel should confirm the line.
- Copyright (S21): employer owns economic rights in a Work created in the course
  of employment that is "related to activities or business of the employer" or
  uses "the employer's ... information, tools ..." (Art 28(2) and 28(3), quote
  check row 8.22; text quoted in substance). A Work "unrelated to the employer's
  business" belongs to the employee.
- Labour law (earlier note): final dues within 14 days (Art 53); deductions
  for damage need the Art 25(1)(h) route; no wage may be withheld to force
  return of devices beyond Art 25.
- Requirement for IP-leak protection: metadata only (file names, volume,
  destination type), role-limited, notice in the policy, DPIA, no content
  capture, no private-account scanning. Output goes to a human reviewer; never
  auto-withhold pay. Test: content fields rejected; alert needs reviewer.

### 11h. Live job-posting data for salary benchmarking

- PDPL is not engaged by company postings that hold no personal data
  (inference; postings with recruiter names are personal data).
- Copyright (S21): protected works include "databases and similar Works
  identified by a resolution of the Minister"; CORRECTED 29 Nov (quote check row
  8.23): the sentence "the compilation, arrangement or any effort therein ...
  classified as innovation" closes Art 3 and refers to the unprotected
  categories in Art 3(2) to (4) (official documents, news, public-domain works);
  it does not extend database protection. Database protection rests on Art 2(2):
  "Smart applications, software and software applications, databases and similar
  Works identified by a resolution of the Minister". Copying a database for a
  single personal non-commercial copy is excluded for databases except limited
  holder cases ("Software, software applications and databases, except as
  indicated in Clause (2)"). A separate sui generis database right: NOT FOUND in
  this text. Website terms of the job board and contracts apply on top: not
  read.
- Requirement: use licensed feeds or user-supplied ranges; store derived
  statistics (median, count, source, date), not copied posting text; honour
  site terms and robots rules; keep the source URL. Test: raw posting text
  is not persisted; each benchmark shows source, date and sample size.

## 12. Do-not-hard-code list

AED 10,000 monthly contribution, AED 96,000 and 108,000 (2024 and 2025),
AED 50,000 MOHRE claim limit, 3-month compensation cap, 14-day payment
window, 15 and 30 working-day court steps, AED 250 to 3,450 fee range,
AED 50 and AED 100 ICP fines, 180-day absence, grace periods (180, 90, 60,
30), the 85 per cent WPS test, AED 4,000 or 3,000 sponsor salary, 45 per
cent bank target. Each is a dated, sourced, editable parameter with an
owner-confirm flag.

## 13. Feature idea versus legal position

Verdict key: A = allowed, AC = allowed with conditions, N = needs licence or
counsel, X = do not build as framed.

### First list

| Idea | Verdict | Rule behind it |
|---|---|---|
| What-if simulator | AC | No dispute odds (s2); CBUAE non-objection |
| Emiratisation optimiser | AC | No tricks; 43/2025; bank/insurer regime |
| Insurance renewal engine | AC | Aggregates; no broking (s7); insurer? |
| Policy-drift auditor | A | Internal comparison; no basis issue |
| Cross-border tripwire | AC | Declared travel; no GPS (s3, s4) |
| Gratuity escrow | N | Own escrow N; MOHRE voluntary scheme AC (note) |
| WPS pre-flight | AC | Not a claim; bank/insurer? (s9,15.1) |
| Benefit reallocator | AC | Statutory items locked (s10) |
| Project margin | A | Internal costing; allocation only |
| Earned-wage advances | N | Vendor-funded N; own-fund AC; [bank] |
| Self-healing approvals | AC | Human sign-off kept; log all |
| WhatsApp concierge | AC | Transactional; no data in text (s8) |
| Exit clawback | AC | Art 25(1)(a),(b),(h) caps; consent |
| Shift-swap guardrails | A | Check hours (Arts 17-19) |
| Attrition radar | N | Profiling; DPIA, human review (s5) |
| Skills graph | AC | Purpose and consent; no sensitive data |
| Meeting cost | AC | Aggregate only; no recording (s8) |
| Pay-equity simulator | AC | Aggregates; supports Nafis rule (s1.3) |
| Time-to-productivity | AC | Aggregate; not an individual score |
| Exit interviews | AC | Voluntary; documented for CBUAE posts on one reading of F&P Art 10.5 (an interpretation, 15.4) |

Notes on the first list:
- [bank] marks a row whose answer changes if the client is a bank. The N
  rows are judged for a vendor or an unlicensed employer; an insurer is not
  licensed for exchange or credit, so for the insurer they stand. A bank is
  deemed licensed for exchange business (S12 Art 2.3) and holds credit
  licences, so a bank doing these for its own staff is a bank matter.
- Gratuity escrow: DL 33 Art 51(8) lets Cabinet approve alternative
  schemes, and a MOHRE page (SECONDARY, search excerpt) describes a
  "voluntary scheme through which end-of-service benefits of employees are
  invested in well-proven Investment Funds" approved by MoHRE and the SCA
  (Cabinet resolution in force Nov 2023). Not read in full. So a scheme
  through that route may be allowed (AC); an own escrow run by the vendor is
  not. Funds-holding by the vendor = licence risk (S14). Build as a
  ledger and accrual report only.
- Exit clawback: only deductions allowed by Art 25; end-of-service
  deductions within the ER Art 29 three-month window for violation and
  damage items (earlier note). Anything else needs a court.
- Attrition radar: not banned, but PDPL Arts 18 and 21 and the bank's own
  policies make it a DPIA item; no automated action.

### Second list

| Idea | Verdict | Rule behind it |
|---|---|---|
| Hiring ROI | A | Internal analytics on own data |
| Org-merge sandbox | AC | Pseudonymise people; DPIA if profiling |
| Market salary radar | AC | Licensed or derived data only (11h) |
| Bus-factor | AC | Role metadata only; no content scan |
| Office/visa desk optimiser | AC | Visa dates from HR; no location (s3) |
| Travel per-diem settler | N | Per-diem VAT/CT rules NOT FOUND (Q26) |
| Ramadan shifter | AC | Needs MOHRE announcement record (11c) |
| Loan/tenancy verifier | N | Open finance licence; [bank: own data] |
| Dependant concierge | AC | Tracking only; sponsor's duty (11f) |
| Remittance splitter | N | Licensed party only; [bank: licensed] |
| IP-leak protection | AC | Metadata, notice, DPIA, human (11g) |
| Misclassification shield | AC | Prompts only; no verdict (11d) |
| Intercompany splitter | AC | VAT chosen by human; TP flags (11e) |
| 1-on-1 copilot | AC | No recording by default; PDPL basis |
| Cross-cultural friction checker | X | Profiles nationality or culture; risk |

Notes on the second list:
- Loan/tenancy verifier: reading bank data is an Open Finance activity (S11,
  S14); employee-uploaded documents are fine.
- Cross-cultural friction checker: ER classification already weighs "cultural
  and demographic diversity" of the workforce (s1.1), but scoring people by
  nationality or culture is a high-risk profiling and discrimination issue;
  nationality-based rules are allowed only where law requires (Emiratisation
  counts). Do not build as framed.
- 1-on-1 copilot: summarising notes the participants type is fine; capturing
  audio is Art 44 and PDPL territory (s8).

- Client-type dependence: rows marked "bank" apply only if the client is a
  bank. For the insurer client the WPS, Emiratisation, termination and
  data-location rows change; see section 15.

## 14. Questions for counsel and for MOHRE or the bank

1. Which Emiratisation regime binds the bank client: MOHRE contribution, CBUAE
   sector target, or both? A CBUAE penalty regime exists (C 6/2025,
   circumvention and false data); a consequence for missing 45 per cent as such
   is NOT FOUND.
2. Class A, B, C mapping and the current fee annex (Cabinet Resolution 18/2022
   has no numeric thresholds; fee annex in Cabinet Resolution 21/2020 and MD
   209/2022, not read).
3. Whether any termination other than retaliation can be unlawful under DL 33
   and what compensation applies (a full-text search of the 46 pages finds Art
   47 as the only unlawful-termination head, second pass LB2).
4. Whether an employer-funded advance with a vendor-run workflow needs any
   licence; whether a vendor-funded one is credit under Art 61(1)(b).
5. Whether wages must go to the worker's own account; whether MD 340 exempts a
   bank's subsidiary payroll.
6. Whether a payroll tool that only transmits a split or remittance
   instruction needs a payment-initiation licence.
7. Employer duty to pay health premiums for family in Abu Dhabi (found for Basic
   policies, second pass D4, article number not captured); premium deduction
   legality (the same text says the employer "shall not pass on" the cost of
   Basic policies); DoH rules on broker quotes.
8. Status of PDPL executive regulations and the new authority; DIFC and ADGM
   entities.
9. Call recording consent standard in an HR setting.
10. Transfer-pricing thresholds (found, Ministerial Decision 97/2023 Art 2; see
    the VAT note) and VAT treatment of intercompany recharges (disbursement
    against reimbursement: FTA clarification VATP013 as reproduced at
    solvefortax.com, PDF not opened, second pass V19).
11. Does MD 340 Art 4(10) "Banks and financial institutions" cover an insurer or
    Takaful company? The Arabic item 10 reads "البنوك والمصارف" (my reading:
    banks and banking institutions); the English adds "financial institutions".
    Ask MOHRE in writing.
12. Whether the insurer's roles fall in CBUAE "Designated Functions" or
    "Material Risk Takers" lists (Attachment 1 to the Standards, not read).

## 15. Insurance company client (second client)

### 15.1 Does MD 340 Art 4(10) cover insurers?

- VERIFIED (S17, full text read): Art 4(10) is "Banks and financial
  institutions" in the official English; the Arabic signed text has item 10
  "البنوك والمصارف" under a heading that reads "excluded from the calculation"
  (second pass LB6; my reading). The resolution has Arts 1 to 8 and Annex 1 and
  contains no definitions article, so neither term is defined there.
- VERIFIED vocabulary (S26, C 4/2024, in force from 31/10/2024): the CBUAE
  writes "Licensed Financial Institutions, Insurance Companies, Takaful
  Insurance Companies and Insurance-Related Professions (collectively,
  Licensees)": insurers are listed beside, not inside, "Licensed Financial
  Institutions". But DL 6/2025 Art 61(1)(j) (S14) lists insurance among
  "financial activities", and u.ae speaks of "Financial and insurance
  activities".
- Answer: NOT FOUND. Both readings are arguable; only MOHRE can settle it.
  Ask MOHRE in writing.
- Requirement: for an insurer, default WPS = in scope. The exclusion flag
  needs evidence (MOHRE reply or counsel note, date, reference). Test: an
  insurer entity with no evidence still gets a SIF and a due-date alert.

### 15.2 CBUAE rules for insurers (outsourcing, records, data location)

- Source (S25): Risk Management and Internal Controls Regulation for
  Insurance Companies. The former Insurance Authority text now sits in the
  CBUAE rulebook. "Company" means the "insurance company incorporated in the
  State, and the foreign branch of an insurance company ... including Takaful
  insurance companies". Article 12 (Outsourcing), VERIFIED as extracted:
  - 12.1(c): "Companies must maintain a comprehensive and updated register of
    all Outsourcing arrangements, including all material and non-material".
  - 12.2(b): "A Company is fully responsible for the risks arising from any
    process or activity they outsource."
  - 12.2(c): a process "for determining the materiality of outsourced
    activities".
  - 12.2(d): "Companies must obtain the 'no objection' of the Central Bank
    prior to outsourcing any Material Business Activity."
  - 12.4: outsourcing needs "written contracts that state the parties' rights
    and obligations".
  - 12.7(a): "The Master System of Record, which includes all Confidential
    Data, must be ontinuously [sic] maintained and stored within the State."
  - 12.7(b): foreign branches may, "subject to Central Bank approval", keep
    "a copy of the Master System of Record, updated on at least a daily
    basis, within the State".
  - 12.7(c): "A Company's customers' Confidential Data must not be shared
    outside the State without Central Bank approval and obtaining prior
    written consent from the customer."
  - 12.7(d): no outsourcing that shares Confidential Data with a provider in a
    jurisdiction that cannot give equal safeguards (the source reads "the
    tate" [sic]).
  - 12.7(e): no outsourcing that "propose[s] the storage of data in any
    jurisdiction where Company secrecy, or other laws, restrict or limit
    access to data necessary for supervisory and regulatory purposes."
  - Effective date: "one month from the date of publication"; a non-compliant
    Company must give the CBUAE "within ninety (90) days" a compliance plan.
    The calendar date of publication was not extracted.
- CORRECTED 29 Nov (quote check row 2.15): both terms are defined on the page.
  Art 1 item 10: "Confidential Data: Account or other data relating to a Company
  customer..."; item 17: "Material Business Activity: An activity of the Company
  that has the potential, if disrupted, to have a significant impact on the
  Company's business operations or its ability to manage risks effectively." So
  HR data is not Confidential Data as defined (the definition covers customer
  data only); whether an HR SaaS is a Material Business Activity is still the
  insurer's call under 12.2(c); build as if the answer could be "yes".
  Record-keeping periods: see the second pass LB11 note in the VAT note, Q21.
- Broker rules are separate and do not bind an insurer: Insurance Brokers'
  Regulation Art 15-1 (ten-year Personal Data records), Art 16-2 (data kept
  in the State), Art 17-4 (non-objection, 20 business days), Art 17-6 (no
  outsourcing outside the State). Use as a pattern only.
- Employee data is not customer data: Art 12.7(c), the Consumer Protection
  Standards and Broker Art 16 protect customers. No CBUAE passage read covers
  employee data. The PDPL still applies. Insurance-sector confidentiality
  for employee data: NOT FOUND. Keep policyholder and claimant data apart
  from HR data; the HR product must never receive claim or policy records.

Requirements (insurer tenant):
1. Region lock: a tenant flagged `insurer` or `bank` can only be provisioned
   in UAE regions, with the sub-processor list and storage country shown.
2. The client's system stays authoritative (master system of record); the
   product keeps no sole copy; export on demand.
3. Outsourcing pack for the client's register (12.1(c)) and its materiality
   assessment (12.2(c)): data-flow diagram, sub-processors, breach clock,
   termination with data return or destruction, regulator access clause.
4. Test ideas: a non-UAE region is blocked for regulated tenants; no table
   holds claim or policy identifiers; offboarding returns an export and a
   destruction record; a tenant without a materiality field cannot go live.

### 15.3 Emiratisation: banks and insurers (financial-sector programme)

- VERIFIED (S6, CBUAE release 22 April 2026), as printed:
  - Insurance companies: 13 per cent share of sector Emiratisation; growth
    "From 15% to 27%" over 2022 to 2025; target "30% by end of 2026".
  - Insurance-related professions: "From 2% to 10%" (2023 to 2025); target
    "10% by end of 2027".
  - Exchange houses and finance companies: target 30 per cent by end 2027.
  - Banking: "45% by end of 2026" (section 1.4).
  - Sector total 31 per cent at 31 Dec 2025; 23,364 UAE nationals.
- Targets by role type are given in the extract only for banking, none for
  insurers.
- VERIFIED (S24 Art 2-6(f)): a broker applicant must submit a "training and
  Emiratization plan for UAE nationals".
- NOT FOUND: a contribution rate tied to these sector targets; whether MOHRE's
  AED 10,000 rule applies to an insurer. A CBUAE penalty regime for
  circumvention and false data does exist and covers insurers (C 6/2025, section
  1.4, second pass LB10).
- Requirement: regime `CBUAE_SECTOR` applies to insurers too; the parameter
  `insurer_company` = 30 per cent by end 2026, editable, labelled "CBUAE
  sector target, not a legal quota for this company".

### 15.4 Regulated roles and the HR register

- VERIFIED (F&P Regulation C 4/2024): applies to Licensed Financial
  Institutions, Insurance Companies, Takaful Insurance Companies and
  Insurance-Related Professions. Art 2.1: persons in specified positions "must
  be authorised by the Central Bank ... and must demonstrate that they are fit
  and proper", generally "members of the Board and Senior Management, including
  the heads of Control Functions". Art 4.11: "In all cases, a Licensee must
  obtain the non-objection of the Central Bank prior to the termination,
  dismissal or removal of an Authorized Individual" (4.12 gives a route for
  serious misconduct, with immediate notice to the CBUAE). Art 4.10: replace
  within the legal period or "ninety (90) days". Art 4.9: no public announcement
  of appointments before authorisation. CORRECTED 29 Nov (quote check row 2.10):
  Art 5 only covers designating and assessing Material Risk Takers; the
  reassessment is Art 6.5(b): "Regularly, and at a minimum, every three (3)years
  or prior to the renewal of the contract or reappointment of the Person,
  whichever is earlier". Art 6.5 also says the CBUAE "recommends that Authorised
  Individuals undergo the Fit and Proper Process on an annual basis", and Art
  4.8 requires CBUAE authorisation before reappointing or renewing an Authorized
  Individual's contract (from the verification note, not re-opened here). Art
  9.5: keep CPD records. Art 10.1: results confidential; "consent of the Person
  must be obtained prior to sharing". Art 10.4: notify the CBUAE of a
  resignation or retirement "immediately, but no later than five (5) business
  days of the Licensee's receipt of the retirement or resignation notice" (the
  clock starts at receipt of the notice; quote check row 2.12). Art 10.5: "A
  Licensee must conduct an exit interview with an Authorised Person who has
  resigned from their post ... documented and made available to the Central
  Bank, upon request." Quote check row 2.13: the quote is verbatim but says
  "Authorised Person", which Art 1 does not define (defined: Authorized
  Individual, Material Risk Takers, Staff); applying Art 10.5 to Authorized
  Individuals is an interpretation.
- VERIFIED (S24): brokers need a CBUAE licence; a "Specialised Employee" is
  approved by the CBUAE for core brokerage; minimum experience (Art 5-3,
  5-4); 15 hours CPD a year (Art 5-6); fit and proper on a continuing basis
  (Art 5-7). Agents, surveyors, loss adjusters, actuaries and health TPAs
  are named as Insurance-Related Professions (Art 1.15); their individual
  rules were not read.
- NOT FOUND: claims or underwriting role-level licences for an insurer's own
  staff (Attachment 1 to the Standards, the list of positions, not read).

Requirements (HR register, insurer and bank):
1. Per person: `regulated_role` (Authorised Individual, Material Risk Taker,
   other), CBUAE authorisation date and reference, last F&P assessment date,
   next due date (three years or contract renewal, whichever is earlier),
   CPD hours with evidence.
2. Termination what-if: for an Authorised Individual the plan must show the
   step "obtain CBUAE non-objection before termination, dismissal or
   removal" (Art 4.11), the 4.12 exception, and the 5-business-day notice on
   resignation (Art 10.4). The termination date cannot be confirmed in the
   product until the non-objection reference is stored.
3. Exit interview: documented for an Authorised Individual who resigns, on the
   reading that Art 10.5's undefined "Authorised Person" means an Authorized
   Individual (an interpretation, quote check row 2.13). The exit-interview
   feature needs a regulated mode (required, stored, retrievable by the
   regulator), so "voluntary only" does not hold.
4. F&P files are confidential and shared only with consent or as UAE law
   requires: restrict to compliance and the head of HR.
5. Test ideas: termination of an Authorised Individual without a
   non-objection reference cannot reach "approved"; resignation creates a
   5-business-day task; reassessment due is the earlier of 3 years or
   renewal; a non-regulated employee never shows these steps.

### 15.5 PDPL and insurance-sector confidentiality for employee data

- The PDPL applies to the insurer as controller for its staff (earlier
  note). Staff health data (sick notes, medical claims) is sensitive; HR
  views hold only what the purpose needs.
- Sector secrecy for employee data: NOT FOUND. Staff who are also
  policyholders of their employer create an overlap: keep their claims out of
  HR reports.
- Group health cover for staff: aggregate renewal analytics only (section 7).

### 15.6 Differences by client type

See the rows marked [bank] in section 13 and sections 1.4, 9, 15.1 to 15.4.
In short: WPS exclusion is a bank rule and unresolved for insurers; targets
differ (banks 45 per cent, insurers 30 per cent by end 2026); both sit under
the CBUAE fit-and-proper non-objection for authorised individuals; data
must stay in the State for both. The insurance renewal engine must never
touch the insurer's own customer policies or claims; it deals only with the
employee group scheme, firewalled from underwriting (counsel to confirm).
