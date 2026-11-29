# API pay computation (go-live blocker, 29 Nov 2026)

Status: design, for the advisor check, then build. Ledger section 24av.
Source of the blocker: `docs/verification/2026-11-29-full-code-review.md`
1.1 ("the backed pay run computes nothing: net = gross").

## 1. Goal and non-goals

A pay run computes each person's pay from stored records through
`packages/engine`, and the salary file pays the computed net. Money is
integer fils throughout. The same stored inputs give the same output.

Not built here (stated, not hidden): GPSSA for UAE nationals stays
"Not computed" (owner ruling); ILOE, notice pay, income tax and the
other lines of the engine's `NOT_COMPUTED` stay listed on every
payslip; pay corrections after approval (section 7); screens (web is
untouched).

## 2. What changes in one paragraph

`computePayRun` stops adding up typed amounts. It builds one engine
`PayslipInput` per in-period person from a frozen snapshot, calls the
engine (one entry point, section 4), and maps the engine payslip to the
wire payslip (earnings lines, new deduction lines, net, held flag,
trace). A person with **no bank account on file** is computed and
**held out of the file** (named, counted, netted), as the demo does.
This changes the 24ac ruling "refuse, not flag" for the missing case
only: a missing labour id, and an account that fails the check, are
refused as before. A held payee has a route to a file: 24ac's
correction covers a payee with no approved account (the `blocked` rule),
and a signed-off account puts them into the next file. This holds
only before a usable file exists: after that 24ac refuses a correction
(`CORRECTION_FILE_ISSUED`) and the held pay is paid outside the
product. A test pins both. Named residual. The salary file pays
net: deductions come off the buckets in the engine's order (the same
adapter as `payslipToSifEmployee`, tested equal).

## 3. Inputs per person, and where each comes from

| Input | Stored where | Missing means |
|---|---|---|
| name, worker class, joining and last working date | `employees` | cannot be missing |
| basic and allowances (monthly) | `employees.salary_enc` (salary version) | `SALARY_MISSING` |
| probation end date, normal hours a day, shift worker | new `employee_pay_terms` | named only if the person has sick days (probation) or overtime or rest-day work (hours, shift): `VALIDATION_FAILED` missing `payTerms.probationEndDate` or `payTerms.normalHoursPerDay` |
| unpaid, sick and maternity days in the month | approved leave (`leave_request_dates`, kind from `leave_policies.payroll_kind`) | none: zero days is a fact. A half-day absence is a named problem (3.3), never a whole day |
| sick days used earlier this year, maternity run before | `loadPayInputSource` (existing) | none |
| overtime, night overtime, rest-day and holiday work | approved timesheets with overtime decisions (existing Plan 9 `buildPayInputs`) | see 3.1 |
| loans (instalment, balance, consent) | new `pay_deductions` kind `loan` | none: no row, no loan |
| deductions (overpayment, violation, damage, court debt, scheme) | new `pay_deductions` | none |
| pension | nationals: not computed (engine `gpssa: null` path, wording in the engine) | stated on every national's payslip |
| salary-file route | tenant config (existing) | existing |
| one-off earnings (bonus, back pay) | the run entry `oneOffs` (HR-entered, existing) | none |
| leaver: unused leave, service unpaid leave | derived from leave records (3.2); an entry value overrides | `SETTLEMENT_INPUT_REQUIRED` naming the field |

`componentOverrides` (typed monthly amounts) are no longer accepted:
the run refuses them (`VALIDATION_FAILED`, missing `componentOverrides`)
because they replace the computation. The contract field stays so old
clients still parse the request.

### 3.1 Time inputs (the one judgement call)

