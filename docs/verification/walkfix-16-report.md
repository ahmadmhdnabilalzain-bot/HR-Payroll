STATUS: NOT DONE: the golden text walk (e2e/golden-text.spec.ts, shard `golden`) fails on the HR and GM seats because the default pages changed; the golden files are not ours to edit, so the controller must regenerate them with figure proof. All three fixes are implemented, tested and pushed.

# Walkfix 16: manager walk findings F7, F8 and C

Branch: claude/walkfix-16-manager-rest (from claude/v2-integration at 0e121ca). Seat: Team manager (Arjun Menon, emp-016). Demo day: Tuesday 27 October 2026, demo clock 07:55 unless noted.

Commits, in order:
- 43d9833 Clock alerts take each status from team-status.ts (fix C)
- 6a0dfde Bell: Clear all keeps items that need action (fix F8)
- 7a20d8b Who is off: six weeks from today, one view for a leave (fix F7)

## Fix C: clock alerts disagree with the summaries

**Cause (facts).** `alertsToday` in `apps/web/src/clock/model.ts` (old line 174) raised its alerts from `liveRow`:
- "missing" when the clock passed shift start plus grace (`liveRow`, old lines 140-142). It ignored leave, the register and the day-not-ended rule. So a person with no clock-in was "missing" from 08:16 while Home, Attendance and Team showed "not recorded" until the shift ended. A person on leave could also get "No attendance logged yet, and no leave booked".
- `liveRow` never read the register. A person who was in on the register (for example Jose at 08:03) could be "missing" at 08:20 while the summaries said In.
- "late" used the same grace rule as `team-status.ts` (`flagsFor`, strictly greater than grace), so it agreed.
- The summaries (`ops/model.ts` presenceRows, Home `team-today.ts`) already read `team-status.ts`.

**What changed.**
- `apps/web/src/clock/alerts.ts` (new): `alertsToday` now takes each person's status from `teamStatuses`. Late alert when the status is late; missing alert when it is absent. Away and gap (photo or place) are unchanged, still HR and GM only, and still from the day's events.
- `apps/web/src/clock/model.ts`: `alertsToday` removed (it moved, which also avoids an import cycle, since `team-status.ts` imports `model.ts`); `alertId` exported. `liveRow` is unchanged and still exported (its own tests pin it). Nothing in the alerts uses it any more.
- `apps/web/src/clock/overlay.ts`: imports `alertsToday` from `./alerts`.
- Summaries, register data, pay figures: not changed.

**Text changed.** None in the alert wording. The late detail and the missing detail ("No attendance logged yet, and no leave booked.") are the same strings. What changes is when they appear: missing now appears only once the day has ended (17:00 for the demo), and only for absent; late now also appears for a register-only late.

**Tests.**
- New `apps/web/tests/unit/clock-alerts-agree.test.ts`: for 07:55, 08:10, 08:20, 12:00 and 17:00, every late and missing alert matches the team-status status of the same person, in both directions (alert present if and only if the status is late or absent), for the manager's team and the whole company (HR seat, which includes the people who are late). Plus a non-vacuity check that late and absent people occur. 11 tests.
- Not confirmed: that the new test fails against the old code. I did not run it against the pre-change `alertsToday`.
- Updated existing test: `apps/web/tests/unit/clock.test.ts`. Only the import of `alertsToday` moved to `src/clock/alerts`. No expectation changed.

**Exit codes.** `vitest run` on clock.test.ts, clock-alerts-agree.test.ts, team-agree.test.ts, team-status.test.ts: 0 (in the 11-file run below).

## Fix F8: notifications (bell)

**Cause (facts).**
- The bell is a union of every module's notes for the role (`home/inbox/model.ts` `inboxNotes`). There is no per-item audience filter in the merged list.
- "At risk: Unmatched bank lines older than 5 days" and "At risk: Reconciliation breaks cleared in 2 days" are OKR notes (`okr/notes.ts` `okrNotes`), addressed to the key result's owner (`assigneeId: me`). In the seed, `kr-q4-ops-2` sits under `ob-q4-ops`, owner `emp-016` (Arjun), level department, `dept-ops`. So under the existing rules they are addressed to Arjun. The walk called them finance items. The seed says operations, not finance. This part of the finding does not reproduce as a visibility bug, so I changed nothing for it.
- "At risk: a personal key result" is Arjun's own key result (`kr-p-016-fy-2`).
- Jose Reyes's residence visa is a direct-report document note (`packages/demo-data/src/wp10.ts`, `directReportsOf`), so it is team-scoped by design. Left.
- "New in Announcements" is a message in a company channel every member is in (`messages/model.ts` `messageNotes`). Left; it is company-wide, not targeted. Product decision for the owner: whether it belongs in a manager's bell at all.
- The walk's "Mark all read" marked every unread note read with no review and no way to keep an item. That is the clearing finding, and it reproduces.

