STATUS: INCOMPLETE: shard `reports` still running; this partial report is pushed so the `switched` result is kept

Runner: r
Branch fetched: claude/design-joined-c (override; the brief's default was claude/integration-final)
Commit tested: 5950dd1f6 (Staff Home: hairline dividers; golden text regenerated for the new design)
Setup: `pnpm install --frozen-lockfile` completed (exit 0).
Method: each shard run detached with nohup, polled in the foreground. Logs kept outside the repo.

## Shard: switched
- Command: `node scripts/e2e-shard.mjs switched` (limit 30 min)
- Files: e2e/b8-switches.spec.ts, e2e/directory-sync.spec.ts, e2e/esign-provider.spec.ts, e2e/notice-channels.spec.ts
- Exit code: 0
- Counts: passed 48, failed 0, skipped 0, did not run 0
- Duration: 107 s (1.8 min)
- Failed tests: none
