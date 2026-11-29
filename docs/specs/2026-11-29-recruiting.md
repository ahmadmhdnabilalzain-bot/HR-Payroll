# Deeper recruiting (spec, 29 Nov 2026)

Status: spec for the build in `apps/web/src/recruiting/`. Owner request in
LEDGER 24e ("Deeper recruiting") and the principles in 24b and 24c.
UAE law only. Fictional data. Engineering guidance, not legal advice.
Everything is a demo scene (24c) until it is backed and verified.

## 1. Goal

One place where a bank hires a person from "we need a seat" to "the joiner
checklist is open", with no retyping between steps, a person deciding at
every choice that matters, and every step on the item page with history.
It extends what exists (hiring budget, hiring requests, open positions,
candidates, offers, joiners, referrals, the request catalogue) and adds no
parallel page.

## 2. Jobs by role

| Role | Jobs this module does for them |
|---|---|
| Hiring manager | Ask for a seat tied to a budgeted position (exists: Request a hire); see the Emiratisation target on it; see the job post draft; see the pipeline for their seats (no pay, no nationality, no contact details beyond a name); get interview slots suggested; fill a scorecard; see the panel's scores with their basis; recommend shortlist, offer or decline with a reason |
| Recruiter, HR | Edit the job post built from the role profile and grade; publish it internally; run the pipeline board; add a candidate (CV file by name, contact, source); book interviews against calendars; chase feedback; record decisions and send the drafted in-app message; prepare an offer from a template; record the answer; hand off to onboarding; manage the talent pool and referrals; read analytics and export |
| Interviewer | See only the interviews they are assigned to, the CV name and the role profile; fill the scorecard; get a reminder; never see salary expectations |
| Candidate-facing steps that stay internal | Acknowledge, invitation, decline and offer messages are drafted as templated text and saved on the candidate record as "Prepared, not sent". Nothing leaves the app (no email, no SMS). A person copies the text where the bank sends mail. This is a seam, not a feature |
| GM | Signs off requisitions (exists) and offers above the band; reads Emiratisation progress and time to hire |
| IT | Sees nothing (no candidates, no pay) |
| Employee | Refers a candidate (name, role, note); sees only their own referrals and the proposal of the bonus rule |

## 3. Data

New file `packages/demo-data/src/wpr-recruiting.ts` (seed, pure, built from
the company; every pay figure from the engine and the grade table):

- Candidate profile extras per existing candidate: contact (fictional
  email and phone), CV file name, documents list (names only), source,
  salary expectation (fils), "UAE national" yes or no (see section 4),
  consent note and keep-until date, stage entry date, owner role.
- More candidates for the talent pool and for the demo of each step
  (silver medallists, a referral, an internal applicant).
- Competency library: per role, from the role profile's responsibilities
  plus three common competencies; rating scale 1 to 5 with a plain anchor
  for each point; default weights; interview stages per requisition.
- Stage rules: owner role and expected days per stage.
- Interview slots: working days and hours from the staff schedules
  (shift, leave, holiday, rest day) minus interviews already booked.
- Emiratisation target (parameter) and the data the bank must hold.
- Offer template and the band check (grade band, eight steps, from
  `budgetPackage` and `salaryBand`); probation from `calculateProbation`.

State slice `apps/web/src/demo/recruiting-state.ts` (append only, undo on
every step, who and when on each). Rules in `apps/web/src/recruiting/`.

## 4. Rules and sources

Marks: READ = read in a primary text in this repo's research notes or this
session; UNVERIFIED = not read, do not rely on it. No penalty figure is
written anywhere in the product.

- Equality and non-discrimination: Federal Decree-Law 33 of 2021, Article
  4: discrimination on race, colour, sex, religion, national or social
  origin or disability that impairs equal opportunity in obtaining a job is
  prohibited (EXCERPT ONLY: search excerpt of the official English text on
  uaelegislation.gov.ae, 29 Nov 2026; the full article was not opened).
  Build effect: no field for age, sex, religion, marital status, photo or
  health. Nationality is held for HR only, for Emiratisation reporting;
  interviewers and the hiring manager never see it, so scorecards are blind
  to it.
- Probation: DL 33/2021 Article 9: not above six months; employer's
  written notice at least 14 days before the end; once per employer
  (READ, docs/research/2026-11-26-labour-law-primary.md). The offer reads
  the engine's `calculateProbation`; the letter says "up to six months".
