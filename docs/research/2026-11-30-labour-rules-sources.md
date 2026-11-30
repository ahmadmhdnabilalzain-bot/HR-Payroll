# Labour rules: primary-source check (task 36)

Retrieval date for every source below: 2026-11-30.

Rule used: only the official text on official domains counts. A number is
CONFIRMED only when quoted from a page or PDF that was opened in this
session. Law-firm and news pages were not used at all. Where nothing
official was found the item is UNCONFIRMED and says what was searched.

How pages were opened. Direct `curl` to uaelegislation.gov.ae returns a
Cloudflare 403, so PDFs were read with the Firecrawl scrape tool (PDF
parser, live fetch, maxAge 0) and HTML pages the same way. Quotes are
near-verbatim from the English text; the articles read are the official
English translations ("not an official translation" is printed on some).
The original 2021 text of DL 33/2021 (S1) was compared with the MOHRE
consolidated text "and its amendments" (S3) for Arts 6, 9, 13, 31, 35,
43, 51, 52: the wording is the same in substance.

Source ids (S1, S2, ...) are listed at the end with the full URLs.

## Summary

| # | Item | Status | One-line safe wording |
|---|------|--------|------------------------|
| 1 | Hire deadlines | PARTLY | See 1: three 60/90-day rules only |
| 2 | Cancellation due | PARTLY | Cancel promptly; no day count |
| 3 | Notice and leave | CONFIRMED | Notice starts day after return |
| 4 | Probation | CONFIRMED | Art 9 as quoted |
| 5 | Part-time | CONFIRMED | ER Arts 18, 30; no extra MR |
| 6 | PDPL retention | CONFIRMED (no number) | Client sets own period |
| 7 | Emiratisation | PARTLY | Dates and AED 10,000 confirmed |
| 8 | GCC gratuity | PARTLY | Home-country scheme; no formula |
| 9 | ILOE | PARTLY | AED 5/10, AED 400 fine confirmed |
| 10 | WPS 340/2026 | CONFIRMED | 85% test, day 1, Annex 1 days |
| 11 | Sick, misconduct | CONFIRMED | Unpaid; ER Art 20 report |
| 12 | Cost of hire | CONFIRMED | Worker may not be charged |
| 13 | E-mail resignation | UNCONFIRMED | Law says "in writing" only |

Words after the status: PARTLY means some numbers are confirmed and
others are not; each section says which.

## 1. Hire deadlines (work permit, visa, medical, Emirates ID, WPS)

Question: does any official text give a number of days the employer must
meet for a new private-sector hire?

Confirmed official statements (each a separate item, not one chain):

- MOHRE service page, issuing a contract (S22), condition 4:
  > "The application must be submitted within 60 days of the employee's
  > entry into the country or the change in status."
  Renewal: "Work permits may be renewed (60) days prior to its expiration
  date". This is a service condition, not a statute article.
- MOHRE service page, transfer permit (S23), condition 7:
  > "The application for a new work permit must be submitted within 90
  > days of cancellation of the previous work permit."
- ICP residence issuance page (S20, excerpt seen in search, page not
  opened in full): "the foreigner's stay in the UAE does not exceed
  sixty (60) days from the date of entry for the purpose of completing
  the residence issuance procedures"; otherwise overstay fine of AED 50
  per day. Same page: "The service is provided through the Work Bundle
  for categories under the Ministry of Human Resources and Emiratisation".
- MR 46/2022 (S25) Art 3 lists cases where "The employer is not
  considered late in issuing and renewing the work permit". It gives no
  day count. Art 4: unpaid late-issue fines stop new permits; after
  "more than four months" permits are suspended for all establishments
  owned by the same owner.
- u.ae Emirates ID page (S29b, excerpt only): card holders "must report
  any change in his/her personal details to ICP within one month".
- u.ae Emirates employer duties (S11): for a UAE national, register with
  GPSSA and contribute "within one month of the date the work permit is
  issued". Applies to UAE nationals, not to expatriates.

Not found (UNCONFIRMED): any official day count for (a) issuing the work
permit after the offer, (b) the medical fitness test, (c) the Emirates ID
application for a new hire, (d) setting up or registering in WPS. The
fine amounts for late permits sit in Cabinet Res 21/2020, which was not
opened (searched mohre.gov.ae, u.ae, uaelegislation.gov.ae; only the
citation of it was found). The u.ae work-permits page (S26) says only
that late issue/renewal is fined and that unpaid fines block cancelling.
WPS: Res 340/2026 Art 1(2) says "All establishments registered with the
Ministry shall pay ... through the Wage Protection System"; neither it nor
the WPS pages (S6, S28) give a registration deadline.

