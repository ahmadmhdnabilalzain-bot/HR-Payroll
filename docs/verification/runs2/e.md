STATUS: INCOMPLETE: shard "switched" not yet run (sweeps done)

# Runner e: browser test report (run 2)

- Commit tested: `fbbe732e` (fetched from `claude/integration-final`; the commit exists, no fallback needed)
- Setup: `git checkout --detach fbbe732e`, then `pnpm install --frozen-lockfile` (exit 0)
- Command per shard, from `apps/web`: `node scripts/e2e-shard.mjs <name> > /tmp/<name>.log 2>&1`, run in the foreground, each shard once.
- No code, test, golden file or allow-list was changed.

## Shard results

### sweeps (limit 20 min; command limit 35 min)

- Exit code: 0
- Counts: passed 34, failed 0, skipped 0, did not run 0 (desktop 17, phone 17)
- Duration: 101 s (script reports 1.7 min of test time)
- Log: /tmp/sweeps.log
- Failed tests: none

### switched (limit 30 min; command limit 45 min)

- Pending

## Notes

- Foreground commands were given a timeout of 35 min for `sweeps`; the tool accepted it.
