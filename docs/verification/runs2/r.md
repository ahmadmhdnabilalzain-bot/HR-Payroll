STATUS: INCOMPLETE: shard blank-ratchet hit the script's 2400s global timeout; 1 test did not run (profile tabs emp-025 to emp-031 (HR))

Runner: r
Commit tested: fbbe732e (Log: integrator 6 merges 3 (aborted) and 4 (fix-review360-blank)), checked out detached. `pnpm install --frozen-lockfile` succeeded.

## Shard: blank-ratchet (from apps/web)

Command: `node scripts/e2e-shard.mjs blank-ratchet > /tmp/blank-ratchet.log 2>&1; echo exit=$?`
Run in the background, not the foreground, with a 70-minute wrapper timeout. The foreground tool call caps at 10 minutes.
Listed limit: 40 min. The script set `--global-timeout=2400000` (40 min) and ignored the 70-minute wrapper, so the run stopped at 2400s.

- Playwright: `--trace off --workers=1 --project=desktop e2e/blank-pages.spec.ts`
- Exit code: see the wrapper output in the log (the script reports `shard blank-ratchet: timeout`)
- Counts: passed 253, failed 0, skipped 0, did not run 1 (254 total)
- Duration: 2401s (40.0m)
- Errors outside tests: 2 ("Timed out waiting 2400s for the test suite to run" and "... for the teardown"); not failures of any test.

### Did not run

- `e2e/blank-pages.spec.ts` › `blank pages: profile tabs emp-025 to emp-031 (HR)` (desktop)
  The roster is 31 people, in groups of 8. The last group was never reached.

### Failed tests

None.

## Notes for the controller

- The shard's own time limit is 40 min, set by the script. The 70-minute limit did not take effect. Raising it needs a change to `scripts/e2e-shard.mjs`, which this runner may not make.
- The log is at `/tmp/blank-ratchet.log` on the runner. It is not committed.