Safe reminder wording: "MOHRE: apply for the employment contract within
60 days of entry or status change. ICP: finish residence issuance within
60 days of entry." Do not state a day limit for the permit, medical or
Emirates ID, and do not state any late-permit fine amount.

## 2. Cancellation due after employment ends

Question: is there an official number of days to cancel the permit/visa?

ER Art 7(3) (S2), "Procedures of cancelling work permits":
> a. Submitting the request to cancel a work permit through the channels
> determined by the Ministry. b. Completing the required data and
> attachments. c. Payment of Fines for the delay in issuing or renewing
> the work permit if available. d. The establishment's confirmation that
> it paid the worker all its dues.

No day count in Art 7. DL 33 Art 53 (S1): "The Employer shall pay the
Worker, within fourteen (14) days as of the date of the end of the
contract, his wages and all other entitlements". This is the only
confirmed day count tied to the end of employment.

MOHRE cancellation service (S21) conditions: pay fines for late issue or
non-renewal; "An official statement issued by the establishment confirming
that the worker's rights, dues and entitlements have been fully
satisfied"; the employee's signature acknowledging receipt of dues.

u.ae (S11, text by MoHRE), employer duty for UAE nationals: "Cancel the
employee's work permit immediately when the employment relationship
ends." No day count.

ICP grace after residence cancellation or expiry (S19), as printed:
> A 180-day grace period ... Golden, Green, and Blue Residence holders ...
> A 90-day grace period ... skilled workers in levels 1-3 and property
> owners. A 60-day grace period ... residence permits issued with a
> guarantor or host. A 30-day grace period ... for all other categories.
Fine: "AED 50 per day" for staying after the grace period ends.

Status: PARTLY. The grace days (30/60/90/180 by category) and the 14-day
dues rule are confirmed. A "cancel within N days" rule is UNCONFIRMED
(searched ER, DL 33, MOHRE service page, ICP page, u.ae).

Safe wording: "Cancel the work permit as soon as employment ends. Pay all
dues within 14 days of the end date (DL 33 Art 53). The worker's visa
grace is 30 to 180 days by category (ICP)." Do not say "within 30 days
of exit" for the employer's cancellation: no official text says that.

## 3. Notice during leave

DL 33 Art 35 (S1), title "Effecting the Warning Period in the Event of
Termination of the Contract During the Leave Period":
> In the event that either party ... desires to terminate the contract
> ... during the period of the Worker's leave, the period of warning
> agreed upon in the employment contract shall not start to take effect,
> except as of the day following the scheduled return of the Worker from
> leave, unless agreed otherwise by both parties.

("Warning period" in the translation is the notice period of Art 43.)
Art 46 (S1), medical unfitness:
> The Employer may not terminate the Worker's service for lack of health
> fitness, before he has completed the leaves legally entitled to him,
> and any agreement to the contrary shall be void.

The ER (S2) has no article on notice and leave (searched "notice",
"warning period", "leave"). Art 35 says "leave" without listing types, so
whether it covers sick or unpaid leave is not spelled out.

Status: CONFIRMED for the rule as quoted. Safe wording: "If notice is given
while the worker is on leave, the notice period starts the day after the
scheduled return, unless both sides agree otherwise (Art 35)." Do not
extend it to a named leave type beyond "leave".

## 4. Probation

DL 33 Art 9 (S1, same in S3):
> 1. The Employer may appoint the Worker under the Probation Period for a
> period not exceeding six (6) months as of the date of commencing work,
> and he may terminate the Worker's service during this period after
> notifying the Worker in writing at least fourteen (14) days prior to the
> date specified for termination of service.
> 2. A Worker may not be appointed under probation more than once with one
> employer, and if the Worker successfully passes the Probation Period
> and continues to work, the contract becomes valid in accordance with the
> terms agreed upon, and that period must be counted within the service
> period.
> 3. In the event that the Worker wishes to move, during the Probation
> Period, to work for another employer in the State, he must notify the
> original Employer in writing within a period not less than one month as
> of the date of his desire to terminate the contract. The new Employer
> shall compensate the original Employer with the costs of recruiting or
> contracting with the Worker, unless agreed otherwise.
> 4. ... the foreign Worker wishes to terminate the employment contract,
> during the Probation Period, to leave the State, he must notify the
> Employer in writing, at least (14) fourteen days prior ... And in the
> event that he wishes to return to the State and obtain a new work permit
> within three (3) months as of the date of leaving, the new Employer shall
> pay the compensation stipulated in Clause (3) ...
> 5. If either party terminates the employment contract without observing
> the provisions of this Article, it shall pay the second party a
> compensation equal to the Worker's wage for the notice period or the
> remaining period of the notice period.
> 6. If the foreign worker leaves the State without being bound by the
> provisions of this article, he will not be granted a work permit ... for
> a period of one year as of the date of leaving the State.

