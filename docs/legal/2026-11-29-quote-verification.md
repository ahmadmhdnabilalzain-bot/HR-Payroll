# Quote verification of the UAE legal notes (29 November 2026)

Read-only check. No product code and none of the four notes were edited.
This is engineering input, not legal advice.

## 1. Scope and method

Notes checked, with the short names used in the table:

- PDPL = docs/research/2026-11-26-pdpl-primary.md
- VAT = docs/research/2026-11-29-uae-vat-finance-rules.md
- INT = docs/research/2026-11-29-uae-intelligence-rules.md
- FIN = docs/research/2026-11-29-finance-competitors.md (section 5, legal
  table L1 to L13, plus its claims that name a primary text)

The PDPL note labels its items READ, not VERIFIED. I treated READ as VERIFIED.

Method: each cited primary URL was re-fetched on 29 November 2026 with the
Firecrawl scrape tool (direct curl is blocked by the proxy). Several pages
were served from Firecrawl's cache (cached 27 to 29 November 2026); the
cache time is not an official publication date. Only MD 197 was refetched
with maxAge 0 (a live pull); see row 7.05. Large PDFs were saved to
disk and searched, so article numbers were read from the full text, not from
extracts. Search-result excerpts were used only to find a URL, and every
page quoted below was then opened.

Result codes:

- MATCH: quote appears at the cited article (or the article number is right
  where the note gave one), page version agrees, claim not stretched.
  Small nuances are written in the last column.
- MISMATCH: quoted words are not in the source (none found).
- ARTICLE-NUMBER-WRONG: words are in the source, at another article.
- VERSION-DIFFERS: the page served is a different version, date or status
  from the one the note says it read.
- UNREACHABLE: not re-fetched here (no URL in the note, or not opened).
- STRETCHED: quote is real, but the claim drawn from it goes beyond it.

Line numbers point at the note line where the claim starts.

## 2. Summary

145 table rows (some rows group several quotes from one source).

| Result | Rows |
|---|---|
| MATCH | 123 |
| MISMATCH | 0 |
| ARTICLE-NUMBER-WRONG | 4 (rows 2.10, 2.20, 2.21, 4.24) |
| VERSION-DIFFERS | 5 (rows 4.03, 4.30, 4.31, 4.32, 7.06) |
| UNREACHABLE | 5 (rows 1.19, 4.28, 6.07, 6.08, 7.15) |
| STRETCHED | 8 (rows 1.06, 2.04, 2.13, 2.15, 5.04, 5.09, 7.04, 8.23) |

No quoted sentence was invented: every quote was found in a primary page,
though some sat at a different article number or in a newer or older text
than the note gave. UNREACHABLE rows are items with no cited URL or only
search snippets, not failed fetches. Every URL the notes cite for a legal
quote opened.

Highest-impact findings (details in sections 4 and 5):

1. VAT:147 attributes three phrases to "MD 243 Art 11". They are in the MoF
   Guidelines section 5.4 (guidance on when Article 11 is "regarded as met"),
   not in MD 243 or MD 197. Downgrade to guidance.
2. VAT:122 says the MoF Guidelines copy read is V 1.1 of 1 June 2026. The
   cover of the file at that URL says "Version V 2.1, Date: 25 November 2026".
3. MD 197 of 2026 (the 14 Business Days rule, the tax-group and exempt
   financial-services exclusions, the new Article 11) is read. A live
   refetch prints "01 October 2026", but the MoF copy is still marked
   CONFIDENTIAL with a blank issue date. Say "text read; gazette copy not
   seen".
4. VAT:190 says payroll data of bank staff "is Confidential Data". The Bank
   Outsourcing Regulation (Art 1.6) defines Confidential Data as data about a
   Bank customer. The same holds for insurers (Art 1, item 10).
5. INT:1105 puts the three-year fit-and-proper reassessment at "Art 5". It is
   Art 6.5(b) of the Fitness and Propriety Regulation.
6. INT:714 and INT:709 put Open Finance consent at "Art 2" and the product
   scope list at "Art 1". They are Art 22 and Art 5.
7. INT:273 treats ER Art 31 (14-day referral) and DL 33 Art 54 as
   possibly conflicting. DL 54(4) hands the period to the Executive
   Regulation, so they look reconcilable; counsel to confirm.
8. INT:655 names only the 20 and 50 per cent caps of DL 33 Art 25. Art 25
   also has 5 per cent, one quarter and five-day caps.
9. The Arabic amendments page lists, under the 1 September 2026 header,
   new and previous texts of ER Arts 29, 41, 52, 53, 55, 57 and 60, not only
   Art 29 (VAT:30, VAT:33); the split between instruments is inferred from
   page order. Arabic Arts 53 and 55 match the note. English ER 60(1)(e) and
   57(1) as printed on the portal differ from the PDF the note quoted, and
   the portal prints two Art 31 texts (rows 4.30 to 4.32).
10. The PDPL quotes (Arts 1 to 29), the MD 340 quotes, the CBUAE
    outsourcing quotes, FTA Decisions 13 and 4 of 2026 and the Emiratisation
    figures (AED 10,000 per month, 96,000, 108,000) match. The only PDPL
    issue is a small stretch at PDPL:71 (row 1.06).

## 3. URL key

