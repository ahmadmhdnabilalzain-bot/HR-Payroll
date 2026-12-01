# Gate run 9 — blank-ratchet shard 2/4

- Commit: `1b64ab4b93d841b3fd8b156408712e9ab9dc805d` (origin/claude/stage1-candidate)
- Command: `pnpm e2e:shard blank-ratchet -- --workers=4 --trace off --shard=2/4`
- Result: **55 passed, 8 failed** of 63, in 179s (~3.0 min)
- Shard listing counts (`--list`): 1/4=63, 2/4=63, 3/4=63, 4/4=63, sum=252, unsharded=252 (OK; shard 2 non-empty)

## A. Stale allow-list entries (3 tests, 4 entries) — verbatim

Error: `allow-list entries that are no longer blank` (expected [] received [...])

- `blank pages: gm [otherpay+partleave+parttime+payables]`
  - `"#/payables/bills [Waiting]"`
- `blank pages: gm [people 2/2]`
  - `"#/people/papers/pro"`
- `blank pages: finance_officer [absence+accountant+airticket+assets+assist]`
  - `"#/assets/register [Fully depreciated]"`
  - `"#/assets/register [Disposed]"`


## B. NON-stale failures — REAL blank pages (not in allow-list), urgent

Error: `N blank, not in the allow-list` (expected [] received [...])

- `blank pages: gm [review360+runkey+sales]` — `"#/runkey"`
- `blank pages: gm [schedule+second-step+security-review+selpay+staffing+suspension]` — `"#/staffing"`, `"#/staffing/setup"`
- `blank pages: manager [resign+review360+schedule+staffing]` — `"#/staffing"`
- `blank pages: employee [fleet+helpdesk+home+intel]` — `"#/helpdesk/my"`
- `blank pages: it [helpdesk+home]` — `"#/helpdesk/my"`

Distinct blank routes: `#/runkey`, `#/staffing`, `#/staffing/setup`, `#/helpdesk/my`.

## Summary
8 failures = 3 stale-allow-list tests (4 entries) + 5 real-blank tests (4 distinct routes, 6 role/route hits).
Note: a test fails at the first assertion (blank check) before the stale check, so the 5 real-blank tests may also hide additional stale entries not shown here.
