STATUS: COMPLETE

Runner: sA
Commit tested: af584af8f6d9a4339d307953dcc635f0e39a0503 (fetched from claude/design-joined-c; checked out detached)
Install: pnpm install --frozen-lockfile (exit 0)

## perf
- exit: 0
- passed: 70, failed: 0, skipped: 0, did not run: 0
- duration: 198s (limit 25 min + 15)

## time
- exit: 1 (shard summary: failed 4, skipped 24, passed 168)
- passed: 168, failed: 0 (real), skipped: 24, did not run: 4
- duration: 621s (limit 20 min + 15)
- The 4 failing tests are all in e2e/devices.spec.ts and need WebKit, which is not installed. Marked NOT RUN, not failures. Error for each: `browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh`
  - e2e/devices.spec.ts:79 › the checks flag a broken page and pass the sound parts (project: desktop)
  - e2e/devices.spec.ts:104 › a bar with the safe-area padding passes (project: desktop)
  - e2e/devices.spec.ts:109 › a right-to-left page cut off on the left is flagged (project: desktop)
  - e2e/devices.spec.ts:115 › the phone walk measures Home and the palette (project: desktop)

## nodead-dashboards
- exit: 0
- passed: 8, failed: 0, skipped: 8, did not run: 0
- duration: 155s (limit 20 min + 15)
- The 8 skipped are all [phone] project runs of e2e/no-dead-dashboards.spec.ts (lines 142, 158, 171, 197, 226, 243, 267, 280). The shard reports them as skipped; the log gives no reason.

## nodead-home
- exit: 0
- passed: 7, failed: 0, skipped: 7, did not run: 0
- duration: 96s (limit 25 min + 15)
- The 7 skipped are all [phone] project runs of e2e/no-dead-home.spec.ts (lines 156, 156, 207, 249, 249, 277, 313). The shard reports them as skipped; the log gives no reason.

## nodead-bell
- exit: 0
- passed: 7, failed: 0, skipped: 7, did not run: 0
- duration: 116s (limit 20 min + 15)
- The 7 skipped are all [phone] project runs of e2e/no-dead-bell.spec.ts (lines 73 x5, 112, 128). The shard reports them as skipped; the log gives no reason.