| Key | URL |
|---|---|
| U01 | https://uaelegislation.gov.ae/en/legislations/1972 |
| U02 | https://uaelegislation.gov.ae/en/legislations/1972/related-legislations |
| U03 | https://rulebook.centralbank.ae/en/rulebook/outsourcing-regulation-banks |
| U04 | https://rulebook.centralbank.ae/en/rulebook/fitness-and-propriety-regulation |
| U05 | https://www.mohre.gov.ae/assets/download/1f19ab7b/Ministerial%20Resolution%20No.%200340%20of%202026.pdf.aspx |
| U06 | https://u.ae/en/information-and-services/jobs/Sector-of-employment/employment-in-the-private-sector/payment-of-wages |
| U07 | https://uaelegislation.gov.ae/en/legislations/1226/download (VAT ER, English PDF, 76 pp) |
| U08 | https://uaelegislation.gov.ae/en/legislations/1226 (VAT ER portal HTML) |
| U09 | https://uaelegislation.gov.ae/en/legislations/1226/modifications (Arabic amendments page) |
| U10 | https://uaelegislation.gov.ae/en/legislations/1227/download (VAT Decree-Law 8/2017, 48 pp) |
| U11 | https://tax.gov.ae//Datafolder/Files/Legislation/2026/FTA%20Decision%20No.%2013%20of%202026%20on%20Measures%2018%2008%202026.pdf |
| U12 | https://tax.gov.ae//Datafolder/Files/Legislation/2026/FTA%20Decision%20No.%204%20of%202026%20on%20the%20Rules%20and%20Requirements%20-%2018%2008%202026.pdf |
| U13 | https://mof.gov.ae/wp-content/uploads/2026/10/Ministerial-Decision-No.-197-of-2026-%E2%80%93-Amending-Certain-Provisions-of-Ministerial-Decision-No.-243-of-2025-on-the-Electronic-Invoicing-System_En.pdf |
| U14 | https://tax.gov.ae/Datafolder/Files/Pdf/2026/e-invoicing/Ministerial-Decision-no.-243-of-2025-on-the-Electronic-Invoicing-System.pdf |
| U15 | https://mof.gov.ae/wp-content/uploads/2026/06/UAE-Electronic-Invoicing-Guidelines_V-1.1-01June2026.pdf |
| U16 | https://tax.gov.ae/en/content/uae.einvoicing.aspx |
| U17 | https://uaelegislation.gov.ae/en/legislations/1541/download (DL 33/2021, 46 pp) |
| U18 | https://uaelegislation.gov.ae/en/legislations/1547/download (Cabinet Res 1/2022, labour ER) |
| U19 | https://mohre.gov.ae/en/media-center/news/12/2/2026/reduction-of-working-hours-for-private-sector-employees-by-two-hours-daily-during-the-holy-month-of |
| U20 | https://u.ae/en/information-and-services/jobs/sector-of-employment/employment-in-the-private-sector/emiratis-employment-in-private-sector |
| U21 | https://centralbank.ae/media/xm1imule/cbuae-achieves-significant-progress-in-emiratisation-across-the-banking-financial-and-insurance-sectors-en.pdf |
| U22 | https://uaelegislation.gov.ae/en/legislations/1582/download (CT Decree-Law 47/2022) |
| U23 | https://uaelegislation.gov.ae/en/legislations/1625/download (Tax Procedures Decree-Law 28/2022) |
| U24 | https://uaelegislation.gov.ae/en/legislations/2160/download (Tax Procedures ER, Cabinet Res 74/2023) |
| U25 | https://www.uaelegislation.gov.ae/en/legislations/1610/download (Commercial Transactions Law 50/2022) |
| U26 | https://uaelegislation.gov.ae/en/legislations/1542/download (Commercial Companies Law 32/2021) |
| U27 | https://uaelegislation.gov.ae/en/legislations/1526 (cybercrime Decree-Law 34/2021) |
| U28 | https://rulebook.centralbank.ae/en/rulebook/risk-management-and-internal-controls-regulation-insurance-companies |
| U29 | https://rulebook.centralbank.ae/en/rulebook/article-61-licensed-financial-activities |
| U30 | https://rulebook.centralbank.ae/en/rulebook/open-finance-regulation-0 |
| U31 | https://rulebook.centralbank.ae/en/rulebook/exchange-business-regulation |
| U32 | https://rulebook.centralbank.ae/en/rulebook/retail-payment-services-and-card-schemes-regulation |
| U33 | https://rulebook.centralbank.ae/en/rulebook/consumer-protection-standards |
| U34 | https://rulebook.centralbank.ae/en/rulebook/insurance-brokers%E2%80%99-regulation |
| U35 | https://u.ae/en/information-and-services/jobs/Sector-of-employment/employment-in-the-private-sector/work-permits |
| U36 | https://u.ae/en/information-and-services/visa-and-emirates-id/Visa-information/general-provisions-for-the-residence-visa |
| U37 | https://icp.gov.ae/en/services-details/?serviceid=68e352d65ae59b00117383fc |
| U38 | https://icp.gov.ae/en/services-details/?serviceid=64afe3c1035448005bd52e68 |
| U39 | https://u.ae/en/information-and-services/visa-and-emirates-id/Types-of-visas/Residence-visa/residence-visa-for-family-members |
| U40 | https://tax.gov.ae/en/taxes/corporate.tax/corporate.tax.topics/basis.of.taxation.natural.person.aspx |
| U41 | https://u.ae/en/about-the-uae/digital-uae/data/data-protection-laws |
| U42 | https://doh.gov.ae/-/media/A78104416DF2440E89AC90FB75F11055.ashx |
| U43 | https://uaelegislation.gov.ae/en/legislations/1534/download (Copyright Decree-Law 38/2021) |
| U45 | https://mohre.gov.ae/en/media-center/news/10/7/2019/ (Arabic-slug page "MOHRE reduces fees of 145 services and transactions"; opened through the search result) |
| U46 | https://www.mohre.gov.ae/en/services/work-permit-quotas-for-establishments-2022 |
| U47 | https://ai.gov.ae/personal-data-protection-law/ |
| U44 | http://search.taxcentral.ae/wp-content/uploads/2024/09/FINANCIAL-SERVICES-VAT-Guide-VATGFS1-July-2019.pdf (third-party mirror) |

## 4. Verification table

### 4.1 Priority 1: PDPL (Federal Decree-Law 45/2021)

| Ref | Note:line | Claim | URL | Result | Real text if different, or comment |
|---|---|---|---|---|---|
| 1.01 | PDPL:5-12 | Issued 20 Sep 2021, Gazette 712 (suppl.) 26 Sep 2021, effective 2 Jan 2022, state Active; Arabic prevails | U01 | MATCH | Page shows last update 20 Sep 2021 (no amendments listed) |
| 1.02 | PDPL:85-111 | Art 1 definitions: Personal Data, Sensitive Personal Data, Biometric Data, Profiling, Consent (quoted) | U01 | MATCH | Sensitive Personal Data ends "...including information related to the provision of healthcare services to him/her which reveals his/her health status"; note stops earlier, no effect |
| 1.03 | PDPL:54-72 | Art 2(1) scope; Art 2(2)(a) to (g) exclusions incl. banking and credit data (f) and free zones (g) | U01 | MATCH | 2(2)(g): "Companies and establishments located in free zones in the Country and have special legislations regarding Personal Data protection." Note's reading is fair |
| 1.04 | PDPL:73-79 | Art 3 Bureau may exempt establishments that do not process a large volume | U01 | MATCH | |
| 1.05 | PDPL:113-131 | Art 4(1) to (11) lawful bases, quoted | U01 | MATCH | 4(4) in the source has a typo "ability of to work"; note silently corrects it |
| 1.06 | PDPL:71-72 | "Employment appears only as a lawful basis (Art 4(8))" | U01 | STRETCHED | Art 4(4) also names employees (occupational medicine "to assess the employees' ability of to work"). Say "mainly Art 4(8)" |
| 1.07 | PDPL:132-138 | Art 5 principles incl. 5(3) and 5(7) | U01 | MATCH | 5(7): "Personal Data shall not be kept after the purpose of its processing has been exhausted. It may be kept if the identity of the Data Subject has been concealed using the "Anonymization Mechanism"" |
| 1.08 | PDPL:139-150 | Art 6(1)(a) to (c) and 6(2) consent; "freely given" absent | U01 | MATCH | Absence of "freely given" confirmed in the full text |
| 1.09 | PDPL:26-36 | Art 28 six-month deadline; Art 29 six-month regularisation | U01 | MATCH | |
| 1.10 | PDPL:152-178 | Arts 7(1) to (5), 8(1) to (11), 20 quotes | U01 | MATCH | |
| 1.11 | PDPL:179-193 | Art 9(1) to (4) breach notification | U01 | MATCH | |
| 1.12 | PDPL:194-211 | Arts 10 to 12 DPO | U01 | MATCH | 10(2) in the source says "employer" where "employee" is meant (typo); note says employee |
| 1.13 | PDPL:212-225 | Art 21 impact assessment | U01 | MATCH | |
| 1.14 | PDPL:226-254 | Arts 13 to 19, 24, 25 data subject rights, 30-day grievance | U01 | MATCH | |
| 1.15 | PDPL:255-275 | Arts 22 and 23 cross-border transfer | U01 | MATCH | |
| 1.16 | PDPL:284-296 | Art 26 penalties by Cabinet decision; Art 27; Art 9(4) | U01 | MATCH | |
| 1.17 | PDPL:17-19 | Related legislation lists only KYC platform (30/2024) and Child Digital Safety (26/2025) | U02 | MATCH | |
| 1.18 | PDPL:15-16, 22 | AI Office summary page repeats the six-month regularisation rule and the Data Office as federal regulator | U47 | MATCH | "Data controllers and data processors shall adjust their statuses in conformity with the provisions of the law within a period of six months after the date of issuance of its Executive Regulation." and "The UAE Data Office will act as the federal data regulator in the UAE." |
| 1.19 | PDPL:36-52 | priviq, iconnectitbs, business-ciso, FTI pages on executive regulations and the new Federal Authority | none | UNREACHABLE | Not attempted: search snippets only, already labelled secondary in the note |

