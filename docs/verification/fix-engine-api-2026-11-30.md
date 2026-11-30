# fix-engine-api (30 Nov 2026)

Scope: packages only. Branch `claude/fix-engine-api`.

## Root causes and fixes

| Failure | Root cause | Fix |
| --- | --- | --- |
| engine purity: `./crm` export | `./crm` entry added to package.json, test still listed two entries | Test lists three entries; new test proves the crm entry is pure core |
| engine purity: `QA.from` | Import scanner read the key `"QA.from": {` as `from "..."` | Scanner ignores `from`/`import` after a dot; planted-case test added |
| engine contrib-proration | Salary base became a sourced value (GPSSA FAQ, "wage"), test still expected Not computed | Test asserts the sourced default; Not computed path kept via an explicitly unsourced pack |
| contract listStaffingFlags | `StaffingFlagList` not registered, no example | Registered in registry-time, example added |
| api bi_dataset_allow DELETE grant | Table granted and used DELETE; LEDGER 24ak says records are never deleted | Migration 2141: `revoked_at`/`revoked_by`, DELETE revoked, column UPDATE granted; handler marks revoked and clears on re-add; test added |
| api matchDevicePunch (conformance) | Flow punched 2026-03-02; March is signed off for that employee earlier in the flow, so TIMESHEET_LOCKED is correct | Flow uses April |
| api conformance: BI allow-list, openInboundResignation | Routes added without flow coverage | Flow calls them (own employee for the resignation mail) |
| api pg-pool-leak | Guard counted the test roles' backends cluster-wide, so parallel test files looked like leaks | Backends tagged by `application_name` per worker; guard counts only its own |

"memberships does not exist" and the WPS/ILOE wording tests did not
reproduce here (pg.integration and the wps package pass); the
pg.integration whole-API flow was failing here on matchDevicePunch, now fixed.

## Migrations
No duplicate numbers (the runner also refuses them). Applied in numeric
order on a clean PostgreSQL by pg.integration and migrate-runner tests.

## Decisions taken
- Soft-revoke (new forward migration) rather than editing applied 2094.
- Pool-leak guard fixed by isolating the measurement, not by relaxing it.
- No headline figures touched (packages tests only).
