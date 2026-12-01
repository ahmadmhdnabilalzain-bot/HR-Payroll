# B6-3 Gamified attendance: built note (2026-12-01)

Branch `claude/b6-time`. Not committed, not pushed.

## What is built

- **Pure streak logic** (`packages/time-client/src/streaks/`, exported as
  `@payroll/time-client/streaks`). Marks are `onTime: true | false | null`.
  Null (a day off, a public holiday, leave, no record) is skipped and does
  not break a streak. A day not on time ends a run. Badges: First week on
  time (5), Ten in a row (10), Twenty in a row (20), Steady month (every
  working day on time, at least 10 working days). A badge once earned is
  kept. The leaderboard lists only people with a current streak of 1 or
  more, ranked with ties sharing a place.
- **Web module** (`apps/web/src/streaks/`). Two company switches, both off:
  - `streakOn`: the on-time block on the employee's attendance page.
  - `boardOn`: the team leaderboard. It shows only when both are on.
  Only HR and the General manager change the switches (not read-only).
  Each real change writes one audit line.
- **Attendance block**: one `<StreakBlock>` render in
  `apps/web/src/clock/MyAttendance.tsx`. It renders nothing while the
  streaks switch is off. It shows current and best streak, badges, and,
  with the team list on, the person's place.
- **Explanations**: every streak and place figure opens "Why this figure"
  (`components/explain`). The current streak is a counted working that
  adds up: working days, less those up to the last day not on time, equals
  the streak.

## Routes

- `#/streaks/setup`: the two switches (HR and the General manager).
- `#/streaks/team`: the leaderboard (HR, the General manager, and a
  manager for their own team). An employee, or IT, sees "not open".

## Defaults

Both switches are off (`STREAK_INITIAL` in `streaks/state.ts`). With both
off, nothing new renders on any existing page.

## Tests

- `packages/time-client`: `npx vitest run tests/streaks.test.ts`, 16 passed.
  Covers the weekend and holiday skip, a single late day resetting the run,
  badges not re-awarded, and the leaderboard leaving out anyone at zero.
- `apps/web`: `npx vitest run tests/unit/streaks.test.ts`, 10 passed.
  Covers the switches defaulting off, the block absent while off and present
  when on, audit on change only, the explanation sum check, and no pay or
  late wording in the streak text.
- `apps/web/e2e/streaks.spec.ts`: written, not run (desktop and phone).

## Known limits

- The streak is counted over the current month only (the attendance page's
  month). A streak that began last month starts again on the 1st.
- Badges are worked out from the marks each time and are not stored, so the
  "never removed" rule holds only while the marks themselves do not change.
- The audit lines are in English, as the other attendance audit lines are.
- Arabic strings are authored by Claude and need native review.

## REGISTRATION BLOCK

Nothing outside the named files was changed. The two navigation entries are
kept in `apps/web/src/streaks/areas.ts` and are not registered, because
adding them changes what HR and managers see before a switch is on. To
list them, the navigation owner should add `AREAS` from that file to the
navigation registry, and add `"setup.streaks"` and `"time.streak-team"` to
`areas` in `apps/web/src/streaks/kernel.expect.ts`.

## Not done

- The navigation entries (above); until then the two pages open by URL.
- Persisting earned badges in state.
- The full test suite and e2e (not run, per the brief).
