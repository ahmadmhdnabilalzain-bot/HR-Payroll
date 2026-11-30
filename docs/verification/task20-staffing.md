# Task 20: staffing minimums (LEA-015)

## Built
- Engine `packages/engine/src/staffing/`: `staffingCheck(days, minimums)`
  (per department per day: headcount, rostered, on leave, minimum by
  department, role or shift; flag `BELOW_MINIMUM` with `shortBy`, the
  people on leave and the people rostered) and
  `staffingWouldBreach(days, minimums, request)` for leave requests.
  Whole numbers, no clocks. Tests: `packages/engine/tests/staffing-check.test.ts`.
- Server: `GET /v1/time/staffing?from&to&departmentId` (owner, hr,
  manager; a manager sees their own department only) in
  `packages/api/src/routes/time-staffing.ts`, contract in
  `packages/contract/src/routes-staffing.ts` (`listStaffingFlags`). It
  calls the engine with the same loaders as availability. Minimums on the
  server are the existing per-department `department_staffing` rows; role
  and shift minimums are web and engine only. Test:
  `packages/api/tests/time-staffing.test.ts` (passes).
- Web `apps/web/src/staffing/`: Setup (`#/staffing/setup`, versioned
  minimums per department and role, an on/off switch) and the Staffing
  screen (`#/staffing`, month nav, days below minimum, explain drawer with
  Rules used, who is on leave, who is rostered). No pay anywhere. Uses the
  same engine function on the demo's booked leave and roster.
- Port: `staffingBreachFor(state, request, data)` in `calc.ts`. The data
  is a third argument because there is no global demo data.
- Live by default (owner ruling 24dm) with no minimum set, so nothing is
  flagged and no existing figure moves until HR sets a minimum.

## Decisions
- Words are local (`words.ts`, en and ar, same placeholders) because the
  shared i18n catalogue is not mine to edit; move to the catalogue later.
- Shift minimums exist in the engine; the Setup page offers department
  and role only.
- Leave counts when booked and a full day; one-day half-days do not.

## Tests
- `apps/web/tests/unit/staffing-core.test.ts` (16 pass): reducer,
  versions, cleaning, check on demo data, manager scope, IT and employee,
  port, audit, areas and reachability, Arabic parity, no existing figure
  changes.
- `apps/web/e2e/staffing.spec.ts` written, not run.

## Shared-file edits (the only ones)
- `packages/contract/src/routes.ts`: import `STAFFING_ROUTES` and one
  group entry before `CHANNEL_ROUTES` (that test needs it last): 2 lines.
- `packages/api/src/routes/time-index.ts`: import and
  `registerTimeStaffingRoutes(app, deps)`: 2 lines.
- NOT done, controller: `api/tests/helpers/conformance-time.ts` and
  `leak-time.ts` need one hit on `listStaffingFlags` (conformance
  requires every route to succeed once).

## What remains
Wire `staffingBreachFor` into the leave request sheet (timeoff is
read-only here); e2e run; a server role and shift minimum table.

## REGISTRATION BLOCK
- module id: `staffing`; slice id `staffing`; state key
  `staffingVersions`
- action types: `stf-save`
- sections: `staffing`; itemKinds: none; fixKinds: none
- areas: `time.staffing`, `setup.staffing`
- notes: none; tasks: none
- module-level `let` files: none
- e2e spec: `apps/web/e2e/staffing.spec.ts`
- MASTER-FEATURES rows: LEA-015
- route id: `listStaffingFlags` (`STAFFING_ROUTES`)

## Registrations to remove
All lie outside my folder and are for the controller to add; to remove
the feature, delete: the `staffing` entries in kernel-registry (module,
section, areas, action, state key), module-state (none needed), the e2e
shard line, the two edits above, and leak/conformance route hits. No nav,
i18n, blank-allow entries were added by me.
