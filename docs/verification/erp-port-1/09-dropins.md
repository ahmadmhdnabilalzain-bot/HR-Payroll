# Item 9: small drop-ins

## Ported (ERP file -> MubinFlow file)

| ERP file | Engine area | Notes |
|---|---|---|
| server/system/jobs/lease.ts | packages/engine/src/joblease/lease.ts | timers injected |
| server/system/jobs/schedule.ts | packages/engine/src/joblease/schedule.ts | offset and grace from pack |
| server/chat/rules.ts | packages/engine/src/chatrules/rules.ts | wording became codes |
| server/hr/leave/tiers.ts | packages/engine/src/leavetiers/tiers.ts | table is pack data |
| server/hr/org/vacancy-calc.ts | packages/engine/src/vacancies/seats.ts | FTE in hundredths, no floats |
| server/hr/shifts/phone-clock-calc.ts | packages/engine/src/phoneclock/calc.ts | thresholds from pack |

Each area has index.ts, params/messages (`messages.ts` EN, `messages.ar.ts`
AR with the native-review header, parity tests).

## Rule packs (all status `convention`, source ENGINE_CONVENTION)

`engine-jobs` (jobs-pack.ts), `engine-chat` (chat-pack.ts), `leave-tiers`
(leave-tiers-pack.ts), `phone-clock` (phone-clock-pack.ts), `vacancies`
(vacancies-pack.ts). No value is claimed as law.

## Adapters (all additive, nothing existing edited)

- packages/api/src/jobs/leased.ts: `leasedJob(job, store, token, onDate)` and
  `memoryLeaseStore(now)`. Existing jobs do NOT lease today (in-process jobs
  are idempotent purges; delivery jobs run from one external scheduler), so
  this is a tested alternative, NOT wired into start.ts. A cross-instance
  guard needs a lease table (migration) behind `LeaseStore`: controller
  decision.
- packages/api/src/time/phone-checks.ts: weak-fix and impossible-travel
  exceptions beside the existing geofence. Policy `off` by default
  (`DEFAULT_PHONE_CHECK_POLICY`); `record` only reports an exception, never
  refuses (matches Ruling 12) and keeps no coordinate. Not yet called from
  clock-geofence.ts: one call there plus a company setting is the remaining
  wiring.
- packages/api/src/leave/tier-pay.ts: optional unpaid-day equivalent by the
  tier table. Nothing calls it; balances and payroll are untouched.
- apps/web/src/hirepol/vacancies.ts: `summarisePlan` (approved vs filled vs
  committed, free and vacant seats). No screen; the hiring module holds no
  position plan today.

## Not ported / differences

- chat: no staff chat exists in api or web (the "chat" hits are
  notifications and the concierge), so chatrules is an engine only.
- leave tiers: the ERP file is pay-by-day-of-year tiers (15 full, 30 half,
  45 unpaid), not service-length tiers as the brief guessed. Ported as is.
  The statutory sick steps stay in the payroll pack; this table is a
  convention. Unpaid equivalent is integer hundredths of a day.
- phone clock: the ERP stored every attempt with position; MubinFlow's
  geofence deliberately keeps no coordinate, so the adapter does not store.
- ERP tests for these files were not in import/erp/test (only one unrelated
  audit test), so scenarios were written from the code's documented rules.
- New AR strings: "approved" avoided (Arabic uses a "set" word).

## Tests

engine: joblease 27 (two files), chatrules 24, leavetiers 9, vacancies 14,
phoneclock 12 = 86 total; api tests/jobs-leased.test.ts 7; web
tests/unit/hirepol-vacancies.test.ts 2.

## Controller to register

Subpaths joblease, chatrules, leavetiers, vacancies, phoneclock (already in
package.json). No module ids, nav areas, state slices or audit action types.
If phone checks or leasing get wired, add audit action types then. No new
dependencies.
