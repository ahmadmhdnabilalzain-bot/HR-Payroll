# W1b dead clicks: known list (step 1)

Branch: `claude/w1b-dead-clicks`, started from `claude/integration-s2`
(04efb9f3). Source of the list:

- `docs/CONTROLLER-HANDOVER-2026-12-01.md` on `claude/stage1-candidate`,
  section 7, the fix16-dead open item.
- `apps/web/e2e/no-dead-clicks.spec.ts`, the `CARRIED` exemption list
  (two findings the walk lets through), and the IT "tabs and buttons do
  something" test.
- `claude/fix16-dead` has no commits beyond integration-s2, so its work
  is already in the base; the elements below are checked again on this base.

## Known dead elements

| # | Where | Element | Status at start |
|---|-------|---------|-----------------|
| 1 | `#/intel/emirati-records` | "Waiting for a second person" tile | to verify |
| 2 | `#/pos` | "Discounts waiting" count (0) | to verify |
| 3 | `#/ledger/expense-map` | CLM rows | to verify |
| 4 | `#/people/emp-001` | "Role record" | to verify |
| 5 | `#/otherpay` | link to `#/pay-run/commission` (lands on a wall: "Sales commission is not on for your company") | to verify |
| 6 | Home | a second Home element (not named in the handover) | to find by walk |
| 7 | `#/people/verify/intake` | row "scan-0412" (CARRIED exemption) | to verify |
| 8 | `#/me/hr-requests` | "Air ticket" / "Letter" rows (CARRIED exemption) | to verify |

## Not yet checked

- Walk shards: nodead-home, nodead-bell, nodead-dashboards, nodead-clicks
  (by quarter). Run in step 4.
- IT controls named in the no-dead-clicks IT test (audit chain "Check
  again", Jobs, KPI Library, Auditor access tabs, ERP regions, GL and
  Teams "Test connection"): covered by the existing IT test; re-run in
  step 4.

Each row gets its fix, commit hash and walk counts in the final update
of this file.
