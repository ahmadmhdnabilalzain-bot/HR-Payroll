# Learning checkpoint, 30 Nov 2026

## DONE
1. Module `apps/web/src/learning` complete: model, select, check, access,
   store, actions, audit, feeds (bell), item resolver, explain, doc,
   all pages (overview, mine, catalogue, course, assign, paths, review,
   expiring, certificates, person, reports), module.ts, module.ui.tsx.
2. i18n en/ar `learning` namespace; index lines added.
3. Registry test ADDED lists updated; shard line added (people).
4. Unit test `tests/unit/learning-model.test.ts` written; e2e
   `e2e/learning.spec.ts` written; verification doc written.
5. tsc clean, `pnpm lines` ok, arabic/registry/module-state tests pass.

## REMAINING
1. Run `learning-model.test.ts` (was queued behind the heavy lock; 3
   earlier failures were fixed in the test, not yet re-run).
2. Build, `vite preview --port 4301`, run e2e/learning.spec.ts on
   desktop and phone (not yet run; expect selector fixes).
3. Full gate: `pnpm lines`, `pnpm -r typecheck`, vitest unit all.
4. Run talent/okr/safety e2e quickly for no regression.

## EXACT NEXT STEP
heavy.sh npx vitest run tests/unit/learning-model.test.ts (in apps/web)

## Test commands
cd apps/web; heavy.sh npx vitest run tests/unit; build then
E2E_BASE_URL=http://localhost:4301 npx playwright test e2e/learning.spec.ts
--workers=1 --trace off

## Known failing
None known; unit test and e2e unrun since last edits.

## Decisions
Own slice learnLog/nextLearn; no approvalItems; IT no page; bell notes
via feeds; toast strings fixed to avoid plural issues.