Related: Art 31(2): "The Worker is not entitled to a paid sick leave
during the Probation Period, but the Employer may grant him a sick leave
without pay, based on a medical report issued by the Medical Authority".
Art 29(3): "The Employer may agree to grant the Worker a leave from the
balance of his annual leave during the Probation Period, and the Worker
shall retain the right to be compensated for the remainder of his annual
leave balance, if he have not passed the Probation Period." ER Art 11
(S2): the Ministry may exempt workers from the permit bar of Art 9(4)/(6)
(skills the State needs, parent-sponsored, golden residency, categories
set by ministerial resolution).

Renewal with the same employer: Art 9(2) bars a second probation "with
one employer". Art 8(4): a renewal or extension is added to the original
period "when calculating the Worker's continuous service period". Move to
another employer: Art 9(2) is per employer, and Art 9(3) governs a move
during probation. The text does not address a new probation at a new
employer after the first has finished; it only bars two at one employer.

Status: CONFIRMED. Safe wording: quote the points above. Do not say a
second probation with the same employer is allowed after a renewal.

## 5. Part-time and flexible work

DL 33 Art 7(1) (S1):
> b. Part-time, which is working for one or multiple employers for a
> specified number of working hours or days. ... d. Flexible work, which
> is work of which hours or working days change according to the volume of
> work and the economic and operational variables of the Employer.
Art 7(2): the ER sets conditions and controls "according to each type".

Art 29(2): "The part-time Worker is entitled to an annual leave according
to the actual working hours spent by the Worker with the Employer ...
in accordance with what is determined by the Executive Regulation".

ER Art 18 (S2), leave for part-time:
> ... its duration shall be determined based upon the total working hours
> after converting it to working days, divided by the number of working
> days per annum, multiplied by the leaves determined by law, with a
> minimum limit of five working days per annum for annual leaves; and in
> calculating these due leaves, the part of a day shall be considered as a
> full day ... The actual working hours shall be equivalent to a maximum
> of (8) eight working hours per day. ... The equation shall be the yearly
> number of the worker's working hours under a part-time contract divided
> by the number of working hours under a full-time contract, multiplied by
> 100, equals the percentage.

ER Art 30 (S2), gratuity for other models (under DL Art 52):
> 1. The annual number of working hours stipulated in the employment
> contract divided by the annual number of working hours under a full-time
> contract, multiplied by 100 equals the percentage multiplied by the value
> of the end of service pay under a full-time employment contract.
> 2. The end of service pay shall not be applicable in the event of
> operating under a temporary employment model or if its duration is less
> than a year.
This covers "part-time or employment sharing model". Flexible work is not
named in Art 30.

