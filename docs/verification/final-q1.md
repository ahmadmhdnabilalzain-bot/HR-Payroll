# Final Q1 gate: e2e shards

Commit under test: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate).
Run: `pnpm e2e:shard <name> -- --workers=4 --trace off`, one shard after the other. No product code, tests or scanners were changed.

| Shard | Listed | Passed | Failed | Skipped | Minutes | Result |
|---|---|---|---|---|---|---|
| core | 228 | 208 | 7 | 13 | 4.4 | FAIL |
| pay | 162 | 144 | 0 | 18 | 2.4 | pass |
| people | 358 | 284 | 3 | 71 | 4.6 | FAIL |
| requests | 132 | 111 | 0 | 21 | 1.9 | pass |

Verdict: the gate does not pass. 10 failures in 2 shards; every one reproduced on rerun, so none is a flake.

## core failures (7 = 4 tests; 3 fail on both desktop and phone)

Rerun: the shard script ignored per-file arguments, so the rerun was the whole core shard. Second result: 228 listed, 208 passed, 7 failed, 13 skipped, 4.3 min, the same 7 failing.

1. `e2e/home-me.spec.ts:102` it-manager-has-the-time-word-and-sees-attendance (desktop, phone)
   First error: `expect(locator).toBeVisible()` strict mode violation. `getByText(/^This page is (for |outside)/)` resolved to 2 elements: the breadcrumb `<span aria-current="page">This page is for HR</span>` and `<h1>This page is for HR</h1>` (line 111).
2. `e2e/home-me.spec.ts:130` hr-home-is-a-priority-board-in-urgency-order (desktop, phone)
   First error: `expect(locator).toHaveCount(expected)`. Expected 12, received 13.
3. `e2e/sign-in-access.spec.ts:18` employee-asks-for-access-three-people-sign (desktop, phone)
   First error: `expect(locator).toBeVisible()`. `locator('li').filter({ hasText: 'IT signs (step 3' }).getByText('Open', { exact: true })` not found (line 52).
4. `e2e/w1c-misc.spec.ts:21` a-man-is-not-offered-maternity-leave (desktop only)
   First error: `expect(received).toEqual(expected)`. Axe violations `["label-content-name-mismatch"]`, expected `[]` (line 18).

## people failures (3, all desktop)

Rerun with `-- --grep` on the three names: 6 listed, 3 failed, 3 skipped, 12 s. The same 3 failed.

1. `e2e/hiring-req.spec.ts:145` the one-step chain: HR alone signs a request off
   First error: `getByText(/signs it off\./).first()` not found (line 163).
2. `e2e/home-people-d.spec.ts:35` home: hide amounts masks the held-pay fact
   First error: `toContainText`. Expected substring "25,300", received "Held pay" (line 39).
3. `e2e/talentx-verify.spec.ts:65` IT sees nothing of it
   First error: `getByText('This page is not available for your role.')` not found (line 71).

## Notes
- Raw logs were kept outside the repo (`/tmp/claude-0/gate/*.log`) and are not committed.
- No PR, no deploy.
