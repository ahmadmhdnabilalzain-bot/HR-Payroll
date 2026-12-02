STATUS: INCOMPLETE: shards people-core and hire-extras not yet run (in progress)

# Runner i: browser e2e shard report

- Tested commit: fbbe732eff689f6d58cabb01aed4a968ff1742be (`claude/integration-final`, detached)
- Install: `pnpm install --frozen-lockfile` succeeded
- Directory: apps/web
- Browser projects: desktop, phone. No WebKit tests were reported as not run.

## Shard: security-controls
- Command: `node scripts/e2e-shard.mjs security-controls > /tmp/security-controls.log 2>&1`
- Exit code: 0
- Counts: passed 10, failed 0, skipped 0, did not run 0
- Duration: 37s (playwright), 42s wall clock
- Failed tests: none
