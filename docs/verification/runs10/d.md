STATUS: COMPLETE

Runner: d
Branch under test: claude/design-joined-c
Commit tested: 5950dd1f6 (Staff Home: hairline dividers; golden text regenerated for the new design), checked out detached
Setup: pnpm install --frozen-lockfile (completed)

Note: docs/briefs/RUNNER.md is not on claude/design-joined-c or at 5950dd1f. The copy on claude/controller-briefs was used, with the run-10 overrides from the controller brief (branch, commit, shard list, output path claude/run10-d and docs/verification/runs10/d.md).

## Shard 1: ui-conformance
- Command: `node scripts/e2e-shard.mjs ui-conformance` (limit 20 min), run under nohup from apps/web
- Exit code: 0
- Counts: passed 9, failed 0, skipped 9, did not run 0
- Duration: 532 s (8.9 min) for the Playwright run
- Skipped: the 9 `[phone]` variants of `e2e/ui-conformance.spec.ts:56` ("D template: ... screens keep the checklist"). Playwright reports them as skipped; the cause was not investigated.
- Failed tests: none

## Shard 2: nodead-home
- Command: `node scripts/e2e-shard.mjs nodead-home` (limit 25 min + 15 = 40 min), run under nohup from apps/web
- Exit code: 0
- Counts: passed 7, failed 0, skipped 7, did not run 0
- Duration: 92 s (1.5 min) for the Playwright run
- Skipped: the 7 `[phone]` variants of `e2e/no-dead-home.spec.ts` (lines 156, 207, 249, 277, 313). Playwright reports them as skipped; the cause was not investigated.
- Failed tests: none