### 4.2 Priority 2: CBUAE outsourcing and Fitness and Propriety

| Ref | Note:line | Claim | URL | Result | Real text if different, or comment |
|---|---|---|---|---|---|
| 2.01 | VAT:187 | Outsourcing Regulation for Banks C 14/2021, effective 15/7/2021, In-Force | U03 | MATCH | |
| 2.02 | VAT:188 | Arts 1.8, 6.1, 6.3, 6.4 to 6.6 quoted | U03 | MATCH | |
| 2.03 | VAT:189 | Arts 8.1, 8.2, 2.2, 3, 4.2, 4.3, 5.1 to 5.3, 5.6, 5.7, 5.8, 7.1, 9.4 | U03 | MATCH | |
| 2.04 | VAT:190 | Consequence (a): "payroll data with employee bank details is Confidential Data of employees, treat as in scope" | U03 | STRETCHED | Art 1.6: "Confidential Data: Account or other data relating to a Bank customer, who is or can be identified..." Employee payroll data is not customer data unless the employee is also a customer. Q22 (VAT:276) is the right framing; sentence (a) states it as settled |
| 2.05 | VAT:250 | R39 cites CB 4.4 for access control | U03 | MATCH | 4.4: "Banks must ensure their data is secured from unauthorized access, including unauthorized access by the Outsourcing service provider or its staff." |
| 2.06 | INT:435-439 | Outsourcing Art 8.1 quote; Art 5, 5.7, 5.8, 2.2 | U03 | MATCH | |
| 2.07 | INT:999-1005, 1095-1099 | F&P Regulation C 4/2024, in force from 31/10/2024; scope sentence "Licensed Financial Institutions, Insurance Companies, Takaful Insurance Companies and Insurance-Related Professions (collectively, Licensees)" | U04 | MATCH | Status line: "C 4/2024 Effective from 31/10/2024 Status: In-Force" |
| 2.08 | INT:1099-1103 | F&P Art 2.1 (authorisation list) and Art 4.11 non-objection before termination; 4.12 serious-misconduct route | U04 | MATCH | |
| 2.09 | INT:1103-1104 | F&P Art 4.10 (replace within 90 days) and Art 4.9 (no public announcement) | U04 | MATCH | |
| 2.10 | INT:1105-1108 | "Art 5 (number not shown by the extraction): Material Risk Takers assessed; reassessment every three (3) years or prior to the renewal of the contract or reappointment" | U04 | ARTICLE-NUMBER-WRONG | Art 6.5(b): "Regularly, and at a minimum, every three (3)years or prior to the renewal of the contract or reappointment of the Person, whichever is earlier". Art 5 only covers designating and assessing MRTs. Art 6.5 also says the CBUAE "recommends that Authorised Individuals undergo the Fit and Proper Process on an annual basis" |
| 2.11 | INT:1108-1110 | F&P Art 9.5 (CPD records), Art 10.1 (confidential; consent before sharing) | U04 | MATCH | |
| 2.12 | INT:1110-1111 | F&P Art 10.4: notify CBUAE of resignation or retirement "no later than five (5) business days" | U04 | MATCH | Full text: "immediately, but no later than five (5) business days of the Licensee's receipt of the retirement or resignation notice". Note drops "immediately" and the clock start (receipt of the notice) |
| 2.13 | INT:1111-1114, 1134-1136 | F&P Art 10.5 quote; requirement 3 says the exit interview is mandatory for an Authorised Individual who resigns | U04 | STRETCHED | Quote is verbatim, but it says "an Authorised Person who has resigned". "Authorised Person" is not a defined term in Art 1 (defined: Authorized Individual, Material Risk Takers, Staff). Limiting it to Authorized Individuals is an interpretation |
| 2.14 | INT:1012-1045 | Insurance RM and Internal Controls Regulation Art 12: 12.1(c), 12.2(b) to (d), 12.4, 12.7(a) to (e); effective one month after publication; 90-day plan | U28 | MATCH | Page: "C 25/2022 Effective from 30/12/2022 Status: In-Force" |
| 2.15 | INT:1046-1050 | "Definitions of Confidential Data and Material Business Activity not returned; whether HR data is Confidential Data is open" | U28 | STRETCHED | Both are defined on the page. Art 1 item 10: "Confidential Data: Account or other data relating to a Company customer..."; item 17: "Material Business Activity: An activity of the Company that has the potential, if disrupted, to have a significant impact on the Company's business operations or its ability to manage risks effectively." So HR data is not Confidential Data as defined |
| 2.16 | INT:466-472 | DL Art 61(1) licensed activities: (b) credit, (c) funding, (d) open finance, (e) exchange and money transfer, (g) stored value and retail payments, (j) insurance | U29 | MATCH | Page prints only "Article (61) Licensed Financial Activities"; the instrument number "Decree-Law 6/2025" is not on the page |
| 2.17 | INT:473-476 | Retail payment services: "No Person shall provide or engage in the Promotion within the State of any of the Retail Payment Services ... without obtaining a prior License" | U32 | MATCH | |
| 2.18 | INT:629-632, 732-751 | Exchange Business Regulation C 7/2025 (in force 26/6/2025): Art 2.2, 2.3, 1.31, 24.11.1, 3.2.3 | U31 | MATCH | |
| 2.19 | INT:707-713 | Open Finance Regulation C 03/2025 "Issued on 10/7/2025 Status: In-Force"; replaces C 7/2023 | U30 | MATCH | Page says it replaces the regulation "issued via Circular No. 7/2023, on 31 December 2023". "Effective from 15/4/2024" for C 7/2023 not re-checked |
| 2.20 | INT:709-713 | Product scope list cited as "Art 1 list as printed" | U30 | ARTICLE-NUMBER-WRONG | The list is Article (5) "Accounts and Products" (1.2 payment accounts and services, 1.5 standing orders, 1.7 stored value, 1.13 "insurance products, including life and general insurance") |
| 2.21 | INT:421-423, 714-719 | Consent quotes cited as "Art 2.1", "Art 2", "Art 5" | U30 | ARTICLE-NUMBER-WRONG | Words are verbatim but sit in Article (22) "Data Privacy and Consent": 22(2.1) "be specific to the purpose for which it is provided, informed, unambiguous, and freely given"; 22(2.3); 22(2.4) 12 months; 22(2.5) "withdrawn by the User at any time and for any reason"; 22(5) invalid consent |
| 2.22 | INT:428-434 | Consumer Protection Standards 6.1.4.1, 6.1.4.2, 6.1.4.5, 6.1.6.1, 6.1.6.3 | U33 | MATCH | 6.1.4.1 speaks of an "Authorized Agent" to whom delivery is outsourced; note says outsourced parties |
| 2.23 | INT:533-535, 1051-1054, 1085-1086, 1115-1120 | Insurance Brokers' Regulation C 1/2024 (effective 15/2/2025, In-Force): 2-1, 1-15, 2-6(f), 5-3, 5-4, 5-6, 5-7, 15-1 (ten years), 16-2, 17-4 (20 business days), 17-6 | U34 | MATCH | |

