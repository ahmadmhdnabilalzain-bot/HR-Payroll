STATUS: COMPLETE

Commit tested: fbbe732e (claude/integration-final, fetched and checked out detached; commit present, no substitution)
Setup: pnpm install --frozen-lockfile succeeded.
Shards run once each, in order: people, requests. No retries. No code, test, golden or allow-list changes.

## people
- exit: 0
- passed: 337
- failed: 0
- skipped: 55
- did not run: 0 (no WebKit tests requested; nothing installed)
- duration: 997s (~16.6 min). The foreground call hit the 600s tool limit and was moved to background by the harness; it then completed with exit 0.
- failed tests: none

## requests
- exit: 0
- passed: 111
- failed: 0
- skipped: 21
- did not run: 0
- duration: 339s (~5.7 min)
- failed tests: none