ER Art 5(1) adds remote work and shared work ("Workers shall be treated
in accordance with the controls of parttime jobs"). ER Art 6(1)(f): the
part-time permit; "The worker may work for more than one employer after
obtaining the Ministry's permission". ER Art 10(4) lists the contract
templates.

Ministerial resolution: none found. The MOHRE part-time permit service
page (S24) cites none; it states permit duration "One Year", contract
types "Part Time / Flexible Work / Remote Work / Job Sharing", fee AED 50
federal. Searched mohre.gov.ae, u.ae, uaelegislation.gov.ae.

Status: CONFIRMED for the articles; a separate ministerial resolution is
UNCONFIRMED (none found). Sick leave and other leave for part-time are not
addressed beyond Art 29(2), so do not state a part-time sick-leave rule.

## 6. PDPL storage, erasure, and record keeping

PDPL = Federal Decree-Law 45/2021 (S4). No fixed retention number for
candidate or applicant data exists in it. The relevant articles:

Art 5(7) (the storage-limitation control; Art 8 is the processor):
> Personal Data shall not be kept after the purpose of its processing has
> been exhausted. It may be kept if the identity of the Data Subject has
> been concealed using the "Anonymization Mechanism".
Art 5(3): "Personal Data shall be sufficient and limited to what is
necessary in accordance with the purpose".
Art 7(3): measures so processing is limited to its purpose, covering "the
period of storage and accessibility of such data".
Art 7(4): the Controller keeps a record that includes "the mechanism for
erasing, modifying or processing Personal Data".
Art 8(3)-(4) (Processor): process "according to the purpose and the period
specified for it"; "Erase data after the expiry of the processing period
or upon handing it over to the Controller."
Art 13(1)(e): the data subject may obtain "Controls and standards for the
period of storage and preservation of his/ her personal data".
Art 15(2): erasure may be requested where "(a) ... no longer necessary for
the purposes for which it is collected", (b) consent withdrawn, (c)
objection or no legitimate reason to continue, (d) processing unlawful.
Art 15(3): no erasure right where it "affects the investigation procedures
and claiming and defending rights" or "contradicts other legislations to
which the Controller is subject".
Art 16(2): the data subject may ask the Controller to keep data after the
purpose ends "when such data is necessary to complete procedures related
to claiming or defending rights and lawsuits".
Art 4(9): processing without consent is allowed where necessary "to take
measures at the request of the Data Subject with the aim of concluding"
a contract (relevant to applicants).
Art 2(2)(g): the law does not apply to free-zone companies with their own
data-protection law.
Art 28 requires executive regulations within six months. The u.ae data
protection page (S29, updated 04 Dec 2025) lists none, so whether they
exist is UNCONFIRMED (searched u.ae, uaelegislation.gov.ae, ai.gov.ae).

Labour records (these are for employees, not applicants):
- DL 33 Art 13(1) (S1): the Employer must "Maintain Workers' files and
  records in accordance with ... a resolution issued by the Ministry,
  provided that the period of maintaining the Worker's file shall not be
  less than two years as of the date of the end of the Worker's service."
  That resolution was not found.
- MR 46/2022 Art 2(2) (S25): keep "a digital or hard copy of both the job
  offer and the employment contract for no less than two years from the
  date of expiry or termination of the employment relationship".
- ER (S2): nothing on applicant records (searched "applicant",
  "candidate", "retain", "keep").

Status: CONFIRMED that there is no official retention number for
applicants. Employee file minimum is two years after service ends (Art 13).
Safe wording: "UAE law sets no retention period for applicant data. Keep
it only while the purpose lasts (PDPL Art 5(7)); set your own period."
Employee files: "at least two years after service ends".

## 7. Emiratisation (private sector)

Official statements opened (MOHRE and u.ae):

50 or more staff (S7, S8, S9, S11):
- "2% annual growth of Emirati employees in skilled positions" (S7).
- 1% growth is mandated for the first half and another 1% in the second
  half (S8). 30 June is "the final deadline" for the first half of 2026
  (S8, S9: published 22 June and 7 May 2026).
- Overall target "10 per cent by the end of 2026" (S11).
- Contribution: "starting from 1 July 2026 ... AED10,000 monthly
  (AED120,000 annually) for each position they fail to fill" (S8). S11:
  "has since increased to AED 10,000 per month".
- No official page opened names 31 December as the second-half check
  date. Only "second half" and "by the end of the year" are stated.

20 to 49 staff in 14 listed activities (S7, S11):
- "required to recruit at least 1 UAE national employee and retain those
  already employed" (S7).
- One UAE national in 2024 and one additional in 2025; "From the
  beginning of 2026, covered establishments must maintain the total
  number of UAE nationals they employ." (S11).
- Contribution: 2024 target AED 96,000 and 2025 target AED 108,000 per
  UAE national required (S11). No 2026 amount is stated for this band.

Minimum wage and counting (S10): AED 6,000 per month effective 1 January
2026 for new, renewed or amended UAE-national permits; existing staff by
30 June 2026; "disqualifying citizens whose salaries remain unadjusted
from contributing to Emiratisation targets" from 1 July 2026.

Nafis: "extended until 2040" (S9, S11). Nafis amounts were not read.

GCC nationals are not counted towards the quota (S12).

Compare with packages/engine/src/rules/emiratisation-pack.ts:
- bandLargeMinHeadcount 50, bandMidMinHeadcount 20: match.
- largeCheckpoints "06-30,12-31": 06-30 confirmed; 12-31 is not stated.
- midCheckpoints 12-31: not stated (convention).
- largeTargetBps_2026-12-31 = 1000: matches "10 per cent by end 2026".
- largeTargetBps_2025-12-31 = 800 (derived): not stated officially.
- largeTargetBps_2026-06-30 unsourced: official gives a 1% growth step,
  not an absolute rate; the base rate is not stated. Stay unsourced.
- midRequired_2025-12-31 = 2: matches (1 + 1).
- midRequired_2026-12-31 unsourced: S11 now says "maintain the total",
  i.e. no extra hire, so the required count stays at 2. Can be set.
- finePerPostPerYear_2026 "unresolved 9,000 or 10,000": DIFFERENCE. The
  official figure for 50+ staff is AED 10,000 a month, AED 120,000 a year
  per post, from 1 July 2026 (S8). It applies from 1 July, so a half-year
  of 2026 may be 6 months; the pages do not state how H1 shortfall is
  charged beyond "starting from 1 July 2026".
- finePerPostPerYear_2025 = 108,000: official only for the 20 to 49 band
  (S11). The 2025 figure for 50+ was not read on an opened page.
- minWageFils 600000 and counting from 2026-07-01: match (S10).
Safe wording: "MOHRE: 1% growth by 30 June and 1% by year end for 50+
staff; AED 10,000 per month per unfilled post from 1 July 2026." Do not
state a 31 December check date or any 20 to 49 amount for 2026.

## 8. GCC nationals: gratuity and pension

Why the engine says UNSOURCED: gratuity.ts GCC_MESSAGE and
gratuity-pack.ts `gccNationalGratuity` (null, unsourced) carry no source,
because no fetched text gave an amount.

What the official texts say:
- DL 33 Art 51(1) (S1): "The national Worker is entitled to an
  end-of-service gratuity ... in accordance with the legislation
  regulating pensions and social security". Art 51(2) covers "the foreign
  full-time Worker". The word GCC does not occur in DL 33 (S1). ER Art
  6(1)(i) (S2) only creates a "National Work Permit/Citizens of the GCC".
  So DL 33 does not say which limb a GCC citizen falls under.
- DL 57/2023 (S15) Art 1: "Insured: Every national person who works for
  an Employer ..." and "National: Anyone who holds the nationality of the
  State". GCC citizens are not insured under it (no GCC text found in the
  whole document).
