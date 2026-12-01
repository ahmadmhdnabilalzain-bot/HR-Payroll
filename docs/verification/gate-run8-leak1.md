# Gate run 8 — leak1

- Candidate: origin/claude/stage1-candidate @ 2ee2ab096a8aef62bf77d6c584ca213df60bd5ee
- Command (each, in apps/web): `pnpm e2e:shard <shard> -- --workers=4 --trace off`
- Result: PASS (0 failures)

| Shard | Expected | Passed | Failed | Minutes |
|---|---|---|---|---|
| leak-bank-hidden | 14 | 14 | 0 | 3.0 (173s) |
| leak-bank-action | 14 | 14 | 0 | 2.6 (154s) |
| leak-najma | 10 | 10 | 0 | 2.9 (172s) |

Total: 38/38 passed, ~8.5 min of shard time. No product code, tests or scanners changed.
