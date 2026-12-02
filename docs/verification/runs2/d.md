STATUS: INCOMPLETE: shard `setup` not yet run (ui-conformance done; setup pending)

# Runner d: browser test report

- Commit tested: `fbbe732e` (branch `claude/integration-final`; commit present, no fallback needed)
- Setup: `pnpm install --frozen-lockfile` succeeded (exit 0)
- Shards run in order, each once, from `apps/web`, in the foreground, via `node scripts/e2e-shard.mjs <name>`.
- WebKit: not installed; not installed by this runner. Tests needing it are reported as not run.

## Per shard

| Shard | Exit | Passed | Failed | Skipped | Did not run | Duration |
|---|---|---|---|---|---|---|
| ui-conformance | 0 | 9 | 0 | 9 | 0 | 493 s (8.2 min) |
| setup | pending | - | - | - | - | - |

Notes:
- ui-conformance: the shard's own summary reports `skipped: 9, passed: 9`; the shard log does not record skip reasons, so the skip cause is unknown from this run. No failed tests.
- Shard log: `/tmp/ui-conformance.log`.

## Failed tests

None so far.
