# Data import (PEO-024), verification note, 30 Nov 2026

Folder `apps/web/src/dataimport`, module id `dataimport`, section
`dimport`, action prefix `di-`.

## What was built
- A people file and an opening balances file (year-to-date gross,
  year-to-date deductions, leave balance days, gratuity accrued), read
  in the browser (shared `lib/csv` parser, no upload): pick or paste,
  match columns (guessed from English and Arabic headers), dry run row
  by row (new, changed, unchanged, rejected with reason), commit as a
  numbered batch, roll back as a whole with a reason.
- Every count and every balance total has an explain drawer (the shared
  panel; its sums are checked by `contractProblems` in the tests).
- Batches live in the slice (`diBatches`); the overlay is derived from
  the batches that stand, so a roll back restores the earlier state
  exactly. Demo data, headcounts and the pay run are never touched.
- Roll back: HR asks with a reason. Setting `dataimport.rollbackNeedsGm`
  (default off): off = HR alone completes it; on = the batch waits for
  the General manager's sign off (HR or GM may withdraw). Batches and
  history are never deleted.
- HR and GM only (area `roles: ["hr","gm"]`, `noIt`; the view shows a
  wall to every other role). Only HR runs, commits and asks to roll
  back; the GM reads, signs off and may save the setting. Money uses
  `<Money/>` (masked by Hide amounts); bank accounts show last 4 only
  and never appear in audit lines, notes, reasons or explain text.
- Routes: `#/dimport`, `/people`, `/balances`, `/batch/<n>`,
  `/settings`.

## Reading of the brief to confirm
The brief reads "HR then GM sign off, or HR alone if the setting
rollbackNeedsGm is on, default off". Built by the setting's name:
default off = HR alone; on = HR then GM.

## Tests (all run)
`tests/unit/dataimport-parse.test.ts` (31: bad dates, duplicates,
missing ids, quoted commas, Arabic names, formula text, bank checks,
balances validation, rollback equals before, undo, idempotence, explain
contract), `dataimport-module.test.ts` (registry, seats, module off via
`setTenantConfig`, audit line per action with no leaks, bell and to do,
Arabic parity), `dataimport-render.test.tsx` (seats, dry run, commit,
roll back, Hide amounts). 48 pass. e2e `apps/web/e2e/dataimport.spec.ts`
written, not run (controller runs it). Typecheck of this folder clean;
no line over 80 characters.

## Registrations to remove
Everything outside the folder the controller registers for this module:
- module id `dataimport` (kernel-registry ADDED list, module-state)
- section `dimport`
- area id `setup.data-import`
- action types `di-dryrun`, `di-commit`, `di-rollback`,
  `di-rollback-sign`, `di-rollback-cancel`, `di-settings`
- state keys `diBatches`, `diSeq`, `diRuns`, `diRunSeq`, `diSettings`
- bell/task ids `di-wait:<n>`, `di-signed:<n>`
- item kinds: none. Fix kinds (FixMap): none.
- e2e shard: `dataimport` (spec `apps/web/e2e/dataimport.spec.ts`)
- Tests: `tests/unit/dataimport-*.test.ts(x)` and
  `tests/unit/dataimport-helpers.ts`
- No i18n catalogue entries (strings are in `dataimport/strings.ts`).

## Remains
Dry run count is stored per run only (no per-row log); a later batch's
diff is worked out against the state at dry run time, so rolling back an
earlier batch under a later one re-derives the overlay but does not
re-check the later batch's rows.
