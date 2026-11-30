# Payroll depth D: attendance in pay, cut-off day, return from leave

Builder D, 30 Nov 2026, branch `claude/build-payroll-depth-d` (merged by
the controller at 913efb7). Items 6 and 7 of the payroll depth brief.
Demo only. Not pushed and not deployed by this builder.

## What was built

1. **Early leaving as a company policy (gap 16; ruling 24ch kept).**
   Engine `packages/engine/src/payroll/attendance-pay.ts`:
   `planAttendancePay` turns the minutes short on the counted days (less
   a grace the company sets) into one `violation` deduction request,
   priced at the basic hourly rate (`dailyDivisor` and `roundingMode`
   from the payroll pack). `calculatePayslip` then applies the Article
   25 caps in `deductions.ts`. Nothing is capped by hand. Policy
   `attendance.shortDayPay` is "flag" by default, so the default story
   is unchanged. Web: `apps/web/src/attpay`, page `#/attpay` (Setup,
   Pay, "Attendance in pay"). The settings are versioned. Each person's
   row shows the minutes short, the extra minutes and the change in net
   pay, and has an explain drawer (`payfx/attendance-explain.ts`) with
   the engine's trace and rules and the Article 25 limit bar. Every save
   writes an audit line.
2. **Attendance in the pay run (24bj point 5, 24bl, 24ch).** Policy
   `attendance.extraHoursPay` is "flag" by default. When it is "pay",
   time above the standard day that approved overtime has not already
   paid becomes overtime entries priced by the engine. Days from the
   month before that the cut-off day brings in are priced on their own
   month (`carriedOvertimePay`). The days come from the app's attendance
   log and the device records (`attpay/collect.ts`). The short days are
   the ones HR sees flagged, so leave, a half day, an absence and a day
   marked justified cost nothing. On the pay run's Review, a note
   (`attpay/RunNote.tsx`) shows the change only when a policy is on. The
   seeded October data moves nothing even with both policies on: there
   are no seeded short days, and the extra hours equal the overtime
   already paid (tested).
3. **The cut-off day reaches the pay engine (24bk residual closed).**
   `payfx/route.ts` routes each decided entry by the same rule as
   `hrflags/cutoff.ts`, read on the day the entry was made (`madeOn` on
   each entry). An entry made on or before the cut-off day while the run
   month is open is worked into the run month through the engine
   (`PayFx.thisRun`). The pay run's Review then shows "Kept in the
   October run by the cut-off day". Otherwise the entry goes to the next
   run, as before. A leave advance, or a loan that names its first
   month, follows its own schedule. For attendance, the cut-off day sets
   the counted window: from the day after the cut-off day in the month
   before, up to the cut-off day in the run month. Days after the window
   wait for the next run.
4. **Return to duty after long leave (gap 15).** `apps/web/src/resume`,
   page `#/resume` (Time, Leave; the controller renamed the nav label to
   "Return from leave"). Long leave is a booked leave request
   (`demo/time-off`) or an absence record (`absence`) of at least a
   versioned company setting, default 14 calendar days. The expected
   return day is the first working day after the leave. Statuses:
   - **away**: the expected return day has not come yet.
   - **seen**: attendance is logged on or after the expected day, so HR
     is asked to record the return.
   - **back**: HR has recorded the return, which HR can take back.
   - **not back**: neither of the above; shown as a red flag word.

   The expected return day has an explain drawer, and every action
   writes an audit line. No count or To-do row is added, so Home is
   unchanged.

## Proof that the real pay run path is wired
`tests/unit/payfx-cutoff-review.test.tsx` renders the real pay run
Review (`payrun/ReviewStep.tsx`) with a signed-off pay correction made
on the 27th:
- no cut-off day: the correction is in the November list, and there is
  no "this run" panel;
- cut-off day 28: the correction is in the October panel and not in
  November;
- cut-off day 20: the correction is in November.

## Routes
- `#/attpay`: HR edits, the General manager reads, IT is turned away.
- `#/resume`: HR records, the General manager reads, IT is turned away.

## Tests
- Engine: `tests/payroll-attendance-pay.test.ts` (10).
- Web unit tests, all passing:
  - `attpay.test.ts` (9)
  - `attpay-render.test.tsx` (6)
  - `resume.test.ts` (7)
  - `payfx-cutoff.test.ts` (7)
  - `payfx-cutoff-review.test.tsx` (3)
  - `pay-effects-*` (46)
  - `kernel-registry`, `leak-routes`, `arabic-parity` and
    `module-state`
- E2E: `e2e/attendance-pay.spec.ts`, in the `time` shard. 6 of 6 passed
  on desktop and phone against a preview on port 4204.
- Headline figures are pinned in `attpay.test.ts`: net 933,730.94,
  gross 938,680.94, file 908,430.94, held 25,300.00.

## Not done / honest limits
- The golden text files are not regenerated. The new nav labels change
  the Setup and Time menus; the controller regenerates them.
- With a cut-off day, the "kept in October" entries are worked out as
  a re-run of those people's October payslips in the pay-effects panel.
  The pinned October run detail, salary file and journal are not
  recomputed with them.
- Night minutes are not read from attendance: extra hours are paid at
  the normal overtime rate, and the explain drawer says so.
- Public holidays are not read for the expected return day; the drawer
  says so.
- The long-leave threshold (14) and the grace are company settings, not
  rule-pack values.
- The Arabic text is Claude's and needs native review.
- `pnpm e2e:shard verify` also failed on the base before this work,
  with shard-overlap messages for session-reminder.
- A leftover `git stash` entry ("WIP on claude/build-payroll-depth-d:
  06791e8") could not be dropped (permission denied). Its content is
  already committed.
