STATUS: INCOMPLETE: shards resign and bulk not yet run (payables done)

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

