# final-n3 gate: nodead-clicks shard 3/4

Result: **FAIL** (0 passed, 0 failed, 730 skipped; the shard is not green)

- Commit: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate)
- Setup: `pnpm install --frozen-lockfile`, then in `apps/web`: `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`
- Nothing was edited: no product code, tests or scanners.

## List counts (`pnpm e2e:shard nodead-clicks -- --list --shard=N/4`)
| shard | tests |
|---|---|
| 1/4 | 731 |
| 2/4 | 731 |
| 3/4 | 730 |
| 4/4 | 730 |
| unsharded | 2922 |

731+731+730+730 = 2922, so the counts sum. Shard 3/4 is not empty.

## Run
`pnpm e2e:shard nodead-clicks -- --workers=4 --trace off --shard=3/4`
- Listed: 730. Passed: 0. Failed: 0. Skipped: 730. Duration: 38 s (about 0.6 min).
- Shard summary: `failed {"skipped":730}`, exit code 1.

## Failures
No test failed, so there is no test name or error output to report. No rerun was done because nothing failed.

## Cause (read-only inspection)
- Every test in shard 3/4 belongs to the `phone` project. The run log shows only `[phone]` titles.
- `e2e/no-dead-clicks.spec.ts:27` has `test.skip(info.project.name === "phone", "laptop guard")`, so all 730 are skipped.
- Shard 3/4 therefore executes no assertions. The gate cannot pass as configured.
- Likely reason: Playwright splits the sorted test list, and the list is grouped by project (desktop first, then phone).
- Shards 1/4 and 2/4 are probably all `desktop`, and 4/4 is probably all `phone`. This was not verified.
- Suggested fix, for the builder to decide: filter the phone project out of the list, or restrict the spec to `--project=desktop`, so that shards split only runnable tests.
