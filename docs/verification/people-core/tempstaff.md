# Temp staffing (ATT-026) - verification note, 30 Nov 2026

Folder `apps/web/src/tempstaff`, module id `tempstaff`, section
`tempstaff`, item kind `tempsheet`, action prefix `tmp-`. On by default
(owner ruling 24dm: no `sectors` in the manifest). Pages of its own:
nothing is seeded into the pay run, payables or ledger, and the
slice starts empty, so headline figures do not move.

## What it does
- Agencies: name, licence number as the client wrote it, the day the
  CLIENT checked it, by whom, a review date, status. A temp can be
  scheduled only against an agency whose check is recorded, active and
  not past its review date. The app checks nothing and claims nothing
  about any authority.
- Temps (not employees; never roster, payroll, payslips or headcount):
  name, agency, trade, hourly rate agreed in fils.
- Week schedule per day and site, lift, copy last week (skips what is
  there, a suspended agency and a past review date; idempotent).
- Timesheets: start, end, break per day (overnight and 0 hours handled),
  entered by the manager, signed off or declined (with reason) by HR or
  the General manager; decline then re-enter; the rate freezes at sign
  off; a sign-off can be taken back until its period is handed over.
- Invoice check per agency and period of whole weeks: hours signed off x
  rate (rounded half up to the fil per sheet) = expected; the agency's
  total; the difference; "ready for payables" is a plain record (needs a
  note when the figures differ; blocked while a sheet waits); can be
  taken back. Nothing is posted and no payables or ledger code is called.
- Explain drawers: day count, sheet hours, expected invoice, difference.
- Seats: HR and GM everything; manager their own site's schedule and
  timesheet entry, no rates or totals; IT sees agencies and counts per
  day only, no names, no pay, cannot open timesheets or the invoice
  check; employees are shut out. Hide amounts masks all money.
- Audit: one line per action, reference only (AGY-, TMP-, TS-), never
  name, licence number, rate, hours, total, reason or note.
- Strings live in `tempstaff/strings.ts` (en and ar, same placeholders)
  so no shared catalogue is edited.

## Tests run
`cd apps/web && npx vitest run tests/unit/tempstaff` : 3 files, 53
tests pass (tempstaff-hours.test.ts, tempstaff.test.ts,
tempstaff-render.test.tsx). `tsc --noEmit` clean, line length clean.
NOT run: the e2e spec `e2e/tempstaff.spec.ts` (written, unrun).

## Registrations to remove (ids the controller must register outside
## the folder; delete these to remove the module cleanly)
- tests/unit/kernel-registry.test.ts: module `tempstaff`; section
  `tempstaff`; item kind `tempsheet`; area `time.tempstaff`; notes id
  `tempstaff`; tasks id `tempstaff`; action types tmp-agency-add,
  tmp-agency-check, tmp-agency-status, tmp-worker-add, tmp-worker-rate,
  tmp-worker-active, tmp-place, tmp-unplace, tmp-copy-week,
  tmp-sheet-enter, tmp-sheet-sign, tmp-sheet-decline, tmp-sheet-reopen,
  tmp-invoice-total, tmp-invoice-handoff, tmp-invoice-take-back; state
  keys tmpAgencies, tmpWorkers, tmpPlaces, tmpSheets, tmpInvoices; slice
  `tempstaff`.
- tests/unit/module-state.test.ts: no module-level `let`/`var` (nothing
  to review).
- scripts/e2e-shards.mjs: spec `tempstaff` (e2e/tempstaff.spec.ts).
- Nothing else: no nav, i18n, tenant or demo file was edited.

## Remains
Run the e2e spec on desktop (it skips phone). No pack setting, no
payables integration (by design: a record only).
