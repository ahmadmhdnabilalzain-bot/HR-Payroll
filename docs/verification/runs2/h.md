STATUS: COMPLETE

Runner h: browser e2e shards from apps/web (`node scripts/e2e-shard.mjs <name>`), foreground, no code, test, golden or allow-list changed.

Commit tested: fbbe732e (claude/integration-final, checked out detached; the fetched head was fbbe732e, so no substitution was needed)

Setup: `pnpm install --frozen-lockfile` completed.

| Shard | Exit | Passed | Failed | Skipped | Did not run | Duration |
|---|---|---|---|---|---|---|
| warnings | 0 | 7 | 0 | 7 | 0 | 27s |
| contracts | 0 | 14 | 0 | 0 | 0 | 39s |
| pos | 0 | 7 | 0 | 1 | 0 | 24s |
| security-platform | 0 | 28 | 0 | 2 | 0 | 112s |

Totals: 56 passed, 0 failed, 10 skipped, 0 did not run.

Skipped tests (all in the `[phone]` project, reported by the runner as skipped, not failed):
- warnings: 7 (all phone-project copies of the desktop tests)
- pos: 1 (`pos: a manager signs off the cashier's discount (desktop)`)
- security-platform: 2 (`residency-GM-books-a-proposal`, `second-step-setting-and-pay-run-sign-off`)

No WebKit project ran, so no tests were marked NOT RUN for a missing browser.

Failed tests: none.

Deviations:
- The shard time limits (15 or 25 min plus 15) are longer than the 10-minute maximum for a foreground command in this environment. All four shards finished well inside 10 minutes, so no run was cut short.
- security-platform was run twice: the first run's result is the one recorded above (exit 0). A second run was started by mistake during a follow-up command; its output was discarded and its exit code was not captured. It is not part of the record.

Logs (in the runner's /tmp): /tmp/warnings.log, /tmp/contracts.log, /tmp/pos.log, /tmp/security-platform.log.
