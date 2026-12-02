STATUS: INCOMPLETE: shard hire-extras not yet run (in progress)

# Runner i: browser e2e shard report

- Tested commit: fbbe732eff689f6d58cabb01aed4a968ff1742be (`claude/integration-final`, detached)
- Install: `pnpm install --frozen-lockfile` succeeded
- Directory: apps/web
- Browser projects: desktop, phone (360px Chromium viewport; no WebKit project exists in this config)
- Note: the foreground Bash tool caps a command at 600000 ms (10 min), so each shard ran under that cap rather than minutes+15. All shards finished well inside it.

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
- Skipped: the 6 `[phone]` variants. Each spec calls `test.skip(info.project.name === "phone", "role menu is an avatar")` at its source (peopleterms, dataimport, docgaps, intranet, suspension, tempstaff). These are intentional skips in the spec code, not environment failures.
- Failed tests: none
