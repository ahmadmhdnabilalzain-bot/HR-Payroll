# Intelligence: people and culture (ten ideas)

Date: 29 Nov 2026. Status: SPEC, built as a demo scene (LEDGER 24c). Code in
`apps/web/src/intel/people/`, data and rules in
`packages/demo-data/src/intel-people*.ts`.
Rulings served: LEDGER 24b (least manual work), 24k (list and rulings), 24l
(settlement never held; no hard-coded client word), 24m and 24q (one
codebase; every module registered and hidden per tenant), 24o (regulated
roles), 24r (single clock-in photo is not tracking), 24s and 24t (legal
protocol: the advisor is the gate, conservative design, no compliance claim).
Sources read: `docs/research/2026-11-29-uae-intelligence-rules.md` (15.4,
PDPL part), `docs/research/2026-11-26-pdpl-primary.md`,
`docs/legal/2026-11-29-second-pass.md`, `docs/legal/register.md`.

This is engineering input, not legal advice. Nothing here says the product,
or a client's use of it, is compliant or lawful. The client decides its own
legal settings and stays the controller of its data (24t).

## 0. Shared rules

R1 Every idea is a module with an id, a default flag per profile, and the
settings it adds (section 12). A hidden module leaves no link, tile, count or
search hit (24q rule 4).
R2 Wording comes from the tenant words (`theEmployer`); no client name in
screens or tests.
R3 Visual rules: ink, paper, grey; status by words; no emoji; British
spelling; Arabic hidden; decisions use "sign off / book / decline".
R4 IT sees no personal content in any of the ten. Hide amounts masks every
money value on screen and in PDF, CSV and Excel.
R5 No idea moves "Waiting for a decision" (stays 4) or a headline number
(net 933,730.94; gross 938,680.94; file 908,430.94 with 25,300.00 held;
leaver settlement 191,702.27).
R6 Small-group rule: any aggregate of people shows only when the group has at
least `minGroup` (default 5, tenant setting, never below 5) people who
answered or are counted; otherwise "Fewer than 5: not shown". Complementary
suppression: a hidden cell is not recoverable from a total.
R7 No automated action on a person. Every indicator or flag is a prompt for a
human, with its basis shown and a record that a human looked.
R8 Each idea states manual steps removed (24b rule 6).

## 1. Exit improvements for regulated roles

Job: make the leaving steps that the CBUAE Fit and Proper text requires
impossible to forget, and show the settlement date beside what still blocks a
clean exit, without ever holding pay.
Users: HR manager (does it), General manager (signs), compliance officer seat
(sees the register), line manager (sees the checklist). IT: access tasks only.
Data: `regulated` per person (authorised-individual, material-risk-taker,
other, none) entered by HR; non-objection record (reference, date, who
recorded); resignation notice record (date notified, reference, proof file
name); exit interview record (template id, answers, held on, held by,
stored file name); access revocation tasks; knowledge capture status
(section 2); clearance (checklist items, equipment held, access tasks).
Rules and sources (VERIFIED in research note 15.4, F&P Regulation C 4/2024,
CBUAE):
- Art 4.11: "In all cases, a Licensee must obtain the non-objection of the
  Central Bank prior to the termination, dismissal or removal of an
  Authorized Individual". Step "non-objection recorded" (reference and date)
  is required before the leaving date can be confirmed as final in the app.
  Art 4.12 (serious misconduct route with immediate notice) is shown as a
  note, never as an automatic skip. A resignation is not a termination; the
  step applies where the employer ends the employment, and the screen says
  which of the two it is dealing with.
- Art 10.4: notify the CBUAE of a resignation or retirement "no later than
  five (5) business days" (the full text: of the Licensee's receipt of the
  notice, so the clock starts at receipt; quote-verification row 2.12). The app creates the step with a due date =
  notice received date + 5 business days (tenant weekend and holidays), the
  reference and a proof file name. Overdue is shown in words.
- Art 10.5: "A Licensee must conduct an exit interview with an Authorised
  Person who has resigned from their post ... documented and made
  available to the Central Bank, upon request." Mandatory template, stored
  record, retrievable by role compliance and HR only; PDF for the regulator
  request. The existing "Exit interview held" checklist line stays and is
  tied to the record.
- NOT FOUND in the text read: which positions beyond Board and Senior
  Management count as Authorised (Attachment 1 to the Standards). So the
  flag is entered by HR, never inferred.
