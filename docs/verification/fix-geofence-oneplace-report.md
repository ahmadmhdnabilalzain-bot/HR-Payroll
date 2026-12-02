STATUS: DONE

# Fix: one-place test, geofence refusal audit

## What the fix is
- `ReqCtx.afterRollback(fn)`, `packages/api/src/http/context.ts`. Type
  `AfterRollback` near line 52; field documented in `ReqCtx` (~line 101);
  `rollbackWriter` (~line 320) builds it on the existing cleanup list.
  It runs after the request's own transaction has rolled back, in
  `withTenant(db, { companyId, userId }, fn)` for the request's tenant
  company and user. A failure is logged (`cleanup.failed`), not raised.
- Tenant routes only (`inTenant`, `runWithKey`). Public and user-only
  routes get a stub that throws. Channel actors (`channels/actor.ts`)
  get a stub too.
- `packages/api/src/routes/attendance.ts`: `inNow` no longer imports
  `withTenant` or `Db`, and takes no `db`. It calls
  `ctx.afterRollback((tx) => timeAudit(...))` on OUTSIDE_SITE_REFUSED.
  The `clockIn` registration is `register(app, deps, "clockIn", inNow)`.

## Scope
The write uses the same `withTenant` as the request, with the company
from the resolved tenant and the user from the authenticated caller, so
row-level security applies as before. No unscoped query, no widened
scope, no allow-list entry, the one-place test is unchanged.

## Tests
- `tests/one-place.test.ts`: 5 of 5 pass, exit 0 (unchanged file).
- `tests/clock-refusal.test.ts`: "with the setting on, an outside
  clock-in is refused" now asserts: no attendance row was written; exactly
  one new `clock.refused-outside-site` row, with company = the seeded
  company, actor = the employee's user, entity = the employee; and the
  row is invisible to another company under RLS.
- Mutation check: with the post-rollback write disabled, that test
  fails (`expected +0 to be 1`). Restored afterwards.
- Geofence and attendance files (`clock-refusal`, `geofence`,
  `geofence-role-refusal`, `attendance`, `clock`, `clock-math`,
  `time-e2e`): 37 of 37 pass, exit 0.

## Whole API suite
`pnpm vitest run` in packages/api, exit 0 (background run, log
`/tmp/api-full.log`): Test Files 315 passed (315); Tests 2832 passed |
50 skipped (2882); duration 991 s. The log also has one warning,
`Timeout terminating forks worker ... posting.test.ts`, which did not
fail the run.

## Checks
- `pnpm install --frozen-lockfile`: exit 0.
- `pnpm -r typecheck`: exit 0.
- `pnpm lines`: exit 0 ("line length ok (max 80)"). The
  `rm -rf apps/web/e2e-progress` step was refused by the permission
  classifier and was not run; `pnpm lines` ran anyway.

## Notes
- The brief names commit 75905aef, which is not in this checkout.
  The after-rollback audit was added in 32ba736e; 63ac660d is also
  present.
- Commit message omits the model identifier, per the rule against model
  names in pushed artifacts; the Claude-Session line is included.
