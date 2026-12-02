STATUS: INCOMPLETE: shards bulk and ledger not yet run

# Runner f: browser test report

- Tested commit: fbbe732e (claude/integration-final, fetched and checked out detached)
- Install: `pnpm install --frozen-lockfile` succeeded
- Shards run in order from apps/web: resign, bulk, ledger. Each run once, in the foreground, with `node scripts/e2e-shard.mjs <name> > /tmp/<name>.log 2>&1`.
- No code, tests, golden files or allow-lists were changed.

## Shard results

### resign (limit 15 min, time limit 30 min)
- exit=0
- passed 7, failed 0, skipped 7, did not run 0
- duration 34 s (39 s wall clock including preview server)
- Skipped: the 7 `phone` project tests. The specs call `test.skip(info.project.name === "phone", "role menu is an avatar")` (e2e/resign.spec.ts lines 27 and 131; the other resign specs run the same skip). These are intentional skips, not failures.
- Failed tests: none.