- GPSSA GCC page (S13), updated 08/04/2025:
  > The employers in the UAE are liable to mandatory subscriptions for
  > their GCC employees according to the social security law in their home
  > countries ... provided that the same may not exceed the subscription
  > share designated for the employers to UAE nationals ... and the GCC
  > employees assume the contribution variances if any.
  > Employers are obligated to pay the end-of-service gratuity for their
  > GCC employees in accordance to the civil service regulations or
  > applicable labor law for the periods of service prior to the
  > application of the insurance protection extension system ...
  > ... insured individuals or contributors are GCC nationals working in
  > the UAE and are subject to the pension and retirement conditions, as
  > well as to security benefits upon their end-of-service applicable to
  > their home country.
  The page carries per-country rate tables (for example Saudi 9% + 9%,
  Bahrain private sector 15% employer + 7% employee from January 2026,
  Oman 11% + 7.5%, Qatar 14% + 7%, Kuwait 11% + 7.5% (+2.5%)).
- u.ae (S12, updated 15 Oct 2026): GCC citizens "shall be treated equally
  to UAE nationals" in Ministry procedures; contributions follow home
  rules; "GCC nationals are not counted towards those quota".
- GPSSA news (S14): late payment penalty for GCC contributions started 1
  July 2025: due on the first day of the next month, grace to the 15th,
  then 0.1% of the outstanding amount per day (the headline says "1%").
  The headline and body differ; do not quote a rate from it.

Conclusion: PARTLY. An official rule exists: for service under the
extension system, no UAE-law gratuity is the rule; the employer registers
and pays home-country contributions. It is not a formula the engine can
compute: the date a given employee entered the extension system, and the
"civil service regulations or applicable labor law" for earlier periods,
are not given. The honest engine message is "no UAE gratuity is computed
for GCC nationals in the extension system; enter pre-registration service
manually". The Cabinet Res 18/2007 text on the GPSSA site is Arabic only
and was not read.

Safe wording: "GCC nationals are covered by their home-country scheme via
GPSSA; the employer pays contributions there. Any gratuity applies only to
service before registration." Do not output a gratuity amount.

## 9. ILOE (involuntary loss of employment insurance)

Confirmed from the ILOE pool site (S16, Dubai Insurance operator), the
decree-law (S18) and MOHRE (S17):
- Category A: basic salary AED 16,000 or below, "5 AED+ VAT/MONTH",
  benefit up to AED 10,000 a month. Category B: above 16,000, "10 AED+VAT/
  Month", up to AED 20,000. Policy "available for 1 year or 2 years" (S16).
  MOHRE (S17): AED 5 a month (AED 60 a year) and AED 10 (AED 120).
- Benefit 60% of the average basic salary of the last 6 months, up to 3
  consecutive months per claim, at most 12 monthly benefits over a working
  life; claims only after 12 consecutive months subscribed (S16, S18 Art 5
  and 6).
- Exempt: investors who own and manage the business, domestic workers,
  temporary-contract workers, juveniles under 18, pensioners who joined a
  new employer (S16, S18 Art 3).
