STATUS: COMPLETE

Runner g: browser test run.
Commit tested: fbbe732eff689f6d58cabb01aed4a968ff1742be (claude/integration-final, detached HEAD; this commit existed, no fallback needed).
Setup: `pnpm install --frozen-lockfile` succeeded.
Run method: `node scripts/e2e-shard.mjs <name> > /tmp/<name>.log 2>&1` in apps/web, foreground, one run per shard.
Time limit note: the foreground tool caps a command at 600000 ms (10 min), below the listed minutes+15 for payables (35 min). Payables finished in 179 s, well inside that cap, so no run was cut short; the other shards were run with the same 10-min cap and also finished far inside it.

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
- skipped: 1, [phone] "Hide amounts stops the file and masks every figure" (in-spec skip, by design: test.skip for non-desktop, "Hide amounts: top bar")
- log: /tmp/einvoice.log (not committed)

## crm
- exit code: 0
- counts: passed 3, failed 0, skipped 1, did not run 0
- duration: 17 s (script), 16.2 s in Playwright
- failed tests: none
- skipped: 1, [phone] "sales walk: lead, pipeline, quotation, sign-off, convert, renewals" (in-spec skip for the phone project, by design)
- log: /tmp/crm.log (not committed)

## helpdesk
- exit code: 0
- counts: passed 3, failed 0, skipped 1, did not run 0
- duration: 13 s (script), 11.9 s in Playwright
- failed tests: none
- skipped: 1, [phone] "answer, move the clock, e-mail in, task, staff request" (in-spec skip for the phone project, by design)
- log: /tmp/helpdesk.log (not committed)

## Summary
- Shards run: payables, einvoice, crm, helpdesk. Each run once, each exit 0.
- Totals: passed 37, failed 0, skipped 12, did not run 0.
- Failed tests: none.
- No WebKit tests were needed; the phone project is Chromium at 360x740.
- Nothing was installed beyond `pnpm install --frozen-lockfile`. No code, tests, golden files or allow-lists were changed.
