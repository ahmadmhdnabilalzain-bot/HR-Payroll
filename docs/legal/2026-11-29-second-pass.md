# Second pass on NOT FOUND items (UAE only)

Retrieved 2026-11-29. Read-only research, no product code touched.
Engineering input, not legal advice, not a compliance claim. Penalty figures
are not stated as law anywhere below; where one appears it is a quotation,
marked as such, and must not be hard-coded.

Sources reviewed for the item list: docs/research/2026-11-29-uae-vat-finance-
rules.md (section 7, Q1-Q30), 2026-11-29-uae-intelligence-rules.md (section 14
and the idea tables), 2026-11-26-pdpl-primary.md, 2026-11-26-vat-einvoicing-
primary.md and the 25 Nov WPS notes.

## 0. Method and honest limits

Labels: FOUND (primary text opened, quote and URL given), FOUND-ARABIC (Arabic
quoted, translation marked "mine"), CHANGED (contradicts an earlier note),
PARTIAL (instrument identified or excerpt only), STILL NOT FOUND (every query
and URL listed in section 6).

What worked:
- Firecrawl scrape of PDFs with PDF parsing, read in full where the output
  was saved to a file (FTA consolidated VAT Executive Regulation, DL 33/2021,
  its Executive Regulation, VAT Decree-Law, MoF e-invoicing guidelines,
  MoF mandatory-fields document, MD 243, MD 340 in Arabic, Cabinet
  Resolution 18/2022, CBUAE Regulation C 6/2025).
- Firecrawl "direct quote" mode for short targeted passages. It returns
  verbatim sentences but drops article numbers and sometimes whole items
  (it dropped items 7 to 9 of MD 340 Art 4 until I re-read the page as full
  markdown). Where I used it, the row says so.

What failed, so absence below is not always absence in law:
- curl from the sandbox to tax.gov.ae and uaelegislation.gov.ae: no response
  (proxy block, HTTP code 000).
- Playwright to tax.gov.ae: ERR_TUNNEL_CONNECTION_FAILED. The local browser
  tool cannot reach UAE government hosts from this sandbox. A hosted browser
  (TinyFish) was not tried.
- The FTA VAT return page shows the box layout as PNG images; the extractor
  cannot read images and I could not open a browser.
- mof.gov.ae stand-alone PDF of Cabinet Decision 149/2026: HTTP 404 on two
  scrape attempts (the search index had a cached excerpt).
- Search with includeDomains for mof.gov.ae returned nothing.
- Not attempted in this pass (out of time, stated so they are not read as
  "not found in law"): Q15, Q16, Q18, Q19, Q20, Q21 (CBUAE Outsourcing
  Standards), Q22, Q23, Q24, Q28, Q30, the CT law amendment instrument numbers, VAT penalty
  Cabinet Decision 129/2025, Peppol PINT-AE specification download,
  Ministerial Decision 209/2022 text, Cabinet Resolution 21/2020 fee annex.

## 1. VAT and e-invoicing

