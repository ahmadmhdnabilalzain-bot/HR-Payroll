# Payroll depth D: checkpoint (30 Nov 2026)

Branch `claude/build-payroll-depth-d`, worktree `/home/user/wt-d`.
Items 6 (early leaving as a policy, duty resumption) and 7 (attendance
into the pay run, the cut-off day reaching the pay effects).

## DONE
1. Engine `packages/engine/src/payroll/attendance-pay.ts` (exported):
   `attendanceWindow` (cut-off day window), `planAttendancePay`
   (short minutes less grace become a `violation` deduction request
   priced at the basic hourly rate; extra minutes not already paid as
   overtime become overtime entries; policies default to "flag"),
   `withAttendancePay`, `carriedOvertimePay` (days of the month before
   brought in by the cut-off day, priced on their own month). Article
   25 caps applied by `calculatePayslip`, never by hand.
2. Cut-off day reaches payfx: `payfx/route.ts` (`routeFx`, same rule as
   `hrflags/cutoff.ts`), `FxItem.madeOn`, `PayFx.thisRun`, panel
   "Kept in the {month} run by the cut-off day" on the Review (only
   shown when a cut-off day keeps an entry). No cut-off day: unchanged.
3. Attendance in the pay run: `attpay` module (`#/attpay`, Setup, Pay,
   "Attendance in pay"): versioned policy (short day flag/deduct, grace,
   extra hours flag/pay), counted window, per-person rows, explain
   drawer per figure (`payfx/attendance-explain.ts`), audit line per
   save, note on the pay run Review only when a policy is on.
   `attpay/collect.ts` reads clock log and device days.
4. Duty resumption: `resume` module (`#/resume`, Time, Leave, "Back
   from long leave"): long leave from booked leave requests and absence
   records at or above a versioned company setting (default 14 calendar
   days), expected back (first working day after), status away / seen
   (attendance logged) / back / not back (red flag word), record and
   take back a return, explain drawer on the expected day, audit lines.
5. i18n en and ar (`attpay`, `resume`, payfx keys), kernel registry
   test appended, leak-route files regenerated, e2e spec
   `e2e/attendance-pay.spec.ts` registered in the `time` shard.

## REMAINING
1. Run `pnpm e2e:shard verify` again (last run was disturbed, see
   decisions) and the new spec once on desktop and once on phone
   against a preview on port 4204.
2. Golden text: new nav labels ("Attendance in pay", "Back from long
   leave") will appear in the Setup and Time menus, so the golden walk
   text changes; regenerate the two golden files (GOLDEN_WRITE=1) and
   check that only those lines change.
3. MASTER-FEATURES.md rows for gaps 15 and 16 (append only).
4. Final report doc `docs/verification/payroll-depth-d-2026-11-30.md`.

## Exact next step
`cd apps/web && pnpm e2e:shard verify`, then build a preview on 4204
and run `E2E_BASE_URL=http://localhost:4204 flock /tmp/claude-0/heavy.lock
npx playwright test e2e/attendance-pay.spec.ts --workers=1 --trace off`.

## Test commands (all passing at this checkpoint)
- `cd packages/engine && npx vitest run tests/payroll-attendance-pay.test.ts`
- `cd apps/web && npx vitest run tests/unit/attpay.test.ts
  tests/unit/attpay-render.test.tsx tests/unit/resume.test.ts
  tests/unit/payfx-cutoff.test.ts tests/unit/pay-effects-*.test.*
  tests/unit/kernel-registry.test.ts tests/unit/leak-routes.test.ts
  tests/unit/arabic-parity.test.ts tests/unit/module-state.test.ts`
- `npx tsc --noEmit` (web, engine), `pnpm lines`.

## Failing tests
None known among the above. The e2e spec has not been run yet.

## Decisions
- Early leaving and hours below the standard are one policy (a short
  day); a day under the half-day minimum stays an absence (own policy).
- The penalty is a `violation` deduction so the Article 25 caps apply.
- Extra hours subtract overtime already in the payslip, so the seeded
  October overtime is never paid twice (seeded data moves nothing).
- Cut-off window: day after the cut-off day of the month before to the
  cut-off day of the run month; without one, the calendar month.
- An entry with its own schedule (leave advance, a loan naming its first
  month) is not moved by the cut-off day.
- Long leave threshold is a company setting (default 14), not a rule
  value; public holidays are not read for the expected day (said in the
  drawer).
- Incident: a shared `git stash` popped another builder's stash (A,
  pay-elements line) into this worktree. It was put back with
  `git stash store` (same commit d27154a); my own stash entry
  (depth-d, 06791e8) was applied and is still in the list, not dropped.