- Settlement: the engine counts 14 days from the last working date
  (SETTLEMENT_DUE_DAYS, calendar.ts). Clearance is shown BESIDE the due date
  with the count of open items; "outstanding" shows a warning. Nothing holds,
  delays or reduces the settlement (24l). The settlement figure and its due
  date come from the existing flow, untouched.
Legal gate and default: `exit.regulated` default ON for bank and insurer
profiles, OFF for sme (an sme may switch on). Wording "as we read it".
Acceptance:
- A: a person flagged regulated shows three steps with states; a non-flagged
  person never shows them (no empty tile).
- B: the "Confirm last day" action for a regulated termination stays refused
  until a non-objection reference is stored.
- C: a recorded resignation date yields a due date of exactly 5 business days
  later across a weekend; a holiday in the list is skipped.
- D: with clearance open the page shows a warning beside the due date and
  the settlement still shows its total and due date unchanged (test: no
  code path changes them).
- E: the exit interview cannot be marked held without all template answers
  and a held-on date; the record opens as PDF.
Manual steps: before: remember three regulatory steps, diarise 5 business
days, find a template, chase clearance by email (about 12 steps); after: open
the leaver, the steps are listed with due dates and one record each (4 steps).

## 2. Knowledge capture at exit

Job: get the leaver's know-how into a company wiki before the last day.
Users: leaver (writes or records), manager and named successor (read), HR
(sets the question set), line of business wiki readers by grant.
Data: question set (tenant, default 8 questions: open work, key contacts,
recurring tasks and dates, systems used, risks, decisions pending, where
files are, advice for the successor); answers; voice note (file name and
size only in the demo; recording happens in the browser after consent);
consent line; retention months; wiki entry (searchable text, owner = the
company).
Rules: PDPL Art 5 (purpose limits, retention 5(7)), Art 6 (consent: clear,
provable, easy to withdraw). The leaver sees the consent line before any
recording and can skip voice. Credential guard: text that looks like a
password, key, token or card number is rejected, and the screen says "Do not
write passwords or keys here. IT rotates access when you leave." The guard is
a hint; it also says it can miss things. No AI interviewer is built (seam).
Voice seam: `VoiceCapturePort.record()` returns `{name, size, seconds}`;
the demo uses MediaRecorder when allowed, otherwise a file picker; nothing
leaves the browser.
Legal gate and default: ON for demo, OFF for real tenants until a consent
line and a retention period are set (the switch refuses without them).
Acceptance: guard rejects 12 credential shapes and passes ordinary text; a
voice note stores only name and size; the wiki search finds an answer by
keyword; manager and successor can read, an unrelated employee cannot; IT
cannot; retention months required to enable; the wiki entry says its
retention date.
Manual steps: before: handover meetings, notes in email, nothing searchable;
after: one form, searchable entry, successor notified.

## 3. Consented follow-up exit survey (30 days after exit)

Job: learn why people left, after they have left, with consent.
Users: leaver (answers on a minimal page), HR (aggregates only).
Data: consent recorded at exit (yes or no, date, who asked, the wording);
due date = last working date + 30 days; survey answers stored without the
leaver's identity (a one-time link token is consumed, not stored with the
answer); aggregates by reason and by department group.
Rules: PDPL Art 6 consent; Art 5 minimisation. Results show only when a
group has at least 5 answers (R6); HR never sees a single answer with a
name. Conversational AI is a seam (`SurveyConversationPort`), not built.
The survey page is minimal: no navigation, no app chrome, one question per
view, a way to stop.
Legal gate and default: OFF for real tenants; ON for demo.
Acceptance: no consent, no survey is scheduled; link opens a page without the
app shell; submitted answer cannot be traced to a person in the store (test:
no employee id in the stored answer); groups under 5 hide; reasons total
matches the answers in view.
Manual steps: before: HR emails leavers and reads replies; after: scheduled,
anonymous, summarised.

## 4. Anonymous whistleblower channel (its own service)