- Notice: Article 43: contract notice 30 to 90 days (READ, same note).
  The offer template carries a notice period field checked by the engine's
  `validateContractNotice`.
- Offer content: wage and its parts, job title, start date, probation,
  notice, place of work, reference to the contract (Article 8 of DL 33 is
  the written-contract rule: UNVERIFIED in this repo, counsel to confirm
  the exact list). The template is the bank's text, not law.
- Emiratisation (banks): the central bank's regulation on administrative
  and financial penalties for Emiratization violations (circular C 6/2025,
  in force from 14 Oct 2025; READ in full on rulebook.centralbank.ae, 29
  Nov 2026) says licensed institutions must submit staff data with
  separate reporting on UAE nationals and expatriates, split into key and
  non-key positions (Art 3), must not submit fictitious ratios, and must
  tell the central bank if a beneficiary stops working full time (Art 2).
  Build effect: per hire the bank holds nationality (UAE national or not),
  a key-position flag, and for UAE nationals the labour ministry and
  pension registration. No fine or penalty figure is copied or shown.
  Older rulebook section 4.23 (a licensing rule, READ first page only: UAE
  nationals at not less than 10 percent or one per office, registered with
  the ministry and the pension authority) may be superseded; its currency
  is UNVERIFIED. A central bank release reports a banking-sector target of
  45 percent by end 2026 (EXCERPT ONLY, centralbank.ae PDF; whether it
  binds this bank is UNVERIFIED). So the target is a SETTING HR owns (demo
  default 45 percent, labelled "the bank's own target, to confirm"); the
  requisition shows the current share beside it as a number, never a
  status word, never a fine. This overrides, for the requisition only, the
  standing "no target, rate or status" demo ruling in `compliance.ts`;
  the headcount-by-nationality page is unchanged.
- Candidate data and the personal data law: Federal Decree-Law 45 of 2021
  (READ, docs/research/2026-11-26-pdpl-primary.md): no fixed retention
  period (NOT FOUND); keep only while the purpose lasts (Art 5(7)); the
  person may ask for erasure (Art 15); a person may ask for human review of
  automated decisions (Art 18(4)). Build effect: every candidate has a
  purpose and a keep-until date; talent pool entries need a recorded
  consent line; "Remove candidate data" is a button with a reason; the
  default period (12 months after the last step, talent pool 24 months with
  consent) is a bank policy parameter, not law.
- Referral bonus: the existing demo terms (grade band, 90 days) stay a
  proposal; the screen says "Proposal only, nothing is added to pay".

## 5. Fairness rules (binding on every screen)

1. No automated rejection. No model ranks or screens. No score moves a
   candidate; a person moves a candidate and gives a reason from a list.
