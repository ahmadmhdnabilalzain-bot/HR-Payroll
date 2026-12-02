STATUS: COMPLETE

# Runner f: browser test report

- Tested commit: fbbe732e (claude/integration-final, fetched and checked out detached)
- Install: `pnpm install --frozen-lockfile` succeeded
- Shards run in order from apps/web: resign, bulk, ledger. Each run once, in the foreground, with `node scripts/e2e-shard.mjs <name> > /tmp/<name>.log 2>&1`.
- No code, tests, golden files or allow-lists were changed.

## Shard results

### resign (limit 15 min, time limit 30 min)
- exit=0
- passed 7, failed 0, skipped 7, did not run 0
- duration 34 s (39 s wall clock including preview server)
- Skipped: the 7 `phone` project tests. The specs call `test.skip(info.project.name === "phone", "role menu is an avatar")` (e2e/resign.spec.ts lines 27 and 131; the other resign specs run the same skip). These are intentional skips, not failures.
- Failed tests: none.

### bulk (limit 15 min, time limit 30 min)
- exit=0
- passed 3, failed 0, skipped 3, did not run 0
- duration 9 s (14 s wall clock including preview server)
- Skipped: 3 tests in e2e/bulk-settle.spec.ts, all intentional. The two booking/import tests are skipped on phone with reason "one walk, desktop size" (line 24 and line 96 `test.skip`). The "four pages fit a phone" test is skipped on desktop with reason "phone only" (line 122).
- Failed tests: none.

### ledger (limit 20 min, time limit 35 min)
- exit=0
- passed 33, failed 0, skipped 5, did not run 0
- duration 105 s by the shard script (110 s wall clock including build and preview server)
- Skipped (all intentional `test.skip` in the specs, none failing):
  - e2e/demo-books.spec.ts:34 "desktop walk" (phone): "the books before and after sign-off"
  - e2e/demo-books.spec.ts:157 "role menu is an avatar" (phone): "no finance page of the walk is blank, and IT is kept out"
  - e2e/demo-claims.spec.ts:23 "desktop walk" (phone): "claims to the ledger: posted, waiting, declined, three accounts"
  - e2e/ledger-export.spec.ts:30 "one walk, desktop size" (phone): "export the posted journals ..."
  - e2e/tax-returns.spec.ts:127 "Hide amounts: top bar" (phone): "Hide amounts masks every figure"
- Failed tests: none.
- WebKit: no test in these shards needed WebKit. The phone project is a 360 px Chromium viewport, so nothing was marked NOT RUN and nothing was installed.

## Totals

| Shard  | exit | passed | failed | skipped | did not run | duration |
|--------|------|--------|--------|---------|-------------|----------|
| resign | 0    | 7      | 0      | 7       | 0           | 34 s     |
| bulk   | 0    | 3      | 0      | 3       | 0           | 9 s      |
| ledger | 0    | 33     | 0      | 5       | 0           | 105 s    |
| **All**| 0    | 43     | 0      | 15      | 0           | ~148 s   |

Preview server started on the first attempt in every shard. No shard was retried.