### 4.3 Priority 3: MOHRE Resolution 340 of 2026

| Ref | Note:line | Claim | URL | Result | Real text if different, or comment |
|---|---|---|---|---|---|
| 3.01 | VAT:201, FIN:240, INT:599-604 | Art 1(1) unified due date (first day of each Gregorian month); Art 1(2) pay through WPS "or any other systems adopted by the Ministry"; Art 1(3) documents to prove payment; in force 1 June 2026 | U05 | MATCH | Art 8: "shall come into force as of June 1, 2026". "Issued by us on: 12/05/2026" matches FIN:79 |
| 3.02 | FIN:241, VAT:201, INT:633-636 | Art 2(1) 85% of total wages due; Art 2(2) worker with at least 85% and lawful deductions | U05 | MATCH | Art 2(2) continues "or withholdings made in accordance with the legislation in force"; note's quote stops earlier |
| 3.03 | VAT:201, INT:103-110, 637-642 | Art 3 and Annex 1: day 2 alerts, day 5 permits, day 11 fine and Third Category (repeat within six months), day 16 dispute registration (25 workers or more), day 21 executive instrument, attachment, travel ban, Prosecution | U05 | MATCH | Third Category is per Ministerial Resolution 209/2022; fine per Cabinet Resolution 21/2020 |
| 3.04 | VAT:201, FIN:242, INT:362-366, 605-616, 996-998 | Art 4(1) to (11) exclusions incl. 4(10) "Banks and financial institutions"; no definitions article | U05 | MATCH | Resolution has Arts 1 to 8 and Annex 1; no definition of "bank" or "financial institution" |
| 3.05 | INT:617-620 | Art 5 delegation of wage payment, quoted | U05 | MATCH | |
| 3.06 | INT:625-632 | "Verified absent": no own-account or payroll-card rule in MD 340 | U05 | MATCH | Absence confirmed in the full 6-page text |
| 3.07 | INT:621-624, 367-368 | u.ae payment of wages: banks, exchange houses or financial institutions; AED or agreed currency; "at least 85 per cent" on time | U06 | MATCH | Page updated 14 Oct 2026; it also lists "banks and financial institutions" as excluded employers |

### 4.4 Priority 4: VAT ER, VAT Decree-Law, FTA Decisions 13 and 4

