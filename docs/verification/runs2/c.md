STATUS: COMPLETE

# Runner c: browser test report

Commit tested: fbbe732eff689f6d58cabb01aed4a968ff1742be (branch claude/integration-final, detached)
Setup: pnpm install --frozen-lockfile succeeded. Commands run from apps/web, one per shard, no retries.
Note: the command time limit (35 min) exceeds the 10-min foreground limit of the shell tool; the harness moved the `time` run to the background, and it ran to completion (exit 0 from the harness). Logs are in /tmp/<shard>.log.

## Shard: time
- Exit code: 1 (script reported "shard time: failed")
- Duration: 702s (11.7m run time per script)
- Counts (script): passed 155, failed 11, skipped 24, did not run 0
- Reclassified: 4 of the 11 are WebKit launch errors (`/opt/pw-browsers/webkit-2359/pw_run.sh` missing) → NOT RUN. Real failures: 7. Passed 155, skipped 24, did not run 4 (WebKit).

### Failed tests (real failures)
| # | Spec | Test | Project | First error line |
|---|------|------|---------|------------------|
| 1 | e2e/clock-geofence.spec.ts:67 | geofence-180m-outside-is-refused-when-company-refusal-is-on | desktop | `locator.click: Test timeout of 30000ms exceeded.` |
| 2 | e2e/clock-geofence.spec.ts:92 | a-reason-rule-asks-for-a-reason-before-the-clock-in | desktop | `locator.selectOption: Test timeout of 30000ms exceeded.` (waiting for getByLabel('Rule for Head office')) |
| 3 | e2e/clock-geofence.spec.ts:131 | the-register-filters-outside-the-site-with-a-count | desktop | `locator.selectOption: Test timeout of 30000ms exceeded.` (waiting for getByLabel('Rule for Head office')) |
| 4 | e2e/clock-geofence.spec.ts:67 | geofence-180m-outside-is-refused-when-company-refusal-is-on | phone | `locator.click: Test timeout of 30000ms exceeded.` |
| 5 | e2e/clock-geofence.spec.ts:92 | a-reason-rule-asks-for-a-reason-before-the-clock-in | phone | `locator.selectOption: Test timeout of 30000ms exceeded.` |
| 6 | e2e/clock-geofence.spec.ts:131 | the-register-filters-outside-the-site-with-a-count | phone | `locator.selectOption: Test timeout of 30000ms exceeded.` |
| 7 | e2e/time-finish.spec.ts:70 | help cards open a step-by-step walkthrough, no video | phone | `expect(received).toEqual(expected)` — axe `color-contrast` violation found (expected []); helper at time-finish.spec.ts:10 |

Walks: none in this shard (no seat/page address needed).

### Not run (WebKit browser not installed) — NOT RUN
| Spec | Test | Project |
|------|------|---------|
| e2e/devices.spec.ts:79 | the checks flag a broken page and pass the sound parts | desktop |
| e2e/devices.spec.ts:109 | a right-to-left page cut off on the left is flagged | desktop |
| e2e/devices.spec.ts:115 | the phone walk measures Home and the palette | desktop |
| e2e/devices.spec.ts:104 | a bar with the safe-area padding passes | desktop |

Logs: /tmp/time.log; script progress log: apps/web/e2e-progress/time.log

## Shard: intel
- Exit code: 0
- Duration: 533s (8.9m run time per script; 539s wall clock)
- Counts: passed 181, failed 0, skipped 41, did not run 0
- Failed tests: none. Walks: none in this shard.
- Log: /tmp/intel.log; script progress log: apps/web/e2e-progress/intel.log

## Totals
- Shards run: 2 (time, intel), each once.
- passed 336, failed 7 (real), NOT RUN 4 (WebKit missing), skipped 65.
- Result: shard time not passed (7 real failures + 4 WebKit not-run); shard intel passed.
