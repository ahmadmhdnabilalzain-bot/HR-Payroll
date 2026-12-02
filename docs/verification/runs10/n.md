STATUS: COMPLETE

Runner: n
Commit tested: 5950dd1f6 (branch claude/design-joined-c, detached checkout)
Setup: pnpm install --frozen-lockfile (ok, 658 packages)

## payables

- Command: `node scripts/e2e-shard.mjs payables` (from apps/web), limit 20 min + 15
- Exit code: 0
- Counts: passed 22, failed 0, skipped 10, did not run 0
- Duration: 214 s (3.6 min)
- Skipped: 10 tests, all in the `phone` project; the specs skip them by design (e.g. `test.skip(info.project.name === "phone", "role menu is an avatar")`), not because a browser is missing.
- Failed tests: none

## resign

- Command: `node scripts/e2e-shard.mjs resign` (from apps/web), limit 15 min + 15
- Exit code: 0
- Counts: passed 7, failed 0, skipped 7, did not run 0
- Duration: 40 s (38.7 s of tests)
- Skipped: 7 tests, all in the `phone` project (the specs skip that project by design)
- Failed tests: none

## bulk

- Command: `node scripts/e2e-shard.mjs bulk` (from apps/web), limit 15 min + 15
- Exit code: 0
- Counts: passed 3, failed 0, skipped 3, did not run 0
- Duration: 13 s (11.9 s of tests)
- Skipped: 3 tests, all in the `phone` project (the specs skip that project by design)
- Failed tests: none

## Notes

- No shard was retried. The preview server started on the first attempt in every shard.
- No test needed WebKit, so none was marked NOT RUN.
- Skips are the phone-project skips written into the specs. The shard logs do not print a separate reason.
- Full logs stayed in the container: `/tmp/payables.log`, `/tmp/resign.log`, `/tmp/bulk.log`.