Overtime exists only if a timesheet says so. Rule: if **no** timesheet
exists for the company and month, the run reads no time inputs and says
so on the run and every payslip ("no timesheets for this month:
overtime and rest-day pay not included"). If **any** timesheet exists
for the month, every in-period person needs an approved one:
`VALIDATION_FAILED` missing `timesheet` for each person without, with
the list and count in the 422 body. A timesheet that is not approved is
named the same way. Nothing is assumed to be zero once a month is in
use. Decision taken (advisor agreed): the "none exists" branch stands,
said on the run and each payslip, and flagged in 24av for the owner.

### 3.2 Leaver settlement

Gratuity and leave pay: `calculateSettlement` (engine). Unused leave
is one rule in the engine (LEDGER 24bg): leave pay is basic / 30 x days,
rounded once in fils, and the days are an exact share of a day
(`unusedLeaveAtExit`, from Decree-Law 33 of 2021 Article 29(1)(c): leave
for parts of the last year; Article 29(9): wages for the days regardless
of their duration; Executive Regulation Article 19(2): cash equivalent
of the balance by basic salary). The law names no method and no rounding
of days, so the accrual is a stated reading and the share is not rounded.
The run derives the share from the stored annual leave when the stored
balance rules agree with that reading (one annual type credited monthly,
no carried days or adjustments in the year, a full year of service);
otherwise it asks for `unusedLeaveDays` by name. A whole-day run entry
overrides the share. Service unpaid days are counted from approved unpaid
leave as before. Settlement stays outside gross and the file (review 1.2
stays open).

### 3.3 Time-input items that need a person

Every `needsManualEntry` item of `buildPayInputs` (half-day absence,
stale sheet, clipped decision, work on an absence date, date outside
service, sick counter with a half day) is a named problem, never
a guess. A half-day absence is not deducted as a whole day.

## 4. Engine entry point

`calculateRunPayslip(input, packs)` in `packages/engine`: expat and GCC
go to `calculatePayslip`; a UAE national goes to the same steps without
GPSSA (the demo's `payslipWithoutPension`, moved into the engine so the
API does not import demo data; the demo keeps its copy, a test in the
API pins the two equal on the fixture). Output is the engine `Payslip`
plus `Trace`. No clock, no environment: pure.

## 5. Stored and frozen

Migration 2030:
- `employee_pay_terms(company_id, employee_id, probation_end_date,
  normal_hours_per_day, shift_worker, updated_by, updated_at)`.
- `pay_deductions(id, company_id, employee_id, kind, ref, amount_fils,
  instalment_fils, consent_on_file, status open|settled|cancelled,
  created_by, created_at)` and `pay_deduction_takes(deduction_id,
  pay_run_id, taken_fils)`. Remaining = amount - sum(takes). Takes are
  written when a run is **approved** (never on a draft), so a void
  draft takes nothing. Deferred amounts (caps) stay remaining and are
  requested again next month. All three tables: RLS, tenant policy,
  app grants, no deletes.
- `pay_runs.net`, `held_count`, `held_net` (null net = an older run,
  read as gross).

The snapshot (`RunSnapshot`) gains, per employee, the exact engine
inputs (absences, overtime, rest-day work, counters, pay terms,
deductions and loans with their ids, settlement inputs) and the time
input state. It is sealed with the run as today and hashed into
`input_hash`. The run's payslips are computed once from it and stored;
approval re-reads live inputs and refuses if the hash moved
(`RUN_INPUTS_CHANGED`, existing), then **recomputes from the stored
snapshot** and refuses if any payslip's gross or net differs from the
stored one (engine drift), so a draft cannot be approved on figures the
code would no longer produce.

## 6. Reporting, audit, access

- Run basis: `pay_runs.net` null is an older run: it keeps the old
  `notComputed` list ("gross as entered"); a run with a net lists the
  engine's own `notComputed` lines only.
- Missing inputs: 422 `PAY_RUN_PROBLEMS`, one problem per person with
  `missing` names; the body adds `counts` per name. No amounts.
- Held: the run reports `heldPayees` (count) and `heldNet`; audit data
  carries counts and hashes, never names or amounts.
- Audit: `pay-deduction.created`, `pay-deduction.cancelled`,
  `employee.pay-terms.updated` (field names only), and the existing
  `pay-run.created/approved/voided` now carry counts of held and
  deferred.
- Access: every new route is owner and HR only (`PAYROLL`); a manager
  or employee gets 403; an employee still reads only their own approved
  payslip. The API has no IT role; the grant `view-pay-cost` governs
  ledger reads and is untouched, so a ledger reader without it still
  sees masked pay, and no new endpoint exposes amounts to that reader.

## 7. Corrections (24ac pattern) and what is not built

Draft: void and make the run again (inputs are re-read). Account
detail: the existing signed-off correction record (24ac) is untouched.
A **pay** correction after approval (wrong overtime, a missed
deduction) is not built: it needs its own record, signed off by a
different owner, and a superseding file as in 24ac. Until then the fix
is an adjustment line (one-off, positive or the next month's
deduction). Stated as a residual, not hidden.

## 8. Tests

- Golden: the demo company's records loaded into the test database; the
  API run must give net 933,730.94, gross 938,680.94, file 908,430.94
  with 25,300.00 held. The leaver: gratuity equals the demo's
  (173,928.08), leave pay 17,774.19 for the exact share 6960/372 of a
  day (18.71 shown), total 191,702.27: equal to the demo to the fil
  (section 3.2, LEDGER 24bg).
- Property tests (fast-check): sum of lines = total; net = gross -
  deductions and never below the rule; held amounts excluded from the
  file total; rounding once per line; same input twice gives equal
  output (fixed seed).
- Engine: national entry point. API: missing-input reporting, 403
  matrix, audit entries, approval drift.

## 9. Company payroll policy (owner ruling 2, 24az)

A versioned, insert-only, audited record per company
(`payroll_policy_versions`; owner with MFA writes, owner and HR read).
No row means the defaults, which change nothing: no threshold, whole
minutes. A run freezes the version it used (in the snapshot, so in the
hash). Fields built: `overtimeMinMinutes` (a day's approved overtime
below it is not paid), `overtimeRoundMinutes` and `overtimeRounding`
(down, nearest, up). The policy is applied to recorded overtime before
the engine prices it (`applyOvertimePolicy`, pure).

What the engine takes as parameters and what it hard-codes (checked in
`packages/engine/src/payroll`):

| Item | Where | Policy? |
|---|---|---|
| overtime and night uplifts, daily divisor, rest-day and holiday pay mode, caps by kind, deduction order, rounding modes, sick and maternity steps, night window, max normal hours | rule pack params (`PAYROLL_PACKS`), overridable per call (`overrides`) | sourced rules, not company policy; not exposed |
| overtime minimum minutes a day | not in the engine (every minute is priced) | policy: added in the API, default 0 |
| rounding of overtime minutes | not in the engine (minutes are exact) | policy: added in the API, default none |
| absence | whole days only, no minute rule | not applicable; a half day is a named problem |
| money rounding (half up, once per line) | pack param `roundingMode` | sourced; not exposed |

Not in pay today, said so rather than hidden: late and early-leave
minutes (timesheets carry them; nothing deducts them), and scheduled
days with no record and no leave (`flagsNotDeducted`; counted on the
payslip's `notComputed` as "N scheduled day(s) ... not deducted", never
deducted). A deduction rule for them is a policy decision for the owner.

No engine default moved: the golden figures are unchanged with the
default policy.

## 10. Approval chain (owner ruling 3, 24az): BUILT (LEDGER 24bg)

Built as designed, with these decisions (the first four differ from the
first sketch):
- Tables (migration 2031): `pay_run_chain_versions` (versioned,
  insert-only, owner with MFA writes, owner and HR read), `pay_run_signoffs`
  (insert-only, forced RLS, no update or delete grant), and
  `pay_runs.chain` / `chain_version` (the run's own copy, set once while a
  draft). A step names who signs (`hr`, `finance`, `owner`) and whether it
  needs a recent MFA code; the last step always does. Step 1 is the
  preparer and is written when the run is made.
- Separation of duties at the database: a unique key on (run, signer), and
  a trigger that allows a signature only into a draft run with a chain, in
  order. Another trigger approves a chain run only when every step is
  signed and `approved_by` is the last signer. A CHECK cannot span rows, so
  these are the unique key and triggers, plus the handler checks.
- Who may sign: the route is owner and HR (they already see the run's pay).
  `hr`: owner or HR; `owner`: the owner role; `finance`: owner or HR who
  also holds the finance `approve` grant now, on the one active ledger
  entity. A finance step is refused at configuration when there is no such
  entity or no holder, so a run is not left to stall; a grant revoked
  later leaves the step FORBIDDEN (void the draft, make it again). A
  finance person with only the manager role cannot sign: widening the
  route's roles is a one-line decision for the owner, and needs a way for
  that person to read the run.
- `approved` is set only by the last signature (or, without a chain, by
  the single approval), through one function (`finalisePayRun`), which
  also takes the deductions and queues the finance posting in the same
  transaction. A run with a chain refuses the old approve route
  (`CHAIN_SIGN_OFF_REQUIRED`); a company with no chain is unchanged.
- MFA on the last step: the sign-off route checks the session's code time
  in the handler (`checkRecentMfa`, the same rule as the `recentMfa`
  routes), because the step is dynamic.
- No recall once a file exists, and an approved run is never un-approved:
  a run can be taken back only while it is a draft (void it and make it
  again; its signatures go with it). After approval, a change is a
  correction (section 7), never an edit.
- Not built: one approvals-inbox kind per step (the run's `approvalChain`
  shows the next step and who signed); a chain per pay group; a step for a
  named person.

## 10a. Other payments (owner ruling 24ba): design, not built

Not built in this task. A second payment in a month is not a payroll.
- Table `other_payments(id, company_id, type, employee_id, amount_fils,
  reason_code, linked_pay_run_id, status, prepared_by, ...)` with `type`
  one of bonus, commission, settlement, reimbursement, rectification; a
  rectification must name a paid pay run (`linked_pay_run_id` not null,
  run approved) and a reason; the amount is sealed like a payslip body.
- Its own chain, the same per-company steps and the same two rules (a
  different person each step, recent MFA on the last) held in a second
  versioned chain record, so a company can sign a bonus differently from a
  payroll; its own signoff table.
- Never part of the month's payroll totals: no row in `pay_runs`, no
  change to `runTotals`, its own posting event (`other-payment`, a new
  built-in rule) and its own payment record. Labelled "Not a payroll" in
  the wire type and every export.
- Routes (minimal): create, list, get, sign-off, void (draft only). Roles:
  owner and HR; the response masks amounts as payslips do.
- Open for the owner: whether it goes in a salary file or an ordinary
  transfer (24ba).

### 10.1 Status after LEDGER 24bf: web demo built, API not built

The web demo now follows this chain (apps/web/src/payrun/flow, the
chain setting in Setup, the Finance check page). The API is NOT built:
it is not small. It needs the two tables above with their migration
and a database CHECK over the signoffs, the unbuilt correction record
of section 7, one approvals-inbox kind per step, a `recentMfa` rule on
the last step only, and the file lifecycle and Other payments below.
The demo's rules are the contract for that work:

- The chain is a per-company ordered list of seats; the default is
  HR prepares, Finance checks, the General Manager signs off (sign off
  or decline, never "approved"). A run keeps the chain it was signed
  under. Each step is a different person from every earlier step.
- A step is taken back only by the person who took it, only while it is
  the latest step, and never once the salary file exists.
- File life, one row per run in `sif_files` plus a per-line result:
  `issued` (one file per run: a second issue is refused, names the
  first file and is audited), `submitted` (named person, route, the
  institution's reference), a per-person `paid` or `returned` (typed or
  pasted list), `reconciled` (the statement match, signed off),
  `closed` (a person who did not issue the file). The issuer is none of
  the people who checked or signed off the run. No recall after issue.
- One payroll per pay group per month: `unique (company_id, pay_group_id,
  period)` over runs of kind payroll. Anything else paid is an Other
  payment (`other_payments`: type bonus, commission, leaver settlement,
  reimbursement, rectification; payee; amount; reason; for a
  rectification the linked run, a reason kind and, for a returned line,
  the line and its own amount; the same chain tables with its own
  setting; a payment record with the institution's reference). It never
  enters the month's payroll totals, the pay file or the run's
  journal; it posts its own journals (accrual on the final sign-off,
  release on payment; a returned line is cleared from salaries
  payable, never expensed twice).
- A returned line leaves the file's clearing journal by its amount; the
  rectification that pays it clears the same amount, so salaries
  payable ends at zero. The run closes only when every returned line
  has a paid rectification.

## 11. Hand-off to finance (not changed here)

## 7a. Pay correction after approval: design, not built

A correction record for a paid or approved run: its own table linked to the
run, carrying the changed lines (a rectification Other payment, section
10a, for money owed; a deduction carried into the next month for money
owed back), signed through the same chain, never an edit of the run or its
snapshot. A superseding file follows the 24ac chain for a changed amount
on a salary file. Needed first: section 10a.

## 11. Finance journal (done, LEDGER 24bg)

`ledger/payroll-events.ts` `slipTerms` reads the payslip's gross lines,
`deductions`, and `salaryNet` with `heldFromFile`: file net to
`net.file` (2110) or, for a held payee, `net.held` (2115); each
deduction to its term (loan and overpayment: `deduction.loan`;
violation and damage: `deduction.fine`; court debt and scheme:
`deduction.other`; the employee's pension share: `social.security`).
The golden run posts a balanced journal.
