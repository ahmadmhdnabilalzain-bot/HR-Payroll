STATUS: INCOMPLETE: shard warnings still to run

Runner: o
Commit tested: 5950dd1f6 (`Staff Home: hairline dividers; golden text regenerated for the new design`), on `claude/design-joined-c` (fetched; commit is reachable from it).
Setup: `pnpm install --frozen-lockfile` succeeded (exit 0).
Method: each shard run once with `node scripts/e2e-shard.mjs <name>` from apps/web, detached under nohup, with the exit code written to a file.

## Shard results

| Shard | Exit | Passed | Failed | Skipped | Did not run | Duration |
|---|---|---|---|---|---|---|
| einvoice | 0 | 9 | 0 | 1 | 0 | 19 s |
| crm | 0 | 3 | 0 | 1 | 0 | 16 s |
| helpdesk | 0 | 3 | 0 | 1 | 0 | 11 s |

Skipped in crm: `sales walk: lead, pipeline, quotation, sign-off, convert, renewals` on phone. The spec marks it `test.skip(info.project.name === "phone", "role menu is an avatar")`, so this is by design and not a failure.

Skipped in helpdesk: `answer, move the clock, e-mail in, task, staff request` on phone (spec-level skip; not a failure; the skip reason is not checked here).

Skipped in einvoice: `Hide amounts stops the file and masks every figure` on phone. The spec marks it `test.skip(info.project.name !== "desktop", "Hide amounts: top bar")`, so this is by design and not a failure.

## Failed tests

None so far.
