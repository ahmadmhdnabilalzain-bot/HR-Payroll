STATUS: COMPLETE

# Runner i: browser e2e shard report

- Tested commit: fbbe732eff689f6d58cabb01aed4a968ff1742be (`claude/integration-final`, detached). It exists on origin, so no fallback was needed.
- Install: `pnpm install --frozen-lockfile` succeeded.
- Directory: apps/web. Browser projects: desktop and phone (360px Chromium viewport). The config has no WebKit project, so no tests were marked NOT RUN for WebKit.
- Retries: none. The preview server started on the first attempt for every shard.
- Note: the foreground Bash tool caps a command at 600000 ms (10 min), below the shard limits of 30 to 40 min (minutes + 15). Every shard finished well inside the cap, so no shard was cut short.
- Code and test files: unchanged. The only committed file is this report.

## Summary

| Shard | Exit | Passed | Failed | Skipped | Did not run | Duration |
|---|---|---|---|---|---|---|
| security-controls | 0 | 10 | 0 | 0 | 0 | 37s (42s wall) |
| people-core | 0 | 6 | 0 | 6 | 0 | 23s (28s wall) |
| hire-extras | 0 | 26 | 0 | 0 | 0 | 70s (74s wall) |

Totals: 42 passed, 0 failed, 6 skipped, 0 did not run.

## Shard: security-controls
- Command: `node scripts/e2e-shard.mjs security-controls > /tmp/security-controls.log 2>&1`
- Exit code: 0
- Counts: passed 10, failed 0, skipped 0, did not run 0
- Duration: 37s (playwright), 42s wall clock
- Failed tests: none

## Shard: people-core
- Command: `node scripts/e2e-shard.mjs people-core > /tmp/people-core.log 2>&1`
- Exit code: 0
- Counts: passed 6, failed 0, skipped 6, did not run 0
- Duration: 23s (playwright), 28s wall clock
- Skipped: the 6 `[phone]` variants. Each spec calls `test.skip(info.project.name === "phone", "role menu is an avatar")` in its source (peopleterms, dataimport, docgaps, intranet, suspension, tempstaff). These skips are intentional in the spec code, not environment failures.
- Failed tests: none

## Shard: hire-extras
- Command: `node scripts/e2e-shard.mjs hire-extras > /tmp/hire-extras.log 2>&1`
- Exit code: 0
- Counts: passed 26, failed 0, skipped 0, did not run 0
- Duration: 70s (playwright), 74s wall clock
- Failed tests: none
