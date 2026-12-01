# final-w1 gate: nodead shards

Candidate: origin/claude/stage1-candidate @ 2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0
Command: `pnpm e2e:shard <name> -- --workers=4 --trace off` (apps/web, PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers). No code, tests or scanners changed.

| Shard | Listed | Passed | Failed | Skipped | Time |
|---|---|---|---|---|---|
| nodead-bell | 14 | 7 | 0 | 7 | 39s (0.65 min) |
| nodead-dashboards | 16 | 8 | 0 | 8 | 53s (0.9 min) |
| nodead-home | 14 | 5 | 2 | 7 | 14s (0.25 min) |

All skips are the `[phone]` project variants (not run by the shard); every `[desktop]` test in bell and dashboards passed.

## nodead-home: FAIL (2 tests)

Failing tests (both `[desktop]`):
- `e2e/no-dead-home.spec.ts:156:3 › hr-home-has-no-dead-clicks`
- `e2e/no-dead-home.spec.ts:156:3 › gm-home-has-no-dead-clicks`

First error (identical in both), at `no-dead-home.spec.ts:173` `expect(dead).toEqual([])`:
```
Received:
  list-item "Other changes up +AED 1,635.77 + AED 1,635.77" (under: span._name_1u0w7_233)
  named "Other changes" (under: span._name_1u0w7_233)
  named "Other changes" (under: span._name_1u0w7_233)
```
Three elements on the HR and GM home pages ("Other changes" row, a variance/waterfall-style row) have no click target.

Rerun (`pnpm exec playwright test e2e/no-dead-home.spec.ts --workers=4 --trace off`, once): same 2 failed, 5 passed, 7 skipped, identical error output. Deterministic, not a flake.

Passing in nodead-home: gm-sign-off-says-why-and-goes-to-fix, hr-every-trend-point-opens-its-month, gm-every-trend-point-opens-its-month, a-click-within-100ms-of-a-route-change-lands, captions-open-what-they-name.

## Verdict
Gate NOT green on 2b4b40dc1: nodead-home fails on a dead "Other changes" element on HR and GM home.