- Who subscribes: the insured worker. S18 Art 4 leaves process, amounts
  and penalties to Cabinet decisions (not opened). No official text read
  places the duty on the employer.
- Deadline (S17): "workers who received work permits after 1 October 2023
  to register ... within four months". Original deadline for existing
  workers ended in October 2023.
- Fine (S17): "AED400 fine" for not subscribing; AED 200 for missing
  instalments; fines are deducted "from the employee's salary or
  end-of-service benefits" and unpaid fines can block new permits.
Not confirmed: the Cabinet resolution itself; whether the four months and
AED 400 are unchanged in 2026 (the MOHRE item is dated 13 Dec 2023).
Safe wording: "New hires subscribe within four months of the work permit
(MOHRE, 2023 notice). Premium AED 5 or 10 a month plus VAT by basic salary
band. Fine AED 400 for not subscribing." Say "as of the 2023 MOHRE notice".

## 10. WPS: Ministerial Resolution 340 of 2026

Official number: "Ministerial Resolution No. (0340) of 2026 Concerning the
Wage Protection System" (S5), signed 12/05/2026, in force "as of June 1,
2026" (Art 8), repeals MR 598/2022 (Art 7). All below is CONFIRMED text.

Art 1(1): "The first day of each Gregorian month shall be designated as the
unified due date for the payment of workers' wages ... for the preceding
Gregorian month. Any payment made after such date shall be deemed a delay
in wage payment." Art 1(2): pay "through the Wage Protection System".
Art 2, the test (the engine cites "Art 2"):
> 1. An establishment shall be deemed compliant with wage payment
> obligations where, no later than the due date, it transfers no less than
> 85% of the total wages due to its workers.
> 2. A worker shall not be deemed as not having received their wage if
> they receive no less than 85% of their entitled wage value, provided
> that the difference results from established lawful deductions or
> withholdings made in accordance with the legislation in force, without
> prejudice to the worker's right to claim any amounts due thereto.
So the 85% worker limb needs the shortfall to be lawful deductions (DL 33
Art 25); it is not a free tolerance. Art 2(1) is per establishment.
Art 3 and Annex 1 (S5, S6), days after the due date: 1 monitoring; day 2
notices; day 5 new permits suspended; day 11 administrative fine under
Cabinet Res 21/2020 plus reclassification to the Third Category, "in the
event of a repeated violation within six months"; day 16 automatic labour
dispute for establishments with 25+ workers; day 21 executive instrument
(fewer than 50 workers) or collective dispute (50+), attachment, travel
ban, Public Prosecution referral for 50+ on repeat within two months.
Art 4 excludes: workers with a court-referred wage claim; absconding
report; restricted liberty; unpaid leave "provided that the Ministry is
notified"; seafarers; foreign-paid foreign workers; mission permits of
3 months or less; and certain employers (fishing boats, taxis, banks,
places of worship).
Art 5(3) is printed blank in the PDF (a defect in the source copy).

Not in the resolution: a grace period beyond day 1 (there is none stated;
Annex 1 steps start on day 1 and 2), the fine amount (in Cabinet Res
21/2020, not opened), and any WPS registration deadline.
Safe wording: "Wages for the month are due on the 1st of the next month;
MOHRE counts at least 85% paid by then as compliant (Res 340/2026 Art 2)."
Engine reference "Resolution 340/2026 Art 2" is correct.

## 11. Unpaid sick leave and misconduct; discipline

DL 33 Art 31(4) (S1): "The sick leave shall not be paid if the illness is
a result from the Worker's misconduct, in accordance with the cases
specified in the Executive Regulation".

ER Art 20 (S2):
> 1. The worker shall not be entitled to a sick leave in the following
> circumstance: a. If the illness is a result of the Worker's misconduct
> such as the consumption of alcohols or use of drugs. b. If the worker
> violates the special safety instructions in accordance with the enforced
> legislation in the State, such as the instructions in relation with
> crisis and disasters or roads and traffic regulations or any safety
> procedures and controls determined in the establishment's regulations
> which the worker confirmed is awareness, understanding and commitment to
> it.
> 2. For the application of what is stipulated in clause (a) of this
> article, a report from the concerned authorities in the State is
> required to prove hat the sickness is a result of the worker's
> misconduct.
So an authority report is required for the alcohol/drugs limb (a). No
report is required by the text for limb (b), but the worker must have
confirmed awareness of the safety rule. The text does not say who obtains
the report. Art 31(1): the worker must tell the employer within three
business days and give a medical report.