Job: let anyone raise a concern and talk to HR and an independent reviewer
without being identified.
Users: reporter (anyone, signed in or not); HR; independent reviewer (a
tenant-set role, default the compliance officer seat).
Data: case (id, category, status, created day, thread of messages,
escalation); case key (the reporter's secret); NO reporter id, IP, session
id, device or user agent anywhere, in the case store, the service log or the
main audit trail. Responder actions are logged as role plus day, never the
person's name next to the reporter.
Categories: harassment, bribery, safety, fraud, other.
Rules: demo says on every screen "Demo: anonymity is not implemented in this
build". Real anonymity needs the backend and a security review before it is
called anonymous (LEDGER 24k). Port (`WhistlePort`): `open(category, text)
-> caseKey`; `reply(caseKey, text)`; `read(caseKey) -> thread`; responders:
`list()`, `respond(caseId, text, asRole)`, `escalate(caseId, to)`. Rules for
the real service: key-only authentication (a random key of at least 120 bits shown once,
stored only as a hash), no access logs with IP, no cookies, no analytics, no
third-party scripts, response-time padding, a separate database and
credentials from the HR system, a key-loss notice (no recovery by design),
retention per case and per tenant. Escalation path: reviewer to the General
manager, then to the chairman seat; a conflict of interest (the report names
a responder) routes to the next level. Report summary PDF has the case id,
category, dates and the thread, no identity fields.
Source status: no primary UAE whistleblower text was read in the notes
(search found none). So: NOT FOUND; the legal row is "text silent, not
checked". Gate: build behind a flag that is OFF until a security review is
recorded; the registry refuses to enable it without that record.
Acceptance: unit test walks the store and the audit additions and finds no
key among ip, session, userAgent, employeeId, deviceId; a reporter returns
with only the key and sees replies; HR and reviewer see the case, an
unrelated manager and IT do not; escalation records the new level; PDF has no
identity; the demo notice is on every screen of the channel.
Manual steps: before: concerns by email to named people, no thread, no
tracking; after: one case thread, escalation in one tap.

## 5. Decision post-mortem log

Job: write down what a major decision should achieve, check it later, learn.
Users: General manager, HR (hires, promotions), finance (budgets) record;
leadership read aggregates. Employees and IT no.
Data: decision (type: hire, promotion, budget; title; the expected outcome in
a sentence; a measure; review date; recorded by role; later: result met,
partly met, not met; what was learned).
Rules: aggregate by decision type only (count, met share, review overdue).
No person-level accuracy score and no ranking of managers or deciders; the
aggregate object has no person field (tested). A decision is reviewed on or
after the review date; an overdue review is prompted to its recorder.
Legal gate and default: ON for demo and real tenants (company decisions, not
profiling of individuals); the log does not record candidates' personal data.
Acceptance: review before the date is refused; aggregate has no person keys;
overdue shows; export PDF, CSV, Excel.
Manual steps: before: hindsight in the next planning meeting; after: a dated
check that asks for itself.

## 6. Retention-risk indicators (HR-owned data only)

Job: prompt a conversation with someone who may be thinking of leaving.
Users: HR and the person's line manager (direct reports only). Nobody else;
IT no; the person can ask what is held (Art 13) via HR.
Data: inputs from HR-owned records only: absence pattern (days of leave
taken unplanned, not reasons), overtime hours trend, pay position in the
grade band, last two appraisal results, months since last promotion or
grade change. No email, chat, location, screen or social data.
Rules: PDPL definition of profiling (Art 1), Art 18(4) human review on
request, Art 21 impact assessment for systematic assessment. Design: each
indicator is a plain sentence with its numbers and the rule that raised it
("Overtime rose from 8 to 21 hours a month over 3 months"); NO numeric score
or probability and NO ranking; the count of indicators is not a score and is
not sent. Never exported, never in a notification to anyone else, never used
in pay, promotion or termination (a banner says so). HR records "talked" or
"no action"; the record is a human review and is audited. Absence data is
health-adjacent: only the day count, never the reason.
Legal gate and default: this is profiling, so default OFF for real tenants,
ON for demo; the switch for a real tenant shows "needs an impact assessment
recorded" and refuses without a reference. Register row proposed (section
11).
Acceptance: with the flag off nothing is listed; manager sees only direct
reports; employee and IT see nothing; each flagged person lists basis; no
screen, file or message carries a score; "talked" is audited.
Manual steps: before: notice by chance; after: a short list with reasons
that HR can talk to.

## 7. Anonymous aggregate pulse

