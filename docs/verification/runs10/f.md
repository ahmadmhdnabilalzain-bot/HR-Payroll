STATUS: COMPLETE

Runner: f
Commit tested: 5950dd1f6 (Staff Home: hairline dividers; golden text regenerated for the new design), checked out detached from claude/design-joined-c (fetched; 5950dd1f6 was present in it).
Setup: `pnpm install --frozen-lockfile` succeeded (Done in 5.6s).
Note: RUNNER.md was read from the working tree (docs/briefs/RUNNER.md); it is not tracked on claude/design-joined-c. Run as briefed with the run10 overrides (runs10 folder, claude/run10-f branch), not the runs2 names in that file.

## Shard: leak-mirsal (walks, 45 min limit)

Command: `node scripts/e2e-shard.mjs leak-mirsal` (run from apps/web, detached with nohup, 3600 s outer timeout)
Playwright: `--trace off --workers=1 --global-timeout=2700000 --project=desktop --grep "while hidden: mirsal," e2e/leak-scan.spec.ts`

- Exit code: 0
- Passed: 10
- Failed: 0
- Skipped: 0
- Did not run: 0
- Duration: 937 s (15.6 min)

Tests (all desktop, all passed):
1. no amount shows while hidden: mirsal, hr (3.1m)
2. no amount shows while hidden: mirsal, gm (2.9m)
3. no amount shows while hidden: mirsal, manager (49.2s)
4. no amount shows while hidden: mirsal, employee (33.0s)
5. no amount shows while hidden: mirsal, it (33.1s)
6. no amount shows after an action while hidden: mirsal, hr (3.1m)
7. no amount shows after an action while hidden: mirsal, gm (2.8m)
8. no amount shows after an action while hidden: mirsal, manager (45.9s)
9. no amount shows after an action while hidden: mirsal, employee (30.6s)
10. no amount shows after an action while hidden: mirsal, it (34.8s)

No failed tests to report. The preview server started on its own (port 4173) on the first attempt; no retry was needed. Shard log: apps/web/e2e-progress/leak-mirsal.log (not committed).
