# Gate run 9 — br1 (blank-ratchet, shard 1/4)

Commit: 1b64ab4b93d841b3fd8b156408712e9ab9dc805d (origin/claude/stage1-candidate)
Command: `pnpm e2e:shard blank-ratchet -- --workers=4 --trace off --shard=1/4`

## Shard listing counts
1/4 = 63, 2/4 = 63, 3/4 = 63, 4/4 = 63, unsharded = 252 (63x4 = 252, OK; my part non-empty)

## Result
55 passed, 8 failed, 192 s (3.2 min) wall, 4 workers. Exit 1.

## STALE allow-list entries (error: "allow-list entries that are no longer blank", expected [] received [...])
Total: 3 tests, 4 entries (the same 2 entries appear in both roles).

- `blank pages: hr [assets+assist+attpay+bankchan]`
  - "#/assets/register [Fully depreciated]"
  - "#/assets/register [Disposed]"
- `blank pages: gm [assets+assist+attpay+bankchan]`
  - "#/assets/register [Fully depreciated]"
  - "#/assets/register [Disposed]"
- `blank pages: hr [otherpay+partleave+parttime+payables]`
  - "#/payables/bills [Waiting]"
- `blank pages: hr [people 2/2]`
  - "#/people/papers/pro"

## NON-STALE failures — REAL BLANK PAGES, not in the allow-list (error: "N blank, not in the allow-list")
Total: 4 tests, 5 entries. URGENT.

- `blank pages: hr [helpdesk]` — "1 blank, not in the allow-list": "#/helpdesk/my"
- `blank pages: gm [helpdesk]` — "1 blank, not in the allow-list": "#/helpdesk/my"
- `blank pages: hr [review360+runkey+sales]` — "1 blank, not in the allow-list": "#/runkey"
- `blank pages: hr [schedule+second-step+security-review+selpay+staffing+suspension]` — "2 blank, not in the allow-list": "#/staffing", "#/staffing/setup"

Distinct blank routes: #/helpdesk/my, #/runkey, #/staffing, #/staffing/setup.
No other assertion kinds failed.
