# Test infrastructure round 1 (branch claude/w1-test-infra), 1 Dec 2026

Head reviewed: 211f96d. Earlier review head: 841ce91.

## 1. Stale preview server
- scripts/e2e-shard.mjs refuses to reuse a server on its port unless the
  server serves this checkout. The check reads dist/build-stamp.json from the
  server (commit, source id, checkout id) and throws, naming the port, on any
  mismatch or missing stamp. The foreign process is not stopped.
- The stamp is written only when the runner builds (E2E_BUILD_STAMP=1), so a
  public build publishes no stamp. It holds a hash of the checkout path, not
  the path (security review finding on c0949e8).
- The runner runs every shard named, not only the first (841ce91).

## 2. Leak walk settles before its first scan
- e2e/leak-scan.spec.ts calls settleRoute() (e2e/leak-settle.ts) instead of a
  fixed 120 ms wait. The route must show no loading state, its h1, and an idle
  network, on two checks in a row, within 15 s; otherwise the test fails.
- tests/unit/leak-settle.test.ts: 5 tests, including a late-rendered amount
  that the scan finds once the placeholder is gone.

## 3. kWh unit
- src/ui/moneyScan.ts: a figure followed directly by kWh (or the Arabic unit
  ك.و.س) is not money. The exemption is on the thousands and bare-1000 rules
  only. tests/unit/money-scan.test.ts has the new block.
- src/desk/building/Building.tsx renders the unit beside energy figures.

## 4. The "30000" leak found by the stricter walk
- Element: the "Amount a month" select on #/pay-run/more/sandbox
  (src/pay/sandbox/Sandbox.tsx). Its option values were the monthly amounts in
  fils (20000, 30000, 50000). The options display "AED ••••••", but the
  scanner reads a select's value, so 30000 showed after the action "Add
  transport top-up for everyone" with Hide amounts on, for hr and gm.
- It is money (a monthly amount in dirhams), so the fix is in the product, not
  the scanner: option values are now list positions (amountPick.ts). The
  helper refuses anything but a whole position in range (an empty value once
  mapped to the first entry; a unit test caught it).
- Unit: tests/unit/sandbox-amount-pick.test.ts (3 tests).
- Before the fix: leak-bank-action 12 passed, 2 failed (hr and gm, the 30000
  finding). After the fix: leak-bank-action 14 passed; leak-bank-hidden 14
  passed (both on 211f96d, runner on port 4511).

## 5. Line check
- scripts/check-line-length.mjs skips e2e-progress/, the runner's git-ignored
  output (apps/web/.gitignore). It holds no tracked file.

## 6. Root `pnpm lines:test`: three failures, identical on base b27cea3
Run on base b27cea3 and on this branch. The same three subtests fail:
1. "the named list is every file that skips without PostgreSQL"
   (scripts/assert-tests-ran.test.mjs): scripts/pg-test-files.json is out of date.
2. "no hard-coded client string count rose" (scripts/audit-tenant-words.test.mjs):
   a count rose for web.zarqan.
3. "the unit matrix names every package that has a test script"
   (scripts/ci-coverage.test.mjs): CI does not run @payroll/ai.
These are not caused by this branch and were not changed here (the TAP numbers
differ only because the new root test adds subtests).

## 7. Gates on the final head
- pnpm lines: pass (max 80).
- pnpm -r typecheck: exit 0.
- apps/web vitest run tests/unit on 211f96d: 590 files passed; 7146 tests passed, 1 skipped.
- node --test scripts/build-stamp.test.mjs: 13 pass, 0 fail.
