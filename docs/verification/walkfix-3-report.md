STATUS: NOT DONE: the e2e time shard ran once and did not pass (116 passed, 8 failed, 24 skipped); see the shard section below.

# Walk fix 3: one attendance definition for Home, Attendance today and Team today

Branch: claude/walkfix-3-attendance. Demo day Tuesday 27 October 2026, manager Arjun Menon (emp-016), direct reports Jose Reyes (emp-017), Rafiq Hossain (emp-018), Shamma Al Zaabi (emp-019), Nimal Perera (emp-020). Demo clock at its start, 07:55.

## Step 1: facts (before any change)

Each place reads its own computation:

- **Home card "My team today"** (`home/board/tiles.ts` myTeamTile, via `home/inbox/team-today.ts`). Population: the seeded direct reports (`d.home.teamToday`, `packages/demo-data/src/wp10.ts`), so four people, manager excluded. Data source: the seeded register `c.attendance` for 27 October, overlaid by the clock's `liveRow` only where the clock decides. Words: present is "At work since HH:MM"; the overlay's not-yet and absent both became "No attendance logged yet"; no seeded record became "No record today". Count: present only, so "2 of 4 at work".
- **Attendance today** (`ops/AttendanceToday.tsx`, `ops/model.ts` presenceRows). Population: `visibleIds` for the manager, which includes the manager, so five people. Data: `t.days` (the same register) with `liveRow` overlaid. Lateness was measured from a hard-coded 08:00 (480 min) with grace 15. No seeded record meant "absent", whatever the time of day. The overlay said "not-yet" (Not in yet) for anyone who starts the day not in, which is Jose, overriding his seeded 08:03.
- **Team today** (`ops/TeamToday.tsx`, `ops/model.ts` teamToday). Same population and same presenceRows, so five people. "Now" counted present and late as in, and absent as absent. Attendance % was in over the five, including the manager.

Why they disagree: different populations (four reports on Home, five including the manager on the ops pages); different rules for a missing record (Home "no record", ops "absent" before the day ended); the clock overlay overrides the register for Jose only on the ops and Home pages in different wording; and lateness used a fixed 08:00 instead of the shift start.

Probe result at the default clock (07:55), old code: Home "2 of 4 at work", Jose "No attendance logged yet", Nimal "No record today". Attendance: 3 of 5 in, Jose "Not in yet", Nimal "Absent". Team: "3 in, 0 late, 1 absent", Absent: Nimal, 60%, headcount 5.

Note: the walk brief reported Attendance as "4 of 5 in" with Jose "In at 08:03". I could not reproduce that on the same state. At the default clock, the old Attendance page shows 3 of 5 with Jose "Not in yet" (the clock overlay overrides his register). Team and Home already matched the brief's other numbers.

## Step 2: the single definition

`apps/web/src/clock/team-status.ts`. It is the attendance-log module (clock events plus the register). Functions: `directReportIds`, `teamStatuses(d, s, ids, date)`, `teamOn(d, s, managerId, date)`, `countsOf`, `isInOffice`. Statuses, decided in this order:

- In or Late: a clock-in exists for the day (a clock event, else the register). Late is more than the grace (`d.clock.graceMinutes`, 15) after the shift start. No shift means not late.
- On leave: booked leave covers the day (inclusive of first and last day), or the register says leave.
- Absent: the register marks absent-unpaid, or the day has ended (a past date, or today at or after the shift end) with no clock-in and no leave.
- Not recorded: no clock-in, and the day is not over.

Only employed people (joined on or before the day, not left before it) are on the team. The manager is never a member. The function reads `s.clockNow` and `todayOf(d)`; no `Date` is used.

Wiring: Home (`team-today.ts`, board tile, inbox card), Attendance today (`ops/model.ts presenceRows`) and Team today (`ops/model.ts teamToday`) all read it. Names and titles on Home still come from the seeded roster. `ops/model.ts rosterIds` gives a manager their direct reports; HR and the GM keep their company-wide population, with each status from the same function.

Not changed: `liveRow` and the clock alerts (`clock/model.ts`) keep their old rules, because alerts are outside the three summaries. A clock alert can still say "missing" for someone the summaries show as In. Recommended follow-up, needs a decision by the owner.

No seeded records were edited. No pay figure, no page permission, no HR "Waiting for a decision" count changed. The "My team's requests" and "Reviews due" cards are untouched.

## The three numbers, before and after (manager, 27 October, 07:55)

| Place | Before | After |
|---|---|---|
| Home "My team today" | "2 of 4 at work"; "Jose Reyes: No attendance logged yet" | "3 of 4 in"; "Nimal Perera: Not recorded" |
| Attendance today | "3 of 5 in" (lede); Jose "Not in yet"; Nimal "Absent" | "3 of 4 in"; Jose "In" 08:03; Nimal "Not recorded" |
| Team today | "3 in, 0 late, 1 absent"; "Absent: Nimal Perera"; 60%; headcount 5 | "3 in, 0 late, 0 on leave, 1 not recorded, 0 absent"; "Not recorded: Nimal Perera"; 75% "of 4 people shown are in"; headcount 4 |

At 17:00 Nimal's day has ended and he becomes "Absent" on all three screens.

## Text lines that changed (golden walks, GM and HR; the same 23 lines per walk)

Measured by running the golden text spec on the base commit and on this branch (scratch directories, golden files untouched):