| ID | Item (earlier ref) | Status | Evidence | Note |
|----|--------------------|--------|----------|------|
| V1 | Instrument numbers of the VAT Executive Regulation amendments (Q1) | FOUND | FTA consolidated English text, "not an official translation": https://tax.gov.ae/datafolder/Files/Legislation/2026/Law-No-8-of-2017-and-its-amendments--09-2026.pdf (66 pp). Header lists: Cabinet Decision 52/2017 (issued 26 Nov 2017, effective 1 Jan 2018); 46/2020 (4 Jun 2020); 24/2021 (11 Mar 2021, effective 1 Jan 2018); 88/2021 (28 Sep 2021, effective 30 Oct 2021); 99/2022 (21 Oct 2022, effective 1 Jan 2023); 100/2024 (6 Sep 2024, effective 15 Nov 2024); 100/2025 (12 Aug 2025, effective 29 Sep 2025); 149/2026 (1 Sep 2026, effective 1 Oct 2026) | That is seven amendments, matching the portal's "7" and the years 2020, 2021 x2, 2022, 2024, 2025, 2026. The 1 Sep 2026 amendment is Cabinet Decision 149/2026. |
| V2 | Instrument numbers of VAT Decree-Law amendments (Q1) | FOUND | FTA public clarification VATP046, Sep 2026: https://tax.gov.ae//Datafolder/Files/Guides/VAT/PublicClarifications/VATP046%20-%20Amendments%20to%20VAT%20Decree-Law%20-%2009%202026.pdf (direct-quote mode). "The Decree-Law was amended by Federal Decree-Law No. 16 of 2024 ... with effect from 30 October 2024" and "Federal Decree-Law No. 16 of 2025 ... with effect from 1 January 2026". Articles amended: 1, 48, 55, 65, 70, 74, 76; new 54 bis | CT law amendment numbers not searched. |
| V3 | ER 54(3) cash-payment limit, text (Q3) | FOUND | Consolidation, Art 54(3): "Input Tax may not be recovered on any supply which has a value exceeding the amount specified in a decision issued by the Minister where the consideration is paid or intended to be paid in cash, in accordance with the controls specified in that decision." Added by Cabinet Decision 149/2026 (effective 1 Oct 2026 per the consolidation header) | Earlier note said P3 had it, consistent. |
| V4 | ER 54(3) Ministerial decision itself, amount and controls (Q3) | STILL NOT FOUND | See section 6, S1. A search excerpt of an advisory firm (SECONDARY, not opened by me) says the threshold "sit[s] in a Ministerial Decision that has not yet been issued" | FTA legislation index https://tax.gov.ae/en/legislation.aspx (opened; recent additions run to an 18 Nov 2026 item and list no cash-limit decision). Cause unconfirmed: not issued is likeliest, but the index shows recent items only. Keep the limit as empty configuration and block nothing until a cited decision exists. |
| V5 | VAT apportionment, ER 55(7) base (Q4) | CHANGED | Consolidation, Art 55(7) in force: "The Taxable Person shall calculate the percentage of Recoverable Tax with reference to Clause 1 of Article 54 and Article 57 of the Decree-Law, to the sum of Input Tax for the Tax Period." Cabinet Decision 149/2026 replaces it with: "calculate the percentage of total supplies as specified in Clause 1 of Article 54 of the Decree-Law, to the total value of all supplies", marked "(shall come into effect from the first Tax year commencing after 1 October 2027)". New 55(5) (FTA fixes the tax year in other cases) is marked only "Clause added as per Cabinet Decision No. 149 of 2026" with no deferral. The 2027 deferral appears in the footnotes to 55(6), 55(7) and the new 55(19) (government entities and charities) | The earlier note called the value-of-supplies text "in force" (read from the Arabic amendments page, which printed the new text). It is the future text. Until the first tax year starting after 1 Oct 2027 the input-tax ratio applies, which matches the 2019 FTA guide. The commencement wording is only in the footnotes of the FTA consolidation (unofficial translation, footnotes interleaved in the body, which I separated by their markers); the Arabic amendments page I hold prints the new Art 55 text but no commencement date, and the Cabinet Decision PDF on MoF returns 404. Treat the 2027 date as FTA-annotated, to be confirmed against the Gazette text. |
| V6 | MD 243 Art 6(6) reporting timeline (Q12) | STILL NOT FOUND | Art 6(6) text FOUND, original MD 243 (6 pp) https://tax.gov.ae/Datafolder/Files/Pdf/2026/e-invoicing/Ministerial-Decision-no.-243-of-2025-on-the-Electronic-Invoicing-System.pdf : "must report Electronic Invoices and Electronic Credit Notes ... to the Authority within the timeline prescribed by the Minister." MoF guidelines V 2.1 say only "near real-time" in general terms | MD 197/2026 replaces Arts 4, 6(5) and 11 only, so 6(6) stands. No instrument prescribing the timeline appears on the FTA legislation index (recent items only) or in the MoF guidelines. Cause unconfirmed: not issued is likeliest. |
| V7 | MD 243 as amended: issue deadline, tax-group exclusion, storage (Q2) | FOUND | MD 197/2026, official English text, https://mof.gov.ae/wp-content/uploads/2026/10/Ministerial-Decision-No.-197-of-2026-%E2%80%93-Amending-Certain-Provisions-of-Ministerial-Decision-No.-243-of-2025-on-the-Electronic-Invoicing-System_En.pdf (3 pp, direct-quote mode). New Art 6(5): "within fourteen (14) Business Days from the Date of Business Transaction." New Art 4(1)(e) keeps "Financial services that are exempt from VAT or subject to VAT at the zero rate, in accordance with Article 42 of the VAT Executive Regulation" and adds (f) "Business Transactions carried out between Persons who are members of the same Tax Group, for a period of twenty-four (24) months starting from 1 January 2027." New Art 11: retain records "for the period prescribed under the Tax Procedures Law and shall ensure that such records are capable of being produced to the Authority upon request" (the "within the State" wording is gone). "Article (12) ... shall be repealed." In force "01 October" (year cut off by the extractor; a third-party copy says 2026) | Q2 (DL 67 calendar days against 14 Business Days) is not settled by the texts; both stand. Arabic MoF version not opened. |
| V8 | E-invoicing Data Dictionary and mandatory fields (Q12) | PARTIAL | Mandatory fields FOUND: https://mof.gov.ae/wp-content/uploads/2026/10/UAE-Electronic-Invoice-Mandatory-Field-Requirements.pdf , "Version V 1.1, Date: 28 October 2026", 16 pp. Section 4.1 lists 51 numbered fields for an electronic Tax Invoice; section 4.2 lists 49 for a commercial Electronic Invoice. It says "The State's requirements are defined in the corresponding Data Dictionary" and points to PINT-AE | The earlier "51 mandatory elements" claim is now VERIFIED (tax invoice). The Data Dictionary and PINT-AE specification are published on Peppol's site; I did not fetch it (STILL NOT FOUND in this pass). |
| V9 | Accredited service provider list (earlier note: NOT FOUND) | FOUND | https://mof.gov.ae/en/about-us/initiatives/einvoicing/einvoicing-accredited-service-providers-asps/ , page modified 2026-11-27: "As per Article 13 of Ministerial Decision No. 168 of 2026 ... the following list sets out the eInvoicing Accredited Service Providers". 90 entries, each with an accreditation number | Contact details deliberately not copied here. Pull the list at runtime or on release, with its retrieval date. MoF glossary: MD 64/2025 "has been repealed by Ministerial Decision No. 168 of 2026". |
| V10 | MoF guidelines version (Q10) | CHANGED | The file named V-1.1-01June2026 at https://mof.gov.ae/wp-content/uploads/2026/06/UAE-Electronic-Invoicing-Guidelines_V-1.1-01June2026.pdf now begins "Version V 2.1 / Date: 25 November 2026" (59 pp) | The file name no longer tells the version. Store the document's own version line. |
| V11 | Predefined buyer endpoints (Q11) | FOUND | Guidelines V 2.1 section 18.3.3: "0235:9900000098: Applies where the Buyer is not subject to the UAE Electronic Invoicing framework and does not have a Participant Identifier. 0235:9900000099: Applies where the transaction is classified as Export (BTAE-02 = 00000001) and the receiver is not registered in Peppol." | Earlier note (R25) only had 98. |
| V12 | E-invoicing penalty decision in force (Q13) | FOUND | Cabinet Decision 173/2026, https://mof.gov.ae/wp-content/uploads/2026/10/Cabinet-Decision-No.-173-of-2026-On-the-Violations-and-Administrative-Penalties-Resulting-from-Violation-of-the-Legislation-Regulating-the-Electronic-Invoicing-System_En.pdf (6 pp, direct-quote mode): "Cabinet Decision No. 106 of 2025 on the Violations and Administrative Penalties ... shall be repealed"; enters into force "from the day following the date of its publication" | So 106/2025 is repealed. Amounts are in a schedule; not copied. VAT return penalty Cabinet Decision 129/2025: not checked. |
| V13 | VAT 201 box layout and any 2026 change (Q9) | STILL NOT FOUND (primary) | FTA page https://tax.gov.ae/en/taxes/Vat/vat.topics/filing.vat.returns.and.making.payments.aspx names "Box 1", "Box 9", "Box 10 to 14" and "within 28 days from the end of your tax period"; the box tables are images. SECONDARY (vatfiling.com, fylng.com search excerpts): fourteen boxes, 1a to 1g by emirate, 3 and 10 reverse charge | No evidence of a 2026 layout change either way. Cause: image content plus blocked browser. |
| V14 | Designated zones list (Q8) | PARTIAL | FTA TAXP010, Oct 2026 (direct-quote mode): "A VAT Designated Zone is a Free Zone that is listed in Cabinet Decision No. 59 of 2017 and its amendments that meets the conditions specified in Article 51(1) of the VAT Executive Regulation." | Instrument identified; the list of zones was not extracted. The same document names CT Ministerial Decisions 84/2025 (audited financial statements) and 229/2025 (qualifying and excluded activities) and Cabinet Decision 100/2023 (qualifying income). |
| V15 | Deemed supply articles (Q27) | FOUND | VAT Decree-Law (https://uaelegislation.gov.ae/en/legislations/1227/download): Art 11(3) "Supply of goods or services for which input tax may be recovered but they have been used in whole or in part for purposes other than the business, and such supply shall be regarded as deemed supply within the limits of use for non-business purposes." Art 12(1): not deemed supply "If the amount of the input tax for the related goods and services is not refunded." | The articles do not mention employees. Application to free staff benefits is an inference: blocked input tax means no deemed supply (12(1)). Counsel to confirm. |
| V16 | DL Art 79 bis, five-year audit limit (earlier note 1.8) | CHANGED (sources conflict) | VATP046: "Article 79 (bis) - Statute of Limitation is repealed" (limitation now sits in the Tax Procedures Law). But the portal English download of the Decree-Law still prints "Article (79) BIS Statute of Limitations ... (5) five years" while also containing Art 54 bis | Portal English copy is stale for 79 bis. Use the Tax Procedures Law (Federal Decree-Law 28/2022) for limitation and store both references. Also new: DL Art 74(3) five-year limit to apply for refund of excess recoverable tax (VATP046). |
| V17 | Transfer-pricing documentation thresholds (Q14, Q17) | FOUND | Ministerial Decision 97/2023, https://tax.gov.ae/datafolder/Files/Legislation/05-06-2023/2/Ministerial%20Decision%20No.%2097%20of%202023%20-%20for%20publishing.pdf (3 pp, direct-quote mode), Art 2: a Taxable Person maintains "both a master file and a local file" where it is a Constituent Company of an MNE Group "that has a total consolidated group Revenue of AED 3,150,000,000 ... or more", or "Where the Taxable Person's Revenue in the relevant Tax Period is AED 200,000,000 ... or more." | Configuration values with this citation. Whether later decisions changed them was not checked. |
| V18 | Cabinet Resolution 153/2025 and scrap reverse charge (Q29) | PARTIAL | Listed as related to the ER at https://uaelegislation.gov.ae/en/legislations/3860 ; FTA clarification VATP047 (Oct 2026) exists | Not opened. Low relevance to a bank. |
| V19 | Fuel and repairs for blocked vehicles (Q5); fines (Q6); government and PRO fees as disbursements (Q7); Salik; per diems (Q26) | PARTIAL | Disbursement against reimbursement: FTA Public Clarification VATP013, "Disbursements & Reimbursements", reproduced at https://solvefortax.com/legislation/184 (FTA PDF not opened): "While a disbursement of expenses is out of scope of VAT, reimbursement of expenses falls within the scope of VAT." Agent acting for a principal: disbursement; principal: reimbursement, following the main supply's VAT treatment | Covers Q7 in principle (agent recharge of government fees at cost). Still not found: fuel and repairs for blocked vehicles, fines, Salik, per diems. Section 6, S2. |

## 2. Labour law and MOHRE

| ID | Item | Status | Evidence | Note |
|----|------|--------|----------|------|
| LB1 | Deductions caps (earlier "Art 25") | FOUND | DL 33/2021, https://uaelegislation.gov.ae/en/legislations/1541/download (46 pp, full markdown), Art 25(1): (b) recovery of overpaid amounts "shall not exceed twenty percent (20%) of the wage"; (f) violations "shall not exceed five percent (5%) of the wage"; (g) court debts "shall not exceed a quarter of the wage" (more for alimony); (h) damage "shall not exceed the wage of (5) five days per month". Art 25(2): "it is not permissible in all cases for the percentage of deduction to exceed fifty percent (50%) of the wage." | Portal copy; its last-update date is not shown on the download. |
| LB2 | Termination compensation cap | FOUND | DL 33/2021 Art 47(1) unlawful if due to "filing a serious complaint to the Ministry or filing a case against the Employer that has been proven to be true"; 47(2) "In all cases, the amount of compensation must not exceed the wage of the Worker for a period of three (3) months, calculated according to the last wage received"; 47(3) gratuity and warning allowance not prejudiced | A text search of the full 46 pages for "unlawful", "arbitrar" and "compensation" finds Art 47 as the only unlawful-termination head (other compensation heads: warning allowance, work injury, worker transfer). Art 44 (dismissal without warning, written investigation) is the grounds list. |
| LB3 | Individual dispute article number | FOUND | DL 33/2021 Art 54 "Individual Labor Disputes" (heading), AED 50,000 limit as in the earlier note | Fills the "number lost" gap. |
| LB4 | Ramadan hours article | FOUND | DL Art 17(4): "The Executive Regulation of this Decree by law shall determine the working hours in the month of Ramadan." Executive Regulation (Cabinet Resolution 1/2022, https://uaelegislation.gov.ae/en/legislations/1547/download ) Art 15(2): "The normal working hours shall be reduced by two hours during the holy month of Ramadan." | The rule is in the ER, not the DL. |
| LB5 | Deductions from end-of-service pay | FOUND | ER Art 29(1)(a) to (e) and 29(2): violation and damage items only while "a period of (3) three months has not lapsed" from the date due, "unless otherwise is agreed" | Confirms the earlier note. |
| LB6 | MD 340 Art 4(10) wording and insurers | FOUND-ARABIC; CHANGED | Official English (MOHRE, https://www.mohre.gov.ae/assets/download/1f19ab7b/Ministerial%20Resolution%20No.%200340%20of%202026.pdf.aspx , 6 pp, direct-quote mode): heading "Cases Excluded from Wage Protection System", item "Banks and financial institutions." Arabic signed text (https://www.mohre.gov.ae/assets/download/e3116eb/ then the Arabic file name ending .pdf.aspx , dated 2026/05/12, Art 8 in force 1 June 2026): heading "الحالات المستثناة من الاحتساب في نظام حماية الأجور" (mine: "Cases excluded from the calculation in the Wages Protection System"), item 10 "البنوك والمصارف" (mine: "banks and banks / banking institutions") | The Arabic has two words, both denoting banks (البنوك and المصارف are near-synonyms); the English adds "financial institutions" and drops "from the calculation". This is my reading of the Arabic, not checked against a legal dictionary or MOHRE. Insurers and finance companies are named in neither language. The Arabic prevails. No MOHRE circular on insurers found (S4). |
| LB7 | Other items in MD 340 | FOUND-ARABIC | Art 4 items 1 to 11 (court-referred claims, absconding report, restricted freedom, unpaid leave, seafarers, foreign workers paid abroad, mission permits of 3 months or less, fishing boats and taxis owned by citizens, banks, places of worship); Art 7 repeals MD 598/2022; preamble cites Cabinet Resolution 21/2020 (fees and fines) and MD 209/2022 "on classifying establishments in the third category" | The 25 Nov note said "No official PDF found"; an official Arabic PDF exists. English PDF already read in the 29 Nov note. |
| LB8 | MOHRE classes "A, B, C" and numeric thresholds | CHANGED | Cabinet Resolution 18/2022, https://uaelegislation.gov.ae/en/legislations/1558/download (5 pp, read in full, issued 14 Mar 2022, in force 1 Jun 2022). Three categories (first, second, third). Criteria are qualitative: e.g. first category needs full compliance plus one of six criteria such as raising Emiratisation "at a rate not less than 3 times the target" or cooperating with Nafis for "no less than 500 citizens per year"; second is compliance plus the diversity policy; third is non-commitment or proven violations. No size threshold, except Art 5 (50 or more workers in a transitional period) | "Class A, B, C" with numeric thresholds does not exist in this text. The earlier note named Cabinet Resolutions 21/2022 and 37/2022; neither was confirmed here (21/2020 is the fees resolution). Art 8: bank guarantee of "(3000) Dirhams for each worker or insurance". |
| LB9 | Work-permit fee annex | PARTIAL | MOHRE news 1 Jun 2022, https://mohre.gov.ae/en/media-center/news/1/6/2022/new-classification-of-private-companies-comes-into-force (direct-quote mode): "Fees will not exceed AED 250 for first category companies over two years, while second category companies will be charged AED 1200 over two years. The employment of UAE and GCC nationals will be exempt from these fees." and third category "AED 3450 over two years" | A press statement from 2022, not the fee schedule. Cabinet Resolution 21/2020 annex (the actual fee table) and MD 209/2022 were not read. Do not hard-code. |
| LB10 | CBUAE consequence for missing Emiratisation targets | FOUND (partly CHANGED) | CBUAE Rulebook, "Administrative and Financial Penalties for Emiratization Violations Regulation", C 6/2025, effective 14/10/2025, In-Force: https://rulebook.centralbank.ae/en/rulebook/administrative-and-financial-penalties-emiratization-violations-regulation . Applies to licensed banks, financial institutions and insurers under DL 48/2023. Violations are circumvention, fictitious Emiratisation, incorrect data, failure to notify when a beneficiary stops working, unreported benefit changes (Art 2, Schedule 1); Art 4: fictitious nationals "will not be counted"; Art 5.5: CBUAE may reduce, waive, raise or instalment penalties. The introduction says the CBUAE collects "contributions" from licensed institutions | The earlier "NOT FOUND" is wrong: a CBUAE penalty regime exists. It penalises circumvention and false data, not a missed percentage as such. Contribution rates and the instrument making 45 per cent binding on one bank: STILL NOT FOUND. Fine amounts are printed in Schedule 1; not copied. |
| LB11 | CBUAE record retention, banks and insurers (Q21) | PARTIAL | Banks: CBUAE Consumer Protection rulebook Art 6: "All Personal Data, documents, records and files must be securely retained for a minimum of 5 years" (excerpt of https://rulebook.centralbank.ae/en/rulebook/article-6-protection-consumer-data-and-assets ); AML-CFT: "a minimum period of five (5) years from the date of completion of the transaction" (https://rulebook.centralbank.ae/en/rulebook/49-record-keeping-requirements ). Insurance: https://rulebook.centralbank.ae/en/rulebook/article-2-period-retention-records "ten (10) years or more, as of the end date of the activity or the working relation with insured" | The 10-year rule sits in a regulation whose page says "the agent shall keep ... not less than those stated in the insurance agent's regulations"; its exact scope (agents, brokers or all insurers) is not confirmed. No payroll-specific CBUAE period found. Keep the longest rule: CT 7 years still exceeds 5. |

## 3. Data protection, recording, health insurance

| ID | Item | Status | Evidence | Note |
|----|------|--------|----------|------|
| D1 | PDPL executive regulations | STILL NOT FOUND | S5. Portal related-legislations page for the law, https://uaelegislation.gov.ae/en/legislations/1972/related-legislations (cached 27 Nov), lists only Federal Decree-Law 30/2024 (Know Your Client platform) and 26/2025 (Child Digital Safety) | The official u.ae page still describes the Data Office in the future tense ("will act as the federal data regulator"). Secondary articles of Aug 2026 say executive regulations "have not been reliably confirmed as published". Most likely not issued, not gated. |
| D2 | UAE Data Office guidance documents | STILL NOT FOUND | S5 | u.ae lists issuing "guidelines and instructions" as a duty; no guidance document was located. |
| D3 | Recording calls and messages | FOUND (cybercrime law); TDRA not searched | Federal Decree-Law 34/2021, https://uaelegislation.gov.ae/en/legislations/1526/download , Art 44 "Revealing Secrets and Invasion of Privacy" (direct-quote mode): punishes whoever uses an information network or system "with the intention of invading the privacy or sanctity of private or familial life of someone without his consent in cases other than those authorized by law" by "Eavesdropping, intercepting, recording, transmitting, broadcasting, or revealing conversations, communications or audio or visual materials"; also photographing third parties and tracking "geographic location data of third parties" | Intent and consent elements: build consent-first. Penal Code Art 431 is cited only by a secondary guide (Chambers); not opened. I did not search TDRA sources in this pass. |
| D4 | Employer deducting health premium (Abu Dhabi) | FOUND (article number not captured) | DoH, Law 23/2005 and Implementing Regulation, https://www.doh.gov.ae/-/media/0BE585B5E6814D81913697DD6E644C02.ashx (106 pp, direct-quote mode): "An Employer shall be responsible for the cost of providing Basic Health Insurance Policies to the Employee and Employee's dependents and shall not pass on the cost of providing such policies, or any part thereof, to its Employees." Violation 3 in the penalty table: employer "passing on part of the cost of the health insurance policy to the Insured" with "a refund of the deducted amount" | Applies to Basic policies. The article number was lost by the extractor; counsel or a re-read of the PDF must add it. Dubai (DHA) position only in a secondary site. Employer duty covers "wife and three children under 18". |
| D5 | DoH rules on employer sharing of employee data | PARTIAL | Same PDF, penalty table violation 20: "Lack of compliance with the confidentiality requirements in relation to the Insured's files and records" | Confidentiality exists; no rule specific to an employer or HR vendor receiving insurer data was found. |

## 4. Summary count

Items above: 19 VAT/e-invoicing rows, 11 labour rows (LB1 to LB11, so they do not clash with register IDs), 5 data rows (35).
Each row has one primary label here, so the counts sum to 35.

| Label | Count | Rows |
|-------|-------|------|
| FOUND (incl. FOUND-ARABIC) | 17 | V1, V2, V3, V7, V9, V11, V12, V15, V17, LB1 to LB5, LB7, D3, D4 |
| CHANGED (contradicts an earlier note) | 6 | V5, V10, V16, LB6, LB8, LB10 |
| PARTIAL (instrument or excerpt only) | 7 | V8, V14, V18, V19, LB9, LB11, D5 |
| STILL NOT FOUND | 5 | V4, V6, V13, D1, D2 |

LB6 and LB10 are also found (Arabic text, CBUAE regulation) but contradict
the earlier notes, so they count as CHANGED. D3 is found for the cybercrime law
and was not searched for TDRA; V8 is found for mandatory fields and the Data
Dictionary was not fetched.

Coverage: these are the 35 items examined, not "most" of the original list.
The intelligence note alone carries 41 NOT FOUND lines. Section 6.2 maps each
source question to a row or to "not attempted".

## 5. Changes needed

### 5.1 Register rows (docs/legal/register.md)

No existing row (L01 to L04, all PDPL) is contradicted. Rows to add, each with
the gate "build behind a tenant flag that is OFF until counsel signs":

| New ID | Question | Source | Label | Suggested gate |
|--------|----------|--------|-------|----------------|
| L05 | Does MD 340 Art 4(10) exclude insurers and finance companies, or only banks? | Arabic text: "البنوك والمصارف"; LB6 above | VERIFIED (Arabic text); application needs counsel or MOHRE | Treat insurers as in scope of WPS checks; bank flag only for banks |
| L06 | Input-tax apportionment base for a bank until and after the first tax year starting after 1 Oct 2027 | ER 55(7), Cabinet Decision 149/2026 | VERIFIED (consolidation); needs counsel | Method and start date as configuration with citation |
| L07 | Cash-payment limit for input tax | ER 54(3); decision not issued | VERIFIED (text); decision NOT FOUND | Empty limit; no automatic block |
| L08 | Does a CBUAE penalty exist for missing Emiratisation targets? | CBUAE C 6/2025 | VERIFIED; it covers circumvention and false data | Simulator reports sector target only; no fine calculation |
| L09 | Recording calls or meetings | Cybercrime law Art 44 | VERIFIED | No recording by default; consent first |
| L10 | Can an employer deduct health premium (Abu Dhabi)? | DoH Law 23/2005 implementing regulation | VERIFIED (excerpt); article number to add | Premium deduction feature off for Basic policies |
| L11 | Audit and assessment time limit after Art 79 bis repeal | VATP046 against portal copy | SECONDARY conflict | Use Tax Procedures Law; counsel to confirm |

### 5.2 Notes to change (do not edit them in this commit)

docs/research/2026-11-29-uae-vat-finance-rules.md:
- Section 1.1 and Q1: list the eight instrument numbers (V1); say the
  consolidation of 1 Sep 2026 is Cabinet Decision 149/2026.
- Section 1.6, the CONFLICT paragraph, Q4 and requirement R15: the
  value-of-supplies text is future (first tax year after 1 Oct 2027); the
  input-tax ratio is in force now (V5). R15 needs two methods with dates.
- Section 1.7 and R17, Q3: ER 54(3) text now VERIFIED; decision still absent.
- Section 1.8, last bullet (DL 79 bis(1)): conflict with VATP046 (V16).
- Section 2.1, 2.3, R25, Q10, Q11, Q12, Q13: ASP list found (V9), version
  2.1 (V10), endpoints (V11), 51 mandatory fields (V8), CD 173/2026 repeals
  CD 106/2025 (V12). The line "which is in force" can be closed.
- Q8, Q14 and Q17: instruments identified (V14, V17).
- Q27: DL Arts 11 and 12 printed (V15).
- Section 5 and R36: replace "banks and financial institutions" by the Arabic
  "banks" reading and the heading "excluded from the calculation" (LB6).
- Q21: add the CBUAE 5-year bank and 10-year insurance excerpts (LB11).

docs/research/2026-11-29-uae-intelligence-rules.md:
- Section 1.1: "A, B, C" and the 21/2022 and 37/2022 references; use
  Cabinet Resolution 18/2022 (LB8). The "Third Category" in MD 340 Annex 1 is
  MD 209/2022.
- Section 1.4 and section 14 item 1: CBUAE regime exists, C 6/2025 (LB10).
- Section 2: Art 47 cap, Art 54 number, Art 25 caps (LB1 to LB3); Ramadan
  hours sit in ER Art 15(2) (LB4).
- Section 7 and 14 item 7: premium pass-through ban for Basic policies (D4).
- Section 8: recording rule, cybercrime Art 44 (D3).
- Section 15.1 and 14 item 11: Arabic wording of Art 4(10) (LB6).
- Section 14 item 10: transfer-pricing thresholds (V17).

docs/research/2026-11-26-pdpl-primary.md: add that executive regulations and
Data Office guidance are still not located on 29 Nov (D1, D2); no other change.

docs/research/2026-11-26-vat-einvoicing-primary.md: "Data Dictionary and
mandatory field list NOT FOUND", "accredited ASP list NOT FOUND", "VAT 201
current layout NOT FOUND" (V8, V9, V13); MD 243 Art 11 and Art 6(5) are
superseded by MD 197/2026 (V7).

docs/research/2026-11-25-wps-resolution-340.md: "No official PDF found" is
out of date (LB7).

## 6. Queries and URLs tried; coverage map

### 6.1 Queries and URLs for STILL NOT FOUND and PARTIAL rows

- S1 (ER 54(3) decision): web search "Ministerial Decision cash payment
  threshold input tax Article 54(3) VAT issued Ministry of Finance AED limit"
  (last month filter); English search for Cabinet Decision amending ER;
  Arabic search for "القرار الوزاري الحد الأقصى للدفع نقدا ..." (results were
  Saudi, Bahraini, Omani and Egyptian regulations plus the UAE ER page);
  tax.gov.ae consolidated ER (text only). Not tried: the FTA legislation
  index page (https://tax.gov.ae/en/legislation.aspx), which may list newer
  decisions. Cause: probably not issued; cannot rule out tool failure.
- S2 (fuel, fines, PRO and government fees, Salik, per diems): includeDomains
  tax.gov.ae searches on disbursement and per-diem wording (one returned
  nothing); open web search on per diem (returned only FTA Decision 17/2026
  commentary); FTA guides page https://tax.gov.ae/en/taxes/vat/guides.references.aspx (new-additions list only; the full guide list is an
  accordion not exposed to the extractor); one search on disbursement and
  agent rules (returned the ER and VAT law pages, not a clarification).
  Cause: unknown; a clarification may exist inside a guide I could not list.
- S3 (VAT 201): FTA filing page via direct-quote mode and a web search for
  the user guide. Box tables are images. Playwright to tax.gov.ae failed
  with ERR_TUNNEL_CONNECTION_FAILED. Cause: tool failure for the images.
- S4 (insurers under MD 340): Arabic search "شركات التأمين نظام حماية
  الأجور ... القرار 340"; results returned only the decision itself and
  Saudi insurance pages.
- S5 (PDPL regulations, Data Office guidance): web searches on executive
  regulations and Data Office guidance (last year filter); u.ae data
  protection page (direct-quote mode); uaelegislation.gov.ae/en/legislations/1972 (the law's English page, listed but Arabic-only per u.ae). Cause:
  most likely not issued.
- Not attempted: peppol.eu PINT-AE specification, CT amendment numbers,
  Cabinet Decision 129/2025, MD 209/2022, Cabinet Resolution 21/2020 annex,
  CBUAE Outsourcing Standards, Q18 to Q20, Q23, Q24, Q28, TDRA pages.

### 6.2 Coverage map (source question to row)

VAT note section 7: Q1 V1, V2. Q2 V7. Q3 V3, V4. Q4 V5. Q5, Q6, Q26 V19
(unfound parts). Q7 V19. Q8 V14. Q9 V13. Q10 V10. Q11 V11. Q12 V6, V8.
Q13 V12 (VAT penalty decision 129/2025 not attempted). Q14, Q17 V17 (MD 84/2025
named, text not read). Q21 LB11. Q25 LB6 (other payroll channel for banks not
searched). Q27 V15. Q29 V18.
Not attempted: Q15, Q16, Q18, Q19, Q20, Q22, Q23, Q24, Q28, Q30.

Intelligence note section 14: item 1 LB10. Item 2 LB8, LB9. Item 3 LB2.
Item 7 D4. Item 8 D1, D2. Item 9 D3. Item 10 V17, V19. Item 11 LB6.
Not attempted: items 4, 5, 6, 12, and the other NOT FOUND lines in sections
6, 8, 9, 10, 11 and 15 (earned wage access licensing, WhatsApp and TDRA rules,
benefit conversion, open finance, Dubai-specific exit rules, payroll tax on
remote workers, insurer role lists).

PDPL note: executive regulations D1; Data Office guidance D2. Not attempted:
penalty decision, response deadline, adequacy list, localisation.
E-invoicing note: Data Dictionary V8, accredited list V9, VAT 201 V13,
penalties V12. Not attempted: CT late-filing penalty.
25 Nov WPS notes: official MD 340 PDF LB7. Bank file layouts for a third bank
not re-searched beyond one web query, which returned only the two bank guides
already known (DIB, Emirates Islamic).
Labour primary note: holiday list, minimum wage, resignation gratuity: not
attempted.

## 7. Source URLs opened

- https://tax.gov.ae/datafolder/Files/Legislation/2026/Law-No-8-of-2017-and-its-amendments--09-2026.pdf
- https://uaelegislation.gov.ae/en/legislations/1226/modifications (Arabic; lists
  years only, no instrument numbers) and /related-legislations
- https://tax.gov.ae/Datafolder/Files/Pdf/2026/e-invoicing/Ministerial-Decision-no.-243-of-2025-on-the-Electronic-Invoicing-System.pdf
- https://mof.gov.ae/en/about-us/initiatives/einvoicing/einvoicing-accredited-service-providers-asps/
- https://mof.gov.ae/wp-content/uploads/2026/06/UAE-Electronic-Invoicing-Guidelines_V-1.1-01June2026.pdf
- https://mof.gov.ae/wp-content/uploads/2026/10/UAE-Electronic-Invoice-Mandatory-Field-Requirements.pdf
- https://mof.gov.ae/wp-content/uploads/2026/10/Cabinet-Decision-No.-173-of-2026-...-System_En.pdf
- https://uaelegislation.gov.ae/en/legislations/1541/download , 1547 , 1558 , 1227 , 1526 (downloads)
- https://www.mohre.gov.ae/assets/download/e3116eb/ (Arabic MD 340)
- https://rulebook.centralbank.ae/en/rulebook/administrative-and-financial-penalties-emiratization-violations-regulation
- https://www.doh.gov.ae/-/media/0BE585B5E6814D81913697DD6E644C02.ashx
- FTA VATP046 and TAXP010 PDFs (URLs in V2, V14)
