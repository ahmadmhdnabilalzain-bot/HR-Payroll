STATUS: COMPLETE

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

### perf
- Command: `node scripts/e2e-shard.mjs perf > /tmp/perf.log 2>&1; echo exit=$?` (from apps/web)
- Exit code: 0
- Counts: passed 70, failed 0, skipped 0, did not run 0
- Duration: 146s (shard script), 2m32s wall
- Failed tests: none

## Summary
- Tested commit: fbbe732e. Shards run once each, no retries, no test/code changes.
- Totals: 134 passed, 2 failed, 0 skipped, 0 did not run (136 total).
- Failures: 1 test title failing in two projects (desktop, phone): `e2e/pay-extras-bank.spec.ts` "status: the IT manager is refused the status page" — the IT manager's `#/bankchan/status` page shows the "Not available" heading instead of the expected refusal text "This page is (for |outside your view)...". Not investigated further (per run rules).
- Browsers: the logs show only the desktop and phone projects; no WebKit tests appeared, so none were marked NOT RUN.
