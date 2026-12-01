# final-f-br1: blank-ratchet gate (shard 1/4)

- Commit under test: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate)
- Install: `pnpm install --frozen-lockfile` OK

## Test counts (`--list`)
| Run | Tests |
|---|---|
| shard 1/4 | 63 |
| shard 2/4 | 63 |
| shard 3/4 | 63 |
| shard 4/4 | 63 |
| unsharded | 252 |

Shards sum to 252 = unsharded. Shard 1/4 is non-empty.

## Run
`pnpm e2e:shard blank-ratchet -- --workers=4 --trace off --shard=1/4`

Result: **PASS** - 63 passed, 0 failed (3.0m). No stale allow-list entries, no blank pages.
