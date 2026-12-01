# Geofence closer report (claude/c5-geofence)

Status: NOT READY: open items below (rulings 1, 2 and 5 not implemented; e2e desktop and phone, time shard, leak scan with the switch on, leak-bank-hidden, blank shards, golden hr and gm not run; API DB-backed tests not run, no PostgreSQL)

## Controller rulings: status (commit list)

| Ruling | Status | Commit |
|---|---|---|
| 3 Ruling 12 rewritten (plan doc and HANDOVER.md) | done | 7ee9b8ee |
| 4 Polygon removed (a site is a point and a radius) | done | 11f40c30 |
| 1 One in-fence rule in a shared package; delete the two others; boundary tests | NOT DONE. Server (`packages/api/src/time/geofence.ts`), client (`packages/time-client/src/site-area.ts`, `clock.ts`) and the demo reducer still run their own rules. | - |
| 2 One refusal setting; client reads it and shows the server outcome; no separate client toggle | NOT DONE. The demo WorkSites refusal toggle still exists; the server setting is not read by the client. | - |
| 5 Per-decision audit row and the manager review list ("Looks right", "Query") | NOT DONE. No audit row per fence decision; no review list. | - |

API tests run on the committed tree (after band change): `packages/api`
geofence.test.ts and clock.test.ts: 15 passed, 0 failed (2 files). The two
failures seen in an earlier full API run came from an in-progress tree and do
not reproduce on this commit. The full API suite needs PostgreSQL on 5432,
which is not up here; it was not run to completion.


Commit: see the last commit on `claude/c5-geofence` (this report is in the
commit that adds it). Checkpoint with the feature code: `b9f06a88`.

## 0. Branch reconciliation

