STATUS: INCOMPLETE: shards einvoice, crm, helpdesk not yet run

Runner g: browser test run.
Commit tested: fbbe732eff689f6d58cabb01aed4a968ff1742be (claude/integration-final, detached HEAD; this commit existed, no fallback needed).
Setup: `pnpm install --frozen-lockfile` succeeded.
Run method: `node scripts/e2e-shard.mjs <name> > /tmp/<name>.log 2>&1` in apps/web, foreground, one run per shard.
Time limit note: the foreground tool caps a command at 600000 ms (10 min). Shards with listed minutes above 10 (payables lists 20) cannot be given the full minutes+15 limit in a foreground call; they are run with the 10-minute cap and the result is reported as is.

## payables
- exit code: 0
- counts: passed 22, failed 0, skipped 10, did not run 0 (script: "passed" with exit 0)
- duration: 179 s (script), 3.0 min in Playwright
- failed tests: none
- skipped: all 10 are phone-project tests that the specs skip by design with test.skip(info.project.name === "phone") ("role menu is an avatar", "role menu: laptop only"); they are not WebKit and not environment failures.
- log: /tmp/payables.log (not committed)

## einvoice
- exit code: 0
- counts: passed 9, failed 0, skipped 1, did not run 0
- duration: 20 s (script), 19.0 s in Playwright
- failed tests: none
- skipped: 1, [phone] "Hide amounts stops the file and masks every figure" (in-spec skip for the phone project, by design)
- log: /tmp/einvoice.log (not committed)

## crm
- exit code: 0
- counts: passed 3, failed 0, skipped 1, did not run 0
- duration: 17 s (script), 16.2 s in Playwright
- failed tests: none
- skipped: 1, [phone] "sales walk: lead, pipeline, quotation, sign-off, convert, renewals" (in-spec skip for the phone project, by design)
- log: /tmp/crm.log (not committed)
