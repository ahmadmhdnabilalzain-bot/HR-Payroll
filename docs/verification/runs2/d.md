STATUS: COMPLETE

# Runner d: browser test report

- Commit tested: `fbbe732e` (branch `claude/integration-final`; commit present, no fallback needed)
- Setup: `pnpm install --frozen-lockfile` succeeded (exit 0)
- Shards run in order, each once, from `apps/web`, in the foreground, via `node scripts/e2e-shard.mjs <name>`. No retries.
- WebKit: not installed; not installed by this runner. No tests were reported as not run.

## Per shard

| Shard | Exit | Passed | Failed | Skipped | Did not run | Duration |
|---|---|---|---|---|---|---|
| ui-conformance | 0 | 9 | 0 | 9 | 0 | 493 s (8.2 min) |
| setup | 1 | 32 | 2 | 0 | 0 | 163 s (2.7 min) |

Notes:
- ui-conformance: the shard summary reports `skipped: 9, passed: 9`. The shard log does not record skip reasons, so the cause of the 9 skips is not known from this run.
- Shard logs: `/tmp/ui-conformance.log`, `/tmp/setup.log`. Shard progress logs: `apps/web/e2e-progress/`.

## Failed tests

Both failures are in the same test. Each is a different project, so the same assertion failed on desktop and on phone.

1. **Spec:** `apps/web/e2e/c4-webhooks.spec.ts`
   **Test:** `add an endpoint: the secret shows once, then only masked`
   **Project:** desktop
   **First error line:** `Error: expect(received).toMatch(expected)`
   **Detail:** expected `/^whsec_demo_hook-n\d+$/`, received `"whsec_demo_a88ecde05d0407b8d07e5453a003852c5d7eab02971bda66c321a5d1bb7f0905"` (line 63)
   **Error context:** `apps/web/test-results/c4-webhooks-add-an-endpoin-83f8b-shows-once-then-only-masked-desktop/error-context.md`

2. **Spec:** `apps/web/e2e/c4-webhooks.spec.ts`
   **Test:** `add an endpoint: the secret shows once, then only masked`
   **Project:** phone
   **First error line:** `Error: expect(received).toMatch(expected)`
   **Detail:** expected `/^whsec_demo_hook-n\d+$/`, received `"whsec_demo_60caee8165cfc12e12c65f702e985619fa87275386b9ec0d6ff4ed57d0624ae5"` (line 63)
   **Error context:** `apps/web/test-results/c4-webhooks-add-an-endpoin-83f8b-shows-once-then-only-masked-phone/error-context.md`

Read of the failure: the app generates a random hex secret (`whsec_demo_<64 hex>`), while the test expects a deterministic `whsec_demo_hook-n<digits>` pattern. This is a test-versus-app mismatch, observed only. No code, test, golden, or allow-list was changed by this runner.
