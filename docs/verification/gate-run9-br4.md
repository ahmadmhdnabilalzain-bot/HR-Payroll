# Gate run 9 - blank-ratchet shard 4/4

- Commit: `1b64ab4b93d841b3fd8b156408712e9ab9dc805d` (origin/claude/stage1-candidate)
- List counts (`--list`): 1/4=63, 2/4=63, 3/4=63, 4/4=63, unsharded=252 (sum 252, OK; shard 4/4 non-empty)
- Run: `pnpm e2e:shard blank-ratchet -- --workers=4 --trace off --shard=4/4`
- Result: 63 tests, **53 passed, 10 failed**, 2.8m test time (172s shard wall, ~2 min incl. startup)

## Headline: this quarter is NOT mainly stale allow-list. 9 of 10 failures are REAL blank pages.

### A. REAL blank pages ("N blank, not in the allow-list") - 9 failures, URGENT
Error line verbatim: `Error: 1 blank, not in the allow-list`

| # | Test | Blank route printed |
|---|------|------|
| 1 | compliance_officer [resign+review360+suspension+time-off+warnings+wfh-agent] | `#/warnings/person/emp-017` |
| 2 | fleet_manager [fleet+helpdesk+home+intel] | `#/helpdesk/my` |
| 3 | fleet_manager [suspension+time-off+warnings+wfh-agent] | `#/warnings/person/emp-017` |
| 4 | recruiter [fleet+helpdesk+home+intel-pay] | `#/helpdesk/my` |
| 5 | recruiter [time-off+warnings+wfh-agent] | `#/warnings/person/emp-017` |
| 6 | branch_manager [fleet+helpdesk+home+intel-pay] | `#/helpdesk/my` |
| 8 | branch_manager [resign+review360+schedule+staffing] | `#/staffing` |
| 9 | auditor_readonly [fleet+helpdesk+home+intel-pay] | `#/helpdesk/my` |
| 10 | auditor_readonly [review360+suspension+time-off+warnings+wfh-agent] | `#/warnings/person/emp-017` |

Distinct blank routes: `#/warnings/person/emp-017` (4 roles), `#/helpdesk/my` (4 roles), `#/staffing` (branch_manager).

### B. STALE allow-list entries ("allow-list entries that are no longer blank") - 1 failure
Error line verbatim: `Error: allow-list entries that are no longer blank`

| Test | Stale entry printed |
|------|------|
| branch_manager [me] | `#/me/clock` |

(Stale entries are printed as route keys only; the spec prints no separate label.)

### C. Other assertion kinds
None. No failures other than A and B.

### Passed
All other 53 tests, including all `[bell]` tests and the 4 "profile tabs emp-001..emp-031 (HR)" tests.

Raw log: apps/web/e2e-progress/blank-ratchet.log (not committed).
