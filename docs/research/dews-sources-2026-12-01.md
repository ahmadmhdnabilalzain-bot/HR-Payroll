# DEWS values: official source check (retrieved 1 Dec 2026)

Retrieved 2026-12-01. Every DEWS value the engine uses is listed below
with its article, the quoted text and its status. "As we read it": the
product shows these as our reading of the DIFC Employment Law. No
authority has checked them, and nothing here claims acceptance or
compliance.

## Sources read

| Ref | Official page | What it holds |
|---|---|---|
| S1 | https://assets.difc.com/v1/media/edge/images/dubaiintern0078-difcexperie96c5-production-3253/media/project/difcexperiences/difc/difcwebsite/documents/laws--regulations/employment-law.pdf | Employment Law, DIFC Law No. 2 of 2019, Consolidated Version 5 (July 2025). Text read on 1 Dec 2026: Art 19(1), 65, 66, Definitions (Qualifying Scheme Commencement Date). This is the source for every value. |
| S2 | https://www.difc.com/business/laws-and-regulations/legal-database/difc-laws/employment-law-difc-law-no-2-of-2019 | Index page for the law. Shows enactment and commencement dates and amendment laws. Carries no article text, so no value is taken from it. |
| S3 | https://www.difc.com/business/qualifying-schemes | DEWS page. Describes DEWS in general terms. Carries no rate, floor, due day or top-up figure, so no value is taken from it. |

The DEWS Employer Executive Guide (guidance, not law) was not used for
any value.

## Value table

Status key: CONFIRMED = quoted from S1; UNCONFIRMED = not found on an
official page, so the engine never uses a number and shows Not computed.

| Engine key | Value | Article | Quoted text (S1) | Status |
|---|---|---|---|---|
| dewsFirstTierBps | 5.83% (583 bps) | 66(7)(a) | "five point eight three percent (5.83%) of an Employee's Monthly Basic Wage for the first five (5) years of an Employee's service, inclusive of any period of employment served prior to the Qualifying Scheme Commencement Date" | CONFIRMED |
| dewsLaterTierBps | 8.33% (833 bps) | 66(7)(b) | "eight point three three percent (8.33%) of an Employee's Monthly Basic Wage for each additional year of service" | CONFIRMED |
| dewsFirstTierYears | 5 years | 66(7)(a) | "the first five (5) years of an Employee's service" | CONFIRMED |
| dewsBasicFloorBps | 50% of Monthly Wage | 66(8)(b) | "any calculation to establish an Employee's Monthly Basic Wage shall not be less than fifty percent (50%) of the Employee's Monthly Wage" | CONFIRMED |
| dewsDailyDivisor | 365 | 66(8)(c) (and 66(3)(b)) | "the daily rate ... shall be calculated by dividing the Employee's Basic Wage by three hundred and sixty five (365)" | CONFIRMED |
| dewsDueDay | 21st of next month | 66(17) | "the twenty first (21st) day of the next calendar month" | CONFIRMED |
| dewsCommencement | 1 February 2020 | Schedule 1 (Interpretation), "Qualifying Scheme Commencement Date" (a) | "1 February 2020 for an Employee, who is not an Exempted Employee, already employed by an Employer on that date" | CONFIRMED |
| gratuityFirstDays | 21 days per year, first 5 years | 66(2)(a) | "twenty one (21) days of the Employee's Basic Wage for each year of the first five (5) years of service prior to the Qualifying Scheme Commencement Date" | CONFIRMED |
| gratuityLaterDays | 30 days per later year | 66(2)(b) | "thirty (30) days of the Employee's Basic Wage for each additional year" | CONFIRMED |
| gratuityFirstYears | 5 years | 66(2)(a) | as above | CONFIRMED |
| gratuityCapAnnualWages | 2 x Annual Wage | 66(2) | "shall not exceed an amount equal to two (2) times the Annual Wage" | CONFIRMED |
| gratuityMinYears | 1 year continuous employment | 66(1) | "completes continuous employment of at least one (1) year or more" | CONFIRMED |
| gratuityBasicFloorBps | 50% of Annual Wage | 66(3)(a) | "an Employee's Basic Wage shall not be less than fifty percent (50%) of the Employee's Annual Wage" | CONFIRMED (new key; was reusing 66(8)(b)) |
| gratuity basis date | Termination Date wage | 66(3)(c) | "all references to an Employee's Basic Wage and Annual Wage shall be to those applicable to the Employee on the Employee's Termination Date" | CONFIRMED |
| dewsNationalTopUp | UAE/GCC national top-up start date | 65(3); Schedule 1 (c) | Top-up applies where the monthly top-up is "equal to or greater than AED 1,000" (65(3)). The start is "the first day of the month following the date of enactment of the amendment law that added Article 65(3)". The enactment date was not found. | UNCONFIRMED: nationals show Not computed |
| dewsContributionCap | Any DEWS contribution cap | none found | No cap found in S1 Arts 66(7)-(8) | UNCONFIRMED: unused |

Notes on the wording:

- The 5.83% and 8.33% figures are the words "five point eight three
  percent" and "eight point three three percent" in 66(7). The earlier
  recollection of 5.33% and 12% was wrong.
- Art 66(7)(a) counts pre-2020 service in the first five years. The
  five-year day in a month splits that month's rate (66(8)(c)).
- The gratuity wage is the Termination Date wage (66(3)(c)), not a wage
  frozen at 1 February 2020.
- The 2020 commencement date is in Schedule 1 (Interpretation) of S1,
  not in Article 66. The engine's source id DIFC_EL_66_1_3 points at Article
  66(1)-(3); the register should add a Definitions source (see report).

## Not used

- Schedule 2 fines (66(17) refers to them): amounts not extracted, so
  no fine is shown.
- DEWS Plan Rules, trust deed, and DFSA rules: not read.
- Amendments after Consolidated Version 5 (July 2025): not found; the
  DIFC index lists amendments only up to Law No. 1 of 2025.
- The S1 text was read from a PDF text layer with pdftotext on 1 Dec
  2026. The article wording above is quoted from that extraction.

## Effect on the engine

- Every value used by a DEWS figure is CONFIRMED, so the default
  figures are unchanged (headline numbers do not move).
- A pack value with status "unsourced" (or no value) makes the DEWS
  contribution Not computed, with the reason in
  DEWS_UNCONFIRMED_REASON. The engine returns no amount in that case.
- Nationals remain Not computed (Art 65(3) top-up start unconfirmed).
