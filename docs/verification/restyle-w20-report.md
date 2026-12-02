STATUS: NOT DONE: ops-bb4 e2e fails on both projects, no-dead-clicks only partly ran (202 of 1494), and the conformance rows are not re-measured.

# Restyle w20: report

Branch `claude/restyle-w20`, merged with `origin/claude/join-final` at
`2d8a96e0` (merge commit `3dd170fc`). Brief: `docs/briefs/RESTYLE.md` and
`RESTYLE2.md` on `origin/claude/controller-briefs`.

## Folders (one commit each)

| Folder | Commit | Screens (page address) | Status |
|---|---|---|---|
| schedule | 1674cace | #/schedule/list, #/schedule/log (also detail, new, recipients) | done |
| ops | 8d0c7707 | #/time-off/attendance, #/me/schedule, #/time-off/schedules, #/time-off/team-today | done, see open items |
| partleave | 8d0c7707 | #/partleave/book, mine, setup, signoff, off wall | done, see open items |
| wfhagent | 8d0c7707 | #/wfh-agent/people, #/wfh-agent/me | done |
| airticket | 0ca370d7 | #/airticket/register, setup, claims, my | done |
| clock | 0e2c00b9 | #/time-off/clock-log, #/me/clock, #/me/attendance | done |
| absence | 9938d8f9 | #/absence, balances, bradford, person/emp-017 | done |
| shifts | 324898cd, 00f0119d | #/me/shifts, #/time-off/shifts (+ pay, reports) | done |
| dayrules | 6f5e719e | #/dayrules, #/dayrules/days | done |
| labourrules | 55145767 | #/labourrules/exit, hire, reference, notice | done |

`clock/team-status.ts` (route #/setup/erp/teams) was not touched: it is a
shared definition, and its screen lives outside this folder.
`clock/WorkSites.tsx`, `GeofenceReview.tsx` and `GeoGate.tsx` were not touched.

## Checks

- `pnpm -r typecheck`: exit 0 (final run, after the labourrules merge).
- `pnpm lines`: exit 0 (max 80).
- Unit tests, all touched folders: 17 files, 203 tests passed (partleave, guide-titles, wfhagent, wfhagent-render, ops-bb4, team-agree, projects-mine, schedule, blank-walls-s, shifts, shift-change, rotation, dayrules-logic, dayrules-render, labourrules, labourrules-render, tenant-wps). Clock: 11 files, 141 tests passed. Absence: 3 files, 43 tests passed. Airticket: 19 tests passed.
- E2E (vite preview of this checkout, port 4187, stopped afterwards):

| Spec | Desktop | Phone |
|---|---|---|
| airticket | 0 | 0 |
| clock | 0 | 0 |
| dayrules | 0 | 0 |
| labour-rules | 0 | 0 |
| partleave | 0 | 0 |
| shifts | 0 | 0 |
| wfh-agent | 0 | 0 |
| ops-bb4 | **1** | **1** |
| phone-no-sideways | n/a | 0 (24 passed) |
| no-dead-clicks | incomplete: 202 passed, 0 failed, 1292 not run | n/a |

- Screenshots: `docs/design/visual-v2/restyle/w20/` (40 JPEGs, under 100 KB each,
  named `<folder>-<page>-<1440|390>.jpg`). The verification worker looked at
  each one. I did not view them myself.

## Open items (not fixed)

1. **ops-bb4 fails** on both projects: `getByText("Absent: Nimal Perera")` is
   not found on the attendance route. The exception line markup in
   `ops/AttendanceToday.tsx` is the same as on join-final (`<strong>` with the
   same key), so the restyle is unlikely to be the cause. The likely cause is
   join-final's attendance-definition change (`clock/team-status.ts`). I have
   not confirmed this by running the spec on the base commit.
2. **no-dead-clicks** was only partly run (202 of 1494 tests). It needs a full
   foreground run.
3. **Screenshot issues seen by the verification worker, not fixed**:
   - `ops-today-1440` and `ops-attendance-1440`: an empty card on the left of
     the Unexplained panel.
   - `absence-main-1440` and `partleave-book-1440`: the empty-state box has a
     dark top border. This comes from the shared `Guide` template, which is
     outside these folders.
4. **Conformance rows not measured.** `apps/web/tests/unit/ui-conformance.baseline.json`
   and `docs/verification/ui-conformance.latest.json` are unchanged. The
   affected rows need re-measuring once a dev server is available.
5. **Pre-existing rule breaches left in place** (not introduced by this work):
   `new Date()` in `ops/Schedules.tsx` (line 149), `ops/TeamToday.tsx` (line 85)
   and `ops/model.ts` (line 79, off limits), and in `clock/MyAttendance.tsx`
   (month-start and month-name lines). Removing them needs a date helper from
   outside these folders.

## Kit gaps and dependencies outside these folders

- `StatTile` has no container option, so clickable filter tiles (ops
  attendance) may be read by the dead-click check as cards with no control.
- `ui/templates/Guide` still draws the old bordered box (airticket empty
  states; the dark-border item above).
- No kit route-link tab component. `shifts`, `partleave`, `labourrules` and
  `schedule` use local token styling for their sub-navigation.
- `labourrules`: "Why" opens the shared `ui/Drawer`, not a kit `Sheet`. Form
  fields use `people/hiring/hiring.module.css`.
- `absence/PayImpact.tsx` (pay folder) still uses classes kept in
  `absence.module.css`; its owner should restyle it and then they can go.
- `clock/ClockCard.tsx` is also rendered on home (`home/EmployeeHome.tsx`), so
  the home clock card changes look too. Check it at 390 and 1440 px.
- `clock/Sheets.tsx`, `Bars.tsx`, `AttendanceNotice.tsx` and the streak block
  are still on the old look.
- The airticket worker reports 27 typecheck-level state/route type errors in
  its files (`atClaims`, `atSettings`, `hrefOf 'airticket'`). Those are in lines
  it did not change. The final `pnpm -r typecheck` is exit 0, so they must be
  resolved in a way the final check does not show; this was not investigated.

## Merge

`claude/join-final` was merged at `2d8a96e0`. One conflict, in
`clock/ClockCard.tsx`: join-final's version was taken and the kit card, header
and waiting chips were re-applied on top. Join-final's wording, i18n keys and
logic are kept. Unit tests and typecheck pass after the merge.

## Strings

None added. No visible wording changed.

## Tests

None changed. No test was weakened, skipped or deleted. No allow-list or
baseline entry was added. `apps/web/e2e/golden` was not touched.
