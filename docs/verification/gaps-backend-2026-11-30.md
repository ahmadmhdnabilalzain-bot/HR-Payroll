# Backend leftovers (task 28): built, 30 Nov 2026

Branch `claude/build-gaps-backend`. No change to headline figures; no web
screen changed except error texts (en and ar) for the new codes.

## (a) Device match writes an attendance row
- Migration `2095_device_attendance.sql`: `attendance.source` allows
  `device`; `device_punch_id` link with a unique index (one punch, one row).
- `src/time/device-attendance.ts`, wired in `routes/time-devices.ts`.
- Owner: `employee_id` is the matched employee; `created_by` is the person
  who confirmed the match. 'in' opens a record (409 if one is open), 'out'
  closes the open one. Locked day: 409 `TIMESHEET_LOCKED`. Unmatched and
  declined punches write nothing. Audit carries ids only.
- Tests: `tests/device-punches.test.ts` (row, repeat, lock, other company,
  declined).

## (b) BI feed allow-list
- Migration `2094_bi_dataset_allow.sql` (per company, API key, dataset;
  row-level security). `src/bi/allow.ts`, `policy.ts` reads it: an empty
  list denies all. Routes `getBiAllowList`, `setBiAllowList`
  (`/v1/bi/allow-list/{id}`, owner, MFA, audited), contract schemas and
  examples. Audit allow-list accepts the `bi:read` and `bi:pay` scopes
  (creating a BI key returned 500 before).
- Tests: `tests/bi-allow.test.ts`; tenancy seed row added.

## (c) Messaging channel and privacy removal routes
- Migration `2096_messaging_privacy.sql` (five tables, row-level security).
- Contract: 10 routes, schemas, examples, error codes (en and ar texts).
- API: `messaging-channel/`, `privacy-removal/`, two lines in `app.ts`.
  Removal is refused while `retention.removalOnRequest` is off (default).
  The Demo channel records and sends nothing; phones are stored as hashes.
- PII scrub test `tests/messaging-privacy-pii.test.ts`: seeded fictional
  phone, email, name and id appear in no stored or returned payload,
  audit entry or log.
- Not built: a signed-off removal records the engine report but does not
  erase stored records (the web demo does the same).

## (d) Hiring workflow
- Expense was already the wired type (`workflow/wired.ts`, expense claim
  form asks `customRoute` first; default chain unchanged). Tests pass.
- Shard misses fixed in `apps/web/scripts/e2e-shards.mjs`:
  `session-reminder` only in `session`; `waiting-count` in `requests`.

## Gate
`pnpm lines`, `pnpm -r typecheck`, web unit (4 failures were the 3
ui-conformance ratchet tests, ignored by instruction, and i18n codes, now
fixed), contract 226, time-client 75, api leak, tenancy, bi, device,
messaging suites pass.

## Known, not from this task
- `tests/conformance.test.ts` fails before and after (ZodError, ledger
  templates 'only an expense has a CT tag').
- Engine: 3 failing tests in the connectors files (a `Date` in the Dynamics
  header, the word 'certified' in comments, a contribution proration test).
- Postgres integration suites need a database and do not run here.
- Arabic error texts need native review.