**What changed.**
- `apps/web/src/home/inbox/clear.ts` (new): `waitsForAction` (level action or warning) and `clearPlan`. "Clear all" clears only informational notes; action and warning notes always stay; `stayingUnread` decides whether to ask.
- `apps/web/src/demo/state.tsx`: `notesCleared` in DemoState (persisted with the rest of the state), actions `notes-clear` and `notes-restore`.
- `apps/web/src/home/inbox/model.ts`: `bellNotes` (the list without cleared notes). `inboxNotes` unchanged; `item/resolve-work.ts` still uses it.
- `apps/web/src/home/inbox/Notifications.tsx`: bell count and list use `bellNotes`. "Clear all": if unread action or warning notes remain, shows an inline confirmation ("N unread items still need action and stay until you decide them. Clear the rest?" with "Clear the rest" and "Cancel"); otherwise clears at once with an undo toast. "Show cleared" / "Hide cleared" toggles the cleared notes; each cleared note has "Restore". Nothing is removed from the data.
- `apps/web/src/demo/audit-coverage.ts`: `notes-clear` and `notes-restore` exempt, with the same reason as the existing bell read marks (no record changes; one person's bell).

**Text changed (English and Arabic; Arabic is in the existing NEEDS NATIVE REVIEW file).**
- Removed: "Mark all as read" and "All marked as read" (`inbox.markAllRead`, `inbox.readToast`).
- Added: "Clear all", "Clear the rest", "Cancel", the confirmation sentence, "Notifications cleared", "Show cleared", "Hide cleared", "Restore" (`inbox.clear*`, `inbox.showCleared`, `inbox.hideCleared`, `inbox.restore`).
- These show only when the bell sheet is open.

**Tests.**
- New `apps/web/tests/unit/notes-clear.test.ts` (10 tests): the rule (clears informational only; keeps action and warning, read or unread; asks only when a waiting note is unread); on Arjun's seeded bell: informational notes leave the bell, action notes stay, the unread count falls, restore brings everything back, data still holds every note.
- Updated existing tests (equally specific, reason given):
  - `apps/web/tests/unit/audit-coverage.test.ts`: the base action list gained `notes-clear` and `notes-restore` (the test otherwise reported them as unknown types). No assertion changed.
  - `apps/web/tests/unit/messages.test.ts`: test title "unread chats ring the bell and Mark all as read clears it" became "…and reading them clears the count". Its assertion (reading clears unread) is unchanged.
  - `apps/web/e2e/home-me.spec.ts:23`: the button name "Mark all as read" became "Clear all". The Employee seat has no waiting notes, so no confirmation appears; the step and its expectation are otherwise unchanged.
- Not changed: `e2e/okr.spec.ts` still expects "At risk: Unmatched bank lines" in the Team manager bell, which is still shown.

**Exit codes.** `vitest run` (home-inbox, notes-clear, messages, audit-coverage): 0. e2e `nodead-bell` shard: 0 (7 passed, 7 skipped). e2e `okr.spec.ts` and `home-me.spec.ts` (desktop): 0.

## Fix F7: who is off shows one month at a time

**Cause (facts).** `apps/web/src/timeoff/TeamCalendar.tsx` held one month (`ym`). Previous and next moved it by one month; the day grid and rows were clipped to that month (`offInMonth`). It opened on the first of the next three months with anyone off, chosen once at mount. A leave across a month end was one request but clipped per month. Visibility was already right: `leaveIds` uses `visibleIds` (manager sees self plus direct reports). The component also used `new Date()` for its date arithmetic.

**What changed.**
- `apps/web/src/timeoff/window.ts` (new): integer date arithmetic on ISO dates (no `Date` objects): day numbers, weekday, add days, month days, shift month, `offIn` (a span, not a month), `groupByWeek` (each request under the week it starts in).
- `apps/web/src/timeoff/TeamCalendar.tsx`: opens on today and shows six weeks (42 days). "Previous weeks" and "Next weeks" move a week; "Today" returns to today. The month view stays as an option ("Month"). A leave crossing a month end is one row with one continuous bar. Weekends and public holidays are shaded from the existing calendar (`data.people.holidayOn`, weekend). On the phone (the existing 1000 px breakpoint) the list is grouped by week, each request once. Visibility unchanged (`leaveIds`). `offInMonth` kept as an export.
- `apps/web/src/timeoff/timeoff.module.css`: `.weekGroup`, `.weekHead` (15 px, `--text-md`), `.weekItems`.
- `apps/web/src/i18n/en/timeoff.ts`, `ar/timeoff.ts`: `prevWeeks`, `nextWeeks`, `viewWeeks`, `viewMonth`, `today`, `calendarEmptyWindow` (Arabic is in the existing NEEDS NATIVE REVIEW file).

**Text changed on the default page (Who is off, HR and GM; the phone list also).**
- Added visible: "Six weeks", "Month", "Today".
- The month name becomes a range of the six weeks (for example "27 October to 7 December 2026", formatted by `rangeText`).
- Empty state, when nobody is off in the window: "No one is off in these six weeks." replaces "No one is off in {month}.".
- Phone list: a week heading per group (a range of seven days).
- Removed as accessible names only: "Previous month" and "Next month" (now "Previous weeks" and "Next weeks"; the month view keeps the old names).
- The grid now has 42 day columns, not one month.
- Stale wording, not changed: "Meetings this month" (`today.cal.title`) sits under the six weeks. Flagged for the owner.

**Tests.**
- New `apps/web/tests/unit/timeoff-window.test.ts` (12 tests): epoch and demo day weekday (Tuesday), date round trip, month and year ends, leap year, weekend, Monday weeks, six-week span from today, a request crossing a month end as one row, grouping by week (once each), month rows, and the manager's visibility.
- Existing time-off and calendar tests unchanged and passing: `people-timeoff`, plus the meeting and leave suites in the 8-file run (110 tests).
- e2e: `meetings.spec.ts` "team calendar" walk (desktop): passed. `phone-no-sideways` (phone): passed (24).
- Not done: keyboard operation was not walked in a browser. The controls are native buttons (keyboard operable by construction). Not walked on the phone list visually.

**Exit codes.** `vitest run` (timeoff-window and the time-off and calendar suites): 0. e2e `phone-sideways` shard: 0 (24 passed). e2e `meetings.spec.ts` (desktop): 0.

## Golden walk: not regenerated (the reason for NOT DONE)

`e2e/golden-text.spec.ts` (shard `golden`) fails on HR and GM with exit code 1. Per the rules I did not edit `e2e/golden`. The Playwright output caps the difference at 20 entries per side, so it is partial. It reports:
- Added (partial): "Work", "Z" and "[aria-label] 6 waiting" (HR); "Work", "Z" (GM). Not identified; they may come from the new 42-column grid.
- Removed (partial): "Ready: download", "[aria-label] Next month", "[aria-label] Previous month", "27 October. 28 of 30 in, from the readers and phones. …", "Absent: Nimal Perera", "No attendance logged and no leave booked", "Not in yet", "28 in, 2 late, 1 absent", "3 of 5 in", "93%", "Late: Omar Farouk, Youssef Adel. Absent: Nimal Perera.", "Not in", "[aria-label] 14 waiting" (GM).

Attribution. "Absent", "Not in yet", "28 of 30 in", "93%", "3 of 5 in" are the walk-3 attendance changes already on this base (their report says the goldens were stale before that change). The who-is-off and bell lines above are from this branch. I did not run the golden shard on the base commit, so I cannot give an exact split between the two. Ask the controller to regenerate with figure proof.

Headline figures: unchanged by this branch (no pay code touched). HR "Waiting for a decision" is still 4 (the Home count reads `inbox` and the approvals, which this branch did not change; `okr.spec` "HR's Waiting for a decision stays four" passed).

## Checks (real exit codes)

| Check | Command | Exit |
|---|---|---|
| Install | `pnpm install --frozen-lockfile` | 0 |
| Typecheck | `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?` | 0 |
| Clear e2e-progress | `rm -rf apps/web/e2e-progress` | 0 (not refused) |
| Lines | `pnpm lines` | 0 |
| Unit (changed areas, 11 files, 149 tests) | `npx vitest run` on people-timeoff, timeoff-window, home-inbox, notes-clear, messages, audit-coverage, clock, clock-alerts-agree, team-agree, team-status, reflect-where | 0 |
| Unit (time-off and calendar, 8 files, 110 tests) | `npx vitest run` on the time-off, leave, meeting and part-time suites | 0 |
| Unit (per-fix runs) | fix C, fix F8, fix F7 runs | 0 |
| E2E nodead-bell | `E2E_PORT=4321 node scripts/e2e-shard.mjs nodead-bell --workers=1` | 0 (7 passed, 7 skipped) |
| E2E phone-sideways | `… phone-sideways --project=phone` | 0 (24 passed) |
| E2E phone-clock-bar | `… phone-clock-bar` | 0 (6 passed) |
| E2E desktop direct | clock, meetings, okr, home-me (`E2E_BASE_URL=http://localhost:4321 npx playwright test … --project=desktop --workers=1 --trace off`) | 0 (32 passed, 1 skipped) |
| E2E golden | `… golden --workers=1` | 1 (2 failed: hr, gm; see above) |

The preview server was built from this checkout and run on port 4321 (not 4173); `pnpm lines` and typecheck ran after the last source change.

## Not done, and why

- Golden regeneration: the rule forbids editing `e2e/golden`; the controller must regenerate.
- F8 audience: the walk's "not this manager's" items are addressed to Arjun or his team under the existing rules (see above). Changing them is a product decision (department key results to the department lead; the company announcement in a manager's bell). Not changed.
- Clock: `liveRow` still carries the old rule. It is no longer used by alerts, and its own tests pin it. Remove it in a follow-up with its tests.
- Who is off: "Meetings this month" heading; keyboard walk; phone visual walk.
- Arabic strings in the new keys: native review.

## Push

Pushed to `origin/claude/walkfix-16-manager-rest` after each fix (43d9833, 6a0dfde, 7a20d8b), and this report on top. No pull request, no deploy.
