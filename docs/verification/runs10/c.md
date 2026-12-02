STATUS: COMPLETE

Runner: c
Commit tested: 5950dd1f6 (branch claude/design-joined-c, detached HEAD)
Setup: `pnpm install --frozen-lockfile` succeeded.
GOLDEN_WRITE: not set. No golden file was changed (git status clean after run).

## Shard: golden
- Command: `node scripts/e2e-shard.mjs golden` (from apps/web), limit 45 min
- Exit code: 0
- Counts: passed 2, failed 0, skipped 0, did not run 0
- Duration: 646 s (10.8 min); shard listed 25 min
- Tests:
  - [desktop] e2e/golden-text.spec.ts: "the demo bank's text is unchanged: hr" (passed, 5.5 m)
  - [desktop] e2e/golden-text.spec.ts: "the demo bank's text is unchanged: gm" (passed, 5.2 m)
- Log: apps/web/e2e-progress/golden.log (local, not committed)

No failed tests. Build warnings (chunk size, top-level await TOLERATED_TRANSFORM) did not affect the run.