Discipline, if a misconduct case is opened (S1, S2):
- Art 39(1) sanctions: written caution, written warning, wage deduction up
  to five days a month, suspension up to 14 days unpaid, loss of raise (1
  year), loss of promotion (2 years), dismissal with gratuity kept.
- Art 40(1): suspension for an investigation "not exceeding thirty (30)
  days ... with a suspension of half the wage"; if the investigation ends
  with no violation or a warning, the withheld wage is paid back.
- Art 41(2): one sanction per violation. Art 44: dismissal without notice
  needs "a written investigation" and a written, reasoned decision.
- ER Art 24(3): written notice of the allegation, hearing documented in a
  report in the personal file, written notice of the sanction. ER Art
  24(4): no accusation for a violation discovered "for more than (30)
  thirty days", and no sanction "if more than (60) days lapsed" after the
  investigation is complete.

Status: CONFIRMED. Safe wording: "Sick leave caused by misconduct is not
paid (Art 31(4)); for alcohol or drugs a report from the concerned
authorities is required (ER Art 20(2))." Do not say who must file it.

## 12. Cost of hire

DL 33 Art 6(4) (S1, S3):
> The Employer is prohibited from charging the Worker the fees and costs of
> recruitment and employment or collecting them from him, whether directly
> or indirectly.
Art 6(3): recruitment or mediation needs a Ministry licence. Art 13 (S1):
the Employer must "Bear the costs of medical care", "Bear the expenses of
insurances, subscriptions and guarantees determined by the legislation in
force", and bear the return-travel cost unless the worker joined another
employer or the end is due to the worker (13(12)). Art 9(3): on a move
during probation the new employer compensates the old one for recruitment
costs "unless agreed otherwise". ER Art 9 (agencies) as read has only
licence conditions and no fee rule.

Status: CONFIRMED. Safe wording: "Recruitment and employment fees may not
be charged to the worker, directly or indirectly (Art 6(4))." Do not list
which visa or permit fees count: the texts do not itemise them.

## 13. Resignation by e-mail

DL 33 Art 43(1) (S1): "Either party to the employment contract may
terminate the contract for any legitimate reason, provided that the other
party is notified in writing, and commits to work within the warning
period agreed upon in the contract". Art 9(1),(3),(4): written notice in
probation. Art 42(1) via S27: a mutual end "in writing".
Nothing in DL 33 or the ER defines "in writing" or says that e-mail or an
electronic message is or is not enough. The only "electronic" in the ER is
Art 5(1)(a) (remote work) and, in DL 33 Art 13, record keeping; Art 8(2)
lets the worker prove contract rights "by all means of evidence" (a
proof rule, not a form rule for notice). Searched DL 33, ER, S3, S27 for
"electronic", "e-mail", "written".

Status: UNCONFIRMED whether e-mail satisfies "in writing". Safe wording:
"The law requires notice in writing (Art 43(1)); it does not say whether
e-mail counts." Do not state that e-mail resignation is valid or invalid;
let the client decide and keep the message and an acknowledgement.

## Sources opened

Each entry: id, what it is, URL (long URLs are wrapped; join the lines
with no space). All retrieved 2026-11-30.

