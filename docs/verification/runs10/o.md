STATUS: COMPLETE

Runner: o
Commit tested: 5950dd1f6 (`Staff Home: hairline dividers; golden text regenerated for the new design`), on `claude/design-joined-c` (fetched; the commit is reachable from that branch). Checked out detached.
Setup: `pnpm install --frozen-lockfile` succeeded (exit 0).
Method: each shard run once from apps/web with `node scripts/e2e-shard.mjs <name>`, started detached with nohup, exit code written to a file, and waited on in the foreground. No shard was retried. Each shard's preview server started and was stopped by the script. Logs are in /tmp (`<name>.log`) and in apps/web/e2e-progress/.

## Shard results

| Shard | Exit | Passed | Failed | Skipped | Did not run | Duration |
|---|---|---|---|---|---|---|
| einvoice | 0 | 9 | 0 | 1 | 0 | 19 s |
| crm | 0 | 3 | 0 | 1 | 0 | 16 s |
| helpdesk | 0 | 3 | 0 | 1 | 0 | 11 s |
| warnings | 0 | 7 | 0 | 7 | 0 | 31 s |

Totals: 22 passed, 0 failed, 10 skipped, 0 did not run.

## Skipped tests (all by spec-level project filter, none failed)

- einvoice, phone: `Hide amounts stops the file and masks every figure`. Spec: `test.skip(info.project.name !== "desktop", "Hide amounts: top bar")`.
- crm, phone: `sales walk: lead, pipeline, quotation, sign-off, convert, renewals`. Spec: `test.skip(info.project.name === "phone", "role menu is an avatar")`.
- helpdesk, phone: `answer, move the clock, e-mail in, task, staff request`. Same skip reason as crm.
- warnings, phone (7 tests across demo-entities, demo-settlement, demo-warnings, er-sick-misconduct, warnings). demo-entities skips with `one walk, desktop size`. The other six skip with `role menu is an avatar`.

## Failed tests

None.

## Notes

- The brief at docs/briefs/RUNNER.md is on the working branch, not on `claude/design-joined-c`, so it was read from the local checkout. The overrides in the brief were followed: fetched `claude/design-joined-c`, tested 5950dd1f6, ran the four shards in order, and reported to `claude/run10-o` at `docs/verification/runs10/o.md`.
- No code, test, golden or allow-list file was changed. No pull request was opened. send_message was not used.
