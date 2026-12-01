# final-n4 gate: nodead-clicks shard 4/4

- Candidate: origin/claude/stage1-candidate @ 2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0 (matches expected 2b4b40dc1)
- Install: `pnpm install --frozen-lockfile` OK. `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`. No product code, test or scanner edited.

## Listing (`pnpm e2e:shard nodead-clicks -- --list --shard=N/4`)
| shard | tests |
|---|---|
| 1/4 | 731 |
| 2/4 | 731 |
| 3/4 | 730 |
| 4/4 | 730 |
| unsharded | 2922 |

Sum 731+731+730+730 = 2922 = unsharded. Shard 4/4 is non-empty.

## Run
`pnpm e2e:shard nodead-clicks -- --workers=4 --trace off --shard=4/4`

- Listed 730, passed 0, failed 0, skipped 730, wall time 33 s (~0.55 min).
- Runner exit 1 ("nodead-clicks failed {skipped:730}").
- No test failed, so there is no failure name or error output and nothing to rerun. Skips are deterministic.

## Finding (why nothing ran)
`e2e/no-dead-clicks.spec.ts:26-28` has `test.beforeEach(... test.skip(info.project.name === "phone", "laptop guard"))`.
Per-project split of the listing (`playwright test --list --shard=N/4`):

| shard | desktop | phone |
|---|---|---|
| 1/4 | 731 | 0 |
| 2/4 | 730 | 1 |
| 3/4 | 0 | 730 |
| 4/4 | 0 | 730 |

Shards 3/4 and 4/4 hold only `phone` tests, which the spec skips by design. Shard 4/4 therefore exercises no code and its exit-1 is the runner treating all-skipped as not-passed. Shard 4/4 is a vacuous gate, not evidence the no-dead-clicks scan passes. The real coverage is in shards 1/4 and 2/4 (not run here).

Verdict: FAIL (0 of 730 executed). Suggested fix, not applied: run the spec under the `desktop` project only (`--project=desktop`) or shard after project filtering.