| Ref | Note:line | Claim | URL | Result | Real text if different, or comment |
|---|---|---|---|---|---|
| 4.01 | VAT:30 | Portal page: last update 01 Sep 2026, 7 amendments, Gazette 624; amendments in 2020, 2021 x2, 2022, 2024, 2025, 2026 | U08, U09 | MATCH | Issued 26 Nov 2017, effective 1 Jan 2018 |
| 4.02 | VAT:31 | English PDF is older than the portal: P2 53(1)(c)(1) wording; 54(3) absent from P2 | U07, U08 | MATCH | P2 53(1)(c)(1): "If it is a legal obligation to provide such services or goods to such employees under any applicable labor law"; P2 Art 54 has clauses (1) and (2) only |
| 4.03 | VAT:21, 30, 33 | "The 1 Sep 2026 amendment of article 29" (single amendment, 2026 entry) | U09 | VERSION-DIFFERS | The amendments page shows one date header ("01 سبتمبر 2026") followed by new and previous texts of Arts 29, 41, 52, 53, 55, 57 and 60, then a further block (Arts 4, 54, 55) with no date shown. Which amending instrument each block belongs to is not printed by the scrape, so the split after Art 60 is an inference. Arts 53 and 55 (Arabic) match the wording the note used. Arts 57(1) and 60(1)(e) differ from the English PDF the note quoted (rows 4.30, 4.31) |
| 4.04 | VAT:33 | Portal HTML index omits Art 55 between Parts Ten and Eleven; the amendments page prints the in-force Art 55 | U08, U09 | MATCH | Part Eleven in the HTML jumps from Art 54 to Art 56; Art 55 appears only on the amendments page |
| 4.05 | VAT:86-90 | ER 55(1) to (18) in-force text (Arabic, translated by the note): 55(6)(d), 55(7)(a) to (d), 55(8) to (12), 55(11) AED 250,000, 55(13) to (18) | U09 | MATCH | Arabic matches the note's translation. 55(6)(d) refers to "clause (19)", which does not exist (clauses stop at 18): a dangling cross-reference, consistent with "clause 19, not printed" |
| 4.06 | VAT:91 | English P2 55(7)(a): "the percentage of refundable input tax ... to the total of input tax"; Arabic says value of supplies | U07, U09 | MATCH | The conflict the note describes is real |
| 4.07 | VAT:39-50 | ER 59(1) to (16), 60(1), 60(8), 61 quotes | U07 | MATCH | |
| 4.08 | VAT:44 | DL 67(1) "within (14) days"; ER 59(13) 14 days | U10, U07 | MATCH | DL 67(1) is the rule; ER 59(13) is made "for the purposes of Clause (2) of Article (67)" |
| 4.09 | VAT:47, 49 | DL 69 exchange rate; DL 79 TRN | U10 | MATCH | |
| 4.10 | VAT:51-52 | DL 61 to 64 adjustments and bad debt relief | U10 | MATCH | |
| 4.11 | VAT:56-57 | DL 25 ("the earlier date"), 26(1), 29, 30(1) to (8), 31 | U10 | MATCH | |
| 4.12 | VAT:58 | DL 48(1) reverse charge; ER 48(3) to (5) | U10, U07 | MATCH | |
| 4.13 | VAT:63-66 | DL 45 zero-rated list; DL 46 exempt list; ER 31(1) to (3); ER 42(7) | U10, U07 | MATCH | |
| 4.14 | VAT:72-76 | ER 42(2) to (6) financial services | U07, U08 | MATCH | |
| 4.15 | VAT:77 | ER 52(1) and DL 54(1)(c) | U08, U10 | MATCH | |
| 4.16 | VAT:82 | DL 54(1), 55(1)(c), 55(2); ER 54(1), 54(2) | U10, U07 | MATCH | 55(1)(c) verbatim: "The taxable person shall keep the tax invoice according to the e-invoicing system, wherever required to be issued, or where already issued, as an electronic invoice." |
| 4.17 | VAT:83 | ER 54(3) cash limit by Ministerial decision | U08 | MATCH | |
| 4.18 | VAT:84 | DL 54 bis | U10 | MATCH | Nuance: 54 bis(1) says the Authority "shall reject" where the person knew; only 54 bis(2) is "may reject" (should have known). Note's "may deny" is soft for the first limb |
| 4.19 | VAT:85 | DL 56(2) five years; DL 74 carry-forward "five (5) years from the end of the tax period" | U10 | MATCH | The five-year carry-forward is DL 74(3) |
| 4.20 | VAT:92 | ER 57(1) AED 5,000,000; DL 60(2) ten years; ER 58(4) register | U07, U10 | MATCH | |
| 4.21 | VAT:99-101 | ER 53(1) to (4) | U08 | MATCH | |
| 4.22 | VAT:107-108 | ER 12(1), 12(2); ER 51(1), 51(10); DL 50 to 52 | U07, U10 | MATCH | Note's ER 51(1) summary is a paraphrase ("security measures and customs controls") |
| 4.23 | VAT:109-110 | ER 62(1); ER 64(1), (3), (5) | U07 | MATCH | |
| 4.24 | VAT:111 | "DL 71 and 78 to 79 bis (VERIFIED): records list ..." | U10 | ARTICLE-NUMBER-WRONG | DL 71 is "Duration of the Tax Period". Records are DL 78 (a to k); TRN is DL 79; limitation is DL 79 bis (five years; 15 years for evasion (6) and non-registration (7)). Those quotes match |
| 4.25 | VAT:115-116 | ER 71(1), 71(2) 15 years; ER 72(2) to (6) | U07 | MATCH | |
| 4.26 | VAT:23, 228-229 | FTA Decision 13 of 2026: issued 22 Jul 2026, effective 1 Oct 2026; Art 3 (identity, address, risk indicators, bank letter above AED 375,000 over 12 months); Art 4(2)(b) electronic payment, cash only with documented reason; Art 5; Art 6 exception below AED 10,000 unless supplier total exceeds AED 100,000 | U11 | MATCH | Art 7: "shall come into effect as of 1 October 2026". Art 3(4) tests "previous 12-month period" or "next 12 months" |
| 4.27 | VAT:179 | FTA Decision 4 of 2026: header "Issued 2 Jun 2026 (Effective 30 Jul 2026)", Art 5 "date of publication"; Art 2, 3(1), 3(3)(a), 4 quotes | U12 | MATCH | Date conflict inside the document confirmed |
| 4.28 | VAT:102 | FTA Decision 17 of 2026 (six cases) | none | UNREACHABLE | Carried from the 26 Nov note; no URL in the note; not re-fetched |
| 4.29 | VAT:22, 70, 76, 91 | FTA Financial Services guide VATGFS1: 4.1.2, 4.1.5, 4.1.7, 4.3.7, 5.1.3 and footnote 12, labelled "VERIFIED guidance" | U44 | MATCH | Text matches the mirror, but the source is a third-party mirror of a July 2019 guide, not tax.gov.ae. Label SECONDARY (see section 5) |
| 4.30 | VAT:50 | ER 60(1)(e) credit-note particulars (quoted from the English PDF) | U08 | VERSION-DIFFERS | Current portal text adds a sentence: "In case multiple credit notes are issued in relation to the same tax invoice, the supply value stated in the tax invoice in the subsequent tax credit note shall be the value adjusted according to the previous tax credit note." Affects rule R07 (credit-note chains) |
| 4.31 | VAT:92 | ER 57(1): "single item of expenditure" of "AED 5,000,000 or more excluding the tax", life 10 and 5 years | U08, U07 | VERSION-DIFFERS | Current portal text: "a Capital Asset shall be a business asset having a cost of (5,000,000) five million dirhams or more, exclusive of Tax, in respect of which Tax is paid and which has an estimated useful life equal to or exceeding" ten years (buildings) or five years (other). Amount and lives are the same; the "single item of expenditure" wording is the older text |
| 4.32 | VAT:65, 66 (R11) | ER 31(1) to (3) export of services, 30-day presence test | U08, U07 | VERSION-DIFFERS | The portal HTML prints two Art 31 texts one after the other with no label. The first says "less than one month and if his presence in the State is not effectively connected" and has no clause 1(a)(3); the second equals the English PDF the note used ("less than (30) thirty days, or his presence in the State is not effectively connected"). Which governs is not shown: confirm with the Arabic text before coding R11 |
| 4.33 | VAT:39-50, 58, 63-66, 107-116 | Other ER articles quoted from the English PDF (9 to 12, 28, 42, 43, 48, 49, 50, 51, 56, 58, 59, 61, 62, 63, 64, 71, 72) compared with the current portal HTML | U07, U08 | MATCH | Automated comparison: wording identical (similarity 1.0) except trivial punctuation in 11, 72 and 60 (apart from 60(1)(e)). Arts 29, 41, 53, 54, 57 differ because they were amended (53 and 54(3) already handled in rows 4.02 and 4.17) |

### 4.5 Priority 5: labour law (deductions, caps, hours, Ramadan)

| Ref | Note:line | Claim | URL | Result | Real text if different, or comment |
|---|---|---|---|---|---|
| 5.01 | FIN:239, VAT:199, INT:246, 289 | DL 33 Art 51: 21 and 30 days on basic wage; part-year; unpaid absence excluded; last basic wage; "does not exceed two years' wage"; deductions; Cabinet alternatives | U17 | MATCH | Clause numbers (FIN says not preserved): 51(2)(a), (b); 51(3) part-year; 51(4) unpaid absence; 51(5) last basic wage; 51(6) two-year cap; 51(7) deductions; 51(8) Cabinet systems; 51(1) nationals follow pension law |
| 5.02 | INT:461-463 | Art 25(1)(a) quote "recovering loans, within the maximum monthly deduction rate, after the worker's written consent, without any interests" | U17 | MATCH | Condensed without ellipses. Real: "Recovering loans granted to the Worker, within the maximum monthly deduction rate from the Worker's wage stipulated in this Article, after obtaining the Worker's written consent, and without any interests." |
| 5.03 | INT:463-465 | Art 25(1)(b) excess payments up to 20% of wage; Art 25(2) all deductions never above 50% | U17 | MATCH | |
| 5.04 | INT:655, 508-511 | Pre-flight "Net after deductions respects Art 25 caps (20 per cent, 50 per cent)" | U17 | STRETCHED | 20% applies only to recovering over-payments (25(1)(b)). Art 25 also caps: (f) violations at 5% of wage; (g) court-judgment debts at a quarter of wage (more for alimony); (h) damage repairs at five days' wage per month; 25(2) all deductions at 50% |
| 5.05 | INT:236-247 | Art 47(1) to (3): unlawful termination (proven serious complaint or case); compensation "must not exceed the wage of the Worker for a period of three (3) months"; gratuity not prejudiced | U17 | MATCH | Number lost in the note is Art 47 |
| 5.06 | INT:255-256 | Art 53: pay "within fourteen (14) days" of end of contract | U17 | MATCH | |
| 5.07 | INT:257-268 | Art 54(2), (3), (5): Ministry resolves claims up to AED 50,000; court within 15 working days; court decides in 30 working days; Ministry may oblige wages for up to 2 months | U17 | MATCH | Number lost in the note is Art 54 |
| 5.08 | INT:269-272 | ER Art 31(1), (2): amicable settlement; referral to court "within (14) Fourteen days as of the application date" | U18 | MATCH | |
| 5.09 | INT:273-277 | "Conflict check": ER Art 31 (14-day referral) versus decree-law dispute article (AED 50,000, 15 and 30 working days); which governs is NOT FOUND | U17, U18 | STRETCHED | The note's own wording is hedged, but the text may reconcile the two. DL 54(4): where amicable settlement is not possible "within the period specified by the Executive Regulation", outside the AED 50,000 track in 54(2), the Ministry refers the dispute to court; ER 31(2) sets 14 days. On its face ER 31(2) sends every unsettled dispute to court, while DL 54(2) lets the Ministry decide claims up to AED 50,000. Reconcilable via 54(4); counsel to confirm |
| 5.10 | INT:356-358 | ER remote work definition; "The Ministry may create other work models" | U18 | MATCH | ER Art 5(1)(a) and 5(2) |
| 5.11 | INT:83-88 | ER classification of establishments (criteria quote) | U18 | MATCH | ER Art 2(1) |
| 5.12 | INT:761-762 | ER basis: "The normal working hours shall be reduced by two hours during the holy month of Ramadan." | U18 | MATCH | ER Art 15(2). DL 33 Art 17(4) leaves Ramadan hours to the ER; DL 33 Art 17(1) sets 8 hours a day, 48 a week |
| 5.13 | INT:755-760 | MOHRE release 12 Feb 2026: reduction of normal working hours by two hours per day during Ramadan; flexible or remote work within the reduced hours; "in implementation of the Implementing Regulations of Federal Decree-Law No. 33 of 2021" | U19 | MATCH | |
| 5.14 | INT:763-764 | MOHRE headline "2 and 3 December 2026 Declared as Official Holiday for the Private Sector" (13 Nov 2026) | U19 | MATCH | Seen in the "Recent News" list on the page |

