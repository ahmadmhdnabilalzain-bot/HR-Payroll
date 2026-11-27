# Rule and arithmetic review, demo on branch `release` (4df6771)

Date: 2026-11-27. Read-only review of the demo's UAE payroll rules, the
wording on screen, the headline arithmetic and the new features. It is
not legal advice. Every "confirmed" below means "matches the text I
read", not "the regulator accepts it".

## How this was checked

- I read the official English text of Federal Decree-Law 33 of 2021
  myself (uaelegislation.gov.ae, legislation 1541, 46-page PDF):
  Articles 9, 19, 25, 28, 29, 30, 31, 32, 43, 51 and 53. I could not tell
  whether that PDF is the consolidated as-amended text.
  https://uaelegislation.gov.ae/en/legislations/1541/download
- I read the official u.ae "Types of leaves" page (updated 14 Oct 2026):
  https://u.ae/en/information-and-services/jobs/Sector-of-employment/employment-in-the-private-sector/Types-of-leaves
- I did NOT read the Executive Regulation (Cabinet Resolution 1 of 2022)
  myself. Points that rest on it (half of annual leave carried over,
  Ramadan hours, leave paid on basic at exit) are marked "per the repo
  note" (docs/research/2026-11-26-labour-law-primary.md), or cite u.ae
  where u.ae covers them.
- Arithmetic: recomputed with throwaway scripts that call
  `buildDemoCompany()` and the feature functions in packages/demo-data
  (scripts deleted afterwards). Unit tests: packages/engine 584 of 584
  passed; packages/demo-data 481 of 481 passed.

## Corrections to the review brief (say these to the owner first)

1. The gratuity minimum is ONE year of continuous service, not two
   (Art 51(2) and 51(3)). The demo and the engine already say one year
   (`apps/web/src/demo/data/run-rules.ts:13`,
   `apps/web/src/setup/rules/words.ts:9`, engine `minServiceYears: 1`).
   "Two years" in the law is the cap: the gratuity may not exceed two
   years' wage (Art 51(6)). Do not say "two years minimum" in the room.
2. The law (Art 29(1)(a)) and u.ae say "30 days", not "30 calendar
   days". Neither says calendar or working days. See finding W2.
