# B6 time: closer report (2026-12-01)

Branch `claude/b6-time`. Code head when this was written: `262459c`
(the commit that adds this file sits on top of it). Demo state only; no
real service is called; the reader is the Demo connector.

Status: NOT ready to merge. The gates that were run pass (see counts),
but the brief's shard, leak-bank-hidden, blank-shard and leak-scan-with-
switches-on items were not run, and some brief items are only partly
met. The "not done" list below is the honest list.

## 1. Inventory: what exists

| Feature | Built | Notes said missing or not run | Done in this session |
|---|---|---|---|
| B6-1 Live biometric reader sync (readers) | Demo reader, sync, retry, sync log, match handoff | e2e not run | e2e run and fixed, desktop and phone pass |
| B6-2 Continuous location punching (trail) | consent, retention, day trail, HR people list | areas unlisted, e2e not run, not in a shard | areas live behind the gate; e2e run, desktop and phone pass |
| B6-3 Attendance streaks and team board (streaks) | streak logic, badges, two switches, team board | nav entries not registered, e2e not run | areas registered behind the gate; IT refused streak setup; e2e run, pass |
| B6-4 Mileage claims from distance (mileage) | setup, Demo distance connector, claim sheet | setup area was visible with the switch off; e2e not run | gate applied; e2e run, pass |
| Time switches page (b6) | new in this session | n/a | planned area (URL only, not in navigation); gate-free |

## 2. Switches and defaults

Every switch is OFF by default. Each feature keeps its own switch in its
state slice; `apps/web/src/b6/gate.ts` mirrors them for navigation.

| Feature | Switch | Default | Where it is turned on |
|---|---|---|---|
| readers | Biometric reader sync | off | its own page `#/readers` (HR, GM and IT can open the page; IT runs the health tile) |
| location | Continuous location punching | off | `#/trail/setup` (HR) |
| streaks | Attendance streaks | off | `#/streaks/setup` (HR, GM) |
| board | Team board | off, needs streaks on | `#/streaks/setup` (second switch) |
| mileage | Mileage claims from distance | off | `#/mileage/setup` (HR, GM) |
| b6 | Time switches page | always reachable by URL, not in navigation | `#/b6` (HR, GM) |

With the switches off: no B6 area is in navigation, All pages, or search
(`b6AreaOn` in `nav/registry.ts`). Each B6 page reached by its URL shows
its own "switched off" state and holds its own switch. Nothing live was
removed or reworded.

## 3. Gates (real runs on this head)

- `pnpm -r typecheck`: exit 0, 0 `error TS` lines.
- `pnpm lines`: "line length ok (max 80)".
- Web unit suite `npx vitest run tests/unit` (apps/web): 593 files,
  7264 tests passed, 1 skipped, 0 failed (final run).
  One earlier run failed one seeded fast-check case in
  `tests/unit/payables-rules.test.ts` ("holds the invariants over any run
  of steps"). It is an existing randomised property test, not a B6 file.
  It passed in three solo runs and in the final full run. Not fixed; it
  is a flake to watch.
- Engine suite `packages/engine` `npx vitest run`: 120 files, 1727 tests
  passed, 0 failed.
- E2E, B6 specs, built app served on port 4399 (not 4173), one worker:
  - desktop: 15 passed (reader-sync 2, location-trail 3, mileage 2,
    streaks 8).
  - phone: 14 passed, 2 skipped by design (two mileage cases are
    laptop-only in the spec, `mileage.spec.ts` lines 31 and 48).
- Golden text (`e2e/golden-text.spec.ts`, desktop, not rewritten):
  hr passed, gm passed. With switches off: added lines = none, removed
  lines = none. No golden file was edited.

## 4. Changes this session (for the reviewer)

- `apps/web/src/b6/gate.ts`: the one switch mirror and the area gate.
- `apps/web/src/b6/switches/`: the Time switches page (planned area).
- `apps/web/src/nav/registry.ts`: gate in `isReachable`; URL fallback
  for `readers` and `b6` sections (previously any seat could open them).
- `apps/web/src/views.tsx`: section gate hook (empty map now).
- `apps/web/src/locationtrail/areas.ts`: all three areas live (gated).
  Before this, two of them were `planned`, so their URLs fell through
  to "open" for every seat (a real hole, now closed).
- `apps/web/src/streaks/`: areas registered; `setup.streaks` refused to
  IT (`noIt`).
- `apps/web/src/readersync/areas.ts`: the readers page opens to HR and GM
  as well as IT (see decisions).
- Tests: `tests/unit/b6-refusal.test.ts` (45 refusal-by-URL checks,
  each fails if the guard is removed); `tests/unit/locationtrail.test.ts`
  default-story check now asserts the gate, not the old `planned` status;
  `tests/unit/readersync.test.ts` role expectation; kernel expectation
  files for `b6` and `streaks`.
- Generated: `e2e/leak-routes.d/*` and `e2e/leak-routes.t/*` (via the
  sanctioned `LEAK_ROUTES_WRITE=1` writer). The `mileage` and `readersync`
  leak files were removed, and the `b6` file added, because the writer
  lists routes with the switches off.
- Module map row for `b6-switches`; Setup home line `b6.switches`.

## 5. Decisions taken (business-visible, owner to confirm)

- The readers page opens to HR and GM (read) as well as IT; the health
  tile and the run log stay IT's. This follows the reader-sync spec
  ("HR reads the same page") and the module's `READER_ROLES`. An earlier
  unit test said "IT's panel only"; it was updated to the current rule.
- Off-state B6 pages are reached by URL and say "switched off". Nav does
  not show them. This follows the specs, which open the switch pages
  directly.
- The Time switches page is not in navigation, so the golden story
  adds no lines.

## 6. Not done

- Shard runs not run: time, core, people, pay, and the others. Only the
  four B6 specs and the golden text were run.
- `leak-bank-hidden` not run. `blank` shards not run.
- The Hide-amounts leak scan with switches ON is not covered: the leak
  route list is generated with switches off, so the mileage and reader
  routes are no longer walked at all. A switch-on route list needs a
  generator change (not made here).
- Integer fils: the mileage rate is kept as whole fils; no full audit of
  every money value on the new pages was done.
- Words: no "approved" or "approval" in user-facing text (checked by grep
  on the B6 files). Full British-spelling pass not done. Arabic strings
  are marked NEEDS NATIVE REVIEW; not reviewed by a native speaker.
- Refusal tests check the route guard (`mayOpen`, `mayOpenPage`,
  `mayOpenBoard`), not the rendered page for each seat.
- Date calls in `packages/time-client` pure helpers (`new Date(ms)`
  formatting) were left as they are; they read no clock.
- Not merged; no pull request; not deployed.
