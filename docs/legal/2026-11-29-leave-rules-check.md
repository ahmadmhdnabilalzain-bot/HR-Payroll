# Leave rules check (29 Nov 2026)

Purpose: check the leave entitlements and pay bands the product holds
against the official English text of the Decree-Law, and say what was and
was not read. Engineering reading, not legal advice. Every rule below is
marked "verify with a lawyer". The product never says that a company's use
of it is lawful or compliant.

## What was read

- Source: Federal Decree-Law 33 of 2021 on the regulation of employment
  relationships, English text, https://uaelegislation.gov.ae/en/legislations/1541/download
  (the official legislation portal; 46 pages, fetched through the
  Firecrawl scrape connector on 29 Nov 2026 because the session's own
  fetch tool could not resolve the host). Articles 29 to 34 were read in
  full. The Executive Regulation (Cabinet Resolution 1 of 2022) was NOT
  re-read today; ER-sourced rows are carried from
  docs/research/2026-11-26-labour-law-primary.md and are marked so.
- The mohre.gov.ae copy returned "File not found" (HTTP 404) and u.ae did
  not resolve from the session: those two hosts need to be allowed in the
  session's network settings if a second official copy is wanted.
- Amendments: the downloaded text is the base decree-law text. The leave
  articles show no sign of a later amendment in the text read, but the
  portal page was not checked for amending decrees. Open.

## Rows

| Leave | Rule held | Source and quote (exact sentence) | Status |
|---|---|---|---|
| Annual | 30 days a year; 2 days a month for 6 to 12 months | Art 29(1)(a): "Thirty days for each year of his extended service." Art 29(1)(b): "Two days for each month if his service period is more than six months and less than one year." Unchanged; existing rule | MATCH, unchanged |
| Sick | 90 days a year after probation: first 15 full pay, next 30 half pay, rest unpaid; none paid in probation | Art 31(3): "After the Probation Period, the Worker may receive a sick leave of no more than (90) ninety consecutive or intermittent days per year ... a. The first fifteen (15) days with full pay. b. The following thirty (30) days with half pay. c. The following period shall be unpaid." Art 31(2): "The Worker is not entitled to a paid sick leave during the Probation Period" | MATCH, unchanged (payroll pack) |
| Sick: proof | Notify within 3 business days; medical report | Art 31(1): "within a period not exceeding three (3) business days and submit a medical report on his condition issued by the Medical Authority." | NEW rule param, official |
| Sick: misconduct | Not paid when the illness results from misconduct, "in accordance with the cases specified in the Executive Regulation" | Art 31(4). The ER cases were not re-read today | NOT built; open |
| Maternity | 60 days: 45 full pay, 15 half pay | Art 30(1): "The first forty-five (45) days with full pay. b. The following fifteen (15) days with half pay." | MATCH, unchanged |
| Maternity: unpaid extension | Up to 45 days without pay for an illness of mother or child, proven by a medical certificate | Art 30(2): "absent work without pay for a period not exceeding forty-five (45) consecutive or intermittent days ... Said illness shall be proven by a medical certificate issued by the Medical Authority" | MATCH, unchanged |
| Maternity: sick child | 30 days full pay after maternity leave, plus 30 unpaid | Art 30(4): "a leave of thirty (30) days with full pay ... she has the right to extend the leave for a period of thirty (30) days without pay." | NEW pack params; no payslip step built (open) |
| Maternity: proof | Product asks for a certificate on every request | Art 30(1) names no proof; 30(5) and 30(2) name a certificate for an early start and for the extension | CONVENTION, not law |
| Bereavement | 5 days spouse; 3 days mother, father, son, brother, sister, grandson, grandfather, grandmother; from the date of death | Art 32(1)(a): "A mourning leave of five (5) days, in the event of the death of the spouse; and Three (3) days in the event of the death of the mother, father, son, brother, sister, grandson, grandfather or grandmother, starting as of the date of death." | NEW pack params, official |
| Parental | 5 working days, either parent, within 6 months of birth | Art 32(1)(b): "Parental leave for a period of (5) five working days, for the Worker (whether the father or the mother) who has a child ... within a period of six (6) months as of the date of the child's birth." | NEW pack params, official |
| Study | 10 business days a year, enrolled at an approved institution, 2 years' service | Art 32(2): "The Worker may be granted a study leave for a period of ten (10) business days per year ... provided that the period of service with the Employer is not less than two years." Wording is "may be granted" | NEW pack params, official |
| Art 32 proof | Proof from the concerned authorities | Art 32(4): "In order to obtain the leaves referred to in this Article, a proof of the same must be provided by the Concerned Authorities." | NEW rule param, official |
| National service | Paid, full time | Art 32(3) | Listed, no days; not modelled |
| Unpaid leave | Only with the employer's approval; not counted as service | Art 33(1): "may, upon the approval of the Employer, obtain leave without pay"; 33(2): not included in the period of service | NEW pack param, official |
| Absence after leave | No wage for the days | Art 34: "shall not be entitled to his wage for the period of absence following the end of the leave." | Used only for absence after leave; unpaid unauthorised absence otherwise is a CONVENTION, not a quoted rule |
| Hajj | Not found | A search of the downloaded text for "Hajj" and "pilgrim" found nothing. Art 32(1)(c) says "Any other leaves determined by the Cabinet." | NOT FOUND; no entitlement is held. Company policy only |

## Whose rule applies

The pack is the law's minimum. A company may set its own values in a
versioned setting. The balance says "Law" or "Company policy" beside each
type, and flags a company value that is below the law's, without refusing
it (the same way the leave policy checks already warn and never block).

## Open points

- Executive Regulation text for sick leave misconduct and for proof rules
  was not re-read today.
- Whether sick days are counted in working or calendar days is not stated
  in Art 31(3); the product counts the days a person is recorded absent
  (weekends included when HR records a span). Company policy decides; a
  lawyer should confirm.
- Amending decrees were not checked.
