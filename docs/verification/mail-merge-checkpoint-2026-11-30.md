# Mail merge checkpoint, 30 Nov 2026

## DONE
- Engine, fields, library, state, audit, module, nav areas, i18n en/ar,
  UI (library, editor, picker, preview, bulk, batches), run.ts.
- Unit tests mailmerge-engine and mailmerge-bulk pass (37); kernel-registry
  ADDED updated; tsc clean; pnpm lines ok.
- e2e/mail-merge.spec.ts written (unrun), registered in people shard.
- docs/verification/mail-merge-2026-11-30.md written.

## REMAINING
1. Read full `npx vitest run tests/unit` result in
   /tmp/claude-0/-home-user-HR-Payroll/bda801b2-f49c-59a5-afb3-732b5a5f36f8/scratchpad/unit.log
   (run was in progress at checkpoint) and fix any failure.
2. Final report to caller (under 120 words).

## Next step
Check unit.log for FAIL lines; rerun failing files only.

## Test commands
cd apps/web && npx vitest run tests/unit/mailmerge-engine.test.ts tests/unit/mailmerge-bulk.test.ts tests/unit/kernel-registry.test.ts
pnpm lines; npx tsc --noEmit -p apps/web

## Known failing
e2e:shard verify: waiting-count.spec.ts not in a shard and
session-reminder.spec.ts in two shards (pre-existing, not mine).

## Decisions
Own editor page, existing Setup editor untouched; pay written as {salary}
placeholder; samples reuse closest who-signs row.
