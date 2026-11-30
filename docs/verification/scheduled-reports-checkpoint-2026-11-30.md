# Scheduled reports: checkpoint (30 Nov 2026)

Branch claude/build-people-extras-schedule. Module: apps/web/src/schedule.

## DONE
1. Module: dates, model, state slice, seed (4 schedules, ~10 log lines),
   derive, rules (pay block, manager scope), rows (real row builders for
   11 reports), run (Run now, CSV/PDF size, masked while hidden), notes
   (in-app inbox), audit, words (en/ar), screens (list, detail, log, form),
   areas (schedule.list, schedule.log), explain for run counts.
2. Shared edits: ui/templates/ReportPage.tsx (ScheduleLink),
   reports/checks/Templates.tsx (ScheduleViewLink), kernel-registry test
   ADDED lists, e2e-shards.mjs (reports shard), e2e/leak-routes.* json.
3. Tests: tests/unit/schedule.test.ts (15 pass); e2e/scheduled-reports.spec.ts
   passes desktop 8 and phone 7 (1 skipped, role menu). pnpm lines ok,
   tsc ok. Full unit run earlier: only leak-routes and reports-wp7 failed,
   both since fixed (leak routes regenerated, area blurbs added).

## REMAINING
1. Re-run full unit suite once: cd apps/web && npx vitest run tests/unit
2. Check `node scripts/e2e-shards.mjs verify` and the reports shard specs
   (reports-wp7, dashboards-d3, explain-figures, checks-wp) still pass with
   the new Schedule link in the report header (was running when stopped).
3. Write docs/verification/scheduled-reports-2026-11-30.md (final, short).
4. Final gate: pnpm lines, pnpm -r typecheck. Final reply under 120 words.

## Next step
Run item 2 against a preview: pnpm exec vite build; pnpm exec vite preview
--port 4304; E2E_BASE_URL=http://localhost:4304 playwright --workers=1.

## Decisions
Own section "schedule" (routes #/schedule, /log, /new/<report:id|view:id>,
/s/<id>); area routes use "list"/"log" and ScheduleView guards roles itself.
No manager can open any current builder-backed report (all HR/GM), so the
manager path is rule-tested only. Only demo-run notes reach the bell.
Unscheduled: reports without a row builder (cost, planning, checks...).
