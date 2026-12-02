STATUS: INCOMPLETE: blank-ratchet hit its 2400 s global timeout with 12 tests not run (242 of 254 passed, 0 failed)

# Runner j, run 10

- Branch fetched: `claude/design-joined-c` (per override; the brief named `claude/integration-final`).
- Commit tested: `5950dd1f` (Staff Home: hairline dividers; golden text regenerated for the new design). Checked out detached; the commit exists, so no fallback to the fetched head was needed.
- Brief source: `docs/briefs/RUNNER.md` is not on `claude/design-joined-c`. It exists on `origin/claude/controller-briefs` (commit 164d1074), and I followed it from there, without checking it out.
- Setup: `pnpm install --frozen-lockfile` succeeded (pnpm 10.28.0, Node v22.23.5).
- Command: `node scripts/e2e-shard.mjs blank-ratchet` from `apps/web`, started detached with nohup under `timeout 3300`. Log at `/tmp/blank-ratchet.log`. Run once; no retry, because the preview server started (port 4173, built in 7.33 s).

## Shard results

| Shard | Exit | Passed | Failed | Did not run | Skipped | Duration |
|---|---|---|---|---|---|---|
| blank-ratchet (`e2e/blank-pages.spec.ts`, desktop, 1 worker) | 1 | 242 | 0 | 12 | 0 | 40.0 min (2401 s); Playwright global timeout 2400 s |

- The brief's limit was 40 + 15 = 55 min. The run stopped earlier, at Playwright's own `--global-timeout=2400000`.
- Playwright reported "Timed out waiting 2400s for the test suite to run" and "Timed out waiting 2400s for the teardown", plus "2 errors were not a part of any test". The log has no separate stack for these lines beyond that message.
- Last completed test: `blank pages: auditor_readonly [intel]`. The 12 tests that did not run come after it in run order. Their titles are not printed in the log, so I cannot name them. The earlier test counts show 4 `auditor_readonly` tests had run, so the 12 unrun tests are probably the rest of that role's group, but I have not confirmed this.
- Passed-test counts by role (from the log): gm 42, hr 41, finance_officer 20, accountant 17, branch_manager 17, manager 17, employee 12, compliance_officer 12, fleet_manager 12, it 12, office_admin 12, pro_coordinator 12, recruiter 12, auditor_readonly 4.

## Failed tests

None. No test failed; the shard ended on the timeout.

## Not run

- 12 tests, as above. Not run, not skipped. No WebKit tests were involved.

## Notes

- Nothing was changed in code, tests, goldens or allow-lists. The branch carries only this report.
- Per the brief, the shard was not re-run after the timeout, so the 12 unrun tests remain unknown.
- Follow-up for the controller: either raise the shard's Playwright `--global-timeout` (the shard list gives 40 min, but the spec run needed about 40.0 min for 242 tests), or split `blank-pages.spec.ts` so it fits. I have not changed the shard config.