### 4.6 Priority 6: Emiratisation figures

| Ref | Note:line | Claim | URL | Result | Real text if different, or comment |
|---|---|---|---|---|---|
| 6.01 | INT:140-143 | "annual increase of 2 per cent in Emiratisation rates for skilled jobs ... 50 or more employees, with an overall target of 10 per cent by the end of 2026" | U20 | MATCH | Page updated 24 Nov 2026 |
| 6.02 | INT:144-147 | Contribution "started at AED 6,000 in 2022 for each position required to be filled by a UAE national and has since increased to AED 10,000 per month" | U20 | MATCH | Page gives no date for the AED 10,000 step |
| 6.03 | INT:153-158 | 20 to 49 employees, 14 activities incl. "Financial and insurance activities"; one national in 2024, one more in 2025, maintain from 2026; AED 96,000 (2024) and AED 108,000 (2025) | U20 | MATCH | No 2026 contribution on the page (note says the same) |
| 6.04 | INT:159-173 | Duties: valid permit, contract, WPS pay, AED 6,000 minimum, pension registration within one month; pay protections; advertising rules; Cabinet Resolution 43 of 2025 penalties (quote) | U20 | MATCH | Resolution 43/2025 text itself not read (as the note says) |
| 6.05 | INT:177-178 | Nafis "extended until 2040"; "More than 32,000 companies have joined" | U20 | MATCH | |
| 6.06 | INT:207-216, 1075-1083 | CBUAE release 22 Apr 2026: 23,364 nationals; 31%; banking 45%, insurers 30% by end 2026; exchange houses and finance companies 30% by end 2027; insurance-related professions 10% by end 2027; critical 45%, leadership 30%, voting committees 30%; about 10,300 jobs 2022 to 2027; Al Ain Initiative 1,700 | U21 | MATCH | Release also gives 10,780 achieved against the 10,300 target |
| 6.07 | INT:148-152 | teamed.global quoting WAM: 30 June half-year check; AED 10,000 per month "from 1 July 2026" | none | UNREACHABLE | Not fetched. U20 gives no 1 July 2026 date or half-year split. Stays SECONDARY |
| 6.08 | INT:198-199 | Test idea: Emirati below AED 6,000 not counted "from 1 July 2026" | none | UNREACHABLE | U20 states the AED 6,000 minimum, not the 1 July 2026 date |

### 4.7 Priority 7: e-invoicing decisions and guidelines

| Ref | Note:line | Claim | URL | Result | Real text if different, or comment |
|---|---|---|---|---|---|
| 7.01 | VAT:78, 128, FIN:247 | MD 243 Art 4(e) as replaced by MD 197: "Financial services that are exempt from VAT or subject to VAT at the zero rate, in accordance with Article 42 of the VAT Executive Regulation"; Art 4(f) same Tax Group, 24 months from 1 January 2027 | U13, U14 | MATCH | Original MD 243 Art 4 has (a) to (f) with no tax-group exclusion; MD 197 adds it |
| 7.02 | VAT:44, 146, FIN:247 | Art 6(5): "within fourteen (14) Business Days from the Date of Business Transaction" (MD 197); original "within 14 days" | U13, U14 | MATCH | |
| 7.03 | VAT:117, 147 | Original MD 243 Art 11 required storage in the State; MD 197 drops it | U13, U14 | MATCH | Original: "store ... within the State in accordance with the timeline prescribed under the Tax Procedures Law". MD 197 Art 11: "retain ... for the period prescribed under the Tax Procedures Law and shall ensure that such records are capable of being produced to the Authority upon request" |
| 7.04 | VAT:147 | "MD 243 Art 11: records must be held 'in an electronic system that preserves their integrity', 'promptly provided to the Federal Tax Authority', and 'retrieved and reproduced in a complete and readable form'" | U15, U13, U14 | STRETCHED | These phrases are in MoF Guidelines section 5.4 as the test for when "A Business will be regarded as having met the requirements of Article 11". They are guidance, not decision text, and are not in MD 243 or MD 197 |
| 7.05 | VAT:12, 24, FIN:247 (S32 "verified by extraction", "in force 2026-10-01") | MD 197 is in force on 1 October 2026 | U13 | MATCH | A live refetch (maxAge 0, 29 Nov) prints "shall come into force on 01 October 2026." (the cached copy lacked the year). Caveats remain: every page is marked "CONFIDENTIAL", the issue line reads "Issued: Date: // 1448 Corresponding to: // 2026", and no gazette copy was seen. The MoF Guidelines section 5.4 and the FTA page refer to "MD No. 243 of 2025 and its amendments" and restate the amended Art 11 |
| 7.06 | VAT:122, 264 (Q10) | "The copy fetched today is V 1.1 of 1 June 2026" | U15 | VERSION-DIFFERS | The cover of the file at this URL reads "Version V 2.1 / Date: 25 November 2026" (59 pages). Only the file name says V-1.1-01June2026. The FTA FAQ still cites "Guidelines V1.1 Section 10.5.1" |
| 7.07 | VAT:126 | Guidelines 6.2 "Any supplies to or from natural persons who are not in Business are not within the scope of Electronic Invoicing"; FTA FAQ quote on B2C-only persons that receive B2B supplies | U15, U16 | MATCH | |
| 7.08 | VAT:127, FIN:247 | Guidelines 8.3 table: 50m or more: ASP by 30 Oct 2026, implement 1 Jan 2027; below 50m: 31 Mar 2027 and 1 Jul 2027; Government Entity: ASP by 31 Mar 2027 | U15 | MATCH | Same table gives Government Entity implementation 1 Oct 2027, which agrees with the EY dates in FIN:247. "Pilot 1 July 2026" not checked |
| 7.09 | VAT:128 | Guidelines 7.3 financial services exclusion and "not excluded" sentence (quoted) | U15 | MATCH | |
| 7.10 | VAT:129 | Guidelines 10.5.1 imports not subject; FTA page: incoming from abroad "Peppol connectivity is not required" | U15, U16 | MATCH | |
| 7.11 | VAT:134-141 | Guidelines 5.3 XML, no QR code; 12.2 data points; 10.1 categories ("There is no Electronic Invoice category for 'provisional invoices'"); FTA FAQ: 5 corner model, same ASP for send and receive, near real time, credit note only, decentralised SMP, tax-group TIN, "0235" plus 10-digit TIN | U15, U16 | MATCH | "0235 followed by the 10-digit TIN" is in the Guidelines glossary (Participant Identifier), not on the FTA page; the page says the Participant ID "is registered based on the TIN". FTA page last updated Nov 27, 2026 |
| 7.12 | VAT:139, 265 (Q11) | Guidelines 10.2.2: PDF tax invoices required in addition; endpoint "0235: 9900000098" mandatory; 9900000099 "not printed" | U15 | MATCH | 9900000099 is printed in the Guidelines appendix ("Applies where the transaction is classified as Export") |
| 7.13 | VAT:147 | Guidelines 5.4 retention (5 years following the Tax Period; plus 4 years; plus 1 year); 16.2.3 "no requirement mandating that storage must occur at a specific system layer"; 16.2.4 event-driven | U15 | MATCH | |
| 7.14 | VAT:148 | Guidelines 11.2 names "Cabinet Decision No. 173 of 2026" for penalties; FAQ cites Cabinet Decision 106 of 2025 | U15, U16 | MATCH | Names only; the decisions themselves were not read |
| 7.15 | FIN:247 | EY phasing (S33) and a T3 note on 30 October 2026 (S37) | none | UNREACHABLE | Not fetched. Guidelines 8.3 now corroborates the main dates, so the T3 item is supported by a primary source |

