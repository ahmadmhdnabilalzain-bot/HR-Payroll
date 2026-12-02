STATUS: INCOMPLETE: shards pay-extras and perf not yet run (in progress)

Runner j — browser test run
Commit tested: fbbe732e (claude/integration-final, detached)
Install: `pnpm install --frozen-lockfile` completed (pnpm build-script approval notice only; no action taken)

## Shard results

### scenarios
- Command: `node scripts/e2e-shard.mjs scenarios > /tmp/scenarios.log 2>&1; echo exit=$?` (from apps/web)
- Exit code: 0
- Counts: passed 46, failed 0, skipped 0, did not run 0
- Duration: 126s (shard script), 2m11s wall
- Failed tests: none

### pay-extras
- Command: `node scripts/e2e-shard.mjs pay-extras > /tmp/pay-extras.log 2>&1; echo exit=$?` (from apps/web)
- Exit code: 1
- Counts: passed 16, failed 2, skipped 0, did not run 0 (18 total)
- Duration: 64s (shard script), 1m10s wall
- Failed tests:
  1. spec: `e2e/pay-extras-bank.spec.ts`
     title: `status: the IT manager is refused the status page`
     project: desktop
     first error: `Expected pattern: /^This page is (for |outside your view)/` — received `"Not available"` (h1 on `#/bankchan/status`, signed in as IT manager)
     seat/page: IT manager (`it`) / `#/bankchan/status`
  2. spec: `e2e/pay-extras-bank.spec.ts`
     title: `status: the IT manager is refused the status page`
     project: phone
     first error: same as above — received `"Not available"`, expected `/^This page is (for |outside your view)/`
     seat/page: IT manager (`it`) / `#/bankchan/status`
- Error context: apps/web/test-results/pay-extras-bank-status-the-44e56--is-refused-the-status-page-{desktop,phone}/error-context.md
