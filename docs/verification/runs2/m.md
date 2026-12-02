STATUS: COMPLETE

Runner: m
Commit tested: fbbe732e (Log: integrator 6 merges 3 (aborted) and 4 (fix-review360-blank))
Setup: git checkout --detach fbbe732e; pnpm install --frozen-lockfile (exit 0)

## Shard: leak-bank-hidden (walks, 60 min listed)

- Command: node scripts/e2e-shard.mjs leak-bank-hidden (from apps/web)
- Exit code: 0
- Counts: passed 18, failed 0, skipped 0, did not run 0
- Duration: 1133 s (about 18.9 min)
- Note: run detached because the shard's time limit (75 min) exceeds the foreground tool limit (10 min); it was waited to completion, not retried.
- Log: apps/web/e2e-progress/leak-bank-hidden.log (copied to /tmp/leak-bank-hidden.log on the runner)

Failed tests: none.
