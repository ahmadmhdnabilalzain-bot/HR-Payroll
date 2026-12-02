STATUS: INCOMPLETE: shard devices not yet run; b7-finance has 2 failures (see below)

Runner: k
Commit tested: fbbe732e (detached checkout; commit present on fetched origin/claude/integration-final)

## Shards

### projects
- exit: 0
- counts: passed 2, failed 0, skipped 0, did not run 0
- duration: 5s (test); 10s total
- failures: none

### forecast
- exit: 0
- counts: passed 2, failed 0, skipped 0, did not run 0
- duration: 5s (test); 10s total
- failures: none

### demo-connectors
- exit: 0
- counts: passed 6, failed 0, skipped 0, did not run 0
- duration: 13s (test); 14s total
- failures: none

### b7-finance
- exit: 1
- counts: passed 28, failed 2, skipped 0, did not run 0 (4 spec files; 30 test runs = 15 tests x desktop and phone)
- duration: 75s (test); 80s total
- failures:
  1. spec: e2e/b7-finance-switch.spec.ts
     test: "off by default: rows exist, pages are not on, nothing is found"
     project: desktop
     first error line: `Error: expect(locator).toHaveCount(expected) failed` (locator `getByText('Demo connector')`: expected 0, received 3, timeout 5000ms)
  2. spec: e2e/b7-finance-switch.spec.ts
     test: "off by default: rows exist, pages are not on, nothing is found"
     project: phone
     first error line: `Error: expect(locator).toHaveCount(expected) failed` (locator `getByText('Demo connector')`: expected 0, received 3, timeout 5000ms)
