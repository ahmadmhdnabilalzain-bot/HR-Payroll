STATUS: NOT DONE: 2 of 7 failing tests need a decision outside this brief (ops-attendance-today-board, cover); the other 5 pass on desktop and phone.

Worker W6, branch claude/flowfix-w6, base origin/claude/design-joined-c (3e7adf66).
Preview server: E2E_PORT 4311, this checkout's build.

## Per test

| # | Spec : test | Project | What changed | What I put back (file) | Result now |
|---|---|---|---|---|---|
| 1 | asks-bb1.spec.ts:13 salary certificate: employee asks, HR then the GM sign off | desktop | Restyle put the document link (`OpenDocument`) inside the row link. The inner link sat over the row's centre, so the GM's click opened "Document" (missing) instead of the letter. | `apps/web/src/people/papers/Letters.tsx`: the first column shows the letter name as text; the row is the only link (commit e05fb7eb) | PASS (whole file: 8 passed, 6 skipped by design, exit 0) |
| 2 | audit-room.spec.ts:55 inspection pack: one page per month, not a filing | desktop, phone | Each inspection section had a named wrapper (`Labelled`) and a named card with the same name: two regions with one name (axe landmark-unique). | `apps/web/src/reports/inspection/Pack.tsx`: the card is the only region, named by its own heading (commit 3fb32ca9) | PASS desktop, PASS phone (exit 0) |
| 3 | ops-bb4.spec.ts:19 ops-attendance-today-board | desktop, phone | NOT a restyle change. Commit 8fa3ac1e ("one team status definition", on this base branch) made a no-show before the shift end "Not recorded", not "Absent". The spec still expects "Absent: Nimal Perera". The same commit updated `tests/unit/ops-bb4.test.ts` to the new rule ("Was absent 1 ... now Not recorded"). | Nothing changed. Cause is in `apps/web/src/clock/team-status.ts` (outside my folders). | FAIL desktop, FAIL phone (exit 1). Needs a decision: update the spec's line to "Not recorded" (matches the unit test and the Home card), or change the rule back. |
| 4 | pension-extras.spec.ts:74 HR prepares the journal once; the same month is refused again | phone | On the phone the bottom bars covered the last block of the report (the journal's "Prepare pension journal" button): Playwright reported `nav[data-vt=phone]` intercepting clicks. | `apps/web/src/reports/pension/PensionReports.tsx` and `pension.module.css`: the journal gets the phone's bottom room (commit 8088ecf1). The disabled rule (one journal a month, refused again) is unchanged. | PASS phone; whole file PASS (desktop and phone), exit 0 |
| 5 | pension-extras.spec.ts:123 the GM reads the journal and cannot prepare it | phone | Same as 4. | Same as 4 | PASS phone; whole file PASS, exit 0 |
| 6 | pension-journal.spec.ts:43 HR prepares the pension journal once; it waits in Journals | phone | Same as 4. | Same as 4 | PASS phone; whole file PASS, exit 0 |
| 7 | sweep-people.spec.ts:38 cover: a manager asks, HR agrees | desktop, phone | Two causes, both from the restyle: (a) desktop: the "In place" chip is now the kit `StatusChip`, which writes `data-tone="positive"`; the spec waits for `span[data-tone=ok]` (the old look's tone name). (b) phone: the FilterList segment chips ("To sign off", "In place") now sit in the closed "Filter" sheet on the phone, so the spec's `getByRole("button", {name: /^To sign off/})` finds nothing. | Nothing changed. (a) The kit emits only its own tone names; a fix would need a non-kit element or a change in the kit. (b) The chips are in `apps/web/src/ui/templates/FilterList.tsx`, which this brief forbids me to edit. | FAIL desktop (exit 1), FAIL phone (exit 1). Needs a decision: the spec should check `data-tone=positive` (equally specific), and the phone should show the segment chips or the spec should open the Filter sheet first. Both are outside my folders. |

## Spec files run in full (after the fixes)

- `e2e/pension-journal.spec.ts` + `e2e/pension-extras.spec.ts`, desktop and phone: 14 passed, exit 0.
- `e2e/asks-bb1.spec.ts` + `e2e/audit-room.spec.ts`, desktop and phone: 8 passed, 6 skipped (skips are in the spec, phone-only skips), exit 0.
- `e2e/ops-bb4.spec.ts` (only the failing title): exit 1 (both projects, see row 3).
- `e2e/sweep-people.spec.ts` (only the failing title): exit 1 (both projects, see row 7).

## Other checks (real exit codes)

- `pnpm -r typecheck`: exit 0
- `pnpm lines`: exit 0 ("line length ok (max 80)")
- `npx vitest run` on unit tests of the changed folders (papers, audit-room-wp22, pension-reports, pro-desk, expense-chain, route-guard, module-state): 7 files, 63 tests, exit 0

## Not touched (per brief)

No spec, helper, unit test, golden file, allow-list or baseline was edited. No file in apps/web/src/ui, shell, nav, demo, theme or i18n was edited. No money figure, guard or refusal was changed.

## Needs owner decision

1. ops-bb4: the spec or the team-status rule (see row 3).
2. sweep-people: the spec's tone name and phone filter chips (see row 7).

## Re-run after merging the base (c495ec1b)

The controller reported that claude/design-joined-c moved (merge of the released line). I merged origin/claude/design-joined-c into claude/flowfix-w6 (merge commit eb025278; no conflicts) and served the new build on port 4311.

- asks-bb1 salary certificate (desktop): PASS (exit 0)
- audit-room inspection pack (desktop, phone): PASS (exit 0)
- pension-journal and pension-extras, whole files (desktop, phone): 14 passed in the earlier run; on the merged build the named failing titles PASS (exit 0)
- ops-bb4 ops-attendance-today-board (desktop, phone): still FAIL, exit 1; same cause as row 3
- sweep-people cover (desktop, phone): still FAIL, exit 1; same causes as row 7

No test that passed before the merge now fails on the merged build as far as these runs show. No other spec was re-run on the merged build. The status remains NOT DONE for the two tests above.
