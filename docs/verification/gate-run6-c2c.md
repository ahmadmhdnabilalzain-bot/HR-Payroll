# Gate run 6 (c2c): failopen-gm-phone

- Result: **PASS**
- Commit run: e3df23ddb9ec (claude/stage1-candidate, fetched fresh; `git log` e3df23dd)
- Shard: `failopen-gm-phone` (apps/web/scripts/e2e-shard.mjs, unsplit, 90 min limit)
- Command: `node scripts/e2e-shard.mjs failopen-gm-phone --workers=2 -- --workers=4` (the runner caps --workers at 2; the Playwright override to 4 matches the 4 CPUs)
- Counts: 28 passed, 0 failed, 0 flaky, 0 retried, 0 skipped
- Time: 15.2 min Playwright (914 s shard, ~927 s incl. vite build), 4 workers
- Install: `pnpm install --frozen-lockfile`; preinstalled Chromium; no test or scanner edits.
