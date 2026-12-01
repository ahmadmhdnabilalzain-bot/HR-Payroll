# gate-run8-leak2

- Commit: 2ee2ab096a8aef62bf77d6c584ca213df60bd5ee (origin/claude/stage1-candidate)
- Command: `pnpm e2e:shard <shard> -- --workers=4 --trace off` (apps/web, PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)

| Shard | Expected | Passed | Failed | Time |
|---|---|---|---|---|
| leak-mirsal | 10 | 10 | 0 | 2.9 min (173s) |
| leak-elnilein | 10 | 10 | 0 | 3.0 min (178s) |

Result: PASS. No product code, tests or scanners were changed.