```
S1  DL 33/2021, English PDF (46 pp)
    https://uaelegislation.gov.ae/en/legislations/1541/download
S2  Cabinet Res 1/2022, Executive Regulation, English PDF
    https://uaelegislation.gov.ae/en/legislations/1547/download
S3  MOHRE consolidated DL 33 "and its amendments" PDF
    https://mohre.gov.ae/assets/download/8cd7cf08/Federal%20Decree-Law%
    20No.%2033%20of%202021%20Regarding%20the%20Regulation%20of%20
    Employment%20Relationship%20and%20its%20amendments.pdf.aspx
S4  Federal Decree-Law 45/2021 (PDPL), English PDF
    https://uaelegislation.gov.ae/en/legislations/1972/download
S5  MOHRE Ministerial Resolution 0340 of 2026, PDF
    https://www.mohre.gov.ae/assets/download/9e530b2e/Ministerial%20
    Resolution%20No.%200340%20of%202026.pdf.aspx
S6  u.ae, payment of wages
    https://u.ae/en/information-and-services/jobs/Sector-of-employment/
    employment-in-the-private-sector/payment-of-wages
S7  MOHRE, Emiratisation targets
    https://mohre.gov.ae/en/guidance-and-awareness-portal-new/
    emiratisation-targets
S8  MOHRE news 22 Jun 2026
    https://www.mohre.gov.ae/en/media-center/news/22/6/2026/mohre-30-june-
    final-deadline-for-achieving-private-sector-emiratisation-targets-for-
    the-first-half
S9  MOHRE news 7 May 2026
    https://www.mohre.gov.ae/en/media-center/news/7/5/2026/mohre-30-june-
    deadline-for-achieving-emiratisation-targets-for-first-half-of-2026
S10 MOHRE news 31 Dec 2025, minimum wage AED 6,000
    https://www.mohre.gov.ae/en/media-center/news/31/12/2025/mohre-raises-
    minimum-wage-for-emiratis-in-the-private-sector-to-aed-6000-per-month-
    effective-1
S11 u.ae, employing Emiratis in the private sector (updated 24 Nov 2026)
    https://u.ae/en/information-and-services/jobs/Sector-of-employment/
    employment-in-the-private-sector/emiratis-employment-in-private-sector
S12 u.ae, GCC nationals in the private sector (updated 15 Oct 2026)
    https://u.ae/en/information-and-services/jobs/Sector-of-employment/
    employment-in-the-private-sector/gcc-nationals-working-in-the-private-
    sector
S13 GPSSA, GCC overview (updated 08/04/2025)
    https://www.gpssa.gov.ae/pages/en/services/gcc-overview
S14 GPSSA news, GCC late-payment penalties (7 Jul 2025)
    https://gpssa.gov.ae/pages/en/media-center/news/gpssa-enforces-late-
    payment-penalties-gcc-employees-starting-july-2025
S15 Federal Decree-Law 57/2023 pensions, English PDF
    https://uaelegislation.gov.ae/en/legislations/2254/download
S16 ILOE pool site
    https://www.iloe.ae/
S17 MOHRE news 13 Dec 2023, ILOE fines
    https://mohre.gov.ae/en/media-center/news/13/12/2023/fines-to-be-
    imposed-on-workers-who-fail-to-comply-with-the-unemployment-insurance-
    scheme
S18 Decree-Law 13/2022 (unemployment insurance), PDF on iloe.ae
    https://www.iloe.ae/pdf/Federal%20Decree-Law%20No.%20(13)%20of%202022%
    20Concerning%20Unemployment%20Insurance%20Scheme.pdf
S19 ICP, cancellation of residency permits (page dated 11 Dec 2024)
    https://icp.gov.ae/en/services-details/?serviceid=64afe3c1035448005bd52e68
S20 ICP, issuing residency permit (search excerpt only, not opened)
    https://icp.gov.ae/en/services-details/?serviceid=64afe3c1035448005bd52e64
S21 MOHRE, cancellation of work permits and contracts
    https://www.mohre.gov.ae/en/services/cancellation-of-work-permits-and-
    employment-contracts-2022
S22 MOHRE, issuance/renewal of employment contracts
    https://www.mohre.gov.ae/en/services/issuancerenewal-of-employment-
    contracts-2022
S23 MOHRE, transfer work permit
    https://www.mohre.gov.ae/en/services/transfer-work-permit-2022
S24 MOHRE, part-time work permit
    https://www.mohre.gov.ae/en/services/part-time-work-permit-2022
S25 MOHRE Ministerial Decree 46/2022 (PDF hosted on assets.u.ae)
    https://assets.u.ae/api/public/content/648865a079b942039357bbc69a8523e8
    ?v=6ce4da49
S26 u.ae, work permits (updated 19 Oct 2026)
    https://u.ae/en/information-and-services/jobs/Sector-of-employment/
    employment-in-the-private-sector/work-permits
S27 u.ae, terminating employment contracts (updated 12 Aug 2026)
    https://u.ae/en/information-and-services/jobs/Sector-of-employment/
    employment-in-the-private-sector/terminating-employment-contracts
S28 MOHRE, Wages Protection System guidance page
    https://www.mohre.gov.ae/en/guidance-and-awareness-portal-new/wages-
    protection-system
S29 u.ae, data protection laws (updated 04 Dec 2025)
    https://u.ae/en/about-the-uae/digital-uae/data/data-protection-laws
S29b u.ae, Emirates ID (search excerpt only, not opened)
    https://u.ae/en/information-and-services/visa-and-emirates-id/
    emirates-id
```

Search excerpts used only as pointers, not as confirmation: ICP
services guide 2024 (entry permit for work valid 60 days) at
https://icp.gov.ae/wp-content/themes/ica_v3/assets/images/
servicesGuideEN2024.pdf, and the u.ae residence-visa general provisions
page (grace "up to 6 months"). Not opened: Cabinet Res 21/2020 (fines),
Cabinet Res 18/2007 and 72/5 of 2007 (Arabic), MR 47/2022, the ILOE Cabinet
resolution, any PDPL executive regulation.
