# integration-next log

One line per queued branch, appended by the integrator. Fields: branch, branch commit, merge commit, conflicted files, typecheck exit code, unit counts, fixes.

- b1-security-signin | branch commit bd88714ba | merge commit bd88714ba (fast-forward, no merge commit) | conflicts: none | typecheck exit 0 (0 error TS) | lines ok (max 80) | unit (targeted, 10 files): 114 passed, 0 failed | fixes: none | status: merged
- b5-pension | branch commit 731913a7f | merge commit f1dca1a8f | conflicts: apps/web/src/feature-switch/mirror.ts, apps/web/src/feature-switch/words.ts, apps/web/tests/unit/feature-switch-mirror.test.ts, apps/web/tests/unit/feature-switch-state.test.ts | typecheck exit 0 (0 error TS) | lines ok | unit: 13 files / 123 passed, 0 failed (incl. the 6 required + 8 incoming pension/feature-switch files) | fixes: duplicated comment cleaned in mirror.ts; added keywords entry for pension-extras in words.ts (Arabic keywords need native review) | security review notice (b1 code, not changed here): SMS sign-in routes lack IP throttle; ip-store parser differential; flagged for follow-up | status: merged