### 4.8 Other quoted primary texts (CT, records, companies law, residence, data)

| Ref | Note:line | Claim | URL | Result | Real text if different, or comment |
|---|---|---|---|---|---|
| 8.01 | VAT:159 | CT Art 3(1)(a), (b) 0% and 9% rates, threshold by Cabinet resolution | U22 | MATCH | |
| 8.02 | VAT:160-161 | CT Art 20(1); Art 54(1), (2); Art 28(1), 28(3) | U22 | MATCH | |
| 8.03 | VAT:162-164 | CT Art 32(1) 50% entertainment; Art 33(1), (2), (3), (6); Art 33(7) recoverable input VAT | U22 | MATCH | |
| 8.04 | VAT:165 | CT Art 30(1) 30% of EBITDA; Art 30(6)(a) "A Bank"; Art 31 | U22 | MATCH | Art 30(6)(b) also excludes "An Insurance Provider" (relevant to the insurer client; not in the note) |
| 8.05 | VAT:166 | CT Arts 34 to 36 and 55: arm's length, five methods, 50% related party (Art 35), master and local file (55(2)), 30 days (55(3), (4)) | U22 | MATCH | Art 36 is "Payments to Connected Persons" (deduction only to the extent of market value). The note says any remuneration limit to connected persons is "NOT READ"; the text is Art 36 |
| 8.06 | VAT:167-168, 170 | CT Art 18(1)(a) to (d); Art 51(1); Art 53(1), (2) nine months; Art 43 currency | U22 | MATCH | |
| 8.07 | VAT:169, FIN:244, 246 (L6, L8) | CT Art 56(1): seven years, "Notwithstanding the provisions of the Tax Procedures Law" | U22 | MATCH | Article number (FIN: "not captured") is Art 56(1); Art 56(2) covers Exempt Persons |
| 8.08 | VAT:177 | Tax Procedures Law Art 4; Art 5(1), (2) Arabic and other languages | U23 | MATCH | |
| 8.09 | VAT:178 | TP ER (Cabinet Res 74/2023) Art 2; Art 3(1)(a) to (c), 3(2); Art 4; Art 5(1), (2) | U24 | MATCH | |
| 8.10 | VAT:181 | Commercial Transactions Law Arts 25 to 30 quotes | U25 | MATCH | Art 30(1) also covers "companies or establishments in respect of which a resolution is issued"; banks are named first |
| 8.11 | VAT:182 | Commercial Companies Law Art 26(1) to (3); Art 27(3) | U26 | MATCH | |
| 8.12 | FIN:245 (L7) | "General VAT retention period was not read; capital-asset records ten years" | U10, U24 | MATCH | DL 60(2) confirmed. The general period is TP ER Art 3(1)(a), five years, reached through ER 71(1) (the VAT note read it) |
| 8.13 | INT:89-95, 118-128, 779-780 | u.ae work permits: 13 types; "AED 250 to AED 3,450"; classes A, B, C; MoHRE may refuse or cancel for non-compliance with WPS; freelance permit | U35 | MATCH | Page updated 19 Oct 2026 |
| 8.14 | INT:304-312, 332-334 | u.ae residence visa: validity, six-month entry permit, exemptions, "only the sponsor can cancel", AED 50 per day | U36 | MATCH | Page updated 28 Sep 2026 |
| 8.15 | INT:313-322 | ICP permit service: 180 days, valid reason, 30 days to enter, not for Dubai residents, exempt Golden, Green, Blue, AED 100 per 30 days | U37 | MATCH | Page last updated 11 Dec 2024 |
| 8.16 | INT:323-331 | ICP cancellation: grace 180, 90, 60, 30 days; AED 50 per day; family permits cancelled first | U38 | MATCH | |
| 8.17 | INT:816-823 | u.ae family visa: spouse, unmarried daughters, sons under 25; AED 4,000 or AED 3,000 plus accommodation; 6-month grace for dependants | U39 | MATCH | The 6-month dependants' grace here differs from the 30, 60, 90, 180-day grace table in U38; the note records both |
| 8.18 | INT:403-406 | u.ae data protection page (4 Dec 2025): "The UAE Data Office will act as the federal data regulator" | U41 | MATCH | |
| 8.19 | INT:376-383, 571-576 | Cybercrime Art 44: item 1 eavesdropping and recording; item 5 location tracking; intent and "without his consent" | U27 | MATCH | Location data is 44(5) |
| 8.20 | INT:782-786 | FTA natural person: turnover above AED 1 million in the calendar year; wages not Business | U40 | MATCH | Page last updated 6 May 2024. Note's quote omits the first condition (conducts Business in the UAE) |
| 8.21 | INT:515-527 | DoH policy DOH/POL/STR/HIE/1.1/2020 effective 16 April 2020: financing sources; ADHIE consent; no transfer outside the UAE | U42 | MATCH | |
| 8.22 | INT:841-846 | Copyright: employer owns economic rights in work related to its business or made with its tools; unrelated work belongs to the employee | U43 | MATCH | Number lost in the note is Art 28(2) and 28(3) |
| 8.23 | INT:858-860 | Copyright: "compilations ... shall enjoy the protection should the compilation, arrangement or any effort therein be classified as innovation" used for job-posting databases | U43 | STRETCHED | That sentence closes Art 3 and refers to the unprotected categories in Art 3(2) to (4) (official documents, news, public-domain works). Database protection rests on Art 2(2): "Smart applications, software and software applications, databases and similar Works identified by a resolution of the Minister" |
| 8.24 | INT:861-862 | Copyright Art 22(1)(c) "Software, software applications and databases, except as indicated in Clause (2)" | U43 | MATCH | |
| 8.25 | INT:131-133 | MOHRE work-permit quotas page: valid Taqeem report; "Ta'qeem fees : 406 dirhams"; commission capped at 72; fees exclude "tax and collection charges" | U46 | MATCH | The page also says the service "is provided free of charge through MOHRE website and App. (only government fees are applicable)"; the note omits that line |
| 8.26 | INT:96-99, 129-130 | MOHRE 10 July 2019 news (S3), marked historical: Category 1, Category 2 (levels A to D), Category 3; Emirati and GCC workers exempt from the permit fee | U45 | MATCH | Page text was returned in full by the search tool and not separately scraped. "MOHRE will continue to exempt establishments from the permit fee for employing an Emirati or GCC worker" |

