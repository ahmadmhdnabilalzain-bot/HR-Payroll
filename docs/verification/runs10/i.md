STATUS: INCOMPLETE: shard `ledger` still running; report updated after it finishes

Runner: i
Branch fetched: claude/design-joined-c
Commit tested: 5950dd1f6 (Staff Home: hairline dividers; golden text regenerated for the new design)
Setup: `pnpm install --frozen-lockfile` (apps/web e2e run from the repo root's workspace)

## leak-bank-finance (limit 30 min)

- Command: `node scripts/e2e-shard.mjs leak-bank-finance` (run detached with nohup; log at e2e-progress/leak-bank-finance.log)
- Exit code: 0
- Counts: passed 2, failed 0, skipped 0, did not run 0
- Duration: 38 s (playwright 36.9 s)
- Failed tests: none
