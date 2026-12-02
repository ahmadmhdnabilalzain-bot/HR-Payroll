STATUS: COMPLETE

# Runner l: browser test run

- Commit tested: fbbe732e (Log: integrator 6 merges 3 (aborted) and 4 (fix-review360-blank))
- Setup: `git fetch origin claude/integration-final`, `git checkout --detach fbbe732e`, `pnpm install --frozen-lockfile` (exit 0)
- Shards run from apps/web, each once, in the foreground: `node scripts/e2e-shard.mjs <name>`
- Phone-project tests are skipped by design: each spec has `test.skip(info.project.name === "phone", "laptop guard")`. They are counted as skipped, not as did not run.
- No WebKit tests were in these shards.

## nodead-bell (listed 20 min)

- Exit code: 1
- Counts: passed 6, failed 1, skipped 7, did not run 0
- Duration: 251s
- Log: apps/web/e2e-progress/nodead-bell.log

Failed test:
- Spec: e2e/no-dead-bell.spec.ts
- Title: employee-bell-and-notices-open-real-pages
- Project: desktop
- First error line: `Error: locator.click: Test timeout of 180000ms exceeded.`
- Detail: the click on the "Notifications, 5 unread" bell button was intercepted by an open `<dialog>` sheet (`_sheetBody`), so the pointer event never reached the bell. The test kept retrying for 3.0 minutes until the timeout.

## nodead-dashboards (listed 20 min)

- Exit code: 0
- Counts: passed 8, failed 0, skipped 8, did not run 0
- Duration: 129s
- Log: apps/web/e2e-progress/nodead-dashboards.log

## nodead-home (listed 25 min)

- Exit code: 0
- Counts: passed 7, failed 0, skipped 7, did not run 0
- Duration: 61s
- Log: apps/web/e2e-progress/nodead-home.log

## Summary

- Shards run: 3 of 3
- Passed: 21
- Failed: 1 (nodead-bell, employee-bell-and-notices-open-real-pages, desktop)
- Skipped: 23 (all phone-project, laptop guard)
- Did not run: 0