## 5. Claims to downgrade to SECONDARY or correct in the notes

### 5.1 Downgrade to SECONDARY (or "guidance")

- VAT:22, 70, 76, 91 and R12 to R15 where they lean on P5: the FTA
  Financial Services guide was read through a third-party mirror
  (search.taxcentral.ae), July 2019. Text matches the mirror; it is not
  confirmed against tax.gov.ae. Label SECONDARY until the FTA copy is read.
- VAT:147: the three Art 11 phrases are Ministry of Finance guidance
  (Guidelines section 5.4), not decision text. Label "official guidance".
- VAT:12, 24, 44, 78, 117, 128, 146 and FIN:247 (S32): MD 197 of 2026. Text
  and the 1 October 2026 date read; the copy is marked CONFIDENTIAL with a
  blank issue date (row 7.05). Say "read from the MoF copy; gazette copy not
  seen" rather than "in force, verified".
- VAT:190 consequence (a): staff payroll data as "Confidential Data of
  employees". Not supported by Art 1.6; treat as an open question only.
- INT:148-152, INT:198-199: the 1 July 2026 date and the half-year check
  stay SECONDARY. The u.ae page gives AED 10,000 per month with no date.
- FIN:247 EY phasing (S33) and T3 note (S37): keep SECONDARY, or cite
  Guidelines 8.3 instead, which is primary and agrees.

### 5.2 Correct (article number, wording or version)

- INT:1105-1108: reassessment every three years is F&P Art 6.5(b), not
  Art 5. Add Art 6.5's annual recommendation and Art 4.8 (CBUAE authorisation
  before reappointing or renewing an Authorized Individual's contract).
- INT:421-423 and INT:714-719: Open Finance consent is Art 22 (22(2.1) to
  22(2.5), 22(5)), not Art 2, 2.1 or 5.
- INT:709-713: Open Finance product list is Art 5, not Art 1.
- VAT:111: remove "DL 71"; records are DL 78, TRN is DL 79, limitation is
  DL 79 bis.
- VAT:122 and Q10 (VAT:264): the file served at the V-1.1 URL is "V 2.1,
  25 November 2026". Q10 can be closed; re-check that the 26 Nov note and
  the later pages agree on the section numbers used.
- VAT:21, 30, 33: say the amendments page shows new texts of ER Arts 29,
  41, 52, 53, 55, 57 and 60 under the 1 September 2026 header (instrument
  split inferred). The ER 53 and ER 55 text used is the new text.
- VAT:50 (ER 60(1)(e)) and VAT:92 (ER 57(1)): quote the current portal
  wording (rows 4.30, 4.31). VAT:65-66 (ER 31, R11): the portal shows two
  Art 31 texts; confirm in Arabic which governs before coding the 30-day
  presence rule (row 4.32).
- VAT:139, 265 (Q11): the 9900000099 endpoint rule is printed in the
  Guidelines appendix ("Applies where the transaction is classified as
  Export"); the question can be narrowed.
- INT:273-277: say the ER Art 31 and DL 33 Art 54 steps look reconcilable
  through 54(4), which delegates the period to the ER (counsel to confirm).
- INT:655 (and the 508-511 tests): list every Art 25 cap (5 per cent,
  quarter, five days, 20 per cent for over-payments, 50 per cent overall).
- INT:1111-1114, 1134-1136: exit interview. Quote says "Authorised Person",
  an undefined term; call the Authorized-Individual reading an
  interpretation.
- INT:1046-1050 and INT:1055-1059: Confidential Data and Material Business
  Activity are defined on the page (customer data). Update the open question.
- INT:858-860: copyright "compilation" sentence belongs to Art 3 and does
  not extend database protection.
- PDPL:71-72: say employment appears mainly in Art 4(8), and Art 4(4) names
  employees for occupational medicine.

### 5.3 Tighten (small nuances, not errors)

- INT:1110: Art 10.4 says "immediately, but no later than five (5) business
  days of the Licensee's receipt of the notice". Keep the clock start.
- VAT:84: DL 54 bis(1) is "shall reject" (knew); only 54 bis(2) is "may".
- INT:461-463: Art 25(1)(a) quote is condensed; add ellipses or quote in full.
- VAT:161 and VAT:166: CT Art 36 (Payments to Connected Persons) exists and
  is short; replace "NOT READ in detail" with the article reference.
- VAT:165: CT Art 30(6)(b) also exempts "An Insurance Provider" from the
  30 per cent EBITDA cap.
- INT:356-375: DL 33 Art 17(6) says that where a worker "desires to perform
  his work remotely, whether from inside or outside the State, and with the
  approval of the Employer, the Employer may stipulate specific working
  hours". Not a conflict with "NOT FOUND", but relevant to the cross-border
  tripwire and missing from the note.
- FIN:245 (L7) and FIN:239 (L1): can now cite DL 60(2), TP ER Art 3(1)(a)
  and DL 33 Art 51(2) to (8) by clause.

## 6. Not re-verified in this pass

No URL was cited, or the item is carried from other notes, so these remain
at the labels the notes give them: FTA Decision 17 of 2026, MD 244, MD 66
and MD 168 of 2026, Cabinet Decisions 106 of 2025 and 173 of 2026, Cabinet
Resolutions 21/2020, 37/2022, 43/2025 and 209/2022, MOHRE Resolutions 279,
296, 455 and 663, the Arabic originals, GPSSA, DIFC and ADGM texts, Abu
Dhabi Law 23 of 2005 (excerpt), the N1 note
(2026-11-26-vat-einvoicing-primary.md) and the labour-law and WPS notes of
25 and 26 November. The Arabic original of any quote above was not
compared, except ER Arts 29, 53, 55, 57 and 60 in Arabic (rows 4.03, 4.05).
