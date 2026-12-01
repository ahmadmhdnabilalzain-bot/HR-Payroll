# final-f-br2: blank-ratchet gate, shard 2/4

- Result: **PASS**
- Commit tested: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate)
- Install: `pnpm install --frozen-lockfile` OK
- Env: `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`

## Shard list counts (`--list`)
| shard | tests |
|---|---|
| 1/4 | 63 |
| 2/4 | 63 |
| 3/4 | 63 |
| 4/4 | 63 |
| sum | 252 |
| unsharded | 252 |

Sum matches the unsharded count; shard 2/4 is non-empty.

## Run
`pnpm e2e:shard blank-ratchet -- --workers=4 --trace off --shard=2/4`

Result: 63 passed, 0 failed, 175s. No stale allow-list entries, no real blank pages.
