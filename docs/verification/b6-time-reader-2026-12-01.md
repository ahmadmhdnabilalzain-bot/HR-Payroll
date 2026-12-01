# B6-1 Live biometric reader sync: built note (2026-12-01)

Branch `claude/b6-time`. The only connector is the Demo reader, a
fictional Demo connector; no real product is named and no compatibility
is claimed. Web: demo state only. API: one sync per call.

## What it does

- One reader interface (`ReaderConnector.pull` since a cursor) and the
  Demo reader in `packages/time-client/src/reader`. It makes punches on a
  fixed schedule from the clock passed in: each staff code in and out a
  day, one code no one holds (`9999`), one garbled line a day, and the
  ten minutes before the cursor sent again. Its 12:30 (Dubai) run fails
  "offline" on the first try; the retry answers.
- `syncRun` (pure): pull, check each punch, leave out repeats with the
  devices' own `punchKey`, map the person code through a map (`peopleMap`
  keeps codes held by one person only), Dubai time to UTC with
  `localToUtc`. Returns punches, unmatched, errors, duplicates, cursor.
  `retryPlan`/`retrySync`: at most 4 tries, waits 1, 5, 15 minutes
  (advice only; no timer).
- Contract `time-reader.ts`: registry entry (code, site, kind, active),
  sync run, sync log entry, health. Six routes under
  `/v1/attendance/readers`: list and register readers, run one sync,
  the sync log, retry a failed run (owner and HR), health (owner, HR and
  the IT seat). Error codes `READER_DEVICE_EXISTS` (409),
  `READER_DEVICE_INACTIVE` (422), `READER_RUN_NOT_RETRYABLE` (409).
  `AttendanceRecord.source` now lists `device` and `reader`.
- API: matched punches go into `device_punches` as matched and the
  attendance register as source `reader`; the rest wait as
  `awaiting-match` for the existing match route. Every write is audited
  (counts and status only, never a person code). Migration
  `2098_reader_sync.sql` (2096 is taken): `device_registry`,
  `device_sync_runs` with RLS like 2091, and the source and device-link
  CHECKs widened to `reader`. A reader whose code holds `OFFLINE` fails
  every first try, so a retry can be shown at any hour.
- Web `#/readers` behind the switch "Biometric reader sync", OFF by
  default (wall until HR or IT switches it on): the readers (the devices
  registry, reused), "Register the Demo reader", "Run the Demo reader",
  "Booked from reader" with "Why this figure", and IT's health tile
  (last sync, errors with "Why this figure"). `#/readers/runs`: the sync
  log with Retry on a failed run; `#/readers/runs/<id>`: figures that
  add up (explained) and the punch errors. Unmatched punches go to the
  existing `#/devices/match` as one import from the Demo reader.

## Tests

- `packages/time-client`: `npx vitest run tests/reader.test.ts` 14 pass.
- `packages/contract`: `npx vitest run tests/routes-time-reader.test.ts`
  5 pass.
- `packages/api`: `npx vitest run tests/reader-sync.test.ts` 12 pass.
- `apps/web`: `npx vitest run tests/unit/readersync.test.ts` 14 pass.
- E2E `apps/web/e2e/reader-sync.spec.ts` written, not run here.

## Left for the controller

The shared registrations (module map row, e2e shard, leak routes, the
register tab, web error texts, API conformance and leak lists) are in
the agent's report. Until they land, the module map, i18n error-code,
API conformance and leak suites will name the new ids.