Job: one-tap Friday mood, results for groups only.
Users: any employee answers (optional); HR and managers read group results.
Data: weekly question, answers as `{week, group, value}` with no person key;
the device remembers locally that you answered this week (a browser flag,
not stored with the answer).
Rules: group results only when answers >= 5 (R6); no individual views; a
manager sees only their group and only when it clears R6; results with fewer
than 5 are "not shown". Only on Fridays (tenant week day setting), optional.
Legal gate and default: ON for demo; OFF for real tenants until switched on.
Acceptance: Friday-only prompt (a test sets the demo day); cannot answer
twice in a week on a device; a group of 4 hides; no per-person view exists.
Manual steps: before: annual survey; after: weekly, one tap.

## 8. Investor and board data room

Job: give a named outsider time-limited, watermarked access to the
documents they ask for.
Users: finance (enters documents, issues links), HR (headcount, policies),
General manager and chairman seat (read, issue links), auditor seat (read
log). Outsider: link holder in the demo.
Data: index of contracts, grant and vesting records (documents entered by
finance, never computed), gratuity liability (engine
`gratuityProvision`), headcount and payroll evidence, policies (existing
policy library); per document: title, section, owner, entered on, file name,
confidentiality; access log (who opened what and when, link id, outcome);
share links (document set, recipient label, expiry, opens count, revoked).
Rules: time-limited links (demo link tokens expire at the stated time and can
be revoked); every open is logged; watermark "Confidential" plus recipient
label and date across each page; opens through the docs viewer
(`src/docs/Viewer.tsx`); wording avoids "certificate" and any compliance
claim (the index says "evidence", "record", "summary"). Amounts follow Hide
amounts. The gratuity liability number is the engine's, read-only, with "as
at" and basis.
Legal gate and default: ON for demo, OFF for real tenants until switched on
by finance (no legal text needed; contractual confidentiality is the
client's).
Acceptance: expired link refuses; revoked link refuses; each open adds a log
row; watermark text on every page; IT cannot open; amounts mask.
Manual steps: before: assemble a folder, email, lose track of who saw what;
after: tick documents, set expiry, send a link, read the log.

## 9. ESG workforce report

Job: one report of workforce figures for sustainability reporting.
Users: HR, General manager, chairman seat (read), finance.
Data: employees (gender, grade, basic pay, nationality, department,
location), declared home area (employee-declared, HR holds), remote days per
week (from the attendance or policy; demo seed), distance bands (area to
office, tenant entry with source), emission factors (per km and mode, tenant
entry with source).
Rules and method shown on the page:
- Gender pay parity, grade-based: for each grade band the ratio of average
  basic pay women to men, only where each gender has at least R6 people;
  the company-wide figure is a head-count weighted combination of the shown
  bands only, and says which bands it leaves out. Basic pay only; says so.
- Emiratisation and diversity counts: UAE nationals, nationalities count,
  gender share; breakdowns below R6 are hidden.
- Commuting emissions: per person per year = distance band midpoint (km) x 2
  x commuting days x factor. Commuting days = working days less remote days
  less leave days (leave days from the leave records). Every distance band
  and factor is an entered value with a stated source; none is invented. A
  missing factor makes the result "not computed" with the reason. The demo
  seeds are labelled "Demo entry, fictional, replace with your source".
- No "certified", "assured" or "compliant" wording; a note says the report is
  for the client's own sustainability reporting and has not been reviewed by
  an assurer.
Legal gate and default: ON for demo; OFF for real tenants until the
distance and factor sources are entered (the commuting part only; the pay
and count parts have no gate). Home area is personal data: declared by the
employee, used only here, aggregates only.
Acceptance: groups below 5 hidden; a factor without a source blocks the
commuting figure; method text lists every input and source; PDF, CSV, Excel
agree with the screen; Hide amounts masks pay figures.
Manual steps: before: HR and facilities build a spreadsheet; after: one
report.

## 10. Alumni list and boomerang alert

Job: keep in touch with people who left well and agreed to hear from us; tell
recruiting when an open role matches one.
Users: HR and recruiter seat. Others no.
Data: alumni records only for people who gave consent at exit (consent line,
date, contact preference); last role, department, left on. No scraping, no
outside profiles.
Rules: PDPL Art 6 consent, easy to withdraw (HR records withdrawal and the
entry is removed). Boomerang: an open requisition whose job key matches an
alumnus's last job key, or whose department matches, raises an alert with
the reason shown. Contact is a person's action (HR sends); the product
sends nothing.
Legal gate and default: ON for demo, OFF for real tenants.
Acceptance: no consent means not listed; withdrawal removes; a matching open
role raises an alert with its reason; IT, employee, manager no.
Manual steps: before: memory; after: an alert with a name.

## 11. Register rows proposed (for docs/legal/register.md)

Gate for every row: default flag OFF for real tenants unless stated. Labels
and verdicts as in the register's own vocabulary.

- P01 Non-objection before ending an Authorised Individual. Source: F&P C
  4/2024 Art 4.11, 4.12. VERIFIED. Verdict: supported by the text read.
  Gate: step required for flagged roles; on for bank and insurer.
- P02 Resignation notice to the CBUAE within 5 business days; exit interview
  documented. Source: Art 10.4, 10.5. VERIFIED. Verdict: supported. Gate: due
  date and record; on for bank and insurer.
- P03 Leaver voice note and written answers kept by the company. Source:
  PDPL Art 5(7), 6. VERIFIED (text). Verdict: advisor decision: consent line,
  retention months, file name and size only in the demo. Gate: off until set.
- P04 Follow-up survey after employment. Source: PDPL Art 6. VERIFIED (text);
  post-employment contact NOT FOUND. Verdict: advisor decision: consent at
  exit, anonymous answers, groups of 5. Gate: off for real tenants.
- P05 Whistleblower protection and anonymous reporting. Source: none read.
  NOT FOUND. Verdict: text silent, not checked. Gate: off until a security
  review is recorded; the demo says anonymity is not implemented.
- P06 Retention-risk indicators as profiling. Source: PDPL Art 1, 18(4), 21.
  VERIFIED (text); employee analytics NOT FOUND. Verdict: advisor decision:
  indicators with basis, no score, human review, no automated action. Gate:
  off for real tenants; impact assessment reference required.
- P07 Aggregate pulse. Source: PDPL Art 5. VERIFIED (text). Verdict: advisor
  decision: groups of 5, no individual views. Gate: off for real tenants.
- P08 Home area for the commuting estimate. Source: PDPL Art 5. VERIFIED
  (text). Verdict: advisor decision: employee-declared, aggregates only.
  Gate: off until sources are entered.
- P09 Alumni list. Source: PDPL Art 6. VERIFIED (text). Verdict: advisor
  decision: consent at exit, withdrawal removes the entry. Gate: off for
  real tenants.

## 12. Settings these modules add (tenant configuration)

Defaults are listed as demo / bank and insurer / sme.
- intel.exit.regulated: on / on / off. Adds: weekend days, holiday list,
  exit interview template.
- intel.exit.knowledge: on / off / off. Adds: question set, consent line,
  retention months.
- intel.exit.survey: on / off / off. Adds: days after exit (30), survey
  wording, minGroup.
- intel.whistle: on / off / off. Adds: reviewer role, security review
  reference, categories.
- intel.decisions: on / on / on. Adds: decision types, review lead days.
- intel.retention: on / off / off. Adds: viewers, impact assessment
  reference.
- intel.pulse: on / off / off. Adds: week day (Friday), question set,
  minGroup.
- intel.dataroom: on / off / off. Adds: document sections, link lifetime.
- intel.esg: on / off / off. Adds: distance bands and factors with sources,
  minGroup.
- intel.alumni: on / off / off. Adds: consent line, contact preference.

One-line shared edits are listed in the build report. The module registry
(tenant spec 3.6) is not on this branch, so the module list lives in
`apps/web/src/intel/people/modules.ts` in the registry's shape.

Notes after the quote check (docs/legal/2026-11-29-quote-verification.md):
row 2.12 the five days run from receipt of the notice; row 2.13 'Authorised
Person' is not defined, so applying Art 10.5 to Authorised Individuals and
material risk takers is an interpretation (STRETCHED). The whistleblower
channel is ON for the demo tenant (with the notice) and OFF for real tenants
until a review is recorded. The data room is off by default for a bank in this
spec because it needs finance to enter documents first; the tenant spec 7.4
lists it in the bank pack, so the bank pack turns it on only when finance has
entered its first document (one-line change to the pack).

## 13. What is not built (honest limits)

Real anonymity (backend and review); conversational AI interviewer;
real voice storage; email or SMS; real expiring signed URLs; real emission
factors; real regulator submission (the CBUAE notification is recorded, not
sent); data persists only for the session.
