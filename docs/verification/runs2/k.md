STATUS: COMPLETE (all 5 assigned shards ran once; b7-finance has 2 failures; devices has 4 NOT RUN for missing WebKit)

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

### devices
- exit: 1
- counts: passed 0, failed 0, skipped 0, did not run 4 (all 4 tests need the WebKit browser, which is not installed here; marked NOT RUN, nothing installed)
- duration: 2s (test); 7s total
- failures: none (the 4 tests did not start: `browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh`)
  - NOT RUN: e2e/devices.spec.ts:79 "the checks flag a broken page and pass the sound parts" (desktop)
  - NOT RUN: e2e/devices.spec.ts:104 "a bar with the safe-area padding passes" (desktop)
  - NOT RUN: e2e/devices.spec.ts:109 "a right-to-left page cut off on the left is flagged" (desktop)
  - NOT RUN: e2e/devices.spec.ts:115 "the phone walk measures Home and the palette" (desktop)

## Not run by this runner
- Link-walk slice K of 10 (no-dead-clicks): not assigned in this brief.