2. Any ordering shows its basis in words (for example "Ordered by weighted
   score: 4.1 from 3 scorecards, weights shown") and can be turned off to
   "Ordered by date applied".
3. A weighted score is arithmetic on ratings people entered; the weights
   and each rating are on the page; a missing scorecard is shown as
   missing, never as zero.
4. Sensitive attributes are not captured beyond section 4. Nationality is
   HR only. Salary expectation is HR and the GM only.
5. A decline needs a reason from a fixed list, never free text about a
   protected trait, and drafts a polite message. The reason list has no
   protected trait.

## 6. Access

- HR and GM: everything. HR manager and officer are the recruiter.
- Hiring manager: candidates on their own requisitions; no nationality,
  no salary expectation, no contact details.
- Interviewer: candidates on interviews assigned to them; name, CV name,
  role profile, scorecard; nothing else.
- IT and employee: no candidate data (employee sees own referrals only).
  Req-004 is an IT seat whose hiring manager is the IT head; the IT role
  still sees nothing in recruiting (IT none wins; HR runs that pipeline).
- Hide amounts masks every amount through `Money`. IT sees no amount.
- Hiring items never count in HR "Waiting for a decision" (stays 4) nor in
  the seeded open task counts (HR 13, GM 9): tasks come only from steps
  made in the session. Hiring has its own counter, "Hiring".

## 7. What it builds (automation first, 24b)

1. Requisitions: open positions with budget row, grade, headcount, reason,
   Emiratisation target and current share, chain from the catalogue
   (`hiring`), job post, pipeline counts; links to the existing request.
2. Job post: built from the role profile and grade (purpose, duties,
   requirements from the criteria template, pay band shown only to HR),
   HR edits, publishes internally; external posting is a seam: the button
   says "Not connected" and says what is needed.
3. Pipeline board: stages with owner role and days target, time in stage,
   drag or buttons; moving needs a person and writes history.
4. Candidate profile: contact, source, CV file, documents list, notes,
   history, consent and keep-until, decisions, messages prepared.
5. Scorecards: per stage, competencies from the role profile, 1 to 5 with
   anchors, weights, recommendation, comment; the weighted score and its
   basis; blind to nationality.
6. Scheduling: slots suggested from the interviewers' schedules and
   existing bookings; pick; in-app invite to interviewers (a note) and a
   drafted message for the candidate; reschedule; cancel.
7. Feedback collection: a reminder is created when feedback is due; one
   tap sends the in-app reminder; reminders open the item page.
8. Decisions: shortlist, offer, decline, hold, each with a reason and a
   drafted in-app message; "Prepared, not sent".
9. Offers: from the template, band check against the grade, probation and
   notice from the engine, chain via the catalogue (HR manager; GM above a
   band or outside the grade band), answer recorded.
10. Handoff: on "accepted" one tap creates the onboarding checklist (the
    joiner list exists) and the employee record draft, with probation dates
    from the engine; nothing is created without that tap.
11. Talent pool and referrals: silver medallists with consent and keep-until;
    employee referral form; bonus is a proposal.
12. Analytics and reports: time to hire, stage conversion, source
    effectiveness, Emiratisation progress, offer acceptance; PDF, CSV and
    Excel through the shared download parts; amounts masked when hidden.

## 8. Item types added

`rec-requisition`, `rec-candidate`, `rec-interview`, `rec-offer`,
`rec-reminder`: each resolved by the shared item page with history from
the audit trail; no parallel record page.

## 9. Acceptance criteria

1. Each of the 12 items in section 7 is reachable by a link and does a
   thing (no dead control); each step has an undo and an audit line.
2. A hiring manager and an interviewer cannot see nationality, salary
   expectation or contact details; IT sees no candidate; checked by test
   and in the browser.
3. Hide amounts masks offer pay, band and bonus amounts.
4. HR "Waiting for a decision" is 4 before and after any recruiting step;
   headline figures are unchanged.
5. The weighted score equals the hand sum in a unit test; the basis text
   names the weights; a missing scorecard is not a zero.
6. A slot is never offered on leave, a rest day, a holiday or over a
   booked interview (unit test).
7. An offer outside the grade band cannot be sent; one above the GM band
   adds the GM step; probation end date equals the engine's.
8. Accept then handoff creates one checklist and one record draft, once.
9. Every export (PDF, CSV, Excel) opens and matches the screen rows.
10. `pnpm lines`, `pnpm typecheck`, web vitest, demo-data tests pass; an
    e2e spec passes on port 4319; screens looked at in a browser at 1440
    and 390 wide in light and dark.

## 10. Manual steps removed (24b rule 6)

| Task | Before | After |
|---|---|---|
| Write a job post | write from scratch, 1 | prefilled from profile and grade, review, 1 |
| Find an interview time | message 3 people, 6 or more | pick a suggested slot, 1 |
| Chase feedback | remember, message each, 1 per person | auto reminder, 1 tap to send |
| Candidate messages | write each, 1 per step | templated draft, review, 1 |
| Offer | retype pay, probation, notice, route, 8 | prefilled, checked, routed, 2 |
| Onboarding | create checklist and record by hand, 2 | one tap after acceptance, 1 |
| Report | collect from lists, many | one page, 3 exports |

## 11. Manual steps before and after (needs the owner or an account)

Before it is real: counsel confirms the offer content list and the
decline reasons; the bank confirms its Emiratisation target and counting
rule; the bank sets retention periods and the consent wording; a person
chooses the job board and the outbound mail service (seams only here);
native Arabic review.
After: back it (contract schema, API route, migration, row-level security,
audit, tests) per 24c; verify in a browser on the exact commit; a data
protection check before any CV file is stored (files are names only now);
agree the interviewer calendar source (staff schedules here; a mail
calendar is a seam).

## 12. Honest limits

Demo scene, in memory, reset on reload. CV files are names, not files.
Nothing is sent outside the app. Calendars are the staff schedules plus
bookings made here. No model reads CVs or ranks anyone (by rule). The
Emiratisation target and retention periods are parameters, not findings.
