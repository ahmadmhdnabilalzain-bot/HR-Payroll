STATUS: COMPLETE

Commit tested: fbbe732e (claude/integration-final, fetched; commit present)
Setup: `pnpm install --frozen-lockfile` completed.

## core
- Exit code: 0
- Passed: 215
- Failed: 0
- Skipped: 13 (test-level skips reported by the runner; none caused by a missing browser)
- Did not run: 0
- Duration: 614s (runner reports 10.2m)
- Log: apps/web/e2e-progress/core.log (on the runner, not committed)
- Failed tests: none

## pay
- Exit code: 0
- Passed: 144
- Failed: 0
- Skipped: 18 (test-level skips reported by the runner)
- Did not run: 0
- Duration: 433s (runner reports 7.2m)
- Failed tests: none

## session
- Exit code: 1
- Passed: 11
- Failed: 1
- Skipped: 0
- Did not run: 0
- Duration: 84s (runner reports 1.4m)
- Failed tests:
  - Spec: e2e/session-reminder.spec.ts
  - Title: asks, hides amounts, and Escape stays signed in
  - Project: desktop
  - First error line: `Error: expect(received).toBe(expected)` — Expected "false", Received "true" (e2e/session-reminder.spec.ts:32, after pressing Escape, `masked(page)` returned "true")
  - Walk seat/page: not applicable (not a walk)