- "28 of 30 in, from the readers and phones" becomes "29 of 30 in, from the readers and phones" (HR and GM Attendance lede).
- "Not in yet" becomes "Not recorded" (3 occurrences per walk).
- "Absent: Nimal Perera" (line removed); "Absent" chip removed; "Not in" and "Not in yet" chips become "Not recorded".
- "No attendance logged and no leave booked" removed (Nimal is no longer absent at that clock time).
- "28 in, 2 late, 1 absent" becomes "29 in, 2 late, 0 on leave, 1 not recorded, 0 absent".
- "3 of 5 in" becomes "4 of 5 in" (a department roll-up); "93%" becomes "97%" (the company Attendance tile).
- "Late: Omar Farouk, Youssef Adel. Absent: Nimal Perera." becomes "Late: Omar Farouk, Youssef Adel. Not recorded: Nimal Perera. Absent: No one."
- New: "of 30 people shown are in" (Attendance tile sub-line), and "08:03" (Jose's clock-in in the HR roster).
- Two header numbers ("26", "27") shift with the same walk.

The committed golden files already differ from the base commit by about 2,800 lines (unrelated to this change, present before it). They are not regenerated here; the controller should regenerate them with figure proof.

New strings (English and Arabic, Arabic marked NEEDS NATIVE REVIEW as in the existing `ar/swOkrOps.ts` header): `opsPresNotYet` changed to "Not recorded" / "غير مسجَّل"; `opsTeamNowCounts`; `opsTeamLateAbsent`; new `opsTeamShareOf`, `opsTeamInAt`, `opsTeamLateAt`. English-only: `ofIn` ("of {n} in") in the board words, matching the existing English-only board tiles. Removed unused keys: `inbox.teamAtWork`, `inbox.teamOnLeave`, `inbox.teamAway`, `inbox.teamNoRecord` (English and Arabic).

## Tests

New, all pass:
- `tests/unit/team-status.test.ts` (14 tests): direct reports exclude the manager; leavers excluded; In from register; In from clock event; the late boundary (08:15 in, 08:16 late); Late from register; On leave covers first and last day and not the day after; the seeded unpaid-leave day counts as On leave; Absent from absent-unpaid mark; Not recorded before shift end; Absent at shift end; IT role counts no clock events; counts sum.
- `tests/unit/team-agree.test.ts` (4 tests): the three screens name the same people in the same statuses at 07:55 and 17:00; 3 of 4 in and the tile text; Jose In at 08:03 on every screen.

Updated (old expectation, new value, reason):
- `ops-bb4.test.ts` "counts present, late, absent, on leave and remote": `[27,2,1,0,0]` becomes `[27,2,0,0,0,1]` with a `not-yet` count, because emp-020 has no record and the day is not over at 07:55.
- `ops-bb4.test.ts` exceptions: the absent exception for emp-020 is removed (Not recorded, not absent); late exceptions unchanged.
- `ops-bb4.test.ts` "a manager sees only their team": `[016..020]` becomes `[017..020]`, the manager is not a member.
- `ops-bb4.test.ts` team today call signature updated; expectations unchanged.
- `clock.test.ts` "updates Team today from a clock event": call signature only, same expected values.
- `reflect-where.test.ts` "makes the Home card and Attendance agree on whether Jose is in": was Home "no-record" (asserting the bug); now Home and Attendance both say In at 08:03.

Full web unit suite: `apps/web: npx vitest run tests/unit` = 598 files passed, 7216 tests passed, 1 skipped (the skip is a pre-existing conditional in `builder-words.test.ts`).

## Checks (exit codes)

- `pnpm install --frozen-lockfile`: 0
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?`: exit=0
- `rm -rf apps/web/e2e-progress` (not refused), then `pnpm lines`: `line length ok (max 80)`, exit 0
- Unit suite (time, attendance and home included): 598 files, 7216 passed, 1 skipped (see above)
- `node scripts/e2e-shard.mjs serve` on port 4300, then `e2e-shard.mjs time`: failed, `{"failed":8,"skipped":24,"passed":116}`

Time shard failures:
- 4 × `e2e/devices.spec.ts` (desktop): `browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh`. WebKit is not installed in this container; environment, not this change.
- 2 × `e2e/planning-wp25.spec.ts` (desktop and phone): deep-equality mismatch. The same spec fails the same way on the base commit (run on a separate worktree of c85585e, port 4301), so it predates this change.
- 2 × `e2e/wfh-agent.spec.ts` (desktop and phone): a strict-mode clash between two open dialogs inside the shard. The spec passes alone on this branch (2 passed) and alone on the base commit (passed), so this is shard ordering, not a regression I could reproduce.

The shard is not passed, so the status above is NOT DONE. The golden shard was not required; I ran the golden text spec in write mode only to list lines.

## Not done or to decide

- The shard did not pass (above). Re-run the time shard in a clean container with WebKit installed to confirm the devices specs.
- Clock alerts (`liveRow`, "missing") still use the clock-only rule and can disagree with the summary (for example Jose at 08:40 with no clock event: alert "missing", summary "In" 08:03). Owner decision.
- Booked unpaid leave on a day the register marks absent-unpaid counts as On leave. This is the decision taken; confirm.
- `d.home.teamToday` (package seed) still supplies Home's names and titles; its status fields are no longer read by the app.
- Golden files were not regenerated.
