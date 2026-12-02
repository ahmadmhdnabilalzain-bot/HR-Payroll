STATUS: COMPLETE
# Run 11 — packages/api unit tests

Commit under test: `825c8c40e` (branch `claude/design-joined-c`, detached)
Command per part: `pnpm vitest run --shard=N/4` in `packages/api` (run sequentially, not in parallel)
Install: `pnpm install --frozen-lockfile` (succeeded)

## Part 1 of 4 (shard 1/4)
- Exit code: 0
- Test files: 81 passed (81)
- Tests: 890 passed, 0 failed, 0 skipped
- Duration: 295.50s
- Failures: none

## Part 2 of 4 (shard 2/4)
- Exit code: 0
- Test files: 81 passed (81)
- Tests: 660 passed, 0 failed, 25 skipped (685 total)
- Duration: 260.48s
- Failures: none

## Part 3 of 4 (shard 3/4)
- Exit code: 0
- Test files: 81 passed (81)
- Tests: 736 passed, 0 failed, 25 skipped (761 total)
- Duration: 334.52s
- Failures: none

## Part 4 of 4 (shard 4/4)
- Exit code: 0
- Test files: 80 passed (80)
- Tests: 600 passed, 0 failed, 0 skipped
- Duration: 256.85s
- Failures: none

## Totals
- Test files: 323 passed, 0 failed
- Tests: 2886 passed, 0 failed, 50 skipped
- Database/services: none needed; all suites ran in-process (PGlite).
