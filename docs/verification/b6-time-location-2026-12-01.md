# B6-2 Continuous location punching for field staff: built note (2026-12-01)

Branch `claude/b6-time`. Demo state only; nothing is sent anywhere. A
new, separate module: the work-from-home agent and its API are not
touched.

## What it does

- OFF by default twice over: the company switch starts off and nobody
  has agreed. A point is taken only with the switch on AND the person's
  current agreement; otherwise the reducer is a no-op and no audit line
  is written.
- `#/trail/setup` (HR acts, General manager reads): the company switch
  "Continuous location punching", the retention limit (whole days, 1 to
  90, default 30), "Delete samples older than N days" with a preview,
  "Points stored" with "Why this figure", and the privacy note.
- `#/trail/consent` (the person, for themselves): the consent text,
  Agree or Withdraw, and the append-only record of decisions, each with
  its time. The indicator says "Location punching on" while points may
  be taken and "Location punching off" otherwise.
- `#/trail/me`: the indicator, "Run the Demo location source" (adds the
  next 3 points of the demo shift, 08:00 to 17:00, one an hour, at most
  10 a shift), and the day trail as a list: place name, time, inside or
  outside a work site. No map. "Why this figure" adds inside and outside.
- `#/trail/people` (HR and General manager only): everyone on file with
  their agreement and today's points; each row opens
  `#/trail/person/<id>`. "People agreed" has "Why this figure".
- Withdrawal stops sampling at once and moves the person's points out of
  every view (archived); archived points are still deleted by the limit.
- Privacy note: what is recorded (shift only, at most hourly, at least 10
  minutes apart, rounded to about 100 m, time, place name, inside or
  outside), what is not, who sees it (the person; HR and the General
  manager; not the line manager or IT), and how long it is kept.
- Every change writes an audit line; no line holds a coordinate, place
  or point time.

## Where

- Pure logic: `packages/time-client/src/location-trail/` (schedule,
  `classifyPoint` with a copied haversine, consent gate, Demo location
  source with 6 fictional UAE places at 3 decimals, `dayCutoff`,
  `purgeBefore`, `buildDayTrail`); export `./location-trail`. Test:
  `packages/time-client/tests/location-trail.test.ts`.
- Web: `apps/web/src/locationtrail/` (module, state, areas, audit,
  explain, model, views). Words: `src/i18n/en/locationtrail.ts`,
  `src/i18n/ar/locationtrail.ts` (Arabic needs native review).
- Tests: `apps/web/tests/unit/locationtrail.test.ts` (reducers, consent
  gating, retention, audit, explain contract, a check for every "seat
  cannot open page" rule, and rendered refusals for IT and the
  employee). E2e written, not run: `apps/web/e2e/location-trail.spec.ts`.

## Limits

- The areas are `planned` (unlisted) so the default story's panels,
  search and golden walk do not change; the pages are reached by link
  and each checks the role itself from the area roles.
- The e2e file is not yet in a shard list (`e2e/shards.d/time.json`).
- The demo shift and the two work sites are fixed demo data, not read
  from time profiles or the API's work sites.
- No API route or migration: points live in the demo store only.
