# Gate B status, 2026-11-30 (stopped on owner hold at 13:45 UTC)

Code under test: `289ed24` (claude/affectionate-carson-0qoxdu). Reruns of the two failures did NOT run.

| Shard | Result | Detail |
|---|---|---|
| nodead-home | PASS | 7 passed, 7 skipped by the spec |
| nodead-bell | FAIL 1 | `no-dead-bell.spec.ts:70` employee-bell-and-notices-open-real-pages (desktop). Line 83: locator `main section[aria-label] ul > li:not([data-rowlink]):not(:has(a[href]))` found 2, expected 0: two list rows on the notices page have no link and no `data-rowlink`. Unclassified (stale test vs real dead row); rerun not done. |
| nodead-dashboards | FAIL 1 | `no-dead-dashboards.spec.ts:267` waiting-rows-open-the-decisions-list (desktop). Line 254: after navigating to `#/home/decisions`, `#approvals-title` (h2 "Decisions", tabindex=-1) is not focused (state "inactive"). Unclassified (focus move missing or timing); rerun not done. |
| blank-bank | STOPPED mid-run | Was running when stopped. Seen so far: "part 1 of 3" failed for every bank role reached (finance_officer, accountant, pro_coordinator, office_admin, compliance_officer, 1280x800), parts 2 and 3 passed: a systematic cause, not investigated (see apps/web/e2e-progress/blank-bank.log). Shard result not recorded. |

Not started: nodead-clicks, blank-ratchet, blank-najma, blank-mirsal, blank-elnilein.

No product code or tests were changed. Failure screenshots/context: `apps/web/test-results/` (git-ignored).

## Resume (from repo root, on a checkout of the release candidate)
```
pnpm install --frozen-lockfile
cd apps/web
node scripts/e2e-shard.mjs blank-bank --resume
node scripts/e2e-shard.mjs nodead-clicks --resume
node scripts/e2e-shard.mjs blank-ratchet --resume
node scripts/e2e-shard.mjs blank-najma --resume
node scripts/e2e-shard.mjs blank-mirsal --resume
node scripts/e2e-shard.mjs blank-elnilein --resume
# reruns of the two failures
node scripts/e2e-shard.mjs nodead-bell -- --grep "employee-bell-and-notices-open-real-pages"
node scripts/e2e-shard.mjs nodead-dashboards -- --grep "waiting-rows-open-the-decisions-list"
```