- Local `claude/c5-geofence` was behind `origin/claude/c5-geofence` by four
  commits (the earlier closer's work). Fast-forwarded to `bdfb72b5`.
- `origin/claude/c5-geofence-alt` (`aef6462a`) was one commit ahead of the
  old local tip. That commit only registers `geo-refuse` in the audit and
  kernel lists, which `origin/claude/c5-geofence` already does. Nothing
  needed bringing over.
- `origin/claude/integration-s2` merged with both sides kept. Three
  conflicts (`demo/state.tsx`, `nav/registry.ts`,
  `tests/unit/leak-routes.test.ts`) resolved so that both the geofence mirror
  and the feature-switch mirror apply.

## 1. Inventory and what changed

Features on the branch after this work:

| Feature | Built | Route | Switch (default) |
|---|---|---|---|
| Geofence rules for clock-in (site-area geometry, rules, demo fix, override) | yes, demo state | `#/time-off/work-sites` (HR only) | Feature switch `geofence`, **OFF** |
| Record-and-flag outside the fence | yes, demo + API record | clock sheet, clock log (HR filter) | same switch, **OFF** (clock log shows geofence text only while on) |
| Company refusal of outside clock-in | yes, API (migration 952, setting default off) and demo flag | work-sites page toggle | `refuse_outside_site` **OFF**; demo `refuseOutside` **OFF** |
| Distance as a band | yes (contract `distanceBand`, API migration 953, demo) | sheet text "outside X, 50 to 200 m away" | with the geofence switch |

Switch mechanism: the geofence is a feature switch (`FeatureId "geofence"`,
area `time.work-sites`). Its Setup row and switch are on the existing
Feature switches page (`#/feature-switches`). The old separate clock-slice
switch, `geo-mirror.ts` and `GeoSwitch.tsx` are removed. The Devices page is
back to its base form.

## 2. Gates and counts

| Gate | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 (after fixing test renames) |
| `pnpm lines` | line length ok (max 80) |
| Web unit: geofence and feature-switch files (14 files, 170 tests) | 168 pass, 2 failed before fixes; the 2 feature-switch expectations were then updated to four features; re-run of those files: 18/18 |
| Web unit: full `tests/unit` | RUN IN PROGRESS at time of writing; see section 2a |
| Engine unit suite | NOT RUN |
| API suite (`packages/api`) | NOT COMPLETE. The DB-backed tests need PostgreSQL on 5432; it is not up in this environment (`pg_isready`: no response). The geofence, clock and clock-refusal API tests passed (21/21) when run by the agent. The full run hung and was stopped. |
| Contract tests | NOT RUN in full (typecheck only) |
| E2E specs (desktop and phone), `clock-geofence.spec.ts` | NOT RUN |
| Leak-scan (hidden amounts) with switch on | NOT RUN (spec updated to switch the geofence on) |
| Shards, blank shards, leak-bank-hidden | NOT RUN |
| Golden hr and gm | NOT RUN. No golden file was edited (`git diff b27cea33 -- apps/web/e2e/golden` is empty). Expected change, to verify by the controller: the Feature switches page gains one row (the geofence). Added lines expected: the geofence title, its explanation and the Turn on/off words in English, on the Feature switches section only. Removed lines expected: none. |
| Headline figures | not affected by this work; not re-run here |

## 2a. Full web unit run

Started in the background as `npx vitest run tests/unit`. Result to be
appended below by the next commit if it finishes.

## 3. Leak routes

- `#/time-off/work-sites` removed from the default walk
  (`e2e/leak-routes.d/clock.json`). Regenerated with the repo's own generator
  (`LEAK_ROUTES_WRITE=1`), not hand-edited.
- New switched-on file `e2e/leak-routes.s/geofence.json` (HR only).
- `leak-scan.spec.ts` turns the geofence on from the Feature switches page
  before walking the switched-on routes (same pattern as `switchOnFeatures`).

## 4. Security

- Refusal by URL: `clock-geo-security.test.tsx` runs the work-sites refusal
  with the switch ON, so only the role guard decides. It refuses gm, manager,
  it, employee and every grant seat; HR is the control. Clock log refusal
  covers it, employee, `it` and the grant seats without the area. Added a
  table test over `GRANTS`.
- Fix from the audit: the chairman's read-only seat could open the clock
  log by its base role (page guard) while the registry refused it. The page
  guard now applies the registry's read-only rule.
- `route-guard.test.ts`: explicit expected table for the geofence routes (no
  longer circular).
- API role refusals (403 FORBIDDEN for manager and employee) added for POST
  and PATCH work sites, PUT time-profile, and PUT attendance correction
  (`packages/api/tests/geofence-role-refusal.test.ts`, 8 tests). These ran
  alone and passed. The full API run did not complete.

## 5. Money, dates, wording

- Money stays integer fils (unchanged). No new money display on the new
  pages beyond the existing Hide-amounts scan (scan not run).
- Distance is a band everywhere it is stored or returned. Exact metres are
  not stored or returned. Old DB rows keep `geofence_distance_m` but are no
  longer read.
- Wording: no "approved" or "approval" in new English or Arabic strings.
  Arabic geofence strings carry `NEEDS NATIVE REVIEW`. Not checked: the API
  enum `CorrectionStatus` contains the wire value `approved` (pre-existing,
  not a new string; check whether it reaches a user-visible label).
- Overrides: the override note is hidden when the switch is off (the
  record is kept).

## 6. Open items (not done)

1. Three in-fence rules disagree: `time-client/src/site-area.ts` (accuracy
   aware, "unreliable"), `time-client/src/clock.ts` (no accuracy), and
   `packages/api/src/time/geofence.ts` (radius plus accuracy allowance). The
   same reading can get three answers. Needs one rule and one test.
2. The company refusal setting is not connected: the web app uses a demo
   flag, the server uses a column. No web call to `/v1/time/settings`.
3. Refusal differs between client and server (client skips refusal when no
   rule applies; server refuses no-location).
4. "Ruling 12" appears with two meanings in the docs (plan 9 says a required
   geofence never refuses; migration 952 adds refusal). HANDOVER.md still says
   "evidence, not enforcement". Needs a decision recorded in LEDGER.md.
5. Polygon: built and tested in `site-area.ts`, but no site can carry one
   (`sitePlan` passes null; the server WorkSite has no polygon).
6. No server audit row for clock-in; no manager review list on the server.
7. Work-sites API: the contract lets `manager` GET work sites (observed 200)
   while the web page is HR only. Decide and pin with a test.
8. Accuracy is kept in demo state and the photo vault, which the plan says
   is not stored. Demo only.
9. Setup: no add, edit or remove of sites or rules in the UI.
10. Stale comment `clock-state.ts` near the clock geofence default.
11. Earth-radius constant repeated in four places.
12. Golden regeneration needs the controller (see section 2).
13. E2E for both viewports not run.

## Gates, with exit codes (as of 5112f7da)

| Gate | Exit / result |
|---|---|
| `pnpm -r typecheck` | exit 0 before the polygon change; web and time-client typecheck exit 0 after it; contract typecheck exit 0 after the attendance band change |
| `pnpm lines` | exit 0 (line length ok, max 80), at 5112f7da |
| Full web unit suite (`apps/web`, `vitest run tests/unit`) | exit 1 before the last fix: 7500 passed, 2 failed, 1 skipped (7503). `boundaries.test.ts > contract-imported-once` failed (new contract imports outside src/api/contract.ts): FIXED in 5112f7da, passes. `pro-render.test.tsx > masks when amounts are hidden` failed under full-suite load and passes alone: a load-sensitive flake, not fixed. Full suite not re-run after the fix. |
| Engine unit suite | NOT RUN |
| API: geofence.test.ts + clock.test.ts (committed tree) | exit 0, 15 passed |
| API: full suite | NOT RUN to completion (needs PostgreSQL on 5432; not up here) |
| time-client unit (after polygon removal) | exit 0, 93 passed |
| E2E desktop and phone (clock-geofence.spec.ts) | NOT RUN |
| Time shard | NOT RUN |
| Leak scan with the switch on (leak-scan.spec.ts) | NOT RUN |
| leak-bank-hidden | NOT RUN |
| Blank shards | NOT RUN |
| Golden hr and gm | NOT RUN (no golden file edited) |
