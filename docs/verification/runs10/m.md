STATUS: COMPLETE

# Runner m: browser test run, run 10

- Runner ID: m
- Branch fetched: `claude/design-joined-c` (head 303a81bb)
- Commit tested: `5950dd1f6` (Staff Home: hairline dividers; golden text regenerated for the new design), checked out detached
- Setup: `pnpm install --frozen-lockfile` exit 0
- Shards run: `blank-elnilein` (one shard, run once, no retry)

## Results

| Shard | Exit | Passed | Failed | Skipped | Did not run | Duration |
|-------|------|--------|--------|---------|-------------|----------|
| blank-elnilein | 0 | 77 | 0 | 0 | 0 | 1391 s (23.2 min) |

- Project: desktop only (the shard runs `--project=desktop`); no WebKit or phone tests were in scope, so none were marked NOT RUN.
- Preview server: started by the script on port 4173 and ran to completion.
- Log: `apps/web/e2e-progress/blank-elnilein.log` (not committed).

## Failed tests

None.