3. The 8% is the agency fee (8% of the first year's basic). The staff
   referral bonus is a flat amount by grade band (AED 2,500 up to grade
   5, AED 5,000 above). Both are payable after the hire's first 90 days.

## 1. Rules and on-screen wording: confirmed against the text I read

| Rule | Demo says | Source text | Result |
|---|---|---|---|
| Gratuity minimum | one full year | Art 51(2), 51(3) | OK |
| Gratuity tiers | 21 days basic per year for years 1 to 5, 30 days after | Art 51(2)(a)(b) | OK |
| Gratuity base | last basic wage, no allowances | Art 51(2), 51(5) | OK |
| Part year | pro rata | Art 51(3) | OK (pack labels it secondary; the law says it outright) |
| Unpaid absence | not counted as service | Art 51(4) | OK |
| Cap | two years' wage, measured on basic; "the law does not say which wage" | Art 51(6) | OK and honest |
| Nationals | pension law, not Labour Law gratuity | Art 51(1) | OK |
| Annual leave | 30 days after a year; 2 days a month from 6 months to a year | Art 29(1); u.ae | OK (see W2 on the unit) |
| Leave pay at exit | on basic salary | u.ae page; ER 19(2) per repo note | OK |
| Sick leave | 90 days a year after probation: 15 full, 30 half, rest unpaid; none paid in probation | Art 31(2), 31(3); u.ae | OK |
| Maternity | 60 days: 45 full, 15 half; up to 45 more unpaid | Art 30(1), 30(2); u.ae | OK |
| Overtime | basic hourly plus at least 25% (125%) | Art 19(2) | OK |
| Night overtime | 10 pm to 4 am, basic plus at least 50% (150%); shift workers excluded | Art 19(3) | OK |
| Overtime limits | 2 hours a day (flagged, still paid); 144 hours in 3 weeks | Art 19(1) | OK |
| Rest day / holiday work | engine: a day's wage plus 50% of the day's BASIC wage | Art 19(4), 28(2) | Engine OK; wording see W6 |
| Deductions | all together at most half the wage | Art 25(2) | OK |
| Deduction sub-caps | overpayment 20%, violation 5%, court debt a quarter, damage 5 days a month, loan only with written consent | Art 25(1)(a)(b)(f)(g)(h) | OK |
| Probation | at most 6 months; employer gives 14 days' written notice; worker moving to another UAE employer gives one month; leaving the UAE, 14 days | Art 9(1), 9(3), 9(4) | OK |
| Notice | 30 to 90 days; may be waived or reduced by agreement; one unpaid day a week to job-hunt when the employer ends it | Art 43(1), 43(2), 43(5) | OK |
| Final settlement | within 14 days | Art 53 | OK on the 14 days; trigger see W3 |
| Parental leave | not stated on screen | Art 32(1)(b): 5 working days within 6 months of birth; u.ae | Nothing wrong; nothing shown |
| Bereavement | only "Compassionate leave" named (`wpe-policies.ts:72`) | Art 32(1)(a): 5 days spouse, 3 days other close relatives; u.ae | Nothing wrong; nothing shown |
| SIF layout | EDR per person, EVP per person, one SCR; SCR total = sum of EDR fixed + variable | repo note from two bank guides | Internally consistent (see section 2); layout itself UNVERIFIED |
| WPS screen claims | validator closes with "Layout matches two bank guides. Not confirmed by MOHRE or a bank test." (`packages/wps/src/report.ts:4`) | n/a | Good wording |

## 2. Arithmetic: headline figures recomputed

All reproduce exactly from `buildDemoCompany()`:

| Figure | Recomputed | Check |
|---|---|---|
| October gross | 938,680.94 | sum of 31 slips |
| October deductions | 4,950.00 | one loan, capped (below) |
| October net | 933,730.94 | gross less deductions |
| Salary file total | 908,430.94 | net less held 25,300.00 (one person, no IBAN) |
| SCR line | `SCR,...,102026,30,908430.94,AED,...` | 30 EDRs; every EDR fixed + variable equals that person's net (30 of 30); every EVP sums to its EDR variable (30 of 30) |
| September net | 953,400.00 | `payTrend` |
| Oct vs Sep | -19,669.06 | 933,730.94 - 953,400.00 |
| Leaver gratuity | 173,928.08 | service 10 Mar 2019 to 15 Oct 2026 = 7 years 220 days; 5 x 21 = 105 days + 2 x 30 = 60 + 30 x 220/365 = 18.08; total 183.08 days x 28,500/30 = 173,928.08; cap 684,000 not reached |
| Unused leave | 17,774.19 | 30 x (9 + 15/31)/12 = 23.71 accrued, less 5 taken = 18.71 days x 950.00 |
| Settlement so far | 191,702.27 | 173,928.08 + 17,774.19 (notice pay, deductions, other dues shown as not worked out) |

Payslip spot checks (all 31 slips: earning lines add to gross, deduction
lines add to total deductions, net = gross - deductions):

| Person (case) | Check |
|---|---|
| emp-005, 3 unpaid days | 8,000 x 28/31 = 7,225.81; housing 2,890.32; transport 903.23; gross 11,019.36 |
| emp-007, loan over cap | wage 9,900.00; cap 4,950.00; loan asked 6,000.00, taken 4,950.00, 1,050.00 deferred; net 4,950.00 |
| emp-009, joined 5 Oct, 1 unpaid day | 4,500 x 26/31 = 3,774.19; gross 5,787.10 |
| emp-014, leaver 15 Oct | 28,500 x 15/31 = 13,790.32; gross 20,758.07 |
| emp-017, overtime 6 h | 8,000/30/8 = 33.33 an hour x 1.25 x 6 = 250.00 |
| emp-030, night overtime 2.5 h | 36,250/30/8 x 1.5 x 2.5 = 566.41 |

Fils rounding: each line is rounded once to the fils and gross is the
sum of rounded lines, so a slip can sit one fils above the unrounded
whole (emp-005 11,019.36 against 12,200 x 28/31 = 11,019.35; emp-014
20,758.07 against 20,758.06). That is a normal method, but the rules
screen says "Amounts are rounded once, at the end" (W5).

## 3. New features: the maths

| Feature | Recomputed | Labelled as demo terms? |
|---|---|---|
| Bonus run | 11 people; each bonus = monthly basic x 15% (rating 5) or 10% (rating 4), checked row by row; total 19,762.50; no deductions | Yes: "Sample scheme", "SAMPLE rates" (`wpe-bonus.ts` BONUS_BASIS) |
| Commission | 5 statements; band sales add up to sales booked; band rates 0 / 1.5 / 3 / 4.5%; commission 10,605.00; clawback 150.00 (6,000 and 4,000 of cancelled sales at 1.5%); net 10,455.00 | Yes: "Sample plan ... sample figures, not from a sales system" |
| Hiring budget | first year 1,395,284.67 = 81,909.67 + 506,400 + 262,775 + 274,200 + 270,000; committed 340,659.67 = 81,909.67 + 258,750; offered 759,600.00 = 489,600 + 270,000; left 295,025.00 = first year - committed - offered | Basis says visa, medical, insurance, gratuity and pension are not included. Good |
| Sandbox | housing +5% for G4: 2 people, +500.00; transport top-up 300 for everyone: 31 people, gross +9,067.74 (part months pro rata), net +8,917.74 (the capped loan of emp-007 takes 150.00 more once the wage rises, which is correct under Art 25); overtime 30%/60%: 2 people, +47.76. All before + delta = after | "A sandbox: nothing here changes the October run". The overtime choices offered never go below 25% / 50% |
| Referrals and agencies | agency fees = basic x 12 x 8%, checked (6,240.00; 25,920.00; 14,400.00); referral bonus 2,500 / 5,000 by grade; ready 13,740.00 = 6,240 + 2,500 + 5,000; not yet 35,920.00 | Yes: "Demo terms, our own policy and not a rule of law" (`wpe-referrals.ts` REFERRAL_TERMS) |

## 4. Wrong or at risk (fix or prepare an answer)

W1. ILOE "Since" dates before the scheme existed.
`packages/demo-data/src/wpe-safety.ts:268` and `:271` set the ILOE
"Subscribed, since" date to each person's joining date, so long-serving
staff show "Since" a 2012 to 2022 date. The unemployment insurance
scheme came into effect on 1 January 2023 (MOHRE news, search snippet
only; page not read in full):
https://mohre.gov.ae/en/media-center/news/15/11/2023/over-66-million-subscribe-to-unemployment-insurance-scheme
Corrected: show the later of the joining date and 1 January 2023, or
"Subscribed" with no date until subscriptions are loaded. The date does
render: the Note column of the ILOE list shows `display.note`
(`apps/web/src/people/safety/Iloe.tsx:35`).

W2. Annual leave unit contradicts itself.
`packages/demo-data/src/wpe-policies.ts:56-57` (Leave policy 2.1):
"earns annual leave in calendar days ... Weekends and public holidays
inside the dates are not counted." Not counting weekends is working
days, not calendar days. `apps/web/src/setup/rules/words.ts:118-119` says
"The leave form counts working days." The law says only "thirty days"
(Art 29(1)(a)), and Art 29(7) counts rest days that fall inside a leave
as leave unless the contract or company rules are more beneficial
(u.ae: "Public holidays or agreed leave days that fall within the
annual leave period are considered part of the annual leave, unless
the employment contract or company policies provide more favourable
terms"). Corrected policy text: "This sample policy counts annual
leave in working days: weekends and public holidays inside the dates
are not taken from the balance. That is more generous than the law's
default, where rest days inside a leave count as leave (Decree-Law
33/2021 Art 29(7), as we read it)." Sources: Art 29 (PDF above); u.ae
Types of leaves (above).

W3. Article 53 marked "official" with our own trigger inside it.
`apps/web/src/demo/data/pay.ts:183-186`: "A final settlement is paid
within 14 days after the last working day", status "official",
citation Art 53. The text says "within fourteen (14) days as of the
date of the end of the contract". The engine pack itself labels "last
working date" a reading (`empSettlementTrigger`, convention). The words
on `apps/web/src/setup/rules/words.ts:155-156` already say "Our reading: the 14 days run from
the last working day." Corrected: "Within 14 days of the end of the
contract (Art 53). We count from the last working day: our reading."
and show the trigger as a convention.

W4. Sick leave policy weaker than the law on the medical report.
`packages/demo-data/src/wpe-policies.ts:67-69` (Leave policy 3.2, quoted
in demo step I): "For more than two days in a row, add a medical
certificate". Art 31(1): the worker informs the employer within three
business days "and submit[s] a medical report on his condition issued
by the Medical Authority"; u.ae says the same. Corrected: "Tell your
manager on the first morning. Within three working days, add a medical
report from a licensed medical authority (Decree-Law 33/2021 Art 31(1),
as we read it)." Since the scripted demo quotes this sentence, fix it
before the demo or skip step I.

W5. Rounding wording.
`apps/web/src/setup/rules/words.ts:35` ("Amounts are rounded once, at
the end") and `apps/web/src/demo/data/run-rules.ts:38` roundingMode ("Rounded
once, at the end") are true for gratuity, but on a payslip each line is
rounded once and gross is the sum of rounded lines (section 2).
Corrected for the payroll rule: "Each line is rounded once, to the
fils; totals add the rounded lines."

W6. Rest-day and holiday wording drops "basic".
`apps/web/src/setup/rules/words.ts:52-55` (restDayUpliftBps, holidayUpliftBps):
"earns a day's wage plus at least 50%". Art 19(4) and 28(2): "plus an
increase not less than fifty percent (50%) of the basic wage for that
day". The engine already uses 50% of basic
(`packages/engine/src/payroll/variable.ts:94-118`, restLine). Corrected: "a
day's wage plus at least 50% of the day's basic wage."

W7. Click script: "payable after probation".
`docs/demo/2026-11-27-click-script.md:432`: "what becomes payable after
probation". The demo terms say after the first 90 days; UAE probation
can run to six months (Art 9(1)). Corrected: "what becomes payable after
the hire's first 90 days (our demo terms)".

W8. Prepare an answer: a 50% loan deduction against the WPS 85% test.
emp-007's slip takes 4,950.00 of a 9,900.00 wage (Art 25(2), correct),
and the salary file shows fixed 1,550.00 against a basic of 6,500.00.
Secondary sources on Ministerial Resolution 340 of 2026 say WPS now
counts a worker as paid when 85% of the wage due is paid, which "narrows
lawful deductions to 15%" in practice. UNVERIFIED (no official text
read): https://mpelitesconsulting.com/updates/wps-salary-first-of-month
The client's HR manager may ask whether this slip will be flagged. Answer:
"The law's cap is half the wage; WPS may still flag a person paid below
85%. We would confirm with MOHRE and the WPS agent how approved loan
deductions are treated." Optionally lower the demo loan, or add that
note to the slip.

W9. Small presentation points (low risk).
- `packages/demo-data/src/explain.ts:34-37` presents the 50% overall cap
  as "secondary-sourced, as we read it", while the rules screen cites
  Art 25 as law. The cap is verbatim in Art 25(2). Harmless
  under-claim, but the two screens disagree.
- `apps/web/src/i18n/en/payrun.ts:139` "Ready to upload to {bank}." and
  `apps/web/src/i18n/en/reports.ts:56` "Ready to upload" are fine as
  workflow states, but keep the validator's closing line ("Not
  confirmed by MOHRE or a bank test") next to them; the client's IT
  manager will read "ready" as "the bank will accept it".
- `packages/demo-data/src/leave.ts:22`: leave is credited monthly from
  the first month. The law gives 2 days a month only after six months
  in the first year (Art 29(1)(b)). Allowed as a more generous company
  policy, but the screen should say it is the company's policy.
- `wpe-policies.ts` probation 2.2 "extended once": Art 9(2) says a
  worker may not be put on probation more than once with one employer.
  An extension inside six months is not barred by the text I read, but
  "extended once" invites the question. UNVERIFIED either way.
- `packages/demo-data/src/wpe-safety.ts:249` says "Nobody at the bank
  falls in one of them": the exemption list also includes investors,
  temporary contract workers and pensioners who took a new job (MOHRE
  search snippet). Fine for the fictional roster; do not repeat it as a
  fact about the real client.

## 5. Statements that could sound like legal advice or regulator acceptance

Searched the web app, demo data and the WPS package for "compliant",
"certified", "guaranteed", "approved by", "accepted by", "legally",
"MOHRE ready" and similar. None found in user-facing copy; the demo
hedges with "as we read it" throughout, and the click script tells the
presenter never to say "compliant", "certified", "guaranteed" or
"approved by" (`docs/demo/2026-11-27-click-script.md:17-18`). What
remains:

- "Ready to upload to {bank}" / "Ready to upload" (W9).
- Rules shown with status "official" carry the article number. That is
  a statement that the law says so. Correct in every case checked
  except W3 (Art 53 with our own trigger).
- `apps/web/src/setup/rules/words.ts:158` "The salary for a month is due
  on the 1st of the next month." (and `packages/demo-data/src/calendar.ts:24`
  "As we read the rules, wages are due by the 1st of the next month").
  The pack marks it secondary; secondary sources agree on the 1st
  (Resolution 340 of 2026, in force 1 June 2026) but disagree on any
  grace period (one says up to 10 days, another says none). The
  calendar.ts wording hedges; the words.ts sentence states it flat.
  Suggest adding "as we read it" there too.
  https://eiglaw.com/uae-tightens-wage-protection-system-rules-from-june-2026/
- Names: the screens use "WPS", "salary file (WPS)", "WPS employer id"
  and "MOHRE"; the Labour Law is cited as "Federal Decree-Law 33 of
  2021" or "Decree-Law 33/2021". All correct as names. The ministry's
  own short form is "MoHRE"; "MOHRE" is a common and acceptable
  variant.
- `empSummaryDismissalNoticeDays` / `empWorkerExitWithoutNoticeDays`
  already say "Take advice before relying on it". Good.

## 6. UNVERIFIED (I could not confirm from an official source)

- WPS Resolution 340 of 2026: due on the 1st, grace period, 85% test,
  penalty steps. Secondary only, and the sources conflict on grace.
- SIF layout (field order, file name pattern, EVP fields). I checked
  only that the file is internally consistent. The repo's own source
  is two bank guides; no MOHRE or Central Bank text was read.
- Whether housing and other allowances belong in the EDR variable
  component (the demo puts basic in fixed, allowances in variable).
  Banks differ; confirm with the client's bank.
- Holiday list (`packages/demo-data/src/wpd-templates.ts:273-282`):
  labelled sample and "expected dates". I could not read the full u.ae
  holiday list, so I do not assert anything is missing or wrong. Note
  that 2026 dates already past are no longer "expected".
- GPSSA rates and the pension for UAE nationals: not reviewed. The demo
  shows the pension as "Not computed" everywhere, which avoids a wrong
  figure but will be asked about.
- Executive Regulation points (carry-over half, Ramadan two hours, leave
  pay on basic at exit): taken from the repo note; u.ae confirms leave
  pay on basic.
- Whether the fetched Decree-Law PDF includes later amendments. None of
  the articles above is known to me to have changed, but I did not
  check the amendment decrees.
