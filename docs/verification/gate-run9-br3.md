# Gate run 9 — blank-ratchet shard 3/4

- Commit: `1b64ab4b93d841b3fd8b156408712e9ab9dc805d` (origin/claude/stage1-candidate)
- `pnpm install --frozen-lockfile` OK; `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`
- Listing counts: 1/4=63, 2/4=63, 3/4=63, 4/4=63, unsharded=252 (sum 252 ✓; my part non-empty)
- Run: `pnpm e2e:shard blank-ratchet -- --workers=4 --trace off --shard=3/4`
- Result: **47 passed, 16 failed**, 147 s (~2.5 min wall; 2.4 m by Playwright)

## IMPORTANT: the premise "all failures are stale allow-list" is NOT true
- **7 failures = stale allow-list** ("allow-list entries that are no longer blank"), 9 distinct entries.
- **9 failures = REAL blank pages not in the allow-list** ("N blank, not in the allow-list"). Pages are blank NOW and not allowed.

## A. Stale allow-list entries (error: `allow-list entries that are no longer blank`, expected [] received [...])

| Test | Stale entries (verbatim) |
|---|---|
| finance_officer [resign+review360+sales] | `"#/sales/invoices [Draft]"`, `"#/sales/invoices [Waiting]"` |
| accountant [absence+airticket+assets+assist] | `"#/assets/register [Fully depreciated]"`, `"#/assets/register [Disposed]"` |
| accountant [billing+books+calsync] | `"#/books/payables"` |
| accountant [sales+suspension+time-off] | `"#/sales/invoices [Draft]"`, `"#/sales/invoices [Waiting]"` |
| pro_coordinator [people] | `"#/people/papers/pro"` |
| office_admin [me] | `"#/me/clock"` |
| office_admin [people] | `"#/people/papers/pro"` |

Distinct stale route/labels: `#/sales/invoices [Draft]`, `#/sales/invoices [Waiting]` (finance_officer, accountant); `#/assets/register [Fully depreciated]`, `#/assets/register [Disposed]` (accountant); `#/books/payables` (accountant); `#/people/papers/pro` (pro_coordinator, office_admin); `#/me/clock` (office_admin).

## B. NON-STALE failures: pages blank now, not in allow-list (error: `1 blank, not in the allow-list`, expected [] received [...])

| Test | Blank page (verbatim) |
|---|---|
| finance_officer [helpdesk+hirepol+home+intel-pay] | `"#/helpdesk/my"` |
| finance_officer [setup+suspension+taxreturns+time-off+warnings] | `"#/warnings/person/emp-017"` |
| accountant [exitdoc+exppolicy+fleet+helpdesk+home+intel] | `"#/helpdesk/my"` |
| accountant [warnings+wfh-agent] | `"#/warnings/person/emp-017"` |
| pro_coordinator [fleet+helpdesk+home+intel] | `"#/helpdesk/my"` |
| pro_coordinator [warnings+wfh-agent] | `"#/warnings/person/emp-017"` |
| office_admin [fleet+helpdesk+home+intel] | `"#/helpdesk/my"` |
| office_admin [time-off+warnings+wfh-agent] | `"#/warnings/person/emp-017"` |
| compliance_officer [fleet+helpdesk+home+intel-pay] | `"#/helpdesk/my"` |

Pattern: `#/helpdesk/my` blank for 5 roles; `#/warnings/person/emp-017` blank for 4 roles. Roles in this shard that passed with them: none of the other roles' chunks containing those routes failed, so the blanks are role-wide in this shard.

## Full failure output (verbatim log of the run)
Raw Playwright log: `docs/verification/gate-run9-br3-raw.log`.
